import type { StatusPertemuan } from "@/lib/hitung";
import { Lencana, type Nada } from "./dasar";

const PETA: Record<StatusPertemuan, [string, Nada]> = {
  hadir: ["Hadir", "hijau"],
  izin: ["Izin", "biru"],
  alpa: ["Alpa", "merah"],
  pending: ["Izin Diajukan", "kuning"],
  belum: ["Belum Tercatat", "abu"],
  upcoming: ["Akan Datang", "abu"],
};
export const StatusHadirLencana = ({ s }: { s: StatusPertemuan }) => <Lencana nada={PETA[s][1]}>{PETA[s][0]}</Lencana>;
