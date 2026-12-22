"use client";

import { useEffect, useState } from "react";

/** Penghitung lama sesi, misalnya 00:42:15. */
export function Durasi({ sejak }: { sejak: string }) {
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((kini - +new Date(sejak)) / 1000));
  return <span className="tabular-nums">{[s / 3600, (s % 3600) / 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, "0")).join(":")}</span>;
}
