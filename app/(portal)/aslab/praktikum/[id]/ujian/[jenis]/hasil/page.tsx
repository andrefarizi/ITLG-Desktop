"use client";

import { notFound, useParams } from "next/navigation";
import { Aksi, Kartu, Kepala, Lencana, Orang, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { HasilPilgan } from "@/components/hasil-pilgan";
import { NAMA_UJIAN } from "@/lib/aksi/ujian";
import { desimal, kunciUjian, rerata, ujianDari } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { tanggalJam } from "@/lib/waktu";

export default function HasilUjianPage() {
  const { d, c } = usePraktikum();
  const jenis = useParams<{ jenis: string }>().jenis;
  const u = ujianDari(d, c.id).find((x) => x.exam_kind === jenis);
  if (!u) notFound();
  const nama = NAMA_UJIAN[u.exam_kind];
  const ke = `/aslab/praktikum/${c.id}`;
  const hasil = d.hasil.filter((h) => h.exam_id === u.id);
  const jejak: [string, string?][] = [["Praktikum", "/aslab/praktikum"], [c.name, ke], [`Hasil ${nama}`]];
  if (u.exam_type === "pilgan") {
    return <HasilPilgan jejak={jejak} kembali={ke} judul={`Hasil ${nama}`} sub={u.title} soal={u.questions_json.map((s, i) => ({ teks: s.text, opsi: s.options, kunci: kunciUjian(d, u, i) }))} hasil={hasil} />;
  }
  const dinilai = hasil.filter((h) => h.status === "graded");
  return (
    <>
      <Kepala jejak={jejak} kembali={ke} judul={`Evaluasi Project ${nama}`} sub={u.title} />
      <Statistik n={3}>
        <Stat label="Terkumpul" nilai={hasil.length} ket="project" ikon="clipboard" nada="biru" />
        <Stat label="Perlu Dinilai" nilai={hasil.length - dinilai.length} ket="project" ikon="clock" nada="kuning" />
        <Stat label="Rata-rata" nilai={desimal(rerata(dinilai.map((h) => h.score ?? 0)))} ket="dari skala 100" ikon="trophy" nada="hijau" />
      </Statistik>
      <Kartu rapat judul="Project Praktikan">
        <Tabel
          kosong="Belum ada project yang dikumpulkan."
          kolom={["Praktikan", "Project", "Dikumpulkan", "Status", ">"]}
          baris={hasil.map((h) => ({ id: h.user_identifier, sel: [<Orang key="o" nama={h.user_name} sub={h.user_identifier} />, h.project_name, tanggalJam(h.submitted_at), <Lencana key="s" nada={h.status === "graded" ? "hijau" : "kuning"}>{h.status === "graded" ? `Nilai ${h.score}` : "Menunggu"}</Lencana>, <Aksi key="a"><Tombol kecil jenis={h.status === "graded" ? "biasa" : "utama"} href={`${ke}/ujian/${jenis}/hasil/${h.user_identifier}`}>{h.status === "graded" ? "Lihat / Ubah" : "Beri Nilai"}</Tombol></Aksi>] }))}
        />
      </Kartu>
    </>
  );
}
