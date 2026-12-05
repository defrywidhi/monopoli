import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Monopoli Bank — Bankir digital",
  description: "Kelola saldo dan transaksi permainan Monopoli bersama-sama.",
  applicationName: "Monopoli Bank",
};

export const viewport: Viewport = {
  themeColor: "#153f35",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
