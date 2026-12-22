import Link from "next/link";

// Hero del inicio, sin fotos: tipografía y la línea de la sierra de Tandil.
// - Lo primero que pinta el celu es texto (sin imagen que esperar): el LCP
//   sale con la fuente y nada más.
// - Un solo movimiento con propósito: la sierra se dibuja una vez y el
//   título sube detrás de su máscara. Después queda todo quieto.
// - Con "reducir movimiento" se ve directo en su lugar final.
// - Todo lo decorativo es aria-hidden; el h1 y el botón se leen y se tocan
//   desde el primer cuadro.

// Perfil de la sierra (cerros bajos y redondeados, como los de Tandil).
// Lo usamos dos veces: relleno oscuro (tapa la base del BLACK gigante,
// como si los cerros estuvieran adelante) y trazo terracota encima.
const RIDGE =
  "M0 78 C18 76 28 64 46 62 C60 60 68 70 82 68 C98 66 108 44 128 42 C142 40 150 54 164 52 C178 50 188 30 206 28 C222 26 232 48 248 50 C264 52 272 38 288 36 C302 34 314 54 332 56 C348 58 360 46 374 48 C384 49 392 54 400 56";

export default function HomeHero() {
  return (
    <section
      className="home-hero relative flex flex-col w-full h-[calc(100svh-200px)] min-h-[460px] md:h-[78svh] md:min-h-[520px] max-h-[820px] bg-[#121110] text-white overflow-hidden"
    >
      {/* Fila de arriba: de dónde somos */}
      <div className="relative z-10 w-full px-5 md:px-10 pt-5 md:pt-8 md:max-w-6xl md:mx-auto flex items-center justify-between font-dm text-[11px] uppercase tracking-[0.2em] text-white/70">
        <span className="hero-enter">Streetwear · Tandil</span>
        <span className="hero-enter tabular-nums" style={{ animationDelay: "0.08s" }}>37°19′S 59°08′O</span>
      </div>

      {/* El BLACK gigante calado, de fondo, con los cerros adelante */}
      <div className="home-hero-stage" aria-hidden="true">
        {/* Brillo cálido en el horizonte: el atardecer de la sierra, sin foto */}
        <div className="home-hero-glow" />
        <span className="home-hero-ghost font-logo">BLACK</span>
        {/* Relleno del color del fondo: tapa la base del BLACK y el brillo,
            como si los cerros estuvieran adelante. */}
        <svg className="home-hero-sierra" viewBox="0 0 400 120" preserveAspectRatio="none">
          <path d={`${RIDGE} L400 1200 L0 1200 Z`} className="home-hero-sierra-fill" />
        </svg>
        {/* La línea de la sierra: se dibuja una vez de izquierda a derecha */}
        <svg className="home-hero-sierra home-hero-sierra-draw" viewBox="0 0 400 120" preserveAspectRatio="none">
          <path d={RIDGE} className="home-hero-sierra-line" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <div className="relative z-10 mt-auto w-full px-5 md:px-10 pb-10 md:pb-14 md:max-w-6xl md:mx-auto">
        <h1 className="kin-title font-bebas text-[15vw] md:text-[7rem] leading-[0.85] text-white">
          <span className="kin-line"><span className="kin-word">Ropa para</span></span>
          <span className="kin-line kin-line-serif">
            <span className="kin-word font-serif-it text-[17vw] md:text-[8rem] leading-[0.8]" style={{ animationDelay: "0.12s" }}>la calle.</span>
          </span>
        </h1>
        <p className="hero-enter font-dm text-sm md:text-base text-white/80 mt-4 max-w-[22rem] md:max-w-md leading-relaxed" style={{ animationDelay: "0.3s" }}>
          Camisacos, buzos, remeras y pantalones pensados para el frío de Tandil. Envíos a todo el país.
        </p>
        <Link
          href="/tienda"
          className="mt-6 inline-flex items-center gap-3 bg-background text-foreground font-dm font-semibold text-xs uppercase tracking-[0.14em] h-12 px-7 rounded-full hover:bg-accent hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Ver colección
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
