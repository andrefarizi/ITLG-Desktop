"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Lencana, Progres, Rincian, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { simpanBobot } from "@/lib/aksi/nilai";
import { bobot, huruf, nilaiAkhir, tervalidasi } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";

const KUNCI = ["tugas_pct", "kuis_pct", "uts_pct", "uas_pct", "presensi_pct"] as const;
const NAMA = ["Tugas", "Kuis", "UTS", "UAS", "Presensi"];
const CONTOH = [85, 80, 78, 82, 90];
const PAKET: [string, number[]][] = [["Standar", [25, 0, 25, 25, 25]], ["Dengan Kuis", [30, 10, 25, 25, 10]], ["Fokus Tugas", [35, 15, 20, 20, 10]], ["Tanpa Presensi", [30, 10, 30, 30, 0]]];

export default function AturBobot() {
  const { d, saya, muat, c } = usePraktikum();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const [b, setB] = useState(() => bobot(d, c.id));
  const kunci = tervalidasi(d, c.id);
  const nilai = KUNCI.map((k) => b[k]);
  const total = nilai.reduce((x, y) => x + y, 0);
  const pas = total === 100;
  const paket = PAKET.findIndex(([, p]) => p.every((x, i) => x === nilai[i]));
  const akhir = nilaiAkhir({ tugas: CONTOH[0], kuis: CONTOH[1], uts: CONTOH[2], uas: CONTOH[3], presensi: CONTOH[4] }, b);
  const ke = `/aslab/praktikum/${c.id}`;
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], ["Bobot Nilai"]]} kembali={ke} judul="Atur Bobot Nilai" sub={`${c.name} • bobot dipakai untuk menghitung nilai akhir praktikan`} />
      <Dua
        kiri={
          <Kartu judul="Persentase Komponen" aksi={<Lencana nada={pas ? "hijau" : "merah"}>Total {total}%</Lencana>}>
            <div className="grid gap-5">
              {kunci ? <Info ikon="shield_check_outline">Nilai akhir praktikum ini sudah divalidasi dosen sehingga bobot tidak dapat diubah.</Info> : <Tab nilai={paket} ubah={(i) => setB({ ...b, ...Object.fromEntries(KUNCI.map((k, j) => [k, PAKET[i][1][j]])) })} pilihan={PAKET.map(([n], i) => [i, n])} />}
              {KUNCI.map((k, i) => (
                <div key={k} className="grid gap-2.5 border-t border-garis-kartu pt-4 first:border-0">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-semibold text-tinta">{NAMA[i]}</span>
                    <span className="flex items-center gap-2">
                      <Tombol kecil className="w-9 px-0" aria-label={`Kurangi ${NAMA[i]}`} disabled={kunci || b[k] <= 0} onClick={() => setB({ ...b, [k]: Math.max(0, b[k] - 5) })}>−</Tombol>
                      <span className="w-14 text-center font-bold tabular-nums text-tinta">{b[k]}%</span>
                      <Tombol kecil className="w-9 px-0" aria-label={`Tambah ${NAMA[i]}`} disabled={kunci || b[k] >= 100} onClick={() => setB({ ...b, [k]: Math.min(100, b[k] + 5) })}>+</Tombol>
                    </span>
                  </div>
                  <Progres nilai={b[k]} />
                </div>
              ))}
              <div className="flex justify-end gap-3"><Tombol href={ke}>Batal</Tombol><Tombol jenis="utama" sibuk={sibuk} disabled={kunci || !pas} onClick={() => jalan(async () => { await simpanBobot({ d, saya }, b); await muat("bobot"); toast("Bobot nilai tersimpan"); router.push(ke); })}>Simpan Bobot</Tombol></div>
            </div>
          </Kartu>
        }
        kanan={
          <Kartu judul="Simulasi Nilai Akhir" sub="Contoh skor, bukan nilai praktikan sebenarnya">
            <div className="mb-5 rounded-xl bg-latar py-5 text-center shadow-cekung"><p className="text-4xl font-bold text-utama">{pas ? akhir : "–"}</p><p className="mt-1 text-[13px] text-redup">{pas ? `Grade ${huruf(akhir)}` : "Sesuaikan total menjadi 100%"}</p></div>
            <Rincian isi={KUNCI.map((k, i) => [`${NAMA[i]} ${CONTOH[i]} × ${b[k]}%`, ((CONTOH[i] * b[k]) / 100).toFixed(1).replace(".", ",")])} />
          </Kartu>
        }
      />
    </>
  );
}
