"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSesi } from "@/lib/data";

/** Arahkan ke beranda sesuai peran, atau ke halaman masuk. */
export default function Awal() {
  const { saya } = useSesi();
  const router = useRouter();
  useEffect(() => {
    if (saya !== undefined) router.replace(saya ? `/${saya.role}` : "/masuk");
  }, [saya, router]);
  return <p role="status" className="grid min-h-dvh animate-pulse place-items-center font-semibold text-redup">Memuat ITLG Web…</p>;
}
