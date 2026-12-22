"use client";

import { notFound, useParams, useRouter } from "next/navigation";
import { Dua, Ikon, Info, Kartu, Kepala, Kosong, Orang } from "@/components/dasar";
import { BarisBerkas } from "@/components/formulir";
import { FormRubrik, RUBRIK_TUGAS } from "@/components/rubrik";
import { useToast } from "@/components/umpan";
import { beriNilaiTugas, terkunci } from "@/lib/aksi/praktikum";
import { judulTugas, tugasMilik } from "@/lib/hitung";
import { usePertemuan } from "@/lib/param";
import { tanggalJam } from "@/lib/waktu";

export default function NilaiTugas() {
  const { d, saya, muat, c, m } = usePertemuan();
  const { nim } = useParams<{ nim: string }>();
  const router = useRouter();
  const toast = useToast();
  const n = m.meeting_number;
  const t = tugasMilik(d, c.id, n, nim);
  if (!t) notFound();
  const ke = `/aslab/penilaian/${c.id}/${n}`;
  const ajuan = d.sanggah.find((s) => s.course_id === c.id && s.modul === n && s.user_identifier === nim && s.status === "pending");
  const lanjut = d.tugas.find((x) => x.course_id === c.id && x.meeting_number === n && x.status === "submitted" && x.user_identifier !== nim);
  return (
    <>
      <Kepala jejak={[["Penilaian", "/aslab/penilaian"], [`${c.name} • Pertemuan ${n}`, ke], [t.user_name]]} kembali={ke} judul="Penilaian Tugas" sub={`${judulTugas(c, m) || `Tugas ${n}`} • ${c.name}`} />
      {ajuan && <Info nada="kuning" ikon="chat_bubble">Praktikan menyanggah nilai ini: “{ajuan.reason}”. Menyimpan nilai baru akan menyelesaikan sanggahannya.</Info>}
      <Dua
        kiri={
          <Kartu judul="Hasil Pengumpulan" sub={`Diperbarui ${tanggalJam(t.updated_at)}`}>
            <div className="grid gap-4">
              <Orang nama={t.user_name} sub={t.user_identifier} />
              {t.files_json.map((b, i) => <BarisBerkas key={i} b={b} folder={`tugas/${c.id}/m${n}`} />)}
              {t.repo_url && <p className="flex items-start gap-2.5"><Ikon n="link_chain" s={16} className="mt-0.5 text-redup" /><a href={/^https?:/.test(t.repo_url) ? t.repo_url : `https://${t.repo_url}`} target="_blank" rel="noreferrer" className="break-all font-semibold text-utama hover:underline">{t.repo_url}</a></p>}
              {!t.files_json.length && !t.repo_url && <Kosong ikon="file">Tidak ada lampiran.</Kosong>}
              {t.note && <div className="rounded-lg bg-latar p-4 text-[13px]"><p className="mb-1 font-semibold text-tinta">Catatan praktikan</p><p className="whitespace-pre-line">{t.note}</p></div>}
            </div>
          </Kartu>
        }
        kanan={
          <Kartu judul="Rubrik Penilaian">
            <FormRubrik
              key={nim}
              rubrik={RUBRIK_TUGAS}
              skor={t.score}
              catatan={t.feedback ?? ""}
              kunci={terkunci({ d, saya }, c.id)}
              simpan={async (skor, catatan) => {
                await beriNilaiTugas({ d, saya }, c, n, { nim, nama: t.user_name }, skor, catatan);
                await muat("tugas", "sanggah");
                toast(`Nilai ${t.user_name} disimpan: ${skor} / 100`);
                router.push(lanjut ? `${ke}/${lanjut.user_identifier}` : ke);
              }}
            />
          </Kartu>
        }
      />
    </>
  );
}
