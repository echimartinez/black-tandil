import { notFound } from "next/navigation";
import { Metadata } from "next";
import dbConnect from "@/lib/mongodb";
import Product from "@/model/Product";
import ProductClient from "./ProductClient";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://somosblack.ar";

interface Props {
  params: Promise<{ id: string }>;
}

async function getProduct(id: string) {
  try {
    await dbConnect();
    const product = await Product.findById(id).lean<{ active?: boolean }>();
    // Los productos desactivados desde el admin no se muestran (ni los indexa Google)
    if (!product || product.active === false) return null;
    // Serializar para pasar como prop al Client Component
    return JSON.parse(JSON.stringify(product));
  } catch {
    return null;
  }
}

// ─── Metadata dinámica por producto ──────────────────────────────────────────

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return { title: "Producto no encontrado" };
  }

  // El layout ya agrega " | BLACK" a la pestaña (template "%s | BLACK");
  // para redes sociales armamos el título completo a mano.
  const [catMain, catSub] = String(product.category ?? "").split("/").map((x: string) => x.trim());
  const catLabel = [catSub, catMain].filter(Boolean).join(" de ").toLowerCase();
  const title = `${product.name} | BLACK`;
  const description = product.description
    ? `${product.description} Comprá online en BLACK Tandil, envíos a todo el país.`
    : `${product.name}${catLabel ? ` (${catLabel})` : ""} de BLACK, ropa urbana de Tandil. Elegí tu talle, pagá con Mercado Pago y recibilo en todo el país.`;
  // Sin foto, se usa la imagen general del sitio (src/app/opengraph-image.tsx)
  const images = product.image ? [product.image] : undefined;

  return {
    title: product.name,
    description,
    alternates: { canonical: `/producto/${id}` },
    openGraph: {
      title,
      description,
      url: `${BASE_URL}/producto/${id}`,
      ...(images ? { images: [{ url: images[0], width: 800, height: 800, alt: product.name }] } : {}),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(images ? { images } : {}),
    },
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) notFound();

  // Normalizar stockBySize (Map de Mongoose → objeto plano)
  const normalized = {
    ...product,
    id: product._id,
    stockBySize: product.stockBySize
      ? Object.fromEntries(Object.entries(product.stockBySize))
      : undefined,
  };

  // Datos estructurados para Google (precio, stock y foto en los resultados)
  const stockValues = normalized.stockBySize ? Object.values(normalized.stockBySize as Record<string, number>) : [];
  const inStock = stockValues.length === 0 || stockValues.some(v => Number(v) > 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))],
    description: product.longDescription || product.description || `${product.name} de BLACK, ropa urbana de Tandil.`,
    sku: String(product._id),
    brand: { "@type": "Brand", name: "BLACK" },
    category: product.category,
    offers: {
      "@type": "Offer",
      url: `${BASE_URL}/producto/${id}`,
      priceCurrency: "ARS",
      price: product.price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "BLACK" },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ProductClient product={normalized} />
    </>
  );
}