"use client";

import { useState } from "react";
import { putuskanSanggah } from "@/lib/aksi/nilai";
import { useData } from "@/lib/data";
import { course, huruf, tervalidasi } from "@/lib/hitung";
import type { Sanggah } from "@/lib/jenis";
import { tanggal } from "@/lib/waktu";
import { Aksi, Info, Kartu, Kepala, Kosong, Lencana, Orang, Rincian, Sel, Tabel, Tombol, type Jejak, type Nada } from "./dasar";
import { AreaTeks, BarisBerkas, Masukan, Medan, Tab } from "./formulir";
import { Laci, useAksi } from "./umpan";

const STATUS: Record<Sanggah["status"], [string, Nada]> = {
  pending: ["Menunggu Asisten", "kuning"],
  reviewed: ["Diperiksa", "biru"],
  recommended_approve: ["Rekomendasi Setuju", "biru"],
  recommended_reject: ["Rekomendasi Tolak", "kuning"],
  approved: ["Disetujui", "hijau"],
  resolved: ["Diselesaikan", "hijau"],
  rejected: ["Ditolak", "merah"],
};

/** Sanggahan nilai: asisten memberi rekomendasi, dosen memutuskan. */
export function TinjauSanggahan({ jejak, kembali }: { jejak: Jejak; kembali: string }) {
  const { d, saya } = useData();
  const dosen = saya.role === "dosen";
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [buka, setBuka] = useState<string | null>(null);
  const kelompok = (s: Sanggah) => {
    if (["approved", "resolved"].includes(s.status) || (!dosen && s.status === "recommended_approve")) return 1;
    if (s.status === "rejected" || (!dosen && s.status === "recommended_reject")) return 2;
    return 0;
  };
  const isi = d.sanggah.filter((s) => kelompok(s) === tab);
  const s = d.sanggah.find((x) => x.id === buka);
  return (
    <>
      <Kepala jejak={jejak} kembali={kembali} judul="Sanggahan Nilai" sub={dosen ? "Sanggahan yang diperiksa asisten dan menunggu keputusan akhir anda" : "Ajuan koreksi nilai dari praktikan beserta alasan dan buktinya"} />
      <Tab nilai={tab} ubah={setTab} pilihan={[[0, `Menunggu (${d.sanggah.filter((x) => kelompok(x) === 0).length})`], [1, "Disetujui"], [2, "Ditolak"]]} />
      <Kartu rapat>
        {isi.length ? (
          <Tabel
            kolom={["Praktikan", "Praktikum", "Komponen", "Nilai Saat Ini", "Status", ">"]}
            baris={isi.map((x) => ({
              id: x.id,
              sel: [
                <Orang key="o" nama={x.user_name} sub={x.user_identifier} />,
                <Sel key="p" atas={course(d, x.course_id)?.name} bawah={`Modul ${x.modul} • ${tanggal(x.created_at)}`} />,
                x.components_json.join(", ") || "–",
                <b key="n" className="text-tinta">{x.current_score}</b>,
                <Lencana key="s" nada={STATUS[x.status][1]}>{STATUS[x.status][0]}</Lencana>,
                <Aksi key="a"><Tombol kecil onClick={() => setBuka(x.id)}>Tinjau</Tombol></Aksi>,
              ],
            }))}
          />
        ) : <Kosong ikon="chat_bubble">Tidak ada sanggahan nilai di sini.</Kosong>}
      </Kartu>
      {s && <Tinjauan key={s.id} s={s} tutup={() => setBuka(null)} />}
    </>
  );
}

function Tinjauan({ s, tutup }: { s: Sanggah; tutup: () => void }) {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const dosen = saya.role === "dosen";
  const [skor, setSkor] = useState(String(s.proposed_score));
  const [alasan, setAlasan] = useState("");
  const sah = tervalidasi(d, s.course_id);
  const bisa = !sah && (dosen ? s.status.startsWith("recommended") : s.status === "pending");
  const kirim = (setuju: boolean) =>
    jalan(async () => {
      const n = Number(skor);
      if (setuju && (!/^\d+$/.test(skor.trim()) || n > 100)) throw new Error("Nilai harus bilangan bulat 0–100.");
      if (!setuju && !alasan.trim()) throw new Error("Alasan penolakan wajib diisi.");
      await putuskanSanggah({ d, saya }, s, setuju, setuju ? n : s.proposed_score, alasan.trim());
      await muat("sanggah", "tugas");
      toast(dosen ? (setuju ? `Nilai ${s.user_name} menjadi ${n} (${huruf(n)})` : `Sanggahan ${s.user_name} ditolak`) : "Rekomendasi dikirim ke dosen");
      tutup();
    });
  return (
    <Laci
      judul="Tinjau Sanggahan"
      sub={`${course(d, s.course_id)?.name} • Modul ${s.modul}`}
      lebar={480}
      tutup={tutup}
      kaki={bisa && <><Tombol jenis="bahaya" sibuk={sibuk} onClick={() => kirim(false)}>{dosen ? "Tolak" : "Rekomendasi Tolak"}</Tombol><Tombol jenis="utama" sibuk={sibuk} onClick={() => kirim(true)}>{dosen ? "Setujui & Ubah Nilai" : "Rekomendasi Setuju"}</Tombol></>}
    >
      <div className="flex items-center justify-between gap-3"><Orang nama={s.user_name} sub={s.user_identifier} /><Lencana nada={STATUS[s.status][1]}>{STATUS[s.status][0]}</Lencana></div>
      <Rincian isi={[["Komponen", s.components_json.join(", ") || "–"], ["Nilai saat ini", s.current_score], ...(s.proposed_score !== s.current_score ? [["Usulan nilai", s.proposed_score] as [string, number]] : [])]} />
      <div className="rounded-lg bg-latar p-4 text-[13px]"><p className="mb-1 font-semibold text-tinta">Alasan sanggahan</p><p className="whitespace-pre-line">{s.reason}</p></div>
      {s.attachment_name && <BarisBerkas b={{ name: s.attachment_name, meta: "Bukti lampiran sanggahan" }} folder={`sanggah/${s.course_id}/m${s.modul}/${s.user_identifier}`} />}
      {s.assistant_recommendation && <Info ikon="chat_bubble">{s.assistant_recommendation}</Info>}
      {s.rejection_reason && s.status === "rejected" && <Info nada="merah">Alasan penolakan: {s.rejection_reason}</Info>}
      {sah && <Info ikon="shield_check_outline">Nilai praktikum ini sudah divalidasi, jadi tidak bisa diubah lagi.</Info>}
      {dosen && s.status === "pending" && !sah && <Info nada="kuning" ikon="clock">Menunggu rekomendasi asisten sebelum anda memutuskan.</Info>}
      {bisa && (
        <>
          <Medan label={dosen ? "Nilai Baru" : "Nilai yang Direkomendasikan"} bantu="Dipakai bila sanggahan disetujui"><Masukan inputMode="numeric" value={skor} onChange={(e) => setSkor(e.target.value.replace(/\D/g, "").slice(0, 3))} /></Medan>
          <Medan label="Alasan Penolakan" bantu="Wajib diisi bila menolak"><AreaTeks rows={3} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Contoh: Hasil penilaian sudah sesuai rubrik modul." /></Medan>
        </>
      )}
    </Laci>
  );
}
