"use client";

import { useState } from "react";
import { Info, Kartu, Kepala, Kosong, Lencana, Rincian, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { arahanSelesai } from "@/lib/aksi/nilai";
import { useData } from "@/lib/data";
import { samaNama } from "@/lib/hitung";
import { tanggalJam } from "@/lib/waktu";

export default function Arahan() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [tab, setTab] = useState<"pending" | "done">("pending");
  const isi = d.arahan.filter((a) => a.status === tab);
  return (
    <>
      <Kepala jejak={[["Beranda", "/aslab"], ["Arahan Dosen"]]} kembali="/aslab" judul="Arahan Tindak Lanjut Dosen" sub="Permintaan dosen untuk mendampingi praktikan" />
      <Tab nilai={tab} ubah={setTab} pilihan={[["pending", `Menunggu (${d.arahan.filter((a) => a.status === "pending").length})`], ["done", "Selesai"]]} />
      {isi.map((a) => (
        <Kartu key={a.id} judul={a.student_name} sub={`Dikirim ${tanggalJam(a.created_at)}`} aksi={<Lencana nada={a.status === "done" ? "hijau" : "kuning"}>{a.status === "done" ? "Ditindaklanjuti" : a.followup_type}</Lencana>}>
          <Rincian isi={[["Praktikan", `${a.student_name} (${a.student_nim})`], ["Ditujukan ke", samaNama(a.assistant_name, saya.full_name) ? `${a.assistant_name} (Anda)` : a.assistant_name], ["Jenis", a.followup_type]]} />
          <p className="my-4 whitespace-pre-line rounded-lg bg-latar p-4">{a.message}</p>
          {a.status === "pending" && <div className="flex flex-wrap items-center justify-between gap-3"><Info>Dosen menerima notifikasi setelah arahan ini ditandai.</Info><Tombol jenis="utama" ikon="check" sibuk={sibuk} onClick={() => jalan(async () => { await arahanSelesai({ d, saya }, a); await muat("arahan"); toast("Arahan ditandai sudah ditindaklanjuti"); })}>Tandai Ditindaklanjuti</Tombol></div>}
        </Kartu>
      ))}
      {!isi.length && <Kartu><Kosong ikon="chat_bubble">Tidak ada arahan di sini.</Kosong></Kartu>}
    </>
  );
}
