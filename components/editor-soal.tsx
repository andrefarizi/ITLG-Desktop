"use client";

import { useId } from "react";
import type { SoalBaru } from "@/lib/aksi/praktikum";
import { Tombol, cx } from "./dasar";
import { AreaTeks, Masukan } from "./formulir";

export const SOAL_KOSONG: SoalBaru = { text: "", options: ["", "", "", ""], answer: 0 };

/** Pastikan setiap soal lengkap; kembalikan soal yang sudah dirapikan. */
export function rapikanSoal(soal: SoalBaru[]): SoalBaru[] {
  const isi = soal.map((s) => ({ ...s, text: s.text.trim(), options: s.options.map((o) => o.trim()) }));
  if (!isi.length) throw new Error("Tulis minimal 1 soal beserta 4 pilihan jawaban.");
  isi.forEach((s, i) => {
    if (!s.text) throw new Error(`Tulis pertanyaan Soal ${i + 1}.`);
    if (s.options.some((o) => !o)) throw new Error(`Isi semua pilihan jawaban Soal ${i + 1}.`);
  });
  return isi;
}

/** Editor soal pilihan ganda; lingkaran di kiri pilihan menandai kunci jawaban. */
export function EditorSoal({ soal, ubah }: { soal: SoalBaru[]; ubah: (s: SoalBaru[]) => void }) {
  const nama = useId();
  const ganti = (i: number, x: Partial<SoalBaru>) => ubah(soal.map((s, j) => (j === i ? { ...s, ...x } : s)));
  return (
    <div className="grid gap-4">
      {soal.map((s, i) => (
        <section key={i} aria-label={`Soal ${i + 1}`} className="rounded-xl border border-garis bg-lunak p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm font-bold text-tinta">Soal {i + 1}</p>{soal.length > 1 && <Tombol kecil jenis="bahaya" onClick={() => ubah(soal.filter((_, j) => j !== i))}>Hapus Soal</Tombol>}</div>
          <AreaTeks rows={2} aria-label={`Pertanyaan soal ${i + 1}`} value={s.text} onChange={(e) => ganti(i, { text: e.target.value })} placeholder="Tulis pertanyaan..." />
          <p className="mb-2 mt-4 text-xs text-redup">Isi pilihan jawaban, lalu tandai huruf yang menjadi kunci jawaban.</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {s.options.map((o, k) => (
              <div key={k} className="flex items-center gap-2.5">
                <label className={cx("grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-biru", s.answer === k ? "border-utama bg-utama text-white" : "border-garis bg-white text-teks")}>
                  <input type="radio" className="sr-only" name={`${nama}${i}`} checked={s.answer === k} onChange={() => ganti(i, { answer: k })} aria-label={`Kunci soal ${i + 1}: ${"ABCDEFGH"[k]}`} />
                  {"ABCDEFGH"[k]}
                </label>
                <div className="flex-1"><Masukan aria-label={`Soal ${i + 1} pilihan ${"ABCDEFGH"[k]}`} value={o} onChange={(e) => ganti(i, { options: s.options.map((x, j) => (j === k ? e.target.value : x)) })} placeholder={`Pilihan ${"ABCDEFGH"[k]}`} /></div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <div><Tombol ikon="plus" onClick={() => ubah([...soal, SOAL_KOSONG])}>Tambah Soal</Tombol></div>
    </div>
  );
}
