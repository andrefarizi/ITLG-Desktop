import { anggotaShift, inisial, samaNama } from "../hitung";
import type { Jadwal, PinjamRuang, Shift, TukarShift } from "../jenis";
import { db } from "../supabase";
import { BULAN, dariInput, hariTanggal, HARI, isoTanggal, jam, tanggal, wib } from "../waktu";
import { kiniIso, kirim, notif, type K } from "./dasar";

const ulangi = "Periksa koneksi lalu coba lagi.";

export async function terbitkanPengumuman({ saya }: K, isi: { courseId: string | null; penting: boolean; judul: string; isi: string }) {
  const tag = isi.penting ? "Penting" : "Umum";
  await kirim(
    db().from("announcements").insert({
      course_id: isi.courseId,
      category: isi.penting ? 3 : 2,
      tag,
      tag_red: isi.penting,
      title: isi.judul,
      body: isi.isi,
      author: `${saya.full_name} • Asisten Lab`,
      created_at: kiniIso(),
    }),
    `Pengumuman gagal dikirim. ${ulangi}`,
  );
  await notif({
    role: "praktikan",
    icon: "bullhorn_outline",
    title: `${tag}: ${isi.judul}`,
    body: isi.isi,
    target_key: "pengumuman",
    course_id: isi.courseId ?? undefined,
    important: isi.penting,
  });
}

/** Bentrok dengan peminjaman yang disetujui atau jadwal rutin di ruangan, hari, dan jam yang beririsan. */
export function bentrok({ d }: Pick<K, "d">, r: Pick<PinjamRuang, "id" | "lab_name" | "date_label" | "time_range" | "schedule_id">): string | null {
  const menit = (j: string) => {
    const [a, b] = j.trim().split(":").map(Number);
    return a * 60 + (b || 0);
  };
  const [a1, a2] = r.time_range.replace(" WIB", "").split(/[–-]/).map(menit);
  const irisan = (b1: number, b2: number) => a1 < b2 && b1 < a2;
  for (const x of d.ruang) {
    if (x.id === r.id || x.status !== "disetujui" || !samaNama(x.lab_name, r.lab_name) || !samaNama(x.date_label, r.date_label)) continue;
    const [b1, b2] = x.time_range.replace(" WIB", "").split(/[–-]/).map(menit);
    if (irisan(b1, b2)) return `Bentrok dengan peminjaman disetujui: ${x.title} (${x.time_range})`;
  }
  const hari = r.date_label.split(",")[0].trim();
  const s = d.jadwal.find((x) => x.id !== r.schedule_id && x.room === r.lab_name && x.day_short === hari && irisan(menit(x.start_time), menit(x.end_time)));
  return s ? `Bentrok dengan jadwal rutin: ${s.course_name} (${s.start_time}–${s.end_time})` : null;
}

/** Pindah jadwal menunggu persetujuan ruangan dari laboran; penerapannya oleh trigger di server. */
export async function ajukanPindah({ d, saya }: K, j: Jadwal, isi: { judul: string; alasan: string; tgl: string; mulai: string; selesai: string; ruang: string }) {
  const label = hariTanggal(dariInput(isi.tgl, "12:00"));
  if (!HARI.slice(0, 6).includes(label.slice(0, 3))) throw new Error("Pilih hari Senin sampai Sabtu.");
  if (isi.tgl < isoTanggal()) throw new Error("Tanggal baru sudah lewat.");
  if (isi.mulai >= isi.selesai) throw new Error("Jam selesai harus setelah jam mulai.");
  const r = { id: `room-req-${Date.now()}`, lab_name: isi.ruang, date_label: label, time_range: `${isi.mulai}–${isi.selesai}`, schedule_id: j.id };
  const masalah = bentrok({ d }, r);
  if (masalah) throw new Error(masalah);
  await kirim(
    db().from("room_booking_requests").insert({
      ...r,
      tag: "Pindah Jadwal",
      title: isi.judul,
      requester_initials: inisial(saya.full_name),
      requester_name: saya.full_name,
      requester_role: "Asisten Lab",
      reason: isi.alasan,
      status: "menunggu",
    }),
    `Permintaan jadwal gagal dikirim. ${ulangi}`,
  );
  await notif({
    role: "laboran",
    icon: "calendar",
    title: "Permintaan Peminjaman Ruangan",
    body: `${saya.full_name} • ${isi.ruang} (${label}, ${r.time_range})`,
    target_key: "ruangan",
    important: true,
  });
}

