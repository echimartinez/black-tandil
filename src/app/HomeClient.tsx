"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Product } from "@/types";
import ProductCard from "@/components/ProductCard";
import HeroCarousel from "@/components/HeroCarousel";
import LazyCarousel3D from "@/components/LazyCarousel3D";
import { useReveal } from "@/hooks/useReveal";

interface HomeData {
  featured: Product[];
  sale: Product[];
  newest: Product[];
  carousel?: Product[];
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
          <span className="font-dm text-[10px] text-[#C2532B] uppercase tracking-[0.2em] font-semibold">
            Ofertas
          </span>
        </div>
        <button
          onClick={() => router.push("/categoria/sale")}
          className="font-dm text-[11px] text-muted hover:text-[#1C1916] transition-colors underline underline-offset-4"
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

// Sección de marca: quiénes somos, en la voz de BLACK, con foto y link a IG
function BrandStory() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section ref={ref} className="reveal mt-16 md:mt-24 px-3 md:px-8 md:max-w-7xl md:mx-auto">
      <div className="grid md:grid-cols-2 gap-6 md:gap-12 items-center bg-surface rounded-2xl overflow-hidden">
        <div className="relative aspect-[4/5] md:aspect-auto md:h-full md:min-h-[520px]">
          <Image src="/camisacos.png" alt="Camisacos BLACK" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="px-5 pb-8 md:p-12">
          <p className="font-dm text-[11px] uppercase tracking-[0.2em] text-accent font-semibold">Somos BLACK</p>
          <h2 className="font-bebas text-5xl md:text-7xl leading-[0.9] text-foreground mt-3">
            Nacida en la <span className="font-serif-it text-[3.4rem] md:text-[5rem]">sierra,</span><br />pensada para la calle
          </h2>
          <p className="font-dm text-base text-muted mt-5 max-w-md leading-relaxed">
            Arrancamos en Tandil con una idea simple: ropa urbana cómoda, con onda y lista para el frío de la sierra.
            Prendas que usás todos los días y van con todo.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Link href="/tienda" className="inline-flex items-center gap-2 bg-foreground text-background font-dm font-semibold text-xs uppercase tracking-[0.14em] h-12 px-6 rounded-full hover:bg-accent transition-colors">
              Ver la tienda <span aria-hidden="true">→</span>
            </Link>
            <a href="https://instagram.com/somosblack.ar" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-foreground text-foreground font-dm font-semibold text-xs uppercase tracking-[0.14em] h-12 px-6 rounded-full hover:bg-foreground hover:text-background transition-colors">
              @somosblack.ar
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomeClient() {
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
      {/* En el celu el hero deja ver la banda arriba del menú inferior:
          pantalla - header (56) - banda (36) - menú con el carrito que
          sobresale (108) */}
      <section className="relative w-full h-[calc(100svh-200px)] min-h-[440px] md:h-[78svh] md:min-h-[480px] max-h-[820px] bg-[#1C1916] overflow-hidden">
        <HeroCarousel intervalMs={5000} />
        <div className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-t from-[#1C1916]/80 via-[#1C1916]/15 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 z-10 px-5 md:px-10 pb-10 md:pb-14 md:max-w-6xl md:mx-auto pointer-events-none">
          <p className="hero-enter font-dm text-[11px] uppercase tracking-[0.2em] text-white/80">
            Streetwear · Tandil
          </p>
          {/* Tipografía cinética: cada línea sube desde atrás de una máscara,
              una sola vez (solo transform). El botón NO se anima: se ve y se
              puede tocar desde el primer cuadro. */}
          <h1 className="kin-title font-bebas text-[15vw] md:text-[9rem] leading-[0.85] text-white mt-2">
            <span className="kin-line"><span className="kin-word">Nueva</span></span>
            <span className="kin-line kin-line-serif">
              <span className="kin-word font-serif-it text-[17vw] md:text-[10rem] leading-[0.8]" style={{ animationDelay: "0.12s" }}>colección</span>
            </span>
            <span className="kin-underline" aria-hidden="true" />
          </h1>
          <p className="hero-enter font-dm text-sm md:text-base text-white/85 mt-4 max-w-sm" style={{ animationDelay: "0.3s" }}>
            Ropa urbana desde Tandil. Envíos a todo el país.
          </p>
          <Link
            href="/tienda"
            className="pointer-events-auto mt-6 inline-flex items-center gap-3 bg-background text-foreground font-dm font-semibold text-xs uppercase tracking-[0.14em] h-12 px-7 rounded-full hover:bg-accent hover:text-white transition-colors"
          >
            Ver colección
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* Banda que corre: le da ritmo y tono de marca */}
      <div className="bg-accent text-white overflow-hidden py-2.5" aria-hidden="true">
        <div className="marquee flex whitespace-nowrap font-dm text-[11px] font-semibold uppercase tracking-[0.18em]">
          {[0, 1].map(k => (
            <span key={k} className="flex shrink-0 gap-8 pr-8">
              {["Ropa urbana desde Tandil", "Pagás con Mercado Pago", "Cambios de talle", "@somosblack.ar", "Va con todo"].map(t => (
                <span key={t} className="flex items-center gap-8">{t}<span>✦</span></span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="px-4 mt-10 space-y-4">
          <div className="h-6 bg-[#E3DCD1] rounded w-32 animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 aspect-[4/5] bg-surface animate-pulse" />
            <div className="aspect-[4/5] bg-surface animate-pulse" />
            <div className="aspect-[4/5] bg-surface animate-pulse" />
          </div>
        </div>
      ) : (
        <>
          <LazyCarousel3D products={data?.carousel ?? []} />

          <BentoGrid products={featured} />

          <SaleRow
            products={data?.sale ?? []}
            alreadyShown={new Set(featured.slice(0, 3).map(p => String(p._id ?? p.id)))}
          />

          <BrandStory />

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
