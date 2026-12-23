"use client";

import { useState } from "react";
import { kumpulkanProject, NAMA_UJIAN } from "@/lib/aksi/ujian";
import { useData } from "@/lib/data";
import { statusUjian, tervalidasi } from "@/lib/hitung";
import type { HasilUjian, Praktikum, Ujian } from "@/lib/jenis";
import { durasi, tanggalJam } from "@/lib/waktu";
import { Dua, Info, Kartu, Kosong, Rincian, Tombol } from "./dasar";
import { AreaTeks, BarisBerkas, Masukan, Medan, Unggah } from "./formulir";
import { useAksi } from "./umpan";
import { useKini } from "@/lib/kini";

/** Pengumpulan UTS/UAS bertipe project. */
export function FormProject({ c, u, h }: { c: Praktikum; u: Ujian; h?: HasilUjian }) {
  const kini = useKini();
  const { d, saya, muat } = useData();
  const { jalan, sibuk, toast } = useAksi();
  const [isi, setIsi] = useState({ nama: h?.project_name ?? "", github: h?.github_url ?? "", figma: h?.figma_url ?? "", lain: h?.project_url ?? "", catatan: h?.note ?? "" });
  const [files, setFiles] = useState(h?.files_json ?? []);
  const nama = NAMA_UJIAN[u.exam_kind];
  const s = statusUjian(u);
  const ubah = (k: keyof typeof isi) => (e: { target: { value: string } }) => setIsi({ ...isi, [k]: e.target.value });
  const kunci = s !== "buka" || h?.status === "graded" || tervalidasi(d, c.id);
  const tautan: [keyof typeof isi, string, string][] = [["github", "Link GitHub", "https://github.com/username/project"], ["figma", "Link Figma", "https://figma.com/file/..."], ["lain", "Link Project Lainnya", "https://... link demo, drive, atau live app"]];
  return (
    <Dua
      kiri={
        <Kartu judul={`Pengumpulan Project ${nama}`}>
          {kunci ? (
            <div className="grid gap-4">
              <Info nada={h?.status === "graded" ? "biru" : "kuning"} ikon={h?.status === "graded" ? "trophy" : "clock"}>{h?.status === "graded" ? `Project sudah dinilai: ${h.score} / 100.${h.feedback ? ` Catatan asisten: ${h.feedback}` : ""}` : s === "belum" ? `${nama} dibuka ${tanggalJam(u.open_at)}.` : `${nama} sudah ditutup.`}</Info>
              {h ? <><p className="font-semibold text-tinta">{h.project_name}</p>{h.files_json.map((b, i) => <BarisBerkas key={i} b={b} />)}{[h.github_url, h.figma_url, h.project_url].filter(Boolean).map((x) => <a key={x} href={x} target="_blank" rel="noreferrer" className="break-all text-utama hover:underline">{x}</a>)}</> : <Kosong ikon="file">Belum ada project yang dikumpulkan.</Kosong>}
            </div>
          ) : (
            <form
              className="grid gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                void jalan(async () => {
                  if (isi.nama.trim().length < 3) throw new Error("Isi nama project.");
                  if (!files.length && !(u.allow_project_links && tautan.some(([k]) => isi[k].trim()))) throw new Error(u.allow_project_links ? "Unggah minimal satu berkas atau isi tautan project." : "Unggah minimal satu berkas project.");
                  for (const [k, l] of tautan) if (isi[k].trim() && !/^https?:\/\/\S+\.\S+/.test(isi[k].trim())) throw new Error(`${l} harus diawali https://`);
                  await kumpulkanProject({ d, saya }, c, u, { nama: isi.nama.trim(), files, github: isi.github.trim(), figma: isi.figma.trim(), lain: isi.lain.trim(), catatan: isi.catatan.trim() });
                  await muat("hasil");
                  toast(`Project ${nama} berhasil dikumpulkan`);
                });
              }}
            >
              <Medan label="Nama Project" wajib><Masukan value={isi.nama} onChange={ubah("nama")} placeholder={`Contoh: Aplikasi ${c.name} - ${saya.full_name}`} /></Medan>
              <Medan label={`Unggah File Project (${files.length} / ${u.max_files})`} wajib={!u.allow_project_links} bantu={u.allow_project_links && "Unggah minimal satu berkas atau isi salah satu tautan project."} grup><Unggah folder={`ujian/${c.id}/${u.exam_kind}`} izin={u.allowed_extensions} maks={Math.max(2, u.max_files)} maksMb={Math.min(20, u.max_file_size_mb)} isi={files} ubah={(f) => setFiles(f.slice(0, u.max_files))} /></Medan>
              {u.allow_project_links && tautan.map(([k, l, p]) => <Medan key={k} label={l} opsional><Masukan ikon="link_chain" type="url" value={isi[k]} onChange={ubah(k)} placeholder={p} /></Medan>)}
              <Medan label="Catatan Untuk Asisten Lab" opsional><AreaTeks value={isi.catatan} onChange={ubah("catatan")} placeholder="Tulis penjelasan singkat project atau catatan" /></Medan>
              <div className="flex justify-end gap-3"><Tombol href={`/praktikan/praktikum/${c.id}`}>Batal</Tombol><Tombol type="submit" jenis="utama" sibuk={sibuk}>{h ? "Simpan Perubahan" : `Kumpulkan Project ${nama}`}</Tombol></div>
            </form>
          )}
        </Kartu>
      }
      kanan={
        <Kartu judul="Ketentuan">
          {u.description && <p className="mb-4 whitespace-pre-line text-[13px]">{u.description}</p>}
          <Rincian isi={[["Maks File", `${u.max_files} Berkas`], ["Maks Ukuran", `${Math.min(20, u.max_file_size_mb)} MB`], ["Format", u.allowed_extensions.map((x) => x.toUpperCase()).join(", ")], ["Dibuka", tanggalJam(u.open_at)], ["Ditutup", tanggalJam(u.close_at)]]} />
          {s === "buka" && <div className="mt-4"><Info ikon="clock">Sisa waktu {durasi(+new Date(u.close_at) - kini)}.</Info></div>}
        </Kartu>
      }
    />
  );
}
