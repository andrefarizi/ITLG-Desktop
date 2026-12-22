"use client";

import { notFound, useParams, useRouter } from "next/navigation";
import { Dua, Ikon, Kartu, Kepala, Kosong, Orang } from "@/components/dasar";
import { BarisBerkas } from "@/components/formulir";
import { FormRubrik, RUBRIK_PROJECT } from "@/components/rubrik";
import { useToast } from "@/components/umpan";
import { terkunci } from "@/lib/aksi/praktikum";
import { NAMA_UJIAN, beriNilaiProject } from "@/lib/aksi/ujian";
import { hasilMilik, ujianDari } from "@/lib/hitung";
import { usePraktikum } from "@/lib/param";
import { tanggalJam } from "@/lib/waktu";

export default function NilaiProject() {
  const { d, saya, muat, c } = usePraktikum();
  const { jenis, nim } = useParams<{ jenis: string; nim: string }>();
  const router = useRouter();
  const toast = useToast();
  const u = ujianDari(d, c.id).find((x) => x.exam_kind === jenis);
  const h = u && hasilMilik(d, u.id, nim);
  if (!u || !h || u.exam_type !== "project") notFound();
  const nama = NAMA_UJIAN[u.exam_kind];
  const ke = `/aslab/praktikum/${c.id}`;
  const tautan = [["GitHub", h.github_url], ["Figma", h.figma_url], ["Tautan lain", h.project_url]].filter(([, x]) => x);
  return (
    <>
      <Kepala jejak={[["Praktikum", "/aslab/praktikum"], [c.name, ke], [`Project ${nama}`, `${ke}/ujian/${jenis}/hasil`], [h.user_name]]} kembali={`${ke}/ujian/${jenis}/hasil`} judul={`Penilaian Project ${nama}`} sub={`${u.title} • ${c.name}`} />
      <Dua
        kiri={
          <Kartu judul={h.project_name || "Project"} sub={`Dikumpulkan ${tanggalJam(h.submitted_at)}`}>
            <div className="grid gap-4">
              <Orang nama={h.user_name} sub={h.user_identifier} />
              {h.files_json.map((b, i) => <BarisBerkas key={i} b={b} folder={`ujian/${c.id}/${u.exam_kind}`} />)}
              {tautan.map(([t, x]) => <p key={t} className="flex items-start gap-2.5"><Ikon n="link_chain" s={16} className="mt-0.5 text-redup" /><span>{t}: <a href={x} target="_blank" rel="noreferrer" className="break-all font-semibold text-utama hover:underline">{x}</a></span></p>)}
              {!h.files_json.length && !tautan.length && <Kosong ikon="file">Tidak ada lampiran.</Kosong>}
              {h.note && <p className="whitespace-pre-line rounded-lg bg-latar p-4 text-[13px]">{h.note}</p>}
            </div>
          </Kartu>
        }
        kanan={
          <Kartu judul="Rubrik Penilaian">
            <FormRubrik
              rubrik={RUBRIK_PROJECT}
              skor={h.score}
              catatan={h.feedback ?? ""}
              kunci={terkunci({ d, saya }, c.id)}
              simpan={async (skor, catatan) => {
                await beriNilaiProject({ d, saya }, c, u, h, skor, catatan);
                await muat("hasil");
                toast(`Nilai ${nama} ${h.user_name} disimpan: ${skor} / 100`);
                router.push(`${ke}/ujian/${jenis}/hasil`);
              }}
            />
          </Kartu>
        }
      />
    </>
  );
}
