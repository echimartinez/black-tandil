import type { Metadata } from "next";
import ProductGrid from "@/components/ProductGrid";
import dbConnect from "@/lib/mongodb";
import ProductModel from "@/model/Product";
import { Product } from "@/types";

export const metadata: Metadata = {
  title: "Tienda — Todos los productos",
  description: "Toda la ropa urbana de BLACK Tandil: camisacos, buzos, remeras y pantalones. Pagá con Mercado Pago y recibí en todo el país.",
  alternates: { canonical: "/tienda" },
};

// Los productos vienen en el HTML (los ve Google y aparecen sin esperar al navegador)
export const dynamic = "force-dynamic";

async function getProducts(): Promise<Product[] | undefined> {
  try {
    await dbConnect();
    const raw = await ProductModel.find({ active: true }).sort({ createdAt: -1 }).lean();
    return (JSON.parse(JSON.stringify(raw)) as (Product & { _id: string })[]).map(p => ({ ...p, id: p._id }));
  } catch (err) {
    console.error("❌ Tienda: no se pudo leer la base", err);
    return undefined; // ProductGrid los pide por API como antes
  }
}

export default async function TiendaPage() {
  const products = await getProducts();
  return (
    <div className="w-full">
      <div className="px-3 md:px-8 pt-8 md:pt-12 pb-4">
        <h1 className="font-bebas text-5xl md:text-7xl leading-[0.9] text-foreground">Tienda</h1>
        <p className="font-dm text-sm text-muted mt-2">Camisacos, buzos, remeras y pantalones. Hechos para la calle.</p>
      </div>
      <ProductGrid productList={products} />
    </div>
  );
}
