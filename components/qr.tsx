"use client";

import { useEffect, useRef, useState } from "react";
import { Ikon } from "./dasar";

export function GambarQr({ isi, s = 260 }: { isi: string; s?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let batal = false;
    import("qrcode").then((q) => q.toDataURL(isi, { width: s * 2, margin: 1 })).then((u) => !batal && setSrc(u), () => {});
    return () => {
      batal = true;
    };
  }, [isi, s]);
  // eslint-disable-next-line @next/next/no-img-element -- gambar dibuat di peramban
  return <div className="rounded-xl border border-garis bg-white p-3 shadow-tombol" style={{ width: s + 26, height: s + 26 }}>{src && <img src={src} alt="Kode QR presensi" width={s} height={s} />}</div>;
}

/** Pemindai QR dari kamera laptop. `terima` mengembalikan true bila kodenya dipakai. */
export function Pemindai({ terima, petunjuk }: { terima: (isi: string) => boolean; petunjuk: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [galat, setGalat] = useState("");
  const cb = useRef(terima);
  useEffect(() => {
    cb.current = terima;
  });
  useEffect(() => {
    let batal = false;
    let aliran: MediaStream | undefined;
    let jeda: ReturnType<typeof setTimeout>;
    (async () => {
      if (!navigator.mediaDevices) throw new Error();
      const [{ default: jsQR }, s] = await Promise.all([import("jsqr"), navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } })]);
      aliran = s;
      const v = video.current;
      if (batal || !v) return s.getTracks().forEach((t) => t.stop());
      v.srcObject = s;
      await v.play();
      const kanvas = document.createElement("canvas");
      const g = kanvas.getContext("2d", { willReadFrequently: true })!;
      let terakhir = "";
      let kapan = 0;
      const baca = () => {
        if (batal) return;
        if (v.videoWidth) {
          kanvas.width = 640;
          kanvas.height = Math.round((640 * v.videoHeight) / v.videoWidth);
          g.drawImage(v, 0, 0, kanvas.width, kanvas.height);
          const h = jsQR(g.getImageData(0, 0, kanvas.width, kanvas.height).data, kanvas.width, kanvas.height);
          // Kode yang sama dan ditolak tidak diulang sebelum 3 detik.
          if (h?.data && (h.data !== terakhir || Date.now() - kapan > 3000)) {
            terakhir = h.data;
            kapan = Date.now();
            if (cb.current(h.data)) return;
          }
        }
        jeda = setTimeout(baca, 200);
      };
      baca();
    })().catch(() => !batal && setGalat("Kamera tidak dapat diakses. Izinkan akses kamera di peramban, atau pakai cara lain di samping."));
    return () => {
      batal = true;
      clearTimeout(jeda);
      aliran?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-[#1d2025] text-white">
      <video ref={video} muted playsInline className="absolute inset-0 size-full object-cover" />
      {galat ? (
        <p role="alert" className="relative max-w-sm px-6 text-center text-sm">{galat}</p>
      ) : (
        <>
          <span className="absolute left-1/2 top-5 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold"><Ikon n="camera" s={14} />Kamera Aktif</span>
          <span className="relative aspect-square h-1/2 rounded-2xl border-4 border-white/85" />
          <span className="absolute bottom-5 rounded-full bg-black/55 px-3 py-1 text-xs">{petunjuk}</span>
        </>
      )}
    </div>
  );
}
