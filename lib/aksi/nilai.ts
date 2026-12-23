import { berisiko, bobot, course, ringkasBobot, tervalidasi, validasi } from "../hitung";
import type { Arahan, Bobot, Praktikum, Sanggah } from "../jenis";
import { db } from "../supabase";
import { kiniIso, kirim, notif, type K } from "./dasar";
import { beriNilaiTugas } from "./praktikum";

const ulangi = "Periksa koneksi lalu coba lagi.";

export async function simpanBobot({ d, saya }: K, b: Bobot) {
  const total = b.tugas_pct + b.kuis_pct + b.uts_pct + b.uas_pct + b.presensi_pct;
  if (total !== 100) throw new Error(`Total persentase bobot nilai harus tepat 100% (saat ini ${total}%).`);
  if (tervalidasi(d, b.course_id)) throw new Error("Nilai akhir praktikum ini sudah divalidasi dosen sehingga bobot tidak dapat diubah.");
  await kirim(
    db().from("grade_weights").upsert(
      {
        course_id: b.course_id,
        tugas_pct: b.tugas_pct,
        kuis_pct: b.kuis_pct,
        uts_pct: b.uts_pct,
        uas_pct: b.uas_pct,
        presensi_pct: b.presensi_pct,
        updated_by: saya.full_name,
        updated_at: kiniIso(),
      },
      { onConflict: "course_id" },
    ),
    `Bobot nilai gagal disimpan ke server. ${ulangi}`,
  );
  await notif({
    role: "dosen",
    icon: "clipboard",
    title: `Bobot Nilai ${course(d, b.course_id)?.name} Diperbarui`,
    body: `${saya.full_name} memperbarui bobot: ${ringkasBobot(b)}.`,
    target_key: "validasi",
    course_id: b.course_id,
  });
}

export async function ajukanSanggah({ d, saya }: K, c: Praktikum, modul: number, isi: { komponen: string[]; alasan: string; bukti: string; nilai: number }) {
  if (tervalidasi(d, c.id)) throw new Error("Nilai sudah divalidasi dosen dan tidak dapat disanggah lagi.");
  await kirim(
    db().from("grade_appeals").insert({
      course_id: c.id,
      modul,
      user_identifier: saya.identifier,
      user_name: saya.full_name,
      components_json: isi.komponen,
      reason: isi.alasan,
      attachment_name: isi.bukti,
      current_score: isi.nilai,
      proposed_score: isi.nilai,
      status: "pending",
      created_at: kiniIso(),
    }),
    `Sanggahan gagal dikirim. ${ulangi}`,
  );
  await notif(
    {
      role: "aslab",
      icon: "chat_bubble",
      title: `Sanggahan Nilai Modul ${modul}`,
      body: `${saya.full_name} (${saya.identifier}) menyanggah ${isi.komponen.join(", ")} • ${c.name}`,
      target_key: "evaluasi",
      important: true,
    },
    { role: "dosen", icon: "clipboard", title: "Sanggahan Nilai Praktikan", body: `${saya.full_name} menyanggah nilai Modul ${modul} Praktikum ${c.name}`, target_key: "validasi" },
  );
}

/** Asisten memberi rekomendasi; dosen memberi keputusan akhir dan nilainya langsung berubah. */
export async function putuskanSanggah(k: K, s: Sanggah, setuju: boolean, skor: number, alasan: string) {
  const { d, saya } = k;
  const dosen = saya.role === "dosen";
  const oleh = saya.full_name.replace(/\.+$/, "");
  const komponen = s.components_json[0] ?? `Modul ${s.modul}`;
  const c = course(d, s.course_id)!;
  await kirim(
    db()
      .from("grade_appeals")
      .update({
        status: dosen ? (setuju ? "approved" : "rejected") : setuju ? "recommended_approve" : "recommended_reject",
        proposed_score: skor,
        assistant_recommendation: dosen
          ? s.assistant_recommendation
          : setuju
            ? `Rekomendasi Asisten (${saya.full_name}): setujui (${skor}), rubrik poin sudah terpenuhi.`
            : `Rekomendasi Asisten (${saya.full_name}): tolak${alasan ? ` • ${alasan}` : ""}.`,
        ...(alasan ? { rejection_reason: alasan } : {}),
        ...(dosen ? { decided_by: saya.full_name } : {}),
        updated_at: kiniIso(),
      })
      .eq("id", s.id),
    `Keputusan sanggahan gagal disimpan. ${ulangi}`,
  );
  const dasar = { course_id: s.course_id, meeting_number: s.modul, important: true };
  if (!dosen) {
    await notif({
      ...dasar,
      role: "dosen",
      icon: "clipboard",
      title: "Rekomendasi Sanggahan dari Asisten",
      body: `${saya.full_name} meninjau sanggahan ${s.user_name} (${komponen}): ${setuju ? `rekomendasi setujui (${skor})` : "rekomendasi tolak"}. Menunggu keputusan akhir Anda.`,
      target_key: "validasi",
    });
    return;
  }
  if (setuju) {
    await beriNilaiTugas(k, c, s.modul, { nim: s.user_identifier, nama: s.user_name }, skor, `Nilai diperbarui melalui keputusan sanggahan oleh ${saya.full_name}`);
    const { error } = await db().from("grade_change_logs").insert({
      course_id: s.course_id,
      modul: s.modul,
      user_identifier: s.user_identifier,
      user_name: s.user_name,
      old_score: s.current_score,
      new_score: skor,
      changed_by: saya.full_name,
      reason: `Keputusan akhir sanggahan nilai disetujui (${komponen})`,
    });
    if (error) console.warn("[ITLG] Riwayat perubahan nilai gagal dicatat:", error.message);
  }
  await notif(
    {
      ...dasar,
      role: "praktikan",
      target_user: s.user_identifier,
      icon: setuju ? "circle_check" : "info",
      title: `Sanggahan Nilai ${setuju ? "Disetujui" : "Ditolak"}`,
      body: setuju ? `Nilai ${komponen} diperbarui menjadi ${skor} oleh ${oleh}.` : `Sanggahan ${komponen} ditolak oleh ${oleh}.${alasan ? ` Alasan: ${alasan}` : ""}`,
      target_key: "detailNilai",
    },
    {
      ...dasar,
      role: "aslab",
      icon: "circle_check",
      title: "Keputusan Akhir Sanggahan oleh Dosen",
      body: `${s.user_name} (${komponen}): ${setuju ? `Disetujui (${skor})` : "Ditolak"} oleh ${oleh}.`,
      target_key: "evaluasi",
    },
  );
}

