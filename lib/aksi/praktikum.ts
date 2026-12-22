import { course, kuisMilik, soalUntuk, tervalidasi, pertemuan } from "../hitung";
import type { Berkas, Kuis, Pertemuan, Praktikum } from "../jenis";
import { db } from "../supabase";
import { kiniIso, kirim, notif, type K } from "./dasar";

const ulangi = "Periksa koneksi lalu coba lagi.";
const tigaKunci = "course_id,meeting_number,user_identifier";

export async function kumpulkanTugas({ saya }: K, c: Praktikum, n: number, isi: { files: Berkas[]; repo: string; catatan: string }) {
  await kirim(
    db().from("tugas_submissions").upsert(
      {
        course_id: c.id,
        meeting_number: n,
        user_identifier: saya.identifier,
        user_name: saya.full_name,
        files_json: isi.files,
        repo_url: isi.repo,
        note: isi.catatan,
        status: "submitted",
        updated_at: kiniIso(),
      },
      { onConflict: tigaKunci },
    ),
    `Tugas gagal dikumpulkan. ${ulangi}`,
  );
  await notif({
    role: "aslab",
    icon: "clipboard",
    title: "Tugas Baru Dikumpulkan",
    body: `${saya.full_name} (${saya.identifier}) mengunggah Tugas ${n} • ${c.name}`,
    target_key: "evaluasi",
    course_id: c.id,
    meeting_number: n,
    important: true,
  });
}

export const batalkanTugas = ({ saya }: K, courseId: string, n: number) =>
  kirim(
    db()
      .from("tugas_submissions")
      .update({ status: "cancelled", updated_at: kiniIso() })
      .eq("course_id", courseId)
      .eq("meeting_number", n)
      .eq("user_identifier", saya.identifier),
    `Pengumpulan gagal dibatalkan. ${ulangi}`,
  );

/** Nilai kuis dihitung server; yang dikirim dari sini hanya jawabannya. */
export async function kumpulkanKuis({ d, saya }: K, c: Praktikum, n: number, isi: { jawaban: Record<string, number>; detik: number; pelanggaran: number; otomatis: boolean }) {
  const ada = kuisMilik(d, c.id, n, saya.identifier);
  if (ada) return ada;
  const r = await kirim(
    db()
      .from("kuis_attempts")
      .upsert(
        {
          course_id: c.id,
          meeting_number: n,
          user_identifier: saya.identifier,
          user_name: saya.full_name,
          answers_json: isi.jawaban,
          duration_seconds: isi.detik,
          violation_count: isi.pelanggaran,
          auto_submitted_by_violation: isi.otomatis,
          submitted_at: kiniIso(),
        },
        { onConflict: tigaKunci },
      )
      .select()
      .single<Kuis>(),
    `Jawaban kuis gagal dikirim. ${ulangi}`,
  );
  if (!r) throw new Error(`Jawaban kuis gagal dikirim. ${ulangi}`);
  await notif({
    role: "aslab",
    icon: isi.otomatis ? "triangle_alert" : "question",
    title: `${isi.otomatis ? "Peringatan Kuis" : "Kuis Diselesaikan"} • ${saya.full_name}`,
    body: isi.otomatis
      ? `${c.name} Modul ${n} • Keluar aplikasi ${isi.pelanggaran}x, kuis dikumpulkan otomatis (Skor ${r.score})`
      : `${c.name} Modul ${n} • Skor ${r.score} (${r.correct_count}/${soalUntuk(d, c.id, n).length} benar)`,
    target_key: "hasilKuis",
    course_id: c.id,
    meeting_number: n,
    important: isi.otomatis,
  });
  return r;
}

