"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buatTiket } from "@/lib/aksi/lab";
import { useData } from "@/lib/data";
import type { Berkas, Tiket } from "@/lib/jenis";
import { tanggal } from "@/lib/waktu";
import { Baris, Dua, Kartu, Kepala, Kosong, Lencana, Sel, Tabel, Tombol, type Jejak, type Nada } from "./dasar";
import { AreaTeks, Masukan, Medan, Pilih, Segmen, Tab, Unggah } from "./formulir";
import { useAksi } from "./umpan";

export const NADA_TIKET: Nada[] = ["merah", "kuning", "hijau"];
export const LencanaTiket = ({ t }: { t: Tiket }) => <Lencana nada={NADA_TIKET[t.status]}>{["Baru", "Sedang Ditangani", "Selesai"][t.status]}</Lencana>;

const KATEGORI = {
  praktikan: [["PC / Monitor", "desktop_device"], ["Keyboard & Mouse", "grid"], ["Jaringan", "wifi"], ["Software", "code_tags"]],
  aslab: [["PC", "desktop_device"], ["Proyektor", "projector"], ["AC", "air_conditioner"], ["Jaringan", "wifi"], ["Software", "code_tags"]],
};

/** Formulir laporan kerusakan untuk praktikan dan asisten. */
export function FormLaporan({ jejak, judul, riwayat }: { jejak: Jejak; judul: string; riwayat: string }) {
  const { d, saya, muat } = useData();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const praktikan = saya.role === "praktikan";
  const kategori = KATEGORI[praktikan ? "praktikan" : "aslab"];
  const meja = d.meja.find((m) => m.booked_by_user_id === saya.identifier);
  const [lab, setLab] = useState(meja?.lab_name ?? d.labs[0]?.name ?? "");
  const [nomor, setNomor] = useState(meja ? String(meja.desk_number) : "");
  const [kat, setKat] = useState(0);
  const [isi, setIsi] = useState("");
  const [foto, setFoto] = useState<Berkas[]>([]);
  const milik = d.tiket.filter((t) => t.reporter_id === saya.identifier);
  const [namaKat, ikon] = kategori[kat];
  const perMeja = praktikan || namaKat === "PC";
  const daftarMeja = d.meja.filter((m) => m.lab_name === lab);
  return (
    <>
      <Kepala jejak={jejak} judul={judul} sub="Laporan langsung diteruskan ke Laboran untuk ditangani." />
      <Dua
        kiri={
          <Kartu judul="Detail Kendala">
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  const n = Number(/\d+/.exec(nomor)?.[0]);
                  const m = perMeja ? daftarMeja.find((x) => x.desk_number === n) : undefined;
                  if (perMeja && !m) throw new Error(`Isi nomor meja yang ada di ${lab}.`);
                  if (!perMeja && nomor.trim().length < 3) throw new Error("Isi detail unit atau posisinya.");
                  if (isi.trim().length < 10) throw new Error("Jelaskan kendala minimal 10 karakter.");
                  const kode = await buatTiket({ d, saya }, {
                    lab_name: lab,
                    desk_number: m?.desk_number ?? null,
                    pc_code: m?.pc_code ?? nomor.trim().toUpperCase(),
                    icon: praktikan && kat === 1 ? "chip" : ikon,
                    category: m ? `${namaKat} • Meja ${m.desk_number}` : namaKat,
                    title: isi.trim().split("\n")[0].slice(0, 120),
                    description: isi.trim(),
                    foto: foto[0]?.path ? { name: foto[0].name, path: foto[0].path } : undefined,
                  });
                  await muat("tiket", "meja");
                  toast(`Laporan ${kode} terkirim ke Laboran`);
                  router.push(riwayat);
                });
              }}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Medan label="Laboratorium" wajib><Pilih value={lab} onChange={(e) => setLab(e.target.value)} pilihan={d.labs.map((l) => l.name)} /></Medan>
                <Medan label={perMeja ? `Nomor Meja (1–${daftarMeja.length || 30})` : "Detail Unit / Posisi"} wajib><Masukan value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder={perMeja ? "Contoh : 12" : "Contoh : Proyektor depan / AC tengah / Wi-Fi lab"} /></Medan>
              </div>
              <Medan label="Jenis Kendala" wajib grup><Segmen label="Jenis kendala" nilai={kat} ubah={setKat} pilihan={kategori.map(([t, i], v) => ({ v, t, ikon: i }))} /></Medan>
              <Medan label="Deskripsi Kendala" wajib><AreaTeks value={isi} onChange={(e) => setIsi(e.target.value)} placeholder="Jelaskan kendala yang ditemukan..." /></Medan>
              <Medan label="Foto" opsional grup><Unggah folder={`tiket/${praktikan ? "praktikan" : "aslab"}`} izin={["png", "jpg"]} maks={1} isi={foto} ubah={setFoto} /></Medan>
              <div className="flex justify-end"><Tombol type="submit" jenis="utama" ikon="send" sibuk={sibuk}>Kirim Laporan</Tombol></div>
            </form>
          </Kartu>
        }
        kanan={
          <Kartu judul="Laporan Saya" aksi={<Tombol jenis="polos" href={riwayat}>Lihat Semua</Tombol>}>
            {milik.length ? milik.slice(0, 4).map((t) => <Baris key={t.ticket_code} ikon={ikonTiket(t)} judul={t.title} sub={`${t.lab_name} • ${tanggal(t.created_at)}`} kanan={<LencanaTiket t={t} />} />) : <Kosong ikon="wrench_outline">Belum ada laporan.</Kosong>}
          </Kartu>
        }
      />
    </>
  );
}
/** Ikon tiket dari mobile yang tidak ada di web diganti ikon PC. */
export const ikonTiket = (t: Tiket) => (["desktop_device", "projector", "air_conditioner", "wifi", "code_tags"].includes(t.icon) ? t.icon : "desktop_device");

export function RiwayatLaporan({ jejak, buat }: { jejak: Jejak; buat: string }) {
  const { d, saya } = useData();
  const [tab, setTab] = useState<"semua" | "proses" | "selesai">("semua");
  const milik = d.tiket.filter((t) => t.reporter_id === saya.identifier);
  const isi = milik.filter((t) => tab === "semua" || (tab === "selesai") === (t.status === 2));
  return (
    <>
      <Kepala jejak={jejak} kembali={buat} judul="Riwayat Laporan" sub="Pantau status laporan kerusakan yang kamu kirim dan catatan penanganan dari Laboran." aksi={<Tombol jenis="utama" ikon="plus" href={buat}>Buat Laporan</Tombol>} />
      <Tab nilai={tab} ubah={setTab} pilihan={[["semua", `Semua (${milik.length})`], ["proses", "Diproses"], ["selesai", "Selesai"]]} />
      <Kartu rapat>
        <Tabel
          kosong="Belum ada laporan di sini."
          kolom={["No. Laporan", "Kendala", "Lokasi", "Dikirim", "Status"]}
          baris={isi.map((t) => ({ id: t.ticket_code, sel: [<b key="k" className="text-utama">{t.ticket_code}</b>, <Sel key="j" atas={t.title} bawah={t.handling_note ? `Catatan Laboran: ${t.handling_note}` : t.category} />, <Sel key="l" atas={t.lab_name} bawah={t.pc_code} />, tanggal(t.created_at), <LencanaTiket key="s" t={t} />] }))}
        />
      </Kartu>
    </>
  );
}
