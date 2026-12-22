"use client";

import { notFound, useParams } from "next/navigation";
import { useState } from "react";
import { Dua, Ikon, Info, Kartu, Kepala, Kosong, Lencana, Rincian, Tombol, cx } from "@/components/dasar";
import { AreaTeks, Medan, Segmen } from "@/components/formulir";
import { LencanaTiket } from "@/components/laporan-kerusakan";
import { useAksi } from "@/components/umpan";
import { alamat, unduh } from "@/lib/aksi/berkas";
import { perbaruiTiket, STATUS_TIKET } from "@/lib/aksi/lab";
import { useData } from "@/lib/data";
import { spesifikasi } from "@/lib/hitung";
import { tanggalJam } from "@/lib/waktu";

export default function DetailLaporan() {
  const { d, saya, muat } = useData();
  const { kode } = useParams<{ kode: string }>();
  const { jalan, sibuk, toast } = useAksi();
  const t = d.tiket.find((x) => x.ticket_code === `#${kode}`);
  const [status, setStatus] = useState(t?.status ?? 0);
  const [catatan, setCatatan] = useState(t?.handling_note ?? "");
  if (!t) notFound();
  const meja = d.meja.find((m) => m.lab_name === t.lab_name && m.desk_number === t.desk_number);
  const riwayat = [{ status: "baru", note: `Dilaporkan oleh ${t.reporter_name}`, updated_at: t.created_at }, ...(t.status_history_json ?? [])];
  return (
    <>
      <Kepala jejak={[["Perbaikan", "/laboran/perbaikan"], [t.ticket_code]]} kembali="/laboran/perbaikan" judul={t.title} lencana={<LencanaTiket t={t} />} sub={`${t.ticket_code} • ${t.lab_name}`} />
      <Dua
        kiri={
          <>
            <Kartu judul="Detail Kerusakan">
              <Rincian isi={[["Kategori", t.category], ["Lokasi", [t.lab_name, t.desk_number && `Meja ${t.desk_number}`, t.pc_code].filter(Boolean).join(" • ")], ["Pelapor", `${t.reporter_name} (${t.reporter_role === "aslab" ? "Asisten Lab" : "Praktikan"})`], ["Dikirim", tanggalJam(t.created_at)], ...(meja ? spesifikasi(meja.spec) : [])]} />
              <p className="mt-4 whitespace-pre-line rounded-lg bg-latar p-4">{t.description}</p>
            </Kartu>
            <Kartu judul="Foto Lampiran" aksi={t.photo_url && <Tombol kecil ikon="download" onClick={() => jalan(() => unduh(t.photo_url!, t.photo_name))}>Unduh Foto</Tombol>}>
              {t.photo_url ? (
                <a href={alamat(t.photo_url)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-garis bg-latar">
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto dari Supabase Storage */}
                  <img src={alamat(t.photo_url)} alt={`Foto kerusakan ${t.title}`} className="mx-auto max-h-96" />
                </a>
              ) : <Kosong ikon="camera">Tidak ada foto yang dilampirkan.</Kosong>}
            </Kartu>
          </>
        }
        kanan={
          <>
            <Kartu judul="Perbarui Status">
              <form
                className="grid gap-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void jalan(async () => {
                    if (status === t.status && catatan.trim() === t.handling_note) throw new Error("Belum ada perubahan status atau catatan.");
                    if (status === 2 && !catatan.trim()) throw new Error("Tulis catatan penanganan sebelum menandai selesai.");
                    await perbaruiTiket({ d, saya }, t, status, catatan.trim());
                    await muat("tiket", "meja");
                    toast(`Status ${t.ticket_code} disimpan`);
                  });
                }}
              >
                <Medan label="Status" grup><Segmen label="Status penanganan" nilai={status} ubah={setStatus} pilihan={STATUS_TIKET.map((x, i) => ({ v: i as 0 | 1 | 2, t: x }))} /></Medan>
                <Medan label="Catatan Penanganan" wajib={status === 2} opsional={status !== 2}><AreaTeks value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tulis catatan penanganan..." /></Medan>
                {t.desk_number && <Info>{status === 2 ? "Meja kembali bisa dipilih praktikan." : "Meja ditandai rusak di denah selama belum selesai."}</Info>}
                <Tombol type="submit" jenis="utama" penuh sibuk={sibuk}>Simpan Perubahan</Tombol>
              </form>
            </Kartu>
            <Kartu judul="Riwayat Penanganan">
              <ol className="grid gap-5">
                {riwayat.map((r, i) => (
                  <li key={i} className="flex gap-3.5">
                    <span className={cx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", r.status === "selesai" ? "bg-hijau-muda text-hijau" : "bg-merah-muda text-merah")}><Ikon n={r.status === "selesai" ? "check" : "clock"} s={13} /></span>
                    <div><p className="flex flex-wrap items-center gap-2 font-semibold capitalize text-tinta">{r.status}{i === riwayat.length - 1 && <Lencana>Terbaru</Lencana>}</p><p className="text-xs text-redup">{tanggalJam(r.updated_at)}</p>{r.note && <p className="mt-1 text-[13px]">{r.note}</p>}</div>
                  </li>
                ))}
              </ol>
            </Kartu>
          </>
        }
      />
    </>
  );
}
