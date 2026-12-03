import type { NextConfig } from "next";

// Cabeceras de seguridad básicas para todas las páginas.
// No se agrega Content-Security-Policy: Next inserta scripts propios dentro de la página y exigiría
// un "nonce" por pedido, lo que desactiva el guardado de páginas. Queda anotado en el backlog (tarea 94).
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
