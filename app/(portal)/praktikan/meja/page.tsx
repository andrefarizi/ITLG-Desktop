"use client";

import { useState } from "react";
import { Denah } from "@/components/denah";
import { Dua, Info, Kartu, Kepala, Kosong, Lencana, Rincian, Tombol } from "@/components/dasar";
import { useAksi, Yakin } from "@/components/umpan";
import { lepasMeja, pilihMeja } from "@/lib/aksi/lab";
import { useData } from "@/lib/data";
import { course, jendelaSesi, presensiMilik, sesiBerjalan, spesifikasi } from "@/lib/hitung";
import { jam } from "@/lib/waktu";

export default function MejaKamu() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [pilih, setPilih] = useState<number | null>(null);
  const [yakin, setYakin] = useState(false);
  const milik = d.meja.find((m) => m.booked_by_user_id === saya.identifier);
  // Meja dipilih untuk sesi yang presensinya sudah diisi; bila belum ada, sesi terbaru.
  const sesi = sesiBerjalan(d);
  const s = sesi.find((x) => presensiMilik(d, x.course_id, x.meeting_number, saya.identifier)?.status === "hadir") ?? sesi[0];
  const jejak: [string, string?][] = [["Beranda", "/praktikan"], ["Meja Kamu"]];
  if (!s) return <><Kepala jejak={jejak} judul="Meja Praktikum" /><Kartu><Kosong ikon="desktop_device">Meja bisa dipilih saat sesi presensi sedang berlangsung.</Kosong></Kartu></>;
  const hadir = presensiMilik(d, s.course_id, s.meeting_number, saya.identifier)?.status === "hadir";
  const meja = d.meja.filter((m) => m.lab_name === s.lab_name);
  const diSini = milik?.lab_name === s.lab_name ? milik : undefined;
  const fokus = meja.find((m) => m.desk_number === (pilih ?? diSini?.desk_number));
  const punyaku = fokus && fokus.booked_by_user_id === saya.identifier;
  const sampai = `${jam(jendelaSesi(d, s).akhir)} WIB`;
  return (
    <>
      <Kepala jejak={jejak} kembali="/praktikan" judul={diSini ? "Meja Kamu" : "Pilih Meja Praktikum"} sub={`${s.lab_name} • ${course(d, s.course_id)?.name} • Pertemuan ${s.meeting_number}`} />
      {!hadir && <Info nada="kuning" ikon="qrcode">Isi presensi dulu sebelum memilih meja.</Info>}
      <Dua
        kiri={<Kartu judul="Denah Meja" sub={`${meja.filter((m) => m.status === "taken").length} / ${meja.length} terisi`} aksi={<Lencana>{meja.length} PC</Lencana>}><Denah meja={meja} dipilih={pilih} milikku={diSini?.desk_number} labelDipilih={diSini ? "Meja Kamu" : "Dipilih"} pilih={(m) => setPilih(m.desk_number)} /></Kartu>}
        kanan={
          fokus ? (
            <Kartu judul={`Meja ${fokus.desk_number} • ${fokus.pc_code}`} aksi={<Lencana nada={punyaku ? "hijau" : fokus.status === "available" ? "hijau" : fokus.status === "broken" ? "merah" : "abu"}>{punyaku ? "Sedang Dipakai" : { available: "Siap", broken: "Rusak", taken: "Terisi" }[fokus.status]}</Lencana>}>
              <Rincian isi={[...spesifikasi(fokus.spec), ["Laboratorium", fokus.lab_name], ["Dipakai sampai", sampai]]} />
              <div className="mt-5 grid gap-2.5">
                {punyaku ? (
                  <>
                    <Info>Meja {fokus.desk_number} milikmu sampai {sampai}. PC bermasalah? Pilih meja lain di denah atau laporkan kendala.</Info>
                    <Tombol penuh ikon="wrench_outline" href="/praktikan/laporan">Lapor Kendala</Tombol>
                    <Tombol penuh jenis="bahaya" onClick={() => setYakin(true)}>Akhiri Pemakaian Meja</Tombol>
                  </>
                ) : (
                  <Tombol penuh jenis="utama" ikon="check" disabled={fokus.status !== "available" || !hadir} sibuk={sibuk} onClick={() => jalan(async () => { await pilihMeja({ d, saya }, s, fokus.desk_number); await muat("meja"); setPilih(null); toast(`Meja ${fokus.desk_number} siap kamu pakai`); })}>{diSini ? `Pindah ke Meja ${fokus.desk_number}` : `Pilih Meja ${fokus.desk_number}`}</Tombol>
                )}
              </div>
            </Kartu>
          ) : <Kartu><Kosong ikon="gesture_tap_button">Klik salah satu meja di denah untuk melihat spesifikasinya.</Kosong></Kartu>
        }
      />
      {yakin && diSini && <Yakin judul="Akhiri Pemakaian Meja?" isi={`Meja ${diSini.desk_number} akan dikosongkan dan bisa dipilih praktikan lain. Pastikan berkas kamu sudah tersimpan.`} ya="Ya, Akhiri" sibuk={sibuk} tutup={() => setYakin(false)} lanjut={() => jalan(async () => { await lepasMeja(saya, diSini); await muat("meja"); setYakin(false); setPilih(null); toast("Meja dikosongkan"); })} />}
    </>
  );
}
