import Image from "next/image";
import { Logo } from "@/components/kerangka";

export default function LayoutMasuk({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
      <aside className="hidden flex-col justify-between gap-10 bg-utama p-14 text-white lg:flex">
        <Logo putih besar />
        <div className="max-w-[484px]">
          <Image src="/img/portal.webp" alt="Asisten lab ITLG sedang bekerja dengan laptop" width={588} height={438} loading="eager" className="h-auto w-full rounded-[32px]" />
          <p className="mt-8 text-[32px] font-bold leading-tight">Portal Praktikum ITLG</p>
          <p className="mt-3 text-base">Mulailah Pengalaman Praktikum yang Lebih Mudah dan Menyenangkan</p>
        </div>
        <p className="text-[13px]">Laboratorium ITLG • Fasilkom-TI USU</p>
      </aside>
      <main className="flex flex-col items-center justify-center px-5 py-10">
        <div className="mb-8 lg:hidden"><Logo besar /></div>
        <div className="w-full max-w-[440px]">{children}</div>
      </main>
    </div>
  );
}
