import CategoryModel from "@/model/Category";
import { matchesCategory, isRealSale } from "@/lib/categories";
import type { Product } from "@/types";

export interface ShopChip {
  name: string;
  href: string;
  count: number;
  highlight?: boolean;
}

interface CategoryDoc { name: string; slug: string; highlight?: boolean }

// Pastillas de categoría para la tienda y las categorías: solo las que
// tienen productos, con cuántos hay. "Todo" va primero. Si la base falla,
// devuelve solo "Todo" y la página sigue andando.
export async function loadShopChips(products: Pick<Product, "category" | "sale" | "price" | "originalPrice">[]): Promise<ShopChip[]> {
  const chips: ShopChip[] = [{ name: "Todo", href: "/tienda", count: products.length }];
  try {
    const cats = await CategoryModel.find().sort({ order: 1, createdAt: 1 }).lean<CategoryDoc[]>();
    for (const c of cats) {
      const count = c.slug === "sale"
        ? products.filter(p => isRealSale(p)).length
        : products.filter(p => matchesCategory(p.category, c.slug)).length;
      if (count > 0) chips.push({ name: c.name, href: `/categoria/${c.slug}`, count, highlight: c.highlight });
    }
  } catch (err) {
    console.error("❌ Tienda: no se pudieron leer las categorías", err);
  }
  return chips;
}
