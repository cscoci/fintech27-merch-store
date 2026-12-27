import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Fintech'27 Merch Store",
  description: "Order merch online, pick it up in person.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-lg font-semibold tracking-tight">Fintech&apos;27 Merch Store</Link>
            <Link href="/admin" className="text-sm text-stone-500 hover:text-stone-900">Admin</Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="py-8 text-center text-xs text-stone-400">Order online · pick up in person</footer>
      </body>
    </html>
  );
}
