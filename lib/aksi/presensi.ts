import { akhirPresensi, course, presensiMilik, sesiAktif, sesiUntuk, tervalidasi } from "../hitung";
import type { Izin, Praktikum, Presensi, Sesi, StatusHadir } from "../jenis";
import { BUCKET, db } from "../supabase";
import { jam } from "../waktu";
import { kiniIso, kirim, notif, type K } from "./dasar";
import { kosongkanMejaSesi } from "./lab";

const ulangi = "Periksa koneksi internet lalu coba lagi.";
const tigaKunci = "course_id,meeting_number,user_identifier";
const TENGGANG = 2 * 60_000;
export const MASA_QR = 5 * 60_000;

export const buatToken = (courseId: string, n: number, urutan: number) => `ITLG-${courseId.toUpperCase()}-P${n}-GEN${urutan}-${Math.floor(Date.now() / 1000)}`;

export async function bukaSesi(
  { d, saya }: K,
  c: Praktikum,
  n: number,
  isi: { lab: string; lat: number; lng: number; radius: number; qr: boolean; tombol: boolean; ttd: boolean; menit: number },
) {
  if (tervalidasi(d, c.id)) throw new Error("Nilai praktikum ini sudah divalidasi dosen.");
  const kini = Date.now();
  const id = `${c.id}-p${n}`;
  await kirim(
    db().from("attendance_sessions").upsert(
      {
        id,
        course_id: c.id,
        meeting_number: n,
        lab_name: isi.lab,
        lat: isi.lat,
        lng: isi.lng,
        radius_m: isi.radius,
        allow_qr: isi.qr,
        allow_button: isi.tombol,
        require_signature: isi.ttd,
        duration_minutes: isi.menit,
        status: "active",
        started_by: saya.full_name,
        started_at: new Date(kini).toISOString(),
        ended_at: null,
        qr_token: buatToken(c.id, n, 1),
        qr_expires_at: new Date(kini + MASA_QR + 30_000).toISOString(),
      },
      { onConflict: "id" },
    ),
    `Sesi presensi gagal dibuka. ${ulangi}`,
  );
  // Satu kelas hanya punya satu sesi aktif.
  await kirim(db().from("attendance_sessions").update({ status: "closed", ended_at: kiniIso() }).eq("course_id", c.id).eq("status", "active").neq("id", id), "Sesi lama gagal ditutup.");
  await notif(
    {
      role: "praktikan",
      icon: "qrcode",
      title: `Presensi Berlangsung • ${c.name}`,
      body: `Pertemuan ${n} • ${isi.lab} dibuka oleh ${saya.full_name}`,
      target_key: "presensi",
      course_id: c.id,
      meeting_number: n,
      course_name: c.name,
      important: true,
    },
    {
      role: "laboran",
      icon: "key",
      title: "Sesi Lab Dibuka",
      body: `${isi.lab} • ${c.name} Pertemuan ${n} dimulai oleh ${saya.full_name}`,
      target_key: "presensi",
      course_id: c.id,
      meeting_number: n,
    },
  );
}

export async function putarQr(s: Sesi) {
  const urutan = Number(/-GEN(\d+)-/.exec(s.qr_token ?? "")?.[1] ?? 0) + 1;
  await kirim(
    db()
      .from("attendance_sessions")
      .update({ qr_token: buatToken(s.course_id, s.meeting_number, urutan), qr_expires_at: new Date(Date.now() + MASA_QR + 30_000).toISOString() })
      .eq("id", s.id),
    `QR gagal diperbarui. ${ulangi}`,
  );
}

export async function tutupSesi({ d }: K, s: Sesi) {
  await kirim(db().from("attendance_sessions").update({ status: "closed", ended_at: kiniIso() }).eq("id", s.id), `Sesi gagal diakhiri. ${ulangi}`);
  await kosongkanMejaSesi(s.lab_name);
  await notif({
    role: "praktikan",
    icon: "clock",
    title: "Sesi Presensi Ditutup",
    body: `Presensi ${course(d, s.course_id)?.name} Pertemuan ${s.meeting_number} di ${s.lab_name} telah diakhiri`,
    target_key: "detailAbsensi",
    course_id: s.course_id,
    meeting_number: s.meeting_number,
  });
}

