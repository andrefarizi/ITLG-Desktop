"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Kartu, Kepala, Tombol } from "@/components/dasar";
import { Masukan, Medan, Pilih } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { tambahPertemuan } from "@/lib/aksi/praktikum";
import { pertemuanDari } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { dariInput, hariTanggal, isoTanggal } from "@/lib/waktu";

export default function TambahPertemuan() {
  const { d, saya, muat, c } = usePraktikum();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const ms = pertemuanDari(d, c.id);
  const sisa = Array.from({ length: 12 }, (_, i) => i + 1).filter((n) => !ms.some((m) => m.meeting_number === n));
  const [n, setN] = useState(sisa[0] ?? 0);
  const [topik, setTopik] = useState("");
  const [tgl, setTgl] = useState(() => isoTanggal(Date.now() + 7 * 86400000));
  const ke = `/aslab/praktikum/${c.id}`;
  const jam = ms.at(-1)?.date_label.split(" • ").slice(1).join(" • ") || c.jam;
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], ["Tambah Pertemuan"]]} kembali={ke} judul="Tambah Pertemuan" sub={`Jadwal kelas: ${c.jadwal_detail}`} />
      <Kartu judul="Data Pertemuan" className="max-w-3xl">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void jalan(async () => {
              if (topik.trim().length < 3) throw new Error("Isi topik pertemuan minimal 3 karakter.");
              if (!tgl) throw new Error("Pilih tanggal pertemuan.");
              await tambahPertemuan({ d, saya }, c.id, n, topik.trim(), `${hariTanggal(dariInput(tgl, "12:00"))} • ${jam}`);
              await muat("meetings");
              toast(`Pertemuan ${n} berhasil ditambahkan`);
              router.push(`${ke}/${n}`);
            });
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Medan label="Pertemuan ke-" wajib><Pilih value={n} onChange={(e) => setN(Number(e.target.value))} pilihan={sisa.map((x) => [x, `Pertemuan ${x}`])} /></Medan>
            <Medan label="Tanggal" wajib bantu={`Jam: ${jam}`}><Masukan type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} /></Medan>
          </div>
          <Medan label="Topik Pertemuan" wajib><Masukan ikon="book_open" value={topik} onChange={(e) => setTopik(e.target.value)} placeholder="Contoh: Navigasi dan Routing" /></Medan>
          <div className="flex justify-end gap-3"><Tombol href={ke}>Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk} disabled={!sisa.length}>Simpan Pertemuan</Tombol></div>
        </form>
      </Kartu>
    </>
  );
}
