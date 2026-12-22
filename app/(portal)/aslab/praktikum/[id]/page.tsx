"use client";

import { Aksi, Baris, Dua, Info, Kartu, Kepala, Kosong, Lencana, Rincian, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { bobot, desimal, hadirKelas, hariLewat, judulKuis, judulModul, judulTugas, komponenBobot, pertemuanDari, rerataKelas, sesiUntuk, statusUjian, tanggalPertemuan, terkumpul, tervalidasi, ujianDari } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { tanggalJam } from "@/lib/waktu";

export default function KelolaPraktikum() {
  const { d, c } = usePraktikum();
  const ms = pertemuanDari(d, c.id);
  const ke = `/aslab/praktikum/${c.id}`;
  const tugas = d.tugas.filter((t) => t.course_id === c.id && terkumpul(t));
  const antre = tugas.filter((t) => t.status === "submitted").length;
  const ujian = ujianDari(d, c.id);
  const hadir = hadirKelas(d, c.id);
  const kurang = (["uts", "uas"] as const).filter((j) => !ujian.some((u) => u.exam_kind === j));
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name]]} kembali="/aslab/praktikum" judul={`Praktikum ${c.name}`} sub={`${c.code} • ${c.jadwal_daftar} • ${c.room}`} aksi={<Tombol jenis="utama" ikon="plus" href={`${ke}/tambah`} disabled={ms.length >= 12}>Tambah Pertemuan</Tombol>} />
      <Statistik>
        <Stat label="Pertemuan" nilai={`${ms.length} / ${c.total_meetings}`} ket={`${ms.filter((m) => hariLewat(m)).length} sudah berjalan`} ikon="calendar" />
        <Stat label="Perlu Dinilai" nilai={antre} ket="tugas menunggu" ikon="clock" nada="kuning" />
        <Stat label="Rata-rata Nilai" nilai={desimal(rerataKelas(d, c.id))} ket="tugas yang sudah dinilai" ikon="trophy" nada="hijau" />
        <Stat label="Kehadiran" nilai={hadir === null ? "–" : `${hadir}%`} ket="dari semua presensi" ikon="circle_check" nada="biru" />
      </Statistik>
      <Dua
        kiri={
          <Kartu rapat judul="Daftar Pertemuan" sub={`${ms.length} dari ${c.total_meetings} pertemuan`}>
            <Tabel
              kosong="Belum ada pertemuan. Tambahkan pertemuan pertama."
              kolom={["No", "Modul", "Tugas", "Kuis", "Status", ">"]}
              baris={ms.map((m) => {
                const n = m.meeting_number;
                return {
                  id: m.id,
                  sel: [
                    n,
                    <Sel key="m" atas={judulModul(m)} bawah={tanggalPertemuan(m)} />,
                    judulTugas(c, m) ? `${tugas.filter((t) => t.meeting_number === n).length} terkumpul` : "–",
                    judulKuis(c, m) ? `${d.kuis.filter((k) => k.course_id === c.id && k.meeting_number === n).length} peserta` : "–",
                    sesiUntuk(d, c.id, n) ? <Lencana key="s" nada="hijau" titik>Berlangsung</Lencana> : <Lencana key="s" nada={hariLewat(m) ? "hijau" : "abu"}>{hariLewat(m) ? "Selesai" : "Akan Datang"}</Lencana>,
                    <Aksi key="a"><Tombol kecil href={`${ke}/${n}`}>Kelola</Tombol></Aksi>,
                  ],
                };
              })}
            />
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Ujian (UTS & UAS)">
              {ujian.map((u) => {
                const h = d.hasil.filter((x) => x.exam_id === u.id).length;
                return (
                  <div key={u.id} className="border-t border-garis-kartu py-4 first:border-0 first:pt-0 last:pb-0">
                    <Baris ikon="trophy" judul={u.title} sub={<>{u.exam_type === "pilgan" ? `Pilihan Ganda • ${u.questions_json.length} soal` : "Project"} • {h} mengerjakan<br />Tutup {tanggalJam(u.close_at)}</>} />
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2"><Lencana nada={statusUjian(u) === "buka" ? "hijau" : "abu"}>{{ belum: "Belum Dibuka", buka: "Berlangsung", tutup: "Ditutup" }[statusUjian(u)]}</Lencana><Aksi><Tombol kecil href={`${ke}/ujian/${u.exam_kind}`}>Edit</Tombol><Tombol kecil href={`${ke}/ujian/${u.exam_kind}/hasil`}>Hasil</Tombol></Aksi></div>
                  </div>
                );
              })}
              {!ujian.length && <Kosong ikon="trophy">UTS dan UAS belum dibuat.</Kosong>}
              {kurang.length > 0 && <div className="mt-4 grid gap-2.5">{kurang.map((j) => <Tombol key={j} penuh ikon="plus" href={`${ke}/ujian/${j}`}>Buat {j.toUpperCase()}</Tombol>)}</div>}
            </Kartu>
            <Kartu judul="Bobot Nilai Akhir">
              <Rincian isi={komponenBobot(bobot(d, c.id)).map(([n, p]) => [n, `${p}%`])} />
              <div className="mt-4 grid gap-3">{tervalidasi(d, c.id) && <Info ikon="shield_check_outline">Nilai sudah divalidasi dosen, jadi bobot terkunci.</Info>}<Tombol penuh href={`${ke}/bobot`}>Atur Bobot Nilai</Tombol></div>
            </Kartu>
          </>
        }
      />
    </>
  );
}