export async function beriRating({ saya }: K, c: Praktikum, r: number[], komentar: string) {
  await kirim(
    db().from("asisten_ratings").upsert(
      {
        course_id: c.id,
        asisten_name: c.asisten_name,
        user_identifier: saya.identifier,
        rating_materi: r[0],
        rating_penjelasan: r[1],
        rating_waktu: r[2],
        rating_kesigapan: r[3],
        comment: komentar,
        created_at: kiniIso(),
      },
      { onConflict: "course_id,user_identifier" },
    ),
    `Penilaian gagal dikirim. ${ulangi}`,
  );
  const rata = (r.reduce((a, b) => a + b, 0) / 4).toFixed(1).replace(".", ",");
  await notif(
    {
      role: "aslab",
      icon: "star",
      title: `Evaluasi Kinerja Baru (${rata}/5 ★)`,
      body: `Praktikum ${c.name} menerima penilaian anonim baru${komentar ? ` • "${komentar}"` : ""}`,
      target_key: "evaluasi",
    },
    {
      role: "dosen",
      icon: "star",
      title: `Evaluasi Asisten: ${c.asisten_name} (${rata}/5 ★)`,
      body: `Praktikum ${c.name}${komentar ? ` • ${komentar}` : " • Penilaian kinerja asisten diperbarui"}`,
      target_key: "laporan",
    },
  );
}

export async function beriNilaiTugas({ d }: K, c: Praktikum, n: number, siswa: { nim: string; nama: string }, skor: number, catatan: string) {
  await kirim(
    db().from("tugas_submissions").upsert(
      { course_id: c.id, meeting_number: n, user_identifier: siswa.nim, user_name: siswa.nama, status: "graded", score: skor, feedback: catatan, updated_at: kiniIso() },
      { onConflict: tigaKunci },
    ),
    `Nilai gagal disimpan. ${ulangi}`,
  );
  const dasar = { course_id: c.id, meeting_number: n, course_name: c.name };
  await notif(
    {
      ...dasar,
      role: "praktikan",
      target_user: siswa.nim,
      icon: "trophy",
      title: `Nilai Modul ${n} Tersedia`,
      body: `Praktikum ${c.name}: nilai anda ${skor} / 100 telah dipublikasikan`,
      target_key: "detailNilai",
      important: true,
    },
    {
      ...dasar,
      role: "dosen",
      icon: "circle_check",
      title: `Penilaian Modul ${n} Diperbarui`,
      body: `${siswa.nama} (${c.name}) dinilai ${skor} / 100 oleh asisten`,
      target_key: "validasi",
    },
  );
  // Sanggahan yang masih menunggu untuk modul ini ikut selesai.
  const ajuan = d.sanggah.find((s) => s.course_id === c.id && s.modul === n && s.user_identifier === siswa.nim && s.status === "pending");
  if (!ajuan) return;
  await kirim(db().from("grade_appeals").update({ status: "resolved", updated_at: kiniIso() }).eq("id", ajuan.id), "Nilai tersimpan, tetapi status sanggahan gagal diperbarui.");
  await notif({
    role: "praktikan",
    target_user: siswa.nim,
    icon: "circle_check",
    title: `Sanggahan Modul ${n} Diselesaikan`,
    body: `Praktikum ${c.name}: nilai diperbarui menjadi ${skor} / 100${catatan ? ` • ${catatan}` : ""}`,
    target_key: "detailNilai",
    important: true,
  });
}

export async function tambahPertemuan({ d }: K, courseId: string, n: number, topik: string, tanggal: string) {
  if (n < 1 || n > 12) throw new Error("Nomor pertemuan harus antara 1 dan 12.");
  if (pertemuan(d, courseId, n)) throw new Error(`Pertemuan ${n} sudah tersedia.`);
  await kirim(
    db().from("praktikum_meetings").insert({
      id: `${courseId}-m${n}`,
      course_id: courseId,
      meeting_number: n,
      module_title: `Modul ${n} • ${topik}`,
      date_label: tanggal,
      attend_status: "upcoming",
      materi_title: "",
      materi_file: "",
      tugas_title: "",
      tugas_deadline: "",
      kuis_title: "",
      updated_at: kiniIso(),
    }),
    `Pertemuan gagal disimpan ke server. ${ulangi}`,
  );
}

export type JenisMateri = 0 | 1 | 2;
export const NAMA_MATERI = ["Modul", "Tugas", "Kuis"] as const;
export type SoalBaru = { text: string; options: string[]; answer: number };

