"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { keluar } from "@/lib/aksi/akun";
import { bacaNotif } from "@/lib/aksi/dasar";
import { useData, useSesi } from "@/lib/data";
import { judulModul, judulTugas, pertemuanDari } from "@/lib/hitung";
import type { Peran } from "@/lib/jenis";
import { belumDibaca, MENU, NAMA_PERAN, notifSaya, tujuanNotif } from "@/lib/rute";
import { lalu } from "@/lib/waktu";
import { Avatar, Ikon, Kosong, KotakIkon, Tombol, cx } from "./dasar";
import { LaciGyro } from "./gyro";
import { useAksi, Yakin } from "./umpan";

export const Logo = ({ putih, besar }: { putih?: boolean; besar?: boolean }) => (
  <span className="flex items-center gap-2.5">
    <Image src={putih ? "/img/logo-putih.svg" : "/img/logo.svg"} alt="" width={besar ? 46 : 33} height={besar ? 42 : 30} loading="eager" />
    <span className={cx("leading-tight", putih ? "text-white" : "text-tinta")}>
      <span className={cx("block font-extrabold italic", besar ? "text-xl" : "text-base")}>ITLG</span>
      <span className={besar ? "block text-lg" : "block text-[13px]"}>Web</span>
    </span>
  </span>
);

const Tengah = ({ children }: { children: ReactNode }) => <div className="grid min-h-dvh place-items-center p-6 text-center">{children}</div>;

/** Penjaga peran sekaligus kerangka sidebar dan header. Data tetap dijaga RLS di server. */
export function Kerangka({ children }: { children: ReactNode }) {
  const peran = usePathname().split("/")[1] as Peran;
  const { saya, d, galat, muat } = useSesi();
  const router = useRouter();
  const { jalan, sibuk } = useAksi();
  useEffect(() => {
    if (saya === null) router.replace("/masuk");
    else if (saya && saya.role !== peran) router.replace(`/${saya.role}`);
  }, [saya, peran, router]);

  if (galat && !d) {
    return (
      <Tengah>
        <div className="grid justify-items-center gap-4"><KotakIkon n="triangle_alert" s={52} /><p>{galat}</p><Tombol jenis="utama" sibuk={sibuk} onClick={() => jalan(() => muat())}>Coba Lagi</Tombol></div>
      </Tengah>
    );
  }
  if (!saya || saya.role !== peran || !d) return <Tengah><p role="status" className="animate-pulse font-semibold text-redup">Memuat ITLG Web…</p></Tengah>;
  return <Isi peran={peran}>{children}</Isi>;
}

function Isi({ peran, children }: { peran: Peran; children: ReactNode }) {
  const jalur = usePathname();
  const [menu, setMenu] = useState(false);
  const [gyro, setGyro] = useState(false);
  const { d } = useData();
  // Mode ujian: tanpa sidebar dan tanpa Tanya Gyro.
  if (jalur.endsWith("/kerjakan")) return children;

  const cocok = (a: string) => jalur === a || jalur.startsWith(a + "/");
  const aktif = MENU[peran].findIndex(([, , a, lain], i) => (i === 0 ? jalur === a : cocok(a)) || lain?.some(cocok));
  return (
    <div className="flex min-h-dvh">
      {menu && <button type="button" aria-label="Tutup menu" onClick={() => setMenu(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />}
      <aside className={cx("fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-garis bg-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 print:hidden", !menu && "-translate-x-full")}>
        <Link href={`/${peran}`} className="px-6 pb-5 pt-5" aria-label="ITLG Web, ke beranda"><Logo /></Link>
        <p className="px-7 pb-2 text-[11px] font-semibold uppercase tracking-wider text-redup">Menu Utama</p>
        <nav className="grid gap-1 px-4" aria-label="Menu utama">
          {MENU[peran].map(([nama, ikon, a], i) => (
            <Link key={a} href={a} onClick={() => setMenu(false)} aria-current={i === aktif ? "page" : undefined} className={cx("flex h-[46px] items-center gap-3 rounded-[10px] px-3.5 text-sm", i === aktif ? "bg-utama font-semibold text-white shadow-utama" : "font-medium text-teks hover:bg-latar")}>
              <Ikon n={ikon} s={18} />{nama}
            </Link>
          ))}
        </nav>
        <div className="mt-auto p-4">
          <div className="rounded-xl border border-garis bg-lunak p-3.5 shadow-tombol">
            <p className="flex items-center gap-2 whitespace-nowrap text-[11.5px] font-bold text-tinta"><Ikon n="calendar" s={14} className="text-utama" />{d.courses[0]?.semester ?? "Semester berjalan"}</p>
            <p className="mt-1 text-xs text-redup">Fasilkom-TI USU</p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-garis bg-white px-4 sm:px-8 print:hidden">
          <button type="button" aria-label="Buka menu" onClick={() => setMenu(true)} className="grid size-10 place-items-center rounded-lg border border-garis lg:hidden"><Ikon n="table" /></button>
          <Pencarian />
          <div className="ml-auto flex items-center gap-3">
            <button type="button" onClick={() => setGyro(true)} className="flex h-10 items-center gap-1.5 rounded-3xl border border-garis bg-white pl-2.5 pr-4 text-sm font-bold text-tinta shadow-tombol hover:bg-lunak">
              <Image src="/img/gyro-kepala.webp" alt="" width={34} height={34} /><span className="hidden sm:inline">Tanya Gyro</span>
            </button>
            <Lonceng />
            <span className="hidden h-6 w-px bg-garis sm:block" />
            <Akun />
          </div>
        </header>
        <main className="mx-auto grid w-full max-w-[1192px] flex-1 content-start gap-6 px-4 py-7 sm:px-8">{children}</main>
      </div>
      {gyro && <LaciGyro tutup={() => setGyro(false)} />}
    </div>
  );
}

/** Tutup panel saat klik di luar atau tekan Escape. */
function useTutupLuar(buka: boolean, tutup: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!buka) return;
    const klik = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && tutup();
    const tekan = (e: KeyboardEvent) => e.key === "Escape" && tutup();
    document.addEventListener("mousedown", klik);
    document.addEventListener("keydown", tekan);
    return () => {
      document.removeEventListener("mousedown", klik);
      document.removeEventListener("keydown", tekan);
    };
  });
  return ref;
}

