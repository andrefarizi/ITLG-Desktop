"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Ikon, Info, Kartu, Kepala, Orang, Rincian, Tombol, cx } from "@/components/dasar";
import { AreaTeks, Medan } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { beriRating } from "@/lib/aksi/praktikum";
import { desimal, ratingKelas, rekapHadir } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";

const KRITERIA = ["Penguasaan Materi", "Kejelasan Penjelasan", "Ketepatan Waktu", "Kesigapan Membantu"];

export default function Rating() {
  const { d, saya, muat, c } = usePraktikum();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const lama = d.ratings.find((r) => r.course_id === c.id && r.user_identifier === saya.identifier);
  const [nilai, setNilai] = useState(lama ? [lama.rating_materi, lama.rating_penjelasan, lama.rating_waktu, lama.rating_kesigapan] : [0, 0, 0, 0]);
  const [saran, setSaran] = useState(lama?.comment ?? "");
  const r = rekapHadir(d, c.id, saya.identifier);
  const selesai = r.hadir + r.izin + r.alpa;
  const buka = selesai >= c.total_meetings;
  const rata = ratingKelas(d, c.id);
  const ke = `/praktikan/praktikum/${c.id}`;
  return (
    <>
      <Kepala jejak={[["Praktikum", "/praktikan/praktikum"], [c.name, ke], ["Rating Asisten"]]} kembali={ke} judul="Beri Penilaian Asisten" sub="Evaluasi Kinerja Asisten" />
      {!buka && <Info nada="kuning" ikon="lock_on">Penilaian dibuka setelah semua pertemuan selesai ({selesai} dari {c.total_meetings}).</Info>}
      <Dua
        kiri={
          <Kartu judul="Penilaian">
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  if (nilai.some((x) => !x)) throw new Error("Beri bintang untuk semua kriteria.");
                  await beriRating({ d, saya }, c, nilai, saran.trim());
                  await muat("ratings");
                  toast("Penilaian terkirim. Terima kasih!");
                  router.push(ke);
                });
              }}
            >
              {KRITERIA.map((k, i) => (
                <fieldset key={k} disabled={!buka} className="flex flex-wrap items-center justify-between gap-3 border-b border-garis-kartu pb-4">
                  <legend className="float-left font-semibold text-tinta">{k}</legend>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((x) => <button key={x} type="button" aria-label={`${x} bintang`} aria-pressed={nilai[i] === x} onClick={() => setNilai(nilai.map((z, j) => (j === i ? x : z)))} className={cx("rounded p-1", x <= nilai[i] ? "text-[#e0a100]" : "text-[#cfd4dc]")}><Ikon n="star" s={24} /></button>)}
                    <span className="w-12 text-right text-[13px] font-semibold text-redup">{nilai[i] || "–"} / 5</span>
                  </div>
                </fieldset>
              ))}
              <Medan label="Saran untuk Asisten" opsional><AreaTeks disabled={!buka} value={saran} onChange={(e) => setSaran(e.target.value)} placeholder={buka ? "Tulis saran atau apresiasi anda..." : "Dapat diisi setelah masa praktikum selesai"} /></Medan>
              <div className="flex justify-end gap-3"><Tombol href={ke}>Batal</Tombol><Tombol type="submit" jenis="utama" disabled={!buka} sibuk={sibuk}>{lama ? "Perbarui Penilaian" : "Kirim Penilaian"}</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={
          <Kartu judul="Asisten yang Dinilai">
            <Orang nama={c.asisten_name} sub={`Asisten Lab • ${c.name}`} />
            <div className="mt-4"><Rincian isi={[["Rata-rata", rata.rata === null ? "Belum ada ulasan" : `${desimal(rata.rata)} ★ (${rata.jumlah} ulasan)`], ["Masa praktikum", `${selesai} / ${c.total_meetings} pertemuan`], ["Kelas", c.code]]} /></div>
          </Kartu>
        }
      />
    </>
  );
}
