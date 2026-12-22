import type { Berkas, Bobot, Data, HasilUjian, Kuis, Pertemuan, Praktikum, Presensi, Sesi, Shift, Soal, StatusHadir, Tugas, Ujian } from "./jenis";
import { bacaTenggat, wib } from "./waktu";

/** Perhitungan di berkas ini sama dengan layanan *_sync_service.dart di ITLG Mobile. */

export type StatusPertemuan = StatusHadir | "belum" | "upcoming";

export const inisial = (nama: string) => {
  const p = nama.replace(/\b(Dr|Ir|Prof|Eng|M|S)\./g, "").replace(/,.*$/, "").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  return (p.length === 1 ? p[0].slice(0, 2) : p[0][0] + p[1][0]).toUpperCase();
};
export const namaDepan = (nama: string) => {
  const bersih = nama.replace(/\b(Ir|Prof|Eng)\.\s*/g, "").trim();
  return bersih.startsWith("Dr.") ? bersih.split(/\s+/).slice(0, 2).join(" ") : bersih.split(/\s+/)[0];
};
export const samaNama = (a: string, b: string) => a.trim() !== "" && a.trim().toLowerCase() === b.trim().toLowerCase();
export const rerata = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null);
export const desimal = (n: number | null) => (n === null ? "–" : n.toFixed(1).replace(".", ","));

export const course = (d: Data, id: string) => d.courses.find((c) => c.id === id);
export const pertemuanDari = (d: Data, id: string) => d.meetings.filter((m) => m.course_id === id).sort((a, b) => a.meeting_number - b.meeting_number);
export const pertemuan = (d: Data, id: string, n: number) => d.meetings.find((m) => m.course_id === id && m.meeting_number === n);
/** "Modul 4 • State Management" menjadi "State Management". */
export const judulModul = (m: Pertemuan) => m.module_title.split(" • ").pop() ?? m.module_title;
/** "Sen, 28 Sep 2026" */
export const tanggalPertemuan = (m: Pertemuan) => m.date_label.split(" • ")[0];

export const judulTugas = (c: Praktikum, m: Pertemuan) => m.tugas_title || (m.meeting_number === 4 ? c.tugas_title : "");
export const tenggatTugas = (c: Praktikum, m: Pertemuan) => m.tugas_deadline || (m.meeting_number === 4 ? c.tugas_deadline : "");
export const judulKuis = (c: Praktikum, m: Pertemuan) => m.kuis_title || (m.meeting_number === 4 ? c.pre_test_title : "");

/** Lampiran modul; data lama hanya menyimpan nama berkasnya. */
export const berkasMateri = (m: Pertemuan): Berkas[] => (m.lampiran_json?.modul?.length ? m.lampiran_json.modul : m.materi_file ? [{ name: m.materi_file, meta: `Berkas materi pertemuan ${m.meeting_number}` }] : []);

export const terkumpul = (t: Tugas) => t.status === "submitted" || t.status === "graded";
export const tugasMilik = (d: Data, id: string, n: number, nim: string) =>
  d.tugas.find((t) => t.course_id === id && t.meeting_number === n && t.user_identifier === nim && terkumpul(t));
export const kuisMilik = (d: Data, id: string, n: number, nim: string): Kuis | undefined =>
  d.kuis.find((k) => k.course_id === id && k.meeting_number === n && k.user_identifier === nim);
export const nilaiTugas = (t?: Tugas) => (t?.status === "graded" ? t.score : null);

/** Soal pertemuan ini, atau soal umum praktikum (pertemuan 0) bila asisten belum menulisnya. */
export function soalUntuk(d: Data, id: string, n: number): Soal[] {
  const urut = (x: number) => d.soal.filter((s) => s.course_id === id && s.meeting_number === x).sort((a, b) => a.position - b.position);
  const milik = urut(n);
  return milik.length ? milik : urut(0);
}
/** Kunci jawaban dari server; null bila belum boleh dilihat. */
export const kunciKuis = (d: Data, s: Soal) => s.answer_index ?? d.kunci[`kuis:${s.course_id}:${s.meeting_number}`]?.[s.position] ?? null;
export const kunciUjian = (d: Data, u: Ujian, i: number) => u.questions_json[i]?.answer ?? d.kunci[`ujian:${u.id}`]?.[i] ?? null;

export function hariLewat(m: Pertemuan, kini = new Date()) {
  const tgl = /\d{1,2} [A-Za-z]{3} \d{4}/.exec(m.date_label)?.[0];
  const akhir = tgl ? bacaTenggat(`23:59 WIB, ${tgl}`) : null;
  return akhir !== null && akhir < kini;
}