/** Cocokkan isi QR dengan token sesi yang sedang dibuka, atau token tepat sebelum QR berganti. */
export function cekQr({ d }: K, mentah: string): Sesi {
  const kode = mentah.trim();
  const s = sesiAktif(d).find((x) => kode && (x.qr_token === kode || d.qrLama[x.id] === kode));
  if (!s) {
    throw new Error(
      /^ITLG-[A-Z0-9_]+-P(ERTEMUAN)?\d+-GEN\d+-\d+$/.test(kode) ? "QR tidak berlaku lagi, arahkan ke QR terbaru di layar asisten." : "QR tidak valid untuk sesi presensi ITLG.",
    );
  }
  if (Date.now() >= akhirPresensi(s)) throw new Error("Waktu presensi sudah habis.");
  return s;
}

export async function kirimPresensi({ d, saya }: K, s: Sesi, cara: { method: "qr" | "location"; lat?: number; lng?: number; jarak?: number }, ttd: Blob | null) {
  const aktif = sesiUntuk(d, s.course_id, s.meeting_number);
  if (!aktif) throw new Error("Sesi presensi sudah ditutup oleh asisten.");
  if (Date.now() >= akhirPresensi(aktif) + TENGGANG) throw new Error("Waktu presensi sudah habis. Hubungi asisten bila kamu hadir.");
  if (!(cara.method === "qr" ? aktif.allow_qr : aktif.allow_button)) throw new Error("Metode ini sedang dinonaktifkan oleh asisten.");
  if (ttd) {
    const { error } = await db().storage.from(BUCKET).upload(jalurTtd(s.course_id, s.meeting_number, saya.identifier), ttd, { contentType: "image/png", upsert: true });
    if (error) throw new Error(`Tanda tangan gagal disimpan ke server. ${ulangi}`);
  }
  const catatan = `Tercatat ${jam()} WIB melalui ${cara.method === "location" ? "tombol hadir & lokasi" : "pindai QR"}`;
  await kirim(
    db().from("attendance_records").upsert(
      {
        course_id: s.course_id,
        meeting_number: s.meeting_number,
        user_identifier: saya.identifier,
        user_name: saya.full_name,
        status: "hadir",
        method: cara.method,
        note: catatan,
        lat: cara.lat ?? null,
        lng: cara.lng ?? null,
        distance_m: cara.jarak ?? null,
        has_signature: ttd !== null,
        recorded_at: kiniIso(),
        updated_at: kiniIso(),
      },
      { onConflict: tigaKunci },
    ),
    `Presensi gagal tersimpan. ${ulangi}`,
  );
  await notif({
    role: "aslab",
    icon: "circle_check",
    title: `Presensi Tercatat • ${saya.full_name}`,
    body: `${course(d, s.course_id)?.name} Pertemuan ${s.meeting_number} (${saya.identifier}) • ${catatan}`,
    target_key: "detailPresensi",
    course_id: s.course_id,
    meeting_number: s.meeting_number,
  });
}

export const jalurTtd = (courseId: string, n: number, nim: string) => `tanda-tangan/${courseId}_p${n}_${nim.replace(/[^A-Za-z0-9_-]/g, "_")}.png`;

export async function ajukanIzin({ d, saya }: K, c: Praktikum, n: number, isi: { jenis: string; label: string; alasan: string; berkas: string | null; meja: number | null }) {
  if (presensiMilik(d, c.id, n, saya.identifier)?.status === "hadir") throw new Error("Kamu sudah tercatat hadir di pertemuan ini, jadi tidak perlu izin.");
  const siapa = { course_id: c.id, meeting_number: n, user_identifier: saya.identifier, user_name: saya.full_name };
  const gagal = `Pengajuan gagal terkirim. ${ulangi}`;
  await kirim(
    db().from("leave_requests").insert({ ...siapa, leave_type: isi.jenis, pertemuan_label: isi.label, note: isi.alasan, file_name: isi.berkas, desk_number: isi.meja, status: 0 }),
    gagal,
  );
  await kirim(
    db().from("attendance_records").upsert(
      { ...siapa, status: "pending", method: "izin", note: `Pengajuan ${isi.jenis} sedang diperiksa asisten`, has_signature: false, recorded_at: kiniIso(), updated_at: kiniIso() },
      { onConflict: tigaKunci },
    ),
    gagal,
  );
  await notif({
    role: "aslab",
    icon: "file",
    title: `Pengajuan ${isi.jenis} Baru`,
    body: `${saya.full_name} (${saya.identifier}) mengajukan ${isi.jenis} • Pertemuan ${n}`,
    target_key: "persetujuanIzin",
    important: true,
  });
}

