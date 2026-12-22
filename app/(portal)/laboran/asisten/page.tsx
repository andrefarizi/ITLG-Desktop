"use client";

import { useEffect, useState } from "react";
import { Aksi, Dua, Info, Kartu, Kepala, Kosong, Lencana, Orang, Progres, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Pilih } from "@/components/formulir";
import { GambarQr } from "@/components/qr";
import { Dialog, useAksi } from "@/components/umpan";
import { buatKode, isiQrAsisten, kodeHabis, ubahPresensiShift } from "@/lib/aksi/jadwal";
import { useData } from "@/lib/data";
import { rerata, shiftKini } from "@/lib/hitung";
import type { Shift } from "@/lib/jenis";
import { indeksHari, tanggalPanjang } from "@/lib/waktu";

const STATUS = [["hadir", "Hadir Tepat Waktu"], ["terlambat", "Terlambat"], ["belum", "Belum Hadir"]] as [Shift["attendance_status"], string][];

export default function PresensiAsisten() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [qr, setQr] = useState(false);
  const semua = d.shift.map(shiftKini);
  const hari = semua.filter((s) => s.day_index === indeksHari()).sort((a, b) => a.time_range.localeCompare(b.time_range));
  const jml = (x: Shift["attendance_status"]) => hari.filter((s) => s.attendance_status === x).length;
  const kode = d.kode.find((k) => k.id === "today");
  const habis = kodeHabis({ d });
  const disiplin = [...new Set(d.shift.map((s) => s.asisten_name))].map((n) => ({ n, p: Math.round(rerata(d.shift.filter((s) => s.asisten_name === n).map((s) => s.discipline_pct)) ?? 0) })).sort((a, b) => b.p - a.p);
  return (
    <>
      <Kepala jejak={[["Beranda", "/laboran"], ["Presensi Asisten"]]} kembali="/laboran" judul="Presensi Asisten" sub={tanggalPanjang()} />
      <Statistik n={3}>
        <Stat label="Tepat Waktu" nilai={jml("hadir")} ket={`dari ${hari.length} shift hari ini`} ikon="circle_check" nada="hijau" />
        <Stat label="Terlambat" nilai={jml("terlambat")} ket="asisten" ikon="clock" nada="kuning" />
        <Stat label="Belum Hadir" nilai={jml("belum")} ket="asisten" ikon="person_cross" />
      </Statistik>
      <Dua
        kiri={
          <Kartu rapat judul="Asisten Bertugas">
            <Tabel
              kosong="Tidak ada shift asisten hari ini."
              kolom={["Asisten", "Shift", "Ruangan", "Check-In", "Status"]}
              baris={hari.map((s) => ({
                id: s.id,
                sel: [
                  <Orang key="o" nama={s.asisten_name} sub={s.course_name} />,
                  <Sel key="s" atas={s.shift_label} bawah={s.time_range} />,
                  s.room,
                  s.check_in_time ? `${s.check_in_time} WIB` : "–",
                  <Pilih key="p" className="w-44" aria-label={`Status ${s.asisten_name}`} value={s.attendance_status} disabled={sibuk} onChange={(e) => jalan(async () => { await ubahPresensiShift(s, e.target.value as Shift["attendance_status"]); await muat("shift"); toast(`Presensi ${s.asisten_name} diperbarui`); })} pilihan={STATUS} />,
                ],
              }))}
            />
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Kode Akses Hari Ini" aksi={<Lencana nada={habis ? "merah" : "hijau"}>{habis ? "Belum Aktif" : "Aktif"}</Lencana>}>
              <div className="mb-4 rounded-xl bg-latar py-5 text-center shadow-cekung"><p className="text-3xl font-bold tracking-wider text-utama">{habis ? "––––" : kode?.code}</p><p className="mt-1 text-[13px] text-redup">{habis ? "Buat kode untuk hari ini" : `Berlaku sampai ${kode?.valid_until}`}</p></div>
              <div className="grid gap-3">
                <Tombol penuh ikon="qrcode" disabled={habis} onClick={() => setQr(true)}>Tampilkan QR</Tombol>
                <Tombol penuh jenis="utama" ikon="key" sibuk={sibuk} onClick={() => jalan(async () => { const s = await buatKode({ d, saya }); await muat("kode"); toast(`Kode baru berlaku sampai ${s}`); })}>Generate Akses</Tombol>
                <p className="text-xs text-redup">Asisten check-in dengan memindai QR atau mengetik kode di menu Jadwal Mengajar.</p>
              </div>
            </Kartu>
            <Kartu judul="Rekap Kedisiplinan">
              {disiplin.length ? <div className="grid gap-4">{disiplin.map((x) => <div key={x.n} className="grid gap-2"><p className="flex justify-between text-[13px]"><span>{x.n}</span><b className="text-tinta">{x.p}%</b></p><Progres nilai={x.p} /></div>)}</div> : <Kosong>Belum ada data.</Kosong>}
            </Kartu>
          </>
        }
      />
      {qr && kode && !habis && <QrAsisten kode={kode.code} sampai={kode.valid_until} tutup={() => setQr(false)} />}
    </>
  );
}

function QrAsisten({ kode, sampai, tutup }: { kode: string; sampai: string; tutup: () => void }) {
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Dialog judul="QR Presensi Asisten" sub="Pindai dari menu Jadwal Mengajar di web atau aplikasi" lebar={520} tutup={tutup}>
      <div className="grid justify-items-center gap-4">
        <GambarQr isi={isiQrAsisten(kode)} s={320} />
        <p>Berganti dalam <b className="tabular-nums text-utama">{60 - (Math.floor(kini / 1000) % 60)} detik</b></p>
        <Info ikon="key">Kode cadangan <b>{kode}</b>, berlaku sampai {sampai}.</Info>
      </div>
      <Aksi><Tombol onClick={tutup}>Tutup</Tombol></Aksi>
    </Dialog>
  );
}
