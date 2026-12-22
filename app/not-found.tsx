import { Kosong, Tombol } from "@/components/dasar";

export default function TidakAda() {
  return (
    <div className="grid min-h-[60dvh] place-items-center">
      <Kosong ikon="search">
        <p className="mb-4 text-base font-semibold text-tinta">Halaman tidak ditemukan</p>
        <Tombol jenis="utama" href="/">Kembali ke Beranda</Tombol>
      </Kosong>
    </div>
  );
}
