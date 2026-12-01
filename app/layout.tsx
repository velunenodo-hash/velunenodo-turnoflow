import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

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
  title: "Velune Nodo | Reservá tu turno online",
  description:
    "Encontrá negocios de cuidado personal y reservá tu turno online: estética, masajes, manicura, depilación y más.",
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
      className={`${geistSans.variable} ${jakarta.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
