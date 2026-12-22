"use client";

import { useState } from "react";
import { Info, Tombol } from "./dasar";
import { AreaTeks, Masukan, Medan } from "./formulir";
import { useAksi } from "./umpan";

export type Butir = [nama: string, sub: string, maks: number];
export const RUBRIK_TUGAS: Butir[] = [
  ["Kebenaran Implementasi", "Sesuai spesifikasi modul & alur program", 40],
  ["Pengujian & Hasil", "Berjalan tanpa error dan hasil sesuai", 40],
  ["Kerapian Laporan", "Struktur, penjelasan, tangkapan layar", 20],
];
export const RUBRIK_PROJECT: Butir[] = [
  ["Kesesuaian & Fitur Project", "Memenuhi kebutuhan dan alur project ujian", 40],
  ["Kualitas Implementasi", "Kode/desain rapi, berjalan lancar tanpa error", 40],
  ["Dokumentasi & Kelengkapan", "Berkas, tautan, dan penjelasan lengkap", 20],
];

/** Hanya total yang disimpan server; pembagian per butir diperkirakan lagi saat dibuka. */
const bagi = (skor: number | null): string[] => {
  if (skor === null) return ["", "", ""];
  const a = Math.min(40, Math.round(skor * 0.4));
  return [a, a, Math.min(20, Math.max(0, skor - 2 * a))].map(String);
};

export function FormRubrik({ rubrik, skor, catatan, kunci, simpan }: { rubrik: Butir[]; skor: number | null; catatan: string; kunci?: string | null; simpan: (skor: number, catatan: string) => Promise<void> }) {
  const [isi, setIsi] = useState(() => bagi(skor));
  const [teks, setTeks] = useState(catatan);
  const { jalan, sibuk } = useAksi();
  const total = isi.reduce((a, x) => a + (Number(x) || 0), 0);
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void jalan(async () => {
          rubrik.forEach(([nama, , maks], i) => {
            if (!/^\d+$/.test(isi[i].trim()) || Number(isi[i]) > maks) throw new Error(`Nilai “${nama}” harus bilangan bulat 0–${maks}.`);
          });
          if (teks.trim().length < 5) throw new Error("Tulis catatan evaluasi untuk praktikan.");
          await simpan(total, teks.trim());
        });
      }}
    >
      {kunci && <Info ikon="shield_check_outline">{kunci}</Info>}
      {rubrik.map(([nama, sub, maks], i) => (
        <Medan key={nama} label={nama} wajib bantu={sub}>
          <Masukan inputMode="numeric" disabled={!!kunci} value={isi[i]} onChange={(e) => setIsi(isi.map((x, j) => (j === i ? e.target.value.replace(/\D/g, "").slice(0, 2) : x)))} placeholder={`0–${maks}`} akhir={<span className="pr-1.5 text-[13px] text-redup">/ {maks}</span>} />
        </Medan>
      ))}
      <div className="flex items-center justify-between rounded-lg bg-latar px-4 py-3 shadow-cekung"><span className="font-semibold">Total Nilai</span><span className="text-xl font-bold text-utama">{total} / 100</span></div>
      <Medan label="Catatan untuk Praktikan" wajib><AreaTeks disabled={!!kunci} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Tulis evaluasi dan saran perbaikan..." /></Medan>
      <Tombol type="submit" jenis="utama" penuh sibuk={sibuk} disabled={!!kunci}>Simpan & Publikasikan Nilai</Tombol>
    </form>
  );
}