export const presensiMilik = (d: Data, id: string, n: number, nim: string): Presensi | undefined =>
  d.presensi.find((p) => p.course_id === id && p.meeting_number === n && p.user_identifier === nim);
export const presensiPertemuan = (d: Data, id: string, n: number) => d.presensi.filter((p) => p.course_id === id && p.meeting_number === n);
const diadakan = (d: Data, id: string, n: number) =>
  presensiPertemuan(d, id, n).some((p) => p.status === "hadir" || (p.status === "alpa" && p.method !== "izin"));

/** Tanpa catatan padahal presensinya diadakan dan harinya sudah lewat berarti alpa. */
export function statusHadir(d: Data, m: Pertemuan, nim: string, kini = new Date()): StatusPertemuan {
  const p = presensiMilik(d, m.course_id, m.meeting_number, nim);
  if (p) return p.status;
  if (hariLewat(m, kini) && diadakan(d, m.course_id, m.meeting_number)) return "alpa";
  return m.attend_status === "upcoming" ? "upcoming" : "belum";
}

export function rekapHadir(d: Data, id: string, nim: string, kini = new Date()) {
  const r = { hadir: 0, izin: 0, alpa: 0 };
  for (const m of pertemuanDari(d, id)) {
    const s = statusHadir(d, m, nim, kini);
    if (s === "hadir" || s === "izin" || s === "alpa") r[s]++;
  }
  /** Izin yang disetujui tidak mengurangi persentase. */
  const persen = r.hadir + r.alpa === 0 ? null : Math.round((r.hadir * 100) / (r.hadir + r.alpa));
  return { ...r, persen };
}

/** Nilai tugas yang ikut direkap: 0 bila lewat batas tanpa dikumpulkan, null bila belum bisa dihitung. */
export function tugasDihitung(d: Data, c: Praktikum, m: Pertemuan, nim: string, kini: Date): number | null {
  const t = tugasMilik(d, c.id, m.meeting_number, nim);
  if (t) return nilaiTugas(t);
  if (!judulTugas(c, m)) return null;
  const batas = bacaTenggat(tenggatTugas(c, m));
  return batas && batas < kini ? 0 : null;
}
export function kuisDihitung(d: Data, c: Praktikum, m: Pertemuan, nim: string, kini: Date): number | null {
  const k = kuisMilik(d, c.id, m.meeting_number, nim);
  if (k) return k.score;
  if (m.meeting_number !== 4 && !m.kuis_title) return null;
  if (!soalUntuk(d, c.id, m.meeting_number).length) return null;
  return hariLewat(m, kini) ? 0 : null;
}

export const validasi = (d: Data, id: string) => d.validasi.find((v) => v.course_id === id) ?? { course_id: id, status: "pending" as const, revision_part: null, revision_note: null, validated_by: null, updated_at: "" };
export const tervalidasi = (d: Data, id: string) => validasi(d, id).status === "validated";
const waktuRekap = (d: Data, id: string) => {
  const v = validasi(d, id);
  return v.status === "validated" && v.updated_at ? new Date(v.updated_at) : new Date();
};

export const BOBOT_AWAL = { tugas_pct: 25, kuis_pct: 0, uts_pct: 25, uas_pct: 25, presensi_pct: 25, updated_by: null };
export const bobot = (d: Data, id: string): Bobot => d.bobot.find((b) => b.course_id === id) ?? { course_id: id, ...BOBOT_AWAL };
export const komponenBobot = (b: Bobot) =>
  [["Tugas", b.tugas_pct], ["Kuis", b.kuis_pct], ["UTS", b.uts_pct], ["UAS", b.uas_pct], ["Presensi", b.presensi_pct]] as [string, number][];
export const ringkasBobot = (b: Bobot) => komponenBobot(b).filter(([, p]) => p > 0).map(([n, p]) => `${n} ${p}%`).join(" • ");

type Skor = { tugas: number | null; kuis: number | null; uts: number | null; uas: number | null; presensi: number | null };
/** Komponen yang belum dinilai tidak ikut dihitung; bobot sisanya dinormalkan. */
export function nilaiAkhir(s: Skor, b: Bobot): number | null {
  const akademik: [number | null, number][] = [[s.tugas, b.tugas_pct], [s.kuis, b.kuis_pct], [s.uts, b.uts_pct], [s.uas, b.uas_pct]];
  if (akademik.some(([, p]) => p > 0) && !akademik.some(([n, p]) => p > 0 && n !== null)) return null;
  let jumlah = 0;
  let aktif = 0;
  for (const [n, p] of [...akademik, [s.presensi, b.presensi_pct] as [number | null, number]]) {
    if (p > 0 && n !== null) {
      jumlah += n * p;
      aktif += p;
    }
  }
  return aktif === 0 ? null : Math.min(100, Math.max(0, Math.round(jumlah / aktif)));
}

