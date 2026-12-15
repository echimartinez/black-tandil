import Link from "next/link";
import type { ShopChip } from "@/lib/shopNav";

interface Props {
  title: string;
  /** Frase corta en serif itálica debajo del título (opcional). */
  accent?: string;
  description?: string;
  chips: ShopChip[];
  /** href de la pastilla activa. */
  active: string;
  highlightTitle?: boolean;
}

// Encabezado de la tienda y de cada categoría: con calor de barrio.
// Brillo terracota de fondo, sello que gira con "Somos BLACK · Tandil",
// título grande + frase en serif y pastillas de categoría con cantidad.
export default function ShopIntro({ title, accent, description, chips, active, highlightTitle }: Props) {
  return (
    <section className="shop-intro relative overflow-hidden">
      {/* Sello giratorio (decorativo) */}
      <div className="shop-seal absolute right-4 md:right-10 top-4 md:top-9 w-[80px] h-[80px] md:w-[120px] md:h-[120px]" aria-hidden="true">
        <svg viewBox="0 0 100 100" className="shop-seal-ring w-full h-full">
          <defs>
            <path id="shop-seal-path" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
          </defs>
          <circle cx="50" cy="50" r="49" fill="var(--accent)" />
          <text className="font-dm" fontSize="10.5" fontWeight="700" fill="#F7F3EC">
            <textPath href="#shop-seal-path" textLength="228" lengthAdjust="spacing">SOMOS BLACK · TANDIL · 7000 ·</textPath>
          </text>
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-serif-it text-[#F7F3EC] text-2xl md:text-[2rem] leading-none">
          B
        </span>
      </div>

      <div className="relative px-4 md:px-8 pt-5 md:pt-12 pb-4 md:pb-7 pr-[100px] md:pr-[180px]">
        <p className="inline-flex items-center gap-2 rounded-full bg-foreground text-background pl-2.5 pr-3 py-1.5 font-dm text-[10px] font-semibold uppercase tracking-[0.16em]">
          <span className="shop-dot w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
          Desde Tandil
        </p>

        <h1 className={`mt-3 md:mt-4 font-bebas text-[3.6rem] md:text-8xl leading-[0.85] ${highlightTitle ? "text-accent" : "text-foreground"}`}>
          {title}
        </h1>

        {accent && (
          <p className="relative inline-block mt-1.5 font-serif-it text-[1.6rem] md:text-[2.6rem] leading-[1.05] text-foreground">
            {accent}
            <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute left-0 -bottom-1.5 w-full h-2.5 text-accent" aria-hidden="true">
              <path d="M2 8 C 40 2, 80 11, 120 5 S 180 3, 198 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </p>
        )}

        {description && (
          <p className="hidden md:block font-dm text-base text-muted mt-5 max-w-lg leading-relaxed">{description}</p>
        )}
      </div>

      {chips.length > 1 && (
        <nav aria-label="Categorías" className="relative px-4 md:px-8 pb-5 flex gap-2 overflow-x-auto scrollbar-none">
          {chips.map(chip => {
            const isActive = chip.href === active;
            return (
              <Link
                key={chip.href}
                href={chip.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex-shrink-0 inline-flex items-center gap-2 rounded-full pl-4 pr-1.5 py-1.5 font-dm text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-foreground text-background"
                    : chip.highlight
                      ? "bg-accent/10 text-accent hover:bg-accent/15"
                      : "bg-white/70 text-foreground ring-1 ring-line hover:ring-foreground"
                }`}
              >
                {chip.name}
                <span className={`min-w-[22px] h-[22px] px-1.5 rounded-full inline-flex items-center justify-center text-[10px] font-bold ${
                  isActive ? "bg-accent text-white" : "bg-surface text-muted"
                }`}>
                  {chip.count}
                </span>
              </Link>
            );
          })}
        </nav>
      )}
    </section>
  );
}
