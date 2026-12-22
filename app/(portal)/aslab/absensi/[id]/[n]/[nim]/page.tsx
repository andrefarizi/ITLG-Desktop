"use client";

import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Lencana, Orang, Rincian } from "@/components/dasar";
import { PetaArea } from "@/components/peta";
import { StatusHadirLencana } from "@/components/status-hadir";
import { alamat } from "@/lib/aksi/berkas";
import { jalurTtd } from "@/lib/aksi/presensi";
import { presensiMilik } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { tanggalJam } from "@/lib/waktu";

const CARA = { qr: "Pindai QR", location: "Tombol Hadir + Lokasi", manual: "Dicatat manual oleh asisten", izin: "Pengajuan izin" };

export default function BuktiPresensi() {
  const { d, c, m } = usePertemuan();
  const { nim } = useParams<{ nim: string }>();
  const [tanpaGambar, setTanpaGambar] = useState(false);
  const n = m.meeting_number;
  const p = presensiMilik(d, c.id, n, nim);
  if (!p) notFound();
  const sesi = d.sesi.find((s) => s.course_id === c.id && s.meeting_number === n);
  const lab = sesi?.lab_name ?? c.room;
  const radius = sesi?.radius_m ?? 50;
  const ke = `/aslab/absensi/${c.id}`;
  const lokasi = p.method === "location" && p.lat !== null && p.lng !== null;
  return (
    <>
      <Kepala jejak={[["Absensi", "/aslab/absensi"], [c.name, ke], [`Pertemuan ${n}`, `${ke}/${n}`], ["Bukti Presensi"]]} kembali={`${ke}/${n}`} judul="Bukti Presensi" sub={`${c.name} • Pertemuan ${n}`} />
      <Dua
        kiri={
          <Kartu judul="Lokasi Presensi" aksi={lokasi && p.distance_m !== null && <Lencana nada={p.distance_m <= radius ? "hijau" : "merah"}>{p.distance_m <= radius ? "Di Dalam Area" : "Di Luar Area"}</Lencana>}>
            {lokasi ? (
              <div className="grid gap-4"><PetaArea nama={lab} radius={radius} jarak={p.distance_m} label={p.user_name.split(" ")[0]} /><Rincian isi={[["Koordinat", `${p.lat!.toFixed(4)}, ${p.lng!.toFixed(4)}`], ["Jarak dari lab", p.distance_m === null ? "–" : `${Math.round(p.distance_m)} meter`], ["Radius presensi", `${radius} meter`]]} /></div>
            ) : <Kosong ikon="location">{p.method === "qr" ? "Presensi lewat QR di layar lab, jadi tidak ada titik lokasi." : "Tidak ada lokasi presensi untuk status ini."}</Kosong>}
          </Kartu>
        }
        kanan={
          <>
            <Kartu>
              <div className="mb-4 flex items-center justify-between gap-3"><Orang nama={p.user_name} sub={p.user_identifier} /><StatusHadirLencana s={p.status} /></div>
              <Rincian isi={[["Tercatat", tanggalJam(p.recorded_at)], ["Cara", CARA[p.method]], ["Laboratorium", lab]]} />
              {p.note && <div className="mt-4"><Info>{p.note}</Info></div>}
            </Kartu>
            <Kartu judul="Tanda Tangan">
              {p.has_signature && !tanpaGambar ? (
                <div className="rounded-xl border border-garis bg-white p-4 shadow-cekung">
                  {/* eslint-disable-next-line @next/next/no-img-element -- gambar dari Supabase Storage */}
                  <img src={alamat(jalurTtd(c.id, n, nim))} alt={`Tanda tangan ${p.user_name}`} className="mx-auto max-h-44" onError={() => setTanpaGambar(true)} />
                  <p className="mt-2 text-center text-xs text-redup">Ditandatangani oleh {p.user_name}</p>
                </div>
              ) : <p className="text-[13px] text-redup">{tanpaGambar ? "Gambar tanda tangan tidak ditemukan." : "Tanpa tanda tangan."}</p>}
            </Kartu>
          </>
        }
      />
    </>
  );
}
