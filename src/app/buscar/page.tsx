"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState, Suspense } from "react";
import ProductGrid from "@/components/ProductGrid";
import { GA } from "@/components/GoogleAnalytics";
import { Product } from "@/types";

function SearchResults() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get("q") ?? "";
  const [input, setInput] = useState(q);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Si se entra sin búsqueda, el cursor ya queda en el campo
  useEffect(() => {
    if (!q) inputRef.current?.focus();
    // solo al montar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mientras escribe, actualizamos la URL (con una pausa corta) para que la
  // búsqueda quede en el historial y se pueda compartir el link.
  useEffect(() => {
    const term = input.trim();
    if (term === q) return;
    const t = setTimeout(() => {
      router.replace(term ? `/buscar?q=${encodeURIComponent(term)}` : "/buscar", { scroll: false });
    }, 350);
    return () => clearTimeout(t);
  }, [input, q, router]);

  useEffect(() => {
    if (!q || q.length < 2) { setProducts([]); return; }
    setLoading(true);
    GA.search(q);
    const controller = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(q)}&mode=full`, { signal: controller.signal })
      .then(r => r.json())
      .then(data => { setProducts(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(err => { if (err.name !== "AbortError") setLoading(false); });
    return () => controller.abort();
  }, [q]);

  return (
    <div className="w-full">
      {/* Campo de búsqueda */}
      <form
        onSubmit={e => { e.preventDefault(); inputRef.current?.blur(); }}
        className="px-4 py-3 border-b border-[#E3DCD1] bg-white"
        role="search"
      >
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Buscá remeras, buzos, camisacos..."
            aria-label="Buscar productos"
            enterKeyHint="search"
            className="w-full pl-9 pr-9 py-3 [&::-webkit-search-cancel-button]:appearance-none border border-[#E3DCD1] rounded-sm bg-[#EFEAE2] font-dm text-sm text-[#1C1916] placeholder-[#AAA] focus:outline-none focus:border-[#1C1916] focus:bg-white transition-colors"
          />
          {input && (
            <button
              type="button"
              onClick={() => { setInput(""); inputRef.current?.focus(); }}
              aria-label="Borrar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-[#1C1916]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-[1px] bg-[#E3DCD1] mt-[1px]">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-[#EFEAE2] animate-pulse">
              <div className="aspect-square bg-[#EAE4DA]" />
              <div className="p-3 space-y-2">
                <div className="h-2 bg-[#E3DCD1] rounded w-1/3" />
                <div className="h-3 bg-[#E3DCD1] rounded w-3/4" />
                <div className="h-3 bg-[#E3DCD1] rounded w-1/4 mt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : q.length < 2 ? (
        <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
          <p className="font-bebas text-3xl text-[#CCC]">BUSCÁ UN PRODUCTO</p>
          <p className="font-dm text-sm text-muted mt-1">Escribí al menos 2 letras.</p>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
          <p className="font-bebas text-3xl text-[#CCC] mb-2">SIN RESULTADOS</p>
          <p className="font-dm text-sm text-muted">No encontramos nada para &ldquo;{q}&rdquo;.</p>
        </div>
      ) : (
        <ProductGrid productList={products} />
      )}
    </div>
  );
}

export default function BuscarPage() {
  return (
    <Suspense>
      <SearchResults />
    </Suspense>
  );
}
