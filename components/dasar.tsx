import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { inisial } from "@/lib/hitung";
import { alamat } from "@/lib/aksi/berkas";
import { JudulTab } from "./judul-tab";

export const cx = (...k: (string | false | null | undefined)[]) => k.filter(Boolean).join(" ");

/** Ikon yang sama dengan aplikasi mobile; warnanya mengikuti warna teks. */
export function Ikon({ n, s = 18, className }: { n: string; s?: number; className?: string }) {
  const m = `url(/icons/${n}.webp) center / contain no-repeat`;
  const gaya: CSSProperties = { width: s, height: s, mask: m, WebkitMask: m };
  return <span aria-hidden className={cx("inline-block shrink-0 bg-current", className)} style={gaya} />;
}

export type Nada = "merah" | "hijau" | "kuning" | "biru" | "abu";
const NADA: Record<Nada, string> = {
  merah: "bg-merah-muda text-merah",
  hijau: "bg-hijau-muda text-hijau",
  kuning: "bg-kuning-muda text-kuning",
  biru: "bg-biru-muda text-biru",
  abu: "bg-[#eef0f4] text-redup",
};

export function Lencana({ nada = "abu", titik, children }: { nada?: Nada; titik?: boolean; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", NADA[nada])}>
      {titik && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function KotakIkon({ n, nada = "merah", s = 40 }: { n: string; nada?: Nada; s?: number }) {
  return (
    <span className={cx("grid shrink-0 place-items-center rounded-lg", NADA[nada])} style={{ width: s, height: s, boxShadow: "inset 1px 1px 3px rgb(33 46 71 / .1), inset -1px -1px 2px rgb(255 255 255 / .9)" }}>
      <Ikon n={n} s={Math.round(s * 0.48)} />
    </span>
  );
}

const JENIS = {
  utama: "bg-utama text-white shadow-utama hover:bg-utama-gelap",
  biasa: "border border-garis bg-white text-teks shadow-tombol hover:bg-lunak",
  bahaya: "border border-merah-garis bg-white text-merah shadow-tombol hover:bg-merah-muda",
  putih: "bg-white text-utama hover:bg-merah-muda",
  polos: "text-utama hover:underline",
};
type PropTombol = {
  jenis?: keyof typeof JENIS;
  ikon?: string;
  ikonAkhir?: string;
  kecil?: boolean;
  penuh?: boolean;
  href?: string;
  sibuk?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function Tombol({ jenis = "biasa", ikon, ikonAkhir, kecil, penuh, href, sibuk, className, children, disabled, ...r }: PropTombol) {
  const k = cx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors",
    jenis === "polos" ? "text-[13px]" : kecil ? "h-9 px-3.5 text-[13px]" : "h-[42px] px-[18px] text-sm",
    penuh && "w-full",
    disabled || sibuk ? "cursor-not-allowed border border-garis bg-[#eef0f4] text-redup" : JENIS[jenis],
    className,
  );
  const isi = (
    <>
      {ikon && <Ikon n={ikon} s={kecil ? 15 : 17} />}
      {sibuk ? "Memproses…" : children}
      {ikonAkhir && <Ikon n={ikonAkhir} s={kecil ? 14 : 16} />}
    </>
  );
  if (href && !disabled) return <Link href={href} className={k} onClick={r.onClick as never}>{isi}</Link>;
  return <button type="button" className={k} disabled={disabled || sibuk} {...r}>{isi}</button>;
}

export function Kartu({ judul, sub, aksi, children, rapat, className }: { judul?: ReactNode; sub?: ReactNode; aksi?: ReactNode; children?: ReactNode; rapat?: boolean; className?: string }) {
  return (
    <section className={cx("min-w-0 overflow-hidden rounded-xl border border-garis-kartu bg-white shadow-kartu", className)}>
      {judul && (
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold leading-snug">{judul}</h2>
            {sub && <p className="text-[13px] text-redup">{sub}</p>}
          </div>
          {aksi && <div className="flex flex-wrap items-center gap-2">{aksi}</div>}
        </header>
      )}
      <div className={rapat ? "" : cx("px-5 pb-5 sm:px-6 sm:pb-6", !judul && "pt-5 sm:pt-6")}>{children}</div>
    </section>
  );
}

export function Stat({ label, nilai, ket, ikon, nada = "merah" }: { label: string; nilai: ReactNode; ket?: ReactNode; ikon?: string; nada?: Nada }) {
  return (
    <div className="min-w-0 rounded-xl border border-garis-kartu bg-white p-5 shadow-kartu">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-redup">{label}</p>
        {ikon && <KotakIkon n={ikon} nada={nada} s={38} />}
      </div>
      <p className="mt-1 text-[28px] font-bold leading-tight text-tinta">{nilai}</p>
      {ket && <p className="mt-0.5 text-xs text-redup">{ket}</p>}
    </div>
  );
}
export const Statistik = ({ children, n = 4 }: { children: ReactNode; n?: 3 | 4 }) => (
  <div className={cx("grid gap-5 sm:grid-cols-2", n === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3")}>{children}</div>
);

/** Tata letak 8:4 seperti di desain. */
export const Dua = ({ kiri, kanan }: { kiri: ReactNode; kanan: ReactNode }) => (
  <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
    <div className="grid min-w-0 gap-6">{kiri}</div>
    <div className="grid min-w-0 gap-6">{kanan}</div>
  </div>
);

export type Jejak = [string, string?][];
export function Kepala({ jejak, judul, lencana, sub, aksi, kembali }: { jejak?: Jejak; judul: ReactNode; lencana?: ReactNode; sub?: ReactNode; aksi?: ReactNode; kembali?: string }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      {typeof judul === "string" && <JudulTab teks={judul} />}
      <div className="min-w-0">
        {jejak && (
          <nav aria-label="Lokasi halaman" className="mb-2 flex flex-wrap gap-x-2 text-[13px] text-redup">
            {jejak.map(([nama, ke], i) => (
              <span key={i} className="flex gap-2">
                {i > 0 && <span>/</span>}
                {ke ? <Link href={ke} className="hover:text-utama">{nama}</Link> : <span className="font-semibold text-utama">{nama}</span>}
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {kembali && (
            <Link href={kembali} aria-label="Kembali" className="grid size-9 place-items-center rounded-lg border border-garis bg-white shadow-tombol hover:bg-lunak">
              <Ikon n="arrow_left" s={16} />
            </Link>
          )}
          <h1 className="text-2xl font-bold leading-tight">{judul}</h1>
          {lencana}
        </div>
        {sub && <p className="mt-1 text-sm text-redup">{sub}</p>}
      </div>
      {aksi && <div className="flex flex-wrap items-center gap-3">{aksi}</div>}
    </header>
  );
}

export function Avatar({ nama, foto, s = 36 }: { nama: string; foto?: string | null; s?: number }) {
  if (foto) {
    // eslint-disable-next-line @next/next/no-img-element -- foto dari Supabase Storage, ukurannya sudah kecil
    return <img src={alamat(foto)} alt="" className="shrink-0 rounded-full object-cover" style={{ width: s, height: s }} />;
  }
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-biru-muda font-bold text-[#173f75]" style={{ width: s, height: s, fontSize: s * 0.36, boxShadow: "inset 1px 1px 3px rgb(33 46 71 / .1), inset -1px -1px 2px rgb(255 255 255 / .9)" }}>
      {inisial(nama)}
    </span>
  );
}
export const Orang = ({ nama, sub, foto }: { nama: string; sub?: ReactNode; foto?: string | null }) => (
  <div className="flex min-w-0 items-center gap-3">
    <Avatar nama={nama} foto={foto} />
    <div className="min-w-0">
      <p className="font-semibold text-tinta">{nama}</p>
      {sub && <p className="text-xs text-redup">{sub}</p>}
    </div>
  </div>
);
export const Sel = ({ atas, bawah }: { atas: ReactNode; bawah?: ReactNode }) => (
  <div className="min-w-36">
    <p className="font-semibold text-tinta">{atas}</p>
    {bawah && <p className="text-xs text-redup">{bawah}</p>}
  </div>
);

/** Tabel data penuh. `kolom` diakhiri ">" berarti rata kanan. */
export function Tabel({ kolom, baris, kosong = "Belum ada data." }: { kolom: string[]; baris: { id: string | number; sel: ReactNode[] }[]; kosong?: ReactNode }) {
  if (!baris.length) return <Kosong>{kosong}</Kosong>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-[13.5px]">
        <thead className="bg-latar text-xs font-semibold uppercase tracking-wide text-redup">
          <tr>{kolom.map((k, i) => <th key={i} scope="col" className={cx("px-4 py-3 first:pl-6 last:pr-6", k.endsWith(">") && "text-right")}>{k.replace(">", "")}</th>)}</tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.id} className="border-t border-garis-kartu hover:bg-lunak">
              {b.sel.map((s, i) => <td key={i} className={cx("px-4 py-3.5 align-middle first:pl-6 last:pr-6", kolom[i]?.endsWith(">") && "text-right")}>{s}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const Aksi = ({ children }: { children: ReactNode }) => <div className="flex justify-end gap-2">{children}</div>;

export const Kosong = ({ children, ikon = "info" }: { children: ReactNode; ikon?: string }) => (
  <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-redup">
    <KotakIkon n={ikon} nada="abu" />
    <div>{children}</div>
  </div>
);

export function Info({ nada = "biru", ikon = "info", children }: { nada?: Nada; ikon?: string; children: ReactNode }) {
  return (
    <div className={cx("flex items-start gap-2.5 rounded-lg px-4 py-3 text-[13px] font-medium", NADA[nada])}>
      <Ikon n={ikon} s={17} className="mt-0.5" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export const Rincian = ({ isi }: { isi: [string, ReactNode][] }) => (
  <dl className="grid gap-2.5 text-[13px]">
    {isi.map(([k, v]) => (
      <div key={k} className="flex items-start justify-between gap-4">
        <dt className="shrink-0 text-redup">{k}</dt>
        <dd className="text-right font-semibold text-tinta">{v}</dd>
      </div>
    ))}
  </dl>
);

export const Progres = ({ nilai }: { nilai: number }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-[#e9ebf0]" role="progressbar" aria-valuenow={Math.round(nilai)} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-full rounded-full bg-utama" style={{ width: `${Math.min(100, Math.max(0, nilai))}%` }} />
  </div>
);

export function Baris({ ikon, nada, judul, sub, kanan, href }: { ikon?: string; nada?: Nada; judul: ReactNode; sub?: ReactNode; kanan?: ReactNode; href?: string }) {
  const isi = (
    <>
      {ikon && <KotakIkon n={ikon} nada={nada} />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-tinta">{judul}</p>
        {sub && <p className="text-[13px] text-redup">{sub}</p>}
      </div>
      {kanan && <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5">{kanan}</div>}
      {href && <Ikon n="chevron_right" s={16} className="text-redup" />}
    </>
  );
  const k = "flex items-center gap-3.5 border-t border-garis-kartu py-3.5 first:border-0 first:pt-0 last:pb-0";
  return href ? <Link href={href} className={cx(k, "hover:text-utama")}>{isi}</Link> : <div className={k}>{isi}</div>;
}

export function Langkah({ isi, kini }: { isi: string[]; kini: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-3 text-[13px] font-semibold">
      {isi.map((x, i) => (
        <li key={x} className={cx("flex items-center gap-2", i <= kini ? "text-utama" : "text-redup")} aria-current={i === kini ? "step" : undefined}>
          {i > 0 && <span className="h-px w-8 bg-garis" />}
          <span className={cx("grid size-7 place-items-center rounded-full text-xs", i <= kini ? "bg-utama text-white" : "border border-garis bg-white")}>{i < kini ? <Ikon n="check" s={13} /> : i + 1}</span>
          {x}
        </li>
      ))}
    </ol>
  );
}
