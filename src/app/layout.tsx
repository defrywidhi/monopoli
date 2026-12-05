import type { Metadata, Viewport } from "next";
import "./globals.css";

const publicOrigin = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
const metadataBase = new URL(
  publicOrigin
    ? publicOrigin.startsWith("http") ? publicOrigin : `https://${publicOrigin}`
    : "http://localhost:3000",
);
const isIndexableDeployment = process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";

export const metadata: Metadata = {
  metadataBase,
  title: { default: "Monopoli Bank — Bankir digital", template: "%s | Monopoli Bank" },
  description: "Bank digital untuk permainan Monopoli. Kelola saldo, transaksi, dan aset bersama pemain lain dari ponsel.",
  applicationName: "Monopoli Bank",
  keywords: ["Monopoli", "bank digital", "bankir", "saldo permainan", "keluarga"],
  authors: [{ name: "Monopoli Bank" }],
  creator: "Monopoli Bank",
  publisher: "Monopoli Bank",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Monopoli Bank",
    title: "Monopoli Bank — Bankir digital",
    description: "Kelola saldo, transaksi, dan aset permainan Monopoli bersama-sama.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Monopoli Bank — Bankir digital",
    description: "Kelola saldo, transaksi, dan aset permainan Monopoli bersama-sama.",
  },
  robots: { index: isIndexableDeployment, follow: isIndexableDeployment },
  formatDetection: { telephone: false, email: false, address: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Monopoli Bank", statusBarStyle: "default" },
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
