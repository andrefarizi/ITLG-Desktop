import { TinjauSanggahan } from "@/components/tinjau-sanggahan";

export default function Sanggahan() {
  return <TinjauSanggahan jejak={[["Validasi", "/dosen/validasi"], ["Sanggahan Nilai"]]} kembali="/dosen/validasi" />;
}
