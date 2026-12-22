"use client";

import { Dua, Kartu, Kepala, KotakIkon, Lencana, Tombol, type Nada } from "@/components/dasar";
import { usePertemuan } from "@/lib/param";
import { judulKuis, judulModul, judulTugas, kuisMilik, sesiUntuk, soalUntuk, tenggatTugas, tugasMilik } from "@/lib/hitung";

export default function DetailPertemuan() {
  const { d, saya, c, m } = usePertemuan();
  const nim = saya.identifier;
  const n = m.meeting_number;
  const t = tugasMilik(d, c.id, n, nim);
  const k = kuisMilik(d, c.id, n, nim);
  const soal = soalUntuk(d, c.id, n).length;
  const sesi = sesiUntuk(d, c.id, n);
  const meja = sesi && d.meja.find((x) => x.lab_name === sesi.lab_name && x.booked_by_user_id === nim);
  const ke = `/praktikan/praktikum/${c.id}`;
  return (
    <>
      <Kepala jejak={[["Praktikum", "/praktikan/praktikum"], [c.name, ke], [`Pertemuan ${n}`]]} kembali={ke} judul={judulModul(m)} sub={`Pertemuan ${n} • ${m.date_label}`} />
      {m.description && <p>{m.description}</p>}
      <Dua
        kiri={
          <>
            <Bagian jenis="Materi" ikon="book_open" judul={m.materi_title || "Belum ada materi"} sub={m.materi_file || "Asisten belum mengunggah materi pertemuan ini."} aksi={m.materi_title && <Tombol href={`${ke}/${n}/materi`} ikon="eye">Lihat Materi</Tombol>} />
            <Bagian
              jenis="Tugas"
              ikon="clipboard"
              judul={judulTugas(c, m) || "Tidak ada tugas"}
              sub={tenggatTugas(c, m)}
              status={judulTugas(c, m) ? (t ? (t.status === "graded" ? [`Nilai ${t.score}`, "hijau"] : ["Sudah Dikumpulkan", "biru"]) : ["Belum Dikumpulkan", "kuning"]) : undefined}
              aksi={judulTugas(c, m) && <Tombol jenis={t ? "biasa" : "utama"} href={`${ke}/${n}/tugas`}>{t ? "Lihat Pengumpulan" : "Kumpulkan Tugas"}</Tombol>}
            />
            <Bagian
              jenis="Kuis"
              ikon="question"
              nada="biru"
              judul={judulKuis(c, m) || "Tidak ada kuis"}
              sub={judulKuis(c, m) ? `${soal} soal • ${m.kuis_durasi} menit` : ""}
              status={judulKuis(c, m) ? (k ? [`Skor ${k.score}`, "hijau"] : ["Belum Dikerjakan", "kuning"]) : undefined}
              aksi={judulKuis(c, m) && <Tombol jenis={k ? "biasa" : "utama"} href={`${ke}/${n}/kuis`}>{k ? "Lihat Hasil" : "Kerjakan Kuis"}</Tombol>}
            />
          </>
        }
        kanan={
          <Kartu judul="Meja Praktikum">
            <p className="text-lg font-bold text-tinta">{meja ? `Meja ${meja.desk_number}` : "Belum dipilih"}</p>
            <p className="mb-4 text-[13px] text-redup">{sesi ? sesi.lab_name : "Meja bisa dipilih saat sesi presensi dibuka."}</p>
            <Tombol penuh ikon="desktop_device" href="/praktikan/meja" disabled={!sesi}>{meja ? "Ubah Meja" : "Pilih Meja"}</Tombol>
          </Kartu>
        }
      />
    </>
  );
}

function Bagian({ jenis, ikon, nada = "merah", judul, sub, status, aksi }: { jenis: string; ikon: string; nada?: Nada; judul: string; sub?: string; status?: [string, Nada]; aksi?: React.ReactNode }) {
  return (
    <Kartu>
      <div className="flex flex-wrap items-center gap-4">
        <KotakIkon n={ikon} nada={nada} s={46} />
        <div className="min-w-0 flex-1 basis-60"><p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-redup">{jenis}{status && <Lencana nada={status[1]}>{status[0]}</Lencana>}</p><p className="mt-0.5 text-[15px] font-bold text-tinta">{judul}</p>{sub && <p className="text-[13px] text-redup">{sub}</p>}</div>
        {aksi}
      </div>
    </Kartu>
  );
}
