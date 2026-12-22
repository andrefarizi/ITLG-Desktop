import { desimal } from "@/lib/hitung";
import { cx } from "./dasar";

type Grup = { nama: string; hadir: number | null; nilai: number | null };
const SERI = [["hadir", "Kehadiran (%)", "bg-utama"], ["nilai", "Rata-rata Nilai", "bg-biru"]] as const;

/** Grafik batang berpasangan, skala 0–100. */
export function GrafikGrup({ isi }: { isi: Grup[] }) {
  return (
    <div className="grid gap-5">
      <ul className="flex flex-wrap gap-5 text-[13px]">{SERI.map(([k, t, w]) => <li key={k} className="flex items-center gap-2"><span className={cx("size-3 rounded-sm", w)} />{t}</li>)}</ul>
      <div className="grid grid-cols-[28px_1fr] gap-2">
        <div aria-hidden className="flex h-56 flex-col justify-between text-right text-xs leading-none text-redup">{[100, 75, 50, 25, 0].map((x) => <span key={x}>{x}</span>)}</div>
        <div className="relative h-56">
          <div aria-hidden className="absolute inset-0 flex flex-col justify-between">{[0, 1, 2, 3, 4].map((x) => <span key={x} className="h-px bg-garis-kartu" />)}</div>
          <div className="absolute inset-0 flex">
            {isi.map((g) => (
              <div key={g.nama} className="flex flex-1 items-end justify-center gap-1.5">
                {SERI.map(([k, t, w]) => {
                  const v = g[k];
                  const teks = v === null ? "–" : k === "hadir" ? `${v}%` : desimal(v);
                  return (
                    <div key={k} className="flex h-full w-10 flex-col items-center justify-end" title={`${g.nama} • ${t}: ${teks}`}>
                      <span className="mb-1 text-xs font-semibold text-tinta"><span className="sr-only">{g.nama}, {t}: </span>{teks}</span>
                      <span className={cx("w-full rounded-t", w)} style={{ height: `${(Math.min(100, v ?? 0) * 88) / 100}%` }} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <span />
        <div className="flex">{isi.map((g) => <span key={g.nama} className="flex-1 px-1 text-center text-xs font-medium text-teks">{g.nama}</span>)}</div>
      </div>
    </div>
  );
}
