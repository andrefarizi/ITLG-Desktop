import type { Metadata } from "next";
import "@fontsource-variable/montserrat";
import "./globals.css";
import { PenyediaData } from "@/lib/data";
import { PenyediaToast } from "@/components/umpan";

export const metadata: Metadata = {
  title: { default: "ITLG Web", template: "%s • ITLG Web" },
  description: "Portal praktikum Laboratorium ITLG, Fasilkom-TI USU.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id">
      <body>
        <PenyediaToast>
          <PenyediaData>{children}</PenyediaData>
        </PenyediaToast>
      </body>
    </html>
  );
}
