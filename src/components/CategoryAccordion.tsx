"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export interface AccordionCategory {
  name: string;
  href: string;
  count: number;
  image: string;
}

// Acordeón de categorías de la tienda: una foto por categoría, una abierta
// y las demás como franjas. Celu: el primer toque abre la franja, el segundo
// entra. Compu: se abre al pasar el mouse y entra con un click.
//
// Todo se mueve con transform (no cambia el ancho de nada): cada panel mide
// lo mismo que el abierto y se corre en X; el siguiente tapa lo que sobra.
// Así el navegador lo anima en la placa de video y no hay saltos (CLS).
export default function CategoryAccordion({ categories }: { categories: AccordionCategory[] }) {
  const [open, setOpen] = useState(0);
  // Las fotos de las franjas cerradas se bajan recién cuando terminó de cargar
  // la página: al principio solo compite la foto abierta.
  const [restReady, setRestReady] = useState(false);
  useEffect(() => {
    const ready = () => setRestReady(true);
    if (document.readyState === "complete") {
      const t = setTimeout(ready, 300);
      return () => clearTimeout(t);
    }
    const onLoad = () => setTimeout(ready, 300);
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);
  const n = categories.length;
  if (n < 2) return null;

  return (
    <section aria-label="Elegí por dónde arrancar" className="px-3 md:px-8 pb-2 md:pb-4">
      <div
        className="cat-acc relative h-[230px] md:h-[400px] rounded-2xl overflow-hidden bg-[#1C1916]"
        style={{ "--n": n } as React.CSSProperties}
      >
        {categories.map((c, i) => {
          const isOpen = i === open;
          // Posición: los que están antes del abierto ocupan una franja cada uno;
          // los de después arrancan donde termina el abierto.
          const x = i <= open
            ? `calc(${i} * var(--c))`
            : `calc(100% + ${i - 1} * var(--c))`;
          return (
            <Link
              key={c.href}
              href={c.href}
              aria-label={`${c.name}, ${c.count} ${c.count === 1 ? "prenda" : "prendas"}`}
              aria-expanded={isOpen}
              data-open={isOpen ? "" : undefined}
              onClick={(e) => {
                // En el celu, el primer toque solo abre la franja
                if (!isOpen) {
                  e.preventDefault();
                  setOpen(i);
                }
              }}
              onMouseEnter={(e) => {
                if (window.matchMedia("(hover: hover)").matches) setOpen(i);
                e.currentTarget.blur();
              }}
              onFocus={(e) => {
                // Solo con teclado: con el dedo el foco llega antes del click
                // y abriría la franja antes de tiempo (el toque entraría directo).
                if (e.currentTarget.matches(":focus-visible")) setOpen(i);
              }}
              className="cat-acc-panel absolute inset-y-0 left-0 block overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
              style={{ transform: `translateX(${x})`, zIndex: i + 1 }}
            >
              <span className="cat-acc-media absolute inset-0 block">
                {(i === 0 || isOpen || restReady) && (
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(min-width: 1200px) 50vw, (min-width: 768px) 60vw, 70vw"
                    loading={i === 0 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : "low"}
                    className="object-cover"
                  />
                )}
              </span>
              <span className="absolute inset-0 bg-gradient-to-t from-[#1C1916]/90 via-[#1C1916]/45 via-45% to-[#1C1916]/5" aria-hidden="true" />

              {/* Franja cerrada: nombre vertical */}
              <span className="cat-acc-tab absolute inset-y-0 left-0 w-[var(--c)] flex items-end justify-center pb-4" aria-hidden="true">
                <span className="font-bebas text-white text-xl md:text-3xl tracking-wide [writing-mode:vertical-rl] rotate-180 whitespace-nowrap">
                  {c.name}
                </span>
              </span>

              {/* Panel abierto: nombre, cantidad y "Ver" */}
              <span className="cat-acc-info absolute left-0 bottom-0 p-4 md:p-6 flex flex-col items-start gap-2 w-[calc(100%-var(--c))]" aria-hidden={!isOpen}>
                <span className="inline-flex items-center rounded-full bg-[#1C1916]/70 px-2.5 py-1 font-dm text-[10px] uppercase tracking-[0.18em] font-semibold text-white">
                  {c.count} {c.count === 1 ? "prenda" : "prendas"}
                </span>
                <span className="font-bebas text-white text-[2.6rem] md:text-7xl leading-[0.85]">{c.name}</span>
                <span className="mt-1 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#F7F3EC] text-[#1C1916] h-10 px-4 font-dm text-[11px] font-semibold uppercase tracking-[0.14em]">
                  Ver {c.name.toLowerCase()} <span aria-hidden="true">→</span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
