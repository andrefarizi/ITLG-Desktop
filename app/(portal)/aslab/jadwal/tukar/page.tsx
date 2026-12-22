"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Rincian, Tombol } from "@/components/dasar";
import { AreaTeks, Medan, Pilih } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ajukanTukar } from "@/lib/aksi/jadwal";
import { useData } from "@/lib/data";
import { anggotaShift, labelShift, pilihanShift, samaNama } from "@/lib/hitung";

export default function TukarJadwal() {
  const { d, saya, muat } = useData();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const milik = d.shift.filter((s) => anggotaShift(s, saya.full_name));
  const nama = [...new Set(d.shift.flatMap((s) => [s.asisten_name, s.partner_name]))].filter((n) => n && !samaNama(n, saya.full_name)).sort();
  const [a, setA] = useState(milik[0]?.id ?? "");
  const [siapa, setSiapa] = useState(nama[0] ?? "");
  const [b, setB] = useState("");
  const [alasan, setAlasan] = useState("");
  const dari = milik.find((s) => s.id === a);
  const pengganti = d.shift.filter((s) => anggotaShift(s, siapa) && s.id !== a);
  const ke = pengganti.find((s) => s.id === b) ?? pengganti[0];
  const kepala = <Kepala jejak={[["Beranda", "/aslab"], ["Jadwal Mengajar", "/aslab/jadwal"], ["Tukar Jadwal"]]} kembali="/aslab/jadwal" judul="Ajukan Tukar Jadwal" sub="Pilih jadwal yang ingin ditukar dan asisten yang akan menggantikan." />;
  if (!milik.length) return <>{kepala}<Kartu><Kosong ikon="calendar">Namamu belum ada di jadwal mengajar, jadi belum ada jadwal yang bisa ditukar.</Kosong></Kartu></>;
  return (
    <>
      {kepala}
      <Dua
        kiri={
          <Kartu judul="Detail Penukaran">
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  if (!dari || !ke) throw new Error("Pilih dua jadwal yang berbeda.");
                  if (alasan.trim().length < 5) throw new Error("Tulis alasan penukaran jadwal.");
                  await ajukanTukar({ d, saya }, dari, ke, siapa, alasan.trim(), labelShift);
                  await muat("tukar");
                  toast(`Permintaan terkirim ke ${siapa}`);
                  router.push("/aslab/jadwal/riwayat");
                });
              }}
            >
              <Medan label="Jadwal Saya" wajib><Pilih value={a} onChange={(e) => setA(e.target.value)} pilihan={milik.map((s) => [s.id, pilihanShift(s)])} /></Medan>
              <Medan label="Asisten Pengganti" wajib><Pilih value={siapa} onChange={(e) => { setSiapa(e.target.value); setB(""); }} pilihan={nama} /></Medan>
              <Medan label="Jadwal Pengganti" wajib><Pilih value={ke?.id ?? ""} disabled={!ke} onChange={(e) => setB(e.target.value)} pilihan={ke ? pengganti.map((s) => [s.id, pilihanShift(s)]) : ["Tidak ada jadwal lain"]} /></Medan>
              <Medan label="Alasan" wajib><AreaTeks value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Tulis alasan penukaran jadwal..." /></Medan>
              <div className="flex justify-end gap-3"><Tombol href="/aslab/jadwal">Batal</Tombol><Tombol type="submit" jenis="utama" ikon="send" sibuk={sibuk}>Kirim Permintaan</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={
          <Kartu judul="Ringkasan Penukaran">
            <Rincian isi={[["Jadwal Saya", dari ? pilihanShift(dari) : "–"], ["Jadwal Pengganti", ke ? pilihanShift(ke) : "–"], ["Asisten", siapa]]} />
            <div className="mt-4"><Info>Asisten tujuan menerima notifikasi dan harus menyetujui sebelum jadwal berubah.</Info></div>
          </Kartu>
        }
      />
    </>
  );
}
