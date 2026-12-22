"use client";

import { useState } from "react";
import { Aksi, Dua, Info, Kartu, Kepala, KotakIkon, Lencana, Rincian, Tombol } from "@/components/dasar";
import { BarisBerkas } from "@/components/formulir";
import { Yakin, useAksi } from "@/components/umpan";
import { hapusMateri, NAMA_MATERI, type JenisMateri } from "@/lib/aksi/praktikum";
import { berkasMateri, judulKuis, judulModul, judulTugas, presensiPertemuan, sesiUntuk, soalUntuk, tenggatTugas, terkumpul } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";

export default function KelolaPertemuan() {
  const { d, c, m, muat } = usePertemuan();
  const { jalan, sibuk, toast } = useAksi();
  const [hapus, setHapus] = useState<JenisMateri | null>(null);
  const n = m.meeting_number;
  const ke = `/aslab/praktikum/${c.id}`;
  const antre = d.tugas.filter((t) => t.course_id === c.id && t.meeting_number === n && terkumpul(t) && t.status === "submitted").length;
  const kuis = d.kuis.filter((k) => k.course_id === c.id && k.meeting_number === n);
  const hadir = presensiPertemuan(d, c.id, n).filter((p) => p.status === "hadir").length;
  const isi: [string, string, string, string | undefined][] = [
    ["book_open", m.materi_title, m.materi_title ? m.description || "Materi praktikum" : "Belum ada modul untuk pertemuan ini.", undefined],
    ["clipboard", judulTugas(c, m), judulTugas(c, m) ? tenggatTugas(c, m) : "Belum ada tugas untuk pertemuan ini.", antre ? `${antre} perlu dinilai` : undefined],
    ["question", judulKuis(c, m), judulKuis(c, m) ? `${soalUntuk(d, c.id, n).length} soal • ${m.kuis_durasi} menit • ${kuis.length} peserta` : "Belum ada kuis untuk pertemuan ini.", undefined],
  ];
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], [`Pertemuan ${n}`]]} kembali={ke} judul={judulModul(m)} sub={`Pertemuan ${n} • ${m.date_label}`} />
      <Dua
        kiri={isi.map(([ikon, judul, sub, tanda], i) => {
          const alamat = `${ke}/${n}/ubah/${["modul", "tugas", "kuis"][i]}`;
          const berkas = i === 0 ? berkasMateri(m) : i === 1 ? (m.lampiran_json?.tugas ?? []) : [];
          return (
            <Kartu key={ikon}>
              <div className="flex flex-wrap items-center gap-4">
                <KotakIkon n={ikon} nada={i === 2 ? "biru" : "merah"} s={46} />
                <div className="min-w-0 flex-1 basis-56"><p className="flex items-center gap-2 text-xs font-semibold text-redup">{NAMA_MATERI[i]}{tanda && <Lencana nada="kuning">{tanda}</Lencana>}</p><p className="mt-0.5 text-[15px] font-bold text-tinta">{judul || `Tidak ada ${NAMA_MATERI[i].toLowerCase()}`}</p><p className="text-[13px] text-redup">{sub}</p></div>
                {judul ? (
                  <Aksi>
                    <Tombol kecil jenis="bahaya" onClick={() => setHapus(i as JenisMateri)}>Hapus</Tombol>
                    <Tombol kecil ikon="pencil" href={alamat}>Edit</Tombol>
                    {i === 1 && <Tombol kecil jenis="utama" href={`/aslab/penilaian/${c.id}/${n}`}>Evaluasi</Tombol>}
                    {i === 2 && <Tombol kecil jenis="utama" href={`${ke}/${n}/kuis`}>Lihat Hasil</Tombol>}
                  </Aksi>
                ) : <Tombol kecil ikon="plus" href={alamat}>Tambah {NAMA_MATERI[i]}</Tombol>}
              </div>
              {berkas.length > 0 && judul && <div className="mt-4 grid gap-3">{berkas.map((b, j) => <BarisBerkas key={j} b={b} folder={`materi/${c.id}/${i ? "tugas" : "modul"}`} />)}</div>}
            </Kartu>
          );
        })}
        kanan={
          <Kartu judul="Presensi">
            <Rincian isi={[["Status", sesiUntuk(d, c.id, n) ? "Sesi berlangsung" : "Sesi tidak aktif"], ["Hadir", `${hadir} praktikan`]]} />
            <div className="mt-4"><Tombol penuh ikon="qrcode" href={`/aslab/absensi/${c.id}/${n}`}>Buka Presensi</Tombol></div>
          </Kartu>
        }
      />
      {hapus !== null && (
        <Yakin
          judul={`Hapus ${NAMA_MATERI[hapus]}?`}
          isi={<><p>{isi[hapus][1]} tidak lagi tampil untuk praktikan.</p>{hapus > 0 && <div className="mt-3"><Info>Tugas dan jawaban yang sudah dikumpulkan tetap tersimpan.</Info></div>}</>}
          ya="Ya, Hapus"
          sibuk={sibuk}
          tutup={() => setHapus(null)}
          lanjut={() => jalan(async () => { await hapusMateri(m, hapus); await muat("meetings"); toast(`${NAMA_MATERI[hapus]} dihapus`); setHapus(null); })}
        />
      )}
    </>
  );
}
