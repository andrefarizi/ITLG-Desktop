import type { ReactNode } from "react";
import { Ikon } from "./dasar";

/** Kartu merah besar untuk sesi yang sedang berjalan. */
export function Hero({ lencana, judul, sub, rincian, aksi }: { lencana: ReactNode; judul: string; sub?: string; rincian: [string, string][]; aksi: ReactNode }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-xl bg-utama px-6 py-7 text-white shadow-utama sm:px-8">
      <div className="min-w-0">
        {lencana}
        <h2 className="mt-2 text-xl font-bold text-white sm:text-[22px]">{judul}</h2>
        {sub && <p className="mt-1.5 text-[15px]">{sub}</p>}
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
          {rincian.map(([i, t]) => <li key={t} className="flex items-center gap-2"><Ikon n={i} s={16} />{t}</li>)}
        </ul>
      </div>
      {aksi}
    </section>
  );
}
