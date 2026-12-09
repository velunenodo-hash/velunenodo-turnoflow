import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import ServiceWorker from "./components/ServiceWorker";
import InlineScript from "./components/InlineScript";
import { THEME_SCRIPT } from "../lib/theme";

import { NOMBRE_PLATAFORMA } from "../lib/marca";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Sans moderna para las páginas de TurnoFlow (portada y /negocios)
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

// Serif elegante para los títulos de los sitios de cada negocio
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${NOMBRE_PLATAFORMA} | Reservá tu turno online`,
  description:
    "Encontrá negocios de cuidado personal y reservá tu turno online: estética, masajes, manicura, depilación y más.",
  // Nombre al agregar a la pantalla de inicio en iPhone.
  appleWebApp: { title: `${NOMBRE_PLATAFORMA}` },
};

// Color de la barra del navegador en el celular (el mismo fondo oscuro de la portada y el panel)
export const viewport: Viewport = {
  themeColor: "#0a0a16",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      // El script de abajo agrega data-theme antes de que React tome la página.
      suppressHydrationWarning
      className={`${geistSans.variable} ${jakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        <InlineScript html={THEME_SCRIPT} />
        {/* Ícono para iPhone. Va acá porque metadata.icons reemplazaría al ícono de app/icon.tsx. */}
        <link rel="apple-touch-icon" href="/icons/maskable-512.png" />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
