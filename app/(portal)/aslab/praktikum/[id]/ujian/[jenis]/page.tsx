"use client";

import { notFound, useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Info, Kartu, Kepala, Tombol } from "@/components/dasar";
import { EditorSoal, SOAL_KOSONG, rapikanSoal } from "@/components/editor-soal";
import { AreaTeks, Centang, Masukan, Medan, Pilih, Sakelar, Segmen } from "@/components/formulir";
import { Yakin, useAksi } from "@/components/umpan";
import { NAMA_UJIAN, hapusUjian, simpanUjian } from "@/lib/aksi/ujian";
import { kunciUjian, ujianDari } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { dariInput, isoTanggal, jam } from "@/lib/waktu";

const FORMAT = ["pdf", "zip", "png", "jpg", "pptx", "docx"];
const urut = (n: number[]) => [...new Set(n)].sort((a, b) => a - b);

export default function UbahUjian() {
  const jenis = useParams<{ jenis: string }>().jenis;
  if (jenis !== "uts" && jenis !== "uas") notFound();
  return <Formulir jenis={jenis} />;
}

function Formulir({ jenis }: { jenis: "uts" | "uas" }) {
  const { d, saya, muat, c } = usePraktikum();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const lama = ujianDari(d, c.id).find((u) => u.exam_kind === jenis);
  const nama = NAMA_UJIAN[jenis];
  const ke = `/aslab/praktikum/${c.id}`;
  const dikerjakan = lama ? d.hasil.filter((h) => h.exam_id === lama.id).length : 0;
  const [tipe, setTipe] = useState(lama?.exam_type ?? "pilgan");
  const [isi, setIsi] = useState(() => ({
    judul: lama?.title ?? `${nama} Praktikum ${c.name}`,
    desk: lama?.description ?? "",
    tglBuka: isoTanggal(lama?.open_at),
    jamBuka: jam(lama?.open_at),
    tglTutup: isoTanggal(lama?.close_at ?? Date.now() + 7 * 86400000),
    jamTutup: jam(lama?.close_at),
    menit: lama?.duration_minutes ?? 60,
    maks: lama?.max_files ?? 3,
    mb: lama?.max_file_size_mb ?? 10,
  }));
  const [format, setFormat] = useState(lama?.allowed_extensions?.length ? lama.allowed_extensions : FORMAT);
  const [tautan, setTautan] = useState(lama?.allow_project_links ?? true);
  const [soal, setSoal] = useState(() => (lama?.questions_json?.length ? lama.questions_json.map((s, i) => ({ text: s.text, options: [...s.options], answer: kunciUjian(d, lama, i) ?? 0 })) : [SOAL_KOSONG]));
  const [hapus, setHapus] = useState(false);
  const ubah = (k: keyof typeof isi) => (e: { target: { value: string } }) => setIsi({ ...isi, [k]: typeof isi[k] === "number" ? Number(e.target.value) : e.target.value });
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], [`${lama ? "Edit" : "Buat"} ${nama}`]]} kembali={ke} judul={`${lama ? "Edit" : "Buat"} ${nama}`} sub={c.name} aksi={lama && <Tombol jenis="bahaya" ikon="delete_filled" onClick={() => setHapus(true)}>Hapus {nama}</Tombol>} />
      <form
        className="grid max-w-4xl gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void jalan(async () => {
            if (isi.judul.trim().length < 4) throw new Error(`Isi judul ${nama} minimal 4 karakter.`);
            if (!isi.tglBuka || !isi.jamBuka || !isi.tglTutup || !isi.jamTutup) throw new Error("Isi waktu buka dan tutup.");
            const buka = dariInput(isi.tglBuka, isi.jamBuka);
            const tutup = dariInput(isi.tglTutup, isi.jamTutup);
            if (tutup <= buka) throw new Error("Waktu ditutup harus lebih akhir dari waktu dibuka.");
            if (tipe === "project" && isi.desk.trim().length < 10) throw new Error("Tulis ketentuan project minimal 10 karakter.");
            if (tipe === "project" && !format.length) throw new Error("Pilih minimal 1 format berkas.");
            await simpanUjian({ d, saya }, c, {
              id: lama?.id ?? `${c.id}-${jenis}`,
              course_id: c.id,
              exam_kind: jenis,
              exam_type: tipe,
              title: isi.judul.trim(),
              description: isi.desk.trim(),
              open_at: buka.toISOString(),
              close_at: tutup.toISOString(),
              duration_minutes: isi.menit,
              max_files: isi.maks,
              max_file_size_mb: isi.mb,
              allowed_extensions: format,
              allow_project_links: tautan,
              questions_json: tipe === "pilgan" ? rapikanSoal(soal) : [],
              created_by: saya.full_name,
            });
            await muat("ujian", "kunci");
            toast(`${nama} berhasil ${lama ? "diperbarui" : "diterbitkan ke praktikan"}`);
            router.push(ke);
          });
        }}
      >
        <Kartu judul="Informasi Ujian">
          <div className="grid gap-5">
            {dikerjakan > 0 && <Info nada="kuning" ikon="triangle_alert">{dikerjakan} praktikan sudah mengerjakan. Bentuk ujian tidak bisa diganti dan skor lama tidak dihitung ulang.</Info>}
            <Medan label="Bentuk Ujian" wajib grup><Segmen label="Bentuk ujian" nilai={tipe} ubah={setTipe} pilihan={[{ v: "pilgan", t: "Pilihan Ganda", ikon: "question", mati: dikerjakan > 0 && tipe !== "pilgan" }, { v: "project", t: "Project (File & Link)", ikon: "code_tags", mati: dikerjakan > 0 && tipe !== "project" }]} /></Medan>
            <Medan label="Judul" wajib><Masukan value={isi.judul} onChange={ubah("judul")} /></Medan>
            <Medan label={tipe === "pilgan" ? "Deskripsi" : "Ketentuan Project"} wajib={tipe === "project"} opsional={tipe === "pilgan"}><AreaTeks value={isi.desk} onChange={ubah("desk")} placeholder={tipe === "pilgan" ? "Contoh: Materi pertemuan 1 sampai 6" : "Tulis instruksi dan ketentuan project..."} /></Medan>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Medan label="Tanggal Dibuka" wajib><Masukan type="date" value={isi.tglBuka} onChange={ubah("tglBuka")} /></Medan>
              <Medan label="Jam Dibuka (WIB)" wajib><Masukan type="time" value={isi.jamBuka} onChange={ubah("jamBuka")} /></Medan>
              <Medan label="Tanggal Ditutup" wajib><Masukan type="date" value={isi.tglTutup} onChange={ubah("tglTutup")} /></Medan>
              <Medan label="Jam Ditutup (WIB)" wajib><Masukan type="time" value={isi.jamTutup} onChange={ubah("jamTutup")} /></Medan>
            </div>
          </div>
        </Kartu>
        {tipe === "pilgan" ? (
          <Kartu judul={`Soal Pilihan Ganda (${soal.length})`} aksi={<Pilih aria-label="Durasi pengerjaan" value={isi.menit} onChange={ubah("menit")} pilihan={urut([30, 45, 60, 90, 120, isi.menit]).map((x) => [x, `Durasi ${x} menit`])} />}><EditorSoal soal={soal} ubah={setSoal} /></Kartu>
        ) : (
          <Kartu judul="Aturan Pengumpulan">
            <div className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Medan label="Maksimal Berkas"><Pilih value={isi.maks} onChange={ubah("maks")} pilihan={urut([1, 2, 3, 5, 10, isi.maks]).map((x) => [x, `${x} berkas`])} /></Medan>
                <Medan label="Ukuran per Berkas"><Pilih value={isi.mb} onChange={ubah("mb")} pilihan={urut([5, 10, 15, 20, isi.mb]).map((x) => [x, `${x} MB`])} /></Medan>
              </div>
              <Medan label="Format Diizinkan" wajib grup><div className="flex flex-wrap gap-x-6 gap-y-3">{FORMAT.map((f) => <Centang key={f} nilai={format.includes(f)} ubah={(v) => setFormat(v ? [...format, f] : format.filter((x) => x !== f))}>{f.toUpperCase()}</Centang>)}</div></Medan>
              <Sakelar ikon="link_chain" judul="Izinkan Tautan Project" sub="Praktikan bisa melampirkan tautan GitHub, Figma, dan lainnya" nilai={tautan} ubah={setTautan} />
            </div>
          </Kartu>
        )}
        <div className="flex justify-end gap-3"><Tombol href={ke}>Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>{lama ? "Simpan Perubahan" : `Terbitkan ${nama}`}</Tombol></div>
      </form>
      {hapus && lama && (
        <Yakin
          judul={`Hapus ${nama}?`}
          isi={<>Ujian “{lama.title}” beserta {dikerjakan} data pengerjaan praktikan akan dihapus permanen.</>}
          ya="Ya, Hapus"
          sibuk={sibuk}
          tutup={() => setHapus(false)}
          lanjut={() => jalan(async () => { await hapusUjian(lama.id); await muat("ujian", "hasil", "kunci"); toast(`${nama} telah dihapus`); router.push(ke); })}
        />
      )}
    </>
  );
}
