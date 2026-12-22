import { FormLaporan } from "@/components/laporan-kerusakan";

export default function Kendala() {
  return <FormLaporan jejak={[["Beranda", "/aslab"], ["Lapor Kendala"]]} judul="Lapor Kendala Lab" riwayat="/aslab/kendala/riwayat" />;
}
