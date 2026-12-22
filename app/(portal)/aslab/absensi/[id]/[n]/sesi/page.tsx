"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Durasi } from "@/components/durasi";
import { Baris, Dua, Info, Kartu, Kepala, Kosong, Lencana, Progres, Rincian, Tombol } from "@/components/dasar";
import { GambarQr } from "@/components/qr";
import { Dialog, Yakin, useAksi } from "@/components/umpan";
import { MASA_QR, putarQr, tutupSesi } from "@/lib/aksi/presensi";
import { akhirPresensi, judulModul, pesertaDari, presensiPertemuan, sesiUntuk } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { jam, menitDetik } from "@/lib/waktu";

export default function SesiAktif() {
  const { d, saya, muat, c, m } = usePertemuan();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [kini, setKini] = useState(() => Date.now());
  const [akhiri, setAkhiri] = useState(false);
  const [besar, setBesar] = useState(false);
  const memutar = useRef(false);
  const n = m.meeting_number;
  const ke = `/aslab/absensi/${c.id}`;
  const s = sesiUntuk(d, c.id, n);
  // 30 detik terakhir adalah masa tenggang untuk QR yang baru saja dipindai.
  const sisa = s?.qr_expires_at ? Math.max(0, Math.round((+new Date(s.qr_expires_at) - 30_000 - kini) / 1000)) : 0;
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!s?.allow_qr || sisa > 0 || memutar.current) return;
    memutar.current = true;
    putarQr(s)
      .then(() => muat("sesi"))
      .catch((e) => console.error("[ITLG]", e))
      .finally(() => setTimeout(() => (memutar.current = false), 3000));
  }, [s, sisa, muat]);
  const kepala = <Kepala jejak={[["Absensi", "/aslab/absensi"], [c.name, ke], ["Sesi Presensi"]]} kembali={ke} judul={`Presensi Pertemuan ${n}`} lencana={s ? <Lencana nada="hijau" titik>Sesi Berlangsung • <Durasi sejak={s.started_at} /></Lencana> : <Lencana>Sesi Ditutup</Lencana>} sub={`${c.name} • ${judulModul(m)}`} aksi={s && <Tombol jenis="bahaya" onClick={() => setAkhiri(true)}>Akhiri Sesi</Tombol>} />;
  if (!s) return <>{kepala}<Kartu><Kosong ikon="qrcode">Sesi presensi pertemuan ini tidak sedang dibuka.<div className="mt-4 flex justify-center gap-3"><Tombol href={`${ke}/${n}`}>Lihat Rekap</Tombol><Tombol jenis="utama" href={`${ke}/${n}/buat`}>Buat Sesi</Tombol></div></Kosong></Kartu></>;
  const catat = presensiPertemuan(d, c.id, n).sort((a, b) => +new Date(b.recorded_at) - +new Date(a.recorded_at));
  const hadir = catat.filter((p) => p.status === "hadir");
  const peserta = Math.max(pesertaDari(d, c.id).size, catat.length);
  const persen = peserta ? Math.round((hadir.length * 100) / peserta) : 0;
  const habis = akhirPresensi(s) <= kini;
  return (
    <>
      {kepala}
      <Dua
        kiri={
          <Kartu judul="QR Code Presensi" aksi={s.allow_qr && <Tombol kecil ikon="eye" onClick={() => setBesar(true)}>Layar Penuh</Tombol>}>
            {s.allow_qr && s.qr_token ? (
              <div className="grid justify-items-center gap-5 py-2">
                <GambarQr isi={s.qr_token} s={300} />
                <p className="text-center text-[13px] text-redup">Diperbarui otomatis dalam<br /><b className="text-2xl tabular-nums text-utama">{menitDetik(sisa)}</b></p>
                <div className="w-full max-w-md"><Progres nilai={(sisa * 100_000) / MASA_QR} /></div>
                <Info ikon="shield_check_outline">Kode lama langsung hangus sehingga tangkapan layar tidak dapat dipakai untuk presensi. Biarkan halaman ini tetap terbuka.</Info>
              </div>
            ) : <Kosong ikon="location">QR dimatikan. Praktikan presensi lewat Tombol Hadir di dalam radius lab.</Kosong>}
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Detail Sesi">
              <Rincian isi={[["Laboratorium", s.lab_name], ["Dibuka", `${jam(s.started_at)} WIB oleh ${s.started_by}`], ["Batas presensi", `${jam(akhirPresensi(s))} WIB`], ["Radius", `${s.radius_m} meter`], ["Verifikasi", [s.allow_qr && "QR", s.allow_button && "Tombol + Lokasi", s.require_signature && "Tanda tangan"].filter(Boolean).join(", ")]]} />
              {habis && <div className="mt-4"><Info nada="kuning" ikon="clock">Batas waktu presensi sudah lewat. Praktikan yang terlambat bisa diubah manual di rekap.</Info></div>}
            </Kartu>
            <Kartu judul="Kehadiran Praktikan" aksi={<b className="text-utama">{hadir.length} hadir</b>}>
              <div className="mb-4 grid gap-2"><p className="flex justify-between text-[13px]"><span className="text-redup">Rasio kehadiran</span><b className="text-tinta">{persen}%</b></p><Progres nilai={persen} /></div>
              {hadir.slice(0, 6).map((p) => <Baris key={p.user_identifier} ikon="check" nada="hijau" judul={p.user_name} sub={`${p.user_identifier} • ${jam(p.recorded_at)} WIB`} />)}
              {!hadir.length && <p className="text-[13px] text-redup">Belum ada praktikan yang presensi.</p>}
              <div className="mt-4"><Tombol penuh href={`${ke}/${n}`}>Lihat Semua ({catat.length})</Tombol></div>
            </Kartu>
          </>
        }
      />
      {besar && s.qr_token && (
        <Dialog judul={`Presensi ${c.name}`} sub={`Pertemuan ${n} • ${s.lab_name}`} lebar={640} tutup={() => setBesar(false)}>
          <div className="grid justify-items-center gap-4"><GambarQr isi={s.qr_token} s={500} /><p className="text-[15px]">Berganti dalam <b className="tabular-nums text-utama">{menitDetik(sisa)}</b></p></div>
        </Dialog>
      )}
      {akhiri && (
        <Yakin
          judul="Akhiri Sesi Presensi?"
          ikon="clock"
          isi="Praktikan tidak bisa presensi lagi dan meja yang masih ditempati akan dikosongkan."
          ya="Akhiri Sesi"
          sibuk={sibuk}
          tutup={() => setAkhiri(false)}
          lanjut={() => jalan(async () => { await tutupSesi({ d, saya }, s); await muat("sesi", "meja"); toast("Sesi presensi diakhiri"); router.push(`${ke}/${n}`); })}
        />
      )}
    </>
  );
}
