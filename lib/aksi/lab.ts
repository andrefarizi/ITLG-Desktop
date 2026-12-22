import { kunciSesi } from "../hitung";
import type { Meja, Profil, Sesi, Software, Tiket } from "../jenis";
import { db } from "../supabase";
import { kiniIso, kirim, notif, type K } from "./dasar";

const ulangi = "Periksa koneksi lalu coba lagi.";
const kosong = { booked_by_user_id: null, booked_by_name: null, booked_at: null };

/** Meja diambil lewat fungsi atomik di server supaya dua praktikan tidak bentrok. */
export async function pilihMeja({ d, saya }: K, s: Sesi, nomor: number) {
  const r = await kirim(
    db().rpc("claim_or_move_desk", { p_lab_name: s.lab_name, p_desk_number: nomor, p_user_id: saya.identifier, p_user_name: saya.full_name, p_session_key: kunciSesi(s) }),
    `Meja gagal dipilih. ${ulangi}`,
  );
  if (!r?.success) throw new Error(r?.error ?? "Meja sudah ditempati praktikan lain.");
  // Satu praktikan hanya memakai satu meja, termasuk di lab lain.
  for (const m of d.meja.filter((x) => x.booked_by_user_id === saya.identifier && x.lab_name !== s.lab_name)) await lepasMeja(saya, m);
}

export async function lepasMeja(saya: Profil, m: Meja) {
  await kirim(
    db()
      .from("lab_desks")
      .update({ ...kosong, ...(m.status === "taken" ? { status: "available" } : {}), updated_at: kiniIso() })
      .eq("lab_name", m.lab_name)
      .eq("desk_number", m.desk_number),
    `Meja gagal dikosongkan. ${ulangi}`,
  );
  await kirim(
    db().from("desk_bookings").update({ status: "released" }).eq("lab_name", m.lab_name).eq("desk_number", m.desk_number).eq("user_identifier", saya.identifier).eq("status", "active"),
    `Meja gagal dikosongkan. ${ulangi}`,
  );
}

export async function kosongkanMejaSesi(lab: string) {
  await kirim(db().from("lab_desks").update({ ...kosong, status: "available", updated_at: kiniIso() }).eq("lab_name", lab).eq("status", "taken"), "Sesi ditutup, tetapi meja gagal dikosongkan.");
  await kirim(db().from("desk_bookings").update({ status: "released" }).eq("lab_name", lab).eq("status", "active"), "Sesi ditutup, tetapi meja gagal dikosongkan.");
}

const setMeja = (m: Meja, isi: Partial<Meja>) =>
  kirim(db().from("lab_desks").update({ ...isi, updated_at: kiniIso() }).eq("lab_name", m.lab_name).eq("desk_number", m.desk_number), `Perubahan meja gagal disimpan. ${ulangi}`);

export type LaporanBaru = Pick<Tiket, "lab_name" | "desk_number" | "pc_code" | "icon" | "category" | "title" | "description"> & { foto?: { name: string; path: string } };

export async function buatTiket({ d, saya }: K, isi: LaporanBaru): Promise<string> {
  const { foto, ...tiket } = isi;
  let nomor = Math.max(921, ...d.tiket.map((t) => Number(/\d+/.exec(t.ticket_code)?.[0] ?? 0)));
  let kode = "";
  // Nomor tiket unik; ulangi bila orang lain lebih dulu memakai nomor yang sama.
  for (let coba = 0; ; coba++) {
    kode = `#LK-${String(++nomor).padStart(4, "0")}`;
    const { error } = await db().from("lab_tickets").insert({
      ...tiket,
      ticket_code: kode,
      reporter_id: saya.identifier,
      reporter_name: saya.full_name,
      reporter_role: saya.role,
      photo_name: foto?.name ?? "tanpa_foto.jpg",
      photo_url: foto?.path ?? null,
      status: 0,
      handling_note: "",
    });
    if (!error) break;
    if (error.code !== "23505" || coba >= 4) {
      console.error("[ITLG]", error);
      throw new Error(`Laporan gagal dikirim. ${ulangi}`);
    }
  }
  const meja = d.meja.find((m) => m.lab_name === tiket.lab_name && m.desk_number === tiket.desk_number);
  if (meja && meja.status !== "broken") await setMeja(meja, saya.role === "praktikan" ? { status: "broken" } : { ...kosong, status: "broken" });
  await notif(
    {
      role: "laboran",
      icon: "wrench_outline",
      title: `Laporan Kerusakan Baru (${kode})`,
      body: `${tiket.lab_name} • ${tiket.title} (dilaporkan oleh ${saya.full_name})`,
      target_key: "tiket",
      important: true,
    },
    ...(saya.role === "praktikan"
      ? [
          {
            role: "aslab" as const,
            icon: "triangle_alert",
            title: `Kerusakan Meja Dilaporkan (${kode})`,
            body: `${tiket.lab_name} • ${tiket.title} (oleh ${saya.full_name})`,
            target_key: "laporKendala",
            important: true,
          },
        ]
      : []),
  );
  return kode;
}

