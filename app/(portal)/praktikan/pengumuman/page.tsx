"use client";

import { useState } from "react";
import { Avatar, Ikon, Kartu, Kepala, Kosong, Lencana } from "@/components/dasar";
import { Cari, Tab } from "@/components/formulir";
import { useData } from "@/lib/data";
import { lalu } from "@/lib/waktu";

export default function Pengumuman() {
  const { d } = useData();
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("");
  const isi = d.pengumuman.filter((p) => (!tab || p.category === tab) && `${p.title} ${p.body} ${p.author}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <Kepala jejak={[["Beranda", "/praktikan"], ["Pengumuman"]]} judul="Pengumuman" sub="Informasi terbaru dan perubahan jadwal praktikum" />
      <div className="flex flex-wrap items-center justify-between gap-3"><Tab nilai={tab} ubah={setTab} pilihan={[[0, "Semua"], [1, "Perubahan Jadwal"], [3, "Penting"], [2, "Umum"]]} /><Cari nilai={q} ubah={setQ} contoh="Cari pengumuman..." /></div>
      {isi.map((p) => {
        const [nama, jabatan] = p.author.split(" • ");
        return (
          <Kartu key={p.id}>
            <div className="mb-3 flex items-center justify-between gap-3"><Lencana nada={p.tag_red ? "merah" : "biru"}>{p.tag}</Lencana><span className="text-xs text-redup">{lalu(p.created_at)}</span></div>
            <h2 className="text-[17px] font-bold">{p.title}</h2>
            <p className="mt-1.5 whitespace-pre-line text-sm">{p.body}</p>
            {p.new_schedule && (
              <dl className="mt-4 grid gap-3 rounded-lg bg-latar p-4 text-[13px] sm:grid-cols-3">
                {[["Jadwal Lama", p.old_schedule], ["Jadwal Baru", p.new_schedule], ["Ruangan", p.room]].map(([k, v]) => <div key={k}><dt className="text-redup">{k}</dt><dd className="font-semibold text-tinta">{v ?? "–"}</dd></div>)}
              </dl>
            )}
            <div className="mt-4 flex items-center gap-2.5 text-[13px]"><Avatar nama={nama} s={30} /><span className="font-semibold text-tinta">{nama}</span><span className="text-redup">{jabatan}</span>{p.course_id && <span className="ml-auto flex items-center gap-1.5 text-redup"><Ikon n="book_open" s={14} />{d.courses.find((c) => c.id === p.course_id)?.name}</span>}</div>
          </Kartu>
        );
      })}
      {!isi.length && <Kartu><Kosong ikon="bullhorn_outline">Tidak ada pengumuman di sini.</Kosong></Kartu>}
    </>
  );
}
