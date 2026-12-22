import type { Peran, Profil } from "../jenis";
import { db } from "../supabase";
import { kiniIso, kirim } from "./dasar";

export const SALAH_MASUK = "Peran, nomor induk, atau kata sandi tidak sesuai.";
const AMAN = /^[\w.@+-]+$/;
export const emailUsu = (e: string) => /^[\w.+-]+@students\.usu\.ac\.id$/i.test(e.trim());

async function cariProfil(id: string): Promise<Profil | null> {
  const { data, error } = await db().from("profiles").select("*").or(`identifier.eq.${id},email.eq.${id.toLowerCase()}`).maybeSingle();
  if (error) throw new Error("Gagal terhubung ke server. Periksa koneksi internet Anda.");
  return data as Profil | null;
}

/** Masuk dengan NIM/NIP atau email kampus. Pesan gagal sengaja sama agar tidak membocorkan akun. */
export async function masuk(nomor: string, sandi: string, peran: Peran): Promise<Profil> {
  const id = nomor.trim();
  if (!id || !sandi || !AMAN.test(id) || (id.includes("@") && !emailUsu(id))) throw new Error(SALAH_MASUK);
  const p = await cariProfil(id);
  if (!p || p.role !== peran || !emailUsu(p.email)) throw new Error(SALAH_MASUK);
  const { error } = await db().auth.signInWithPassword({ email: p.email, password: sandi });
  if (error) throw new Error(error.name === "AuthRetryableFetchError" ? "Gagal terhubung ke server. Periksa koneksi internet Anda." : SALAH_MASUK);
  sessionStorage.removeItem("itlg-pemulihan");
  return p;
}

export const keluar = () => db().auth.signOut();

/** Kirim OTP hanya bila nomor induk dan email milik akun yang sama. */
export async function kirimOtp(nomor: string, email: string) {
  const e = email.trim().toLowerCase();
  if (!AMAN.test(nomor.trim())) throw new Error("Isi NIM atau NIP Anda.");
  if (!emailUsu(e)) throw new Error("Gunakan email @students.usu.ac.id.");
  const p = await cariProfil(nomor.trim());
  if (!p || p.email.toLowerCase() !== e) throw new Error("NIM/NIP dan email tidak cocok dengan akun mana pun.");
  const { error } = await db().auth.resetPasswordForEmail(e);
  if (error) {
    const m = error.message.toLowerCase();
    throw new Error(
      m.includes("rate limit") || m.includes("security purposes") || error.status === 429
        ? "Terlalu banyak permintaan OTP. Tunggu sebentar lalu coba lagi."
        : "Gagal mengirim kode OTP. Coba lagi beberapa saat.",
    );
  }
}

export async function cekOtp(email: string, kode: string) {
  sessionStorage.setItem("itlg-pemulihan", "1");
  const { data, error } = await db().auth.verifyOtp({ email: email.trim().toLowerCase(), token: kode.trim(), type: "recovery" });
  if (error || !data.session) {
    sessionStorage.removeItem("itlg-pemulihan");
    throw new Error("Kode OTP salah atau kedaluwarsa.");
  }
}

export function periksaSandi(baru: string, ulang: string) {
  if (baru.length < 8 || !/[A-Za-z]/.test(baru) || !/\d/.test(baru)) throw new Error("Gunakan minimal 8 karakter kombinasi huruf dan angka.");
  if (baru !== ulang) throw new Error("Konfirmasi kata sandi tidak sama.");
}

export async function sandiPemulihan(baru: string, ulang: string) {
  periksaSandi(baru, ulang);
  const { error } = await db().auth.updateUser({ password: baru });
  if (error) throw new Error(pesanSandi(error.message));
  await keluar();
  sessionStorage.removeItem("itlg-pemulihan");
}

export async function gantiSandi(saya: Profil, lama: string, baru: string, ulang: string) {
  periksaSandi(baru, ulang);
  const benar = await kirim(db().rpc("verify_user_password", { user_email: saya.email, current_password: lama }), "Kata sandi gagal diperiksa. Periksa koneksi lalu coba lagi.");
  if (!benar) throw new Error("Kata sandi saat ini tidak sesuai. Silakan periksa kembali.");
  const { error } = await db().auth.updateUser({ password: baru });
  if (error) throw new Error(pesanSandi(error.message));
}
const pesanSandi = (m: string) => (/different from the old/i.test(m) ? "Kata sandi baru harus berbeda dari kata sandi lama." : "Kata sandi gagal disimpan. Coba lagi.");

export async function ubahProfil(saya: Profil, isi: Partial<Pick<Profil, "full_name" | "phone" | "avatar_url">>): Promise<Profil> {
  await kirim(db().from("profiles").update({ ...isi, updated_at: kiniIso() }).eq("id", saya.id), "Profil gagal disimpan. Periksa koneksi lalu coba lagi.");
  return { ...saya, ...isi };
}
