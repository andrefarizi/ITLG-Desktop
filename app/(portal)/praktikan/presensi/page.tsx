"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, KotakIkon, Langkah, Lencana, Rincian, Tombol } from "@/components/dasar";
import { Centang } from "@/components/formulir";
import { PetaArea } from "@/components/peta";
import { Pemindai } from "@/components/qr";
import { KanvasTtd } from "@/components/ttd";
import { Berhasil, useAksi } from "@/components/umpan";
import { cekQr, kirimPresensi } from "@/lib/aksi/presensi";
import { useData } from "@/lib/data";
import { akhirPresensi, course, jarakMeter, jendelaSesi, presensiMilik, sesiAktif, sesiBerjalan } from "@/lib/hitung";
import type { Sesi } from "@/lib/jenis";
import { hariTanggal, jam, menitDetik } from "@/lib/waktu";

type Posisi = { lat: number; lng: number; akurasi: number; jarak: number; pukul: string };
/** Cara verifikasi beserta sesi yang diverifikasi, supaya presensi tidak terkirim ke sesi lain yang juga terbuka. */
type Cara = { sesi: Sesi } & ({ method: "qr" } | { method: "location"; lat: number; lng: number; jarak: number });
const AKURASI_MAKS = 100;

export default function IsiPresensi() {
  const { d, saya, muat } = useData();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [layar, setLayar] = useState<"pilih" | "qr" | "tombol" | "ttd">("pilih");
  const [dipilih, setDipilih] = useState<string | null>(null);
  const [cara, setCara] = useState<Cara | null>(null);
  const [setuju, setSetuju] = useState(false);
  const [ada, setAda] = useState(false);
  const [selesai, setSelesai] = useState<string | null>(null);
  const [kini, setKini] = useState(() => Date.now());
  const kanvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const terbuka = sesiBerjalan(d);
  const s = sesiAktif(d).find((x) => x.id === dipilih) ?? terbuka[0];
  const c = s && course(d, s.course_id);
  const hadir = s && presensiMilik(d, s.course_id, s.meeting_number, saya.identifier)?.status === "hadir";
  const jejak: [string, string?][] = [["Absensi", "/praktikan/absensi"], ["Isi Presensi"]];

  if (selesai && s && c) {
    return (
      <>
        <Kepala jejak={jejak} judul="Presensi Praktikum" />
        <Berhasil judul="Presensi Tercatat" isi={`Kehadiran anda pada Praktikum ${c.name} Pertemuan ${s.meeting_number}, ${selesai} berhasil dicatat${s.require_signature ? " beserta tanda tangan" : ""}.`} tutup={() => router.push("/praktikan")} aksi={<><Tombol href="/praktikan">Kembali ke Beranda</Tombol><Tombol jenis="utama" ikon="desktop_device" href="/praktikan/meja">Pilih Meja Praktikum</Tombol></>} />
      </>
    );
  }
  if (!s || !c) return <><Kepala jejak={jejak} judul="Isi Presensi" /><Kartu><Kosong ikon="qrcode">Belum ada sesi presensi yang dibuka asisten.</Kosong></Kartu></>;
  if (hadir) return <><Kepala jejak={jejak} judul="Isi Presensi" /><Kartu><Kosong ikon="circle_check"><p className="mb-4">Kamu sudah tercatat hadir di {c.name} Pertemuan {s.meeting_number}.</p><Tombol jenis="utama" href="/praktikan/meja">Pilih Meja Praktikum</Tombol></Kosong></Kartu></>;

  const sisa = Math.floor((akhirPresensi(s) - kini) / 1000);
  const kirim = (k: Cara, ttd: boolean) =>
    jalan(async () => {
      const blob = ttd ? await new Promise<Blob | null>((ok) => kanvas.current?.toBlob(ok, "image/png")) : null;
      if (ttd && !blob) throw new Error("Tanda tangan gagal diproses. Coba tanda tangan ulang.");
      await kirimPresensi({ d, saya }, k.sesi, k, blob);
      setSelesai(`${hariTanggal()} pukul ${jam()} WIB`);
      await muat("presensi");
    });
  const terverifikasi = (k: Cara) => {
    setDipilih(k.sesi.id);
    // Sesi yang dipindai bisa berbeda dari yang tampil; bila sudah hadir, halaman cukup memberi tahu.
    if (presensiMilik(d, k.sesi.course_id, k.sesi.meeting_number, saya.identifier)?.status === "hadir") return;
    setCara(k);
    if (k.sesi.require_signature) setLayar("ttd");
    else void kirim(k, false);
  };
  const metode = [
    { v: "qr" as const, on: s.allow_qr, ikon: "qrcode", judul: "Pindai QR Code", isi: "Arahkan kamera ke QR dinamis yang ditampilkan asisten di layar lab.", syarat: "Butuh kamera" },
    { v: "tombol" as const, on: s.allow_button, ikon: "gesture_tap_button", judul: "Tombol Hadir", isi: "Tanpa kamera. Tekan tombol hadir, lokasi anda dicek berada di area lab.", syarat: "Butuh lokasi (GPS)" },
  ];
  const judul = { pilih: "Pilih Cara Verifikasi", qr: "Presensi Praktikum", tombol: "Tombol Hadir", ttd: "Tanda Tangan" }[layar];
  const sub = { pilih: `Setelah verifikasi berhasil, ${s.require_signature ? "anda diminta tanda tangan lalu " : ""}presensi dikirim.`, qr: "Pindai QR Code dinamis yang ditampilkan asisten di layar lab", tombol: "Pastikan anda berada di area laboratorium, lalu tekan Saya Hadir", ttd: "Bubuhkan tanda tangan sebagai bukti kehadiran anda" }[layar];

  return (
    <>
      <Kepala jejak={jejak} judul={judul} sub={sub} aksi={layar !== "pilih" && <Tombol ikon="arrow_left" onClick={() => { setLayar("pilih"); setCara(null); }}>Ganti Cara</Tombol>} />
      <Langkah isi={s.require_signature ? ["Verifikasi", "Tanda Tangan", "Selesai"] : ["Verifikasi", "Selesai"]} kini={layar === "ttd" ? 1 : 0} />
      {terbuka.length > 1 && layar === "pilih" && (
        <div className="flex flex-wrap gap-2.5">{terbuka.map((x) => <Tombol key={x.id} kecil jenis={x.id === s.id ? "utama" : "biasa"} onClick={() => setDipilih(x.id)}>{course(d, x.course_id)?.name} • P{x.meeting_number}</Tombol>)}</div>
      )}
      {sisa <= 0 && <Info nada="merah" ikon="clock">Waktu presensi sudah habis. Hubungi asisten bila kamu hadir, atau ajukan izin.</Info>}
      <Dua
        kiri={
          layar === "pilih" ? (
            <div className="grid gap-5 md:grid-cols-2">
              {metode.map((x) => (
                <Kartu key={x.v}>
                  <div className="mb-4 flex justify-between"><KotakIkon n={x.ikon} nada={x.on ? "merah" : "abu"} s={48} />{!x.on && <Lencana>Tidak Aktif</Lencana>}</div>
                  <h2 className="text-[17px] font-bold">{x.judul}</h2>
                  <p className="mt-1.5 text-[13px] text-redup">{x.isi}</p>
                  <p className="mb-5 mt-3"><Lencana nada="biru">{x.syarat}</Lencana></p>
                  <Tombol penuh jenis={x.v === "qr" ? "utama" : "biasa"} disabled={!x.on || sisa <= 0} onClick={() => setLayar(x.v)}>{x.v === "qr" ? "Pindai QR Code" : "Gunakan Tombol Hadir"}</Tombol>
                </Kartu>
              ))}
            </div>
          ) : layar === "qr" ? (
            <Kartu>
              <Pemindai
                petunjuk="Arahkan kamera ke QR Code di layar asisten"
                terima={(isi) => {
                  try {
                    terverifikasi({ sesi: cekQr({ d, saya }, isi), method: "qr" });
                    return true;
                  } catch (e) {
                    // Token di web ini bisa tertinggal dari QR yang baru berganti.
                    void muat("sesi").catch(() => {});
                    toast((e as Error).message, true);
                    return false;
                  }
                }}
              />
              <p className="mt-4 text-[13px] text-redup">QR diperbarui tiap 5 menit dan hanya berlaku pada sesi yang sedang berjalan.</p>
            </Kartu>
          ) : layar === "tombol" ? (
            <Lokasi key={s.id} s={s} sibuk={sibuk} lanjut={(p) => terverifikasi({ sesi: s, method: "location", lat: p.lat, lng: p.lng, jarak: p.jarak })} />
          ) : (
            <Kartu judul="Tanda Tangan">
              <KanvasTtd kanvas={kanvas} isi={ada} ubah={setAda} />
              <div className="my-5"><Centang nilai={setuju} ubah={setSetuju}>Saya menyatakan benar hadir pada pertemuan ini.</Centang></div>
              <div className="flex justify-end"><Tombol jenis="utama" ikon="send" disabled={!ada || !setuju || !cara} sibuk={sibuk} onClick={() => cara && kirim(cara, true)}>Kirim Presensi</Tombol></div>
            </Kartu>
          )
        }
        kanan={
          <>
            <Kartu judul="Sesi Presensi" aksi={<Lencana nada="hijau" titik>Berlangsung</Lencana>}>
              <p className="font-bold text-tinta">Praktikum {c.name}</p>
              <p className="mb-4 text-[13px] text-redup">Pertemuan {s.meeting_number} • {c.code}</p>
              <Rincian isi={[["Sesi berakhir", `${jam(jendelaSesi(d, s).akhir)} WIB`], ["Ruangan", s.lab_name], ["Asisten", s.started_by], ["Sisa waktu presensi", <span key="s" className="tabular-nums text-merah">{menitDetik(Math.max(0, sisa))}</span>]]} />
            </Kartu>
            {layar === "ttd" && cara && <Info nada="hijau" ikon="circle_check">Verifikasi berhasil{cara.method === "location" ? `. Jarakmu ${Math.round(cara.jarak)} meter dari titik presensi.` : " melalui QR."}</Info>}
            <Tombol href={`/praktikan/absensi/izin?p=${c.id}&n=${s.meeting_number}`}>Tidak dapat hadir? Ajukan Izin</Tombol>
          </>
        }
      />
    </>
  );
}

