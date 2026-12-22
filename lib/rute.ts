import type { Data, Notifikasi, Peran, Profil } from "./jenis";

export const NAMA_PERAN: Record<Peran, string> = { praktikan: "Praktikan", aslab: "Asisten Lab", laboran: "Laboran", dosen: "Dosen Pengampu" };

/** Menu samping: [nama, ikon, alamat, alamat lain yang ikut menandai menu ini]. */
export const MENU: Record<Peran, [string, string, string, string[]?][]> = {
  praktikan: [
    ["Beranda", "nav_home", "/praktikan", ["/praktikan/pengumuman", "/praktikan/notifikasi", "/praktikan/meja"]],
    ["Praktikum", "nav_book_open", "/praktikan/praktikum"],
    ["Absensi", "nav_circle_check", "/praktikan/absensi", ["/praktikan/presensi"]],
    ["Nilai", "nav_trophy", "/praktikan/nilai"],
    ["Profil", "nav_person", "/praktikan/profil", ["/praktikan/laporan"]],
  ],
  aslab: [
    ["Beranda", "nav_home", "/aslab", ["/aslab/jadwal", "/aslab/pengumuman", "/aslab/kendala", "/aslab/notifikasi", "/aslab/arahan"]],
    ["Praktikum", "nav_book_open", "/aslab/praktikum"],
    ["Penilaian", "nav_clipboard", "/aslab/penilaian"],
    ["Absensi", "nav_circle_check", "/aslab/absensi"],
    ["Profil", "nav_person", "/aslab/profil"],
  ],
  laboran: [
    ["Beranda", "nav_home", "/laboran", ["/laboran/asisten", "/laboran/notifikasi"]],
    ["Perbaikan", "nav_ticket", "/laboran/perbaikan"],
    ["Ruangan", "nav_door", "/laboran/ruangan"],
    ["Inventaris", "nav_desktop_device", "/laboran/inventaris"],
    ["Profil", "nav_person", "/laboran/profil"],
  ],
  dosen: [
    ["Beranda", "nav_home", "/dosen", ["/dosen/notifikasi"]],
    ["Validasi", "nav_shield_check_outline", "/dosen/validasi"],
    ["Laporan", "nav_file", "/dosen/laporan"],
    ["Peringatan", "nav_triangle_alert", "/dosen/peringatan"],
    ["Profil", "nav_person", "/dosen/profil"],
  ],
};

/** Notifikasi untuk seluruh peran, atau khusus untuk pengguna ini. */
export const notifSaya = (d: Data, saya: Profil) => d.notif.filter((n) => n.target_role === saya.role && (!n.target_user || n.target_user === saya.identifier));
export const belumDibaca = (d: Data, saya: Profil) => {
  const baca = new Set(d.dibaca.map((x) => x.notification_id));
  return notifSaya(d, saya).filter((n) => !baca.has(n.id));
};

/** Halaman web untuk target_key yang dipakai bersama aplikasi mobile. */
export function tujuanNotif(n: Notifikasi, peran: Peran): string {
  const c = n.course_id;
  const m = n.meeting_number;
  if (peran === "praktikan") {
    const p = c && m ? `/praktikan/praktikum/${c}/${m}` : c ? `/praktikan/praktikum/${c}` : "/praktikan/praktikum";
    return (
      {
        presensi: "/praktikan/presensi",
        pengumuman: "/praktikan/pengumuman",
        editTugas: p,
        kuis: p,
        detailPraktikum: c ? `/praktikan/praktikum/${c}` : p,
        detailNilai: c ? `/praktikan/nilai/${c}` : "/praktikan/nilai",
        detailAbsensi: c ? `/praktikan/absensi/${c}` : "/praktikan/absensi",
        laporkanKerusakan: "/praktikan/laporan/riwayat",
      }[n.target_key] ?? "/praktikan"
    );
  }
  if (peran === "aslab") {
    return (
      {
        persetujuanIzin: "/aslab/absensi/izin",
        evaluasi: /sanggah/i.test(n.title) ? "/aslab/penilaian/sanggahan" : /tindak lanjut/i.test(n.title) ? "/aslab/arahan" : c && m ? `/aslab/penilaian/${c}/${m}` : "/aslab/penilaian",
        hasilKuis: c && m ? `/aslab/praktikum/${c}/${m}/kuis` : c ? `/aslab/praktikum/${c}` : "/aslab/praktikum",
        shiftJaga: "/aslab/jadwal",
        detailPresensi: c && m ? `/aslab/absensi/${c}/${m}` : /tindak lanjut/i.test(n.title) ? "/aslab/arahan" : "/aslab/absensi",
        laporKendala: "/aslab/kendala/riwayat",
      }[n.target_key] ?? "/aslab"
    );
  }
  if (peran === "laboran") return { tiket: "/laboran/perbaikan", ruangan: "/laboran/ruangan", presensi: "/laboran/asisten" }[n.target_key] ?? "/laboran";
  return { peringatan: "/dosen/peringatan", validasi: /sanggah/i.test(n.title) ? "/dosen/validasi/sanggahan" : c ? `/dosen/validasi?p=${c}` : "/dosen/validasi", laporan: "/dosen/laporan" }[n.target_key] ?? "/dosen";
}
