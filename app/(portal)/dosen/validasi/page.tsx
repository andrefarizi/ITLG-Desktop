"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Aksi, Info, Kartu, Kepala, Lencana, Orang, Rincian, Sel, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Cari, Pilih, Tab } from "@/components/formulir";
import { Laci, Yakin, useAksi } from "@/components/umpan";
import { unduhRekap } from "@/lib/aksi/laporan";
import { belumDinilai, masalahValidasi, validasiNilai } from "@/lib/aksi/nilai";
import { useData } from "@/lib/data";
import { bobot, course, desimal, judulModul, judulTugas, kuisMilik, pertemuanDari, rekapHadir, rekapNilai, rerata, ringkasBobot, tugasMilik, validasi, type BarisNilai } from "@/lib/hitung";
import { tanggalJam } from "@/lib/waktu";

const lulus = (b: BarisNilai) => (b.akhir ?? 0) >= 60;

export default function ValidasiNilai() {
  const { d, saya, muat } = useData();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const pilih = useSearchParams().get("p");
  const c = course(d, pilih ?? "") ?? d.courses.find((x) => validasi(d, x.id).status !== "validated") ?? d.courses[0];
  const [tab, setTab] = useState<"semua" | "lulus" | "tidak">("semua");
  const [q, setQ] = useState("");
  const [nim, setNim] = useState<string | null>(null);
  const [yakin, setYakin] = useState(false);
  if (!c) return <Kepala judul="Validasi Nilai" sub="Belum ada praktikum." />;
  const v = validasi(d, c.id);
  const sah = v.status === "validated";
  const semua = rekapNilai(d, c.id);
  const jml = semua.filter(lulus).length;
  const isi = semua.filter((b) => (tab === "semua" || lulus(b) === (tab === "lulus")) && `${b.nama} ${b.nim}`.toLowerCase().includes(q.trim().toLowerCase()));
  const sanggah = d.sanggah.filter((s) => s.course_id === c.id && ["pending", "recommended_approve", "recommended_reject"].includes(s.status)).length;
  const sisa = belumDinilai({ d }, c.id);
  const b = semua.find((x) => x.nim === nim);
  return (
    <>
      <Kepala
        judul="Validasi Nilai Akhir"
        lencana={<Lencana nada={sah ? "hijau" : v.status === "revision_requested" ? "merah" : "kuning"}>{sah ? "Tervalidasi" : v.status === "revision_requested" ? "Revisi Diminta" : "Menunggu Validasi"}</Lencana>}
        sub={`Dinilai oleh ${c.asisten_name} & Tim Asisten`}
        aksi={<Pilih aria-label="Ganti praktikum" className="w-64" value={c.id} onChange={(e) => { setNim(null); router.replace(`/dosen/validasi?p=${e.target.value}`); }} pilihan={d.courses.map((x) => [x.id, x.name])} />}
      />
      <Statistik>
        <Stat label="Praktikan" nilai={semua.length} ket="tercatat di praktikum ini" ikon="people_group" nada="biru" />
        <Stat label="Rata-rata Akhir" nilai={desimal(rerata(semua.filter((x) => x.akhir !== null).map((x) => x.akhir as number)))} ket="dari skala 100" ikon="chart_bar" />
        <Stat label="Lulus" nilai={jml} ket={`${semua.length - jml} belum lulus`} ikon="circle_check" nada="hijau" />
        <Stat label="Belum Dinilai" nilai={sisa} ket="pengumpulan" ikon="clock" nada="kuning" />
      </Statistik>
      {sanggah > 0 && <Info nada="kuning" ikon="chat_bubble"><span className="flex flex-wrap items-center gap-x-4 gap-y-1">{sanggah} sanggahan nilai belum selesai di praktikum ini. <Tombol jenis="polos" href="/dosen/validasi/sanggahan">Lihat Sanggahan</Tombol></span></Info>}
      {v.status === "revision_requested" && <Info nada="kuning" ikon="pencil">Revisi {v.revision_part} sedang dikerjakan asisten: {v.revision_note}</Info>}
      {sah && <Info nada="hijau" ikon="shield_check_outline">Nilai akhir disahkan {v.validated_by}{v.updated_at && ` pada ${tanggalJam(v.updated_at)}`} dan tidak dapat diubah lagi oleh asisten.</Info>}
      <div className="flex flex-wrap items-center justify-between gap-3"><Tab nilai={tab} ubah={setTab} pilihan={[["semua", `Semua (${semua.length})`], ["lulus", `Lulus (${jml})`], ["tidak", `Tidak Lulus (${semua.length - jml})`]]} /><Cari nilai={q} ubah={setQ} contoh="Cari nama atau NIM..." /></div>
      <Kartu rapat judul="Rekap Nilai Akhir" sub={`Bobot: ${ringkasBobot(bobot(d, c.id))}`} aksi={<Tombol kecil ikon="download" sibuk={sibuk} disabled={!semua.length} onClick={() => jalan(async () => { const f = await unduhRekap({ d, saya }, c.id); await muat("unduhan"); toast(`${f} terunduh`); })}>Unduh Excel</Tombol>}>
        <Tabel
          kosong="Belum ada nilai di praktikum ini."
          kolom={["Praktikan", "Tugas", "Kuis", "UTS", "UAS", "Presensi", "Akhir", "Grade", ">"]}
          baris={isi.map((x) => ({
            id: x.nim,
            sel: [
              <Orang key="o" nama={x.nama} sub={x.nim} />,
              x.tugas ?? "–",
              x.kuis ?? "–",
              x.uts ?? "–",
              x.uas ?? "–",
              x.presensi === null ? "–" : `${x.presensi}%`,
              <b key="a" className="text-tinta">{x.akhir ?? "–"}</b>,
              <Lencana key="g" nada={x.akhir === null ? "abu" : lulus(x) ? "hijau" : "merah"}>{x.huruf}</Lencana>,
              <Aksi key="b"><Tombol kecil onClick={() => setNim(x.nim)}>Rincian</Tombol></Aksi>,
            ],
          }))}
        />
      </Kartu>
      {!sah && (
        <div className="flex flex-wrap justify-end gap-3">
          <Tombol ikon="pencil" href={`/dosen/validasi/revisi?p=${c.id}`} disabled={v.status === "revision_requested"}>Minta Revisi ke Asisten</Tombol>
          <Tombol
            jenis="utama"
            ikon="check"
            onClick={() => {
              const masalah = d.sanggah.some((s) => s.course_id === c.id && s.status.startsWith("recommended")) ? "Putuskan dulu sanggahan nilai yang menunggu sebelum validasi." : masalahValidasi({ d }, c.id);
              if (masalah) toast(masalah, true);
              else setYakin(true);
            }}
          >
            Validasi Nilai
          </Tombol>
        </div>
      )}
      {b && <RincianNilai b={b} id={c.id} tutup={() => setNim(null)} />}
      {yakin && (
        <Yakin
          judul="Validasi Nilai Akhir?"
          ikon="shield_check_outline"
          isi={<><p>Nilai {c.name} akan dikunci untuk asisten dan ditampilkan ke praktikan. Tindakan ini tidak dapat dibatalkan dari web.</p>{sisa > 0 && <p className="mt-2 font-semibold text-merah">Masih ada {sisa} pengumpulan yang belum dinilai.</p>}{sanggah > 0 && <p className="mt-2 font-semibold text-merah">Masih ada {sanggah} sanggahan yang menunggu asisten.</p>}</>}
          ya="Ya, Validasi"
          sibuk={sibuk}
          tutup={() => setYakin(false)}
          lanjut={() => jalan(async () => { await validasiNilai({ d, saya }, c); await muat("validasi"); setYakin(false); toast(`Nilai akhir ${c.name} sudah divalidasi`); })}
        />
      )}
    </>
  );
}