export const kendala = (z: Izin) => /kendala/i.test(z.leave_type);

export async function putuskanIzin({ d, saya }: K, z: Izin, setuju: boolean) {
  if (tervalidasi(d, z.course_id)) throw new Error("Nilai praktikum ini sudah divalidasi dosen.");
  // Yang sudah tercatat hadir tetap hadir, apa pun keputusan izinnya.
  const lama = presensiMilik(d, z.course_id, z.meeting_number, z.user_identifier);
  const tetap = lama?.status === "hadir";
  const status: StatusHadir = setuju ? (kendala(z) ? "hadir" : "izin") : "alpa";
  const oleh = saya.full_name;
  const catatan = tetap
    ? `Pengajuan ${setuju ? "disetujui" : "ditolak"}; kehadiran yang sudah tercatat tetap berlaku`
    : setuju
      ? status === "hadir"
        ? `Ditandai hadir oleh ${oleh} (kendala perangkat)`
        : `Izin disetujui oleh ${oleh}`
      : `Pengajuan izin ditolak oleh ${oleh}`;
  const gagal = `Keputusan gagal disimpan. ${ulangi}`;
  const ke = setuju ? 1 : 2;
  await kirim(
    db()
      .from("leave_requests")
      .update({
        status: ke,
        decided_by: oleh,
        decision_history_json: [...(z.decision_history_json ?? []), { from_status: z.status, to_status: ke, decided_by: oleh, decided_at: kiniIso() }],
        updated_at: kiniIso(),
      })
      .eq("id", z.id),
    gagal,
  );
  if (!tetap) {
    await kirim(
      db().from("attendance_records").upsert(
        {
          course_id: z.course_id,
          meeting_number: z.meeting_number,
          user_identifier: z.user_identifier,
          user_name: z.user_name,
          status,
          method: status === "hadir" ? "manual" : "izin",
          note: catatan,
          has_signature: false,
          updated_by: oleh,
          recorded_at: kiniIso(),
          updated_at: kiniIso(),
        },
        { onConflict: tigaKunci },
      ),
      gagal,
    );
  }
  await notif({
    role: "praktikan",
    target_user: z.user_identifier,
    icon: setuju ? "circle_check" : "triangle_alert",
    title: `Pengajuan Izin ${setuju ? "Disetujui" : "Ditolak"}`,
    body: `${course(d, z.course_id)?.name} Pertemuan ${z.meeting_number}: ${catatan}`,
    target_key: "detailAbsensi",
    course_id: z.course_id,
    meeting_number: z.meeting_number,
    important: true,
  });
}

export async function ubahKehadiran({ d, saya }: K, courseId: string, n: number, baris: { nim: string; nama: string; status: StatusHadir }[]) {
  if (tervalidasi(d, courseId)) throw new Error("Nilai praktikum ini sudah divalidasi dosen.");
  if (!baris.length) return;
  await kirim(
    db().from("attendance_records").upsert(
      baris.map((b) => ({
        course_id: courseId,
        meeting_number: n,
        user_identifier: b.nim,
        user_name: b.nama,
        status: b.status,
        method: "manual" satisfies Presensi["method"],
        note: `Diperbarui oleh ${saya.full_name}`,
        has_signature: false,
        updated_by: saya.full_name,
        updated_at: kiniIso(),
      })),
      { onConflict: tigaKunci },
    ),
    `Perubahan presensi gagal disimpan. ${ulangi}`,
  );
}
