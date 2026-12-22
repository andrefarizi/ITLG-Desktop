"use client";

import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Lencana, Orang, Stat, Statistik, Tabel, Tombol, cx } from "@/components/dasar";
import { Cari, Pilih, Tab } from "@/components/formulir";
import { useData } from "@/lib/data";
import { berisiko } from "@/lib/hitung";

export default function Peringatan() {
  const { d } = useData();
  const [tab, setTab] = useState<"semua" | "hadir" | "nilai">("semua");
  const [q, setQ] = useState("");
  const [id, setId] = useState("");
  const semua = berisiko(d);
  const rendahHadir = semua.filter((r) => r.hadir < 75);
  const rendahNilai = semua.filter((r) => r.nilai !== null && r.nilai < 70);
  const isi = { semua, hadir: rendahHadir, nilai: rendahNilai }[tab].filter((r) => (!id || r.course.id === id) && `${r.nama} ${r.nim}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Kepala judul="Peringatan Dini" sub="Praktikan yang perlu didampingi sebelum akhir semester" />
      <Statistik n={3}>
        <Stat label="Risiko Tinggi" nilai={semua.filter((r) => r.tinggi).length} ket="kehadiran dan nilai rendah" ikon="triangle_alert" />
        <Stat label="Kehadiran Rendah" nilai={rendahHadir.length} ket="di bawah 75%" ikon="person_cross" nada="kuning" />
        <Stat label="Nilai Rendah" nilai={rendahNilai.length} ket="rata-rata tugas di bawah 70" ikon="chart_bar" nada="biru" />
      </Statistik>
      <Info>Batas aman: kehadiran minimal 75% dan rata-rata nilai tugas minimal 70.</Info>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tab nilai={tab} ubah={setTab} pilihan={[["semua", `Semua (${semua.length})`], ["hadir", "Kehadiran"], ["nilai", "Nilai"]]} />
        <div className="flex flex-wrap gap-3"><Pilih aria-label="Saring praktikum" className="w-52" value={id} onChange={(e) => setId(e.target.value)} pilihan={[["", "Semua praktikum"], ...d.courses.map((c) => [c.id, c.name] as [string, string])]} /><Cari nilai={q} ubah={setQ} contoh="Cari nama atau NIM..." /></div>
      </div>
      <Kartu rapat>
        <Tabel
          kosong="Tidak ada praktikan berisiko di sini."
          kolom={["Praktikan", "Praktikum", "Kehadiran", "Rata-rata Nilai", "Risiko", ">"]}
          baris={isi.map((r) => ({
            id: `${r.course.id}${r.nim}`,
            sel: [
              <Orang key="o" nama={r.nama} sub={r.nim} />,
              r.course.name,
              <b key="h" className={cx(r.hadir < 75 ? "text-merah" : "text-tinta")}>{r.hadir}%</b>,
              <b key="n" className={cx(r.nilai !== null && r.nilai < 70 ? "text-merah" : "text-tinta")}>{r.nilai ?? "–"}</b>,
              <Lencana key="r" nada={r.tinggi ? "merah" : "kuning"}>{r.tinggi ? "Tinggi" : "Sedang"}</Lencana>,
              <Aksi key="a"><Tombol kecil href={`/dosen/peringatan/${r.course.id}/${r.nim}`}>Detail</Tombol></Aksi>,
            ],
          }))}
        />
      </Kartu>
    </>
  );
}
