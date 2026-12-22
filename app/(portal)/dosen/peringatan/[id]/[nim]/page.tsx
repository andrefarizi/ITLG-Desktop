"use client";

import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import { Baris, Dua, Kartu, Kepala, Kosong, Lencana, Orang, Rincian, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { StatusHadirLencana } from "@/components/status-hadir";
import { desimal, judulModul, pertemuanDari, pesertaDari, rekapHadir, rerata, statusHadir, tanggalPertemuan, tugasMilik } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { tanggalJam } from "@/lib/waktu";

export default function DetailPeringatan() {
  const { d, c } = usePraktikum();
  const { nim } = useParams<{ nim: string }>();
  const [tab, setTab] = useState<"semua" | "hadir" | "izin" | "alpa">("semua");
  const nama = pesertaDari(d, c.id).get(nim);
  if (!nama) notFound();
  const r = rekapHadir(d, c.id, nim);
  const nilai = rerata(d.tugas.filter((t) => t.course_id === c.id && t.user_identifier === nim && t.status === "graded" && t.score !== null).map((t) => t.score as number));
  const arahan = d.arahan.filter((a) => a.student_nim === nim);
  const ms = pertemuanDari(d, c.id).map((m) => ({ m, s: statusHadir(d, m, nim), t: tugasMilik(d, c.id, m.meeting_number, nim) })).filter((x) => tab === "semua" || x.s === tab);
  return (
    <>
      <Kepala jejak={[["Peringatan", "/dosen/peringatan"], [nama]]} kembali="/dosen/peringatan" judul="Detail Peringatan" sub={`${nama} (${nim}) • ${c.name}`} aksi={<Tombol jenis="utama" ikon="chat_bubble" href={`/dosen/peringatan/${c.id}/${nim}/hubungi`}>Hubungi Asisten</Tombol>} />
      <Statistik>
        <Stat label="Kehadiran" nilai={r.persen === null ? "–" : `${r.persen}%`} ket="batas aman 75%" ikon="circle_check" nada={r.persen !== null && r.persen < 75 ? "merah" : "hijau"} />
        <Stat label="Rata-rata Nilai" nilai={desimal(nilai)} ket="batas aman 70" ikon="trophy" nada={nilai !== null && nilai < 70 ? "merah" : "hijau"} />
        <Stat label="Hadir / Izin" nilai={`${r.hadir} / ${r.izin}`} ket="pertemuan" ikon="file" nada="biru" />
        <Stat label="Alpa" nilai={r.alpa} ket="pertemuan" ikon="person_cross" nada="kuning" />
      </Statistik>
      <Dua
        kiri={
          <Kartu rapat judul="Kehadiran & Nilai per Pertemuan" aksi={<Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua"], ["hadir", "Hadir"], ["izin", "Izin"], ["alpa", "Alpa"]]} />}>
            <Tabel kosong="Tidak ada pertemuan dengan status ini." kolom={["Pertemuan", "Tanggal", "Kehadiran", "Nilai Tugas"]} baris={ms.map(({ m, s, t }) => ({ id: m.id, sel: [<Sel key="p" atas={`Pertemuan ${m.meeting_number}`} bawah={judulModul(m)} />, tanggalPertemuan(m), <StatusHadirLencana key="s" s={s} />, <b key="n" className="text-tinta">{t?.status === "graded" ? t.score : t ? "Menunggu" : "–"}</b>] }))} />
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Praktikan"><Orang nama={nama} sub={nim} /><div className="mt-4"><Rincian isi={[["Praktikum", c.name], ["Asisten", c.asisten_name]]} /></div></Kartu>
            <Kartu judul="Riwayat Arahan">
              {arahan.length ? arahan.map((a) => <Baris key={a.id} judul={a.followup_type} sub={<>Ke {a.assistant_name} • {tanggalJam(a.created_at)}<br />{a.message}</>} kanan={<Lencana nada={a.status === "done" ? "hijau" : "kuning"}>{a.status === "done" ? "Selesai" : "Menunggu"}</Lencana>} />) : <Kosong ikon="chat_bubble">Belum ada arahan untuk praktikan ini.</Kosong>}
            </Kartu>
          </>
        }
      />
    </>
  );
}
