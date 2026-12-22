"use client";

import { useState } from "react";
import { Aksi, Kartu, Kepala, Lencana, Rincian, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { Laci, useAksi } from "@/components/umpan";
import { batalkanTukar, jawabTukar } from "@/lib/aksi/jadwal";
import { useData } from "@/lib/data";
import { samaNama } from "@/lib/hitung";
import type { TukarShift } from "@/lib/jenis";

const Status = ({ t }: { t: TukarShift }) => <Lencana nada={t.status === "approved" ? "hijau" : t.status === "rejected" ? "merah" : "kuning"}>{{ pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak" }[t.status]}</Lencana>;

export default function RiwayatTukar() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [tab, setTab] = useState<"semua" | "saya" | "lain">("semua");
  const [kode, setKode] = useState<string | null>(null);
  const milik = (t: TukarShift) => samaNama(t.requester_name, saya.full_name) || samaNama(t.target_name, saya.full_name);
  const isi = d.tukar.filter((t) => tab === "semua" || milik(t) === (tab === "saya"));
  const t = d.tukar.find((x) => x.swap_code === kode);
  const jumlah = (s: TukarShift["status"]) => d.tukar.filter((x) => x.status === s).length;
  const jawab = (f: () => Promise<unknown>, pesan: string) => jalan(async () => { await f(); await muat("tukar", "shift"); setKode(null); toast(pesan); });
  return (
    <>
      <Kepala jejak={[["Beranda", "/aslab"], ["Jadwal Mengajar", "/aslab/jadwal"], ["Riwayat"]]} kembali="/aslab/jadwal" judul="Riwayat Tukar Jadwal" sub="Catatan penukaran jadwal mengajar anda dan asisten lain" aksi={<Tombol jenis="utama" ikon="arrow_right_left" href="/aslab/jadwal/tukar">Ajukan Tukar Jadwal</Tombol>} />
      <Statistik n={3}>
        <Stat label="Total" nilai={d.tukar.length} ket="permintaan" ikon="arrow_right_left" nada="biru" />
        <Stat label="Disetujui" nilai={jumlah("approved")} ket="permintaan" ikon="circle_check" nada="hijau" />
        <Stat label="Ditolak" nilai={jumlah("rejected")} ket="permintaan" ikon="cross" />
      </Statistik>
      <Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua"], ["saya", "Jadwal Saya"], ["lain", "Asisten Lain"]]} />
      <Kartu rapat>
        <Tabel kosong="Belum ada riwayat di sini." kolom={["No", "Asisten", "Jadwal Pemohon", "Jadwal Pengganti", "Status", ">"]} baris={isi.map((x) => ({ id: x.swap_code, sel: [<b key="k" className="text-utama">{x.swap_code}</b>, <Sel key="a" atas={`${x.requester_name} & ${x.target_name}`} bawah={x.meta_note} />, x.from_shift_label, x.to_shift_label, <Status key="s" t={x} />, <Aksi key="b"><Tombol kecil onClick={() => setKode(x.swap_code)}>Detail</Tombol></Aksi>] }))} />
      </Kartu>
      {t && (
        <Laci
          judul="Detail Tukar Jadwal"
          sub={t.swap_code}
          tutup={() => setKode(null)}
          kaki={
            t.status !== "pending" ? <Tombol onClick={() => setKode(null)}>Tutup</Tombol> : samaNama(t.target_name, saya.full_name) ? (
              <><Tombol jenis="bahaya" sibuk={sibuk} onClick={() => jawab(() => jawabTukar({ d, saya }, t, false), "Permintaan ditolak")}>Tolak</Tombol><Tombol jenis="utama" sibuk={sibuk} onClick={() => jawab(() => jawabTukar({ d, saya }, t, true), "Tukar jadwal diterima")}>Setujui Penukaran</Tombol></>
            ) : samaNama(t.requester_name, saya.full_name) ? <Tombol jenis="bahaya" sibuk={sibuk} onClick={() => jawab(() => batalkanTukar(t), "Permintaan dibatalkan")}>Batalkan Permintaan</Tombol> : undefined
          }
        >
          <div className="flex items-center justify-between gap-3"><p className="font-bold text-tinta">{t.requester_name} & {t.target_name}</p><Status t={t} /></div>
          <p className="text-[13px] text-redup">{t.meta_note}</p>
          <Rincian isi={[[`Jadwal ${t.requester_name.split(" ")[0]}`, t.from_shift_label], [`Jadwal ${t.target_name.split(" ")[0]}`, t.to_shift_label]]} />
          <p className="rounded-lg bg-latar p-4 text-[13px]">Alasan: {t.reason || "–"}</p>
        </Laci>
      )}
    </>
  );
}
