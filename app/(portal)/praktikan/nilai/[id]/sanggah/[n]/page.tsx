"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Lencana, Rincian, Tombol } from "@/components/dasar";
import { AreaTeks, Centang, Medan, Unggah } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ajukanSanggah } from "@/lib/aksi/nilai";
import { judulModul, tervalidasi, tugasMilik } from "@/lib/hitung";
import type { Berkas } from "@/lib/jenis";
import { usePertemuan } from "@/lib/param";

export default function SanggahNilai() {
  const { d, saya, muat, c, m } = usePertemuan();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [alasan, setAlasan] = useState("");
  const [files, setFiles] = useState<Berkas[]>([]);
  const n = m.meeting_number;
  const t = tugasMilik(d, c.id, n, saya.identifier);
  const ke = `/praktikan/nilai/${c.id}`;
  const berjalan = d.sanggah.some((s) => s.course_id === c.id && s.modul === n && s.user_identifier === saya.identifier && ["pending", "recommended_approve", "recommended_reject"].includes(s.status));
  const tutup = tervalidasi(d, c.id);
  const halangan = tutup ? "Nilai sudah divalidasi dosen dan tidak dapat disanggah lagi." : berjalan ? "Sanggahan untuk modul ini sedang ditinjau." : t?.score == null || t.status !== "graded" ? "Nilai modul ini belum tersedia." : null;
  return (
    <>
      <Kepala jejak={[["Nilai", "/praktikan/nilai"], [c.name, ke], ["Sanggah Nilai"]]} kembali={ke} judul={`Sanggah Nilai Modul ${n}`} lencana={<Lencana nada={halangan ? "abu" : "hijau"}>{halangan ? "Tertutup" : "Terbuka"}</Lencana>} sub={`Praktikum ${c.name}`} />
      {halangan ? <Kartu><Kosong ikon="lock_on">{halangan}</Kosong></Kartu> : (
        <Dua
          kiri={
            <Kartu judul="Pengajuan Sanggahan">
              <form
                className="grid gap-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void jalan(async () => {
                    if (alasan.trim().length < 10) throw new Error("Tulis alasan sanggahan minimal 10 karakter.");
                    if (!files.length) throw new Error("Lampirkan bukti pendukung sanggahan.");
                    await ajukanSanggah({ d, saya }, c, n, { komponen: [`Tugas ${n}`], alasan: alasan.trim(), bukti: files[0].name, nilai: t!.score! });
                    await muat("sanggah");
                    toast("Sanggahan terkirim ke asisten");
                    router.push(ke);
                  });
                }}
              >
                <Medan label="Komponen yang Disanggah" wajib grup><Centang nilai ubah={() => {}}>Tugas {n} • Nilai {t!.score} / 100</Centang></Medan>
                <Medan label="Alasan Sanggahan" wajib bantu="Minimal 10 karakter."><AreaTeks value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Jelaskan bagian yang menurut anda perlu ditinjau ulang..." /></Medan>
                <Medan label="Lampirkan Bukti" wajib grup><Unggah folder={`sanggah/${c.id}/m${n}/${saya.identifier}`} izin={["pdf", "png", "jpg", "zip", "docx"]} maks={1} isi={files} ubah={setFiles} /></Medan>
                <div className="flex justify-end gap-3"><Tombol href={ke}>Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>Kirim Sanggahan</Tombol></div>
              </form>
            </Kartu>
          }
          kanan={
            <Kartu judul="Ringkasan Nilai">
              <p className="mb-4 text-[40px] font-bold leading-none text-tinta">{t!.score}<span className="text-base font-medium text-redup"> / 100</span></p>
              <Rincian isi={[["Modul", `Modul ${n} • Tugas ${n}`], ["Topik", judulModul(m)], ["Penilai", c.asisten_name]]} />
              <div className="mt-4"><Info>Sanggahan ditinjau asisten, lalu diputuskan dosen. Hanya bisa diajukan sebelum nilai divalidasi.</Info></div>
            </Kartu>
          }
        />
      )}
    </>
  );
}
