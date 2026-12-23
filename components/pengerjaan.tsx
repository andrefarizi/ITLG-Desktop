"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { menitDetik } from "@/lib/waktu";
import { Ikon, Info, Kartu, Lencana, Progres, Tombol, cx } from "./dasar";
import { Logo } from "./kerangka";
import { useAksi, Yakin } from "./umpan";

export type HasilKerja = { jawaban: Record<string, number>; detik: number; pelanggaran: number; otomatis: boolean };
type Simpanan = { mulai: number; jawaban: Record<string, number>; pelanggaran: number };
const MAKS = 3;
const TENGGANG = 2000;

/** Waktu mulai, jawaban, dan pelanggaran disimpan supaya tidak hilang saat halaman dimuat ulang. */
const baca = (k: string): Simpanan => {
  try {
    const x = JSON.parse(localStorage.getItem(k) ?? "null");
    if (x?.mulai) return x;
  } catch {}
  return { mulai: Date.now(), jawaban: {}, pelanggaran: 0 };
};

/** Mode ujian: tanpa sidebar dan Tanya Gyro. Keluar halaman 3x, jawaban langsung dikumpulkan. */
export function Pengerjaan({ kunci, nama, judul, sub, soal, menit, tutup, selesai, kumpul }: { kunci: string; nama: string; judul: string; sub: string; soal: { teks: string; opsi: string[] }[]; menit: number; tutup?: number; selesai: string; kumpul: (h: HasilKerja) => Promise<unknown> }) {
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [simpanan, setSimpanan] = useState<Simpanan>(() => baca(kunci));
  const [kini, setKini] = useState(() => Date.now());
  const [i, setI] = useState(0);
  const [yakin, setYakin] = useState(false);
  const [pamit, setPamit] = useState(false);
  const { mulai, jawaban, pelanggaran } = simpanan;
  const akhir = Math.min(mulai + menit * 60000, tutup ?? Infinity);
  const sisa = Math.max(0, Math.ceil((akhir - kini) / 1000));
  const habis = sisa === 0;
  const terkunci = habis || pelanggaran >= MAKS;
  const terjawab = Object.keys(jawaban).length;
  /** Boleh meninggalkan halaman tanpa dicatat: sudah terkunci, terkirim, atau sudah dikonfirmasi. */
  const bebas = useRef(false);
  useEffect(() => {
    bebas.current = terkunci;
  }, [terkunci]);

  useEffect(() => localStorage.setItem(kunci, JSON.stringify(simpanan)), [kunci, simpanan]);
  useEffect(() => {
    const t = setInterval(() => setKini(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const kirim = useCallback(
    () =>
      jalan(async () => {
        await kumpul({ jawaban, detik: Math.round((Math.min(Date.now(), akhir) - mulai) / 1000), pelanggaran, otomatis: pelanggaran >= MAKS });
        localStorage.removeItem(kunci);
        bebas.current = true;
        router.replace(selesai);
      }),
    [jalan, kumpul, jawaban, akhir, mulai, pelanggaran, kunci, router, selesai],
  );
  // Waktu habis atau batas pelanggaran tercapai: kumpulkan otomatis sekali; bila gagal, tombol tetap tersedia.
  const otomatis = useRef(false);
  useEffect(() => {
    if (!terkunci || otomatis.current) return;
    otomatis.current = true;
    void kirim();
  }, [terkunci, kirim]);

  useEffect(() => {
    let jeda: ReturnType<typeof setTimeout> | undefined;
    const keluar = () => {
      clearTimeout(jeda);
      jeda = setTimeout(() => {
        setSimpanan((s) => (s.pelanggaran < MAKS ? { ...s, pelanggaran: s.pelanggaran + 1 } : s));
        toast(`Kamu keluar dari halaman ${nama}. Keluar ${MAKS}x, jawaban langsung dikumpulkan.`, true);
      }, TENGGANG);
    };
    const kembali = () => clearTimeout(jeda);
    const lihat = () => (document.hidden ? keluar() : kembali());
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("blur", keluar);
    window.addEventListener("focus", kembali);
    document.addEventListener("visibilitychange", lihat);
    window.addEventListener("beforeunload", cegah);
    return () => {
      clearTimeout(jeda);
      window.removeEventListener("blur", keluar);
      window.removeEventListener("focus", kembali);
      document.removeEventListener("visibilitychange", lihat);
      window.removeEventListener("beforeunload", cegah);
    };
  }, [nama, toast]);

  // Tombol Kembali peramban ditahan dengan satu entri riwayat tambahan, lalu ditanyakan dulu seperti di mobile.
  const catatKeluar = useCallback(() => {
    const lama = baca(kunci);
    const baru = { ...lama, pelanggaran: Math.min(MAKS, lama.pelanggaran + 1) };
    localStorage.setItem(kunci, JSON.stringify(baru));
    setSimpanan(baru);
  }, [kunci]);
  const jalur = useRef("");
  useEffect(() => {
    jalur.current = window.location.pathname;
    if (!window.history.state?.ujian) window.history.pushState({ ujian: true }, "");
    // Peramban bisa melompati entri tambahan itu: sudah telanjur keluar tanpa ditanya, tetap dicatat.
    return () => {
      if (window.location.pathname !== jalur.current && !bebas.current) catatKeluar();
    };
  }, [catatKeluar]);
  useEffect(() => {
    const mundur = () => {
      if (window.history.state?.ujian || window.location.pathname !== jalur.current) return;
      // Tinggal dikirim: boleh keluar, jawaban tersimpan dan dikirim lagi saat halaman ini dibuka.
      if (terkunci && !sibuk) return router.replace(selesai);
      window.history.pushState({ ujian: true }, "");
      if (sibuk) return;
      setYakin(false);
      setPamit(true);
    };
    window.addEventListener("popstate", mundur);
    return () => window.removeEventListener("popstate", mundur);
  }, [terkunci, sibuk, router, selesai]);
  const terakhir = pelanggaran + 1 >= MAKS;

  const s = soal[i];
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 flex min-h-[72px] flex-wrap items-center gap-x-4 gap-y-2 border-b border-garis bg-white px-5 py-3 sm:px-8">
        <Logo />
        <div className="min-w-0 border-l border-garis pl-4"><h1 className="truncate text-base font-bold">{judul}</h1><p className="truncate text-xs text-redup">{sub}</p></div>
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <span className="flex h-9 items-center gap-2 rounded-lg bg-kuning-muda px-3.5 text-[13px] font-semibold text-kuning"><Ikon n="shield_check_outline" s={16} />Pengamanan {pelanggaran}/{MAKS}</span>
          <span role="timer" aria-label="Sisa waktu" className="flex h-9 items-center gap-2 rounded-lg bg-merah-muda px-3.5 text-base font-bold tabular-nums text-merah"><Ikon n="clock" s={17} />{menitDetik(sisa)}</span>
          <Lencana>Mode Ujian</Lencana>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1200px] items-start gap-6 px-5 py-8 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <Kartu>
          <div className="mb-2 flex justify-between text-[13px] font-semibold"><span className="text-utama">Soal {i + 1} dari {soal.length}</span><span className="text-redup">{Math.round(((i + 1) * 100) / soal.length)}%</span></div>
          <Progres nilai={((i + 1) * 100) / soal.length} />
          <fieldset disabled={terkunci} className="mt-5">
            <legend className="mb-4 text-lg font-bold leading-snug text-tinta">{s.teks}</legend>
            <div className="grid gap-3">
              {s.opsi.map((o, x) => {
                const pilih = jawaban[i] === x;
                return (
                  <label key={x} className={cx("flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-[15px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-biru", pilih ? "border-merah-garis bg-merah-muda text-merah" : "border-garis bg-white shadow-tombol hover:bg-lunak")}>
                    <input type="radio" name={`soal-${i}`} checked={pilih} onChange={() => setSimpanan((z) => ({ ...z, jawaban: { ...z.jawaban, [i]: x } }))} className="sr-only" />
                    <span className={cx("grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold", pilih ? "bg-utama text-white" : "bg-[#eef0f4]")}>{"ABCDEFGH"[x]}</span>{o}
                    {pilih && <Ikon n="circle_check" className="ml-auto" />}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-6 flex justify-between gap-3 border-t border-garis-kartu pt-5">
            <Tombol ikon="arrow_left" disabled={i === 0} onClick={() => setI(i - 1)}>Sebelumnya</Tombol>
            {i < soal.length - 1 ? <Tombol jenis="utama" ikonAkhir="arrow_right" onClick={() => setI(i + 1)}>Selanjutnya</Tombol> : <Tombol jenis="utama" ikon="send" sibuk={sibuk} onClick={() => setYakin(true)}>Kumpulkan {nama}</Tombol>}
          </div>
        </Kartu>
        <div className="grid gap-5">
          <Kartu judul="Navigasi Soal" aksi={<span className="text-xs text-redup">{terjawab} terjawab</span>}>
            <div className="grid grid-cols-5 gap-2.5">
              {soal.map((_, x) => <button key={x} type="button" aria-label={`Soal ${x + 1}${jawaban[x] === undefined ? ", belum dijawab" : ", terjawab"}`} aria-current={x === i} onClick={() => setI(x)} className={cx("h-11 rounded-lg text-sm font-bold", x === i ? "bg-utama text-white shadow-utama" : jawaban[x] !== undefined ? "bg-merah-muda text-merah" : "border border-garis bg-white shadow-tombol")}>{x + 1}</button>)}
            </div>
            <div className="mt-5"><Tombol penuh ikon="send" sibuk={sibuk} onClick={() => (terkunci ? kirim() : setYakin(true))}>Kumpulkan {nama}</Tombol></div>
          </Kartu>
          <Info nada="kuning" ikon="shield_check_outline">Pengamanan Aktif • Keluar {MAKS}x, jawaban langsung dikumpulkan.</Info>
        </div>
      </main>
      {yakin && !terkunci && <Yakin judul={`Kumpulkan ${nama} Sekarang?`} isi={terjawab === soal.length ? `Anda telah menjawab semua ${soal.length} soal. Yakin ingin mengakhiri dan mengumpulkan ${nama}?` : `Masih ada ${soal.length - terjawab} soal yang belum dijawab. Setelah dikumpulkan, jawaban tidak bisa diubah.`} ya="Ya, Kumpulkan" batal="Periksa Kembali" sibuk={sibuk} tutup={() => setYakin(false)} lanjut={kirim} />}
      {pamit && !terkunci && (
        <Yakin
          judul={`Keluar dari ${nama}?`}
          isi={terakhir ? `Ini pelanggaran ke-${MAKS}. Jika keluar, ${nama} langsung dikumpulkan.` : `Keluar dicatat sebagai pelanggaran (${pelanggaran + 1}/${MAKS}). Pelanggaran ke-${MAKS}, ${nama} langsung dikumpulkan. Waktu tetap berjalan.`}
          ya={terakhir ? "Selesaikan" : "Tetap Keluar"}
          batal="Lanjutkan"
          tutup={() => setPamit(false)}
          lanjut={() => {
            setPamit(false);
            catatKeluar();
            // Pada pelanggaran terakhir halaman tetap terbuka dan jawaban dikumpulkan otomatis.
            if (terakhir) return;
            bebas.current = true;
            router.replace(selesai);
          }}
        />
      )}
    </div>
  );
}
