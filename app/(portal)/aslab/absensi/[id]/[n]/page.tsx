"use client";

import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Lencana, Orang, Stat, Statistik, Tabel, Tombol, cx } from "@/components/dasar";
import { Cari, Tab } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ubahKehadiran } from "@/lib/aksi/presensi";
import { pesertaDari, presensiPertemuan, sesiUntuk, tanggalPertemuan, tervalidasi } from "@/lib/hitung";
import type { Presensi, StatusHadir } from "@/lib/jenis";
import { usePertemuan } from "@/lib/param";
import { jam } from "@/lib/waktu";

const PILIHAN = [["hadir", "Hadir", "border-hijau bg-hijau text-white"], ["izin", "Izin", "border-biru bg-biru text-white"], ["alpa", "Alpa", "border-merah bg-merah text-white"]] as const;
const bukti = (p?: Presensi) => (!p ? "Belum tercatat" : { qr: `Pindai QR • ${jam(p.recorded_at)}`, location: `Tombol + Lokasi • ${jam(p.recorded_at)}`, manual: "Diubah manual", izin: p.status === "pending" ? "Izin menunggu keputusan" : "Pengajuan izin" }[p.method]);

export default function DetailPresensi() {
  const { d, saya, muat, c, m } = usePertemuan();
  const { jalan, sibuk, toast } = useAksi();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"semua" | StatusHadir>("semua");
  const [ubah, setUbah] = useState<Record<string, StatusHadir>>({});
  const n = m.meeting_number;
  const ke = `/aslab/absensi/${c.id}`;
  const catat = presensiPertemuan(d, c.id, n);
  const semua = [...new Map([...pesertaDari(d, c.id), ...catat.map((p) => [p.user_identifier, p.user_name] as [string, string])])].map(([nim, nama]) => ({ nim, nama, p: catat.find((x) => x.user_identifier === nim) })).sort((a, b) => a.nama.localeCompare(b.nama));
  const isi = semua.filter((x) => (tab === "semua" || x.p?.status === tab) && `${x.nama} ${x.nim}`.toLowerCase().includes(q.trim().toLowerCase()));
  const berubah = semua.filter((x) => ubah[x.nim] && ubah[x.nim] !== x.p?.status);
  const jml = (s: StatusHadir) => catat.filter((p) => p.status === s).length;
  const sesi = sesiUntuk(d, c.id, n);
  const kunci = tervalidasi(d, c.id);
  return (
    <>
      <Kepala
        jejak={[["Absensi", "/aslab/absensi"], [c.name, ke], [`Pertemuan ${n}`]]}
        kembali={ke}
        judul={`Presensi Pertemuan ${n}`}
        lencana={sesi ? <Lencana nada="hijau" titik>Sesi Berlangsung</Lencana> : <Lencana>Sesi Ditutup</Lencana>}
        sub={`${c.name} • ${tanggalPertemuan(m)}`}
        aksi={<>{sesi ? <Tombol ikon="qrcode" href={`${ke}/${n}/sesi`}>Lihat QR</Tombol> : !kunci && <Tombol ikon="qrcode" href={`${ke}/${n}/buat`}>Buat Sesi</Tombol>}{!kunci && <Tombol jenis="utama" ikon="check" sibuk={sibuk} disabled={!berubah.length} onClick={() => jalan(async () => { await ubahKehadiran({ d, saya }, c.id, n, berubah.map((x) => ({ nim: x.nim, nama: x.nama, status: ubah[x.nim] }))); await muat("presensi"); setUbah({}); toast(`Perubahan presensi Pertemuan ${n} disimpan`); })}>Simpan Perubahan{berubah.length ? ` (${berubah.length})` : ""}</Tombol>}</>}
      />
      <Statistik n={3}>
        <Stat label="Hadir" nilai={jml("hadir")} ket="praktikan" ikon="circle_check" nada="hijau" />
        <Stat label="Izin" nilai={jml("izin")} ket={jml("pending") ? `${jml("pending")} menunggu keputusan` : "praktikan"} ikon="file" nada="biru" />
        <Stat label="Alpa" nilai={jml("alpa")} ket="praktikan" ikon="person_cross" />
      </Statistik>
      <Info ikon={kunci ? "shield_check_outline" : "info"}>{kunci ? "Nilai praktikum ini sudah divalidasi dosen, jadi presensi tidak bisa diubah." : "Ubah status dengan memilih salah satu kotak, lalu simpan. Setiap perubahan tercatat atas nama anda."}</Info>
      <div className="flex flex-wrap items-center justify-between gap-3"><Tab nilai={tab} ubah={setTab} pilihan={[["semua", `Semua (${semua.length})`], ["hadir", "Hadir"], ["izin", "Izin"], ["alpa", "Alpa"], ["pending", "Menunggu"]]} /><Cari nilai={q} ubah={setQ} contoh="Cari nama atau NIM..." /></div>
      <Kartu rapat>
        <Tabel
          kosong="Tidak ada praktikan di sini."
          kolom={["Praktikan", "Bukti", "Status", ">"]}
          baris={isi.map((x) => {
            const s = ubah[x.nim] ?? x.p?.status;
            return {
              id: x.nim,
              sel: [
                <Orang key="o" nama={x.nama} sub={x.nim} />,
                <span key="b">{bukti(x.p)}{x.p?.has_signature && <span className="block text-xs text-redup">Bertanda tangan</span>}</span>,
                <div key="s" role="radiogroup" aria-label={`Status ${x.nama}`} className="flex gap-2">
                  {PILIHAN.map(([v, t, gaya]) => <button key={v} type="button" role="radio" aria-checked={s === v} disabled={kunci} onClick={() => setUbah({ ...ubah, [x.nim]: v })} className={cx("h-9 rounded-lg border px-3 text-[13px] font-semibold disabled:cursor-not-allowed", s === v ? gaya : "border-garis bg-white text-teks shadow-tombol")}>{t}</button>)}
                </div>,
                <Aksi key="a">{x.p?.status === "pending" ? <Tombol kecil href="/aslab/absensi/izin">Tinjau Izin</Tombol> : x.p && <Tombol kecil href={`${ke}/${n}/${x.nim}`}>Lihat Bukti</Tombol>}</Aksi>,
              ],
            };
          })}
        />
      </Kartu>
    </>
  );
}
