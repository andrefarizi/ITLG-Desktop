"use client";

import { useState } from "react";
import { Baris, Dua, Info, Kartu, Kepala, Kosong, Tombol } from "@/components/dasar";
import { Centang, Medan, Pilih, Segmen } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { susunLaporan, unduhLaporan, type FormatLaporan } from "@/lib/aksi/laporan";
import { useData } from "@/lib/data";
import { course, tervalidasi } from "@/lib/hitung";
import { tanggal } from "@/lib/waktu";

const ISI = [
  ["Rekap Pelaksanaan Praktikum", "Jadwal, modul, dan kehadiran per pertemuan"],
  ["Pelaporan Nilai Akhir", "Akumulasi nilai seluruh praktikan"],
  ["Rekap Kedisiplinan Asisten", "Presensi dan ketepatan waktu asisten"],
];

export default function Laporan() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [id, setId] = useState("");
  const [bagian, setBagian] = useState(() => new Set([0, 1]));
  const [format, setFormat] = useState<FormatLaporan>("XLSX");
  const belum = d.courses.filter((c) => (!id || c.id === id) && !tervalidasi(d, c.id));
  return (
    <>
      <Kepala judul="Generate Laporan" sub="Unduh rekap pelaksanaan praktikum dan pelaporan nilai" aksi={<Tombol ikon="clock" href="/dosen/laporan/riwayat">Riwayat Unduhan</Tombol>} />
      <Dua
        kiri={
          <Kartu judul="Pengaturan Laporan">
            <div className="grid gap-6">
              <Medan label="Praktikum" wajib><Pilih value={id} onChange={(e) => setId(e.target.value)} pilihan={[["", "Semua Praktikum"], ...d.courses.map((c) => [c.id, c.name] as [string, string])]} /></Medan>
              <Medan label="Isi Laporan" wajib grup>
                <div className="grid gap-3">
                  {ISI.map(([t, s], i) => (
                    <div key={t} className="rounded-lg border border-garis bg-white p-4 shadow-tombol">
                      <Centang nilai={bagian.has(i)} ubah={(v) => { const x = new Set(bagian); if (v) x.add(i); else x.delete(i); setBagian(x); }}><b className="block text-tinta">{t}</b><span className="text-[13px] text-redup">{s}</span></Centang>
                    </div>
                  ))}
                </div>
              </Medan>
              <Medan label="Format Berkas" wajib grup><Segmen label="Format berkas" nilai={format} ubah={setFormat} pilihan={[{ v: "XLSX", t: "Spreadsheet (.xlsx)", ikon: "grid" }, { v: "PDF", t: "Dokumen (.pdf)", ikon: "file" }]} /></Medan>
              {bagian.has(1) && belum.length > 0 && <Info nada="kuning" ikon="triangle_alert">Nilai {belum.map((c) => c.name).join(", ")} belum divalidasi, jadi masih bisa berubah.</Info>}
              <div className="flex justify-end">
                <Tombol
                  jenis="utama"
                  ikon="download"
                  sibuk={sibuk}
                  disabled={!bagian.size}
                  onClick={() =>
                    jalan(async () => {
                      const nama = await unduhLaporan({ d, saya }, susunLaporan({ d }, id, bagian), course(d, id)?.name ?? "Semua Praktikum", format);
                      await muat("unduhan");
                      toast(`${nama} terunduh`);
                    })
                  }
                >
                  Generate & Unduh
                </Tombol>
              </div>
            </div>
          </Kartu>
        }
        kanan={
          <Kartu judul="Unduhan Terakhir">
            {d.unduhan.length ? d.unduhan.slice(0, 4).map((u) => <Baris key={u.id} ikon={u.format === "PDF" ? "file" : "grid"} nada={u.format === "PDF" ? "merah" : "hijau"} judul={<span className="break-all text-[13px]">{u.file_name}</span>} sub={`${tanggal(u.created_at)} • ${u.size_label}`} />) : <Kosong ikon="download">Belum ada laporan yang diunduh.</Kosong>}
          </Kartu>
        }
      />
    </>
  );
}