const PANEL = "anim-masuk absolute right-0 top-[calc(100%+10px)] z-30 overflow-hidden rounded-xl border border-garis bg-white shadow-panel";

function Pencarian() {
  const { d, saya } = useData();
  const [q, setQ] = useState("");
  const [buka, setBuka] = useState(false);
  const ref = useTutupLuar(buka, () => setBuka(false));
  const cari = q.trim().toLowerCase();
  const hasil: [string, string, string, string][] = [];
  if (cari.length >= 2) {
    const dasar = saya.role === "praktikan" || saya.role === "aslab" ? `/${saya.role}/praktikum` : null;
    for (const c of d.courses) {
      const ke = dasar ? `${dasar}/${c.id}` : saya.role === "dosen" ? `/dosen/validasi?p=${c.id}` : null;
      if (ke && c.name.toLowerCase().includes(cari)) hasil.push([c.name, c.code, "book_open", ke]);
      if (dasar) {
        for (const m of pertemuanDari(d, c.id)) {
          const tugas = judulTugas(c, m);
          const cocok = [judulModul(m), tugas, m.materi_title].find((x) => x.toLowerCase().includes(cari));
          if (cocok) hasil.push([cocok, `${c.name} • Pertemuan ${m.meeting_number}`, cocok === tugas ? "clipboard" : "file", `${dasar}/${c.id}/${m.meeting_number}`]);
        }
      }
    }
    if (saya.role === "praktikan") d.pengumuman.filter((p) => `${p.title} ${p.body}`.toLowerCase().includes(cari)).forEach((p) => hasil.push([p.title, p.tag, "bullhorn_outline", "/praktikan/pengumuman"]));
    if (saya.role === "laboran") {
      d.tiket.filter((t) => `${t.ticket_code} ${t.title} ${t.lab_name}`.toLowerCase().includes(cari)).forEach((t) => hasil.push([t.title, `${t.ticket_code} • ${t.lab_name}`, "ticket", `/laboran/perbaikan/${t.ticket_code.slice(1)}`]));
      d.labs.filter((l) => l.name.toLowerCase().includes(cari)).forEach((l) => hasil.push([l.name, l.building_floor, "door", "/laboran/inventaris"]));
    }
  }
  const contoh = { praktikan: "Cari praktikum, tugas, atau pengumuman...", aslab: "Cari praktikum, modul, atau tugas...", laboran: "Cari laporan atau laboratorium...", dosen: "Cari praktikum..." }[saya.role];
  return (
    <div ref={ref} className="relative hidden w-full max-w-[400px] md:block">
      <Ikon n="search" s={17} className="absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-redup" />
      <input
        type="search"
        value={q}
        placeholder={contoh}
        aria-label={contoh}
        onFocus={() => setBuka(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setBuka(true);
        }}
        className="h-10 w-full rounded-lg border border-garis bg-lunak pl-10 pr-3 text-sm shadow-cekung placeholder:text-[#9aa2af]"
      />
      {buka && cari.length >= 2 && (
        <div className={cx(PANEL, "left-0 max-h-96 overflow-y-auto p-2")}>
          {hasil.slice(0, 8).map(([j, s, i, ke]) => (
            <Link key={ke + j} href={ke} onClick={() => { setBuka(false); setQ(""); }} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-latar">
              <KotakIkon n={i} s={34} /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-tinta">{j}</span><span className="block truncate text-xs text-redup">{s}</span></span>
            </Link>
          ))}
          {!hasil.length && <p className="p-4 text-center text-sm text-redup">Tidak ada hasil untuk “{q}”.</p>}
        </div>
      )}
    </div>
  );
}