export const STATUS_TIKET = ["Baru", "Ditangani", "Selesai"] as const;

export async function perbaruiTiket({ d }: K, t: Tiket, status: 0 | 1 | 2, catatan: string) {
  await kirim(
    db()
      .from("lab_tickets")
      .update({
        status,
        handling_note: catatan,
        status_history_json: [...(t.status_history_json ?? []), { status: STATUS_TIKET[status].toLowerCase(), note: catatan, updated_at: kiniIso() }],
        updated_at: kiniIso(),
      })
      .eq("ticket_code", t.ticket_code),
    `Status tiket gagal disimpan. ${ulangi}`,
  );
  const meja = d.meja.find((m) => m.lab_name === t.lab_name && m.desk_number === t.desk_number);
  if (meja && status === 2 && meja.status === "broken") await setMeja(meja, { ...kosong, status: "available" });
  if (meja && status < 2 && meja.status !== "broken") await setMeja(meja, { ...kosong, status: "broken" });
  const akhiran = catatan ? ` • ${catatan}` : "";
  const aslab = t.reporter_role === "aslab";
  await notif(
    {
      role: aslab ? "aslab" : "praktikan",
      target_user: t.reporter_id ?? undefined,
      icon: status === 2 ? "circle_check" : "wrench_outline",
      title: `Laporan ${t.ticket_code}: ${STATUS_TIKET[status]}`,
      body: `${t.title} (${t.lab_name})${akhiran}`,
      target_key: aslab ? "laporKendala" : "laporkanKerusakan",
      important: status === 2,
    },
    ...(!aslab && status === 2
      ? [
          {
            role: "aslab" as const,
            icon: "circle_check",
            title: `Perbaikan Meja Selesai (${t.ticket_code})`,
            body: `${t.title} (${t.lab_name}) siap digunakan kembali${akhiran}`,
            target_key: "laporKendala",
          },
        ]
      : []),
  );
}

export async function simpanPerangkat({ d }: K, isi: { lab: string; nomor: number; pc: string; spec: string; siap: boolean }, ubah: boolean) {
  const ada = d.meja.find((m) => m.lab_name === isi.lab && m.desk_number === isi.nomor);
  if (!ubah && ada) throw new Error(`Meja ${isi.nomor} sudah terdaftar di ${isi.lab}.`);
  const status = !isi.siap ? "broken" : ada?.status === "taken" ? "taken" : "available";
  await kirim(
    db().from("lab_desks").upsert(
      {
        lab_name: isi.lab,
        desk_number: isi.nomor,
        pc_code: isi.pc.toUpperCase(),
        spec: isi.spec,
        row_num: ada?.row_num ?? Math.floor((isi.nomor - 1) / 5) + 1,
        col_num: ada?.col_num ?? ((isi.nomor - 1) % 5) + 1,
        status,
        ...(status === "taken" ? {} : kosong),
        updated_at: kiniIso(),
      },
      { onConflict: "lab_name,desk_number" },
    ),
    `Perubahan inventaris gagal disimpan. ${ulangi}`,
  );
}

export const hapusPerangkat = (m: Meja) => kirim(db().from("lab_desks").delete().eq("lab_name", m.lab_name).eq("desk_number", m.desk_number), `Perubahan inventaris gagal disimpan. ${ulangi}`);
export const simpanSoftware = ({ lab_name, software_name, version, target_scope, icon, is_installed }: Software) =>
  kirim(db().from("lab_software").upsert({ lab_name, software_name, version, target_scope, icon, is_installed, updated_at: kiniIso() }, { onConflict: "lab_name,software_name" }), `Perubahan inventaris gagal disimpan. ${ulangi}`);
export const hapusSoftware = (s: Software) => kirim(db().from("lab_software").delete().eq("lab_name", s.lab_name).eq("software_name", s.software_name), `Perubahan inventaris gagal disimpan. ${ulangi}`);
