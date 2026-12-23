"use client";

import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Lencana, Orang, Rincian, Sel, Tabel, Tombol } from "@/components/dasar";
import { Masukan, Medan, Tab } from "@/components/formulir";
import { Pemindai } from "@/components/qr";
import { Dialog, useAksi } from "@/components/umpan";
import { checkIn, jawabTukar, kodeHabis } from "@/lib/aksi/jadwal";
import { useData } from "@/lib/data";
import { anggotaShift, samaNama, shiftKini } from "@/lib/hitung";
import { HARI, indeksHari, tanggal } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function JadwalMengajar() {
  const saat = useKini();
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const hariIni = indeksHari();
  const [hari, setHari] = useState(Math.min(hariIni, 5));
  const [cara, setCara] = useState<"kode" | "qr" | null>(null);
  const [kode, setKode] = useState("");
  const shift = d.shift.map(shiftKini);
  const tugas = shift.filter((s) => s.day_index === hariIni && samaNama(s.asisten_name, saya.full_name));
  const kini = tugas.find((s) => s.attendance_status === "belum") ?? tugas[0];
  const masuk = tugas.find((s) => s.attendance_status !== "belum");
  const ajuan = d.tukar.filter((t) => t.status === "pending" && samaNama(t.target_name, saya.full_name));
  const isi = shift.filter((s) => s.day_index === hari).sort((a, b) => a.time_range.localeCompare(b.time_range));
  const tgl = (i: number) => tanggal(saat + (i - hariIni) * 86400000);
  const kirim = (x: string) =>
    jalan(async () => {
      await checkIn({ d, saya }, x, kini);
      await muat("shift");
      setCara(null);
      setKode("");
      toast("Check-in mengajar berhasil dicatat");
    });
  return (
    <>
      <Kepala jejak={[["Beranda", "/aslab"], ["Jadwal Mengajar"]]} judul="Jadwal Mengajar" sub="Kalender jadwal mengajar praktikum anda" aksi={<><Tombol href="/aslab/jadwal/riwayat">Riwayat Tukar Jadwal</Tombol><Tombol jenis="utama" ikon="arrow_right_left" href="/aslab/jadwal/tukar">Ajukan Tukar Jadwal</Tombol></>} />
      <Kartu judul="Presensi Mengajar Hari Ini" aksi={kini && <Lencana nada={kini.attendance_status === "belum" ? "kuning" : "hijau"}>{kini.attendance_status === "belum" ? "Belum Check-In" : `Sudah Check-In ${kini.check_in_time ?? ""}`}</Lencana>}>
        {kini ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>{kini.shift_label} • {kini.time_range} • {kini.room}<br /><span className="text-[13px] text-redup">{kini.course_name}{masuk && masuk !== kini && ` • ${masuk.shift_label} sudah check-in ${masuk.check_in_time}`}</span></p>
            {kini.attendance_status === "belum" && <div className="flex flex-wrap gap-3"><Tombol ikon="key" onClick={() => setCara("kode")}>Masukkan Kode</Tombol><Tombol jenis="utama" ikon="qrcode" onClick={() => setCara("qr")}>Pindai QR Laboran</Tombol></div>}
          </div>
        ) : <Info>Tidak ada jadwal mengajar kamu hari ini.</Info>}
      </Kartu>
      <Dua
        kiri={
          <Kartu rapat judul="Minggu Ini" sub={`${tgl(0).slice(0, 6)} – ${tgl(5)}`} aksi={<Tab nilai={hari} ubah={setHari} pilihan={HARI.slice(0, 6).map((h, i) => [i, `${h} ${tgl(i).slice(0, 2)}`])} />}>
            <Tabel
              kosong="Tidak ada jadwal mengajar di hari ini."
              kolom={["Sesi", "Praktikum", "Waktu", "Ruangan", "Asisten"]}
              baris={isi.map((s) => ({ id: s.id, sel: [<b key="s" className={anggotaShift(s, saya.full_name) ? "text-utama" : "text-tinta"}>{s.shift_label}</b>, <Sel key="p" atas={s.course_name.replace("Praktikum ", "").replace(/ \(.*/, "")} bawah={/\((.*)\)/.exec(s.course_name)?.[1]} />, s.time_range.replace(" WIB", ""), s.room, [s.asisten_name, s.partner_name].filter(Boolean).join(", ")] }))}
            />
          </Kartu>
        }
        kanan={
          <Kartu judul="Permintaan Tukar Jadwal" aksi={ajuan.length > 0 && <Lencana nada="merah">{ajuan.length} Baru</Lencana>}>
            {ajuan.length ? ajuan.map((t) => (
              <div key={t.swap_code} className="border-t border-garis-kartu py-4 first:border-0 first:pt-0 last:pb-0">
                <Orang nama={t.requester_name} sub={t.reason} />
                <div className="my-4 rounded-lg bg-latar p-3.5"><Rincian isi={[[`Jadwal ${t.requester_name.split(" ")[0]}`, t.from_shift_label], ["Jadwal Anda", t.to_shift_label]]} /></div>
                <div className="flex justify-end gap-2.5">{[false, true].map((ya) => <Tombol key={String(ya)} kecil jenis={ya ? "utama" : "bahaya"} sibuk={sibuk} onClick={() => jalan(async () => { await jawabTukar({ d, saya }, t, ya); await muat("tukar", "shift"); toast(ya ? "Tukar jadwal diterima" : "Permintaan ditolak"); })}>{ya ? "Terima" : "Tolak"}</Tombol>)}</div>
              </div>
            )) : <Kosong ikon="arrow_right_left">Tidak ada permintaan yang menunggu.</Kosong>}
          </Kartu>
        }
      />
      {cara === "kode" && (
        <Dialog judul="Masukkan Kode Akses" sub={kodeHabis({ d }) ? "Kode hari ini belum dibuat atau sudah kedaluwarsa. Minta Laboran membuat kode baru." : `Minta kode ke Laboran. Berlaku sampai ${d.kode[0]?.valid_until} hari ini.`} tutup={() => setCara(null)} kaki={<><Tombol onClick={() => setCara(null)}>Batal</Tombol><Tombol jenis="utama" sibuk={sibuk} onClick={() => kirim(kode)}>Check-In Sekarang</Tombol></>}>
          <Medan label="Kode Akses" wajib><Masukan ikon="key" autoFocus value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="ITLG-____" /></Medan>
        </Dialog>
      )}
      {cara === "qr" && (
        <Dialog judul="Pindai QR Laboran" sub="Pindai QR yang ditampilkan di meja Laboran. QR berganti tiap 60 detik." lebar={640} tutup={() => setCara(null)} kaki={<Tombol onClick={() => setCara("kode")}>Tidak bisa memindai? Masukkan Kode</Tombol>}>
          <Pemindai petunjuk="Arahkan kamera ke QR di layar Laboran" terima={(x) => { void kirim(x); return false; }} />
        </Dialog>
      )}
    </>
  );
}
