"use client";

import { Aksi, Dua, Info, Kartu, Kepala, Kosong, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { GrafikGrup } from "@/components/grafik-grup";
import { useData } from "@/lib/data";
import { berisiko, desimal, hadirKelas, namaDepan, pesertaDari, ratingKelas, rerata, rerataKelas, validasi } from "@/lib/hitung";

export default function BerandaDosen() {
  const { d, saya } = useData();
  const grup = d.courses.map((c) => ({ c, hadir: hadirKelas(d, c.id), nilai: rerataKelas(d, c.id), v: validasi(d, c.id).status, rating: ratingKelas(d, c.id).rata, n: pesertaDari(d, c.id).size }));
  const belum = grup.filter((g) => g.v !== "validated");
  const risiko = berisiko(d);
  const catat = d.presensi.length;
  const hadir = catat ? Math.round((d.presensi.filter((p) => p.status === "hadir").length * 100) / catat) : null;
  const dinilai = d.tugas.filter((t) => t.status === "graded" && t.score !== null).map((t) => t.score as number);
  const sanggah = d.sanggah.filter((s) => s.status.startsWith("recommended")).length;
  return (
    <>
      <Kepala judul={`Selamat datang, ${namaDepan(saya.full_name)}`} sub={`Dosen Pengampu • ${d.courses[0]?.semester ?? ""}`} aksi={<Tombol jenis="utama" ikon="file" href="/dosen/laporan">Generate Laporan</Tombol>} />
      {belum.length > 0 ? <Info nada="kuning" ikon="shield_check_outline"><span className="flex flex-wrap items-center gap-x-4 gap-y-1">{belum.length} praktikum menunggu validasi nilai akhir: {belum.map((g) => g.c.name).join(", ")}. <Tombol jenis="polos" href={`/dosen/validasi?p=${belum[0].c.id}`}>Periksa Nilai</Tombol></span></Info> : <Info nada="hijau" ikon="circle_check">Nilai akhir semua praktikum sudah divalidasi.</Info>}
      <Statistik>
        <Stat label="Tingkat Kehadiran" nilai={hadir === null ? "–" : `${hadir}%`} ket={catat ? `dari ${catat} catatan presensi` : "belum ada catatan presensi"} ikon="circle_check" nada="hijau" />
        <Stat label="Rata-rata Nilai" nilai={desimal(rerata(dinilai))} ket={dinilai.length ? `dari ${dinilai.length} tugas dinilai` : "belum ada tugas dinilai"} ikon="trophy" />
        <Stat label="Praktikan Berisiko" nilai={risiko.length} ket={`${risiko.filter((r) => r.tinggi).length} risiko tinggi`} ikon="triangle_alert" nada="kuning" />
        <Stat label="Sanggahan" nilai={sanggah} ket="menunggu keputusan anda" ikon="chat_bubble" nada="biru" />
      </Statistik>
      <Dua
        kiri={
          <>
            <Kartu judul="Performa per Grup" sub="Kehadiran dan rata-rata nilai tugas setiap praktikum"><GrafikGrup isi={grup.map((g) => ({ nama: g.c.name, hadir: g.hadir, nilai: g.nilai }))} /></Kartu>
            <Kartu rapat judul="Grup Praktikum Diampu">
              <Tabel
                kolom={["Praktikum", "Praktikan", "Kehadiran", "Nilai", "Rating", "Validasi", ">"]}
                baris={grup.map((g) => ({
                  id: g.c.id,
                  sel: [
                    <Sel key="p" atas={g.c.name} bawah={`Asisten: ${g.c.asisten_name}`} />,
                    g.n || "–",
                    g.hadir === null ? "–" : `${g.hadir}%`,
                    desimal(g.nilai),
                    g.rating === null ? "–" : `${desimal(g.rating)} ★`,
                    <Lencana key="v" nada={g.v === "validated" ? "hijau" : g.v === "revision_requested" ? "merah" : "kuning"}>{g.v === "validated" ? "Tervalidasi" : g.v === "revision_requested" ? "Revisi" : "Menunggu"}</Lencana>,
                    <Aksi key="a"><Tombol kecil href={`/dosen/validasi?p=${g.c.id}`}>Buka</Tombol></Aksi>,
                  ],
                }))}
              />
            </Kartu>
          </>
        }
        kanan={
          <Kartu judul="Perlu Perhatian" aksi={<Tombol jenis="polos" href="/dosen/peringatan">Lihat Semua</Tombol>}>
            {risiko.length ? risiko.slice(0, 5).map((r) => (
              <div key={`${r.course.id}${r.nim}`} className="flex items-center justify-between gap-3 border-t border-garis-kartu py-3.5 first:border-0 first:pt-0"><Sel atas={r.nama} bawah={`${r.course.name} • hadir ${r.hadir}% • nilai ${r.nilai ?? "–"}`} /><Lencana nada={r.tinggi ? "merah" : "kuning"}>{r.tinggi ? "Tinggi" : "Sedang"}</Lencana></div>
            )) : <Kosong ikon="circle_check">Tidak ada praktikan berisiko.</Kosong>}
          </Kartu>
        }
      />
    </>
  );
}
