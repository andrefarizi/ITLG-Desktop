"use client";

import Link from "next/link";
import { useState } from "react";
import { Kartu, Kepala, Kosong, KotakIkon, Tombol, cx } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { bacaNotif } from "@/lib/aksi/dasar";
import { useData } from "@/lib/data";
import type { Notifikasi } from "@/lib/jenis";
import { belumDibaca, notifSaya, tujuanNotif } from "@/lib/rute";
import { isoTanggal, lalu } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function HalamanNotifikasi() {
  const kini = useKini();
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [tab, setTab] = useState<"semua" | "belum" | "penting">("semua");
  const baru = new Set(belumDibaca(d, saya).map((n) => n.id));
  const isi = notifSaya(d, saya).filter((n) => (tab === "belum" ? baru.has(n.id) : tab === "penting" ? n.important : true));
  const kelompok = new Map<string, Notifikasi[]>();
  for (const n of isi) {
    const hari = isoTanggal(n.created_at);
    const k = hari === isoTanggal() ? "Hari Ini" : hari === isoTanggal(kini - 86400000) ? "Kemarin" : "Sebelumnya";
    kelompok.set(k, [...(kelompok.get(k) ?? []), n]);
  }
  const baca = (id: string[]) => jalan(async () => { await bacaNotif({ d, saya }, id); await muat("dibaca"); });
  return (
    <>
      <Kepala
        jejak={[["Beranda", `/${saya.role}`], ["Notifikasi"]]}
        judul="Notifikasi"
        sub={`${baru.size} belum dibaca`}
        aksi={<Tombol ikon="check" disabled={!baru.size} sibuk={sibuk} onClick={async () => (await baca([...baru])) && toast("Semua notifikasi ditandai sudah dibaca")}>Tandai Semua Dibaca</Tombol>}
      />
      <Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua"], ["belum", `Belum Dibaca (${baru.size})`], ["penting", "Penting"]]} />
      {!isi.length && <Kartu><Kosong ikon="bell">Tidak ada notifikasi di sini.</Kosong></Kartu>}
      {[...kelompok].map(([nama, daftar]) => (
        <Kartu key={nama} judul={nama} rapat>
          {daftar.map((n) => (
            <Link key={n.id} href={tujuanNotif(n, saya.role)} onClick={() => baru.has(n.id) && void baca([n.id])} className={cx("flex items-start gap-4 border-t border-garis-kartu px-6 py-4 hover:bg-latar", baru.has(n.id) && "bg-merah-muda/40")}>
              <KotakIkon n={n.icon} nada={n.important ? "merah" : "biru"} />
              <span className="min-w-0 flex-1"><span className="block font-semibold text-tinta">{n.title}</span><span className="block text-[13px] text-redup">{n.body}</span></span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-redup">{lalu(n.created_at)}{baru.has(n.id) && <span className="size-2 rounded-full bg-merah" aria-label="Belum dibaca" />}</span>
            </Link>
          ))}
        </Kartu>
      ))}
    </>
  );
}
