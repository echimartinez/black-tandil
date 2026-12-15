import type { Metadata } from "next";
import ProductGrid from "@/components/ProductGrid";
import ShopIntro from "@/components/ShopIntro";
import { loadShopChips } from "@/lib/shopNav";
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
  const chips = await loadShopChips(products ?? []);
  return (
    <div className="w-full">
      <ShopIntro
        title="Tienda"
        accent="lo que hay en el perchero"
        description="Camisacos, buzos, remeras y pantalones. Elegí tu talle y llevátelo."
        chips={products ? chips : []}
        active="/tienda"
      />
      <ProductGrid productList={products} />
    </div>
  );
}