export const ujianDari = (d: Data, id: string) => d.ujian.filter((u) => u.course_id === id).sort((a, b) => (a.exam_kind === "uts" ? 0 : 1) - (b.exam_kind === "uts" ? 0 : 1));
export const hasilMilik = (d: Data, examId: string, nim: string): HasilUjian | undefined => d.hasil.find((h) => h.exam_id === examId && h.user_identifier === nim);
export const statusUjian = (u: Ujian, kini = Date.now()) =>
  kini < +new Date(u.open_at) ? "belum" : kini > +new Date(u.close_at) ? "tutup" : "buka";

function skorUjian(d: Data, id: string, jenis: "uts" | "uas", nim: string, kini: Date) {
  const u = d.ujian.find((x) => x.course_id === id && x.exam_kind === jenis);
  if (!u) return null;
  const h = hasilMilik(d, u.id, nim);
  if (!h) return new Date(u.close_at) > kini ? null : 0;
  return h.status === "graded" ? h.score : null;
}

export type BarisNilai = Skor & { nim: string; nama: string; akhir: number | null; huruf: string };

export const huruf = (n: number | null) =>
  n === null ? "–" : n >= 88 ? "A" : n >= 85 ? "A-" : n >= 80 ? "B+" : n >= 75 ? "B" : n >= 70 ? "B-" : n >= 65 ? "C+" : n >= 60 ? "C" : "D";

export function nilaiPraktikan(d: Data, id: string, nim: string, nama = ""): BarisNilai {
  const c = course(d, id);
  const kini = waktuRekap(d, id);
  const ms = pertemuanDari(d, id);
  const isi = (n: number | null): n is number => n !== null;
  const nomor = new Set(ms.map((m) => m.meeting_number));
  const tugas = c
    ? [
        ...ms.map((m) => tugasDihitung(d, c, m, nim, kini)),
        ...d.tugas.filter((t) => t.course_id === id && t.user_identifier === nim && !nomor.has(t.meeting_number)).map(nilaiTugas),
      ].filter(isi)
    : [];
  const kuis = c ? ms.map((m) => kuisDihitung(d, c, m, nim, kini)).filter(isi) : [];
  const tugasRata = rerata(tugas);
  const kuisRata = rerata(kuis);
  const uts = skorUjian(d, id, "uts", nim, kini);
  const uas = skorUjian(d, id, "uas", nim, kini);
  const presensi = rekapHadir(d, id, nim, kini).persen;
  const akhir = nilaiAkhir({ tugas: tugasRata, kuis: kuisRata, uts, uas, presensi }, bobot(d, id));
  return {
    nim,
    nama,
    tugas: tugasRata === null ? null : Math.round(tugasRata),
    kuis: kuisRata === null ? null : Math.round(kuisRata),
    uts,
    uas,
    presensi,
    akhir,
    huruf: huruf(akhir),
  };
}

/** Semua praktikan yang punya catatan di praktikum ini: NIM ke nama. */
export function pesertaDari(d: Data, id: string): Map<string, string> {
  const m = new Map<string, string>();
  const tambah = (nim: string, nama: string) => nim && !m.has(nim) && m.set(nim, nama);
  d.tugas.filter((t) => t.course_id === id && terkumpul(t)).forEach((t) => tambah(t.user_identifier, t.user_name));
  d.kuis.filter((t) => t.course_id === id).forEach((t) => tambah(t.user_identifier, t.user_name));
  d.presensi.filter((t) => t.course_id === id).forEach((t) => tambah(t.user_identifier, t.user_name));
  d.hasil.filter((t) => t.course_id === id).forEach((t) => tambah(t.user_identifier, t.user_name));
  return m;
}
export const rekapNilai = (d: Data, id: string): BarisNilai[] =>
  [...pesertaDari(d, id)].map(([nim, nama]) => nilaiPraktikan(d, id, nim, nama)).sort((a, b) => a.nama.localeCompare(b.nama));

export const rerataKelas = (d: Data, id: string) => rerata(d.tugas.filter((t) => t.course_id === id && t.status === "graded" && t.score !== null).map((t) => t.score as number));
export const hadirKelas = (d: Data, id: string) => {
  const p = d.presensi.filter((x) => x.course_id === id);
  return p.length ? Math.round((p.filter((x) => x.status === "hadir").length * 100) / p.length) : null;
};
export function ratingKelas(d: Data, id: string) {
  const r = d.ratings.filter((x) => x.course_id === id);
  return { rata: rerata(r.map((x) => (x.rating_materi + x.rating_penjelasan + x.rating_waktu + x.rating_kesigapan) / 4)), jumlah: r.length };
}

