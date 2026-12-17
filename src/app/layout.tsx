import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kovil Administration | Receipt & Temple Stock Management",
  description:
    "Secure Hindu Kovil collection receipts, authorised officer signatory snapshots, and Pujai consumable stock management.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${notoTamil.variable}`}>
      <body className="min-h-screen bg-[#faf7f2] text-stone-900">{children}</body>
    </html>
  );
}
