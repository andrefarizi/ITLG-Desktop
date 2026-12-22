"use client";

import { notFound, useParams } from "next/navigation";
import { useData } from "./data";
import { course, pertemuan } from "./hitung";

/** Praktikum dari alamat halaman: /…/[id] */
export function usePraktikum() {
  const k = useData();
  const c = course(k.d, useParams<{ id: string }>().id);
  if (!c) notFound();
  return { ...k, c };
}

/** Praktikum dan pertemuan dari alamat halaman: /…/[id]/[n] */
export function usePertemuan() {
  const k = usePraktikum();
  const m = pertemuan(k.d, k.c.id, Number(useParams<{ n: string }>().n));
  if (!m) notFound();
  return { ...k, m };
}
