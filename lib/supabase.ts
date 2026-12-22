import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "";

export const terkonfigurasi = url.startsWith("http") && key.length > 0;
export const BUCKET = "itlg-uploads";

let klien: SupabaseClient | null = null;

/** Klien Supabase di peramban. Proyeknya sama dengan aplikasi ITLG Mobile. */
export function db(): SupabaseClient {
  if (!terkonfigurasi) {
    throw new Error("Supabase belum diatur. Salin .env.example menjadi .env.local lalu isi URL dan kuncinya.");
  }
  klien ??= createClient(url, key, { auth: { storageKey: "itlg-web-auth", detectSessionInUrl: false } });
  return klien;
}
