"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Info, Kartu, Kepala, Tombol } from "@/components/dasar";
import { AreaTeks, Centang, Medan, Segmen } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { mintaRevisi } from "@/lib/aksi/nilai";
import { useData } from "@/lib/data";
import { course } from "@/lib/hitung";

const BAGIAN = ["Nilai Tugas", "Presensi", "Nilai Akhir"];

export default function MintaRevisi() {
  const { d, saya, muat } = useData();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const c = course(d, useSearchParams().get("p") ?? "") ?? d.courses[0];
  const nama = [...new Set([c.asisten_name, ...d.shift.filter((s) => s.course_name.toLowerCase().includes(c.name.toLowerCase())).flatMap((s) => [s.asisten_name, s.partner_name])])].filter(Boolean);
  const [ke, setKe] = useState(nama);
  const [bagian, setBagian] = useState(BAGIAN[0]);
  const [catatan, setCatatan] = useState("");
  const kembali = `/dosen/validasi?p=${c.id}`;
  return (
    <>
      <Kepala jejak={[["Validasi", kembali], ["Minta Revisi"]]} kembali={kembali} judul="Minta Revisi" sub={`${c.name} • kirim catatan revisi nilai ke asisten penilai`} />
      <Kartu judul="Detail Revisi" className="max-w-3xl">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void jalan(async () => {
              if (!ke.length) throw new Error("Pilih minimal satu asisten penerima revisi.");
              if (catatan.trim().length < 10) throw new Error("Tulis catatan revisi minimal 10 karakter.");
              await mintaRevisi({ d, saya }, c, bagian, catatan.trim(), ke);
              await muat("validasi");
              toast("Permintaan revisi terkirim ke asisten");
              router.push(kembali);
            });
          }}
        >
          <Medan label="Kirim Ke" wajib grup><div className="grid gap-3">{nama.map((n) => <Centang key={n} nilai={ke.includes(n)} ubah={(v) => setKe(v ? [...ke, n] : ke.filter((x) => x !== n))}>{n}</Centang>)}</div></Medan>
          <Medan label="Bagian yang Direvisi" wajib grup><Segmen label="Bagian yang direvisi" nilai={bagian} ubah={setBagian} pilihan={BAGIAN.map((x) => ({ v: x, t: x }))} /></Medan>
          <Medan label="Catatan Revisi" wajib><AreaTeks value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Jelaskan nilai yang perlu diperiksa ulang..." /></Medan>
          <Info>Selama revisi berlangsung, nilai akhir praktikum ini belum bisa divalidasi.</Info>
          <div className="flex justify-end gap-3"><Tombol href={kembali}>Batal</Tombol><Tombol type="submit" jenis="utama" ikon="send" sibuk={sibuk}>Kirim Permintaan</Tombol></div>
        </form>
      </Kartu>
    </>
  );
}
