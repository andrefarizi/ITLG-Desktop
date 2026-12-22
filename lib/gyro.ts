import { anggotaShift, berisiko, bobot, desimal, course, judulKuis, judulTugas, kuisMilik, nilaiPraktikan, pertemuanDari, rekapHadir, rerataKelas, ringkasBobot, sesiAktif, tenggatTugas, tervalidasi, tugasMilik } from "./hitung";
import type { Data, Praktikum, Profil } from "./jenis";
import { bacaTenggat, HARI_PANJANG, indeksHari } from "./waktu";

export type Jawaban = { teks: string; tautan?: [string, string] };

const SARAN: Record<Profil["role"], string[]> = {
  praktikan: ["Jadwal hari ini", "Deadline tugas", "Nilai saya", "Kehadiran saya", "Tips belajar"],
  aslab: ["Jadwal hari ini", "Tugas belum dinilai", "Izin menunggu", "Sesi aktif"],
  laboran: ["Laporan baru", "Permintaan ruangan", "Kondisi meja", "Jadwal hari ini"],
  dosen: ["Status validasi", "Praktikan berisiko", "Rata-rata nilai", "Sanggahan menunggu"],
};
export const saran = (p: Profil["role"]) => SARAN[p];

const TIPS = [
  "Baca modul sebelum pertemuan, lalu kerjakan kuis pre-test selagi materinya masih segar.",
  "Pecah tugas menjadi bagian kecil dan kerjakan 25 menit tanpa gangguan, lalu istirahat 5 menit.",
  "Catat bagian yang membingungkan saat praktikum, lalu tanyakan ke asisten sebelum sesi berakhir.",
];
const daftar = (x: string[]) => x.map((i) => `• ${i}`).join("\n");

/** Praktikum yang disebut di pertanyaan: nama lengkap, kata pertamanya, atau singkatan umum. */
function sebut(d: Data, t: string): Praktikum | undefined {
  const singkat: Record<string, RegExp> = { pemob: /\bpemob\b|mobile/, desain: /desain interaksi|\bdi\b|\bimk\b/, adj: /jaringan|\badj\b/, ml: /machine|\bml\b/ };
  return d.courses.find((c) => t.includes(c.name.toLowerCase()) || singkat[c.id]?.test(t));
}

