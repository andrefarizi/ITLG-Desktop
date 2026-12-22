"use client";

import { useState } from "react";
import { Baris, Dua, Info, Kartu, Kepala, Kosong, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { usePraktikum } from "@/lib/param";
import { desimal, hariLewat, hasilMilik, judulKuis, judulModul, judulTugas, kuisMilik, pertemuanDari, ratingKelas, sesiUntuk, soalUntuk, statusUjian, tanggalPertemuan, tugasMilik, ujianDari } from "@/lib/hitung";
import { tanggalJam } from "@/lib/waktu";

export default function DetailPraktikum() {
  const { d, saya, c } = usePraktikum();
  const [tab, setTab] = useState<"semua" | "materi" | "tugas">("semua");
  const nim = saya.identifier;
  const ms = pertemuanDari(d, c.id);
  const selesai = ms.filter((m) => hariLewat(m)).length;
  const ujian = ujianDari(d, c.id);
  const rating = ratingKelas(d, c.id);
  const ke = `/praktikan/praktikum/${c.id}`;
  const sisa = (n: (typeof ms)[number]) =>
    Number(!!judulTugas(c, n) && !tugasMilik(d, c.id, n.meeting_number, nim)) + Number(!!judulKuis(c, n) && !kuisMilik(d, c.id, n.meeting_number, nim) && soalUntuk(d, c.id, n.meeting_number).length > 0);
  const status = (m: (typeof ms)[number]) => {
    if (sesiUntuk(d, c.id, m.meeting_number)) return <Lencana nada="hijau" titik>Berlangsung</Lencana>;
    const n = sisa(m);
    if (n) return <Lencana nada="kuning">{n} belum selesai</Lencana>;
    return hariLewat(m) ? <Lencana nada="hijau">Selesai</Lencana> : <Lencana>Akan Datang</Lencana>;
  };
  return (
    <>
      <Kepala jejak={[["Praktikum", "/praktikan/praktikum"], [c.name]]} kembali="/praktikan/praktikum" judul={`Praktikum ${c.name}`} sub={c.code} />
      <Statistik n={3}>
        <Stat label="Koordinator" nilai={<span className="text-lg">{c.asisten_name}</span>} ket="Asisten Lab" ikon="person" nada="biru" />
        <Stat label="Waktu" nilai={<span className="text-lg">{c.jadwal_daftar.split(" • ")[0]}</span>} ket={c.jadwal_daftar.split(" • ").slice(1).join(" • ")} ikon="clock" nada="kuning" />
        <Stat label="Pertemuan" nilai={`${selesai} / ${c.total_meetings}`} ket="pertemuan berjalan" ikon="calendar" />
      </Statistik>
      <Dua
        kiri={
          <Kartu rapat judul="Daftar Pertemuan" sub={`${ms.length} dari ${c.total_meetings} pertemuan tersedia`} aksi={<Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua Pertemuan"], ["materi", "Materi"], ["tugas", "Tugas"]]} />}>
            <Tabel
              kosong="Belum ada pertemuan."
              kolom={["No", "Modul", tab === "tugas" ? "Batas" : "Tanggal", "Status", ">"]}
              baris={ms
                .filter((m) => (tab === "materi" ? m.materi_title : tab === "tugas" ? judulTugas(c, m) : true))
                .map((m) => {
                  const t = tugasMilik(d, c.id, m.meeting_number, nim);
                  return {
                    id: m.id,
                    sel: [
                      m.meeting_number,
                      <Sel key="m" atas={tab === "tugas" ? judulTugas(c, m) : tab === "materi" ? m.materi_title : judulModul(m)} bawah={tab === "semua" ? `Modul ${m.meeting_number}` : judulModul(m)} />,
                      tab === "tugas" ? m.tugas_deadline || c.tugas_deadline : tanggalPertemuan(m),
                      tab === "tugas" ? (t ? <Lencana key="s" nada={t.status === "graded" ? "hijau" : "biru"}>{t.status === "graded" ? `Nilai ${t.score}` : "Dikumpulkan"}</Lencana> : <Lencana key="s" nada="kuning">Belum Dikumpulkan</Lencana>) : <span key="s">{status(m)}</span>,
                      <Tombol key="b" kecil href={`${ke}/${m.meeting_number}${tab === "tugas" ? "/tugas" : tab === "materi" ? "/materi" : ""}`}>Buka</Tombol>,
                    ],
                  };
                })}
            />
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Ujian (UTS & UAS)">
              {ujian.length ? ujian.map((u) => {
                const s = statusUjian(u);
                const h = hasilMilik(d, u.id, nim);
                return (
                  <Baris
                    key={u.id}
                    ikon="trophy"
                    judul={u.title}
                    sub={<>{u.exam_type === "pilgan" ? "Pilihan Ganda" : "Project"} • {s === "belum" ? `Dibuka ${tanggalJam(u.open_at)}` : `Tutup ${tanggalJam(u.close_at)}`}<span className="mt-1.5 block"><Lencana nada={h ? "hijau" : s === "buka" ? "kuning" : "abu"}>{h ? (h.score === null ? "Dikumpulkan" : `Nilai ${h.score}`) : { belum: "Belum Dibuka", buka: "Berlangsung", tutup: "Ditutup" }[s]}</Lencana></span></>}
                    href={`${ke}/ujian/${u.exam_kind}`}
                  />
                );
              }) : <Kosong ikon="trophy">UTS dan UAS belum dibuat asisten.</Kosong>}
            </Kartu>
            <Kartu judul="Rating Asisten" sub={rating.rata === null ? "Belum ada ulasan" : `${desimal(rating.rata)} ★ (${rating.jumlah} ulasan)`}>
              <Info>Beri penilaian kinerja untuk {c.asisten_name} secara anonim setelah semua pertemuan selesai.</Info>
              <div className="mt-4"><Tombol penuh ikon="star" href={`${ke}/rating`}>Beri Rating Asisten</Tombol></div>
            </Kartu>
          </>
        }
      />
    </>
  );
}
