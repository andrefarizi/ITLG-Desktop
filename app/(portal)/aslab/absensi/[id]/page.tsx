"use client";

import { useState } from "react";
import { Aksi, Kartu, Kepala, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { hadirKelas, judulModul, pertemuanDari, pesertaDari, presensiPertemuan, sesiUntuk, tanggalPertemuan, tervalidasi } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { bacaTenggat } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function AbsensiPraktikum() {
  const kini = useKini();
  const { d, c } = usePraktikum();
  const [tab, setTab] = useState<"semua" | "selesai" | "belum">("semua");
  const ms = pertemuanDari(d, c.id).map((m) => {
    const p = presensiPertemuan(d, c.id, m.meeting_number);
    const mulai = bacaTenggat(`00:00 WIB, ${tanggalPertemuan(m).split(", ").pop()}`);
    return { m, p, sesi: sesiUntuk(d, c.id, m.meeting_number), tiba: !mulai || +mulai <= kini };
  });
  const isi = ms.filter((x) => tab === "semua" || x.p.length > 0 === (tab === "selesai"));
  const hadir = hadirKelas(d, c.id);
  const kunci = tervalidasi(d, c.id);
  const ke = `/aslab/absensi/${c.id}`;
  return (
    <>
      <Kepala jejak={[["Absensi", "/aslab/absensi"], [c.name]]} kembali="/aslab/absensi" judul={`Absensi ${c.name}`} sub={`${c.code} • ${c.jadwal_daftar}`} />
      <Statistik n={3}>
        <Stat label="Praktikan" nilai={pesertaDari(d, c.id).size} ket="tercatat di praktikum ini" ikon="people_group" nada="biru" />
        <Stat label="Rata-rata Hadir" nilai={hadir === null ? "–" : `${hadir}%`} ket="dari semua pertemuan" ikon="chart_bar" nada="hijau" />
        <Stat label="Presensi Dibuat" nilai={`${ms.filter((x) => x.p.length).length} / ${c.total_meetings}`} ket="pertemuan" ikon="calendar" />
      </Statistik>
      <Kartu rapat judul="Presensi per Pertemuan" aksi={<Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua"], ["selesai", "Selesai"], ["belum", "Belum Dibuat"]]} />}>
        <Tabel
          kosong="Tidak ada pertemuan di sini."
          kolom={["Pertemuan", "Tanggal", "Hadir", "Izin", "Alpa", "Status", ">"]}
          baris={isi.map(({ m, p, sesi, tiba }) => {
            const n = m.meeting_number;
            const jml = (s: string) => (p.length ? p.filter((x) => x.status === s).length : "–");
            return {
              id: m.id,
              sel: [
                <Sel key="p" atas={`Pertemuan ${n}`} bawah={judulModul(m)} />,
                tanggalPertemuan(m),
                jml("hadir"),
                jml("izin"),
                jml("alpa"),
                sesi ? <Lencana key="s" nada="hijau" titik>Berlangsung</Lencana> : <Lencana key="s" nada={p.length ? "hijau" : "abu"}>{p.length ? "Selesai" : tiba ? "Belum Dibuat" : "Belum Tiba"}</Lencana>,
                <Aksi key="a">
                  {p.length > 0 && <Tombol kecil href={`${ke}/${n}`}>Detail</Tombol>}
                  {sesi ? <Tombol kecil jenis="utama" href={`${ke}/${n}/sesi`}>Lihat QR</Tombol> : tiba && !kunci && <Tombol kecil jenis={p.length ? "biasa" : "utama"} href={`${ke}/${n}/buat`}>{p.length ? "Buka Lagi" : "Buat Sesi"}</Tombol>}
                </Aksi>,
              ],
            };
          })}
        />
      </Kartu>
    </>
  );
}
