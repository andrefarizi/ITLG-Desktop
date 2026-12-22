"use client";

import { Aksi, Baris, Dua, Kartu, Kepala, Lencana, Orang, Rincian, Tabel, Tombol } from "@/components/dasar";
import { Hero } from "@/components/hero";
import { Durasi } from "@/components/durasi";
import { useData } from "@/lib/data";
import { course, judulTugas, namaDepan, pertemuanDari, presensiPertemuan, samaNama, sesiBerjalan } from "@/lib/hitung";

export default function BerandaAslab() {
  const { d, saya } = useData();
  const s = sesiBerjalan(d)[0];
  const antre = d.tugas.filter((t) => t.status === "submitted");
  const izin = d.izin.filter((z) => z.status === 0).length;
  const tukar = d.tukar.filter((t) => t.status === "pending" && samaNama(t.target_name, saya.full_name)).length;
  const arahan = d.arahan.filter((a) => a.status === "pending");
  const hadir = s ? presensiPertemuan(d, s.course_id, s.meeting_number).filter((p) => p.status === "hadir").length : 0;
  return (
    <>
      <Kepala judul={`Selamat datang, ${namaDepan(saya.full_name)}`} sub={`Asisten Lab • ${d.courses[0]?.semester ?? ""}`} aksi={<Tombol ikon="calendar" href="/aslab/jadwal">Jadwal Mengajar</Tombol>} />
      {s && (
        <Hero
          lencana={<Lencana nada="hijau" titik>Sesi Berlangsung • <Durasi sejak={s.started_at} /></Lencana>}
          judul={`Praktikum ${course(d, s.course_id)?.name}`}
          sub={`Pertemuan ${s.meeting_number} • ${course(d, s.course_id)?.code}`}
          rincian={[["location", s.lab_name], ["person", `Dibuka oleh ${s.started_by}`], ["people_group", `${hadir} praktikan hadir`]]}
          aksi={<Tombol jenis="putih" ikon="qrcode" href={`/aslab/absensi/${s.course_id}/${s.meeting_number}/sesi`}>Lihat Sesi & QR Presensi</Tombol>}
        />
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {([
          ["calendar", "Jadwal Mengajar", tukar ? `${tukar} permintaan tukar jadwal` : "Lihat jadwal & check-in", "/aslab/jadwal", tukar],
          ["wrench_outline", "Lapor Kendala", "PC, proyektor, AC, jaringan", "/aslab/kendala", 0],
          ["bullhorn_outline", "Pengumuman", "Buat & ubah jadwal", "/aslab/pengumuman", 0],
          ["file", "Persetujuan Izin", izin ? `${izin} pengajuan menunggu` : "Tidak ada yang menunggu", "/aslab/absensi/izin", izin],
        ] as const).map(([i, j, k, ke, n]) => <Kartu key={j}><Baris ikon={i} judul={j} sub={k} href={ke} kanan={n ? <Lencana nada="merah">{n}</Lencana> : undefined} /></Kartu>)}
      </div>
      <Dua
        kiri={
          <Kartu rapat judul="Perlu Dinilai" aksi={<Tombol jenis="polos" href="/aslab/penilaian">Lihat Semua</Tombol>}>
            <Tabel
              kosong="Semua tugas yang terkumpul sudah dinilai."
              kolom={["Praktikan", "Tugas", "Praktikum", ">"]}
              baris={antre.slice(0, 6).map((t) => ({ id: `${t.course_id}${t.meeting_number}${t.user_identifier}`, sel: [<Orang key="o" nama={t.user_name} sub={t.user_identifier} />, `Tugas ${t.meeting_number}`, course(d, t.course_id)?.name, <Aksi key="a"><Tombol kecil jenis="utama" href={`/aslab/penilaian/${t.course_id}/${t.meeting_number}/${t.user_identifier}`}>Beri Nilai</Tombol></Aksi>] }))}
            />
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Ringkasan Penilaian">
              <Rincian isi={[["Tugas aktif", d.courses.reduce((a, c) => a + pertemuanDari(d, c.id).filter((m) => judulTugas(c, m)).length, 0)], ["Menunggu dinilai", antre.length], ["Sudah dinilai", d.tugas.filter((t) => t.status === "graded").length]]} />
              <div className="mt-5"><Tombol penuh href="/aslab/penilaian">Buka Penilaian</Tombol></div>
            </Kartu>
            {arahan.length > 0 && (
              <Kartu judul="Arahan Dosen" aksi={<Lencana nada="merah">{arahan.length} Baru</Lencana>}>
                <p className="line-clamp-3 text-[13px]">{arahan[0].student_name}: {arahan[0].message}</p>
                <div className="mt-4"><Tombol penuh href="/aslab/arahan">Lihat Arahan</Tombol></div>
              </Kartu>
            )}
          </>
        }
      />
    </>
  );
}