/** Alasan nilai belum boleh divalidasi, atau null bila sudah boleh. */
export function masalahValidasi({ d }: Pick<K, "d">, id: string): string | null {
  if (validasi(d, id).status === "revision_requested") return "Revisi masih berjalan. Tunggu asisten mengajukan ulang nilai sebelum validasi.";
  const ada = d.tugas.some((t) => t.course_id === id && t.status === "graded") || d.hasil.some((h) => h.course_id === id && h.status === "graded") || (bobot(d, id).kuis_pct > 0 && d.kuis.some((q) => q.course_id === id));
  return ada ? null : "Belum ada nilai yang bisa divalidasi di praktikum ini.";
}
export const belumDinilai = ({ d }: Pick<K, "d">, id: string) =>
  d.tugas.filter((t) => t.course_id === id && t.status === "submitted").length + d.hasil.filter((h) => h.course_id === id && h.status !== "graded").length;

export async function validasiNilai(k: K, c: Praktikum) {
  const masalah = masalahValidasi(k, c.id);
  if (masalah) throw new Error(masalah);
  await kirim(
    db().from("grade_validations").upsert({ course_id: c.id, status: "validated", validated_by: k.saya.full_name, updated_at: kiniIso() }, { onConflict: "course_id" }),
    `Validasi gagal disimpan. ${ulangi}`,
  );
  await notif(
    {
      role: "aslab",
      icon: "circle_check",
      title: "Nilai Akhir Tervalidasi Dosen",
      body: `Nilai akhir ${c.name} (${c.code}) telah disahkan oleh ${k.saya.full_name}`,
      target_key: "evaluasi",
      course_id: c.id,
      important: true,
    },
    { role: "praktikan", icon: "trophy", title: "Nilai Akhir Praktikum Tervalidasi", body: `Nilai akhir Praktikum ${c.name} sudah disahkan dosen`, target_key: "detailNilai", course_id: c.id, important: true },
  );
}

export async function mintaRevisi({ saya }: K, c: Praktikum, bagian: string, catatan: string, asisten: string[]) {
  await kirim(
    db()
      .from("grade_validations")
      .upsert({ course_id: c.id, status: "revision_requested", revision_part: bagian, revision_note: catatan, validated_by: saya.full_name, updated_at: kiniIso() }, { onConflict: "course_id" }),
    `Permintaan revisi gagal dikirim. ${ulangi}`,
  );
  await notif({
    role: "aslab",
    icon: "pencil",
    title: `Revisi ${bagian} Diminta Dosen`,
    body: `${c.name} (${asisten.join(", ")}): ${catatan}`,
    target_key: "evaluasi",
    course_id: c.id,
    important: true,
  });
}

export async function ajukanUlang({ saya }: K, c: Praktikum) {
  await kirim(
    db().from("grade_validations").upsert({ course_id: c.id, status: "pending", validated_by: saya.full_name, updated_at: kiniIso() }, { onConflict: "course_id" }),
    `Rekap gagal diajukan ulang. ${ulangi}`,
  );
  await notif({
    role: "dosen",
    icon: "shield_check_outline",
    title: "Rekap Nilai Diajukan Ulang",
    body: `Praktikum ${c.name} • diajukan ulang oleh ${saya.full_name} untuk validasi.`,
    target_key: "validasi",
    important: true,
  });
}

export async function kirimArahan(siswa: ReturnType<typeof berisiko>[number], asisten: string, jenis: string, pesan: string) {
  await kirim(
    db().from("assistant_followups").insert({ student_nim: siswa.nim, student_name: siswa.nama, assistant_name: asisten, followup_type: jenis, message: pesan, status: "pending", created_at: kiniIso() }),
    `Tindak lanjut gagal dikirim. ${ulangi}`,
  );
  const hadir = /hadir/i.test(jenis);
  await notif(
    {
      role: "aslab",
      icon: "chat_bubble",
      title: `Tindak Lanjut Dosen: ${jenis}`,
      body: `Untuk ${siswa.nama} (${siswa.nim}) • ke ${asisten}: ${pesan}`,
      target_key: hadir ? "detailPresensi" : "evaluasi",
      important: true,
    },
    {
      role: "praktikan",
      target_user: siswa.nim,
      icon: "chat_bubble",
      title: `Arahan Dosen: ${jenis}`,
      body: `Koordinasi dengan ${asisten}: ${pesan}`,
      target_key: hadir ? "detailAbsensi" : "detailNilai",
      important: true,
    },
  );
}

export async function arahanSelesai({ saya }: K, a: Arahan) {
  await kirim(db().from("assistant_followups").update({ status: "done" }).eq("id", a.id), `Status tindak lanjut gagal disimpan. ${ulangi}`);
  await notif({ role: "dosen", icon: "circle_check", title: "Arahan Ditindaklanjuti", body: `${saya.full_name} menindaklanjuti arahan untuk ${a.student_name}.`, target_key: "peringatan" });
}
