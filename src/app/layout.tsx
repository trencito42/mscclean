import type { Metadata, Viewport } from "next";
import "@b4/tokens/css";
import "@b4/react/styles.css";
import "allo-font/friendly";
import "./globals.css";
import { UiSounds } from "@/components/site/UiSounds";

export const metadata: Metadata = {
  title: "MSC Cleaning: curățenie acasă în București",
  description: "Alegi câte camere ai, vezi prețul pe loc și rezervi online. Anulare gratuită cu 24 de ore înainte.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://msc-cleaning.ro"),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0d" },
  ],
};

// Porcelain (light) implicit, Graphite (dark) dacă telefonul e pe dark mode.
// Rulează înainte de primul paint ca să nu clipească tema.
const themeScript = `(function(){try{var d=window.matchMedia('(prefers-color-scheme: dark)');var r=document.documentElement;function a(){r.setAttribute('data-b4-theme',d.matches?'graphite':'porcelain')}a();d.addEventListener('change',a)}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" data-b4-theme="porcelain" data-b4-density="comfortable" data-b4-contrast="default" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <UiSounds />
      </body>
    </html>
  );
}
