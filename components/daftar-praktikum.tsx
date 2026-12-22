"use client";

import { useState } from "react";
import { useData } from "@/lib/data";
import { pertemuanDari } from "@/lib/hitung";
import { Ikon, Kartu, Kepala, Kosong, KotakIkon, Progres, Tombol } from "./dasar";
import { Cari } from "./formulir";

/** Kartu semua praktikum; dipakai praktikan dan asisten. */
export function DaftarPraktikum({ judul, sub, dasar, tombol }: { judul: string; sub: string; dasar: string; tombol: string }) {
  const { d } = useData();
  const [q, setQ] = useState("");
  const isi = d.courses.filter((c) => `${c.name} ${c.code} ${c.asisten_name}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Kepala judul={judul} sub={sub} />
      <div className="flex flex-wrap items-center justify-between gap-3"><Cari nilai={q} ubah={setQ} contoh="Cari mata kuliah praktikum..." /><span className="text-[13px] text-redup">{isi.length} praktikum</span></div>
      <div className="grid gap-5 md:grid-cols-2">
        {isi.map((c) => {
          const n = pertemuanDari(d, c.id).length;
          return (
            <Kartu key={c.id}>
              <div className="flex items-start gap-3.5"><KotakIkon n="book_open" s={46} /><div className="min-w-0"><h2 className="text-[17px] font-bold">{c.name}</h2><p className="text-[13px] text-redup">{c.code}</p></div></div>
              <ul className="my-4 grid gap-2 text-[13px]">
                {[["person", c.asisten_name], ["clock", c.jadwal_daftar], ["location", c.room]].map(([i, t]) => <li key={i} className="flex items-center gap-2.5"><Ikon n={i} s={15} className="text-redup" />{t}</li>)}
              </ul>
              <div className="mb-1.5 flex justify-between text-xs text-redup"><span>Pertemuan</span><span className="font-semibold text-tinta">{n} / {c.total_meetings}</span></div>
              <Progres nilai={(n * 100) / c.total_meetings} />
              <div className="mt-4 flex justify-end"><Tombol kecil href={`${dasar}/${c.id}`} ikonAkhir="arrow_right">{tombol}</Tombol></div>
            </Kartu>
          );
        })}
      </div>
      {!isi.length && <Kartu><Kosong ikon="search">Praktikum tidak ditemukan.</Kosong></Kartu>}
    </>
  );
}
