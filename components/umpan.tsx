"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Ikon, KotakIkon, Tombol, cx, type Nada } from "./dasar";

type Pesan = { id: number; teks: string; galat: boolean };
const ToastCtx = createContext<(teks: string, galat?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function PenyediaToast({ children }: { children: ReactNode }) {
  const [isi, setIsi] = useState<Pesan[]>([]);
  const nomor = useRef(0);
  const tampil = useCallback((teks: string, galat = false) => {
    const id = ++nomor.current;
    setIsi((x) => [...x.slice(-2), { id, teks, galat }]);
    setTimeout(() => setIsi((x) => x.filter((p) => p.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={tampil}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-6 top-20 z-[80] grid gap-2.5">
        {isi.map((p) => (
          <div key={p.id} role={p.galat ? "alert" : undefined} className={cx("anim-masuk flex max-w-sm items-center gap-3 rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-tinta shadow-panel", p.galat ? "border-merah-garis" : "border-garis")}>
            <Ikon n={p.galat ? "triangle_alert" : "circle_check"} className={p.galat ? "text-merah" : "text-hijau"} />
            {p.teks}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Jalankan aksi: tombol sibuk, pesan gagal tampil sebagai toast. */
export function useAksi() {
  const toast = useToast();
  const [sibuk, setSibuk] = useState(false);
  const berjalan = useRef(false);
  const jalan = useCallback(
    async (f: () => Promise<unknown>): Promise<boolean> => {
      if (berjalan.current) return false;
      berjalan.current = true;
      setSibuk(true);
      try {
        await f();
        return true;
      } catch (e) {
        toast(e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.", true);
        return false;
      } finally {
        berjalan.current = false;
        setSibuk(false);
      }
    },
    [toast],
  );
  return { jalan, sibuk, toast };
}

function Lapis({ tutup, label, laci, lebar, children }: { tutup: () => void; label: string; laci?: boolean; lebar?: number; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const terakhir = useRef(tutup);
  useEffect(() => {
    terakhir.current = tutup;
  });
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        terakhir.current();
      }}
      onMouseDown={(e) => e.target === ref.current && terakhir.current()}
      className={cx("overflow-hidden bg-white p-0 text-teks shadow-panel backdrop:bg-[#0a0b0c]/45", laci ? "anim-geser fixed inset-y-0 right-0 m-0 ml-auto h-dvh max-h-none w-[420px] max-w-full" : "anim-masuk max-h-[88dvh] max-w-[calc(100vw-32px)] rounded-2xl")}
      style={{ width: lebar }}
    >
      {children}
    </dialog>
  );
}

export function Dialog({ judul, sub, tutup, children, kaki, lebar = 480 }: { judul: string; sub?: ReactNode; tutup: () => void; children?: ReactNode; kaki?: ReactNode; lebar?: number }) {
  return (
    <Lapis tutup={tutup} label={judul} lebar={lebar}>
      <div className="flex max-h-[88dvh] flex-col">
        <Atas judul={judul} sub={sub} tutup={tutup} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto px-6 pb-6">{children}</div>
        {kaki && <footer className="flex flex-wrap justify-end gap-3 border-t border-garis px-6 py-4">{kaki}</footer>}
      </div>
    </Lapis>
  );
}

export function Laci({ judul, sub, tutup, children, kaki, lebar }: { judul: string; sub?: ReactNode; tutup: () => void; children: ReactNode; kaki?: ReactNode; lebar?: number }) {
  return (
    <Lapis tutup={tutup} label={judul} laci lebar={lebar}>
      <div className="flex h-full flex-col">
        <Atas judul={judul} sub={sub} tutup={tutup} />
        <div className="grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-4 overflow-y-auto px-6 pb-6">{children}</div>
        {kaki && <footer className="flex flex-wrap justify-end gap-3 border-t border-garis px-6 py-4">{kaki}</footer>}
      </div>
    </Lapis>
  );
}

const Atas = ({ judul, sub, tutup }: { judul: string; sub?: ReactNode; tutup: () => void }) => (
  <header className="flex items-start justify-between gap-4 px-6 pb-4 pt-5">
    <div>
      <h2 className="text-lg font-bold leading-snug">{judul}</h2>
      {sub && <p className="mt-0.5 text-[13px] text-redup">{sub}</p>}
    </div>
    <button type="button" aria-label="Tutup" onClick={tutup} className="grid size-8 shrink-0 place-items-center rounded-lg text-redup hover:bg-latar">
      <Ikon n="cross" s={20} />
    </button>
  </header>
);

export function Yakin({ judul, isi, ya, tutup, ikon = "triangle_alert", nada = "merah", batal = "Batal", sibuk, lanjut }: { judul: string; isi: ReactNode; ya: string; tutup: () => void; ikon?: string; nada?: Nada; batal?: string; sibuk?: boolean; lanjut: () => void }) {
  return (
    <Dialog judul={judul} tutup={tutup} kaki={<><Tombol onClick={tutup}>{batal}</Tombol><Tombol jenis="utama" sibuk={sibuk} onClick={lanjut}>{ya}</Tombol></>}>
      <div className="flex items-start gap-4">
        <KotakIkon n={ikon} nada={nada} s={44} />
        <div className="text-sm">{isi}</div>
      </div>
    </Dialog>
  );
}

/** Dialog hasil: ikon hijau, pesan, dan tombol lanjut. */
export function Berhasil({ judul, isi, aksi, tutup, ikon = "circle_check" }: { judul: string; isi: ReactNode; aksi?: ReactNode; tutup: () => void; ikon?: string }) {
  return (
    <Dialog judul={judul} tutup={tutup} kaki={aksi ?? <Tombol jenis="utama" onClick={tutup}>Selesai</Tombol>}>
      <div className="flex items-start gap-4">
        <KotakIkon n={ikon} nada="hijau" s={44} />
        <div className="text-sm">{isi}</div>
      </div>
    </Dialog>
  );
}
