"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Info, Kartu, Kepala, Tombol } from "@/components/dasar";
import { Masukan, Medan, Pilih, Segmen } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { simpanPerangkat } from "@/lib/aksi/lab";
import { useData } from "@/lib/data";
import { spesifikasi } from "@/lib/hitung";

export default function Perangkat() {
  const { d, saya, muat } = useData();
  const cari = useSearchParams();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [lab, setLab] = useState(cari.get("lab") ?? d.labs[0]?.name ?? "");
  const lama = cari.get("meja") ? d.meja.find((m) => m.lab_name === lab && m.desk_number === Number(cari.get("meja"))) : undefined;
  const baru = Math.max(0, ...d.meja.filter((m) => m.lab_name === lab).map((m) => m.desk_number)) + 1;
  const spek = lama ? spesifikasi(lama.spec).map(([, v]) => v) : [];
  const [nomor, setNomor] = useState(String(lama?.desk_number ?? baru));
  const [pc, setPc] = useState(lama?.pc_code ?? `PC-${String(baru).padStart(2, "0")}`);
  const [cpu, setCpu] = useState(spek[0] ?? "");
  const [ram, setRam] = useState(spek[1] ?? "16 GB");
  const [disk, setDisk] = useState(spek[2] ?? "SSD 512 GB");
  const [siap, setSiap] = useState(lama?.status !== "broken");
  const judul = lama ? "Edit Perangkat" : "Tambah Perangkat";
  return (
    <>
      <Kepala jejak={[["Inventaris", "/laboran/inventaris"], [judul]]} kembali="/laboran/inventaris" judul={judul} sub={lama ? "Perbarui kode PC, spesifikasi, atau kesiapan perangkat ini." : "Daftarkan meja dan PC baru beserta spesifikasinya."} />
      <Kartu judul="Detail Perangkat" className="max-w-3xl">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void jalan(async () => {
              const n = Number(nomor);
              if (!Number.isInteger(n) || n < 1) throw new Error("Nomor meja harus berupa angka positif.");
              if (!pc.trim()) throw new Error("Kode PC wajib diisi.");
              if (!cpu.trim() || !ram.trim() || !disk.trim()) throw new Error("Lengkapi spesifikasi PC.");
              await simpanPerangkat({ d, saya }, { lab, nomor: n, pc: pc.trim(), spec: [cpu, ram, disk].map((x) => x.trim()).join(" • "), siap }, !!lama);
              await muat("meja");
              toast(`Meja ${n} • ${pc.trim().toUpperCase()} disimpan`);
              router.push("/laboran/inventaris");
            });
          }}
        >
          <div className="grid gap-5 sm:grid-cols-3">
            <Medan label="Laboratorium" wajib><Pilih value={lab} disabled={!!lama} onChange={(e) => setLab(e.target.value)} pilihan={d.labs.map((l) => l.name)} /></Medan>
            <Medan label="Nomor Meja" wajib><Masukan inputMode="numeric" value={nomor} disabled={!!lama} onChange={(e) => setNomor(e.target.value.replace(/\D/g, ""))} /></Medan>
            <Medan label="Kode PC" wajib><Masukan value={pc} onChange={(e) => setPc(e.target.value)} placeholder="Contoh: PC-31" /></Medan>
          </div>
          {lama && <Info>Lab dan nomor meja tidak dapat diubah. Hapus perangkat lalu tambahkan ulang di posisi baru.</Info>}
          <div className="grid gap-5 sm:grid-cols-3">
            <Medan label="Prosesor" wajib><Masukan value={cpu} onChange={(e) => setCpu(e.target.value)} placeholder="Core i5-12400" /></Medan>
            <Medan label="Memori" wajib><Masukan value={ram} onChange={(e) => setRam(e.target.value)} placeholder="16 GB" /></Medan>
            <Medan label="Penyimpanan" wajib><Masukan value={disk} onChange={(e) => setDisk(e.target.value)} placeholder="SSD 512 GB" /></Medan>
          </div>
          <Medan label="Kondisi" grup><Segmen label="Kondisi" nilai={siap ? 1 : 0} ubah={(v) => setSiap(v === 1)} pilihan={[{ v: 1, t: "Siap Digunakan", ikon: "circle_check" }, { v: 0, t: "Perlu Perbaikan", ikon: "wrench_outline" }]} /></Medan>
          <div className="flex justify-end gap-3"><Tombol href="/laboran/inventaris">Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>Simpan Perangkat</Tombol></div>
        </form>
      </Kartu>
    </>
  );
}