export async function putuskanRuang({ d }: K, r: PinjamRuang, setuju: boolean, catatan = "") {
  if (setuju) {
    const m = /(\d{1,2}) ([A-Za-z]{3}) (\d{4})/.exec(r.date_label);
    if (m) {
      const iso = `${m[3]}-${String(BULAN.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
      if (iso < isoTanggal()) throw new Error(`Tanggal peminjaman (${r.date_label}) sudah lewat.`);
    }
    const masalah = bentrok({ d }, r);
    if (masalah) throw new Error(masalah);
  }
  await kirim(
    db()
      .from("room_booking_requests")
      .update({ status: setuju ? "disetujui" : "ditolak", rejection_note: setuju ? r.rejection_note : catatan || null, updated_at: kiniIso() })
      .eq("id", r.id),
    `Keputusan gagal disimpan. ${ulangi}`,
  );
  const pindah = setuju ? d.jadwal.find((s) => s.id === r.schedule_id) : undefined;
  await notif(
    ...(pindah
      ? [
          {
            role: "praktikan" as const,
            icon: "bullhorn_outline",
            title: `Perubahan Jadwal: ${r.title}`,
            body: `${pindah.course_name} (${/Sesi \w+/.exec(pindah.kelas)?.[0] ?? pindah.kelas}) pindah ke ${r.date_label}, ${r.time_range} di ${r.lab_name}.`,
            target_key: "pengumuman",
            course_id: pindah.course_id,
            important: true,
          },
        ]
      : []),
    {
      role: "aslab",
      icon: setuju ? "circle_check" : "cross",
      title: `Peminjaman ${r.lab_name} ${setuju ? "Disetujui" : "Ditolak"}`,
      body: `${r.title} • ${r.date_label} (${r.time_range})${!setuju && catatan ? ` • Catatan: ${catatan}` : ""}`,
      target_key: "shiftJaga",
      important: true,
    },
  );
}

const depan = (n: string) => n.trim().split(" ")[0];

function masalahTukar(dari: Shift | undefined, ke: Shift | undefined, pemohon: string, tujuan: string): string | null {
  if (!dari || !ke || dari.id === ke.id) return "Pilih dua jadwal yang berbeda.";
  if (!anggotaShift(dari, pemohon) || !anggotaShift(ke, tujuan)) return "Jadwal sudah berubah sejak permintaan ini dibuat.";
  if (anggotaShift(dari, tujuan) !== anggotaShift(ke, pemohon)) return `${anggotaShift(dari, tujuan) ? tujuan : pemohon} sudah bertugas di jadwal itu.`;
  return null;
}

export async function ajukanTukar({ d, saya }: K, dari: Shift, ke: Shift, tujuan: string, alasan: string, label: (s: Shift) => string) {
  const masalah = masalahTukar(dari, ke, saya.full_name, tujuan);
  if (masalah) throw new Error(masalah);
  const nomor = Math.max(15, ...d.tukar.map((t) => Number(/\d+/.exec(t.swap_code)?.[0] ?? 0))) + 1;
  const kode = `#TJ-${String(nomor).padStart(3, "0")}`;
  await kirim(
    db().from("shift_swap_requests").insert({
      swap_code: kode,
      requester_id: saya.identifier,
      requester_name: saya.full_name,
      requester_initials: inisial(saya.full_name),
      target_name: tujuan,
      target_initials: inisial(tujuan),
      from_shift_id: dari.id,
      from_shift_label: label(dari),
      to_shift_id: ke.id,
      to_shift_label: label(ke),
      reason: alasan,
      status: "pending",
      meta_note: `Diajukan ${tanggal()} • Menunggu ${depan(tujuan)}`,
    }),
    `Permintaan tukar jadwal gagal dikirim. ${ulangi}`,
  );
  await notif(
    {
      role: "aslab",
      icon: "arrow_right_left",
      title: `Pengajuan Tukar Shift (${kode})`,
      body: `${saya.full_name} → ${tujuan} (${label(dari)} ↔ ${label(ke)})`,
      target_key: "shiftJaga",
      important: true,
    },
    {
      role: "laboran",
      icon: "arrow_right_left",
      title: `Pengajuan Tukar Shift Asisten (${kode})`,
      body: `${saya.full_name} mengajukan tukar shift dengan ${tujuan}`,
      target_key: "presensi",
    },
  );
}

/** Ganti `keluar` dengan `masuk`; bila keduanya sudah ada di shift itu, posisinya ditukar. */
function gantiAnggota(s: Shift, keluar: string, masuk: string) {
  const utama = samaNama(s.asisten_name, keluar);
  const berdua = anggotaShift(s, masuk);
  if (!utama && !berdua) return { partner_name: masuk };
  const nama = utama ? masuk : keluar;
  return { asisten_name: nama, asisten_initials: inisial(nama), ...(berdua ? { partner_name: utama ? keluar : masuk } : {}) };
}

export async function jawabTukar({ d, saya }: K, t: TukarShift, terima: boolean) {
  if (t.status !== "pending") throw new Error("Permintaan ini sudah dijawab.");
  if (!samaNama(t.target_name, saya.full_name)) throw new Error(`Hanya ${t.target_name} yang bisa menjawab permintaan ini.`);
  const dari = d.shift.find((s) => s.id === t.from_shift_id);
  const ke = d.shift.find((s) => s.id === t.to_shift_id);
  if (terima) {
    const masalah = masalahTukar(dari, ke, t.requester_name, t.target_name);
    if (masalah) throw new Error(masalah);
  }
  const gagal = `Keputusan tukar jadwal gagal disimpan. ${ulangi}`;
  if (terima && dari && ke) {
    await kirim(db().from("lab_shifts").update({ ...gantiAnggota(dari, t.requester_name, t.target_name), updated_at: kiniIso() }).eq("id", dari.id), gagal);
    await kirim(db().from("lab_shifts").update({ ...gantiAnggota(ke, t.target_name, t.requester_name), updated_at: kiniIso() }).eq("id", ke.id), gagal);
  }
  await kirim(
    db()
      .from("shift_swap_requests")
      .update({
        status: terima ? "approved" : "rejected",
        meta_note: `Diputuskan ${tanggal()} • ${terima ? "Disetujui" : "Ditolak"} ${depan(saya.full_name)}`,
        decided_at: kiniIso(),
      })
      .eq("swap_code", t.swap_code),
    gagal,
  );
  await notif(
    {
      role: "aslab",
      icon: terima ? "circle_check" : "cross",
      title: `Tukar Shift ${t.swap_code} ${terima ? "Disetujui" : "Ditolak"}`,
      body: `${t.requester_name} & ${t.target_name} (${t.from_shift_label} ↔ ${t.to_shift_label})`,
      target_key: "shiftJaga",
      important: true,
    },
    {
      role: "laboran",
      icon: "arrow_right_left",
      title: `Jadwal Shift Diperbarui (${t.swap_code})`,
      body: terima ? `${t.requester_name} bertukar shift dengan ${t.target_name}` : `Tukar shift ${t.requester_name} & ${t.target_name} ditolak`,
      target_key: "presensi",
      important: terima,
    },
  );
}

export const batalkanTukar = (t: TukarShift) =>
  kirim(
    db().from("shift_swap_requests").update({ status: "rejected", meta_note: `Dibatalkan ${tanggal()} oleh pemohon`, decided_at: kiniIso() }).eq("swap_code", t.swap_code).eq("status", "pending"),
    `Pembatalan tukar jadwal gagal disimpan. ${ulangi}`,
  );

export async function buatKode({ saya }: K): Promise<string> {
  const kode = `ITLG-${1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)}`;
  // Berlaku 3 jam, paling lambat 23:59 WIB hari ini.
  const nanti = Date.now() + 3 * 3600_000;
  const sampai = `${wib(nanti).getUTCDate() === wib().getUTCDate() ? jam(nanti) : "23:59"} WIB`;
  await kirim(
    db().from("assistant_access_codes").upsert({ id: "today", code: kode, valid_until: sampai, generated_by: saya.full_name, updated_at: kiniIso() }, { onConflict: "id" }),
    `Kode akses gagal disimpan. ${ulangi}`,
  );
  // Kodenya sengaja tidak dikirim lewat notifikasi agar tidak bisa check-in dari jauh.
  await notif({
    role: "aslab",
    icon: "key",
    title: "Kode Akses Shift Diperbarui",
    body: `Minta kode atau pindai QR dari Laboran di lab untuk check-in (berlaku s/d ${sampai}).`,
    target_key: "shiftJaga",
    important: true,
  });
  return sampai;
}

export function kodeHabis({ d }: Pick<K, "d">): boolean {
  const k = d.kode.find((x) => x.id === "today");
  if (!k || isoTanggal(k.updated_at) !== isoTanggal()) return true;
  const sampai = /\d{1,2}:\d{2}/.exec(k.valid_until)?.[0].padStart(5, "0");
  return sampai !== undefined && jam() > sampai;
}

export const isiQrAsisten = (kode: string) => `${kode}|T:${Math.floor(Date.now() / 60000)}`;

export async function ubahPresensiShift(s: Shift, status: Shift["attendance_status"]) {
  const pukul = jam();
  await kirim(
    db()
      .from("lab_shifts")
      .update({
        attendance_status: status,
        check_in_time: status === "belum" ? null : pukul,
        attendance_date: isoTanggal(),
        discipline_pct: status === "hadir" ? Math.min(100, s.discipline_pct + 2) : status === "terlambat" ? Math.max(50, s.discipline_pct - 4) : s.discipline_pct,
        updated_at: kiniIso(),
      })
      .eq("id", s.id),
    `Presensi asisten gagal disimpan. ${ulangi}`,
  );
  await notif({
    role: "aslab",
    icon: status === "hadir" ? "circle_check" : "clock",
    title: "Presensi Shift Diperbarui",
    body: `${s.asisten_name} • ${s.shift_label} (${s.room}): ${status === "hadir" ? `Hadir (${pukul})` : status === "terlambat" ? `Terlambat (${pukul})` : "Belum Hadir"}`,
    target_key: "shiftJaga",
  });
}

/** Check-in mengajar dengan isi QR laboran atau kode akses yang diketik. */
export async function checkIn(k: K, masukan: string, milik: Shift | undefined) {
  const isi = masukan.trim().toUpperCase();
  const kode = k.d.kode.find((x) => x.id === "today")?.code.toUpperCase();
  if (!isi) throw new Error("Masukkan kode akses dari Laboran.");
  if (!kode || kodeHabis(k)) throw new Error("Kode akses sudah kedaluwarsa. Minta Laboran membuat kode baru.");
  const qr = /^([A-Z0-9-]+)\|T:(\d+)$/.exec(isi);
  const cocok = qr ? qr[1] === kode && Math.abs(Math.floor(Date.now() / 60000) - Number(qr[2])) <= 1 : isi === kode;
  if (!cocok) throw new Error(qr ? "QR tidak cocok atau kedaluwarsa. Pindai QR terbaru dari Laboran." : "Kode akses tidak cocok. Periksa kode aktif di layar Laboran.");
  if (!milik) throw new Error("Tidak ada jadwal mengajar kamu hari ini.");
  await ubahPresensiShift(milik, "hadir");
  await notif({
    role: "laboran",
    icon: "key",
    title: "Check-In Asisten Berhasil",
    body: `${k.saya.full_name} check-in mengajar di ${milik.room} (${milik.shift_label}) dengan ${qr ? "QR" : "kode akses"}.`,
    target_key: "presensi",
  });
}
