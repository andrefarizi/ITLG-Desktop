"use client";

import { Baris, Dua, Kartu, Kepala, Kosong, Lencana, Orang, Tombol } from "@/components/dasar";
import { BarisBerkas } from "@/components/formulir";
import { usePertemuan } from "@/lib/param";
import { berkasMateri, judulTugas, tanggalPertemuan, tenggatTugas } from "@/lib/hitung";

export default function DetailMateri() {
  const { c, m } = usePertemuan();
  const ke = `/praktikan/praktikum/${c.id}`;
  const [utama, ...lain] = berkasMateri(m);
  const folder = `materi/${c.id}/modul`;
  return (
    <>
      <Kepala jejak={[["Praktikum", "/praktikan/praktikum"], [c.name, ke], [`Pertemuan ${m.meeting_number}`, `${ke}/${m.meeting_number}`], ["Materi"]]} kembali={`${ke}/${m.meeting_number}`} judul={m.materi_title || `Materi Pertemuan ${m.meeting_number}`} lencana={<Lencana nada="merah">Materi</Lencana>} sub={`Praktikum ${c.name} • ${tanggalPertemuan(m)}`} />
      <Dua
        kiri={
          <>
            <Kartu judul="Deskripsi"><p className="whitespace-pre-line">{m.description || "Asisten belum menulis deskripsi."}</p></Kartu>
            <Kartu judul="Berkas Materi">{utama ? <BarisBerkas b={utama} folder={folder} /> : <Kosong ikon="file">Belum ada berkas materi.</Kosong>}</Kartu>
            {lain.length > 0 && <Kartu judul="Lampiran Pendukung" sub={`${lain.length} berkas`}><div className="grid gap-3">{lain.map((b, i) => <BarisBerkas key={i} b={b} folder={folder} />)}</div></Kartu>}
          </>
        }
        kanan={
          <>
            <Kartu judul="Pengunggah"><Orang nama={c.asisten_name} sub="Asisten Lab" /></Kartu>
            {judulTugas(c, m) && <Kartu judul="Tugas Terkait"><Baris ikon="clipboard" judul={judulTugas(c, m)} sub={tenggatTugas(c, m)} /><div className="mt-4"><Tombol penuh href={`${ke}/${m.meeting_number}/tugas`}>Buka Tugas</Tombol></div></Kartu>}
          </>
        }
      />
    </>
  );
}