/** Gyro di web menjawab dari data yang sedang tampil; tidak ada yang dikirim ke luar. */
export function jawab(tanya: string, d: Data, saya: Profil): Jawaban {
  const t = tanya.toLowerCase();
  const c = sebut(d, t);
  const ada = (r: RegExp) => r.test(t);
  if (ada(/makasih|terima ?kasih|thanks/)) return { teks: "Sama-sama! Senang bisa bantu." };
  if (ada(/^(halo|hai|hi|hey|pagi|siang|sore|malam|assalam)/)) return { teks: `Halo ${saya.full_name.split(" ")[0]}! Mau cek apa hari ini?` };
  if (ada(/tips|saran belajar/)) return { teks: TIPS[Math.floor(Date.now() / 60000) % TIPS.length] };

  if (ada(/jadwal|hari ini|besok|kelas apa/)) {
    const geser = ada(/besok/) ? 1 : 0;
    const disebut = HARI_PANJANG.findIndex((h) => t.includes(h.toLowerCase()));
    const hari = disebut >= 0 ? disebut : (indeksHari() + geser) % 7;
    let j = d.jadwal.filter((s) => (c && disebut < 0 && !ada(/hari ini|besok/) ? s.course_id === c.id : s.day_index === hari));
    if (c) j = j.filter((s) => s.course_id === c.id);
    if (saya.role === "aslab" && !c) {
      const milik = d.shift.filter((s) => s.day_index === hari && anggotaShift(s, saya.full_name));
      return milik.length
        ? { teks: `Jadwal mengajarmu ${HARI_PANJANG[hari]}:\n${daftar(milik.map((s) => `${s.time_range}, ${s.course_name}, ${s.room}`))}`, tautan: ["Buka Jadwal Mengajar", "/aslab/jadwal"] }
        : { teks: `Kamu tidak punya jadwal mengajar hari ${HARI_PANJANG[hari]}.`, tautan: ["Buka Jadwal Mengajar", "/aslab/jadwal"] };
    }
    j.sort((a, b) => a.day_index - b.day_index || a.start_time.localeCompare(b.start_time));
    return j.length
      ? { teks: `Jadwal ${c && disebut < 0 && !ada(/hari ini|besok/) ? c.name : HARI_PANJANG[hari]}:\n${daftar(j.map((s) => `${s.day_short} ${s.start_time}–${s.end_time}, ${s.course_name}, ${s.room}`))}` }
      : { teks: `Tidak ada praktikum hari ${HARI_PANJANG[hari]}.` };
  }

  if (saya.role === "praktikan") {
    const nim = saya.identifier;
    const pilih = c ? [c] : d.courses;
    if (ada(/deadline|tenggat|batas|tugas|kuis/)) {
      const kini = new Date();
      const isi = pilih.flatMap((p) =>
        pertemuanDari(d, p.id).flatMap((m) => {
          const batas = bacaTenggat(tenggatTugas(p, m));
          const tugas = judulTugas(p, m) && !tugasMilik(d, p.id, m.meeting_number, nim) && batas && batas > kini ? [`${judulTugas(p, m)} (${p.name}), ${tenggatTugas(p, m)}`] : [];
          const kuis = ada(/kuis/) && judulKuis(p, m) && !kuisMilik(d, p.id, m.meeting_number, nim) ? [`${judulKuis(p, m)} (${p.name}), belum dikerjakan`] : [];
          return [...tugas, ...kuis];
        }),
      );
      return isi.length
        ? { teks: `Yang belum kamu selesaikan:\n${daftar(isi)}`, tautan: ["Buka Praktikum", "/praktikan/praktikum"] }
        : { teks: "Tidak ada tugas yang tenggatnya masih berjalan dan belum kamu kumpulkan.", tautan: ["Buka Praktikum", "/praktikan/praktikum"] };
    }
    if (ada(/nilai|skor/)) {
      return {
        teks: daftar(pilih.map((p) => { const n = nilaiPraktikan(d, p.id, nim); return `${p.name}: rata-rata tugas ${n.tugas ?? "belum ada"}${tervalidasi(d, p.id) && n.akhir !== null ? `, nilai akhir ${n.akhir} (${n.huruf})` : ", nilai akhir belum divalidasi"}`; })),
        tautan: ["Buka Nilai", c ? `/praktikan/nilai/${c.id}` : "/praktikan/nilai"],
      };
    }
    if (ada(/hadir|absen|presensi|alpa|izin/)) {
      const buka = sesiAktif(d)[0];
      const rekap = daftar(pilih.map((p) => { const r = rekapHadir(d, p.id, nim); return `${p.name}: ${r.hadir} hadir, ${r.izin} izin, ${r.alpa} alpa`; }));
      return { teks: `${buka ? `Presensi ${course(d, buka.course_id)?.name} sedang dibuka di ${buka.lab_name}.\n` : ""}${rekap}`, tautan: buka ? ["Isi Presensi", "/praktikan/presensi"] : ["Buka Absensi", "/praktikan/absensi"] };
    }
  }

  if (saya.role === "aslab") {
    if (ada(/nilai|tugas|evaluasi|dinilai/)) {
      const n = d.tugas.filter((x) => x.status === "submitted" && (!c || x.course_id === c.id));
      return { teks: n.length ? `Ada ${n.length} tugas yang belum dinilai:\n${daftar(n.slice(0, 5).map((x) => `${x.user_name}, Tugas ${x.meeting_number} ${course(d, x.course_id)?.name}`))}` : "Semua tugas sudah dinilai.", tautan: ["Buka Penilaian", "/aslab/penilaian"] };
    }
    if (ada(/izin/)) {
      const n = d.izin.filter((x) => x.status === 0);
      return { teks: n.length ? `Ada ${n.length} pengajuan menunggu:\n${daftar(n.slice(0, 5).map((x) => `${x.user_name}, ${x.leave_type}, Pertemuan ${x.meeting_number}`))}` : "Tidak ada pengajuan izin yang menunggu.", tautan: ["Buka Persetujuan Izin", "/aslab/absensi/izin"] };
    }
    if (ada(/sesi|presensi|hadir|absen/)) {
      const s = sesiAktif(d);
      return { teks: s.length ? daftar(s.map((x) => `${course(d, x.course_id)?.name} Pertemuan ${x.meeting_number} di ${x.lab_name}: ${d.presensi.filter((p) => p.course_id === x.course_id && p.meeting_number === x.meeting_number && p.status === "hadir").length} hadir`)) : "Tidak ada sesi presensi yang berjalan.", tautan: ["Buka Absensi", "/aslab/absensi"] };
    }
  }

  if (saya.role === "laboran") {
    if (ada(/lapor|rusak|tiket|perbaikan|kendala/)) {
      const n = d.tiket.filter((x) => x.status < 2);
      return { teks: n.length ? `${n.filter((x) => x.status === 0).length} laporan baru dan ${n.filter((x) => x.status === 1).length} sedang ditangani:\n${daftar(n.slice(0, 5).map((x) => `${x.ticket_code} ${x.title}, ${x.lab_name}`))}` : "Tidak ada laporan kerusakan yang terbuka.", tautan: ["Buka Perbaikan", "/laboran/perbaikan"] };
    }
    if (ada(/ruang|pinjam/)) {
      const n = d.ruang.filter((x) => x.status === "menunggu");
      return { teks: n.length ? `${n.length} permintaan menunggu:\n${daftar(n.map((x) => `${x.lab_name}, ${x.date_label}, ${x.requester_name}`))}` : "Tidak ada permintaan ruangan yang menunggu.", tautan: ["Buka Ruangan", "/laboran/ruangan"] };
    }
    if (ada(/meja|pc|kondisi|inventaris/)) {
      return { teks: daftar(d.labs.map((l) => { const m = d.meja.filter((x) => x.lab_name === l.name); return `${l.name}: ${m.filter((x) => x.status === "broken").length} rusak dari ${m.length} PC`; })), tautan: ["Buka Inventaris", "/laboran/inventaris"] };
    }
  }

  if (saya.role === "dosen") {
    if (ada(/sanggah/)) {
      const n = d.sanggah.filter((x) => x.status.startsWith("recommended"));
      return { teks: n.length ? `${n.length} sanggahan menunggu keputusanmu.` : "Tidak ada sanggahan yang menunggu keputusan.", tautan: ["Buka Sanggahan", "/dosen/validasi/sanggahan"] };
    }
    if (ada(/validasi|status/)) return { teks: daftar(d.courses.map((x) => `${x.name}: ${tervalidasi(d, x.id) ? "tervalidasi" : "menunggu"}`)), tautan: ["Buka Validasi", "/dosen/validasi"] };
    if (ada(/risiko|peringatan|hadir/)) {
      const n = berisiko(d);
      return { teks: n.length ? `${n.length} praktikan perlu perhatian:\n${daftar(n.slice(0, 5).map((x) => `${x.nama} (${x.course.name}): hadir ${x.hadir}%, nilai ${x.nilai ?? "–"}`))}` : "Tidak ada praktikan di bawah batas minimal.", tautan: ["Buka Peringatan", "/dosen/peringatan"] };
    }
    if (ada(/nilai|rata|bobot/)) return { teks: daftar((c ? [c] : d.courses).map((x) => `${x.name}: rata-rata ${desimal(rerataKelas(d, x.id))}, bobot ${ringkasBobot(bobot(d, x.id))}`)), tautan: ["Buka Validasi", "/dosen/validasi"] };
  }
  return { teks: `Aku belum paham pertanyaan itu. Coba salah satu ini:\n${daftar(SARAN[saya.role])}` };
}
