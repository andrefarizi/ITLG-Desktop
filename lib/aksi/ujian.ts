import { hasilMilik, tervalidasi } from "../hitung";
import type { Berkas, HasilUjian, Praktikum, Ujian } from "../jenis";
import { db } from "../supabase";
import { tanggalJam } from "../waktu";
import { kiniIso, kirim, notif, type K } from "./dasar";

export const NAMA_UJIAN = { uts: "UTS", uas: "UAS" } as const;
const dua = { onConflict: "exam_id,user_identifier" };

export async function simpanUjian({ d }: K, c: Praktikum, u: Ujian) {
  const ubah = d.ujian.some((x) => x.id === u.id);
  const nama = NAMA_UJIAN[u.exam_kind];
  await kirim(db().from("praktikum_exams").upsert({ ...u, updated_at: kiniIso() }, { onConflict: "id" }), `Gagal menyimpan ${nama} ke server. Periksa koneksi internet lalu coba lagi.`);
  await notif({
    role: "praktikan",
    icon: "trophy",
    title: `${nama} ${c.name} ${ubah ? "Diperbarui" : "Tersedia"}`,
    body: `${u.title} (${u.exam_type === "pilgan" ? "Pilihan Ganda" : "Project"}) • Tutup ${tanggalJam(u.close_at)}`,
    target_key: "detailPraktikum",
    course_id: c.id,
    course_name: c.name,
    important: true,
  });
}

export const hapusUjian = (id: string) => kirim(db().from("praktikum_exams").delete().eq("id", id), "Gagal menghapus ujian dari server.");

/** Nilai pilihan ganda dihitung server dari kunci yang tidak pernah dikirim ke peramban. */
export async function kumpulkanPilgan({ saya }: K, c: Praktikum, u: Ujian, isi: { jawaban: Record<string, number>; detik: number; pelanggaran: number; otomatis: boolean }): Promise<HasilUjian> {
  const nama = NAMA_UJIAN[u.exam_kind];
  const gagal = `Jawaban ${nama} gagal disimpan ke server. Coba lagi.`;
  const r = await kirim(
    db()
      .from("exam_submissions")
      .upsert(
        {
          exam_id: u.id,
          course_id: c.id,
          exam_kind: u.exam_kind,
          submission_type: "pilgan",
          user_identifier: saya.identifier,
          user_name: saya.full_name,
          answers_json: isi.jawaban,
          duration_seconds: isi.detik,
          violation_count: isi.pelanggaran,
          auto_submitted_by_violation: isi.otomatis,
          note: isi.pelanggaran ? `Pengamanan ujian: keluar aplikasi ${isi.pelanggaran}x${isi.otomatis ? " (dikumpulkan otomatis)" : ""}` : "",
          status: "graded",
          submitted_at: kiniIso(),
          updated_at: kiniIso(),
        },
        dua,
      )
      .select()
      .single<HasilUjian>(),
    gagal,
  );
  if (!r) throw new Error(gagal);
  await notif({
    role: "aslab",
    icon: isi.otomatis ? "triangle_alert" : "trophy",
    title: isi.otomatis ? `Peringatan ${nama} (${c.name})` : `${nama} Dikerjakan (${c.name})`,
    body: isi.otomatis
      ? `${saya.full_name} keluar aplikasi ${isi.pelanggaran}x; ${u.title} dikumpulkan otomatis (skor ${r.score ?? 0} / 100)`
      : `${saya.full_name} menyelesaikan ${u.title} dengan skor ${r.score ?? 0} / 100`,
    target_key: "hasilKuis",
    course_id: c.id,
    course_name: c.name,
    important: isi.otomatis,
  });
  return r;
}

export type IsiProject = { nama: string; files: Berkas[]; github: string; figma: string; lain: string; catatan: string };

export async function kumpulkanProject({ d, saya }: K, c: Praktikum, u: Ujian, isi: IsiProject) {
  const lama = hasilMilik(d, u.id, saya.identifier);
  const nama = NAMA_UJIAN[u.exam_kind];
  await kirim(
    db().from("exam_submissions").upsert(
      {
        exam_id: u.id,
        course_id: c.id,
        exam_kind: u.exam_kind,
        submission_type: "project",
        user_identifier: saya.identifier,
        user_name: saya.full_name,
        project_name: isi.nama,
        files_json: isi.files,
        github_url: isi.github,
        figma_url: isi.figma,
        project_url: isi.lain,
        note: isi.catatan,
        status: lama?.status === "graded" ? "graded" : "submitted",
        ...(lama?.score != null ? { score: lama.score } : {}),
        ...(lama?.feedback != null ? { feedback: lama.feedback } : {}),
        submitted_at: lama?.submitted_at ?? kiniIso(),
        updated_at: kiniIso(),
      },
      dua,
    ),
    `Project ${nama} gagal disimpan ke server. Coba lagi.`,
  );
  await notif({
    role: "aslab",
    icon: "clipboard",
    title: `Project ${nama} Dikumpulkan`,
    body: `${saya.full_name} mengumpulkan "${isi.nama}" (${c.name})`,
    target_key: "evaluasi",
    course_id: c.id,
    course_name: c.name,
    important: true,
  });
}

export async function beriNilaiProject({ d }: K, c: Praktikum, u: Ujian, h: HasilUjian, skor: number, catatan: string) {
  if (tervalidasi(d, c.id)) throw new Error("Nilai kelas ini sudah divalidasi dosen dan tidak dapat diubah.");
  const nama = NAMA_UJIAN[u.exam_kind];
  await kirim(
    db().from("exam_submissions").update({ status: "graded", score: skor, feedback: catatan, updated_at: kiniIso() }).eq("exam_id", u.id).eq("user_identifier", h.user_identifier),
    `Nilai ${nama} gagal disimpan ke server. Coba lagi.`,
  );
  await notif({
    role: "praktikan",
    target_user: h.user_identifier,
    icon: "trophy",
    title: `Nilai ${nama} Tersedia`,
    body: `Praktikum ${c.name}: nilai ${u.title} anda ${skor} / 100 telah dipublikasikan`,
    target_key: "detailNilai",
    course_id: c.id,
    course_name: c.name,
    important: true,
  });
}
