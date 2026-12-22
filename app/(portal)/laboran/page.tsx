"use client";

import { Baris, Dua, Kartu, Kepala, Kosong, Lencana, Stat, Statistik, Tombol } from "@/components/dasar";
import { ikonTiket, LencanaTiket } from "@/components/laporan-kerusakan";
import { useData } from "@/lib/data";
import { course, namaDepan, sesiBerjalan, sesiKom, shiftKini } from "@/lib/hitung";
import { HARI, indeksHari, jam, tanggalPanjang } from "@/lib/waktu";

export default function BerandaLaboran() {
  const { d, saya } = useData();
  const kini = indeksHari();
  const shift = d.shift.map(shiftKini).filter((s) => s.day_index === kini);
  const hadir = shift.filter((s) => s.attendance_status !== "belum").length;
  const tiket = d.tiket.filter((t) => t.status < 2);
  const ruang = d.ruang.filter((r) => r.status === "menunggu").length;
  const rusak = d.meja.filter((m) => m.status === "broken").length;
  const sesi = sesiBerjalan(d);
  /** Jadwal rutin terdekat di lab ini, dihitung dari jam sekarang. */
  const berikut = (lab: string) =>
    d.jadwal
      .filter((j) => j.room === lab)
      .map((j) => ({ j, jarak: ((j.day_index - kini + 7) % 7) * 1440 + (j.day_index === kini && j.start_time <= jam() ? 7 * 1440 : 0) + Number(j.start_time.slice(0, 2)) * 60 + Number(j.start_time.slice(3, 5)) }))
      .sort((a, b) => a.jarak - b.jarak)[0]?.j;
  return (
    <>
      <Kepala judul={`Selamat datang, ${namaDepan(saya.full_name)}`} sub={`Laboran • ${tanggalPanjang()}`} aksi={<Tombol jenis="utama" ikon="qrcode" href="/laboran/asisten">Presensi Asisten</Tombol>} />
      <Statistik>
        <Stat label="Asisten Hadir" nilai={`${hadir} / ${shift.length}`} ket={shift.length ? "shift hari ini" : "tidak ada shift hari ini"} ikon="people_group" nada="hijau" />
        <Stat label="Laporan Terbuka" nilai={tiket.length} ket={`${tiket.filter((t) => t.status === 0).length} laporan baru`} ikon="wrench_outline" />
        <Stat label="Persetujuan Ruangan" nilai={ruang} ket="menunggu keputusan" ikon="door" nada="kuning" />
        <Stat label="PC Siap Pakai" nilai={`${d.meja.length - rusak} / ${d.meja.length}`} ket={`${rusak} perlu perbaikan`} ikon="desktop_device" nada="biru" />
      </Statistik>
      <Dua
        kiri={
          <Kartu judul="Status Laboratorium" sub="Diperbarui langsung saat asisten membuka sesi">
            <div className="grid gap-4 sm:grid-cols-2">
              {d.labs.map((l) => {
                const s = sesi.find((x) => x.lab_name === l.name);
                const meja = d.meja.filter((m) => m.lab_name === l.name);
                const cacat = meja.filter((m) => m.status === "broken").length;
                const b = berikut(l.name);
                return (
                  <article key={l.id} className="rounded-xl border border-garis bg-lunak p-4 shadow-tombol">
                    <div className="mb-2 flex items-start justify-between gap-2"><div><h3 className="font-bold text-tinta">{l.name}</h3><p className="text-xs text-redup">{l.building_floor}</p></div><Lencana nada={s ? "hijau" : "abu"} titik={!!s}>{s ? "Digunakan" : "Kosong"}</Lencana></div>
                    <p className="text-[13px]">{s ? `${course(d, s.course_id)?.name} • Pertemuan ${s.meeting_number}` : b ? `Berikutnya ${HARI[b.day_index]} ${b.start_time} • ${b.course_name}${sesiKom(b.kelas) ? ` (${sesiKom(b.kelas)})` : ""}` : "Tidak ada jadwal rutin di lab ini"}</p>
                    <p className="mt-2 text-xs text-redup">{meja.filter((m) => m.status === "taken").length} meja terisi • {cacat ? `${cacat} rusak` : "semua PC siap"}</p>
                  </article>
                );
              })}
            </div>
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Laporan Terbaru" aksi={<Tombol jenis="polos" href="/laboran/perbaikan">Lihat Semua</Tombol>}>
              {tiket.length ? tiket.slice(0, 4).map((t) => <Baris key={t.ticket_code} ikon={ikonTiket(t)} judul={t.title} sub={t.lab_name} href={`/laboran/perbaikan/${t.ticket_code.slice(1)}`} kanan={<LencanaTiket t={t} />} />) : <Kosong ikon="circle_check">Semua laporan sudah selesai.</Kosong>}
            </Kartu>
            <Kartu judul="Menu Laboran">
              <Baris ikon="people_group" judul="Presensi Asisten" sub={`${hadir} dari ${shift.length} sudah check-in`} href="/laboran/asisten" />
              <Baris ikon="door" judul="Persetujuan Ruangan" sub={ruang ? `${ruang} menunggu persetujuan` : "Semua sudah diproses"} href="/laboran/ruangan" />
              <Baris ikon="desktop_device" judul="Data Inventaris" sub={`${d.labs.length} lab • ${d.meja.length} PC`} href="/laboran/inventaris" />
            </Kartu>
          </>
        }
      />
    </>
  );
}
