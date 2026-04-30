import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Urna Simulado — Votação digital inspirada na urna eletrônica",
  description: "Plataforma educacional de votação digital com UI inspirada na urna eletrônica brasileira",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body className="relative overflow-x-hidden">
        <div className="fixed inset-0 -z-10 overflow-hidden">
          <div className="blob w-[520px] h-[520px] bg-urna-accent/40 -top-32 -left-32" />
          <div className="blob w-[600px] h-[600px] bg-urna-accent-2/30 top-1/3 -right-40" />
          <div className="blob w-[480px] h-[480px] bg-urna-green/25 bottom-0 left-1/3" />
        </div>
        {children}
      </body>
    </html>
  );
}
