"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Data, Profil, Sesi } from "./jenis";
import { db, terkonfigurasi } from "./supabase";

type Kunci = keyof Omit<Data, "kunci" | "qrLama">;

/** Tabel yang dibaca web: sama dengan yang dibaca aplikasi mobile. */
const TABEL: Record<Kunci, { tabel: string; urut?: string; turun?: boolean; batas?: number }> = {
  courses: { tabel: "praktikum_courses", urut: "sort_order" },
  meetings: { tabel: "praktikum_meetings", urut: "id" },
  tugas: { tabel: "tugas_submissions", urut: "updated_at", turun: true },
  kuis: { tabel: "kuis_attempts", urut: "submitted_at", turun: true },
  soal: { tabel: "quiz_questions", urut: "id" },
  ratings: { tabel: "asisten_ratings", urut: "id" },
  sesi: { tabel: "attendance_sessions", urut: "started_at", turun: true },
  presensi: { tabel: "attendance_records", urut: "recorded_at", turun: true },
  izin: { tabel: "leave_requests", urut: "created_at", turun: true },
  labs: { tabel: "labs", urut: "name" },
  meja: { tabel: "lab_desks", urut: "id" },
  tiket: { tabel: "lab_tickets", urut: "created_at", turun: true },
  software: { tabel: "lab_software", urut: "id" },
  jadwal: { tabel: "praktikum_schedules", urut: "id" },
  pengumuman: { tabel: "announcements", urut: "created_at", turun: true, batas: 100 },
  ruang: { tabel: "room_booking_requests", urut: "created_at", turun: true },
  shift: { tabel: "lab_shifts", urut: "id" },
  tukar: { tabel: "shift_swap_requests", urut: "created_at", turun: true },
  kode: { tabel: "assistant_access_codes", urut: "id" },
  validasi: { tabel: "grade_validations", urut: "course_id" },
  bobot: { tabel: "grade_weights", urut: "course_id" },
  sanggah: { tabel: "grade_appeals", urut: "created_at", turun: true },
  arahan: { tabel: "assistant_followups", urut: "created_at", turun: true },
  unduhan: { tabel: "report_downloads", urut: "created_at", turun: true, batas: 50 },
  notif: { tabel: "notifications", urut: "created_at", turun: true, batas: 100 },
  dibaca: { tabel: "notification_reads", urut: "notification_id" },
  ujian: { tabel: "praktikum_exams", urut: "id" },
  hasil: { tabel: "exam_submissions", urut: "updated_at", turun: true },
};
const SEMUA = Object.keys(TABEL) as Kunci[];
const HALAMAN = 1000;

/** Ambil semua baris satu tabel. Tabel yang belum dimigrasi dianggap kosong. */
async function ambil(k: Kunci, nim: string): Promise<unknown[]> {
  const { tabel, urut, turun, batas } = TABEL[k];
  const hasil: unknown[] = [];
  for (let dari = 0; ; dari += HALAMAN) {
    let q = db().from(tabel).select("*");
    if (k === "dibaca") q = q.eq("user_identifier", nim);
    if (urut) q = q.order(urut, { ascending: !turun });
    const { data, error } = await q.range(dari, dari + (batas ?? HALAMAN) - 1);
    if (error) {
      if (["42P01", "PGRST205"].includes(error.code)) return [];
      throw error;
    }
    hasil.push(...data);
    if (batas || data.length < HALAMAN) return hasil;
  }
}

async function ambilKunci(): Promise<Data["kunci"]> {
  const { data, error } = await db().rpc("itlg_kunci_jawaban");
  if (error) {
    if (["PGRST202", "42883"].includes(error.code)) return {};
    throw error;
  }
  return data ?? {};
}

/** Ingat token yang baru diganti, untuk yang memindai tepat saat QR berganti. Sesi yang dibuka ulang mulai dari kosong. */
function ingatQr(lama: Data | null, baru: Sesi[]): Data["qrLama"] {
  const isi: Data["qrLama"] = {};
  for (const s of baru) {
    const x = lama?.sesi.find((y) => y.id === s.id && y.started_at === s.started_at);
    const token = x && x.qr_token !== s.qr_token ? x.qr_token : x && lama?.qrLama[s.id];
    if (token) isi[s.id] = token;
  }
  return isi;
}

