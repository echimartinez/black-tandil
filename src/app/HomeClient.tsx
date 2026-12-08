"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types";
import ProductCard from "@/components/ProductCard";
import HeroCarousel from "@/components/HeroCarousel";
import { useReveal } from "@/hooks/useReveal";

interface HomeData {
  featured: Product[];
  sale: Product[];
  newest: Product[];
}

// Grilla bento editorial: 1 producto grande + 2 chicos.
// Mobile-first: el grande ocupa el ancho pero con proporción 4/5 (no cuadrada
// gigante), y los 2 chicos van en 2 columnas normales.
function BentoGrid({ products }: { products: Product[] }) {
  const router = useRouter();
  const ref = useReveal<HTMLDivElement>();
  const [hero, ...rest] = products;
  if (!hero) return null;

  return (
    <div ref={ref} className="reveal px-3 md:px-8 mt-12 md:mt-20 md:max-w-7xl md:mx-auto">
      <div className="flex items-end justify-between mb-5 md:mb-8">
        <h2 className="font-bebas text-4xl md:text-6xl text-foreground leading-[0.9]">
          Destacados
        </h2>
        <button
          onClick={() => router.push("/tienda")}
          className="font-dm text-xs font-medium text-foreground underline underline-offset-4 decoration-line hover:decoration-foreground transition-colors py-2"
        >
          Ver todo
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-8 md:gap-x-5">
        <div className="col-span-2 md:row-span-2">
          <ProductCard product={hero} index={0} variant="bento" />
        </div>
        {rest.slice(0, 2).map((p, i) => (
          <ProductCard key={String(p._id ?? p.id)} product={p} index={i + 1} variant="grid" />
        ))}
      </div>
    </div>
  );
}

// Fila horizontal discreta para SALE — un solo carrusel, no tres.
function SaleRow({ products, alreadyShown }: { products: Product[]; alreadyShown: Set<string> }) {
  const router = useRouter();
  const ref = useReveal<HTMLDivElement>();
  if (products.length === 0) return null;

  return (
    <div ref={ref} className="reveal mt-10 md:max-w-6xl md:mx-auto">
      <div className="flex items-end justify-between px-4 mb-4">
        <div className="flex items-baseline gap-2">
          <h2 className="font-bebas text-4xl md:text-6xl text-foreground leading-[0.9]">
            Sale
          </h2>
          <span className="font-dm text-[10px] text-[#E63A2E] uppercase tracking-[0.2em] font-semibold">
            Ofertas
          </span>
        </div>
        <button
          onClick={() => router.push("/categoria/sale")}
          className="font-dm text-[11px] text-muted hover:text-[#111] transition-colors underline underline-offset-4"
        >
          Ver todo
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none">
        {products.map((p, i) => (
          <ProductCard
            key={String(p._id ?? p.id)}
            product={p}
            index={i}
            variant="scroll"
            morph={!alreadyShown.has(String(p._id ?? p.id))}
          />
        ))}
      </div>
    </div>
  );
}

export default function HomeClient() {
  const router = useRouter();
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/home")
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const featured = data?.featured?.length ? data.featured : (data?.newest ?? []);

  return (
    <div className="w-full pb-20">

      {/* Hero editorial: foto a sangre, texto abajo a la izquierda sobre un
          degradé suave. Así lo hacen las marcas de calle hoy. */}
      <section className="relative w-full h-[78svh] min-h-[480px] max-h-[820px] bg-[#0A0A0A] overflow-hidden">
        <HeroCarousel intervalMs={5000} />
        <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 z-10 px-5 md:px-10 pb-10 md:pb-14 md:max-w-6xl md:mx-auto pointer-events-none">
          <p className="hero-enter font-dm text-[11px] uppercase tracking-[0.2em] text-white/80">
            Tandil · Temporada 2026
          </p>
          <h1 className="hero-enter font-bebas text-[15vw] md:text-[9rem] leading-[0.85] text-white mt-2" style={{ animationDelay: "0.08s" }}>
            Nueva<br />colección
          </h1>
          <p className="hero-enter font-dm text-sm md:text-base text-white/85 mt-4 max-w-sm" style={{ animationDelay: "0.16s" }}>
            Ropa urbana desde Tandil. Envíos a todo el país.
          </p>
          <button
            onClick={() => router.push("/tienda")}
            className="hero-enter pointer-events-auto mt-6 inline-flex items-center gap-3 bg-white text-foreground font-dm font-semibold text-xs uppercase tracking-[0.14em] h-12 px-7 hover:bg-white/90 transition-colors"
            style={{ animationDelay: "0.24s" }}
          >
            Ver la tienda
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      {loading ? (
        <div className="px-4 mt-10 space-y-4">
          <div className="h-6 bg-[#E5E5E5] rounded w-32 animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 aspect-[4/5] bg-surface animate-pulse" />
            <div className="aspect-[4/5] bg-surface animate-pulse" />
            <div className="aspect-[4/5] bg-surface animate-pulse" />
          </div>
        </div>
      ) : (
        <>
          <BentoGrid products={featured} />

          <SaleRow
            products={data?.sale ?? []}
            alreadyShown={new Set(featured.slice(0, 3).map(p => String(p._id ?? p.id)))}
          />

          {/* Mensaje si no hay nada cargado todavía */}
          {data && data.newest.length === 0 && data.sale.length === 0 && data.featured.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
              <p className="font-bebas text-3xl text-[#CCC] mb-2">PRÓXIMAMENTE</p>
              <p className="font-dm text-sm text-muted">Estamos cargando los productos.</p>
            </div>
          )}
        </>
      )}

    </div>
  );
}
