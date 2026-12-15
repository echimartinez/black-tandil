"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Product } from "@/types";

// Carrusel 3D de la home: las prendas giran en un anillo, como una vidriera
// que se mueve con el dedo. Todo con CSS 3D (sin librerías ni WebGL): el
// navegador lo pinta con la placa de video y pesa casi nada.
//
// - Celu: arrastrás con el dedo y gira con inercia; frena en una prenda.
// - Compu: arrastrás con el mouse, flechas del teclado o los botones.
// - Solo, gira una prenda cada pocos segundos mientras está en pantalla.
// - Con "reducir movimiento" activado no gira solo ni hace animaciones.

const money = (n: number) => `$${n.toLocaleString("es-AR")}`;
const idOf = (p: Product) => String(p._id ?? p.id);
const mod = (n: number, m: number) => ((n % m) + m) % m;
// Reloj para los gestos (solo se usa dentro de eventos, nunca al renderizar)
const clock = () => performance.now();

const AUTO_MS = 3200;      // cada cuánto avanza solo
const IDLE_MS = 6000;      // cuánto espera después de que lo tocás
const TILT_X = -9;         // mirada desde un poco más arriba

export default function Carousel3D({ products }: { products: Product[] }) {
  const items = products.slice(0, 10);
  const n = items.length;
  const step = 360 / Math.max(n, 1);

  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  // Estado de la animación en refs: se actualiza 60 veces por segundo sin
  // pasar por React. React solo se entera cuando cambia la prenda del frente.
  const angle = useRef(0);
  const target = useRef(0);
  const vel = useRef(0);
  const raf = useRef<number | null>(null);
  const radius = useRef(300);
  const tilt = useRef({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; last: number; t: number; moved: boolean; id: number } | null>(null);
  const lastTouch = useRef(0);
  const inView = useRef(false);
  const reduced = useRef(false);
  // Entrada: 0 = todas apiladas en el centro, 1 = anillo abierto
  const spread = useRef(1);
  const entered = useRef(false);

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [paused, setPaused] = useState(false);

  // Pinta el anillo y le da a cada prenda luz y opacidad según su profundidad
  const paint = useCallback(() => {
    const ring = ringRef.current;
    if (!ring) return;
    const a = angle.current;
    const lean = Math.max(-8, Math.min(8, vel.current * 0.02)); // se inclina al girar rápido
    const sp = spread.current;
    const rad = radius.current * sp;
    ring.style.setProperty("--r", `${rad}px`);
    ring.style.transform =
      `translateZ(${-rad}px) rotateX(${TILT_X + tilt.current.y}deg) rotateY(${a + tilt.current.x}deg) rotateZ(${lean * 0.25}deg)`;

    for (let i = 0; i < n; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;
      const rel = mod(i * step + a + 180, 360) - 180; // -180..180, 0 = al frente
      const depth = Math.cos((rel * Math.PI) / 180);   // 1 frente, -1 atrás
      const front = Math.max(0, depth);
      // Las de atrás se ven apagadas, como el fondo de la vidriera
      const op = depth < 0 ? 0.22 + 0.1 * depth : 0.3 + 0.7 * front ** 1.5;
      el.style.opacity = String(op * Math.min(1, 0.15 + sp));
      el.style.filter = `brightness(${(0.35 + 0.65 * front).toFixed(3)}) saturate(${(0.6 + 0.4 * front).toFixed(3)})`;
      el.style.zIndex = String(Math.round(depth * 100) + 100);
    }

    const idx = mod(Math.round(-a / step), n);
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  }, [n, step]);

  // Resorte hacia el objetivo. Cuando llega, corta el loop (cero consumo quieto)
  const tick = useCallback(() => {
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!drag.current) {
        const diff = target.current - angle.current;
        vel.current += diff * 90 * dt;           // rigidez
        vel.current *= Math.exp(-14 * dt);       // amortiguación
        angle.current += vel.current * dt;
        if (Math.abs(diff) < 0.02 && Math.abs(vel.current) < 0.05) {
          angle.current = target.current;
          vel.current = 0;
          paint();
          raf.current = null;
          return;
        }
      }
      paint();
      raf.current = requestAnimationFrame(loop);
    };
    if (raf.current == null) raf.current = requestAnimationFrame(loop);
  }, [paint]);

  const goTo = useCallback((delta: number) => {
    target.current = Math.round(target.current / step) * step - delta * step;
    if (reduced.current) {
      angle.current = target.current;
      vel.current = 0;
      paint();
    } else {
      tick();
    }
  }, [step, paint, tick]);

  const goToIndex = useCallback((i: number) => {
    const cur = mod(Math.round(-target.current / step), n);
    let d = i - cur;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    goTo(d);
  }, [goTo, n, step]);

  const touched = () => { lastTouch.current = clock(); };

  // Medidas: el radio sale del ancho de la card para que no se encimen
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || n < 3) return;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      const w = cardRefs.current[0]?.offsetWidth ?? 220;
      const fit = (w / 2 / Math.tan(Math.PI / n)) * 1.12 + 12;
      // En pantallas anchas abre el anillo para que se vean más prendas
      const wide = window.innerWidth >= 768 ? Math.min(stage.offsetWidth * 0.4, 620) : 0;
      radius.current = Math.round(Math.max(fit, wide));
      paint();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [n, paint]);

  // Gira solo, pero únicamente cuando se ve y nadie lo está tocando
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || n < 3) return;
    // Antes de verse, las prendas quedan apiladas como un mazo
    if (!entered.current && !reduced.current) { spread.current = 0; paint(); }
    let introRaf = 0;
    const io = new IntersectionObserver(([e]) => {
      inView.current = e.isIntersecting;
      if (e.isIntersecting && !entered.current) {
        entered.current = true;
        if (reduced.current) return;
        // Entrada en espiral: el mazo se abre en anillo mientras da una vuelta y media
        lastTouch.current = clock() - IDLE_MS + 1800; // el giro solo espera a que termine
        const from = target.current + 540;
        const t0 = clock();
        const grow = () => {
          // Si lo agarran con el dedo a mitad de la entrada, manda el dedo
          if (drag.current) { spread.current = 1; return; }
          const k = Math.min(1, (clock() - t0) / 1900);
          const ease = 1 - (1 - k) ** 4;
          spread.current = 1 - (1 - Math.min(1, k * 1.25)) ** 3;
          angle.current = from + (target.current - from) * ease;
          vel.current = 0;
          paint();
          if (k < 1) introRaf = requestAnimationFrame(grow);
        };
        introRaf = requestAnimationFrame(grow);
      }
    }, { threshold: 0.3 });
    io.observe(stage);
    const timer = window.setInterval(() => {
      if (reduced.current || paused || !inView.current || document.hidden || drag.current) return;
      if (clock() - lastTouch.current < IDLE_MS) return;
      goTo(1);
    }, AUTO_MS);
    return () => { io.disconnect(); window.clearInterval(timer); cancelAnimationFrame(introRaf); };
  }, [n, paused, goTo, paint, tick]);

  // Celu: inclinás el teléfono y el anillo se inclina con vos (giroscopio).
  // Solo donde no pide permiso (Android); en iPhone queda el swipe.
  useEffect(() => {
    if (n < 3 || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DOE.requestPermission === "function") return;
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let base: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (!inView.current || e.gamma == null || e.beta == null) return;
      if (base == null) base = e.beta;
      const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      tilt.current = { x: clamp(e.gamma, 30) * 0.35, y: clamp(base - e.beta, 25) * 0.25 };
      tick();
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [n, tick]);

  useEffect(() => () => { if (raf.current != null) cancelAnimationFrame(raf.current); }, []);

  // ---- Arrastre (dedo o mouse) ----
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    stageRef.current?.removeAttribute("data-dragged");
    touched();
    drag.current = { x: e.clientX, y: e.clientY, last: e.clientX, t: clock(), moved: false, id: e.pointerId };
    vel.current = 0;
    tick();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    // Compu: el anillo se inclina apenas hacia el mouse
    if (!d && e.pointerType === "mouse" && !reduced.current) {
      const r = stageRef.current!.getBoundingClientRect();
      tilt.current = {
        x: ((e.clientX - r.left) / r.width - 0.5) * 6,
        y: -((e.clientY - r.top) / r.height - 0.5) * 5,
      };
      tick();
      return;
    }
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.last;
    if (!d.moved && Math.abs(e.clientX - d.x) > 6) {
      // Si el gesto es más vertical que horizontal, dejamos scrollear la página
      if (Math.abs(e.clientY - d.y) > Math.abs(e.clientX - d.x)) { drag.current = null; return; }
      d.moved = true;
      stageRef.current?.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    const now = clock();
    const degPerPx = (360 / (2 * Math.PI * radius.current)) * 1.1;
    const delta = dx * degPerPx;
    angle.current += delta;
    target.current = angle.current;
    vel.current = (delta / Math.max(1, now - d.t)) * 1000; // grados/seg
    d.last = e.clientX;
    d.t = now;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    touched();
    if (d.moved) {
      // Inercia: proyecta hacia dónde iba y frena en la prenda más cercana
      const v = clock() - d.t > 80 ? 0 : vel.current;
      const proj = angle.current + v * 0.35;
      target.current = Math.round(proj / step) * step;
      tick();
    }
    // El click que sigue a un arrastre no tiene que abrir el producto
    if (d.moved) stageRef.current?.setAttribute("data-dragged", "1");
  };

  const onPointerLeave = () => {
    if (tilt.current.x || tilt.current.y) {
      tilt.current = { x: 0, y: 0 };
      tick();
    }
  };

  const onCardClick = (e: React.MouseEvent, i: number) => {
    const stage = stageRef.current;
    if (stage?.getAttribute("data-dragged")) {
      stage.removeAttribute("data-dragged");
      e.preventDefault();
      return;
    }
    if (i !== activeRef.current) {
      // Tocar una prenda del costado la trae al frente
      e.preventDefault();
      touched();
      goToIndex(i);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); touched(); goTo(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); touched(); goTo(-1); }
  };

  if (n < 3) return null;
  const current = items[active];
  const discount = current.originalPrice ? Math.round((1 - current.price / current.originalPrice) * 100) : null;

  return (
    <section
      className="c3d relative mt-14 md:mt-20 bg-[#1C1916] text-[#F7F3EC] overflow-hidden"
      aria-labelledby="c3d-title"
    >
      {/* Palabra gigante de fondo y luz cálida detrás de la prenda del frente */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="c3d-glow absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[120vw] max-w-[900px] aspect-square rounded-full" />
        <p className="c3d-outline absolute inset-x-0 top-[38%] -translate-y-1/2 text-center font-bebas leading-none whitespace-nowrap select-none">
          BLACK
        </p>
      </div>

      <div className="relative px-5 md:px-10 pt-8 md:pt-14 md:max-w-6xl md:mx-auto flex items-end justify-between gap-4">
        <div>
          <p className="font-dm text-[11px] uppercase tracking-[0.2em] text-accent font-semibold">Girala</p>
          <h2 id="c3d-title" className="font-bebas text-[2.05rem] md:text-7xl leading-[0.9] mt-1.5">
            La colección <span className="font-serif-it text-[2.35rem] md:text-[5rem]">en 360°</span>
          </h2>
        </div>
        <p className="hidden md:flex items-center gap-2 font-dm text-xs text-[#F7F3EC]/60 pb-2">
          <span aria-hidden="true" className="c3d-swipe inline-block">⟷</span> Arrastrá para girar
        </p>
      </div>

      {/* Escenario 3D */}
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carrusel"
        aria-label="Prendas de BLACK en 3D. Usá las flechas para girar."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="c3d-stage relative mx-auto -mt-3 md:mt-0 h-[min(80vw,400px)] md:h-[540px] select-none cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-accent/70 rounded-3xl"
      >
        <div ref={ringRef} className="c3d-ring absolute inset-0">
          {items.map((p, i) => {
            const isFront = i === active;
            return (
              <Link
                key={idOf(p)}
                ref={el => { cardRefs.current[i] = el; }}
                href={`/producto/${idOf(p)}`}
                onClick={e => onCardClick(e, i)}
                draggable={false}
                tabIndex={isFront ? 0 : -1}
                aria-hidden={!isFront}
                aria-label={isFront ? `${p.name}, ${money(p.price)}. Ver producto` : undefined}
                className="c3d-card absolute left-1/2 top-[45%] w-[42vw] max-w-[220px] md:w-[270px] md:max-w-none"
                style={{ transform: `translate(-50%, -50%) rotateY(${i * step}deg) translateZ(var(--r, 300px))` }}
              >
                <div className={`relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#2A2622] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] ${isFront ? "c3d-float" : ""}`}>
                  <Image
                    src={p.image}
                    alt={p.name}
                    fill
                    sizes="(min-width: 768px) 270px, 42vw"
                    draggable={false}
                    className="object-cover pointer-events-none"
                  />
                  {/* Brillo que barre la card del frente */}
                  <span aria-hidden="true" className={`c3d-sheen absolute inset-0 ${isFront ? "c3d-sheen-on" : ""}`} />
                </div>
              </Link>
            );
          })}
        </div>
        {/* Sombra en el piso */}
        <div aria-hidden="true" className="c3d-floor pointer-events-none absolute left-1/2 bottom-[6%] -translate-x-1/2 w-[70%] max-w-[520px] h-10 rounded-[50%]" />
      </div>

      {/* Datos de la prenda del frente */}
      <div className="relative px-5 pb-10 md:pb-16 -mt-8 flex flex-col items-center text-center">
        <p className="font-dm text-[11px] tracking-[0.24em] text-[#F7F3EC]/50 tabular-nums" aria-hidden="true">
          {String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
        </p>
        <div key={idOf(current)} className="c3d-info mt-1 min-h-[4rem]" aria-live="polite">
          <h3 className="font-serif-it text-[1.7rem] md:text-4xl leading-tight" aria-label={current.name}>
            {/* El nombre entra letra por letra */}
            {current.name.split(" ").map((word, w, words) => {
              const before = words.slice(0, w).join(" ").length + (w ? 1 : 0);
              return (
                <span key={w} aria-hidden="true" className="inline-block whitespace-nowrap">
                  {[...word].map((ch, c) => (
                    <span key={c} className="c3d-letter" style={{ animationDelay: `${(before + c) * 28}ms` }}>{ch}</span>
                  ))}
                  {w < words.length - 1 ? "\u00A0" : ""}
                </span>
              );
            })}
          </h3>
          <p className="font-dm text-sm mt-1 text-[#F7F3EC]/80">
            {money(current.price)}
            {current.originalPrice && (
              <>
                <span className="line-through text-[#F7F3EC]/40 ml-2">{money(current.originalPrice)}</span>
                {discount ? <span className="ml-2 text-accent font-semibold">-{discount}%</span> : null}
              </>
            )}
          </p>
        </div>

        <div className="mt-3 md:mt-5 flex items-center gap-2 md:gap-3">
          <button
            type="button"
            onClick={() => { touched(); goTo(-1); }}
            aria-label="Prenda anterior"
            className="w-11 h-11 md:w-12 md:h-12 rounded-full border border-[#F7F3EC]/25 grid place-items-center hover:bg-[#F7F3EC] hover:text-[#1C1916] transition-colors"
          >
            <span aria-hidden="true">←</span>
          </button>
          <Link
            href={`/producto/${idOf(current)}`}
            className="inline-flex items-center gap-2 bg-[#F7F3EC] text-[#1C1916] font-dm font-semibold text-xs uppercase tracking-[0.14em] h-11 md:h-12 px-5 md:px-7 rounded-full hover:bg-accent hover:text-white transition-colors"
          >
            Ver prenda <span aria-hidden="true">→</span>
          </Link>
          <button
            type="button"
            onClick={() => { touched(); goTo(1); }}
            aria-label="Prenda siguiente"
            className="w-11 h-11 md:w-12 md:h-12 rounded-full border border-[#F7F3EC]/25 grid place-items-center hover:bg-[#F7F3EC] hover:text-[#1C1916] transition-colors"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <p className="md:hidden mt-4 flex items-center gap-2 font-dm text-[11px] text-[#F7F3EC]/50">
          <span aria-hidden="true" className="c3d-swipe inline-block">⟷</span> Deslizá para girar
        </p>
      </div>
    </section>
  );
}
