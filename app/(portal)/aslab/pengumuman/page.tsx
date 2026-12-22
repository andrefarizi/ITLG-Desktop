"use client";

import { useState } from "react";
import { Baris, Dua, Info, Kartu, Kepala, Kosong, Lencana, Tombol } from "@/components/dasar";
import { AreaTeks, Masukan, Medan, Pilih, Segmen } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ajukanPindah, terbitkanPengumuman } from "@/lib/aksi/jadwal";
import { useData } from "@/lib/data";
import { samaNama, sesiKom } from "@/lib/hitung";
import { isoTanggal, lalu } from "@/lib/waktu";

const AWAL = { judul: "", isi: "", tgl: "", mulai: "", selesai: "", ruang: "" };

export default function BuatPengumuman() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [kategori, setKategori] = useState<1 | 2 | 3>(1);
  const [untuk, setUntuk] = useState("");
  const [jid, setJid] = useState(d.jadwal[0]?.id ?? "");
  const [isi, setIsi] = useState(AWAL);
  const ubah = (k: keyof typeof AWAL) => (e: { target: { value: string } }) => setIsi({ ...isi, [k]: e.target.value });
  const jadwal = [...d.jadwal].sort((a, b) => a.day_index - b.day_index || a.start_time.localeCompare(b.start_time));
  const j = jadwal.find((x) => x.id === jid) ?? jadwal[0];
  const pindah = kategori === 1;
  const milik = d.ruang.filter((r) => samaNama(r.requester_name, saya.full_name));
  return (
    <>
      <Kepala jejak={[["Beranda", "/aslab"], ["Pengumuman"]]} kembali="/aslab" judul="Buat Pengumuman" sub={pindah ? "Jadwal rutin berubah dan praktikan diberi tahu setelah laboran menyetujui ruangannya." : "Pengumuman langsung tampil di web dan aplikasi praktikan."} />
      <Dua
        kiri={
          <Kartu judul="Isi Pengumuman">
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  if (isi.judul.trim().length < 5) throw new Error("Tulis judul minimal 5 karakter.");
                  if (isi.isi.trim().length < 10) throw new Error("Tulis isi pengumuman minimal 10 karakter.");
                  if (pindah) {
                    if (!j) throw new Error("Pilih jadwal yang dipindah.");
                    if (!isi.tgl || !isi.mulai || !isi.selesai) throw new Error("Isi tanggal dan jam jadwal baru.");
                    await ajukanPindah({ d, saya }, j, { judul: isi.judul.trim(), alasan: isi.isi.trim(), tgl: isi.tgl, mulai: isi.mulai, selesai: isi.selesai, ruang: isi.ruang || j.room });
                    await muat("ruang");
                  } else {
                    await terbitkanPengumuman({ d, saya }, { courseId: untuk || null, penting: kategori === 3, judul: isi.judul.trim(), isi: isi.isi.trim() });
                    await muat("pengumuman");
                  }
                  toast(pindah ? "Perubahan jadwal diajukan ke laboran" : "Pengumuman terkirim ke praktikan");
                  setIsi(AWAL);
                });
              }}
            >
              <Medan label="Kategori" wajib grup><Segmen label="Kategori" nilai={kategori} ubah={setKategori} pilihan={[{ v: 1, t: "Perubahan Jadwal", ikon: "calendar" }, { v: 2, t: "Umum", ikon: "bullhorn_outline" }, { v: 3, t: "Penting", ikon: "triangle_alert" }]} /></Medan>
              {pindah ? (
                <Medan label="Jadwal yang Dipindah" wajib><Pilih value={j?.id ?? ""} onChange={(e) => setJid(e.target.value)} pilihan={jadwal.map((x) => [x.id, `${x.course_name} • ${sesiKom(x.kelas)} (${x.day_short} ${x.start_time}–${x.end_time}, ${x.room})`])} /></Medan>
              ) : (
                <Medan label="Ditujukan Kepada" wajib><Pilih value={untuk} onChange={(e) => setUntuk(e.target.value)} pilihan={[["", "Semua praktikum"], ...d.courses.map((c) => [c.id, c.name] as [string, string])]} /></Medan>
              )}
              <Medan label="Judul" wajib><Masukan value={isi.judul} onChange={ubah("judul")} placeholder={pindah ? "Contoh: Kelas Pengganti Pertemuan 5" : "Contoh: Batas Unggah Tugas 5"} /></Medan>
              <Medan label={pindah ? "Alasan / Isi Pengumuman" : "Isi Pengumuman"} wajib><AreaTeks value={isi.isi} onChange={ubah("isi")} placeholder="Tulis informasi untuk praktikan..." /></Medan>
              {pindah && (
                <>
                  <div className="grid gap-5 sm:grid-cols-3">
                    <Medan label="Tanggal Baru" wajib><Masukan type="date" min={isoTanggal()} value={isi.tgl} onChange={ubah("tgl")} /></Medan>
                    <Medan label="Mulai (WIB)" wajib><Masukan type="time" value={isi.mulai} onChange={ubah("mulai")} /></Medan>
                    <Medan label="Selesai (WIB)" wajib><Masukan type="time" value={isi.selesai} onChange={ubah("selesai")} /></Medan>
                  </div>
                  <Medan label="Ruangan" wajib><Pilih value={isi.ruang || j?.room} onChange={ubah("ruang")} pilihan={d.labs.map((l) => l.name)} /></Medan>
                  <Info nada="kuning" ikon="calendar">Setelah disetujui, jadwal rutin mingguan ikut pindah ke hari dan jam baru.</Info>
                </>
              )}
              <div className="flex justify-end gap-3"><Tombol href="/aslab">Batal</Tombol><Tombol type="submit" jenis="utama" ikon="send" sibuk={sibuk}>{pindah ? "Ajukan ke Laboran" : "Terbitkan Pengumuman"}</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Status Peminjaman Ruangan">
              {milik.length ? milik.slice(0, 5).map((r) => <Baris key={r.id} ikon="door" judul={r.lab_name} sub={<>{r.title}<br />{r.date_label} • {r.time_range}{r.rejection_note && <><br />Catatan: {r.rejection_note}</>}</>} kanan={<Lencana nada={r.status === "disetujui" ? "hijau" : r.status === "ditolak" ? "merah" : "kuning"}>{{ menunggu: "Menunggu", disetujui: "Disetujui", ditolak: "Ditolak" }[r.status]}</Lencana>} />) : <Kosong ikon="door">Belum ada pengajuan.</Kosong>}
            </Kartu>
            <Kartu judul="Pengumuman Terakhir">
              {d.pengumuman.slice(0, 3).map((p) => <Baris key={p.id} judul={p.title} sub={`${p.tag} • ${lalu(p.created_at)}`} />)}
            </Kartu>
          </>
        }
      />
    </>
  );
}
