import type { Meja } from "@/lib/jenis";
import { Ikon, cx } from "./dasar";

const GAYA = {
  tersedia: "border-garis bg-white text-tinta shadow-tombol hover:border-merah-garis",
  terisi: "border-garis-kartu bg-[#e9ebf0] text-[#7b8493] shadow-cekung",
  dipilih: "border-utama bg-utama text-white shadow-utama",
  rusak: "border-merah-garis bg-merah-muda text-merah",
};

/** Denah 6 baris × 5 kolom dengan lorong setelah kolom ketiga. */
export function Denah({ meja, dipilih, pilih, milikku, labelDipilih = "Dipilih" }: { meja: Meja[]; dipilih: number | null; pilih?: (m: Meja) => void; milikku?: number; labelDipilih?: string }) {
  const keadaan = (m: Meja): keyof typeof GAYA => (m.desk_number === dipilih || m.desk_number === milikku ? (m.status === "broken" ? "rusak" : "dipilih") : m.status === "broken" ? "rusak" : m.status === "taken" ? "terisi" : "tersedia");
  const nama = { tersedia: "Tersedia", terisi: "Terisi", dipilih: labelDipilih, rusak: "Rusak" };
  return (
    <div className="overflow-x-auto rounded-xl border border-garis-kartu bg-latar p-4 shadow-cekung sm:p-6">
      <div className="mx-auto grid w-fit min-w-[360px] gap-4">
        <div className="flex items-center justify-center gap-2 rounded-lg border border-garis py-2.5 text-[13px] font-semibold text-redup">
          <Ikon n="desktop_device" s={16} /> Meja Asisten &amp; Layar Proyektor
        </div>
        <div className="grid grid-cols-[repeat(3,68px)_28px_repeat(2,68px)] justify-center gap-2.5">
          {[...meja].sort((a, b) => a.desk_number - b.desk_number).map((m) => {
            const k = keadaan(m);
            const kol = ((m.desk_number - 1) % 5) + 1;
            return (
              <button
                key={m.desk_number}
                type="button"
                disabled={!pilih}
                aria-pressed={m.desk_number === dipilih}
                aria-label={`Meja ${m.desk_number}, ${nama[k]}`}
                onClick={() => pilih?.(m)}
                style={{ gridColumn: kol > 3 ? kol + 1 : kol }}
                className={cx("grid h-[52px] place-content-center rounded-lg border text-center leading-tight", GAYA[k], m.desk_number === dipilih && k === "rusak" && "ring-2 ring-merah")}
              >
                <span className="text-sm font-bold">{String(m.desk_number).padStart(2, "0")}</span>
                <span className="text-[11px]">{m.pc_code}</span>
              </button>
            );
          })}
        </div>
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-medium text-teks">
          {(Object.keys(GAYA) as (keyof typeof GAYA)[]).map((k) => (
            <li key={k} className="flex items-center gap-2"><span className={cx("size-3.5 rounded border", GAYA[k])} />{nama[k]}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
