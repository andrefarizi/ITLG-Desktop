"use client";

import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Lencana, Rincian, Stat, Statistik, Tombol } from "@/components/dasar";
import { Pembahasan } from "@/components/pembahasan";
import { bobot, judulKuis, kuisMilik, kunciKuis, soalUntuk, tervalidasi } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { menitDetik } from "@/lib/waktu";

export default function Kuis() {
  const { d, saya, c, m } = usePertemuan();
  const [bahas, setBahas] = useState(false);
  const n = m.meeting_number;
  const ke = `/praktikan/praktikum/${c.id}/${n}`;
  const soal = soalUntuk(d, c.id, n);
  const h = kuisMilik(d, c.id, n, saya.identifier);
  const judul = judulKuis(c, m);
  const kepala = <Kepala jejak={[["Praktikum", "/praktikan/praktikum"], [c.name, `/praktikan/praktikum/${c.id}`], [`Pertemuan ${n}`, ke], ["Kuis"]]} kembali={ke} judul={judul || "Kuis"} lencana={h ? <Lencana nada="hijau">Selesai</Lencana> : <Lencana nada="kuning">Belum Dikerjakan</Lencana>} sub={`Praktikum ${c.name}`} aksi={h && <Tombol href={`${ke}/materi`} ikonAkhir="arrow_right">Lanjut ke Materi</Tombol>} />;
  if (!judul || !soal.length) return <>{kepala}<Kartu><Kosong ikon="question">Soal kuis pertemuan ini belum tersedia.</Kosong></Kartu></>;
  const berbobot = bobot(d, c.id).kuis_pct;
  if (h) {
    return (
      <>
        {kepala}
        <Statistik>
          <Stat label="Skor" nilai={h.score} ket="dari 100" ikon="trophy" />
          <Stat label="Benar" nilai={h.correct_count} ket="soal" ikon="circle_check" nada="hijau" />
          <Stat label="Salah" nilai={h.wrong_count} ket="soal" ikon="cross" />
          <Stat label="Waktu" nilai={menitDetik(h.duration_seconds)} ket="pengerjaan" ikon="clock" nada="kuning" />
        </Statistik>
        <Info>{berbobot ? `Nilai kuis berbobot ${berbobot}% di nilai akhir.` : "Nilai kuis tidak masuk ke nilai akhir."}{h.auto_submitted_by_violation && " Kuis dikumpulkan otomatis karena keluar halaman 3x."}</Info>
        <Kartu judul="Pembahasan" sub="Bandingkan jawabanmu dengan kunci" aksi={<Tombol ikon="eye" onClick={() => setBahas(true)}>Lihat Pembahasan</Tombol>} />
        {bahas && <Pembahasan judul="Pembahasan Kuis" sub={`${judul} • Skor ${h.score}`} soal={soal.map((s) => ({ teks: s.question, opsi: s.options, kunci: kunciKuis(d, s) }))} jawaban={h.answers_json} tutup={() => setBahas(false)} />}
      </>
    );
  }
  return (
    <>
      {kepala}
      <Dua
        kiri={
          <Kartu judul="Informasi Kuis">
            <Rincian isi={[["Jumlah Soal", `${soal.length} Soal`], ["Durasi", `${m.kuis_durasi} Menit`], ["Kesempatan", "1 kali"], ["Bobot di nilai akhir", berbobot ? `${berbobot}%` : "Tidak dihitung"]]} />
            <div className="mt-5 grid gap-3"><Info ikon="clock">Waktu terus berjalan setelah Mulai ditekan. Hanya bisa dikerjakan 1 kali.</Info><Info nada="kuning" ikon="shield_check_outline">Pengamanan Aktif: jangan keluar dari halaman kuis. Keluar 3x, jawaban langsung dikumpulkan.</Info></div>
          </Kartu>
        }
        kanan={<Kartu judul="Siap Mengerjakan?"><p className="mb-4 text-[13px] text-redup">Pastikan koneksi internet stabil.</p><Tombol penuh jenis="utama" href={`${ke}/kuis/kerjakan`} disabled={tervalidasi(d, c.id)}>Mulai Kerjakan Kuis</Tombol></Kartu>}
      />
    </>
  );
}