/** Simpan modul (0), tugas (1), atau kuis (2) sebuah pertemuan. */
export async function simpanMateri(
  k: K,
  m: Pertemuan,
  jenis: JenisMateri,
  isi: { judul: string; deskripsi: string; files?: Berkas[]; tenggat?: string; menit?: number; soal?: SoalBaru[] },
) {
  const c = course(k.d, m.course_id)!;
  const kini = kiniIso();
  const n = m.meeting_number;
  const patch: Record<string, unknown> = { updated_at: kini };
  const ringkas: Record<string, unknown> = { updated_at: kini };
  if (isi.deskripsi) patch.description = isi.deskripsi;
  if (jenis < 2) patch.lampiran_json = { ...m.lampiran_json, [["modul", "tugas"][jenis]]: isi.files ?? [] };
  if (jenis === 0) {
    Object.assign(patch, { module_title: `Modul ${n} • ${isi.judul}`, materi_title: isi.judul });
    Object.assign(ringkas, { modul_title: isi.judul, materi_title: isi.judul });
    if (isi.deskripsi) ringkas.modul_desc = isi.deskripsi;
    if (isi.files?.[0]) patch.materi_file = ringkas.materi_file = isi.files[0].name;
  } else if (jenis === 1) {
    Object.assign(patch, { tugas_title: isi.judul, tugas_deadline: isi.tenggat ?? m.tugas_deadline });
    Object.assign(ringkas, { tugas_title: isi.judul, tugas_deadline: isi.tenggat ?? m.tugas_deadline });
  } else {
    Object.assign(patch, { kuis_title: isi.judul, kuis_durasi: isi.menit ?? m.kuis_durasi });
    ringkas.pre_test_title = isi.judul;
  }
  const gagal = `Materi gagal disimpan ke server. ${ulangi}`;
  // Soal lebih dulu, supaya kuis tidak pernah terbit tanpa soalnya.
  if (jenis === 2 && isi.soal?.length) {
    await kirim(
      db().from("quiz_questions").upsert(
        isi.soal.map((s, i) => ({ course_id: m.course_id, meeting_number: n, position: i, question: s.text, options: s.options, answer_index: s.answer, updated_at: kini })),
        { onConflict: "course_id,meeting_number,position" },
      ),
      `Soal gagal disimpan ke server. ${ulangi}`,
    );
    await kirim(db().from("quiz_questions").delete().eq("course_id", m.course_id).eq("meeting_number", n).gte("position", isi.soal.length), gagal);
  }
  await kirim(db().from("praktikum_meetings").update(patch).eq("course_id", m.course_id).eq("meeting_number", n), gagal);
  // Aplikasi mobile menampilkan ringkasan praktikum dari pertemuan 4.
  if (n === 4) await kirim(db().from("praktikum_courses").update(ringkas).eq("id", m.course_id), gagal);
  await notif({
    role: "praktikan",
    icon: ["book_open", "clipboard", "question"][jenis],
    title: `${NAMA_MATERI[jenis]} Diperbarui: ${isi.judul}`,
    body: `Praktikum ${c.name} • Pertemuan ${n} telah diperbarui asisten`,
    target_key: jenis === 2 ? "kuis" : "editTugas",
    course_id: c.id,
    meeting_number: n,
    course_name: c.name,
    important: true,
  });
}

export async function hapusMateri(m: Pertemuan, jenis: JenisMateri) {
  const lampiran = { ...m.lampiran_json };
  delete lampiran[["modul", "tugas", "kuis"][jenis]];
  const patch = [
    { module_title: `Modul ${m.meeting_number}`, materi_title: "", materi_file: "" },
    { tugas_title: "", tugas_deadline: "" },
    { kuis_title: "" },
  ][jenis];
  await kirim(
    db().from("praktikum_meetings").update({ ...patch, lampiran_json: lampiran, updated_at: kiniIso() }).eq("course_id", m.course_id).eq("meeting_number", m.meeting_number),
    `Gagal menghapus di server. ${ulangi}`,
  );
}

/** Alasan nilai tidak bisa diubah asisten, atau null bila masih bisa. */
export const terkunci = (k: K, courseId: string) => (tervalidasi(k.d, courseId) ? "Nilai kelas ini sudah divalidasi dosen dan tidak dapat diubah." : null);
