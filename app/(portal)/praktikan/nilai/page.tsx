"use client";

import { Aksi, Kartu, Kepala, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { useData } from "@/lib/data";
import { desimal, judulTugas, nilaiPraktikan, pertemuanDari, rerata, tervalidasi } from "@/lib/hitung";

export default function Nilai() {
  const { d, saya } = useData();
  const milik = d.tugas.filter((t) => t.user_identifier === saya.identifier);
  const skor = (id?: string) => milik.filter((t) => (!id || t.course_id === id) && t.status === "graded" && t.score !== null).map((t) => t.score as number);
  return (
    <>
      <Kepala judul="Nilai" sub={`Ringkasan nilai praktikum ${d.courses[0]?.semester ?? ""}`} />
      <Statistik>
        <Stat label="Nilai Rata-rata Anda" nilai={desimal(rerata(skor()))} ket="dari 100" ikon="trophy" />
        <Stat label="Praktikum" nilai={d.courses.length} ket="diikuti semester ini" ikon="book_open" nada="biru" />
        <Stat label="Dinilai" nilai={skor().length} ket="tugas" ikon="circle_check" nada="hijau" />
        <Stat label="Menunggu" nilai={milik.filter((t) => t.status === "submitted").length} ket="tugas" ikon="clock" nada="kuning" />
      </Statistik>
      <Kartu rapat judul="Nilai per Praktikum" sub={`${d.courses.length} Praktikum`}>
        <Tabel
          kolom={["Praktikum", "Asisten", "Dinilai", "Rata-rata", "Nilai Akhir", ">"]}
          baris={d.courses.map((c) => {
            const s = skor(c.id);
            const n = nilaiPraktikan(d, c.id, saya.identifier);
            return {
              id: c.id,
              sel: [
                <Sel key="p" atas={c.name} bawah={c.code} />,
                c.asisten_name,
                `${s.length} / ${pertemuanDari(d, c.id).filter((m) => judulTugas(c, m)).length}`,
                <b key="r" className="text-tinta">{desimal(rerata(s))}</b>,
                tervalidasi(d, c.id) ? <Lencana key="a" nada="hijau">{n.akhir ?? "–"} • {n.huruf}</Lencana> : <Lencana key="a">Belum Divalidasi</Lencana>,
                <Aksi key="b"><Tombol kecil href={`/praktikan/nilai/${c.id}`}>Detail</Tombol></Aksi>,
              ],
            };
          })}
        />
      </Kartu>
    </>
  );
}
