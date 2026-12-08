import type { Metadata } from "next";
import { Bebas_Neue, DM_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import Header from "@/components/Header";
import AuthProvider from "@/components/AuthProvider";
import SplashScreen from "@/components/SplashScreen";
import ScrollUtils from "@/components/ScrollUtils";
import BottomNav from "@/components/BottomNav";
import GoogleAnalytics from "@/components/GoogleAnalytics";

const bebas = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm",
  subsets: ["latin"],
});

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://somosblack.ar";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "BLACK — Ropa urbana",
    template: "%s | BLACK",
  },
  description: "Tienda de ropa urbana. Buzos, remeras, pantalones y más. Envíos a todo el país.",
  keywords: ["ropa urbana", "streetwear", "indumentaria", "buzos", "remeras", "Argentina", "somosblack"],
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
    <html lang="es" className={`${bebas.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        {/* Antes de pintar: si el splash ya se vio en esta sesión, lo ocultamos
            para que no aparezca ni un instante al recargar o entrar a otra página. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(sessionStorage.getItem('black_splash_seen')==='1')document.documentElement.classList.add('splash-seen')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F5F4F0] text-[#111] overflow-x-hidden">
        <GoogleAnalytics />
        <AuthProvider>
          <SplashScreen />
          <ScrollUtils />
          <CartProvider>
            <Header />
            <main className="flex-1 w-full">
              {children}
            </main>
            <footer className="bg-[#111] text-white mt-12">
              <div className="w-full px-4 py-8">
                <p className="font-bebas text-3xl mb-1">SOMOSBLACK.AR</p>
                <p className="font-dm text-xs text-[#888] tracking-wide">
                  Ropa urbana · Argentina ·{" "}
                  <a href="https://instagram.com/somosblack.ar" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                    @somosblack.ar
                  </a>
                </p>
                <div className="border-t border-[#333] mt-6 pt-4 text-xs text-[#555] font-dm">
                  © {new Date().getFullYear()} BLACK. Todos los derechos reservados.
                </div>
              </div>
            </footer>
            <CartDrawer />
            <BottomNav />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}