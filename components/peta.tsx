import { Ikon, cx } from "./dasar";

/** Gambaran jarak terhadap titik lab; lingkaran menandai radius presensi. */
export function PetaArea({ nama, radius, jarak, label = "Anda" }: { nama: string; radius: number; jarak?: number | null; label?: string }) {
  const dalam = jarak !== undefined && jarak !== null && jarak <= radius;
  // Skema, bukan skala sebenarnya: posisi dibatasi supaya selalu terlihat.
  const geser = jarak === undefined || jarak === null ? 0 : Math.min(46, (jarak / radius) * 32);
  return (
    <div role="img" aria-label={`${nama}, radius ${radius} meter${jarak != null ? `, jarak ${Math.round(jarak)} meter` : ""}`} className="relative grid h-60 place-items-center overflow-hidden rounded-xl border border-garis bg-[#e8edf3] shadow-cekung" style={{ backgroundImage: "linear-gradient(#fff 5px, transparent 5px), linear-gradient(90deg, #fff 5px, transparent 5px)", backgroundSize: "76px 58px" }}>
      <span className={cx("absolute size-40 rounded-full border-2", dalam || jarak == null ? "border-biru bg-biru/15" : "border-merah bg-merah/10")} />
      <span className="relative grid justify-items-center gap-1"><span className="grid size-9 place-items-center rounded-full bg-utama text-white shadow-utama"><Ikon n="location" s={18} /></span><span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-tinta shadow-tombol">{nama}</span></span>
      {jarak != null && <span className="absolute top-1/2 grid justify-items-center gap-1" style={{ left: `calc(50% + ${geser}%)`, transform: "translate(-50%, -110%)" }}><span className="size-4 rounded-full border-[3px] border-white bg-biru shadow" /><span className="rounded-md bg-biru px-2 py-0.5 text-[11px] font-semibold text-white">{label}</span></span>}
      <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold text-teks">Radius {radius} m</span>
    </div>
  );
}
