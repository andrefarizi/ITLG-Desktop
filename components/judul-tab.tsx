"use client";

import { useEffect } from "react";

export function JudulTab({ teks }: { teks: string }) {
  useEffect(() => {
    document.title = `${teks} • ITLG Web`;
  }, [teks]);
  return null;
}
