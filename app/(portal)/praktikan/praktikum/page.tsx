"use client";

import { DaftarPraktikum } from "@/components/daftar-praktikum";
import { useData } from "@/lib/data";

export default function Praktikum() {
  const { d } = useData();
  return <DaftarPraktikum judul="Praktikum" sub={`Daftar Praktikum ${d.courses[0]?.semester ?? ""}`} dasar="/praktikan/praktikum" tombol="Lihat Detail" />;
}
