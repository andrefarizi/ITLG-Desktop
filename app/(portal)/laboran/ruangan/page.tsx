"use client";

import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Kosong, Lencana, Orang, Rincian, Tombol } from "@/components/dasar";
import { AreaTeks, Medan, Segmen, Tab } from "@/components/formulir";
import { Dialog, useAksi } from "@/components/umpan";
import { bentrok, putuskanRuang } from "@/lib/aksi/jadwal";
import { useData } from "@/lib/data";
import type { PinjamRuang } from "@/lib/jenis";

const ALASAN = ["Dipakai Ujian", "Perbaikan Alat", "Bentrok Jadwal", "Lainnya"];

export default function PersetujuanRuangan() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [tab, setTab] = useState<PinjamRuang["status"]>("menunggu");
  const [tolak, setTolak] = useState<PinjamRuang | null>(null);
  const [alasan, setAlasan] = useState(ALASAN[0]);
  const [catatan, setCatatan] = useState("");
  const isi = d.ruang.filter((r) => r.status === tab);
  const putus = (r: PinjamRuang, ya: boolean, ket = "") =>
    jalan(async () => {
      await putuskanRuang({ d, saya }, r, ya, ket);
      await muat("ruang", "jadwal", "pengumuman", "meetings", "courses", "shift");
      setTolak(null);
      setCatatan("");
      toast(ya ? `${r.lab_name} disetujui untuk ${r.requester_name}` : "Pengajuan ditolak");
    });
  return (
    <>
      <Kepala judul="Persetujuan Ruangan" sub="Permintaan peminjaman lab dan perubahan jadwal dari asisten" />
      <Tab nilai={tab} ubah={setTab} pilihan={[["menunggu", `Menunggu (${d.ruang.filter((r) => r.status === "menunggu").length})`], ["disetujui", "Disetujui"], ["ditolak", "Ditolak"]]} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {isi.map((r) => {
          const masalah = r.status === "menunggu" ? bentrok({ d }, r) : null;
          return (
            <Kartu key={r.id} judul={r.title} sub={r.lab_name} aksi={<Lencana nada="biru">{r.tag}</Lencana>}>
              <div className="grid gap-4">
                <Orang nama={r.requester_name} sub={r.requester_role} />
                <Rincian isi={[["Tanggal", r.date_label], ["Waktu", r.time_range]]} />
                <p className="rounded-lg bg-latar p-4 text-[13px]">{r.reason}</p>
                {r.schedule_id && r.status === "menunggu" && <Info>Bila disetujui, jadwal rutin ikut pindah dan praktikan diberi tahu.</Info>}
                {masalah && <Info nada="kuning" ikon="triangle_alert">{masalah}</Info>}
                {r.rejection_note && r.status === "ditolak" && <Info nada="merah">Alasan penolakan: {r.rejection_note}</Info>}
                {r.status === "menunggu" && <Aksi><Tombol jenis="bahaya" sibuk={sibuk} onClick={() => setTolak(r)}>Tolak</Tombol><Tombol jenis="utama" ikon="check" sibuk={sibuk} disabled={!!masalah} onClick={() => putus(r, true)}>Setujui</Tombol></Aksi>}
              </div>
            </Kartu>
          );
        })}
      </div>
      {!isi.length && <Kartu><Kosong ikon="door">Tidak ada pengajuan di sini.</Kosong></Kartu>}
      {tolak && (
        <Dialog
          judul="Alasan Penolakan"
          sub={`${tolak.title} • ${tolak.lab_name}`}
          lebar={540}
          tutup={() => setTolak(null)}
          kaki={<><Tombol onClick={() => setTolak(null)}>Batal</Tombol><Tombol jenis="utama" sibuk={sibuk} disabled={alasan === "Lainnya" && !catatan.trim()} onClick={() => putus(tolak, false, alasan === "Lainnya" ? catatan.trim() : [alasan, catatan.trim()].filter(Boolean).join(" • "))}>Tolak Pengajuan</Tombol></>}
        >
          <Medan label="Alasan" wajib grup><Segmen label="Alasan penolakan" nilai={alasan} ubah={setAlasan} pilihan={ALASAN.map((x) => ({ v: x, t: x }))} /></Medan>
          <Medan label="Catatan" wajib={alasan === "Lainnya"} opsional={alasan !== "Lainnya"}><AreaTeks value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tulis catatan untuk pemohon..." /></Medan>
        </Dialog>
      )}
    </>
  );
}
