"use client";

import { notFound, useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Info, Kartu, Kepala, Tombol } from "@/components/dasar";
import { EditorSoal, SOAL_KOSONG, rapikanSoal } from "@/components/editor-soal";
import { AreaTeks, Masukan, Medan, Pilih, Unggah } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { NAMA_MATERI, simpanMateri, type JenisMateri } from "@/lib/aksi/praktikum";
import { berkasMateri, judulKuis, judulTugas, kunciKuis, soalUntuk, tenggatTugas } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { bacaTenggat, dariInput, isoTanggal, jam, labelTenggat } from "@/lib/waktu";

export default function UbahMateri() {
  const jenis = ["modul", "tugas", "kuis"].indexOf(useParams<{ jenis: string }>().jenis);
  if (jenis < 0) notFound();
  return <Formulir jenis={jenis as JenisMateri} />;
}

function Formulir({ jenis }: { jenis: JenisMateri }) {
  const { d, saya, muat, c, m } = usePertemuan();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const n = m.meeting_number;
  const lama = [m.materi_title, judulTugas(c, m), judulKuis(c, m)][jenis];
  const batas = bacaTenggat(tenggatTugas(c, m));
  const [judul, setJudul] = useState(lama);
  const [isi, setIsi] = useState(m.description);
  const [files, setFiles] = useState(jenis === 0 ? berkasMateri(m) : (m.lampiran_json?.tugas ?? []));
  const [tgl, setTgl] = useState(() => isoTanggal(batas ?? Date.now() + 7 * 86400000));
  const [pukul, setPukul] = useState(batas ? jam(batas) : "23:59");
  const [menit, setMenit] = useState(m.kuis_durasi || 10);
  const [soal, setSoal] = useState(() => {
    const ada = lama ? soalUntuk(d, c.id, n).map((s) => ({ text: s.question, options: [...s.options], answer: kunciKuis(d, s) ?? 0 })) : [];
    return ada.length ? ada : [SOAL_KOSONG];
  });
  const nama = NAMA_MATERI[jenis];
  const ke = `/aslab/praktikum/${c.id}`;
  const dikerjakan = jenis === 2 && d.kuis.some((k) => k.course_id === c.id && k.meeting_number === n);
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], [`Pertemuan ${n}`, `${ke}/${n}`], [`${lama ? "Edit" : "Tambah"} ${nama}`]]} kembali={`${ke}/${n}`} judul={`${lama ? "Edit" : "Tambah"} ${nama}`} sub={`${c.name} • Pertemuan ${n}`} />
      <Kartu judul={`Data ${nama}`} className="max-w-4xl">
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void jalan(async () => {
              if (judul.trim().length < 5) throw new Error(`Isi nama ${nama.toLowerCase()} minimal 5 karakter.`);
              if (jenis === 0 && !files.length) throw new Error("Unggah berkas modul terlebih dahulu.");
              if (jenis === 1 && isi.trim().length < 10) throw new Error("Tulis instruksi tugas minimal 10 karakter.");
              if (jenis === 1 && (!tgl || !pukul)) throw new Error("Isi batas pengumpulan.");
              await simpanMateri({ d, saya }, m, jenis, {
                judul: judul.trim(),
                deskripsi: isi.trim(),
                files,
                tenggat: jenis === 1 ? labelTenggat(dariInput(tgl, pukul)) : undefined,
                menit,
                soal: jenis === 2 ? rapikanSoal(soal) : undefined,
              });
              await muat("meetings", "courses", "soal", "kunci");
              toast(`${nama} tersimpan dan praktikan sudah diberi tahu`);
              router.push(`${ke}/${n}`);
            });
          }}
        >
          <Medan label={`Nama ${nama}`} wajib><Masukan value={judul} onChange={(e) => setJudul(e.target.value)} placeholder={["Contoh: Navigasi dan Routing", "Contoh: Implementasi State Management", "Contoh: Pre-Test Modul 5 : Navigasi"][jenis]} /></Medan>
          <Medan label={jenis === 1 ? "Deskripsi / Instruksi Tugas" : "Deskripsi"} wajib={jenis === 1} opsional={jenis !== 1}><AreaTeks value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Tulis penjelasan singkat untuk praktikan..." /></Medan>
          {jenis === 1 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Medan label="Batas Tanggal" wajib><Masukan type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} /></Medan>
              <Medan label="Batas Jam (WIB)" wajib><Masukan type="time" value={pukul} onChange={(e) => setPukul(e.target.value)} /></Medan>
            </div>
          )}
          {jenis < 2 && <Medan label={jenis ? "Lampiran" : "Berkas Modul"} wajib={!jenis} opsional={!!jenis} grup><Unggah folder={`materi/${c.id}/${jenis ? "tugas" : "modul"}`} izin={["pdf", "docx", "pptx", "zip", "png", "jpg", "mp4"]} isi={files} ubah={setFiles} /></Medan>}
          {jenis === 2 && (
            <>
              <Medan label="Durasi Pengerjaan" wajib><Pilih className="sm:w-60" value={menit} onChange={(e) => setMenit(Number(e.target.value))} pilihan={[...new Set([10, 15, 20, 30, menit])].sort((a, b) => a - b).map((x) => [x, `${x} menit`])} /></Medan>
              {dikerjakan && <Info nada="kuning" ikon="triangle_alert">Kuis ini sudah dikerjakan praktikan. Skor yang sudah tersimpan tidak dihitung ulang.</Info>}
              <Medan label={`Soal (${soal.length})`} wajib grup><EditorSoal soal={soal} ubah={setSoal} /></Medan>
            </>
          )}
          <div className="flex justify-end gap-3"><Tombol href={`${ke}/${n}`}>Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>Simpan {nama}</Tombol></div>
        </form>
      </Kartu>
    </>
  );
}
