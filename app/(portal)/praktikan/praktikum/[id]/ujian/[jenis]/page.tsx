"use client";

import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Lencana, Rincian, Stat, Statistik, Tombol } from "@/components/dasar";
import { Pembahasan } from "@/components/pembahasan";
import { FormProject } from "@/components/form-project";
import { NAMA_UJIAN } from "@/lib/aksi/ujian";
import { hasilMilik, kunciUjian, statusUjian, tervalidasi } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { durasi, menitDetik, tanggalJam } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function UjianPraktikan() {
  const kini = useKini();
  const { d, saya, c } = usePraktikum();
  const { jenis } = useParams<{ jenis: string }>();
  const [bahas, setBahas] = useState(false);
  const u = d.ujian.find((x) => x.course_id === c.id && x.exam_kind === jenis);
  if (!u) notFound();
  const nama = NAMA_UJIAN[u.exam_kind];
  const ke = `/praktikan/praktikum/${c.id}`;
  const h = hasilMilik(d, u.id, saya.identifier);
  const s = statusUjian(u);
  const pilgan = u.exam_type === "pilgan";
  const kepala = (
    <Kepala
      jejak={[["Praktikum", "/praktikan/praktikum"], [c.name, ke], [nama]]}
      kembali={ke}
      judul={u.title}
      lencana={<Lencana nada={h ? "hijau" : s === "buka" ? "kuning" : "abu"}>{h ? (h.status === "graded" ? "Dinilai" : "Dikumpulkan") : { belum: "Belum Dibuka", buka: pilgan ? "Berlangsung" : "Belum Dikumpulkan", tutup: "Ditutup" }[s]}</Lencana>}
      sub={`${c.code} • ${pilgan ? "Pilihan Ganda" : "Project"}`}
    />
  );
  if (!pilgan) return <>{kepala}<FormProject key={h?.submitted_at ?? "baru"} c={c} u={u} h={h} /></>;
  if (h) {
    const n = u.questions_json.length;
    const buka = s === "tutup";
    return (
      <>
        {kepala}
        <Statistik>
          <Stat label="Nilai" nilai={h.score ?? "–"} ket="dari 100" ikon="trophy" />
          <Stat label="Benar" nilai={h.correct_count} ket={`dari ${n} soal`} ikon="circle_check" nada="hijau" />
          <Stat label="Salah" nilai={h.wrong_count} ket={`dari ${n} soal`} ikon="cross" />
          <Stat label="Waktu" nilai={menitDetik(h.duration_seconds)} ket={`dari ${u.duration_minutes} menit`} ikon="clock" nada="kuning" />
        </Statistik>
        {buka ? <Kartu judul="Pembahasan" sub="Bandingkan jawabanmu dengan kunci" aksi={<Tombol ikon="eye" onClick={() => setBahas(true)}>Lihat Pembahasan</Tombol>} /> : <Info ikon="lock_on">Pembahasan dibuka setelah {nama} ditutup, {tanggalJam(u.close_at)}.</Info>}
        {bahas && <Pembahasan judul={`Pembahasan ${nama}`} sub={`Nilai ${h.score}`} soal={u.questions_json.map((q, i) => ({ teks: q.text, opsi: q.options, kunci: kunciUjian(d, u, i) }))} jawaban={h.answers_json} tutup={() => setBahas(false)} />}
      </>
    );
  }
  return (
    <>
      {kepala}
      <Dua
        kiri={
          <Kartu judul="Informasi Ujian">
            {u.description && <p className="mb-5 whitespace-pre-line">{u.description}</p>}
            <Rincian isi={[["Tipe Ujian", "Pilihan Ganda"], ["Jumlah Soal", `${u.questions_json.length} Soal`], ["Durasi", `${u.duration_minutes} Menit`], ["Kesempatan", "1 kali"], ["Dibuka", tanggalJam(u.open_at)], ["Ditutup", tanggalJam(u.close_at)]]} />
            <div className="mt-5 grid gap-3"><Info ikon="clock">Waktu terus berjalan setelah Mulai ditekan. Hanya bisa dikerjakan 1 kali.</Info><Info nada="kuning" ikon="shield_check_outline">Pengamanan Aktif: jangan keluar dari halaman ujian. Keluar 3x, jawaban langsung dikumpulkan.</Info></div>
          </Kartu>
        }
        kanan={
          <Kartu judul="Siap Mengerjakan?">
            <p className="mb-4 text-[13px] text-redup">{s === "buka" ? `Ditutup dalam ${durasi(+new Date(u.close_at) - kini)}.` : s === "belum" ? `Dibuka dalam ${durasi(+new Date(u.open_at) - kini)}.` : `${nama} sudah ditutup dan kamu tidak mengerjakannya.`}</p>
            <Tombol penuh jenis="utama" disabled={s !== "buka" || !u.questions_json.length || tervalidasi(d, c.id)} href={`${ke}/ujian/${u.exam_kind}/kerjakan`}>Mulai Kerjakan {nama}</Tombol>
          </Kartu>
        }
      />
    </>
  );
}
