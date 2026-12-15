import type { Metadata } from "next";
import Link from "next/link";
import dbConnect from "@/lib/mongodb";
import ProductModel from "@/model/Product";
import CategoryModel from "@/model/Category";
import ProductGrid from "@/components/ProductGrid";
import ShopIntro from "@/components/ShopIntro";
import { loadShopChips } from "@/lib/shopNav";
import { Product } from "@/types";
import { matchesCategory, isRealSale } from "@/lib/categories";

// Server Component: Google recibe el HTML con título, subcategorías y
// productos ya cargados (antes todo se armaba en el navegador).
export const dynamic = "force-dynamic";

interface SubCategory { name: string; slug: string }
interface Category { name: string; slug: string; highlight?: boolean; subcategories: SubCategory[] }
interface Props { params: Promise<{ categoria: string[] }> }

async function load(slugParts: string[]) {
  const [mainSlug, subSlug] = slugParts;
  try {
    await dbConnect();
    const [cat, raw] = await Promise.all([
      CategoryModel.findOne({ slug: mainSlug }).lean<Category>(),
      ProductModel.find({ active: true }).sort({ createdAt: -1 }).lean(),
    ]);
    const all = JSON.parse(JSON.stringify(raw)) as (Product & { _id: string })[];
    const products: Product[] = all
      .filter(p => {
        if (!subSlug && mainSlug === "sale") return isRealSale(p);
        return matchesCategory(p.category, mainSlug, subSlug);
      })
      .map(p => ({ ...p, id: p._id }));
    const category = cat ? (JSON.parse(JSON.stringify(cat)) as Category) : null;
    const sub = subSlug
      ? category?.subcategories.find(s => s.slug === `${mainSlug}/${subSlug}` || s.slug === subSlug) ?? null
      : null;
    return { mainSlug, subSlug, category, sub, products, allProducts: all };
  } catch (err) {
    console.error("❌ Categoría: no se pudo leer la base", err);
    return { mainSlug, subSlug, category: null, sub: null, products: [] as Product[], allProducts: [] as Product[] };
  }
}

function titleFor(d: Awaited<ReturnType<typeof load>>) {
  if (d.mainSlug === "sale" && !d.subSlug) return "Sale";
  if (d.sub) return `${d.sub.name} de ${d.category?.name ?? ""}`.trim();
  return d.category?.name ?? d.mainSlug.replace(/-/g, " ");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria } = await params;
  const d = await load(categoria);
  const title = titleFor(d);
  return {
    title,
    description: `${title} en BLACK, ropa urbana de Tandil. Elegí tu talle y pagá con Mercado Pago. Envíos a todo el país.`,
    alternates: { canonical: `/categoria/${categoria.join("/")}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { categoria } = await params;
  const d = await load(categoria);
  const chips = await loadShopChips(d.allProducts);
  const pageTitle = d.sub ? `${d.category?.name} / ${d.sub.name}` : titleFor(d);

  return (
    <div className="w-full">
      <nav aria-label="Breadcrumb" className="px-4 md:px-8 pt-4 pb-1 flex items-center gap-1 text-xs font-dm text-muted">
        <Link href="/" className="hover:text-[#1C1916] transition-colors">Inicio</Link>
        <span aria-hidden="true">›</span>
        {d.sub ? (
          <>
            <Link href={`/categoria/${d.mainSlug}`} className="hover:text-[#1C1916] transition-colors">{d.category?.name}</Link>
            <span aria-hidden="true">›</span>
            <span className="text-[#1C1916] font-medium" aria-current="page">{d.sub.name}</span>
          </>
        ) : (
          <span className="text-[#1C1916] font-medium" aria-current="page">{pageTitle}</span>
        )}
      </nav>

      <ShopIntro
        title={pageTitle}
        chips={chips}
        active={`/categoria/${d.mainSlug}`}
        highlightTitle={d.category?.highlight}
      />

      {!d.sub && d.category && d.category.subcategories.length > 0 && (
        <div className="px-4 md:px-8 pt-4 flex gap-2 overflow-x-auto scrollbar-none">
          {d.category.subcategories.map(sub => (
            <Link
              key={sub.slug}
              href={`/categoria/${sub.slug}`}
              className="flex-shrink-0 font-dm text-xs font-semibold uppercase tracking-wider px-4 py-2 rounded-full border border-line hover:border-foreground transition-colors text-foreground"
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {d.products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
          <p className="font-bebas text-3xl text-[#CCC] mb-2">SIN PRODUCTOS</p>
          <p className="font-dm text-sm text-muted">No hay productos en esta categoría todavía.</p>
        </div>
      ) : (
        <ProductGrid productList={d.products} />
      )}
    </div>
  );
}
