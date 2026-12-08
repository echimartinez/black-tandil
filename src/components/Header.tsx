"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import CartIconButton from "@/components/CartIconButton";
import NavDrawer from "@/components/NavDrawer";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const ticking = useRef(false);

  // Header inteligente: se esconde al bajar, reaparece apenas subís un poco.
  // rAF-throttled para no recalcular en cada evento de scroll (barato en mobile).
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const goingDown = y > lastY.current + 4; // pequeño umbral anti-jitter
        const goingUp = y < lastY.current - 4;
        const pastTop = y > 80; // nunca ocultar cerca del inicio de la página
        if (pastTop && goingDown) setHidden(true);
        else if (goingUp || y <= 80) setHidden(false);
        lastY.current = y;
        ticking.current = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Si se abre el menú, el header siempre visible (por las dudas)
  useEffect(() => {
    if (menuOpen) setHidden(false);
  }, [menuOpen]);

  return (
    <>
      <header className={`header-smart bg-background/95 backdrop-blur border-b border-line sticky top-0 z-40 relative ${hidden ? "header-hidden" : ""}`}>
        <div className="w-full px-4 md:px-8 h-14 flex items-center justify-between">

          {/* Izquierda: hamburguesa */}
          <div className="flex items-center gap-6">
          <button
            onClick={() => setMenuOpen(true)}
            className="hover:text-[#5A524A] transition-colors p-2 -m-2"
            aria-label="Abrir menú"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
          <nav className="hidden md:flex items-center gap-6 font-dm text-xs font-medium uppercase tracking-[0.12em]">
            <Link href="/tienda" className="hover:text-muted transition-colors">Tienda</Link>
            <Link href="/buscar" className="hover:text-muted transition-colors">Buscar</Link>
          </nav>
          </div>

          {/* Centro: logo */}
          <Link
            href="/"
            className="font-logo text-4xl tracking-tight leading-none text-[#1C1916] translate-y-[3px] absolute left-1/2 -translate-x-1/2"
          >
            BLACK
          </Link>

          {/* Derecha — mobile: vacío a propósito, carrito y perfil viven en la
              tab nav de abajo. Desktop (≥768px): esa barra inferior se oculta,
              así que acá vuelven carrito y perfil para que no queden sin acceso. */}
          <div className="w-[22px] md:hidden" aria-hidden="true" />
          <div className="hidden md:flex items-center gap-4 text-[#1C1916]">
            <CartIconButton />
            <Link href="/perfil" aria-label="Mi cuenta" className="hover:text-[#5A524A] transition-colors">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </Link>
          </div>

        </div>
      </header>

      <NavDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}