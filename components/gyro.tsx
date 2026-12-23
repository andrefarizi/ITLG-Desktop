"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useData } from "@/lib/data";
import { jawab, saran, type Jawaban } from "@/lib/gyro";
import { Ikon, Tombol, cx } from "./dasar";
import { Laci } from "./umpan";

type Pesan = { saya: true; teks: string } | ({ saya: false } & Jawaban);

export function LaciGyro({ tutup }: { tutup: () => void }) {
  const { d, saya } = useData();
  const [isi, setIsi] = useState<Pesan[]>([]);
  const [teks, setTeks] = useState("");
  const [pikir, setPikir] = useState(false);
  const akhir = useRef<HTMLDivElement>(null);
  const jeda = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(jeda.current), []);
  useEffect(() => {
    akhir.current?.scrollIntoView({ block: "end" });
  }, [isi, pikir]);

  const tanya = (q: string) => {
    if (!q.trim() || pikir) return;
    setIsi((x) => [...x, { saya: true, teks: q.trim() }]);
    setTeks("");
    setPikir(true);
    jeda.current = setTimeout(() => {
      setIsi((x) => [...x, { saya: false, ...jawab(q, d, saya) }]);
      setPikir(false);
    }, 600);
  };
  const mulai = isi.length === 0;
  const pose = pikir ? "gyro-pikir" : mulai ? "gyro-sapa" : "gyro-senang";

  return (
    <Laci judul="Tanya Gyro" tutup={tutup}>
      <div className="-mx-6 -mb-6 flex h-[calc(100dvh-68px)] flex-col bg-linear-to-b from-[#eef1f6] to-[#dde2ea]">
        <div className="relative flex flex-1 flex-col overflow-hidden">
          <span className="absolute right-5 top-4 z-10 flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold shadow-kartu"><span className={cx("size-2 rounded-full", pikir ? "bg-[#e0a100]" : "bg-hijau")} />{pikir ? "Berpikir" : mulai ? "Menyapa" : "Siap Membantu"}</span>
          <div className={cx("grid shrink-0 place-items-center", mulai ? "flex-1 pt-14" : "pt-12")}>
            {mulai && <p className="mb-2 ml-5 max-w-56 self-end justify-self-start rounded-2xl rounded-br-sm bg-white px-4 py-3 font-medium text-tinta shadow-kartu">Halo! Aku Gyro, siap bantu kamu{saya.role === "praktikan" ? " belajar" : ""}.</p>}
            <Image src={`/img/${pose}.webp`} alt="Gyro" width={420} height={440} loading="eager" className={cx("w-auto object-contain drop-shadow-lg", mulai ? "h-72" : "h-36")} />
          </div>
          {!mulai && (
            <div className="flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
              {isi.map((p, i) => (
                <div key={i} className={cx("mb-3 flex", p.saya && "justify-end")}>
                  <div className={cx("max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-[13.5px] shadow-tombol", p.saya ? "rounded-br-sm bg-utama text-white" : "rounded-bl-sm bg-white text-tinta")}>
                    {p.teks}
                    {!p.saya && p.tautan && <div className="mt-2.5"><Tombol kecil href={p.tautan[1]} ikonAkhir="arrow_right" onClick={tutup}>{p.tautan[0]}</Tombol></div>}
                  </div>
                </div>
              ))}
              {pikir && <p className="w-fit rounded-2xl bg-white px-4 py-3 text-[13.5px] shadow-tombol">Hmm, aku cek dulu ya…</p>}
              <div ref={akhir} />
            </div>
          )}
        </div>
        <div className="rounded-t-[28px] bg-white px-5 pb-5 pt-5 shadow-panel">
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {saran(saya.role).map((s) => <button key={s} type="button" onClick={() => tanya(s)} className="h-9 shrink-0 rounded-full border border-garis bg-white px-4 text-[13px] font-medium shadow-tombol hover:bg-lunak">{s}</button>)}
          </div>
          <form
            className="flex items-center gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              tanya(teks);
            }}
          >
            <input value={teks} onChange={(e) => setTeks(e.target.value)} placeholder="Tanya sesuatu ke Gyro..." aria-label="Tanya sesuatu ke Gyro" className="h-12 min-w-0 flex-1 rounded-full border border-garis bg-lunak px-5 text-sm shadow-cekung" />
            <button type="submit" aria-label="Kirim" disabled={!teks.trim() || pikir} className="grid size-12 shrink-0 place-items-center rounded-full bg-utama text-white shadow-utama disabled:opacity-50"><Ikon n="arrow_right" s={18} /></button>
          </form>
        </div>
      </div>
    </Laci>
  );
}
