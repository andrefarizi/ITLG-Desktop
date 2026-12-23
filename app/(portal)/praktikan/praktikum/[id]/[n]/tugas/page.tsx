"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dua, Info, Kartu, Kepala, Kosong, Lencana, Tombol } from "@/components/dasar";
import { AreaTeks, BarisBerkas, Masukan, Medan, Unggah } from "@/components/formulir";
import { useAksi, Yakin } from "@/components/umpan";
import { batalkanTugas, kumpulkanTugas } from "@/lib/aksi/praktikum";
import { judulTugas, tenggatTugas, tervalidasi, tugasMilik } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { bacaTenggat, durasi } from "@/lib/waktu";
import { useKini } from "@/lib/kini";

const FORMAT = ["pdf", "docx", "pptx", "zip", "png", "jpg"];

export default function Tugas() {
  const kini = useKini();
  const { d, saya, muat, c, m } = usePertemuan();
  const router = useRouter();
  const { jalan, sibuk, toast } = useAksi();
  const n = m.meeting_number;
  const lama = tugasMilik(d, c.id, n, saya.identifier);
  const [files, setFiles] = useState(lama?.files_json ?? []);
  const [repo, setRepo] = useState(lama?.repo_url ?? "");
  const [catatan, setCatatan] = useState(lama?.note ?? "");
  const [yakin, setYakin] = useState(false);
  const batas = bacaTenggat(tenggatTugas(c, m));
  const sisa = batas ? +batas - kini : null;
  const dinilai = lama?.status === "graded";
  const kunci = dinilai || (sisa !== null && sisa <= 0) || tervalidasi(d, c.id);
  const ke = `/praktikan/praktikum/${c.id}/${n}`;
  const soal = m.lampiran_json?.tugas ?? [];
  const judul = judulTugas(c, m);
  if (!judul) return <Kartu><Kosong ikon="clipboard">Pertemuan ini tidak memiliki tugas.</Kosong></Kartu>;
  return (
    <>
      <Kepala
        jejak={[["Praktikum", "/praktikan/praktikum"], [c.name, `/praktikan/praktikum/${c.id}`], [`Pertemuan ${n}`, ke], ["Tugas"]]}
        kembali={ke}
        judul={judul}
        lencana={<Lencana nada={dinilai ? "hijau" : lama ? "biru" : "kuning"}>{dinilai ? `Nilai ${lama.score}` : lama ? "Sudah Dikumpulkan" : "Belum Dikumpulkan"}</Lencana>}
        sub={`Praktikum ${c.name}`}
      />
      <Dua
        kiri={
          <Kartu judul={lama ? "Ubah Berkas Tugas" : "Unggah Berkas Tugas"}>
            {kunci ? (
              <div className="grid gap-5">
                <Info nada={dinilai ? "biru" : "kuning"} ikon={dinilai ? "circle_check" : "clock"}>{dinilai ? "Tugas ini sudah dinilai, jadi pengumpulannya tidak bisa diubah." : tervalidasi(d, c.id) ? "Nilai praktikum ini sudah divalidasi dosen." : "Batas pengumpulan sudah lewat."}</Info>
                {dinilai && lama.feedback && <Medan label="Catatan asisten" grup><p className="whitespace-pre-line">{lama.feedback}</p></Medan>}
                {files.length ? files.map((b, i) => <BarisBerkas key={i} b={b} folder={`tugas/${c.id}/m${n}`} />) : !repo && <Kosong ikon="file">Tidak ada berkas yang dikumpulkan.</Kosong>}
                {repo && <a href={repo} target="_blank" rel="noreferrer" className="break-all font-semibold text-utama hover:underline">{repo}</a>}
              </div>
            ) : (
              <form
                className="grid gap-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void jalan(async () => {
                    if (!files.length && !repo.trim()) throw new Error("Unggah minimal satu berkas atau isi tautan repositori.");
                    if (repo.trim() && !/^https?:\/\/\S+\.\S+/.test(repo.trim())) throw new Error("Tautan repositori harus diawali https://");
                    await kumpulkanTugas({ d, saya }, c, n, { files, repo: repo.trim(), catatan: catatan.trim() });
                    await muat("tugas");
                    toast(lama ? "Perubahan tugas disimpan" : "Tugas berhasil dikumpulkan");
                    router.push(ke);
                  });
                }}
              >
                <Medan label="Berkas" bantu="Unggah minimal satu berkas atau isi tautan repositori." grup><Unggah folder={`tugas/${c.id}/m${n}`} izin={FORMAT} isi={files} ubah={setFiles} /></Medan>
                <Medan label="Tautan Repositori"><Masukan ikon="link_chain" type="url" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="https://github.com/..." /></Medan>
                <Medan label="Catatan Untuk Asisten Lab" opsional><AreaTeks value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Tulis catatan untuk asisten" /></Medan>
                <div className="flex flex-wrap justify-end gap-3">
                  {lama ? <Tombol jenis="bahaya" onClick={() => setYakin(true)}>Batalkan Pengumpulan</Tombol> : <Tombol href={ke}>Batal</Tombol>}
                  <Tombol type="submit" jenis="utama" sibuk={sibuk}>{lama ? "Simpan Perubahan" : "Kumpulkan Tugas Sekarang"}</Tombol>
                </div>
              </form>
            )}
          </Kartu>
        }
        kanan={
          <>
            <Kartu judul="Deadline Pengumpulan">
              <p className="mb-3 text-lg font-bold text-tinta">{tenggatTugas(c, m) || "Tanpa batas waktu"}</p>
              {sisa !== null && !dinilai && <Info nada={sisa > 0 ? "biru" : "merah"} ikon="clock">{sisa > 0 ? `Sisa waktu ${durasi(sisa)}.${lama ? " Pengumpulan masih dapat diubah." : ""}` : "Sudah lewat."}</Info>}
            </Kartu>
            <Kartu judul="Berkas dari Asisten" sub={`${soal.length} berkas`}>{soal.length ? <div className="grid gap-3">{soal.map((b, i) => <BarisBerkas key={i} b={b} folder={`materi/${c.id}/tugas`} />)}</div> : <p className="text-[13px] text-redup">Asisten tidak melampirkan berkas.</p>}</Kartu>
          </>
        }
      />
      {yakin && <Yakin judul="Batalkan Pengumpulan?" isi="Tugas ini akan dianggap belum dikumpulkan. Kamu bisa mengumpulkan ulang sebelum deadline." ya="Ya, Batalkan" batal="Kembali" sibuk={sibuk} tutup={() => setYakin(false)} lanjut={() => jalan(async () => { await batalkanTugas({ d, saya }, c.id, n); await muat("tugas"); setFiles([]); setYakin(false); toast("Pengumpulan dibatalkan"); })} />}
    </>
  );
}
