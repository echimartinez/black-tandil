"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { Product } from "@/types";
import { GA } from "@/components/GoogleAnalytics";

const DEFAULT_SIZES = ["S", "M", "L", "XL"];

const pid = (p: Product) => String(p._id ?? p.id ?? "");

// ─── Galería horizontal de un producto (swipe lateral, nativo con scroll-snap) ───
function SlideImages({ product, priority }: { product: Product; priority: boolean }) {
  const images = product.images?.length ? product.images : [product.image];
  const [idx, setIdx] = useState(0);

  return (
    <>
      <div
        className="ex-hscroll absolute inset-0 flex overflow-x-auto snap-x snap-mandatory"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIdx(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {images.map((src, i) => (
          <div key={i} className="relative h-full w-full shrink-0 snap-center">
            <Image
              src={src}
              alt={i === 0 ? product.name : `${product.name} ${i + 1}`}
              fill
              sizes="(min-width:480px) 480px, 100vw"
              priority={priority && i === 0}
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <div className="pointer-events-none absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className={`block w-[3px] rounded-full bg-white transition-all duration-300 ${
                i === idx ? "h-5 opacity-100" : "h-2 opacity-40"
              }`}
            />
          ))}
        </div>
      )}
    </>
  );
}

// ─── Página ───────────────────────────────────────────────────────────────────
export default function ExplorarClient({ products }: { products: Product[] }) {
  const router = useRouter();
  const { addItem, totalItems, openCart } = useCart();

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string | null>(null); // producto al que le falta elegir talle
  const [added, setAdded] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false); // oculta el hint "deslizá"

  // Pantalla inmersiva: el scroll de la página de atrás queda congelado mientras el feed está abierto.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Slide activo = el que ocupa más de la mitad de la pantalla.
  useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) setActive(Number((en.target as HTMLElement).dataset.index));
        }
      },
      { root, threshold: 0.6 }
    );
    root.querySelectorAll("[data-index]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [products.length]);

  // Teclado en desktop: ↑ ↓ para pasar de producto.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = scrollerRef.current;
      if (!el) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        el.scrollBy({ top: el.clientHeight, behavior: "smooth" });
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        el.scrollBy({ top: -el.clientHeight, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goBack = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }, [router]);

  const handleAdd = (p: Product) => {
    const id = pid(p);
    const size = selected[id];
    if (!size) {
      setMissing(id);
      navigator.vibrate?.([20, 40, 20]);
      setTimeout(() => setMissing((m) => (m === id ? null : m)), 1400);
      return;
    }
    addItem(p, size);
    GA.addToCart({ id: String(p._id ?? p.id), name: p.name, price: p.price }, size);
    setAdded(id);
    navigator.vibrate?.(15);
    setTimeout(() => setAdded((a) => (a === id ? null : a)), 1600);
  };

  const total = products.length;

  return (
    <div className="fixed inset-0 z-[35] bg-black">
      {/* Modo inmersivo: ocultamos header y barra inferior solo mientras esta página está montada. */}
      <style>{`
        header.header-smart, .bottom-nav { display: none !important; }
        .ex-hscroll { scrollbar-width: none; -ms-overflow-style: none; }
        .ex-hscroll::-webkit-scrollbar, .ex-scroller::-webkit-scrollbar { display: none; }
        .ex-scroller { scrollbar-width: none; }
        @keyframes exUp { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
        @keyframes exShake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-6px) } 40% { transform: translateX(6px) } 60% { transform: translateX(-4px) } 80% { transform: translateX(4px) } }
        @keyframes exHint { 0%,100% { transform: translateY(0); opacity: .9 } 50% { transform: translateY(-7px); opacity: .4 } }
        .ex-info > * { opacity: 0; }
        .ex-active .ex-info > * { animation: exUp .55s cubic-bezier(.2,.8,.2,1) both; }
        .ex-active .ex-info > *:nth-child(2) { animation-delay: .06s }
        .ex-active .ex-info > *:nth-child(3) { animation-delay: .12s }
        .ex-active .ex-info > *:nth-child(4) { animation-delay: .18s }
        .ex-active .ex-info > *:nth-child(5) { animation-delay: .24s }
        .ex-shake { animation: exShake .4s ease-in-out }
        @media (prefers-reduced-motion: reduce) {
          .ex-info > * { opacity: 1 !important; animation: none !important; }
          .ex-shake, .ex-hint { animation: none !important; }
        }
      `}</style>

      <div className="relative mx-auto h-full w-full max-w-[480px] overflow-hidden bg-[#1C1916]">
        {/* Barra superior fija */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 pb-6 pt-[max(14px,env(safe-area-inset-top))] bg-gradient-to-b from-black/60 to-transparent">
          <button
            onClick={goBack}
            aria-label="Volver"
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div className="font-bebas text-xl leading-none tracking-[0.2em] text-white">
            EXPLORAR
            {total > 0 && (
              <span className="ml-2 font-dm text-[11px] tracking-widest text-white/60">
                {String(Math.min(active + 1, total)).padStart(2, "0")}/{String(total).padStart(2, "0")}
              </span>
            )}
          </div>

          <button
            onClick={openCart}
            aria-label="Abrir carrito"
            className="pointer-events-auto relative flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </svg>
            {totalItems > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C2532B] px-1 font-dm text-[9px] font-bold text-white">
                {totalItems > 9 ? "9+" : totalItems}
              </span>
            )}
          </button>
        </div>

        {total === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="font-bebas text-4xl text-white/30">TODAVÍA NO HAY PRODUCTOS</p>
            <Link href="/tienda" className="font-dm text-xs uppercase tracking-widest text-white underline">
              Ir a la tienda
            </Link>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            onScroll={() => !scrolled && setScrolled(true)}
            className="ex-scroller h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain"
          >
            {products.map((p, i) => {
              const id = pid(p);
              const sizes = p.sizes?.length ? p.sizes : DEFAULT_SIZES;
              const sel = selected[id];
              const stock = sel && p.stockBySize ? p.stockBySize[sel] : null;
              const allOut = sizes.every((s) => (p.stockBySize?.[s] ?? 99) === 0);
              const isActive = i === active;

              return (
                <section
                  key={id || i}
                  data-index={i}
                  className={`relative h-[100dvh] snap-start snap-always overflow-hidden bg-[#1C1916] ${isActive ? "ex-active" : ""}`}
                >
                  <SlideImages product={p} priority={i < 2} />

                  {/* Degradé para que el texto se lea sobre cualquier foto */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[62%] bg-gradient-to-t from-black via-black/70 to-transparent" />

                  {/* Info + compra */}
                  <div className="ex-info absolute inset-x-0 bottom-0 z-20 px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
                    <div className="flex items-center gap-2">
                      {p.isNew && (
                        <span className="rounded-sm bg-[#C2532B] px-1.5 py-0.5 font-dm text-[9px] font-bold uppercase tracking-widest text-white">
                          Nuevo
                        </span>
                      )}
                      {p.sale && (
                        <span className="rounded-sm bg-white px-1.5 py-0.5 font-dm text-[9px] font-bold uppercase tracking-widest text-black">
                          Oferta
                        </span>
                      )}
                      <span className="font-dm text-[10px] font-semibold uppercase tracking-widest text-white/60">
                        {p.category ?? "Producto"}
                      </span>
                    </div>

                    <h2 className="mt-1 font-bebas text-[44px] leading-[0.95] text-white">{p.name}</h2>

                    <div className="mt-1 flex items-baseline gap-3">
                      <span className="font-dm text-2xl font-bold text-white">
                        ${p.price.toLocaleString("es-AR")}
                      </span>
                      {p.originalPrice ? (
                        <span className="font-dm text-sm text-white/45 line-through">
                          ${p.originalPrice.toLocaleString("es-AR")}
                        </span>
                      ) : null}
                    </div>

                    {/* Talles */}
                    <div className={`mt-3 ${missing === id ? "ex-shake" : ""}`}>
                      <p className={`mb-2 font-dm text-[10px] font-semibold uppercase tracking-widest ${missing === id ? "text-[#ff6a5e]" : "text-white/55"}`}>
                        {missing === id ? "⚠ Elegí tu talle" : stock !== null && stock !== undefined && stock <= 3 ? `¡Quedan ${stock}!` : "Talle"}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {sizes.map((s) => {
                          const out = (p.stockBySize?.[s] ?? 99) === 0;
                          const on = sel === s;
                          return (
                            <button
                              key={s}
                              disabled={out}
                              onClick={() => {
                                setSelected((m) => ({ ...m, [id]: s }));
                                setMissing(null);
                              }}
                              className={`h-10 min-w-11 rounded-sm border px-3 font-dm text-sm font-semibold transition-colors ${
                                on
                                  ? "border-white bg-white text-black"
                                  : out
                                  ? "cursor-not-allowed border-white/15 text-white/25 line-through"
                                  : "border-white/40 text-white active:bg-white/20"
                              }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => handleAdd(p)}
                        disabled={allOut}
                        className={`flex-1 rounded-sm py-4 font-dm text-xs font-bold uppercase tracking-widest transition-colors ${
                          allOut
                            ? "bg-white/15 text-white/40"
                            : added === id
                            ? "bg-[#2A7D4F] text-white"
                            : "bg-white text-black active:bg-white/80"
                        }`}
                      >
                        {allOut ? "Sin stock" : added === id ? "✓ Agregado" : "Agregar al carrito"}
                      </button>
                      <Link
                        href={`/producto/${id}`}
                        className="flex items-center justify-center rounded-sm border border-white/40 px-4 font-dm text-[10px] font-semibold uppercase tracking-widest text-white"
                      >
                        Ver
                      </Link>
                    </div>
                  </div>

                  {/* Hint de gesto solo en el primero */}
                  {i === 0 && !scrolled && total > 1 && (
                    <div className="ex-hint pointer-events-none absolute right-4 top-24 z-20 flex flex-col items-center gap-1 text-white" style={{ animation: "exHint 1.6s ease-in-out infinite" }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="18 15 12 9 6 15" />
                      </svg>
                      <span className="font-dm text-[9px] font-semibold uppercase tracking-widest [writing-mode:vertical-rl]">
                        Deslizá
                      </span>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}