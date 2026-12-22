import { Suspense } from "react";
import { Kerangka } from "@/components/kerangka";

export default function LayoutPortal({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p role="status" className="grid min-h-dvh place-items-center font-semibold text-redup">Memuat ITLG Web…</p>}>
      <Kerangka>{children}</Kerangka>
    </Suspense>
  );
}
