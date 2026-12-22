"use client";

import { useState } from "react";
import { Aksi, Baris, Dua, Info, Kartu, Kepala, Langkah, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Pilih } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ajukanUlang } from "@/lib/aksi/nilai";
import { useData } from "@/lib/data";
import { bobot, course, desimal, judulTugas, pertemuanDari, rerata, ringkasBobot, terkumpul, tenggatTugas, validasi } from "@/lib/hitung";

export default function Penilaian() {
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [id, setId] = useState(d.courses[0]?.id ?? "");
  const [saring, setSaring] = useState("");
  const c = course(d, id);
  const semua = d.tugas.filter(terkumpul);
  const nilai = semua.filter((t) => t.status === "graded").map((t) => t.score ?? 0);
  const sanggah = d.sanggah.filter((s) => s.status === "pending").length;
  const baris = d.courses
    .filter((x) => !saring || x.id === saring)
    .flatMap((x) => pertemuanDari(d, x.id).filter((m) => judulTugas(x, m)).map((m) => {
      const t = semua.filter((s) => s.course_id === x.id && s.meeting_number === m.meeting_number);
      return { c: x, m, kumpul: t.length, antre: t.filter((s) => s.status === "submitted").length };
    }))
    .sort((a, b) => b.antre - a.antre || b.m.meeting_number - a.m.meeting_number);
  const v = c && validasi(d, c.id);
  return (
    <>
      <Kepala judul="Penilaian" sub="Nilai tugas praktikan, atur bobot, dan ajukan rekap ke dosen" aksi={<Tombol href="/aslab/penilaian/sanggahan" ikon="chat_bubble">Sanggahan{sanggah ? ` (${sanggah})` : ""}</Tombol>} />
      <Statistik>
        <Stat label="Tugas Masuk" nilai={semua.length} ket="dari semua praktikum" ikon="clipboard" nada="biru" />
        <Stat label="Perlu Dinilai" nilai={semua.length - nilai.length} ket="menunggu penilaian" ikon="clock" nada="kuning" />
        <Stat label="Sudah Dinilai" nilai={nilai.length} ket="tugas" ikon="circle_check" nada="hijau" />
        <Stat label="Rata-rata Nilai" nilai={desimal(rerata(nilai))} ket="dari skala 100" ikon="trophy" />
      </Statistik>
      <Dua
        kiri={
          <Kartu rapat judul="Tugas Praktikum" aksi={<Pilih aria-label="Saring praktikum" value={saring} onChange={(e) => setSaring(e.target.value)} pilihan={[["", "Semua praktikum"], ...d.courses.map((x) => [x.id, x.name] as [string, string])]} />}>
            <Tabel
              kosong="Belum ada tugas."
              kolom={["Tugas", "Batas", "Terkumpul", "Status", ">"]}
              baris={baris.map((b) => ({
                id: b.m.id,
                sel: [
                  <Sel key="t" atas={judulTugas(b.c, b.m)} bawah={`${b.c.name} • Pertemuan ${b.m.meeting_number}`} />,
                  tenggatTugas(b.c, b.m).replace("Batas ", "") || "–",
                  b.kumpul,
                  <Lencana key="s" nada={b.antre ? "kuning" : b.kumpul ? "hijau" : "abu"}>{b.antre ? `${b.antre} menunggu` : b.kumpul ? "Selesai dinilai" : "Belum ada"}</Lencana>,
                  <Aksi key="a"><Tombol kecil jenis={b.antre ? "utama" : "biasa"} href={`/aslab/penilaian/${b.c.id}/${b.m.meeting_number}`}>Evaluasi</Tombol></Aksi>,
                ],
              }))}
            />
          </Kartu>
        }
        kanan={
          c && v && (
            <>
              <Kartu judul="Rekap Nilai Akhir">
                <div className="grid gap-4">
                  <Pilih aria-label="Praktikum" value={id} onChange={(e) => setId(e.target.value)} pilihan={d.courses.map((x) => [x.id, x.name])} />
                  <Langkah isi={["Diajukan", "Diperiksa", "Divalidasi"]} kini={v.status === "validated" ? 3 : 1} />
                  {v.status === "validated" && <Info nada="hijau" ikon="shield_check_outline">Nilai akhir disahkan oleh {v.validated_by}.</Info>}
                  {v.status === "revision_requested" && <Info nada="kuning" ikon="pencil">Dosen meminta revisi {v.revision_part}: {v.revision_note}</Info>}
                  {(v.status === "pending" || v.status === "draft") && <Info ikon="clock">Menunggu validasi dosen.</Info>}
                  {v.status === "revision_requested" && <Tombol jenis="utama" penuh ikon="send" sibuk={sibuk} onClick={() => jalan(async () => { await ajukanUlang({ d, saya }, c); await muat("validasi"); toast("Rekap nilai diajukan ulang ke dosen"); })}>Ajukan Ulang Rekap ke Dosen</Tombol>}
                </div>
              </Kartu>
              <Kartu judul="Bobot Nilai">
                <p className="mb-4 text-[13px]">{ringkasBobot(bobot(d, c.id))}</p>
                <Tombol penuh href={`/aslab/praktikum/${c.id}/bobot`}>Atur Bobot Nilai</Tombol>
              </Kartu>
              <Kartu judul="Sanggahan Nilai"><Baris ikon="chat_bubble" nada={sanggah ? "kuning" : "abu"} judul={sanggah ? `${sanggah} sanggahan menunggu` : "Tidak ada yang menunggu"} sub="Beri rekomendasi untuk dosen" href="/aslab/penilaian/sanggahan" /></Kartu>
            </>
          )
        }
      />
    </>
  );
}
