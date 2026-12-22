import { RiwayatLaporan } from "@/components/laporan-kerusakan";

export default function Riwayat() {
  return <RiwayatLaporan jejak={[["Beranda", "/aslab"], ["Lapor Kendala", "/aslab/kendala"], ["Riwayat"]]} buat="/aslab/kendala" />;
}
