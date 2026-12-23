"use client";

import Link from "next/link";
import { useState } from "react";
import { Baris, Dua, Kartu, Kepala, Kosong, KotakIkon, Lencana, Progres, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Hero } from "@/components/hero";
import { Tab } from "@/components/formulir";
import { useData } from "@/lib/data";
import { course, desimal, jendelaSesi, judulKuis, judulModul, judulTugas, kuisMilik, namaDepan, pertemuan, pertemuanDari, presensiMilik, rekapHadir, rerata, sesiBerjalan, sesiKom, soalUntuk, tenggatTugas, tugasMilik } from "@/lib/hitung";
import { bacaTenggat, HARI, indeksHari, jam, lalu, tanggal } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function Beranda() {
  const kini = useKini();
  const { d, saya } = useData();
  const nim = saya.identifier;
  const hariIni = indeksHari();
  const [hari, setHari] = useState(Math.min(hariIni, 5));
  const sesi = sesiBerjalan(d)[0];
  const c = sesi && course(d, sesi.course_id);
  const m = sesi && pertemuan(d, sesi.course_id, sesi.meeting_number);
  const hadir = sesi && presensiMilik(d, sesi.course_id, sesi.meeting_number, nim);
  const meja = d.meja.find((x) => x.booked_by_user_id === nim);
  const persen = rerata(d.courses.map((x) => rekapHadir(d, x.id, nim).persen).filter((x) => x !== null));
  const tugasku = d.tugas.filter((t) => t.user_identifier === nim);
  const skor = tugasku.filter((t) => t.status === "graded" && t.score !== null).map((t) => t.score as number);
  const antre = d.courses
    .flatMap((x) =>
      pertemuanDari(d, x.id).flatMap((p) => {
        const batas = bacaTenggat(tenggatTugas(x, p));
        const ke = `/praktikan/praktikum/${x.id}/${p.meeting_number}`;
        const isi: { id: string; ikon: string; judul: string; sub: string; ke: string; tugas: boolean; urut: number }[] = [];
        if (judulTugas(x, p) && batas && +batas > kini && !tugasMilik(d, x.id, p.meeting_number, nim)) isi.push({ id: `t${p.id}`, ikon: "clipboard", judul: judulTugas(x, p), sub: `${x.name} • ${tenggatTugas(x, p)}`, ke: `${ke}/tugas`, tugas: true, urut: +batas });
        if (judulKuis(x, p) && !kuisMilik(d, x.id, p.meeting_number, nim) && soalUntuk(d, x.id, p.meeting_number).length) isi.push({ id: `k${p.id}`, ikon: "question", judul: judulKuis(x, p), sub: `${x.name} • ${soalUntuk(d, x.id, p.meeting_number).length} soal • ${p.kuis_durasi} menit`, ke: `${ke}/kuis`, tugas: false, urut: Number.MAX_SAFE_INTEGER - p.meeting_number });
        return isi;
      }),
    )
    .sort((a, b) => a.urut - b.urut)
    .slice(0, 5);
  const tglHari = (i: number) => new Date(kini + (i - hariIni) * 86400000);
  const jadwal = d.jadwal.filter((j) => j.day_index === hari).sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <>
      <Kepala judul={`Selamat datang, ${namaDepan(saya.full_name)}`} sub={`NIM ${nim} • ${d.courses[0]?.semester ?? ""}`} aksi={<Tombol ikon="bullhorn_outline" href="/praktikan/pengumuman">Pengumuman</Tombol>} />
      {sesi && c && (
        <Hero
          lencana={<Lencana nada="hijau" titik>{hadir?.status === "hadir" ? `Sudah Presensi • ${jam(hadir.recorded_at)}` : "Presensi Berlangsung"}</Lencana>}
          judul={`Praktikum ${c.name}`}
          sub={`Pertemuan ${sesi.meeting_number}${m ? ` • ${judulModul(m)}` : ""}`}
          rincian={[["clock", `Sampai ${jam(jendelaSesi(d, sesi).akhir)} WIB`], ["location", sesi.lab_name], ["person", `Asisten: ${sesi.started_by}`]]}
          aksi={hadir?.status === "hadir" ? <Tombol jenis="putih" ikon="desktop_device" href="/praktikan/meja">{meja ? "Meja Kamu" : "Pilih Meja"}</Tombol> : <Tombol jenis="putih" ikon="qrcode" href="/praktikan/presensi">Presensi Sekarang</Tombol>}
        />
      )}
      <Statistik>
        <Stat label="Rata-rata Kehadiran" nilai={persen === null ? "–" : `${desimal(persen)}%`} ket={`${d.courses.length} praktikum aktif`} ikon="circle_check" nada="hijau" />
        <Stat label="Rata-rata Nilai" nilai={desimal(rerata(skor))} ket="dari skala 100" ikon="trophy" />
        <Stat label="Praktikum Diikuti" nilai={d.courses.length} ket={d.courses[0]?.semester} ikon="book_open" nada="biru" />
        <Stat label="Menunggu Penilaian" nilai={tugasku.filter((t) => t.status === "submitted").length} ket={`${skor.length} tugas sudah dinilai`} ikon="clock" nada="kuning" />
      </Statistik>
      <Dua
        kiri={
          <>
            <Kartu rapat judul="Jadwal Praktikum" sub={`Minggu ini, ${tanggal(tglHari(0)).slice(0, 6)} – ${tanggal(tglHari(5))}`} aksi={<Tab nilai={hari} ubah={setHari} pilihan={HARI.slice(0, 6).map((h, i) => [i, `${h} ${tanggal(tglHari(i)).slice(0, 2)}`])} />}>
              <Tabel
                kosong="Tidak ada praktikum di hari ini."
                kolom={["Waktu", "Praktikum", "Ruangan", "Asisten"]}
                baris={jadwal.map((j) => ({ id: j.id, sel: [<Sel key="w" atas={<span className="text-utama">{j.start_time}</span>} bawah={`s/d ${j.end_time}`} />, <Sel key="p" atas={`${j.course_name} • ${sesiKom(j.kelas)}`} bawah={j.kelas.split(" - ")[0]} />, j.room, j.asisten] }))}
              />
            </Kartu>
            <Kartu judul="Tugas & Kuis Mendatang">
              {antre.length ? antre.map((x) => (
                <Baris key={x.id} ikon={x.ikon} nada={x.tugas ? "merah" : "biru"} judul={x.judul} sub={x.sub} kanan={<><Lencana nada="kuning">{x.tugas ? "Belum Dikumpulkan" : "Belum Dikerjakan"}</Lencana><Tombol kecil jenis={x.tugas ? "utama" : "biasa"} href={x.ke}>{x.tugas ? "Kumpulkan" : "Kerjakan"}</Tombol></>} />
              )) : <Kosong ikon="circle_check">Tidak ada tugas atau kuis yang menunggu.</Kosong>}
            </Kartu>
          </>
        }
        kanan={
          <>
            <Kartu judul="Pengumuman Terbaru" aksi={<Tombol jenis="polos" href="/praktikan/pengumuman">Lihat Semua</Tombol>}>
              {d.pengumuman.slice(0, 2).map((p) => (
                <div key={p.id} className="flex gap-3 border-t border-garis-kartu py-3.5 first:border-0 first:pt-0 last:pb-0">
                  <KotakIkon n="bullhorn_outline" s={36} nada={p.tag_red ? "merah" : "biru"} />
                  <div className="min-w-0"><p className="font-semibold text-tinta">{p.title}</p><p className="line-clamp-3 text-[13px] text-redup">{p.body}</p><p className="mt-1 text-xs font-semibold text-utama">{lalu(p.created_at)}</p></div>
                </div>
              ))}
              {!d.pengumuman.length && <Kosong ikon="bullhorn_outline">Belum ada pengumuman.</Kosong>}
            </Kartu>
            {meja && (
              <Kartu judul="Meja Lab Aktif" aksi={<Lencana nada="hijau">Sedang Dipakai</Lencana>}>
                <p className="text-lg font-bold text-tinta">Meja {meja.desk_number} • {meja.pc_code}</p>
                <p className="mb-4 text-[13px] text-redup">{meja.lab_name}{meja.booked_at && ` • dipakai sejak ${jam(meja.booked_at)}`}</p>
                <Tombol penuh ikon="desktop_device" href="/praktikan/meja">Lihat Meja</Tombol>
              </Kartu>
            )}
            <Kartu judul="Praktikum Saya" aksi={<Tombol jenis="polos" href="/praktikan/praktikum">Lihat Semua</Tombol>}>
              <div className="grid gap-4">
                {d.courses.map((x) => {
                  const n = pertemuanDari(d, x.id).length;
                  return (
                    <Link key={x.id} href={`/praktikan/praktikum/${x.id}`} className="block hover:text-utama">
                      <span className="mb-1.5 flex justify-between gap-3 text-[13.5px]"><span className="font-semibold">{x.name}</span><span className="text-xs text-redup">{n} / {x.total_meetings}</span></span>
                      <Progres nilai={(n * 100) / x.total_meetings} />
                    </Link>
                  );
                })}
              </div>
            </Kartu>
          </>
        }
      />
    </>
  );
}
