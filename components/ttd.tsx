"use client";

import { useRef, type PointerEvent, type RefObject } from "react";
import { Tombol } from "./dasar";

/** Kanvas tanda tangan; bisa memakai mouse, pena, atau layar sentuh. */
export function KanvasTtd({ kanvas, isi, ubah }: { kanvas: RefObject<HTMLCanvasElement | null>; isi: boolean; ubah: (ada: boolean) => void }) {
  const menggores = useRef(false);
  const titik = (e: PointerEvent<HTMLCanvasElement>) => {
    const k = e.currentTarget;
    const r = k.getBoundingClientRect();
    return [((e.clientX - r.left) * k.width) / r.width, ((e.clientY - r.top) * k.height) / r.height] as const;
  };
  const mulai = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const g = e.currentTarget.getContext("2d")!;
    Object.assign(g, { lineWidth: 5, lineCap: "round", lineJoin: "round", strokeStyle: "#111b2b" });
    g.beginPath();
    g.moveTo(...titik(e));
    menggores.current = true;
  };
  const gores = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!menggores.current) return;
    const g = e.currentTarget.getContext("2d")!;
    g.lineTo(...titik(e));
    g.stroke();
    if (!isi) ubah(true);
  };
  const selesai = () => {
    menggores.current = false;
  };
  return (
    <div className="grid gap-3">
      <div className="relative">
        <canvas ref={kanvas} width={1200} height={440} aria-label="Area tanda tangan" onPointerDown={mulai} onPointerMove={gores} onPointerUp={selesai} onPointerCancel={selesai} className="block aspect-[30/11] w-full touch-none rounded-xl border border-garis bg-lunak shadow-cekung" />
        <span aria-hidden className="pointer-events-none absolute inset-x-[10%] bottom-[22%] border-b border-dashed border-[#c3c9d4]" />
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-redup">
        <span>Tanda tangani di atas garis memakai mouse atau layar sentuh</span>
        <Tombol
          kecil
          ikon="eraser"
          disabled={!isi}
          onClick={() => {
            kanvas.current?.getContext("2d")?.clearRect(0, 0, 1200, 440);
            ubah(false);
          }}
        >
          Hapus
        </Tombol>
      </div>
    </div>
  );
}