function RincianNilai({ b, id, tutup }: { b: BarisNilai; id: string; tutup: () => void }) {
  const { d } = useData();
  const c = course(d, id)!;
  const r = rekapHadir(d, id, b.nim);
  return (
    <Laci judul={b.nama} sub={`${b.nim} • ${c.name}`} lebar={520} tutup={tutup}>
      <div className="flex items-center justify-between rounded-xl bg-latar px-5 py-4 shadow-cekung"><span className="font-semibold">Nilai Akhir</span><span className="text-2xl font-bold text-utama">{b.akhir ?? "–"} <span className="text-base">({b.huruf})</span></span></div>
      <Rincian isi={[["Rata-rata tugas", b.tugas ?? "–"], ["Rata-rata kuis", b.kuis ?? "–"], ["UTS", b.uts ?? "–"], ["UAS", b.uas ?? "–"], ["Presensi", `${r.hadir} hadir • ${r.izin} izin • ${r.alpa} alpa`]]} />
      <h3 className="mt-2 font-bold">Nilai per Modul</h3>
      {pertemuanDari(d, id).map((m) => {
        const t = tugasMilik(d, id, m.meeting_number, b.nim);
        const k = kuisMilik(d, id, m.meeting_number, b.nim);
        return (
          <div key={m.id} className="border-t border-garis-kartu pt-3.5">
            <Sel atas={`${m.meeting_number}. ${judulModul(m)}`} bawah={judulTugas(c, m) || "Tanpa tugas"} />
            <p className="mt-1.5 flex gap-2"><Lencana nada={t?.status === "graded" ? "hijau" : t ? "kuning" : "abu"}>Tugas {t?.status === "graded" ? t.score : t ? "menunggu" : "–"}</Lencana><Lencana nada={k ? "biru" : "abu"}>Kuis {k?.score ?? "–"}</Lencana></p>
            {t?.feedback && <p className="mt-1.5 text-[13px] text-redup">{t.feedback}</p>}
          </div>
        );
      })}
    </Laci>
  );
}
