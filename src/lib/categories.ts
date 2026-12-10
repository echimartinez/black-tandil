// Reglas compartidas para saber qué productos van en cada categoría y
// cuáles cuentan como oferta. Las usan la página de categoría, el menú
// (/api/categories) y el home, así no muestran cosas distintas.

// El producto guarda la categoría como texto: "Hombre / Buzos".
export function matchesCategory(productCategory: string | undefined | null, mainSlug: string, subSlug?: string): boolean {
  if (!productCategory) return false;
  const catLower = productCategory.toLowerCase();
  const slug = subSlug ?? mainSlug;
  return catLower.includes(slug.replace(/-/g, " "));
}

// Una oferta sin precio anterior más alto no es oferta para el cliente:
// no se ve ningún descuento. Solo cuenta si hay precio tachado real.
export function isRealSale(p: { sale?: boolean; price?: number; originalPrice?: number | null }): boolean {
  return p.sale === true && typeof p.originalPrice === "number" && typeof p.price === "number" && p.originalPrice > p.price;
}

interface SubCategory { name: string; slug: string }
interface CategoryLike { slug: string; subcategories?: SubCategory[] }

// Deja en el menú solo las categorías y subcategorías que tienen al menos
// un producto activo. Una categoría vacía hace que el cliente se vaya.
export function withProducts<T extends CategoryLike>(categories: T[], productCategories: (string | null | undefined)[]): T[] {
  return categories
    .map(cat => {
      const subs = (cat.subcategories ?? []).filter(sub => {
        const subSlug = sub.slug.split("/").pop() ?? sub.slug;
        return productCategories.some(pc => matchesCategory(pc, cat.slug, subSlug));
      });
      return { ...cat, subcategories: subs };
    })
    .filter(cat => cat.subcategories.length > 0 || productCategories.some(pc => matchesCategory(pc, cat.slug)));
}
