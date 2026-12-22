import { bobot, course, desimal, hadirKelas, pertemuanDari, judulModul, presensiPertemuan, ratingKelas, rekapNilai, rerataKelas, ringkasBobot, tanggalPertemuan, validasi } from "../hitung";
import type { Unduhan } from "../jenis";
import { db } from "../supabase";
import { isoTanggal, tanggalJam } from "../waktu";
import { simpanBlob, ukuran } from "./berkas";
import { kiniIso, kirim, type K } from "./dasar";

type Isi = string | number;
export type Lembar = { nama: string; judul: string; sub?: string; kepala: string[]; baris: Isi[][] };
export type FormatLaporan = "XLSX" | "PDF";

const STATUS = { draft: "Menunggu", pending: "Menunggu", revision_requested: "Revisi Diminta", validated: "Tervalidasi" };
const KEPALA_NILAI = ["Praktikan", "NIM", "Tugas", "Kuis", "UTS", "UAS", "Presensi", "Nilai Akhir", "Huruf"];

const lembarNilai = ({ d }: Pick<K, "d">, id: string): Lembar => ({
  nama: course(d, id)!.name,
  judul: `Nilai Akhir ${course(d, id)!.name}`,
  sub: `Bobot: ${ringkasBobot(bobot(d, id))} • Status: ${STATUS[validasi(d, id).status]}`,
  kepala: KEPALA_NILAI,
  baris: rekapNilai(d, id).map((b) => [b.nama, b.nim, b.tugas ?? "–", b.kuis ?? "–", b.uts ?? "–", b.uas ?? "–", b.presensi === null ? "–" : `${b.presensi}%`, b.akhir ?? "–", b.huruf]),
});

/** Susun laporan dari data yang sama dengan yang tampil di layar. */
export function susunLaporan({ d }: Pick<K, "d">, id: string, bagian: Set<number>): Lembar[] {
  const cs = id ? [course(d, id)!] : d.courses;
  const out: Lembar[] = [
    {
      nama: "Ringkasan",
      judul: "Ringkasan Praktikum",
      kepala: ["Praktikum", "Asisten", "Kehadiran", "Rata-rata Nilai", "Status Validasi", "Rating Asisten"],
      baris: cs.map((c) => {
        const h = hadirKelas(d, c.id);
        const r = ratingKelas(d, c.id).rata;
        return [c.name, c.asisten_name, h === null ? "–" : `${h}%`, desimal(rerataKelas(d, c.id)), STATUS[validasi(d, c.id).status], r === null ? "–" : `${desimal(r)} / 5`];
      }),
    },
  ];
  if (bagian.has(0)) {
    out.push({
      nama: "Pelaksanaan",
      judul: "Rekap Pelaksanaan Praktikum",
      kepala: ["Praktikum", "Pertemuan", "Modul", "Tanggal", "Hadir", "Izin", "Alpa"],
      baris: cs.flatMap((c) =>
        pertemuanDari(d, c.id).map((m) => {
          const p = presensiPertemuan(d, c.id, m.meeting_number);
          return [c.name, m.meeting_number, judulModul(m), tanggalPertemuan(m), ...["hadir", "izin", "alpa"].map((s) => (p.length ? p.filter((x) => x.status === s).length : "–"))];
        }),
      ),
    });
  }
  if (bagian.has(1)) out.push(...cs.map((c) => lembarNilai({ d }, c.id)));
  if (bagian.has(2)) {
    out.push({
      nama: "Kedisiplinan Asisten",
      judul: "Rekap Kedisiplinan Asisten",
      kepala: ["Asisten", "Shift", "Praktikum", "Ruangan", "Kedisiplinan"],
      baris: d.shift.map((s) => [s.asisten_name, `${s.day_label} • ${s.time_range}`, s.course_name, s.room, `${s.discipline_pct}%`]),
    });
  }
  return out;
}

