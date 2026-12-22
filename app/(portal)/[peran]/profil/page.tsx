"use client";

import { useState } from "react";
import { Avatar, Baris, Dua, Kartu, Kepala, Lencana, Rincian, Tombol } from "@/components/dasar";
import { Dialog } from "@/components/umpan";
import { DialogKeluar } from "@/components/kerangka";
import { useData } from "@/lib/data";
import { anggotaShift, desimal, ratingKelas, rerata } from "@/lib/hitung";
import { NAMA_PERAN } from "@/lib/rute";
import { HARI } from "@/lib/waktu";

export default function Profil() {
  const { d, saya } = useData();
  const [dialog, setDialog] = useState<"keluar" | "bantuan" | null>(null);
  const mahasiswa = saya.role === "praktikan" || saya.role === "aslab";
  const label = mahasiswa ? "NIM" : "NIP";
  const mengajar = d.shift.filter((s) => anggotaShift(s, saya.full_name));
  const rating = rerata(d.courses.filter((c) => c.asisten_name === saya.full_name || mengajar.some((s) => s.course_name.includes(c.name))).map((c) => ratingKelas(d, c.id).rata).filter((x) => x !== null));
  const khusus: Record<string, [string, React.ReactNode][]> = {
    praktikan: [["Angkatan", /^\d{2}/.test(saya.identifier) ? `20${saya.identifier.slice(0, 2)}` : "–"], ["Praktikum Diikuti", `${d.courses.length} praktikum`]],
    aslab: [["Jadwal Mengajar", mengajar.length ? [...new Set(mengajar.map((s) => HARI[s.day_index]))].join(", ") : "–"], ["Rating Asisten", rating === null ? "Belum ada" : `★ ${desimal(rating)} / 5,0`]],
    laboran: [["Unit Kerja", "Lab ITLG Fasilkom-TI"], ["Lab Dikelola", `${d.labs.length} Lab • ${d.meja.length} PC`]],
    dosen: [["Grup Diampu", `${d.courses.length} Grup Praktikum`], ["Mata Kuliah", d.courses.map((c) => c.name).join(", ")]],
  };
  return (
    <>
      <Kepala judul="Profil" sub="Data diri dan pengaturan akun" aksi={<Tombol jenis="bahaya" ikon="sign_out" onClick={() => setDialog("keluar")}>Keluar dari Akun</Tombol>} />
      <Kartu>
        <div className="flex flex-wrap items-center gap-5">
          <Avatar nama={saya.full_name} foto={saya.avatar_url} s={72} />
          <div className="min-w-0 flex-1"><p className="text-xl font-bold text-tinta">{saya.full_name}</p><p className="mb-2 text-redup">{label} {saya.identifier}</p><Lencana nada="merah">{NAMA_PERAN[saya.role]}</Lencana></div>
          <Tombol ikon="pencil" href={`/${saya.role}/profil/ubah`}>Ubah Profil</Tombol>
        </div>
      </Kartu>
      <Dua
        kiri={<Kartu judul="Data Diri"><Rincian isi={[[label, saya.identifier], ...khusus[saya.role], ["Email", saya.email], ["No. HP", saya.phone || "Belum diisi"]]} /></Kartu>}
        kanan={
          <Kartu judul="Pengaturan">
            <Baris ikon="lock_on" judul="Ubah Kata Sandi" sub="Ganti kata sandi akun anda" href={`/${saya.role}/profil/kata-sandi`} />
            {saya.role === "praktikan" && <Baris ikon="wrench_outline" judul="Laporan Kerusakan" sub="Lapor kendala lab & lihat riwayat" href="/praktikan/laporan" />}
            <Baris ikon="question" judul="Pusat Bantuan Lab" sub="Gedung Teknologi Informasi • ITLG" kanan={<Tombol kecil onClick={() => setDialog("bantuan")}>Lihat</Tombol>} />
          </Kartu>
        }
      />
      {dialog === "keluar" && <DialogKeluar tutup={() => setDialog(null)} />}
      {dialog === "bantuan" && (
        <Dialog judul="Pusat Bantuan Lab" tutup={() => setDialog(null)} kaki={<Tombol onClick={() => setDialog(null)}>Tutup</Tombol>}>
          <Rincian isi={[["Lokasi", "Gedung Teknologi Informasi USU (Jl. Alumni, Medan)"], ["Sekretariat", "Lantai 3"], ["Jam Operasional", "Senin–Jumat, 08:00–16:30 WIB"]]} />
        </Dialog>
      )}
    </>
  );
}
