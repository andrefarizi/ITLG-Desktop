"use client";

import { Aksi, Kartu, Kepala, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Hero } from "@/components/hero";
import { useData } from "@/lib/data";
import { course, desimal, jendelaSesi, presensiMilik, rekapHadir, rerata, sesiBerjalan } from "@/lib/hitung";
import { jam } from "@/lib/waktu";

export default function Absensi() {
  const { d, saya } = useData();
  const r = d.courses.map((c) => ({ c, ...rekapHadir(d, c.id, saya.identifier) }));
  const total = (k: "hadir" | "izin" | "alpa") => r.reduce((a, x) => a + x[k], 0);
  const semua = total("hadir") + total("izin") + total("alpa");
  const rata = rerata(r.map((x) => x.persen).filter((x) => x !== null));
  const s = sesiBerjalan(d)[0];
  const hadir = s && presensiMilik(d, s.course_id, s.meeting_number, saya.identifier)?.status === "hadir";
  return (
    <>
      <Kepala judul="Absensi" sub="Rekap kehadiran per praktikum" aksi={<Tombol ikon="file" href="/praktikan/absensi/izin">Ajukan Izin</Tombol>} />
      {s && <Hero lencana={<Lencana nada="hijau" titik>{hadir ? "Sudah Presensi" : "Presensi Berlangsung"}</Lencana>} judul={`${course(d, s.course_id)?.name} • Pertemuan ${s.meeting_number}`} rincian={[["location", s.lab_name], ["clock", `Sampai ${jam(jendelaSesi(d, s).akhir)} WIB`]]} aksi={<Tombol jenis="putih" ikon={hadir ? "desktop_device" : "qrcode"} href={hadir ? "/praktikan/meja" : "/praktikan/presensi"}>{hadir ? "Meja Kamu" : "Isi Presensi"}</Tombol>} />}
      <Statistik>
        <Stat label="Hadir" nilai={total("hadir")} ket={`dari ${semua} pertemuan`} ikon="circle_check" nada="hijau" />
        <Stat label="Izin" nilai={total("izin")} ket={`dari ${semua} pertemuan`} ikon="file" nada="biru" />
        <Stat label="Alpa" nilai={total("alpa")} ket={`dari ${semua} pertemuan`} ikon="person_cross" />
        <Stat label="Rata-rata Kehadiran" nilai={rata === null ? "–" : `${desimal(rata)}%`} ket={`${r.length} praktikum`} ikon="chart_bar" nada="kuning" />
      </Statistik>
      <Kartu rapat judul="Kehadiran per Praktikum" sub={d.courses[0]?.semester}>
        <Tabel
          kolom={["Praktikum", "Asisten", "Hadir", "Izin", "Alpa", "Kehadiran", ">"]}
          baris={r.map((x) => ({ id: x.c.id, sel: [<Sel key="p" atas={x.c.name} bawah={x.c.code} />, x.c.asisten_name, x.hadir, x.izin, x.alpa, x.persen === null ? "–" : <Lencana key="k" nada={x.persen < 75 ? "merah" : "hijau"}>{x.persen}%</Lencana>, <Aksi key="a"><Tombol kecil href={`/praktikan/absensi/${x.c.id}`}>Detail</Tombol></Aksi>] }))}
        />
      </Kartu>
    </>
  );
}