type Konteks = {
  /** undefined: sesi sedang diperiksa; null: belum masuk. */
  saya: Profil | null | undefined;
  d: Data | null;
  galat: string | null;
  muat: (...k: (Kunci | "kunci")[]) => Promise<void>;
  setSaya: (p: Profil | null) => void;
};
const Ctx = createContext<Konteks | null>(null);

export function PenyediaData({ children }: { children: ReactNode }) {
  const [saya, setSayaState] = useState<Profil | null | undefined>(terkonfigurasi ? undefined : null);
  const [d, setD] = useState<Data | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const nim = saya?.identifier ?? "";
  const nimRef = useRef(nim);
  useEffect(() => {
    nimRef.current = nim;
  }, [nim]);

  const setSaya = useCallback((p: Profil | null) => {
    if (!p) setD(null);
    setSayaState(p);
  }, []);

  const muat = useCallback(async (...k: (Kunci | "kunci")[]) => {
    const milik = nimRef.current;
    if (!milik) return;
    const daftar = k.length ? k : [...SEMUA, "kunci" as const];
    const isi = await Promise.all(daftar.map((x) => (x === "kunci" ? ambilKunci() : ambil(x, milik))));
    if (nimRef.current !== milik) return;
    const baru = Object.fromEntries(daftar.map((x, i) => [x, isi[i]])) as Partial<Data>;
    setD((lama) => (lama || !k.length ? ({ ...lama, ...baru, qrLama: baru.sesi ? ingatQr(lama, baru.sesi) : (lama?.qrLama ?? {}) } as Data) : lama));
  }, []);

  // Pulihkan sesi yang tersimpan di peramban.
  useEffect(() => {
    if (!terkonfigurasi) return;
    let batal = false;
    (async () => {
      const { data } = await db().auth.getSession();
      const id = data.session?.user.id;
      // Sesi pemulihan kata sandi bukan sesi masuk.
      if (!id || sessionStorage.getItem("itlg-pemulihan")) return !batal && setSayaState(null);
      const { data: p } = await db().from("profiles").select("*").eq("id", id).maybeSingle();
      if (!batal) setSayaState((p as Profil) ?? null);
    })().catch(() => !batal && setSayaState(null));
    const { data: s } = db().auth.onAuthStateChange((e) => {
      if (e === "SIGNED_OUT") setSaya(null);
    });
    return () => {
      batal = true;
      s.subscription.unsubscribe();
    };
  }, [setSaya]);

  // Muat data setelah masuk, lalu ikuti perubahan dari web maupun mobile secara langsung.
  useEffect(() => {
    if (!nim) return;
    const pesan = "Data gagal dimuat. Periksa koneksi internet lalu coba lagi.";
    muat().then(
      () => setGalat(null),
      () => setGalat(pesan),
    );
    const keKunci = new Map(SEMUA.map((k) => [TABEL[k].tabel, k]));
    const antre = new Set<Kunci>();
    let jeda: ReturnType<typeof setTimeout> | undefined;
    const kanal = db()
      .channel("itlg-web")
      .on("postgres_changes", { event: "*", schema: "public" }, (p) => {
        const k = keKunci.get(p.table);
        if (!k) return;
        antre.add(k);
        clearTimeout(jeda);
        jeda = setTimeout(() => {
          const daftar: (Kunci | "kunci")[] = [...antre];
          if (["soal", "ujian", "kuis", "hasil"].some((x) => antre.has(x as Kunci))) daftar.push("kunci");
          antre.clear();
          muat(...daftar).catch(() => {});
        }, 250);
      })
      .subscribe();
    const segarkan = () => document.visibilityState === "visible" && muat().then(() => setGalat(null), () => {});
    document.addEventListener("visibilitychange", segarkan);
    return () => {
      clearTimeout(jeda);
      document.removeEventListener("visibilitychange", segarkan);
      db().removeChannel(kanal);
    };
  }, [nim, muat]);

  const nilai = useMemo(() => ({ saya, d, galat, muat, setSaya }), [saya, d, galat, muat, setSaya]);
  return <Ctx.Provider value={nilai}>{children}</Ctx.Provider>;
}

export function useSesi() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSesi dipakai di luar PenyediaData");
  return c;
}

/** Untuk halaman di dalam kerangka: profil dan data sudah pasti ada. */
export function useData() {
  const { saya, d, muat } = useSesi();
  if (!saya || !d) throw new Error("useData dipakai sebelum data siap");
  return { saya, d, muat };
}