function Lokasi({ s, sibuk, lanjut }: { s: Sesi; sibuk: boolean; lanjut: (p: Posisi) => void }) {
  const [p, setP] = useState<Posisi | null>(null);
  const [galat, setGalat] = useState("");
  const [cari, setCari] = useState(true);
  const baca = useCallback(() => {
    navigator.geolocation?.getCurrentPosition(
      ({ coords: k }) => {
        setP({ lat: k.latitude, lng: k.longitude, akurasi: k.accuracy, jarak: jarakMeter(k.latitude, k.longitude, s.lat, s.lng), pukul: jam() });
        setGalat("");
        setCari(false);
      },
      () => {
        setGalat("Lokasi tidak dapat dibaca. Izinkan akses lokasi di peramban, atau gunakan Pindai QR.");
        setCari(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }, [s.lat, s.lng]);
  useEffect(() => {
    baca();
  }, [baca]);
  const kabur = p !== null && p.akurasi > AKURASI_MAKS;
  const dalam = p !== null && !kabur && p.jarak <= s.radius_m;
  return (
    <Kartu judul="Verifikasi Lokasi" aksi={<>{p && <Lencana nada={dalam ? "hijau" : "merah"}>{kabur ? "Akurasi Rendah" : dalam ? "Di Dalam Area" : "Di Luar Area"}</Lencana>}<Tombol kecil ikon="arrow_cycle" sibuk={cari} onClick={() => { setCari(true); baca(); }}>Perbarui Lokasi</Tombol></>}>
      <div className="grid gap-5">
        <PetaArea nama={s.lab_name} radius={s.radius_m} jarak={p?.jarak} />
        {galat && <Info nada="merah" ikon="triangle_alert">{galat}</Info>}
        {kabur && <Info nada="kuning" ikon="crosshairs_gps">Akurasi lokasi {Math.round(p.akurasi)} meter, terlalu rendah untuk presensi (maksimal {AKURASI_MAKS} meter). Laptop tanpa GPS sering seperti ini; gunakan Pindai QR atau ponsel.</Info>}
        {p && !kabur && !dalam && <Info nada="merah" ikon="location">Anda di luar area lab. Mendekat ke {s.lab_name} (kurang dari {s.radius_m} m), lalu perbarui lokasi.</Info>}
        <Rincian isi={[["Koordinat", p ? `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}` : "–"], ["Jarak dari Lab", p ? (p.jarak >= 1000 ? `${(p.jarak / 1000).toFixed(1).replace(".", ",")} km` : `${Math.round(p.jarak)} meter`) : "–"], ["Akurasi", p ? `± ${Math.round(p.akurasi)} meter` : "–"], ["Diperbarui", p ? `${p.pukul} WIB` : cari ? "Mencari lokasi…" : "–"]]} />
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-redup">Waktu dan lokasi anda dicatat saat tombol ditekan.</span><Tombol jenis="utama" ikon="check" disabled={!dalam} sibuk={sibuk} onClick={() => p && lanjut(p)}>Saya Hadir</Tombol></div>
      </div>
    </Kartu>
  );
}
