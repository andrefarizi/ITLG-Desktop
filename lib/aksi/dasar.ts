import type { Data, Peran, Profil } from "../jenis";
import { db } from "../supabase";

/** Data dan akun yang dibutuhkan sebuah aksi. */
export type K = { d: Data; saya: Profil };

export const kiniIso = () => new Date().toISOString();

type Balasan<T> = PromiseLike<{ data: T; error: { message: string; code?: string } | null }>;
/** Jalankan permintaan; pesan penjaga dari database (P0001/42501 buatan sendiri) diteruskan apa adanya. */
export async function kirim<T>(q: Balasan<T>, pesan: string): Promise<T> {
  const { data, error } = await q;
  if (error) {
    console.error("[ITLG]", error);
    const dariServer = ["P0001", "42501"].includes(error.code ?? "") && !/row-level security|permission denied/i.test(error.message);
    throw new Error(dariServer ? error.message : pesan);
  }
  return data;
}

type Notif = {
  role: Peran;
  icon: string;
  title: string;
  body: string;
  target_key: string;
  course_id?: string;
  meeting_number?: number;
  course_name?: string;
  target_user?: string;
  important?: boolean;
};
/** Kirim notifikasi antarperan. Gagal di sini tidak membatalkan aksi utamanya. */
export async function notif(...n: Notif[]) {
  const { error } = await db()
    .from("notifications")
    .insert(n.map(({ role, important = false, ...sisa }) => ({ target_role: role, important, is_read: false, created_at: kiniIso(), ...bersih(sisa) })));
  if (error) console.warn("[ITLG] Notifikasi gagal dikirim:", error.message);
}
const bersih = (o: object) => ({ course_id: null, meeting_number: null, course_name: null, target_user: null, ...o });

export async function bacaNotif({ saya }: K, id: string[]) {
  if (!id.length) return;
  await kirim(
    db().from("notification_reads").upsert(id.map((x) => ({ notification_id: x, user_identifier: saya.identifier })), { onConflict: "notification_id,user_identifier" }),
    "Status notifikasi gagal disimpan.",
  );
}
