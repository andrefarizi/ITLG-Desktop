"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Ikon, Langkah, Tombol } from "@/components/dasar";
import { Masukan, Medan } from "@/components/formulir";
import { JudulTab } from "@/components/judul-tab";
import { Berhasil, useAksi } from "@/components/umpan";
import { cekOtp, keluar, kirimOtp, sandiPemulihan } from "@/lib/aksi/akun";

const SUB = [
  "Silahkan masukkan NIM dan Email USU anda untuk menerima kode OTP verifikasi pemulihan kata sandi.",
  "Masukkan 6 digit kode OTP yang dikirim ke email USU anda.",
  "Buat kata sandi baru untuk akun anda.",
];

export default function LupaSandi() {
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [langkah, setLangkah] = useState(0);
  const [nomor, setNomor] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [tunggu, setTunggu] = useState(0);
  const [dialog, setDialog] = useState<"otp" | "selesai" | null>(null);

  useEffect(() => {
    if (tunggu <= 0) return;
    const t = setTimeout(() => setTunggu(tunggu - 1), 1000);
    return () => clearTimeout(t);
  }, [tunggu]);

  const kirim = () =>
    jalan(async () => {
      await kirimOtp(nomor, email);
      setTunggu(60);
      setDialog("otp");
    });
  const ajukan = (e: React.FormEvent) => {
    e.preventDefault();
    if (langkah === 0) return void kirim();
    if (langkah === 1) return void jalan(async () => { await cekOtp(email, otp); setLangkah(2); });
    void jalan(async () => { await sandiPemulihan(baru, ulang); setDialog("selesai"); });
  };
  const kembali = async () => {
    if (langkah === 2) {
      await keluar();
      sessionStorage.removeItem("itlg-pemulihan");
    }
    router.push("/masuk");
  };

  return (
    <>
      <JudulTab teks="Lupa Password" />
      <button type="button" onClick={kembali} className="mb-6 flex items-center gap-2 text-[13px] font-semibold text-utama hover:underline"><Ikon n="arrow_left" s={15} />Kembali ke Masuk</button>
      <h1 className="text-[28px] font-bold leading-tight">Lupa Password?</h1>
      <p className="mt-1.5 text-redup">{SUB[langkah]}</p>
      <div className="my-6"><Langkah isi={["Akun", "OTP", "Sandi Baru"]} kini={langkah} /></div>
      <form className="grid gap-5" onSubmit={ajukan}>
        {langkah === 0 && (
          <>
            <Medan label="NIM / NIP" wajib><Masukan ikon="card_account_details_outline" required value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder="Contoh : 241402105 atau NIP" /></Medan>
            <Medan label="Email USU" wajib bantu="Kode OTP 6-digit hanya dikirim ke email @students.usu.ac.id"><Masukan ikon="send" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@students.usu.ac.id" /></Medan>
          </>
        )}
        {langkah === 1 && (
          <Medan label="Kode OTP" wajib bantu={`Dikirim ke ${email.trim()}`}>
            <Masukan inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={6} pattern="[0-9]{6}" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="––––––" className="text-center text-xl font-bold tracking-[0.6em]" />
          </Medan>
        )}
        {langkah === 2 && (
          <>
            <Medan label="Kata Sandi Baru" wajib><Masukan ikon="lock_on" type="password" autoComplete="new-password" required value={baru} onChange={(e) => setBaru(e.target.value)} placeholder="Minimal 8 Karakter Kombinasi" /></Medan>
            <Medan label="Konfirmasi Kata Sandi Baru" wajib><Masukan ikon="lock_on" type="password" autoComplete="new-password" required value={ulang} onChange={(e) => setUlang(e.target.value)} placeholder="••••••••••••" /></Medan>
          </>
        )}
        <Tombol type="submit" jenis="utama" penuh sibuk={sibuk}>{["Kirim Kode OTP", "Konfirmasi OTP", "Konfirmasi"][langkah]}</Tombol>
        {langkah === 1 && (
          <p className="text-center text-[13px] text-redup">
            Tidak Menerima Kode?{" "}
            <button type="button" disabled={tunggu > 0 || sibuk} onClick={kirim} className="font-semibold text-utama hover:underline disabled:text-redup disabled:no-underline">Kirim Ulang{tunggu > 0 && ` (${tunggu})`}</button>
          </p>
        )}
      </form>
      {langkah === 0 && <p className="mt-5 text-center text-[13px] text-redup">Sudah ingat? <Link href="/masuk" className="font-semibold text-utama hover:underline">Masuk</Link></p>}
      {dialog === "otp" && <Berhasil judul="Kode OTP Dikirim" ikon="send" isi="Kode OTP anda berhasil dikirim, silahkan periksa email USU anda." tutup={() => { setDialog(null); setLangkah(1); }} aksi={<Tombol jenis="utama" onClick={() => { setDialog(null); setLangkah(1); }}>Lanjutkan</Tombol>} />}
      {dialog === "selesai" && <Berhasil judul="Kata Sandi Diubah" isi="Kata sandi anda berhasil diubah, silahkan kembali ke halaman masuk." tutup={() => { toast("Silakan masuk dengan kata sandi baru"); router.push("/masuk"); }} aksi={<Tombol jenis="utama" href="/masuk">Halaman Masuk</Tombol>} />}
    </>
  );
}
