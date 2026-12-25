import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

// Tipografías del prototipo, alojadas con el sitio (sin pedirlas a Google desde el navegador)
const texto = Inter({
  variable: "--fuente-texto",
  subsets: ["latin"],
});

const titulos = Playfair_Display({
  variable: "--fuente-titulos",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Brasa",
  description:
    "Sistema web para restaurantes: sitio público con carta y reservas, panel del servicio (salón, comandas, carta e insumos) y agente de WhatsApp.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // La CSP con nonce exige renderizado dinámico (ver src/proxy.ts)
  await connection();

  return (
    <html lang="es" className={`${texto.variable} ${titulos.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
