// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title: "ViVuCoach - Nền tảng đặt vé xe khách liên tỉnh chất lượng cao",
  description:
    "Đặt vé xe khách liên tỉnh trực tuyến đa nhà xe. Giữ chỗ trực tuyến và thanh toán tiền mặt tại nhà xe.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${inter.variable} ${plusJakarta.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://lh3.googleusercontent.com"
        />
        <link
          rel="preconnect"
          href="https://images.unsplash.com"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- Root layout loads Material Symbols for every App Router page. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="bg-surface font-sans text-on-surface antialiased selection:bg-secondary-container selection:text-primary-container">
        {children}
      </body>
    </html>
  );
}