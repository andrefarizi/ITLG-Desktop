import type { Berkas } from "../jenis";
import { BUCKET, db } from "../supabase";

export const ukuran = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
export const ekstensi = (nama: string) => (nama.includes(".") ? nama.split(".").pop()!.toLowerCase() : "");

export function periksaBerkas(f: File, izin: string[], maksMb: number) {
  const boleh = izin.includes("jpg") ? [...izin, "jpeg"] : izin;
  if (!boleh.includes(ekstensi(f.name))) throw new Error(`Format berkas tidak didukung. Format diizinkan: ${izin.map((x) => x.toUpperCase()).join(", ")}`);
  if (f.size > maksMb * 1048576) throw new Error(`Ukuran berkas melebihi batas maksimal ${maksMb} MB.`);
}

/** Unggah ke bucket itlg-uploads dengan pola nama yang sama dengan aplikasi mobile. */
export async function unggah(folder: string, f: File): Promise<Required<Berkas>> {
  const path = `${folder}/${Date.now()}_${f.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await db().storage.from(BUCKET).upload(path, f, { contentType: f.type || "application/octet-stream" });
  if (error) {
    console.error("[ITLG]", error);
    throw new Error(`${f.name} gagal diunggah. Periksa koneksi lalu coba lagi.`);
  }
  return { name: f.name, meta: `${ekstensi(f.name).toUpperCase()} • ${ukuran(f.size)} • Tersimpan di server`, path };
}

export const alamat = (path: string) => (/^https?:/.test(path) ? path : db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl);

/** Cari berkas yang hanya tersimpan namanya (misalnya surat izin) di folder unggahan. */
export async function cari(nama: string, folder: string): Promise<string | null> {
  const { data } = await db().storage.from(BUCKET).list(folder, { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
  const aman = nama.replace(/[^a-zA-Z0-9._-]/g, "_");
  const cocok = data?.find((x) => x.name === aman || x.name.replace(/^\d+_/, "") === aman);
  return cocok ? `${folder}/${cocok.name}` : null;
}

export async function unduh(path: string, nama: string) {
  const r = await fetch(alamat(path));
  if (!r.ok) throw new Error(`${nama} tidak ditemukan di server.`);
  simpanBlob(await r.blob(), nama);
}

export function simpanBlob(b: Blob, nama: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
