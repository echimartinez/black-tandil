import type { Metadata } from "next";
import dbConnect from "@/lib/mongodb";
import Product from "@/model/Product";
import ExplorarClient from "./ExplorarClient";

export const metadata: Metadata = {
  title: "Explorar",
  description: "Deslizá y descubrí toda la ropa de BLACK. Elegí tu talle y sumala al carrito sin salir.",
};

// Lee de la base en cada request (igual que la ficha de producto); evita que el build
// intente prerenderizar la página sin conexión a MongoDB.
export const dynamic = "force-dynamic";

async function getProducts() {
  try {
    await dbConnect();
    const list = await Product.find({ active: true }).sort({ createdAt: -1 }).limit(40).lean();
    return JSON.parse(JSON.stringify(list));
  } catch {
    return [];
  }
}

export default async function ExplorarPage() {
  const raw = await getProducts();

  // Mismo criterio que la ficha: Map de Mongoose → objeto plano, y `id` siempre presente.
  const products = raw.map((p: Record<string, unknown> & { _id: string; stockBySize?: Record<string, number> }) => ({
    ...p,
    id: p._id,
    stockBySize: p.stockBySize ? Object.fromEntries(Object.entries(p.stockBySize)) : undefined,
  }));

  return <ExplorarClient products={products} />;
}