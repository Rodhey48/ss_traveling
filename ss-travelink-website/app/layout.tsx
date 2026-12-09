import { site } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "SS Travelink | Perjalanan nyaman, sampai tujuan",
    template: "%s | SS Travelink",
  },
  description:
    "Temukan layanan bus AKAP dan bus pariwisata SS Travelink. Lihat pilihan layanan, jelajahi armada, dan hubungi admin untuk informasi perjalanan.",
  applicationName: "SS Travelink",
  icons: { icon: "/favicon.png" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: site.url,
    siteName: "SS Travelink",
    title: "SS Travelink | Perjalanan nyaman, sampai tujuan",
    description:
      "Pilih tiket AKAP atau rencanakan perjalanan bersama bus pariwisata SS Travelink.",
    images: ["/images/hero-bus.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "SS Travelink | Perjalanan nyaman, sampai tujuan",
    description:
      "Pilih tiket AKAP atau rencanakan perjalanan bersama bus pariwisata SS Travelink.",
    images: ["/images/hero-bus.webp"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#101b46",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
