"use client";

import { notFound, useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Info, Kartu, Kepala, Tombol } from "@/components/dasar";
import { AreaTeks, Medan, Pilih, Segmen } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { kirimArahan } from "@/lib/aksi/nilai";
import { berisiko, pesertaDari, rekapHadir } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";

const JENIS = ["Kehadiran", "Konsultasi", "Remedial"];

export default function HubungiAsisten() {
  const { d, muat, c } = usePraktikum();
  const { nim } = useParams<{ nim: string }>();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const nama = pesertaDari(d, c.id).get(nim);
  const asisten = [...new Set([c.asisten_name, ...d.shift.flatMap((s) => [s.asisten_name, s.partner_name])])].filter(Boolean);
  const risiko = berisiko(d).find((r) => r.course.id === c.id && r.nim === nim);
  const [ke, setKe] = useState(asisten[0]);
  const [jenis, setJenis] = useState(risiko && risiko.hadir >= 75 ? JENIS[2] : JENIS[0]);
  const [pesan, setPesan] = useState("");
  if (!nama) notFound();
  const siswa = risiko ?? { nim, nama, course: c, hadir: 100, nilai: null, tinggi: false, rekap: rekapHadir(d, c.id, nim) };
  const kembali = `/dosen/peringatan/${c.id}/${nim}`;
  return (
    <>
      <Kepala jejak={[["Peringatan", "/dosen/peringatan"], [nama, kembali], ["Hubungi Asisten"]]} kembali={kembali} judul="Hubungi Asisten" sub={`Tindak lanjut untuk ${nama} (${nim}) • ${c.name}`} />
      <Kartu judul="Isi Pesan" className="max-w-3xl">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void jalan(async () => {
              if (pesan.trim().length < 10) throw new Error("Tulis pesan untuk asisten minimal 10 karakter.");
              await kirimArahan(siswa, ke, jenis, pesan.trim());
              await muat("arahan");
              toast(`Pesan terkirim ke ${ke}`);
              router.push(kembali);
            });
          }}
        >
          <Medan label="Asisten Penerima" wajib><Pilih value={ke} onChange={(e) => setKe(e.target.value)} pilihan={asisten} /></Medan>
          <Medan label="Tindak Lanjut" wajib grup><Segmen label="Tindak lanjut" nilai={jenis} ubah={setJenis} pilihan={JENIS.map((x) => ({ v: x, t: x }))} /></Medan>
          <Medan label="Pesan untuk Asisten" wajib><AreaTeks value={pesan} onChange={(e) => setPesan(e.target.value)} placeholder="Tulis arahan tindak lanjut untuk asisten..." /></Medan>
          <Info>Asisten dan praktikan sama-sama menerima arahan ini sebagai notifikasi.</Info>
          <div className="flex justify-end gap-3"><Tombol href={kembali}>Batal</Tombol><Tombol type="submit" jenis="utama" ikon="send" sibuk={sibuk}>Kirim Pesan</Tombol></div>
        </form>
      </Kartu>
    </>
  );
}
