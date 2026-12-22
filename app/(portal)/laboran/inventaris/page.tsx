"use client";

import { useState } from "react";
import { Aksi, Dua, Kartu, Kepala, Kosong, KotakIkon, Lencana, Stat, Statistik, Tabel, Tombol } from "@/components/dasar";
import { Cari, Masukan, Medan, Pilih, Segmen, Tab } from "@/components/formulir";
import { Dialog, Yakin, useAksi } from "@/components/umpan";
import { hapusPerangkat, hapusSoftware, simpanSoftware } from "@/lib/aksi/lab";
import { useData } from "@/lib/data";
import type { Meja, Software } from "@/lib/jenis";

const KATEGORI: [string, string][] = [["code_tags", "Pemrograman & Editor"], ["database_outline", "Basis Data"], ["wifi", "Jaringan"], ["pencil", "Desain"]];

export default function Inventaris() {
  const { d, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [lab, setLab] = useState(d.labs[0]?.name ?? "");
  const [q, setQ] = useState("");
  const [saring, setSaring] = useState("");
  const [hapus, setHapus] = useState<{ meja?: Meja; software?: Software } | null>(null);
  const [form, setForm] = useState<Software | null>(null);
  const cocok = (x: string) => x.toLowerCase().includes(q.trim().toLowerCase());
  const semua = d.meja.filter((m) => m.lab_name === lab).sort((a, b) => a.desk_number - b.desk_number);
  const meja = semua.filter((m) => cocok(`meja ${m.desk_number} ${m.pc_code} ${m.spec}`) && (!saring || (m.status === "broken") === (saring === "rusak")));
  const sw = d.software.filter((s) => s.lab_name === lab && cocok(s.software_name));
  const rusak = semua.filter((m) => m.status === "broken").length;
  const pasang = d.software.filter((s) => s.lab_name === lab && s.is_installed).length;
  const total = d.software.filter((s) => s.lab_name === lab).length;
  return (
    <>
      <Kepala judul="Data Inventaris" sub="Kelola meja, spesifikasi PC, dan kesiapan software laboratorium" aksi={<Tombol jenis="utama" ikon="plus" href={`/laboran/inventaris/perangkat?lab=${encodeURIComponent(lab)}`}>Tambah Perangkat</Tombol>} />
      <div className="flex flex-wrap items-center justify-between gap-3"><Tab nilai={lab} ubah={setLab} pilihan={d.labs.map((l) => [l.name, l.name])} /><Cari nilai={q} ubah={setQ} contoh="Cari meja, PC, atau software..." /></div>
      <Statistik n={3}>
        <Stat label="PC Siap" nilai={`${semua.length - rusak} / ${semua.length}`} ket="siap digunakan" ikon="desktop_device" nada="hijau" />
        <Stat label="Perlu Perbaikan" nilai={rusak} ket="perangkat rusak" ikon="wrench_outline" />
        <Stat label="Kesiapan Software" nilai={total ? `${Math.round((pasang * 100) / total)}%` : "–"} ket={`${pasang} dari ${total} terpasang`} ikon="code_tags" nada="biru" />
      </Statistik>
      <Dua
        kiri={
          <Kartu rapat judul="Daftar Meja & PC" sub={`${meja.length} perangkat`} aksi={<Pilih aria-label="Saring kondisi" value={saring} onChange={(e) => setSaring(e.target.value)} pilihan={[["", "Semua kondisi"], ["siap", "Siap digunakan"], ["rusak", "Rusak"]]} />}>
            <Tabel
              kosong="Tidak ada meja yang cocok."
              kolom={["Meja", "Kode PC", "Spesifikasi", "Kondisi", ">"]}
              baris={meja.map((m) => ({
                id: m.desk_number,
                sel: [
                  <b key="m" className="text-tinta">Meja {String(m.desk_number).padStart(2, "0")}</b>,
                  m.pc_code,
                  m.spec,
                  <Lencana key="k" nada={m.status === "broken" ? "merah" : m.status === "taken" ? "biru" : "hijau"}>{{ available: "Siap", taken: "Dipakai", broken: "Rusak" }[m.status]}</Lencana>,
                  <Aksi key="a"><Tombol kecil href={`/laboran/inventaris/perangkat?lab=${encodeURIComponent(lab)}&meja=${m.desk_number}`}>Edit</Tombol><Tombol kecil jenis="bahaya" onClick={() => setHapus({ meja: m })}>Hapus</Tombol></Aksi>,
                ],
              }))}
            />
          </Kartu>
        }
        kanan={
          <Kartu judul="Kelengkapan Software" aksi={<Tombol kecil ikon="plus" onClick={() => setForm({ lab_name: lab, software_name: "", version: "", target_scope: "Semua PC", icon: "code_tags", is_installed: false })}>Tambah</Tombol>}>
            {sw.map((s) => (
              <div key={s.software_name} className="border-t border-garis-kartu py-4 first:border-0 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3"><KotakIkon n={KATEGORI.some(([i]) => i === s.icon) ? s.icon : "code_tags"} s={36} nada="biru" /><div className="min-w-0 flex-1"><p className="font-semibold text-tinta">{s.software_name} {s.version}</p><p className="text-xs text-redup">{s.target_scope}</p></div><Lencana nada={s.is_installed ? "hijau" : "kuning"}>{s.is_installed ? "Terpasang" : "Perlu Instalasi"}</Lencana></div>
                <div className="mt-3"><Aksi><Tombol kecil jenis="bahaya" onClick={() => setHapus({ software: s })}>Hapus</Tombol><Tombol kecil sibuk={sibuk} onClick={() => jalan(async () => { await simpanSoftware({ ...s, is_installed: !s.is_installed }); await muat("software"); toast(`${s.software_name}: ${s.is_installed ? "perlu instalasi" : "terpasang"}`); })}>{s.is_installed ? "Tandai Perlu Instalasi" : "Tandai Terpasang"}</Tombol></Aksi></div>
              </div>
            ))}
            {!sw.length && <Kosong ikon="code_tags">Tidak ada software yang cocok.</Kosong>}
          </Kartu>
        }
      />
      {hapus && (
        <Yakin
          judul={`Hapus ${hapus.meja ? `Meja ${hapus.meja.desk_number} • ${hapus.meja.pc_code}` : hapus.software?.software_name}?`}
          isi={hapus.meja ? "Perangkat dihapus dari inventaris dan denah meja lab." : `Software dihapus dari inventaris ${lab}.`}
          ya="Ya, Hapus"
          sibuk={sibuk}
          tutup={() => setHapus(null)}
          lanjut={() => jalan(async () => { await (hapus.meja ? hapusPerangkat(hapus.meja) : hapusSoftware(hapus.software!)); await muat(hapus.meja ? "meja" : "software"); toast("Data dihapus dari inventaris"); setHapus(null); })}
        />
      )}
      {form && (
        <Dialog
          judul="Tambah Software"
          sub={lab}
          tutup={() => setForm(null)}
          kaki={<><Tombol onClick={() => setForm(null)}>Batal</Tombol><Tombol jenis="utama" sibuk={sibuk} onClick={() => jalan(async () => {
            const nama = form.software_name.trim();
            if (!nama) throw new Error("Nama software wajib diisi.");
            if (d.software.some((s) => s.lab_name === lab && s.software_name.toLowerCase() === nama.toLowerCase())) throw new Error(`${nama} sudah terdaftar di ${lab}.`);
            await simpanSoftware({ ...form, software_name: nama, version: form.version.trim() });
            await muat("software");
            toast(`${nama} ditambahkan ke ${lab}`);
            setForm(null);
          })}>Simpan Software</Tombol></>}
        >
          <Medan label="Nama Software" wajib><Masukan value={form.software_name} onChange={(e) => setForm({ ...form, software_name: e.target.value })} placeholder="Contoh: Docker Desktop" /></Medan>
          <Medan label="Versi" opsional><Masukan value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} placeholder="Contoh: 4.35" /></Medan>
          <Medan label="Kategori"><Pilih value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} pilihan={KATEGORI} /></Medan>
          <Medan label="Status Instalasi" grup><Segmen label="Status instalasi" nilai={form.is_installed ? 1 : 0} ubah={(v) => setForm({ ...form, is_installed: v === 1 })} pilihan={[{ v: 0, t: "Perlu Instalasi", ikon: "download" }, { v: 1, t: "Sudah Terpasang", ikon: "circle_check" }]} /></Medan>
        </Dialog>
      )}
    </>
  );
}
