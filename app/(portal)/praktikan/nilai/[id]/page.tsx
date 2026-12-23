"use client";

import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Lencana, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Tab } from "@/components/formulir";
import { bobot, desimal, judulModul, judulTugas, nilaiPraktikan, pertemuanDari, rerata, ringkasBobot, tanggalPertemuan, tenggatTugas, tervalidasi, tugasMilik } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { bacaTenggat } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

export default function DetailNilai() {
  const kini = useKini();
  const { d, saya, c } = usePraktikum();
  const [tab, setTab] = useState<"semua" | "dinilai" | "menunggu">("semua");
  const sah = tervalidasi(d, c.id);
  const baris = pertemuanDari(d, c.id)
    .reverse()
    .filter((m) => judulTugas(c, m) || tugasMilik(d, c.id, m.meeting_number, saya.identifier))
    .map((m) => {
      const t = tugasMilik(d, c.id, m.meeting_number, saya.identifier);
      const batas = bacaTenggat(tenggatTugas(c, m));
      return { m, t, dinilai: t?.status === "graded", lewat: !t && batas !== null && +batas < kini, ajuan: d.sanggah.find((s) => s.course_id === c.id && s.modul === m.meeting_number && s.user_identifier === saya.identifier) };
    });
  const skor = baris.filter((b) => b.dinilai && b.t!.score !== null).map((b) => b.t!.score as number);
  const n = nilaiPraktikan(d, c.id, saya.identifier);
  const ujian = [["UTS", n.uts], ["UAS", n.uas]].map(([k, v]) => `${k} ${v ?? "–"}`).join(" • ");
  return (
    <>
      <Kepala jejak={[["Nilai", "/praktikan/nilai"], [c.name]]} kembali="/praktikan/nilai" judul={`Nilai ${c.name}`} sub={c.code} />
      <Statistik>
        <Stat label="Rata-rata Nilai Tugas" nilai={desimal(rerata(skor))} ket={`Dari ${skor.length} modul yang sudah dinilai`} ikon="trophy" />
        <Stat label="Akumulasi Nilai" nilai={`${skor.reduce((a, b) => a + b, 0)} / ${skor.length * 100}`} ket="total nilai tugas" ikon="chart_bar" nada="biru" />
        <Stat label="Ujian & Kuis" nilai={n.kuis ?? "–"} ket={`rata-rata kuis • ${ujian}`} ikon="question" nada="kuning" />
        <Stat label="Nilai Akhir" nilai={sah ? `${n.akhir ?? "–"} (${n.huruf})` : "–"} ket={sah ? "sudah divalidasi dosen" : "tampil setelah divalidasi dosen"} ikon="shield_check_outline" nada="hijau" />
      </Statistik>
      <Info>Bobot nilai akhir: {ringkasBobot(bobot(d, c.id))}. Tugas yang terlewat dihitung 0, yang belum dinilai tidak ikut dihitung.</Info>
      <Kartu rapat judul="Nilai per Modul" aksi={<Tab nilai={tab} ubah={setTab} pilihan={[["semua", "Semua"], ["dinilai", "Sudah Dinilai"], ["menunggu", "Menunggu"]]} />}>
        <Tabel
          kosong="Tidak ada nilai di sini."
          kolom={["Modul / Tugas", "Tanggal", "Status", "Catatan Asisten", "Nilai", ">"]}
          baris={baris
            .filter((b) => tab === "semua" || (tab === "dinilai" ? b.dinilai : b.t?.status === "submitted"))
            .map(({ m, t, dinilai, lewat, ajuan }) => ({
              id: m.id,
              sel: [
                <Sel key="m" atas={judulModul(m)} bawah={`Modul ${m.meeting_number} • Tugas ${m.meeting_number}`} />,
                tanggalPertemuan(m),
                <Lencana key="s" nada={dinilai ? "hijau" : t ? "kuning" : lewat ? "merah" : "abu"}>{dinilai ? "Sudah Dinilai" : t ? "Menunggu" : lewat ? "Tidak Mengumpulkan" : "Belum Dikumpulkan"}</Lencana>,
                <span key="c" className="block max-w-64 text-[13px] text-redup">{dinilai ? t!.feedback || "Asisten tidak menulis catatan." : t ? "Nilai dan feedback akan muncul setelah asisten selesai memeriksa." : "–"}</span>,
                <b key="n" className="text-base text-tinta">{dinilai ? t!.score : lewat ? 0 : "–"}</b>,
                <Aksi key="a">
                  {ajuan && ajuan.status !== "resolved" && ajuan.status !== "approved" && ajuan.status !== "rejected" ? <Lencana nada="kuning">Sanggahan Diajukan</Lencana> : ajuan?.status === "rejected" ? <Lencana nada="merah">Sanggahan Ditolak</Lencana> : null}
                  {dinilai && !sah && (!ajuan || ["resolved", "approved", "rejected"].includes(ajuan.status)) && <Tombol kecil href={`/praktikan/nilai/${c.id}/sanggah/${m.meeting_number}`}>Sanggah Nilai</Tombol>}
                </Aksi>,
              ],
            }))}
        />
      </Kartu>
    </>
  );
}
