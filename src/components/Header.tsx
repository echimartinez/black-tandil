"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import CartIconButton from "@/components/CartIconButton";
import NavDrawer from "@/components/NavDrawer";
import HeaderSearch from "@/components/HeaderSearch";
import { usePathname } from "next/navigation";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  // Al cambiar de página se cierra el buscador
  if (pathname !== lastPath) { setLastPath(pathname); setSearchOpen(false); }
  const closeSearch = useCallback(() => setSearchOpen(false), []);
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
  const isHidden = hidden && !menuOpen && !searchOpen;

  return (
    <>
      {/* Barra negra a todo el ancho, mismos colores que la barra inferior */}
      <header className={`header-smart site-header ${isHidden ? "header-hidden" : ""}`}>
        <div className="site-header-bar">

          {/* Izquierda: menú (+ links en desktop) */}
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="site-header-btn"
              aria-label="Abrir menú"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <line x1="4" y1="8" x2="20" y2="8" />
                <line x1="4" y1="16" x2="14" y2="16" />
              </svg>
            </button>
            <nav className="hidden md:flex items-center gap-6 font-dm text-xs font-medium uppercase tracking-[0.12em]">
              <Link href="/tienda" className="site-header-link">Tienda</Link>
              <button type="button" onClick={() => setSearchOpen((v) => !v)} className="site-header-link uppercase tracking-[0.12em]" aria-expanded={searchOpen}>Buscar</button>
            </nav>
          </div>

          {/* Centro: logo */}
          <Link href="/" className="site-header-logo" aria-label="BLACK, ir al inicio">
            BLACK
          </Link>

          {/* Derecha — mobile: buscar (carrito y perfil viven en la barra de
              abajo). Desktop: la barra inferior se oculta, así que acá van
              carrito y perfil. */}
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="site-header-btn site-header-only-mobile"
            aria-label={searchOpen ? "Cerrar buscador" : "Buscar"}
            aria-expanded={searchOpen}
          >
            {searchOpen ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            )}
          </button>
          <div className="hidden md:flex items-center gap-2">
            <span className="site-header-btn"><CartIconButton /></span>
            <Link href="/perfil" aria-label="Mi cuenta" className="site-header-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </Link>
          </div>

        </div>
        <HeaderSearch open={searchOpen} onClose={closeSearch} />
      </header>
      {/* Fondo oscuro detrás del buscador (fuera del header: el transform del
          header rompería el position: fixed) */}
      <div
        className={`header-search-backdrop ${searchOpen ? "is-open" : ""}`}
        onClick={closeSearch}
        aria-hidden="true"
      />

      <NavDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
