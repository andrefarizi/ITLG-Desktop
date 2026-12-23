"use client";

import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Lencana, Orang, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Cari, Tab } from "@/components/formulir";
import { terkunci } from "@/lib/aksi/praktikum";
import { desimal, judulTugas, pesertaDari, rerata, tenggatTugas, terkumpul } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { bacaTenggat, tanggalJam } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function EvaluasiTugas() {
  const kini = useKini();
  const { d, saya, c, m } = usePertemuan();
  const [tab, setTab] = useState<"semua" | "submitted" | "graded" | "belum">("semua");
  const [q, setQ] = useState("");
  const n = m.meeting_number;
  const tugas = d.tugas.filter((t) => t.course_id === c.id && t.meeting_number === n && terkumpul(t));
  const dinilai = tugas.filter((t) => t.status === "graded");
  const batas = bacaTenggat(tenggatTugas(c, m));
  const nama = pesertaDari(d, c.id);
  const semua = [...tugas.map((t) => ({ nim: t.user_identifier, nama: t.user_name, t })), ...[...nama].filter(([nim]) => !tugas.some((t) => t.user_identifier === nim)).map(([nim, x]) => ({ nim, nama: x, t: undefined }))];
  const isi = semua.filter((x) => (tab === "semua" || (tab === "belum" ? !x.t : x.t?.status === tab)) && `${x.nama} ${x.nim}`.toLowerCase().includes(q.trim().toLowerCase()));
  const ke = `/aslab/penilaian/${c.id}/${n}`;
  const kunci = terkunci({ d, saya }, c.id);
  return (
    <>
      <Kepala jejak={[["Penilaian", "/aslab/penilaian"], [`${c.name} • Pertemuan ${n}`]]} kembali="/aslab/penilaian" judul={judulTugas(c, m) || `Tugas ${n}`} sub={[c.name, `Pertemuan ${n}`, tenggatTugas(c, m)].filter(Boolean).join(" • ")} />
      {kunci && <Info ikon="shield_check_outline">{kunci}</Info>}
      <Statistik>
        <Stat label="Terkumpul" nilai={tugas.length} ket={`dari ${semua.length} praktikan tercatat`} ikon="clipboard" nada="biru" />
        <Stat label="Menunggu" nilai={tugas.length - dinilai.length} ket="perlu dinilai" ikon="clock" nada="kuning" />
        <Stat label="Sudah Dinilai" nilai={dinilai.length} ket="tugas" ikon="circle_check" nada="hijau" />
        <Stat label="Rata-rata" nilai={desimal(rerata(dinilai.map((t) => t.score ?? 0)))} ket="dari skala 100" ikon="trophy" />
      </Statistik>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tab nilai={tab} ubah={setTab} pilihan={[["semua", `Semua (${semua.length})`], ["submitted", "Menunggu"], ["graded", "Sudah Dinilai"], ["belum", "Belum Mengumpulkan"]]} />
        <Cari nilai={q} ubah={setQ} contoh="Cari nama atau NIM..." />
      </div>
      <Kartu rapat>
        <Tabel
          kosong="Tidak ada praktikan di sini."
          kolom={["Praktikan", "Dikumpulkan", "Berkas", "Status", "Nilai", ">"]}
          baris={isi.map(({ nim, nama: x, t }) => ({
            id: nim,
            sel: [
              <Orang key="o" nama={x} sub={nim} />,
              t ? tanggalJam(t.updated_at) : "–",
              t ? [t.files_json.length ? `${t.files_json.length} berkas` : "", t.repo_url ? "tautan repositori" : ""].filter(Boolean).join(" • ") || "–" : "–",
              t ? <Lencana key="s" nada={t.status === "graded" ? "hijau" : "kuning"}>{t.status === "graded" ? "Sudah Dinilai" : "Menunggu"}</Lencana> : <Lencana key="s" nada={batas && +batas < kini ? "merah" : "abu"}>{batas && +batas < kini ? "Tidak Mengumpulkan" : "Belum"}</Lencana>,
              <b key="n" className="text-tinta">{t?.status === "graded" ? t.score : "–"}</b>,
              t ? <Aksi key="a"><Tombol kecil jenis={t.status === "submitted" ? "utama" : "biasa"} href={`${ke}/${nim}`}>{t.status === "submitted" ? "Beri Nilai" : "Lihat / Ubah"}</Tombol></Aksi> : null,
            ],
          }))}
        />
      </Kartu>
    </>
  );
}
