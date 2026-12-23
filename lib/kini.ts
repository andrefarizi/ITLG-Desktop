"use client";

import { useEffect, useState } from "react";

/** Waktu sekarang yang diperbarui tiap 30 detik, supaya tenggat di layar ikut berjalan. */
export function useKini() {
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return kini;
}
