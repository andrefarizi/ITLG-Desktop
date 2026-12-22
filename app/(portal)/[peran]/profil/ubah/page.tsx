"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Avatar, Dua, Kartu, Kepala, Tombol } from "@/components/dasar";
import { Masukan, Medan } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ubahProfil } from "@/lib/aksi/akun";
import { alamat, periksaBerkas, unggah } from "@/lib/aksi/berkas";
import { useData, useSesi } from "@/lib/data";

export default function UbahProfil() {
  const { saya } = useData();
  const { setSaya } = useSesi();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [nama, setNama] = useState(saya.full_name);
  const [hp, setHp] = useState(saya.phone ?? "");
  const berkas = useRef<HTMLInputElement>(null);
  const profil = `/${saya.role}/profil`;
  const nomor = saya.role === "praktikan" || saya.role === "aslab" ? "NIM" : "NIP";
  const foto = (f?: File) =>
    f &&
    jalan(async () => {
      periksaBerkas(f, ["png", "jpg"], 5);
      const b = await unggah("avatars", f);
      setSaya(await ubahProfil(saya, { avatar_url: alamat(b.path) }));
      toast("Foto profil diperbarui");
    });
  return (
    <>
      <Kepala jejak={[["Profil", profil], ["Ubah Profil"]]} kembali={profil} judul="Ubah Profil" sub="Perbarui foto dan data diri" />
      <Dua
        kiri={
          <Kartu judul="Data Diri">
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  if (nama.trim().length < 3) throw new Error("Isi nama lengkap Anda.");
                  if (!/^\+?[\d\s-]{9,18}$/.test(hp.trim())) throw new Error("Isi nomor HP yang benar.");
                  setSaya(await ubahProfil(saya, { full_name: nama.trim(), phone: hp.trim() }));
                  toast("Profil diperbarui");
                  router.push(profil);
                });
              }}
            >
              <Medan label="Nama Lengkap" wajib bantu={saya.role === "aslab" ? "Jadwal mengajar dicocokkan dengan nama ini. Samakan dengan nama di jadwal." : undefined}><Masukan ikon="person" value={nama} onChange={(e) => setNama(e.target.value)} /></Medan>
              <Medan label={nomor} bantu="Tidak bisa diubah, mengikuti data akademik."><Masukan ikon="card_account_details_outline" value={saya.identifier} disabled /></Medan>
              <Medan label="Email USU" bantu="Tidak bisa diubah, mengikuti data akademik."><Masukan ikon="send" value={saya.email} disabled /></Medan>
              <Medan label="No. HP" wajib><Masukan type="tel" value={hp} onChange={(e) => setHp(e.target.value)} placeholder="0812-xxxx-xxxx" /></Medan>
              <div className="flex justify-end gap-3"><Tombol href={profil}>Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>Simpan Perubahan</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={
          <Kartu judul="Foto Profil">
            <div className="grid justify-items-center gap-4 text-center">
              <Avatar nama={saya.full_name} foto={saya.avatar_url} s={96} />
              <p className="text-xs text-redup">Format PNG atau JPG, maksimal 5 MB</p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <Tombol kecil ikon="camera" sibuk={sibuk} onClick={() => berkas.current?.click()}>Ganti Foto</Tombol>
                {saya.avatar_url && <Tombol kecil jenis="bahaya" ikon="delete_filled" sibuk={sibuk} onClick={() => jalan(async () => { setSaya(await ubahProfil(saya, { avatar_url: null })); toast("Foto profil dihapus"); })}>Hapus</Tombol>}
              </div>
              <input ref={berkas} type="file" hidden accept=".png,.jpg,.jpeg" onChange={(e) => { void foto(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
          </Kartu>
        }
      />
    </>
  );
}
