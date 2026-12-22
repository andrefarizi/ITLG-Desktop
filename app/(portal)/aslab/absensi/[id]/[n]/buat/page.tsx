"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Rincian, Tombol } from "@/components/dasar";
import { Medan, Pilih, Sakelar } from "@/components/formulir";
import { PetaArea } from "@/components/peta";
import { useAksi } from "@/components/umpan";
import { bukaSesi } from "@/lib/aksi/presensi";
import { judulModul, presensiPertemuan, sesiAktif } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { hariTanggal, indeksHari } from "@/lib/waktu";

export default function BuatSesi() {
  const { d, saya, muat, c, m } = usePertemuan();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const jadwal = d.jadwal.filter((j) => j.course_id === c.id && j.day_index === indeksHari());
  const [nama, setNama] = useState(d.labs.find((l) => l.name === (jadwal[0]?.room ?? c.room))?.name ?? d.labs[0]?.name ?? "");
  const [radius, setRadius] = useState(50);
  const [menit, setMenit] = useState(15);
  const [cara, setCara] = useState({ qr: true, tombol: true, ttd: true });
  const lab = d.labs.find((l) => l.name === nama);
  const n = m.meeting_number;
  const ke = `/aslab/absensi/${c.id}`;
  const lain = sesiAktif(d).find((s) => s.course_id === c.id && s.meeting_number !== n);
  const pakaiLab = sesiAktif(d).find((s) => s.course_id !== c.id && s.lab_name === nama);
  return (
    <>
      <Kepala jejak={[["Absensi", "/aslab/absensi"], [c.name, ke], ["Buat Sesi Presensi"]]} kembali={ke} judul="Buat Sesi Presensi" sub={`${c.name} • Pertemuan ${n} (${judulModul(m)}) • ${hariTanggal()}`} />
      <Dua
        kiri={
          <>
            <Kartu judul="Lokasi & Waktu">
              <div className="grid gap-5 sm:grid-cols-3">
                <Medan label="Laboratorium" wajib><Pilih value={nama} onChange={(e) => setNama(e.target.value)} pilihan={d.labs.map((l) => l.name)} /></Medan>
                <Medan label="Radius Presensi" wajib><Pilih value={radius} onChange={(e) => setRadius(Number(e.target.value))} pilihan={[25, 50, 100].map((x) => [x, `${x} meter`])} /></Medan>
                <Medan label="Batas Presensi" wajib><Pilih value={menit} onChange={(e) => setMenit(Number(e.target.value))} pilihan={[10, 15, 30].map((x) => [x, `${x} menit sejak dibuka`])} /></Medan>
              </div>
            </Kartu>
            <Kartu judul="Cara Verifikasi" sub="Pilih cara praktikan membuktikan kehadiran. Boleh lebih dari satu.">
              <div className="grid gap-3">
                <Sakelar ikon="qrcode" judul="Pindai QR" sub="QR di layar lab berganti setiap 5 menit" nilai={cara.qr} ubah={(v) => setCara({ ...cara, qr: v })} />
                <Sakelar ikon="location" judul="Tombol Hadir + Lokasi" sub={`Hanya bisa dipakai di dalam radius ${radius} meter`} nilai={cara.tombol} ubah={(v) => setCara({ ...cara, tombol: v })} />
                <Sakelar ikon="signature_freehand" judul="Wajib Tanda Tangan" sub="Praktikan menandatangani layar sebelum presensi tercatat" nilai={cara.ttd} ubah={(v) => setCara({ ...cara, ttd: v })} />
              </div>
            </Kartu>
          </>
        }
        kanan={
          <Kartu judul="Titik Lokasi">
            <PetaArea nama={nama} radius={radius} />
            {lab && <div className="my-4"><Rincian isi={[["Gedung", lab.building_floor], ["Koordinat", `${lab.lat.toFixed(4)}, ${lab.lng.toFixed(4)}`]]} /></div>}
            <div className="grid gap-3">
              {lain && <Info nada="kuning" ikon="triangle_alert">Sesi Pertemuan {lain.meeting_number} masih terbuka dan akan ditutup otomatis.</Info>}
              {pakaiLab && <Info nada="kuning" ikon="triangle_alert">{nama} sedang dipakai sesi praktikum lain.</Info>}
              {presensiPertemuan(d, c.id, n).length > 0 && <Info>Presensi yang sudah tercatat di pertemuan ini tetap tersimpan.</Info>}
              <Tombol
                penuh
                jenis="utama"
                ikon="qrcode"
                sibuk={sibuk}
                onClick={() =>
                  jalan(async () => {
                    if (!cara.qr && !cara.tombol) throw new Error("Pilih minimal satu cara verifikasi.");
                    if (!lab) throw new Error("Pilih laboratorium.");
                    await bukaSesi({ d, saya }, c, n, { lab: lab.name, lat: lab.lat, lng: lab.lng, radius, menit, ...cara });
                    await muat("sesi", "meja");
                    toast("Sesi presensi dibuka");
                    router.push(`${ke}/${n}/sesi`);
                  })
                }
              >
                Mulai Sesi Presensi
              </Tombol>
            </div>
          </Kartu>
        }
      />
    </>
  );
}
