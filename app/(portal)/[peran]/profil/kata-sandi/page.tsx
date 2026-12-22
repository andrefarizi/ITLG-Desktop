"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Tombol } from "@/components/dasar";
import { Masukan, Medan } from "@/components/formulir";
import { Berhasil, useAksi } from "@/components/umpan";
import { gantiSandi } from "@/lib/aksi/akun";
import { useData } from "@/lib/data";

export default function KataSandi() {
  const { saya } = useData();
  const router = useRouter();
  const { jalan, sibuk } = useAksi();
  const [isi, setIsi] = useState({ lama: "", baru: "", ulang: "" });
  const [selesai, setSelesai] = useState(false);
  const profil = `/${saya.role}/profil`;
  const medan = (k: keyof typeof isi, label: string, contoh: string, auto: string) => (
    <Medan label={label} wajib><Masukan ikon="lock_on" type="password" required autoComplete={auto} value={isi[k]} onChange={(e) => setIsi({ ...isi, [k]: e.target.value })} placeholder={contoh} /></Medan>
  );
  return (
    <>
      <Kepala jejak={[["Profil", profil], ["Ubah Kata Sandi"]]} kembali={profil} judul="Ubah Kata Sandi" sub="Masukkan kata sandi saat ini, lalu buat kata sandi baru." />
      <Dua
        kiri={
          <Kartu judul="Kata Sandi">
            <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void jalan(async () => { await gantiSandi(saya, isi.lama, isi.baru, isi.ulang); setSelesai(true); }); }}>
              {medan("lama", "Kata Sandi Saat Ini", "••••••••••••", "current-password")}
              {medan("baru", "Kata Sandi Baru", "Minimal 8 Karakter Kombinasi", "new-password")}
              {medan("ulang", "Ulangi Kata Sandi Baru", "••••••••••••", "new-password")}
              <div className="flex justify-end gap-3"><Tombol href={profil}>Kembali ke Profil</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>Simpan Kata Sandi Baru</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={<Info>Tidak perlu kode OTP karena kamu sudah masuk. Gunakan minimal 8 karakter kombinasi huruf dan angka. Kata sandi baru juga berlaku di aplikasi mobile.</Info>}
      />
      {selesai && <Berhasil judul="Kata Sandi Diperbarui" isi="Gunakan kata sandi baru saat masuk berikutnya. Kamu tetap masuk di perangkat ini." tutup={() => router.push(profil)} aksi={<Tombol jenis="utama" href={profil}>Kembali ke Profil</Tombol>} />}
    </>
  );
}
