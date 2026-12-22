import { RiwayatLaporan } from "@/components/laporan-kerusakan";

export default function Riwayat() {
  return <RiwayatLaporan jejak={[["Profil", "/praktikan/profil"], ["Laporan Kerusakan", "/praktikan/laporan"], ["Riwayat"]]} buat="/praktikan/laporan" />;
}
