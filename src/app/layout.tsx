import type { Metadata } from "next";
import { Archivo, Bebas_Neue, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import Header from "@/components/Header";
import AuthProvider from "@/components/AuthProvider";
import ScrollUtils from "@/components/ScrollUtils";
import BottomNav from "@/components/BottomNav";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";

const bebas = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas",
  subsets: ["latin"],
});

const serif = Instrument_Serif({
  variable: "--font-serif",
  weight: "400",
  style: ["italic"],
  subsets: ["latin"],
});

// Archivo variable con eje de ancho: la misma familia sirve para texto
// (ancho normal) y para títulos condensados. Bebas queda solo para el logo.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  // Pesa ~90 KB: no la precargamos para que la foto principal (lo que el
  // cliente vino a ver) baje primero. Mientras tanto se ve la letra del sistema.
  preload: false,
});

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://somosblack.ar";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "BLACK — Ropa urbana",
    template: "%s | BLACK",
  },
  description: "Ropa urbana de Tandil: camisacos, buzos, remeras y pantalones. Envíos a todo el país.",
  keywords: ["ropa urbana Tandil", "streetwear", "camisacos", "buzos oversize", "remeras", "indumentaria Tandil", "somosblack"],
  authors: [{ name: "BLACK" }],
  creator: "BLACK",
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: BASE_URL,
    siteName: "BLACK",
    title: "BLACK — Ropa urbana",
    description: "Tienda de ropa urbana. Buzos, remeras, pantalones y más. Envíos a todo el país.",
    // La imagen la genera src/app/opengraph-image.tsx
  },
  twitter: {
    card: "summary_large_image",
    title: "BLACK — Ropa urbana",
    description: "Tienda de ropa urbana. Envíos a todo el país.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${bebas.variable} ${archivo.variable} ${serif.variable}`} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-[#EFEAE2] text-[#1C1916] overflow-x-hidden">
        <GoogleAnalytics />
        <AuthProvider>
          <ScrollUtils />
          <CartProvider>
            <Header />
            <main className="flex-1 w-full">
              {children}
            </main>
            <Footer />
            <CartDrawer />
            <BottomNav />
            <WhatsAppButton />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}