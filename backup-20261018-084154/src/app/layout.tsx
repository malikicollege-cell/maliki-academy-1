import type { Metadata } from "next";
import { Cairo, Amiri } from "next/font/google";
import "./globals.css";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

const cairo = Cairo({ variable: "--font-cairo", subsets: ["arabic", "latin"], display: "swap" });
const amiri = Amiri({ variable: "--font-amiri", subsets: ["arabic", "latin"], weight: ["400", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "أكاديمية الفقه المالكي",
  description: "منصة تعليمية واختبارات إلكترونية في الفقه المالكي، مع شرحٍ تفصيلي واختبارات متجددة وشهادات إلكترونية موثّقة.",
  keywords: ["الفقه المالكي", "أكاديمية", "الشرح الصغير", "الدردير", "اختبارات إلكترونية"],
  authors: [{ name: "أكاديمية الفقه المالكي" }],
  icons: { icon: "/academy-logo.jpg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} ${amiri.variable} font-sans antialiased bg-background text-foreground`}>
        {children}
        <SonnerToaster position="top-center" richColors closeButton dir="rtl" />
      </body>
    </html>
  );
}
