import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Solo desarrollo: permite abrir el sitio desde un navegador dentro de Docker
  allowedDevOrigins: ["host.docker.internal"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    // Las páginas reciben su CSP en src/proxy.ts, que no pasa por estas rutas (igual que GymOS)
    const sinRecursos = [
      {
        key: "Content-Security-Policy",
        value: "default-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
      },
    ];
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: "/_next/:path*", headers: sinRecursos },
      { source: "/api/:path*", headers: sinRecursos },
    ];
  },
};

export default nextConfig;