async function buatXlsx(isi: Lembar[]): Promise<Blob> {
  const { default: tulis } = await import("write-excel-file/browser");
  const nama = new Set<string>();
  return tulis(
    isi.map((l) => {
      // Nama lembar Excel paling panjang 31 huruf, tanpa tanda baca tertentu, dan harus unik.
      let sheet = l.nama.replace(/[\\/?*[\]:]/g, " ").slice(0, 28);
      while (nama.has(sheet)) sheet += "'";
      nama.add(sheet);
      return {
        sheet,
        columns: l.kepala.map((k, i) => ({ width: Math.min(44, Math.max(k.length, ...l.baris.map((b) => String(b[i] ?? "").length)) + 3) })),
        data: [
          [{ value: l.judul, fontWeight: "bold" as const, fontSize: 14 }],
          [{ value: l.sub ?? "Laporan Praktikum ITLG • Fasilkom-TI USU" }],
          [],
          l.kepala.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#850909", textColor: "#FFFFFF" })),
          ...l.baris.map((b) => b.map((value) => (typeof value === "number" ? { value, type: Number } : { value, type: String }))),
        ],
      };
    }),
  ).toBlob();
}

async function buatPdf(isi: Lembar[], oleh: string): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const pdf = new jsPDF({ orientation: "landscape", format: "a4" });
  // Huruf bawaan PDF tidak punya tanda "–".
  const aman = (x: Isi) => String(x).replace(/[–—]/g, "-");
  pdf.setFontSize(15).setFont("helvetica", "bold").text("Laporan Praktikum ITLG", 14, 16);
  pdf.setFontSize(10).setFont("helvetica", "normal").text(`Fasilkom-TI USU • ${tanggalJam()} • ${oleh}`, 14, 22);
  let y = 30;
  for (const l of isi) {
    if (y > 165) {
      pdf.addPage();
      y = 18;
    }
    pdf.setFontSize(12).setFont("helvetica", "bold").text(aman(l.judul), 14, y);
    if (l.sub) pdf.setFontSize(9).setFont("helvetica", "normal").text(aman(l.sub), 14, y + 5);
    autoTable(pdf, {
      startY: y + (l.sub ? 8 : 4),
      head: [l.kepala],
      body: l.baris.length ? l.baris.map((b) => b.map(aman)) : [["Belum ada data"]],
      headStyles: { fillColor: [133, 9, 9] },
      styles: { fontSize: 9, cellPadding: 2 },
      margin: { left: 14, right: 14 },
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  }
  return pdf.output("blob");
}

/** Buat berkas, unduh, lalu catat di riwayat unduhan. */
export async function unduhLaporan(k: K, isi: Lembar[], label: string, format: FormatLaporan) {
  const blob = format === "XLSX" ? await buatXlsx(isi) : await buatPdf(isi, k.saya.full_name);
  const nama = `Laporan_${label.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "")}_${isoTanggal().replace(/-/g, "")}.${format.toLowerCase()}`;
  simpanBlob(blob, nama);
  await kirim(
    db().from("report_downloads").insert({ title: `Laporan ${label}`, course_name: label, file_name: nama, format, size_label: ukuran(blob.size), downloaded_by: k.saya.full_name, created_at: kiniIso() }),
    "Berkas terunduh, tetapi riwayatnya gagal dicatat.",
  );
  return nama;
}

export const unduhRekap = (k: K, id: string) => unduhLaporan(k, [lembarNilai(k, id)], `Nilai ${course(k.d, id)!.name}`, "XLSX");

/** Unduh ulang memakai data terbaru untuk praktikum yang sama. */
export function unduhUlang(k: K, u: Unduhan) {
  const nama = u.course_name.replace(/^Nilai /, "").split(" • ")[0];
  const c = k.d.courses.find((x) => x.name === nama);
  const isi = c && u.course_name.startsWith("Nilai ") ? [lembarNilai(k, c.id)] : susunLaporan(k, c?.id ?? "", new Set([0, 1, 2]));
  return unduhLaporan(k, isi, u.course_name, u.format === "PDF" ? "PDF" : "XLSX");
}
