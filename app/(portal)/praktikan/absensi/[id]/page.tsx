"use client";

import { useState } from "react";
import { Aksi, Kartu, Kepala, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { StatusHadirLencana } from "@/components/status-hadir";
import { hariLewat, judulModul, pertemuanDari, presensiMilik, rekapHadir, statusHadir, tanggalPertemuan, tervalidasi } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";

export default function DetailAbsensi() {
  const { d, saya, c } = usePraktikum();
  const [tab, setTab] = useState<"semua" | "hadir" | "izin" | "alpa">("semua");
  const r = rekapHadir(d, c.id, saya.identifier);
  const ms = pertemuanDari(d, c.id).reverse();
  const isi = ms.map((m) => ({ m, s: statusHadir(d, m, saya.identifier), p: presensiMilik(d, c.id, m.meeting_number, saya.identifier) })).filter((x) => tab === "semua" || x.s === tab || (tab === "izin" && x.s === "pending"));
  return (
    <>
      <Kepala jejak={[["Absensi", "/praktikan/absensi"], [c.name]]} kembali="/praktikan/absensi" judul={`Kehadiran ${c.name}`} sub={c.code} aksi={<Tombol ikon="file" href={`/praktikan/absensi/izin?p=${c.id}`}>Ajukan Izin</Tombol>} />
      <Statistik>
        <Stat label="Hadir" nilai={r.hadir} ket="pertemuan" ikon="circle_check" nada="hijau" />
        <Stat label="Izin" nilai={r.izin} ket="pertemuan" ikon="file" nada="biru" />
        <Stat label="Alpa" nilai={r.alpa} ket="pertemuan" ikon="person_cross" />
        <Stat label="Pertemuan" nilai={`${ms.filter((m) => hariLewat(m)).length} / ${c.total_meetings}`} ket="sudah berjalan" ikon="calendar" nada="kuning" />
      </Statistik>
      <Kartu rapat judul="Riwayat Kehadiran" aksi={<Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua"], ["hadir", "Hadir"], ["izin", "Izin"], ["alpa", "Alpa"]]} />}>
        <Tabel
          kosong="Tidak ada pertemuan di sini."
          kolom={["Pertemuan", "Tanggal", "Status", "Keterangan", ">"]}
          baris={isi.map(({ m, s, p }) => ({
            id: m.id,
            sel: [<Sel key="p" atas={`Pertemuan ${m.meeting_number}`} bawah={judulModul(m)} />, tanggalPertemuan(m), <StatusHadirLencana key="s" s={s} />, p?.note || "–", <Aksi key="a">{(s === "upcoming" || s === "belum") && !tervalidasi(d, c.id) && <Tombol kecil href={`/praktikan/absensi/izin?p=${c.id}&n=${m.meeting_number}`}>Ajukan Izin</Tombol>}</Aksi>],
          }))}
        />
      </Kartu>
    </>
  );
}