function Lonceng() {
  const { d, saya, muat } = useData();
  const [buka, setBuka] = useState(false);
  const ref = useTutupLuar(buka, () => setBuka(false));
  const { jalan } = useAksi();
  const baru = belumDibaca(d, saya);
  const idBaru = new Set(baru.map((n) => n.id));
  const isi = notifSaya(d, saya).slice(0, 6);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Notifikasi, ${baru.length} belum dibaca`} aria-expanded={buka} onClick={() => setBuka(!buka)} className="relative grid size-10 place-items-center rounded-lg border border-garis bg-white shadow-tombol hover:bg-lunak">
        <Ikon n="bell" s={18} />
        {baru.length > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-merah ring-2 ring-white" />}
      </button>
      {buka && (
        <div className={cx(PANEL, "w-[min(380px,calc(100vw-32px))]")}>
          <div className="flex items-center justify-between px-4 py-3.5"><p className="font-bold text-tinta">Notifikasi</p><span className="text-xs text-redup">{baru.length} belum dibaca</span></div>
          <div className="max-h-[380px] overflow-y-auto">
            {isi.length ? isi.map((n) => (
              <Link
                key={n.id}
                href={tujuanNotif(n, saya.role)}
                onClick={() => {
                  setBuka(false);
                  if (idBaru.has(n.id)) void jalan(async () => { await bacaNotif({ d, saya }, [n.id]); await muat("dibaca"); });
                }}
                className={cx("flex gap-3 border-t border-garis-kartu px-4 py-3 hover:bg-latar", idBaru.has(n.id) && "bg-merah-muda/40")}
              >
                <KotakIkon n={n.icon} s={34} nada={n.important ? "merah" : "biru"} />
                <span className="min-w-0"><span className="block text-[13px] font-semibold text-tinta">{n.title}</span><span className="line-clamp-2 text-xs text-redup">{n.body}</span><span className="text-[11px] font-medium text-utama">{lalu(n.created_at)}</span></span>
              </Link>
            )) : <Kosong ikon="bell">Belum ada notifikasi.</Kosong>}
          </div>
          <Link href={`/${saya.role}/notifikasi`} onClick={() => setBuka(false)} className="block border-t border-garis py-3 text-center text-[13px] font-semibold text-utama hover:bg-latar">Lihat Semua</Link>
        </div>
      )}
    </div>
  );
}

/** Dialog keluar dipakai di header dan halaman Profil. */
export function DialogKeluar({ tutup }: { tutup: () => void }) {
  const { jalan, sibuk } = useAksi();
  const router = useRouter();
  return (
    <Yakin
      judul="Keluar dari Akun ITLG Web?"
      isi="Kamu perlu masuk lagi dengan NIM/NIP dan kata sandi untuk memakai aplikasi."
      ya="Ya, Keluar"
      ikon="sign_out"
      sibuk={sibuk}
      tutup={tutup}
      lanjut={() => jalan(async () => { await keluar(); router.replace("/masuk"); })}
    />
  );
}

function Akun() {
  const { saya } = useData();
  const [buka, setBuka] = useState(false);
  const [yakin, setYakin] = useState(false);
  const ref = useTutupLuar(buka, () => setBuka(false));
  const nama = saya.full_name.replace(/,.*$/, "").replace(/\bEng\.\s*/, "").split(" ").slice(0, 3).join(" ");
  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] font-medium hover:bg-latar";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="Menu akun" aria-expanded={buka} onClick={() => setBuka(!buka)} className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-latar">
        <Avatar nama={saya.full_name} foto={saya.avatar_url} />
        <span className="hidden text-left xl:block"><span className="block text-[13px] font-bold leading-tight text-tinta">{nama}</span><span className="block text-xs text-redup">{NAMA_PERAN[saya.role]}</span></span>
        <Ikon n="chevron_down" s={14} className="hidden text-redup sm:block" />
      </button>
      {buka && (
        <div className={cx(PANEL, "w-60 py-1.5")}>
          <Link href={`/${saya.role}/profil`} onClick={() => setBuka(false)} className={item}><Ikon n="person" s={16} />Profil Saya</Link>
          <Link href={`/${saya.role}/profil/kata-sandi`} onClick={() => setBuka(false)} className={item}><Ikon n="lock_on" s={16} />Ubah Kata Sandi</Link>
          <button type="button" onClick={() => { setBuka(false); setYakin(true); }} className={cx(item, "border-t border-garis text-merah")}><Ikon n="sign_out" s={16} />Keluar dari Akun</button>
        </div>
      )}
      {yakin && <DialogKeluar tutup={() => setYakin(false)} />}
    </div>
  );
}
