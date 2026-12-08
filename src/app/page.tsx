import type { Metadata } from "next";
import HomeClient from "./HomeClient";

export const metadata: Metadata = {
  title: { absolute: "BLACK Tandil — Ropa urbana y streetwear" },
  description: "Ropa urbana de Tandil: camisacos, buzos, remeras y pantalones. Pagá con Mercado Pago y recibí en todo el país.",
  alternates: { canonical: "/" },
  openGraph: {
    title: { absolute: "BLACK Tandil — Ropa urbana y streetwear" },
    description: "Ropa urbana de Tandil. Envíos a todo el país.",
  },
};

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://somosblack.ar";

// Marca + tienda local (Tandil) para Google
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: "BLACK",
  alternateName: "Somos BLACK",
  url: SITE,
  logo: `${SITE}/opengraph-image`,
  image: `${SITE}/opengraph-image`,
  sameAs: ["https://instagram.com/somosblack.ar"],
  address: {
    "@type": "PostalAddress",
    addressLocality: "Tandil",
    addressRegion: "Buenos Aires",
    addressCountry: "AR",
  },
  areaServed: "AR",
  currenciesAccepted: "ARS",
  paymentAccepted: "Mercado Pago",
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomeClient />
    </>
  );
}