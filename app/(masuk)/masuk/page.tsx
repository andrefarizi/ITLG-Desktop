"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Baris, Ikon, Info, Tombol } from "@/components/dasar";
import { Centang, Masukan, Medan, Segmen } from "@/components/formulir";
import { JudulTab } from "@/components/judul-tab";
import { useAksi } from "@/components/umpan";
import { masuk } from "@/lib/aksi/akun";
import { useSesi } from "@/lib/data";
import type { Peran } from "@/lib/jenis";
import { terkonfigurasi } from "@/lib/supabase";

const PERAN: { v: Peran; t: string }[] = [
  { v: "praktikan", t: "Mahasiswa" },
  { v: "aslab", t: "Asisten" },
  { v: "laboran", t: "Laboran" },
  { v: "dosen", t: "Dosen" },
];
const INGAT = "itlg-web-ingat";

export default function Masuk() {
  const { saya, setSaya } = useSesi();
  const router = useRouter();
  const { jalan, sibuk } = useAksi();
  const [peran, setPeran] = useState<Peran>("praktikan");
  const [nomor, setNomor] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [ingat, setIngat] = useState(false);
  const [bantuan, setBantuan] = useState(false);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (saya) router.replace(`/${saya.role}`);
  }, [saya, router]);
  // "Ingat Saya" hanya menyimpan nomor induk dan peran, bukan kata sandi.
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const x = JSON.parse(localStorage.getItem(INGAT) ?? "null");
        if (!x) return;
        setNomor(x.nomor);
        setPeran(x.peran);
        setIngat(true);
      } catch {}
    });
  }, []);

  const mahasiswa = peran === "praktikan" || peran === "aslab";
  return (
    <>
      <JudulTab teks="Masuk" />
      <h1 className="text-[28px] font-bold leading-tight">Selamat Datang di ITLG Web</h1>
      <p className="mt-1.5 text-redup">Masuk dengan akun Praktikum ITLG kamu.</p>
      {!terkonfigurasi && <div className="mt-5"><Info nada="kuning" ikon="triangle_alert">Supabase belum diatur. Salin <b>.env.example</b> menjadi <b>.env.local</b>, isi URL dan kuncinya, lalu jalankan ulang server.</Info></div>}
      <form
        className="mt-6 grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          setGalat("");
          void jalan(async () => {
            const p = await masuk(nomor, sandi, peran).catch((x: Error) => {
              setGalat(x.message);
              return null;
            });
            if (!p) return;
            if (ingat) localStorage.setItem(INGAT, JSON.stringify({ nomor: nomor.trim(), peran }));
            else localStorage.removeItem(INGAT);
            setSaya(p);
          });
        }}
      >
        <Medan label="Masuk Sebagai" grup><Segmen label="Masuk sebagai" pilihan={PERAN} nilai={peran} ubah={setPeran} /></Medan>
        <Medan label={mahasiswa ? "Nomor Induk Mahasiswa (NIM)" : "Nomor Induk Pegawai (NIP)"}>
          <Masukan ikon="card_account_details_outline" autoComplete="username" required value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder={mahasiswa ? "Contoh : 231402033" : "Contoh : 198501012010011001"} />
        </Medan>
        <Medan label="Kata Sandi">
          <Masukan
            ikon="lock_on"
            type={lihat ? "text" : "password"}
            autoComplete="current-password"
            required
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            placeholder="••••••••••••"
            akhir={<button type="button" aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setLihat(!lihat)} className="grid size-8 place-items-center rounded-md text-redup hover:bg-latar"><Ikon n="eye" s={17} /></button>}
          />
        </Medan>
        {galat && <div role="alert"><Info nada="merah" ikon="triangle_alert">{galat}</Info></div>}
        <div className="flex items-center justify-between gap-4 text-[13px]">
          <Centang nilai={ingat} ubah={setIngat}>Ingat Saya</Centang>
          <Link href="/lupa-sandi" className="font-semibold text-utama hover:underline">Lupa Kata Sandi?</Link>
        </div>
        <Tombol type="submit" jenis="utama" penuh sibuk={sibuk} ikonAkhir="arrow_right">Masuk</Tombol>
      </form>
      <div className="mt-6 rounded-xl border border-garis bg-lunak px-4 shadow-cekung">
        <button type="button" aria-expanded={bantuan} onClick={() => setBantuan(!bantuan)} className="flex w-full items-center gap-2.5 py-3.5 text-[13.5px]">
          <Ikon n="question" className="text-utama" />Butuh bantuan? <span className="font-semibold text-utama">Info Sekretariat</span>
          <Ikon n="chevron_down" s={14} className={`ml-auto text-utama ${bantuan ? "rotate-180" : ""}`} />
        </button>
        {bantuan && (
          <div className="border-t border-garis py-4">
            <Baris ikon="location" judul="Lokasi" sub="Gedung Teknologi Informasi USU (Jl. Alumni, Medan). Lantai 3: Sekretariat ITLG." />
            <Baris ikon="clock" judul="Jam Operasional" sub="Senin–Jumat, 08:00–16:30 WIB" />
            <Baris ikon="card_account_details_outline" judul="Info Pendaftaran Akun" sub="Akun Asisten, Laboran, dan Dosen didaftarkan oleh admin laboratorium." />
          </div>
        )}
      </div>
    </>
  );
}
