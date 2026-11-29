import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";

const font = Bricolage_Grotesque({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tindahan POS",
  description: "Point of sale and inventory for a sari-sari store",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}>
        <Nav />
        <main className="mx-auto max-w-7xl px-3 pb-28 pt-3 sm:px-4">{children}</main>
      </body>
    </html>
  );
}
