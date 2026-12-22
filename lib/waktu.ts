/** Semua jam di ITLG memakai WIB (UTC+7), tidak bergantung zona waktu perangkat. */
export const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
export const HARI_PANJANG = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const WIB = 7 * 3600_000;

/** Tanggal yang bagian UTC-nya berisi jam dinding WIB. */
export const wib = (t: Date | string | number = Date.now()) => new Date(new Date(t).getTime() + WIB);
const dua = (n: number) => String(n).padStart(2, "0");

/** 0 = Senin … 6 = Minggu. */
export const indeksHari = (t?: Date | string | number) => (wib(t).getUTCDay() + 6) % 7;

export const jam = (t?: Date | string | number) => {
  const d = wib(t);
  return `${dua(d.getUTCHours())}:${dua(d.getUTCMinutes())}`;
};
export const tanggal = (t?: Date | string | number) => {
  const d = wib(t);
  return `${dua(d.getUTCDate())} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
/** "Sen, 28 Sep 2026" */
export const hariTanggal = (t?: Date | string | number) => `${HARI[indeksHari(t)]}, ${tanggal(t)}`;
export const tanggalPanjang = (t?: Date | string | number) => {
  const d = wib(t);
  return `${HARI_PANJANG[indeksHari(t)]}, ${d.getUTCDate()} ${BULAN_PANJANG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const tanggalJam = (t?: Date | string | number) => `${tanggal(t)}, ${jam(t)} WIB`;
/** "2026-12-22" untuk kolom DATE dan <input type="date">. */
export const isoTanggal = (t?: Date | string | number) => wib(t).toISOString().slice(0, 10);

/** Gabungkan nilai <input type="date"> dan <input type="time"> (WIB) menjadi waktu. */
export const dariInput = (tgl: string, waktu: string) => new Date(`${tgl}T${waktu}:00+07:00`);

/** Ubah "Batas 10:30 WIB, 12 Okt 2026" menjadi waktu; null bila bukan tenggat. */
export function bacaTenggat(label: string): Date | null {
  const m = /(\d{1,2})[:.](\d{2}).*?(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})/.exec(label);
  if (!m) return null;
  const nama = m[4].toLowerCase() === "agt" ? "agu" : m[4].toLowerCase();
  const bln = BULAN.findIndex((b) => b.toLowerCase() === nama);
  if (bln < 0) return null;
  return new Date(Date.UTC(+m[5], bln, +m[3], +m[1], +m[2]) - WIB);
}

/** "Batas 10:30 WIB, 12 Okt 2026" */
export const labelTenggat = (t: Date) => `Batas ${jam(t)} WIB, ${tanggal(t)}`;

export function lalu(t: string): string {
  const mnt = Math.floor((Date.now() - new Date(t).getTime()) / 60000);
  if (mnt < 1) return "Baru saja";
  if (mnt < 60) return `${mnt} menit lalu`;
  if (mnt < 1440) return `${Math.floor(mnt / 60)} jam lalu`;
  if (mnt < 2880) return `Kemarin, ${jam(t)}`;
  return tanggal(t);
}

/** "3 hari 5 jam", "1 jam 20 menit", "12 menit" */
export function durasi(ms: number): string {
  const mnt = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(mnt / 1440);
  const j = Math.floor((mnt % 1440) / 60);
  const m = mnt % 60;
  if (h > 0) return j > 0 ? `${h} hari ${j} jam` : `${h} hari`;
  if (j > 0) return m > 0 ? `${j} jam ${m} menit` : `${j} jam`;
  return `${Math.max(1, m)} menit`;
}

/** Detik menjadi "41:20" atau "1:02:05". */
export function menitDetik(detik: number): string {
  const s = Math.max(0, Math.floor(detik));
  const j = Math.floor(s / 3600);
  const sisa = `${dua(Math.floor((s % 3600) / 60))}:${dua(s % 60)}`;
  return j > 0 ? `${j}:${sisa}` : sisa;
}