/** Praktikan dengan kehadiran < 75% atau rata-rata nilai tugas < 70. */
export function berisiko(d: Data) {
  const out: { nim: string; nama: string; course: Praktikum; hadir: number; nilai: number | null; tinggi: boolean; rekap: ReturnType<typeof rekapHadir> }[] = [];
  for (const c of d.courses) {
    for (const [nim, nama] of pesertaDari(d, c.id)) {
      const rekap = rekapHadir(d, c.id, nim);
      const hadir = rekap.persen ?? 100;
      const rata = rerata(d.tugas.filter((t) => t.course_id === c.id && t.user_identifier === nim && t.status === "graded" && t.score !== null).map((t) => t.score as number));
      const nilai = rata === null ? null : Math.round(rata);
      const rendahHadir = hadir < 75;
      const rendahNilai = nilai !== null && nilai < 70;
      if (rendahHadir || rendahNilai) out.push({ nim, nama, course: c, hadir, nilai, tinggi: rendahHadir && rendahNilai, rekap });
    }
  }
  return out.sort((a, b) => Number(b.tinggi) - Number(a.tinggi) || a.hadir - b.hadir);
}

export const akhirPresensi = (s: Sesi) => +new Date(s.started_at) + s.duration_minutes * 60000;
export const sesiAktif = (d: Data) => d.sesi.filter((s) => s.status === "active" && +new Date(s.started_at) <= Date.now() + 300_000);
export const sesiUntuk = (d: Data, id: string, n: number) => sesiAktif(d).find((s) => s.course_id === id && s.meeting_number === n);
export const kunciSesi = (s: Sesi) => `${s.course_id.toUpperCase()}-PERTEMUAN-${s.meeting_number}`;

export function jarakMeter(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** Presensi shift hanya berlaku di minggu saat dicatat (WIB, mulai Minggu). */
export function shiftKini(s: Shift): Shift {
  const kosong = { ...s, attendance_status: "belum" as const, check_in_time: null };
  if (!s.attendance_date) return kosong;
  const n = wib();
  const hari = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
  const minggu = hari - n.getUTCDay() * 86400000;
  const catat = Date.parse(s.attendance_date + "T00:00:00Z");
  return catat >= minggu && catat < minggu + 7 * 86400000 ? s : kosong;
}
export const anggotaShift = (s: Shift, nama: string) => samaNama(s.asisten_name, nama) || samaNama(s.partner_name, nama);
export const labelShift = (s: Shift) => `${s.day_label} • ${s.time_range.split("–")[0].trim()}`;
export const pilihanShift = (s: Shift) => `${s.day_label} • ${s.time_range.replace(" WIB", "")} • ${s.room}`;
/** "TIF 3001 - Kom C (Sesi C1)" menjadi "C1". */
export const sesiKom = (kelas: string) => /Sesi (\w+)/.exec(kelas)?.[1] ?? "";

export const spesifikasi = (spec: string) => {
  const [cpu, ram, disk] = spec.split(" • ");
  return [["Prosesor", cpu], ["Memori", ram], ["Penyimpanan", disk]].filter(([, v]) => v) as [string, string][];
};

/** Jendela sesi menurut jadwal (WIB), supaya sesi yang lupa ditutup asisten tidak terus tampil. */
export function jendelaSesi(d: Data, s: Sesi) {
  const mulai = +new Date(s.started_at);
  const buka = wib(mulai);
  const hari = (buka.getUTCDay() + 6) % 7;
  const menitBuka = buka.getUTCHours() * 60 + buka.getUTCMinutes();
  const m = (j: string) => Number(j.split(":")[0]) * 60 + Number(j.split(":")[1] ?? 0);
  const cocok = d.jadwal
    .filter((j) => j.course_id === s.course_id && j.day_index === hari && menitBuka >= m(j.start_time) - 60 && menitBuka < m(j.end_time))
    .sort((a, b) => Math.abs(m(a.start_time) - menitBuka) - Math.abs(m(b.start_time) - menitBuka))[0];
  const akhir = cocok ? mulai - (mulai % 60000) + (m(cocok.end_time) - menitBuka) * 60000 : mulai + 100 * 60000;
  const kini = wib();
  const hariIni = buka.toISOString().slice(0, 10) === kini.toISOString().slice(0, 10);
  return { jadwal: cocok, akhir, buka: s.status === "active" && hariIni && Date.now() < akhir };
}
/** Sesi yang sedang berjalan hari ini, terbaru lebih dulu. */
export const sesiBerjalan = (d: Data) => sesiAktif(d).filter((s) => jendelaSesi(d, s).buka);
