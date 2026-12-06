import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Abertura } from "@/components/Abertura";

export const metadata: Metadata = {
  title: { default: "GeraKitnet", template: "%s · GeraKitnet" },
  description: "Gestão de kitnets: inquilinos, contratos, cobranças, comprovantes e relatórios",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "GeraKitnet", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#16171b", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&family=IBM+Plex+Mono:wght@500&display=swap" />
      </head>
      <body className="antialiased"><Abertura />{children}</body>
    </html>
  );
}
