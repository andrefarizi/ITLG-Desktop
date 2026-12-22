"use client";

import { HasilPilgan } from "@/components/hasil-pilgan";
import { judulKuis, kunciKuis, soalUntuk } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";

export default function HasilKuis() {
  const { d, c, m } = usePertemuan();
  const n = m.meeting_number;
  const ke = `/aslab/praktikum/${c.id}`;
  return (
    <HasilPilgan
      jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], [`Pertemuan ${n}`, `${ke}/${n}`], ["Hasil Kuis"]]}
      kembali={`${ke}/${n}`}
      judul="Hasil Kuis"
      sub={`${judulKuis(c, m)} • ${c.name}`}
      soal={soalUntuk(d, c.id, n).map((s) => ({ teks: s.question, opsi: s.options, kunci: kunciKuis(d, s) }))}
      hasil={d.kuis.filter((k) => k.course_id === c.id && k.meeting_number === n)}
    />
  );
}
