"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { Pengerjaan, type HasilKerja } from "@/components/pengerjaan";
import { kumpulkanKuis } from "@/lib/aksi/praktikum";
import { judulKuis, kuisMilik, soalUntuk } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";

export default function KerjakanKuis() {
  const { d, saya, muat, c, m } = usePertemuan();
  const router = useRouter();
  const n = m.meeting_number;
  const selesai = `/praktikan/praktikum/${c.id}/${n}/kuis`;
  const soal = soalUntuk(d, c.id, n);
  const bisa = !kuisMilik(d, c.id, n, saya.identifier) && soal.length > 0;
  useEffect(() => {
    if (!bisa) router.replace(selesai);
  }, [bisa, router, selesai]);
  const kumpul = useCallback(
    async (h: HasilKerja) => {
      await kumpulkanKuis({ d, saya }, c, n, h);
      await muat("kuis", "kunci");
    },
    [d, saya, c, n, muat],
  );
  if (!bisa) return null;
  return <Pengerjaan kunci={`itlg-kuis:${saya.identifier}:${c.id}:${n}`} nama="Kuis" judul={judulKuis(c, m)} sub={`Praktikum ${c.name}`} soal={soal.map((s) => ({ teks: s.question, opsi: s.options }))} menit={m.kuis_durasi} selesai={selesai} kumpul={kumpul} />;
}
