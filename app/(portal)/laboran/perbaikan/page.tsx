"use client";

import { useState } from "react";
import { Aksi, Kartu, Kepala, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Cari, Tab } from "@/components/formulir";
import { LencanaTiket } from "@/components/laporan-kerusakan";
import { useData } from "@/lib/data";
import { lalu } from "@/lib/waktu";

export default function Perbaikan() {
  const { d } = useData();
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [q, setQ] = useState("");
  const jml = (s: number) => d.tiket.filter((t) => t.status === s).length;
  const isi = d.tiket.filter((t) => t.status === tab && `${t.ticket_code} ${t.title} ${t.lab_name} ${t.pc_code} ${t.reporter_name}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Kepala judul="Laporan Kerusakan" sub="Laporan kerusakan perangkat dari praktikan dan asisten lab" aksi={<Tombol ikon="grid" href="/laboran/perbaikan/denah">Denah Meja</Tombol>} />
      <Statistik n={3}>
        <Stat label="Baru" nilai={jml(0)} ket="belum ditangani" ikon="triangle_alert" />
        <Stat label="Ditangani" nilai={jml(1)} ket="sedang diperbaiki" ikon="wrench_outline" nada="kuning" />
        <Stat label="Selesai" nilai={jml(2)} ket="siap digunakan kembali" ikon="circle_check" nada="hijau" />
      </Statistik>
      <div className="flex flex-wrap items-center justify-between gap-3"><Tab nilai={tab} ubah={setTab} pilihan={[[0, `Baru (${jml(0)})`], [1, "Ditangani"], [2, "Selesai"]]} /><Cari nilai={q} ubah={setQ} contoh="Cari laporan, lab, atau pelapor..." /></div>
      <Kartu rapat>
        <Tabel
          kosong="Tidak ada laporan di sini."
          kolom={["No. Laporan", "Kendala", "Lokasi", "Pelapor", "Dikirim", "Status", ">"]}
          baris={isi.map((t) => ({ id: t.ticket_code, sel: [<b key="k" className="text-utama">{t.ticket_code}</b>, <Sel key="j" atas={t.title} bawah={t.category} />, <Sel key="l" atas={t.lab_name} bawah={t.pc_code} />, <Sel key="p" atas={t.reporter_name} bawah={t.reporter_role === "aslab" ? "Asisten Lab" : "Praktikan"} />, lalu(t.created_at), <LencanaTiket key="s" t={t} />, <Aksi key="a"><Tombol kecil jenis={t.status === 0 ? "utama" : "biasa"} href={`/laboran/perbaikan/${t.ticket_code.slice(1)}`}>{t.status === 2 ? "Detail" : "Tangani"}</Tombol></Aksi>] }))}
        />
      </Kartu>
    </>
  );
}
