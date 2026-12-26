import type { Metadata } from "next";
import localFont from "next/font/local";
import { Header } from "@/components/layout/Header";
import { AuthHydrator } from "@/components/layout/AuthHydrator";
import { Footer } from "@/components/layout/Footer";
import { AppMain, HideOnLanding } from "@/components/layout/Chrome";
import "./globals.css";

const plusJakartaSans = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-plus-jakarta-sans",
  weight: "200 800",
});

const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Katerine — Catering, on schedule.",
  description:
    "Katerine delivers chef-made meal packs to offices and homes across Jakarta on a schedule you set once.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <AuthHydrator />
        <HideOnLanding>
          <Header />
        </HideOnLanding>
        <AppMain>{children}</AppMain>
        <HideOnLanding>
          <Footer />
        </HideOnLanding>
      </body>
    </html>
  );
}
