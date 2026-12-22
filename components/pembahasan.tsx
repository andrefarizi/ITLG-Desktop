import { Kosong, Lencana } from "./dasar";
import { Laci } from "./umpan";

const huruf = (n: number | null | undefined) => (n === null || n === undefined ? "–" : "ABCDEFGH"[n]);
export type ButirSoal = { teks: string; opsi: string[]; kunci: number | null };

/** Rincian jawaban per soal; kunci hanya tampil bila server mengizinkan. */
export function Pembahasan({ judul, sub, soal, jawaban, tutup }: { judul: string; sub: string; soal: ButirSoal[]; jawaban: Record<string, number>; tutup: () => void }) {
  return (
    <Laci judul={judul} sub={sub} tutup={tutup} lebar={520}>
      {!soal.length && <Kosong>Soal tidak tersedia.</Kosong>}
      {soal.map((s, i) => {
        const j = jawaban[i];
        const benar = s.kunci !== null && j === s.kunci;
        return (
          <article key={i} className="rounded-xl border border-garis p-4 shadow-tombol">
            <div className="mb-2 flex items-start justify-between gap-3"><p className="font-semibold text-tinta">{i + 1}. {s.teks}</p>{s.kunci !== null && <Lencana nada={benar ? "hijau" : "merah"}>{benar ? "Benar" : "Salah"}</Lencana>}</div>
            <p className="text-[13px] text-redup">Jawaban {huruf(j)}{j !== undefined && ` • ${s.opsi[j]}`}</p>
            {s.kunci !== null && !benar && <p className="text-[13px] font-semibold text-hijau">Kunci {huruf(s.kunci)} • {s.opsi[s.kunci]}</p>}
          </article>
        );
      })}
    </Laci>
  );
}
