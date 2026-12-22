"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Rincian, Tombol } from "@/components/dasar";
import { AreaTeks, Medan, Pilih, Segmen, Unggah } from "@/components/formulir";
import { useAksi } from "@/components/umpan";
import { ajukanIzin } from "@/lib/aksi/presensi";
import { useData } from "@/lib/data";
import { course, judulModul, pertemuanDari, sesiAktif, statusHadir, tanggalPertemuan, tervalidasi } from "@/lib/hitung";
import type { Berkas } from "@/lib/jenis";

const JENIS = [
  { v: 0, t: "Sakit", ikon: "file", label: "Izin Sakit" },
  { v: 1, t: "Izin", ikon: "person", label: "Izin" },
  { v: 2, t: "Kendala QR", ikon: "camera", label: "Kendala QR" },
];

export default function AjukanIzin() {
  const { d, saya, muat } = useData();
  const q = useSearchParams();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const bisa = (id: string) => pertemuanDari(d, id).filter((m) => ["belum", "upcoming", "alpa"].includes(statusHadir(d, m, saya.identifier)));
  const praktikum = d.courses.filter((c) => !tervalidasi(d, c.id));
  const [cid, setCid] = useState(praktikum.some((c) => c.id === q.get("p")) ? q.get("p")! : (praktikum.find((c) => bisa(c.id).length) ?? praktikum[0])?.id);
  const [n, setN] = useState(Number(q.get("n")) || 0);
  const [jenis, setJenis] = useState(0);
  const [alasan, setAlasan] = useState("");
  const [files, setFiles] = useState<Berkas[]>([]);
  const c = cid ? course(d, cid) : undefined;
  const daftar = c ? bisa(c.id) : [];
  const m = daftar.find((x) => x.meeting_number === n) ?? daftar.find((x) => statusHadir(d, x, saya.identifier) !== "alpa") ?? daftar[0];
  const qr = jenis === 2;
  const jejak: [string, string?][] = [["Absensi", "/praktikan/absensi"], ["Ajukan Izin"]];
  if (!c) return <><Kepala jejak={jejak} judul="Ajukan Izin" /><Kartu><Kosong>Semua praktikum sudah divalidasi dosen, jadi izin tidak bisa diajukan lagi.</Kosong></Kartu></>;
  return (
    <>
      <Kepala jejak={jejak} kembali="/praktikan/absensi" judul="Ajukan Izin" sub="Izin praktikum" />
      <Dua
        kiri={
          <Kartu judul="Detail Pengajuan">
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  if (!m) throw new Error("Pilih pertemuan yang diajukan.");
                  if (alasan.trim().length < 10) throw new Error(qr ? "Jelaskan kendala QR minimal 10 karakter." : "Tulis alasan izin minimal 10 karakter.");
                  if (jenis === 0 && !files.length) throw new Error("Lampirkan surat keterangan sakit terlebih dahulu.");
                  const lab = sesiAktif(d).find((s) => s.course_id === c.id && s.meeting_number === m.meeting_number)?.lab_name;
                  await ajukanIzin({ d, saya }, c, m.meeting_number, {
                    jenis: JENIS[jenis].label,
                    label: `${m.meeting_number} • ${tanggalPertemuan(m)}`,
                    alasan: alasan.trim(),
                    berkas: files[0]?.name ?? null,
                    meja: qr ? (d.meja.find((x) => x.booked_by_user_id === saya.identifier && x.lab_name === lab)?.desk_number ?? null) : null,
                  });
                  await muat("izin", "presensi");
                  toast(qr ? "Laporan kendala QR terkirim" : "Pengajuan izin terkirim");
                  router.push(`/praktikan/absensi/${c.id}`);
                });
              }}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Medan label="Praktikum" wajib><Pilih value={c.id} onChange={(e) => { setCid(e.target.value); setN(0); setFiles([]); }} pilihan={praktikum.map((x) => [x.id, x.name])} /></Medan>
                <Medan label="Pertemuan" wajib><Pilih value={m?.meeting_number ?? ""} disabled={!m} onChange={(e) => { setN(Number(e.target.value)); setFiles([]); }} pilihan={m ? daftar.map((x) => [x.meeting_number, `Pertemuan ${x.meeting_number} • ${tanggalPertemuan(x)}`]) : ["Tidak ada pertemuan"]} /></Medan>
              </div>
              <Medan label="Jenis Pengajuan" wajib grup><Segmen label="Jenis pengajuan" nilai={jenis} ubah={setJenis} pilihan={JENIS} /></Medan>
              <Medan label={qr ? "Keterangan Kendala & Nomor Meja" : "Alasan Izin"} wajib bantu={qr ? "Jelaskan kendala QR minimal 10 karakter." : "Tulis alasan izin minimal 10 karakter."}><AreaTeks value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder={qr ? "Contoh: Kamera HP rusak, saya hadir di Lab Jaringan 1, Meja 14." : "Jelaskan alasan anda tidak dapat hadir..."} /></Medan>
              {m && <Medan label={qr ? "Foto Bukti Kehadiran di Lab" : "Surat / Lampiran"} wajib={jenis === 0} opsional={jenis !== 0} grup><Unggah folder={`izin/${c.id}/m${m.meeting_number}/${saya.identifier}`} izin={qr ? ["png", "jpg"] : ["pdf", "png", "jpg"]} maks={1} isi={files} ubah={setFiles} /></Medan>}
              <div className="flex justify-end gap-3"><Tombol href="/praktikan/absensi">Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk} disabled={!m}>{qr ? "Kirim Laporan Kendala QR" : "Kirim Pengajuan"}</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={
          <Kartu judul="Pertemuan yang Diajukan">
            <p className="font-bold text-tinta">Praktikum {c.name}</p><p className="mb-4 text-[13px] text-redup">{c.code}</p>
            {m && <Rincian isi={[["Pertemuan", `Pertemuan ${m.meeting_number}`], ["Topik", judulModul(m)], ["Tanggal", tanggalPertemuan(m)], ["Ruangan", c.room], ["Asisten", c.asisten_name]]} />}
            <div className="mt-4"><Info>{qr ? "Asisten akan mengecek kehadiranmu langsung di lab, lalu menandai kamu hadir." : "Pengajuan diperiksa asisten. Status kehadiran pertemuan ini berubah setelah disetujui."}</Info></div>
          </Kartu>
        }
      />
    </>
  );
}
