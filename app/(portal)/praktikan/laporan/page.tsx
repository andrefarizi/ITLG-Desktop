import { FormLaporan } from "@/components/laporan-kerusakan";

export default function Laporan() {
  return <FormLaporan jejak={[["Profil", "/praktikan/profil"], ["Laporan Kerusakan"]]} judul="Laporkan Kerusakan Meja" riwayat="/praktikan/laporan/riwayat" />;
}
