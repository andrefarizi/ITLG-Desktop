"use client";

import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import type { Berkas } from "@/lib/jenis";
import { alamat, cari, ekstensi, periksaBerkas, unduh, unggah } from "@/lib/aksi/berkas";
import { Ikon, KotakIkon, Tombol, cx } from "./dasar";
import { useAksi } from "./umpan";

const KOLOM = "w-full rounded-lg border border-garis bg-lunak px-3.5 text-sm text-tinta shadow-cekung placeholder:text-[#9aa2af] disabled:text-redup";

export function Medan({ label, wajib, opsional, bantu, grup, children }: { label: ReactNode; wajib?: boolean; opsional?: boolean; bantu?: ReactNode; grup?: boolean; children: ReactNode }) {
  const T = grup ? "fieldset" : "label";
  const J = grup ? "legend" : "span";
  return (
    <T className="block min-w-0">
      <J className="mb-1.5 block text-[13px] font-semibold text-teks">
        {label}
        {wajib && <span className="text-merah"> *</span>}
        {opsional && <span className="font-normal text-redup"> (opsional)</span>}
      </J>
      {children}
      {bantu && <span className="mt-1.5 block text-xs text-redup">{bantu}</span>}
    </T>
  );
}

export function Masukan({ ikon, akhir, className, ...r }: { ikon?: string; akhir?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="relative block">
      {ikon && <Ikon n={ikon} s={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-redup" />}
      <input className={cx(KOLOM, "h-[42px]", ikon ? "pl-10" : "", akhir ? "pr-11" : "", className)} {...r} />
      {akhir && <span className="absolute right-2 top-1/2 -translate-y-1/2">{akhir}</span>}
    </span>
  );
}
export const AreaTeks = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className={cx(KOLOM, "block resize-y py-3 leading-relaxed", p.className)} />;

export function Pilih({ pilihan, className, ...r }: { pilihan: (string | [string | number, string])[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cx("relative block", className)}>
      <select className="h-[42px] w-full appearance-none truncate rounded-lg border border-garis bg-white pl-3.5 pr-9 text-sm font-medium text-tinta shadow-tombol" {...r}>
        {pilihan.map((p) => (typeof p === "string" ? <option key={p}>{p}</option> : <option key={p[0]} value={p[0]}>{p[1]}</option>))}
      </select>
      <Ikon n="chevron_down" s={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-redup" />
    </span>
  );
}

/** Pilihan tunggal berbentuk tombol. */
export function Segmen<T extends string | number>({ pilihan, nilai, ubah, label }: { pilihan: { v: T; t: string; ikon?: string; mati?: boolean }[]; nilai: T; ubah: (v: T) => void; label: string }) {
  const nama = useId();
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2.5">
      {pilihan.map((p) => (
        <label key={p.v} className={cx("inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-[13.5px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-biru", p.mati ? "cursor-not-allowed border-garis bg-[#eef0f4] text-redup" : nilai === p.v ? "border-merah-garis bg-merah-muda text-merah" : "border-garis bg-white text-teks shadow-tombol hover:bg-lunak")}>
          <input type="radio" name={nama} className="sr-only" checked={nilai === p.v} disabled={p.mati} onChange={() => ubah(p.v)} />
          {p.ikon && <Ikon n={p.ikon} s={16} />}
          {p.t}
        </label>
      ))}
    </div>
  );
}

export function Tab<T extends string | number>({ pilihan, nilai, ubah }: { pilihan: [T, string][]; nilai: T; ubah: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {pilihan.map(([v, t]) => (
        <button key={v} type="button" aria-pressed={v === nilai} onClick={() => ubah(v)} className={cx("h-9 rounded-lg px-3 text-[12.5px] font-semibold", v === nilai ? "bg-utama text-white shadow-utama" : "border border-garis bg-white text-teks shadow-tombol hover:bg-lunak")}>
          {t}
        </button>
      ))}
    </div>
  );
}

export const Cari = ({ nilai, ubah, contoh }: { nilai: string; ubah: (v: string) => void; contoh: string }) => (
  <div className="w-full sm:w-80">
    <Masukan type="search" ikon="search" value={nilai} onChange={(e) => ubah(e.target.value)} placeholder={contoh} aria-label={contoh} />
  </div>
);

export function Centang({ nilai, ubah, children }: { nilai: boolean; ubah: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex items-start gap-2.5 text-sm">
      <input type="checkbox" checked={nilai} onChange={(e) => ubah(e.target.checked)} className="mt-0.5 size-[18px] accent-utama" />
      <span>{children}</span>
    </label>
  );
}

export function Sakelar({ nilai, ubah, judul, sub, ikon }: { nilai: boolean; ubah: (v: boolean) => void; judul: string; sub?: string; ikon?: string }) {
  return (
    <label className="flex items-center gap-3.5 rounded-lg border border-garis bg-white px-4 py-3 shadow-tombol">
      {ikon && <KotakIkon n={ikon} nada={nilai ? "merah" : "abu"} s={36} />}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-tinta">{judul}</span>
        {sub && <span className="block text-xs text-redup">{sub}</span>}
      </span>
      <input type="checkbox" role="switch" checked={nilai} onChange={(e) => ubah(e.target.checked)} className="peer sr-only" />
      <span className="flex h-6 w-11 shrink-0 items-center rounded-full bg-[#cfd4dc] p-0.5 transition-colors peer-checked:bg-utama peer-checked:[&>span]:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-biru">
        <span className="size-5 rounded-full bg-white shadow transition-transform" />
      </span>
    </label>
  );
}

const BISA_DIBUKA = ["pdf", "png", "jpg", "jpeg", "mp4"];

/** Satu berkas. Bila hanya namanya yang tersimpan, `folder` dipakai untuk mencarinya di server. */
export function BarisBerkas({ b, folder, hapus }: { b: Berkas; folder?: string; hapus?: () => void }) {
  const { jalan, sibuk } = useAksi();
  const ambil = () =>
    jalan(async () => {
      const path = b.path ?? (folder ? await cari(b.name, folder) : null);
      if (!path) throw new Error(`${b.name} belum tersedia di server.`);
      await unduh(path, b.name);
    });
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-garis bg-white px-3.5 py-3 shadow-tombol">
      <KotakIkon n="file" s={36} />
      <div className="min-w-0 flex-1 basis-32">
        <p className="truncate text-sm font-semibold text-tinta" title={b.name}>{b.name}</p>
        {b.meta && <p className="truncate text-xs text-redup">{b.meta}</p>}
      </div>
      {b.path && BISA_DIBUKA.includes(ekstensi(b.name)) && <a href={alamat(b.path)} target="_blank" rel="noreferrer" aria-label={`Lihat ${b.name}`} className="grid size-9 place-items-center rounded-lg border border-garis bg-white shadow-tombol hover:bg-lunak"><Ikon n="eye" s={16} /></a>}
      {(b.path || folder) && <Tombol kecil ikon="download" sibuk={sibuk} aria-label={`Unduh ${b.name}`} onClick={ambil}>Unduh</Tombol>}
      {hapus && (
        <button type="button" aria-label={`Hapus ${b.name}`} onClick={hapus} className="grid size-9 place-items-center rounded-lg text-merah hover:bg-merah-muda">
          <Ikon n="delete_filled" s={17} />
        </button>
      )}
    </div>
  );
}

/** Berkas langsung diunggah saat dipilih, sama seperti di aplikasi mobile. */
export function Unggah({ folder, izin, isi, ubah, maks = 5, maksMb = 20 }: { folder: string; izin: string[]; isi: Berkas[]; ubah: (b: Berkas[]) => void; maks?: number; maksMb?: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const [seret, setSeret] = useState(false);
  const { jalan, sibuk, toast } = useAksi();
  const penuh = maks > 1 && isi.length >= maks;
  const terima = (daftar: FileList | null) => {
    const f = [...(daftar ?? [])].slice(0, maks === 1 ? 1 : maks - isi.length);
    if (!f.length) return;
    void jalan(async () => {
      f.forEach((x) => periksaBerkas(x, izin, maksMb));
      const baru: Berkas[] = [];
      for (const x of f) baru.push(await unggah(folder, x));
      ubah(maks === 1 ? baru : [...isi, ...baru]);
      toast(`${baru.map((x) => x.name).join(", ")} berhasil diunggah`);
    });
  };
  return (
    <div className="grid gap-3">
      <button
        type="button"
        disabled={penuh || sibuk}
        onClick={() => ref.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setSeret(true);
        }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSeret(false);
          terima(e.dataTransfer.files);
        }}
        className={cx("flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed px-5 py-6 text-center text-sm disabled:cursor-not-allowed", seret ? "border-utama bg-merah-muda" : "border-[#c9ced8] bg-lunak hover:border-merah-garis")}
      >
        <Ikon n="cloud_upload_outlined" s={26} className="text-utama" />
        <span className="text-teks">{sibuk ? "Mengunggah…" : penuh ? `Maksimal ${maks} berkas` : <><strong className="text-utama">Klik untuk unggah</strong> atau tarik berkas ke sini</>}</span>
        <span className="text-xs text-redup">Format didukung {izin.map((x) => x.toUpperCase()).join(", ")} • Maks {maksMb} MB</span>
      </button>
      <input
        ref={ref}
        type="file"
        hidden
        multiple={maks > 1}
        accept={izin.map((x) => `.${x}`).join(",")}
        onChange={(e) => {
          terima(e.target.files);
          e.target.value = "";
        }}
      />
      {isi.map((b, i) => <BarisBerkas key={`${b.name}${i}`} b={b} hapus={() => ubah(isi.filter((_, j) => j !== i))} />)}
    </div>
  );
}
