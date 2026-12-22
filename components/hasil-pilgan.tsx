"use client";

import { useState } from "react";
import type { HasilUjian, Kuis } from "@/lib/jenis";
import { desimal, rerata } from "@/lib/hitung";
import { menitDetik, tanggalJam } from "@/lib/waktu";
import { Aksi, Kartu, Kepala, Lencana, Orang, Stat, Statistik, Tabel, Tombol, type Jejak } from "./dasar";
import { Tab } from "./formulir";
import { Pembahasan, type ButirSoal } from "./pembahasan";

type Hasil = Pick<Kuis | HasilUjian, "user_identifier" | "user_name" | "answers_json" | "correct_count" | "duration_seconds" | "violation_count" | "auto_submitted_by_violation" | "submitted_at"> & { score: number | null };

/** Rekap hasil pilihan ganda (kuis, UTS, UAS). Batas lulus 70 seperti di aplikasi mobile. */
export function HasilPilgan({ jejak, kembali, judul, sub, soal, hasil, aksi }: { jejak: Jejak; kembali: string; judul: string; sub: string; soal: ButirSoal[]; hasil: Hasil[]; aksi?: React.ReactNode }) {
  const [tab, setTab] = useState<"semua" | "lulus" | "remedial">("semua");
  const [nim, setNim] = useState<string | null>(null);
  const skor = hasil.map((h) => h.score ?? 0);
  const lulus = (h: Hasil) => (h.score ?? 0) >= 70;
  const jml = hasil.filter(lulus).length;
  const isi = hasil.filter((h) => tab === "semua" || lulus(h) === (tab === "lulus")).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const buka = hasil.find((h) => h.user_identifier === nim);
  return (
    <>
      <Kepala jejak={jejak} kembali={kembali} judul={judul} sub={sub} aksi={aksi} />
      <Statistik n={3}>
        <Stat label="Peserta" nilai={hasil.length} ket="praktikan mengerjakan" ikon="people_group" nada="biru" />
        <Stat label="Rata-rata" nilai={desimal(rerata(skor))} ket="dari skala 100" ikon="chart_bar" />
        <Stat label="Tertinggi" nilai={skor.length ? Math.max(...skor) : "–"} ket={`${jml} dari ${hasil.length} lulus`} ikon="trophy" nada="hijau" />
      </Statistik>
      <Tab nilai={tab} ubah={setTab} pilihan={[["semua", `Semua (${hasil.length})`], ["lulus", `Lulus (${jml})`], ["remedial", `Remedial (${hasil.length - jml})`]]} />
      <Kartu rapat>
        <Tabel
          kosong="Belum ada hasil di sini."
          kolom={["Praktikan", "Dikumpulkan", "Durasi", "Benar", "Pengamanan", "Skor", ">"]}
          baris={isi.map((h) => ({
            id: h.user_identifier,
            sel: [
              <Orang key="o" nama={h.user_name} sub={h.user_identifier} />,
              tanggalJam(h.submitted_at),
              menitDetik(h.duration_seconds),
              `${h.correct_count} / ${soal.length}`,
              h.violation_count ? <Lencana key="p" nada={h.auto_submitted_by_violation ? "merah" : "kuning"}>Keluar {h.violation_count}x{h.auto_submitted_by_violation ? " • otomatis" : ""}</Lencana> : <Lencana key="p" nada="hijau">Aman</Lencana>,
              <Lencana key="s" nada={lulus(h) ? "hijau" : "kuning"}>{lulus(h) ? "Lulus" : "Remedial"} • {h.score ?? 0}</Lencana>,
              <Aksi key="a"><Tombol kecil onClick={() => setNim(h.user_identifier)}>Rincian</Tombol></Aksi>,
            ],
          }))}
        />
      </Kartu>
      {buka && <Pembahasan judul={buka.user_name} sub={`Skor ${buka.score ?? 0} • ${buka.correct_count} dari ${soal.length} benar`} soal={soal} jawaban={buka.answers_json} tutup={() => setNim(null)} />}
    </>
  );
}
