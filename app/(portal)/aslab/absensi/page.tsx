"use client";

import { Durasi } from "@/components/durasi";
import { Aksi, Ikon, Kartu, Kepala, KotakIkon, Lencana, Progres, Tombol } from "@/components/dasar";
import { Hero } from "@/components/hero";
import { useData } from "@/lib/data";
import { course, hadirKelas, presensiPertemuan, sesiAktif } from "@/lib/hitung";

export default function Absensi() {
  const { d } = useData();
  const izin = d.izin.filter((z) => z.status === 0).length;
  return (
    <>
      <Kepala judul="Absensi" sub="Presensi praktikan di setiap praktikum" aksi={<Tombol ikon="file" href="/aslab/absensi/izin">Persetujuan Izin{izin ? ` (${izin})` : ""}</Tombol>} />
      {sesiAktif(d).map((s) => (
        <Hero
          key={s.id}
          lencana={<Lencana nada="hijau" titik>Sesi Berlangsung • <Durasi sejak={s.started_at} /></Lencana>}
          judul={`Praktikum ${course(d, s.course_id)?.name}`}
          sub={`Pertemuan ${s.meeting_number}`}
          rincian={[["location", s.lab_name], ["people_group", `${presensiPertemuan(d, s.course_id, s.meeting_number).filter((p) => p.status === "hadir").length} hadir`]]}
          aksi={<Tombol jenis="putih" ikon="qrcode" href={`/aslab/absensi/${s.course_id}/${s.meeting_number}/sesi`}>Lihat Sesi & QR Presensi</Tombol>}
        />
      ))}
      <div className="grid gap-5 md:grid-cols-2">
        {d.courses.map((c) => {
          const p = hadirKelas(d, c.id);
          const dibuat = new Set(d.presensi.filter((x) => x.course_id === c.id).map((x) => x.meeting_number)).size;
          return (
            <Kartu key={c.id}>
              <div className="flex items-start gap-3.5"><KotakIkon n="book_open" s={46} /><div className="min-w-0"><h2 className="text-[17px] font-bold">{c.name}</h2><p className="text-[13px] text-redup">{c.code}</p></div></div>
              <ul className="my-4 grid gap-2 text-[13px]"><li className="flex items-center gap-2.5"><Ikon n="clock" s={15} className="text-redup" />{c.jadwal_daftar}</li><li className="flex items-center gap-2.5"><Ikon n="calendar" s={15} className="text-redup" />Presensi dibuat {dibuat} dari {c.total_meetings} pertemuan</li></ul>
              <div className="mb-2 flex justify-between text-[13px]"><span className="text-redup">Rata-rata hadir</span><b className="text-tinta">{p === null ? "Belum ada presensi" : `${p}%`}</b></div>
              <Progres nilai={p ?? 0} />
              <div className="mt-4"><Aksi><Tombol kecil href={`/aslab/absensi/${c.id}`}>Kelola Presensi</Tombol></Aksi></div>
            </Kartu>
          );
        })}
      </div>
    </>
  );
}
