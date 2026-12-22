"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { Pengerjaan, type HasilKerja } from "@/components/pengerjaan";
import { kumpulkanPilgan, NAMA_UJIAN } from "@/lib/aksi/ujian";
import { hasilMilik, statusUjian } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";

export default function KerjakanUjian() {
  const { d, saya, muat, c } = usePraktikum();
  const { jenis } = useParams<{ jenis: string }>();
  const router = useRouter();
  const u = d.ujian.find((x) => x.course_id === c.id && x.exam_kind === jenis && x.exam_type === "pilgan");
  const selesai = `/praktikan/praktikum/${c.id}/ujian/${jenis}`;
  const kunci = `itlg-ujian:${saya.identifier}:${u?.id}`;
  // Pengerjaan yang sudah dimulai tetap dibuka sampai jawabannya terkirim, walau ujiannya baru saja ditutup.
  const bisa = !!u && !hasilMilik(d, u.id, saya.identifier) && (statusUjian(u) === "buka" || localStorage.getItem(kunci) !== null);
  useEffect(() => {
    if (!bisa) router.replace(selesai);
  }, [bisa, router, selesai]);
  const kumpul = useCallback(
    async (h: HasilKerja) => {
      if (!u) return;
      await kumpulkanPilgan({ d, saya }, c, u, h);
      await muat("hasil", "kunci");
    },
    [d, saya, c, u, muat],
  );
  if (!bisa) return null;
  return <Pengerjaan kunci={kunci} nama={NAMA_UJIAN[u.exam_kind]} judul={u.title} sub={`Praktikum ${c.name}`} soal={u.questions_json.map((q) => ({ teks: q.text, opsi: q.options }))} menit={u.duration_minutes} tutup={+new Date(u.close_at)} selesai={selesai} kumpul={kumpul} />;
}
