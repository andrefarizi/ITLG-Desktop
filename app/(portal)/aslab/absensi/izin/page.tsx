"use client";

import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Kosong, Lencana, Orang, Rincian, Tombol } from "@/components/dasar";
import { BarisBerkas, Tab } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { kendala, putuskanIzin } from "@/lib/aksi/presensi";
import { useData } from "@/lib/data";
import { course, tervalidasi } from "@/lib/hitung";
import { tanggalJam } from "@/lib/waktu";

export default function PersetujuanIzin() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [ubah, setUbah] = useState<string | null>(null);
  const isi = d.izin.filter((z) => z.status === tab);
  return (
    <>
      <Kepala jejak={[["Absensi", "/aslab/absensi"], ["Persetujuan Izin"]]} kembali="/aslab/absensi" judul="Persetujuan Izin" sub="Pengajuan izin dan presensi susulan dari praktikan" />
      <Tab nilai={tab} ubah={setTab} pilihan={[[0, `Menunggu (${d.izin.filter((z) => z.status === 0).length})`], [1, "Disetujui"], [2, "Ditolak"]]} />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {isi.map((z) => {
          const kunci = tervalidasi(d, z.course_id);
          return (
            <Kartu key={z.id}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><Orang nama={z.user_name} sub={z.user_identifier} /><Lencana nada={(["kuning", "hijau", "merah"] as const)[z.status]}>{z.leave_type}</Lencana></div>
              <Rincian isi={[["Praktikum", course(d, z.course_id)?.name], ["Pertemuan", z.pertemuan_label || `Pertemuan ${z.meeting_number}`], ["Diajukan", tanggalJam(z.created_at)], ...(z.desk_number ? [["Nomor meja", z.desk_number] as [string, number]] : [])]} />
              <p className="my-4 whitespace-pre-line rounded-lg bg-latar p-4 text-[13px]">{z.note}</p>
              {z.file_name && <div className="mb-4"><BarisBerkas b={{ name: z.file_name, meta: "Lampiran praktikan" }} folder={`izin/${z.course_id}/m${z.meeting_number}/${z.user_identifier}`} /></div>}
              {z.status !== 0 && <p className="mb-4 text-[13px] text-redup">{z.status === 1 ? "Disetujui" : "Ditolak"} oleh {z.decided_by}</p>}
              {kunci ? <Info ikon="shield_check_outline">Nilai praktikum ini sudah divalidasi dosen.</Info> : (
                <Aksi>
                  {z.status !== 0 && ubah !== z.id ? <Tombol kecil ikon="pencil" onClick={() => setUbah(z.id)}>Ubah Keputusan</Tombol> : [false, true].filter((ya) => z.status !== (ya ? 1 : 2)).map((ya) => (
                    <Tombol key={String(ya)} kecil jenis={ya ? "utama" : "bahaya"} sibuk={sibuk} onClick={() => jalan(async () => { await putuskanIzin({ d, saya }, z, ya); await muat("izin", "presensi"); setUbah(null); toast(ya ? (kendala(z) ? "Praktikan ditandai hadir" : "Izin disetujui") : "Pengajuan ditolak"); })}>
                      {ya ? (kendala(z) ? "Tandai Hadir" : "Setujui Izin") : "Tolak"}
                    </Tombol>
                  ))}
                </Aksi>
              )}
            </Kartu>
          );
        })}
      </div>
      {!isi.length && <Kartu><Kosong ikon="file">Tidak ada pengajuan di sini.</Kosong></Kartu>}
    </>
  );
}
