"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GA } from "@/components/GoogleAnalytics";

type Suggestion = { _id: string; name: string; price: number; image?: string; category?: string };

const QUICK = ["Buzos", "Remeras", "Camisacos", "Pantalones"];
const money = (n: number) => `$${n.toLocaleString("es-AR")}`;

// Buscador que se despliega debajo del header (sin cambiar de página).
// Sugiere hasta 5 productos mientras escribís; Enter o "Ver todos" lleva a
// /buscar con los resultados completos.
export default function HeaderSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);

  const q = term.trim();
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/search?q=${encodeURIComponent(q)}&mode=suggest`, { signal: controller.signal })
        .then((r) => r.json())
        .then((data) => { setResults(Array.isArray(data) ? data : []); setLoading(false); })
        .catch((err) => { if (err.name !== "AbortError") setLoading(false); });
    }, 220);
    return () => { clearTimeout(t); controller.abort(); };
  }, [q]);

  const goToResults = (value: string) => {
    const v = value.trim();
    if (v.length < 2) return;
    GA.search(v);
    onClose();
    router.push(`/buscar?q=${encodeURIComponent(v)}`);
  };

  const showResults = q.length >= 2;

  return (
    <div
        className={`header-search ${open ? "is-open" : ""}`}
        role="dialog"
        aria-label="Buscar productos"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="header-search-inner">
          <form
            role="search"
            onSubmit={(e) => { e.preventDefault(); goToResults(term); }}
            className="header-search-field"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscá buzos, remeras, camisacos…"
              aria-label="Buscar productos"
              enterKeyHint="search"
              autoComplete="off"
            />
            {term && (
              <button type="button" className="header-search-clear" aria-label="Borrar búsqueda"
                onClick={() => { setTerm(""); setResults([]); inputRef.current?.focus(); }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            )}
          </form>

          {!showResults ? (
            <div className="header-search-section">
              <p className="header-search-label">Lo más buscado</p>
              <div className="flex flex-wrap gap-2">
                {QUICK.map((c) => (
                  <button key={c} type="button" className="header-search-chip" onClick={() => goToResults(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : loading && results.length === 0 ? (
            <p className="header-search-empty">Buscando…</p>
          ) : results.length === 0 ? (
            <p className="header-search-empty">No encontramos nada para &ldquo;{q}&rdquo;.</p>
          ) : (
            <div className="header-search-section">
              <ul className="header-search-list">
                {results.map((p) => (
                  <li key={p._id}>
                    <Link href={`/producto/${p._id}`} onClick={onClose} className="header-search-item">
                      <span className="header-search-thumb">
                        {p.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image} alt="" loading="lazy" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-white">{p.name}</span>
                        {p.category && <span className="block truncate text-[12px] text-[#8E8A85]">{p.category}</span>}
                      </span>
                      <span className="text-[14px] font-semibold text-white">{money(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" className="header-search-all" onClick={() => goToResults(term)}>
                Ver todos los resultados
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </div>
          )}
        </div>
      </div>
  );
}
