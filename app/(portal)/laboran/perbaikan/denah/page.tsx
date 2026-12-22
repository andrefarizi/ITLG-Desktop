"use client";

import { useState } from "react";
import { Dua, Kartu, Kepala, Kosong, Lencana, Rincian, Stat, Statistik, Tombol } from "@/components/dasar";
import { Denah } from "@/components/denah";
import { Tab } from "@/components/formulir";
import { useData } from "@/lib/data";
import { spesifikasi } from "@/lib/hitung";

export default function DenahMeja() {
  const { d } = useData();
  const [lab, setLab] = useState(d.labs[0]?.name ?? "");
  const [n, setN] = useState<number | null>(null);
  const meja = d.meja.filter((m) => m.lab_name === lab);
  const m = meja.find((x) => x.desk_number === n);
  const tiket = m && d.tiket.find((t) => t.lab_name === lab && t.desk_number === m.desk_number && t.status < 2);
  const jml = (s: string) => meja.filter((x) => x.status === s).length;
  return (
    <>
      <Kepala jejak={[["Perbaikan", "/laboran/perbaikan"], ["Denah Meja"]]} kembali="/laboran/perbaikan" judul="Denah Meja Lab" sub="Kondisi meja dan PC di setiap laboratorium" />
      <Tab nilai={lab} ubah={(v) => { setLab(v); setN(null); }} pilihan={d.labs.map((l) => [l.name, l.name])} />
      <Statistik n={3}>
        <Stat label="Tersedia" nilai={jml("available")} ket="meja siap dipakai" ikon="circle_check" nada="hijau" />
        <Stat label="Terisi" nilai={jml("taken")} ket="sedang dipakai praktikan" ikon="person" nada="biru" />
        <Stat label="Rusak" nilai={jml("broken")} ket="perlu perbaikan" ikon="wrench_outline" />
      </Statistik>
      <Dua
        kiri={<Kartu judul={lab} sub="Pilih meja untuk melihat rinciannya"><Denah meja={meja} dipilih={n} pilih={(x) => setN(x.desk_number)} /></Kartu>}
        kanan={
          <Kartu judul={m ? `Meja ${m.desk_number}` : "Rincian Meja"} aksi={m && <Lencana nada={m.status === "broken" ? "merah" : m.status === "taken" ? "biru" : "hijau"}>{{ available: "Tersedia", taken: "Terisi", broken: "Rusak" }[m.status]}</Lencana>}>
            {m ? (
              <div className="grid gap-4">
                <Rincian isi={[["Kode PC", m.pc_code], ...spesifikasi(m.spec), ...(m.booked_by_name ? [["Dipakai", m.booked_by_name] as [string, string]] : [])]} />
                {tiket && <Tombol penuh jenis="utama" href={`/laboran/perbaikan/${tiket.ticket_code.slice(1)}`}>Buka Laporan {tiket.ticket_code}</Tombol>}
                <Tombol penuh ikon="pencil" href={`/laboran/inventaris/perangkat?lab=${encodeURIComponent(lab)}&meja=${m.desk_number}`}>Edit Perangkat</Tombol>
              </div>
            ) : <Kosong ikon="desktop_device">Belum ada meja yang dipilih.</Kosong>}
          </Kartu>
        }
      />
    </>
  );
}
