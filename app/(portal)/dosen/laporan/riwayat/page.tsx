"use client";

import { Aksi, Kartu, Kepala, Lencana, Sel, Tabel, Tombol } from "@/components/dasar";
import { useAksi } from "@/components/umpan";
import { unduhUlang } from "@/lib/aksi/laporan";
import { useData } from "@/lib/data";
import { tanggalJam } from "@/lib/waktu";

export default function RiwayatUnduhan() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  return (
    <>
      <Kepala jejak={[["Laporan", "/dosen/laporan"], ["Riwayat Unduhan"]]} kembali="/dosen/laporan" judul="Riwayat Unduhan" sub="Laporan yang pernah dibuat di web dan aplikasi. Unduh ulang memakai data terbaru." />
      <Kartu rapat>
        <Tabel
          kosong="Belum ada laporan yang diunduh."
          kolom={["Laporan", "Dibuat", "Format", "Ukuran", ">"]}
          baris={d.unduhan.map((u) => ({ id: u.id, sel: [<Sel key="n" atas={u.title} bawah={u.file_name} />, tanggalJam(u.created_at), <Lencana key="f" nada={u.format === "PDF" ? "merah" : "hijau"}>{u.format}</Lencana>, u.size_label, <Aksi key="a"><Tombol kecil ikon="download" sibuk={sibuk} onClick={() => jalan(async () => { const f = await unduhUlang({ d, saya }, u); await muat("unduhan"); toast(`${f} terunduh`); })}>Unduh Ulang</Tombol></Aksi>] }))}
        />
      </Kartu>
    </>
  );
}
