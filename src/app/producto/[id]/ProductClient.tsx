"use client";

import { useState, useRef, useEffect } from "react";
import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { Product } from "@/types";
import { GA } from "@/components/GoogleAnalytics";
import { whatsappLink } from "@/lib/seller";

// Mismo criterio que usa el admin de categorías para armar los slugs
// (minúsculas, sin tildes, guiones), así los links del breadcrumb coinciden
// con las rutas /categoria/... que ya existen.
function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export default function ProductClient({ product }: { product: Product }) {
  const { addItem, openCart } = useCart();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);

  const touchStartX = useRef<number | null>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [showBuyBar, setShowBuyBar] = useState(false);

  // La barra fija aparece cuando el botón "Comprar" ya pasó para arriba
  // (no antes: arriba de todo el botón está a la vista).
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => {
      setShowBuyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Con la barra a la vista, WhatsApp y "volver arriba" suben para no taparla
  useEffect(() => {
    document.body.classList.toggle("has-buy-bar", showBuyBar);
    return () => document.body.classList.remove("has-buy-bar");
  }, [showBuyBar]);

  const images = product.images?.length ? product.images : [product.image];
  const sizes = product.sizes ?? ["S", "M", "L", "XL"];

  const productId = String(product._id ?? product.id);
  useEffect(() => {
    GA.viewProduct({ id: productId, name: product.name, price: product.price });
  }, [productId, product.name, product.price]);

  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError(true);
      sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    addItem(product, selectedSize);
    GA.addToCart({ id: productId, name: product.name, price: product.price }, selectedSize);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
    openCart();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) setSelectedImage(i => Math.min(i + 1, images.length - 1));
      else setSelectedImage(i => Math.max(i - 1, 0));
    }
    touchStartX.current = null;
  };

  const stockForSize = selectedSize && product.stockBySize
    ? product.stockBySize[selectedSize]
    : null;

  const toggleSection = (section: string) => {
    setOpenSection(prev => prev === section ? null : section);
  };

  // Breadcrumb: Inicio › Categoría › Subcategoría › Producto.
  // `category` se guarda como "Categoría / Subcategoría" (o solo "Categoría"
  // en productos viejos); si viene vacía, el recorrido queda Inicio › Producto.
  const [catMain, catSub] = (product.category ?? "")
    .split("/")
    .map(s => s.trim())
    .filter(Boolean);
  const mainSlug = catMain ? slugify(catMain) : "";
  const hasOriginal = !!product.originalPrice && product.originalPrice > product.price;
  const discount = hasOriginal
    ? Math.round((1 - product.price / product.originalPrice!) * 100)
    : 0;
  const crumbs: { label: string; href: string }[] = [{ label: "Inicio", href: "/" }];
  if (catMain && mainSlug) {
    crumbs.push({ label: catMain, href: `/categoria/${mainSlug}` });
    if (catSub && slugify(catSub)) {
      crumbs.push({ label: catSub, href: `/categoria/${mainSlug}/${slugify(catSub)}` });
    }
  }

  return (
    <div className="w-full pb-28">

      <nav
        aria-label="Breadcrumb"
        className="px-4 py-3 border-b border-[#E3DCD1] font-dm text-xs text-muted"
      >
        <ol className="flex items-center gap-1 min-w-0">
          {crumbs.map(c => (
            <li key={c.href} className="flex items-center gap-1 shrink-0">
              <Link href={c.href} className="hover:text-[#1C1916] transition-colors">
                {c.label}
              </Link>
              <span aria-hidden="true">›</span>
            </li>
          ))}
          <li className="min-w-0 truncate text-[#1C1916] font-medium" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Celular: una columna. Escritorio: galería a la izquierda (fija) e info a la derecha */}
      <div className="md:grid md:grid-cols-2 md:gap-10 md:max-w-6xl md:mx-auto md:px-6 md:pt-6">
      <div className="md:sticky md:top-20 md:self-start">
      {/* Galería con swipe */}
      <div
        className="relative w-full aspect-[4/5] bg-surface overflow-hidden md:rounded-2xl"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {selectedImage === 0 ? (
          <ViewTransition name={`product-image-${product._id ?? product.id}`}>
            <Image src={images[selectedImage]} alt={product.name} fill sizes="(min-width: 768px) 50vw, 100vw" priority className="object-cover" />
          </ViewTransition>
        ) : (
          <Image src={images[selectedImage]} alt={product.name} fill sizes="(min-width: 768px) 50vw, 100vw" priority className="object-cover" />
        )}

        {/* Indicador de imagen */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setSelectedImage(i)}
                aria-label={`Ver foto ${i + 1}`}
                className={`w-1.5 h-1.5 rounded-full transition-all ${i === selectedImage ? "bg-white w-4" : "bg-white/50"}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Miniaturas */}
      {images.length > 1 && (
        <div className="flex gap-2 px-4 md:px-0 mt-3 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setSelectedImage(i)}
              aria-label={`Ver foto ${i + 1}`}
              className={`flex-shrink-0 w-16 aspect-[4/5] overflow-hidden rounded-lg border transition-all ${
                i === selectedImage ? "border-[#1C1916]" : "border-transparent opacity-50"
              }`}
            >
              <div className="relative w-full h-full">
                <Image src={img} alt={`${product.name} ${i + 1}`} fill className="object-cover" />
              </div>
            </button>
          ))}
        </div>
      )}

      </div>

      <div className="md:pt-2">
      {/* Info: el precio manda. Nombre chico arriba, precio gigante,
          y talles + botón en la misma tarjeta para comprar sin vueltas. */}
      <div className="px-4 pt-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {catMain && mainSlug ? (
            <Link
              href={crumbs[crumbs.length - 1].href}
              className="inline-flex items-center gap-2 rounded-full bg-foreground text-background pl-2.5 pr-3 py-1.5 font-dm text-[10px] font-semibold uppercase tracking-[0.16em] hover:bg-[#3A342E] transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
              {catSub ?? catMain}
            </Link>
          ) : null}
          {product.isNew && (
            <span className="rounded-full ring-1 ring-accent text-accent px-2.5 py-1.5 font-dm text-[10px] font-semibold uppercase tracking-[0.16em]">
              Recién llegado
            </span>
          )}
        </div>

        <h1 className="font-bebas text-[1.9rem] md:text-[2.4rem] text-foreground mt-2.5 leading-[0.95] tracking-[0.005em]">
          {product.name}
        </h1>

        {/* Tarjeta de compra: precio protagonista + talles + botón */}
        <div className="mt-3 rounded-3xl bg-white ring-1 ring-line shadow-[0_14px_30px_-20px_rgba(28,25,22,0.55)] p-4 md:p-5">
          <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
            <p className="font-bebas text-[4.6rem] md:text-[5.6rem] leading-[0.78] text-foreground tracking-[-0.01em]">
              <span className="text-[0.55em] align-top relative top-[0.12em] mr-0.5">$</span>
              {product.price.toLocaleString("es-AR")}
            </p>
            {hasOriginal && (
              <div className="flex items-center gap-2 mb-1">
                <span className="font-dm text-base text-muted/70 line-through">
                  ${product.originalPrice!.toLocaleString("es-AR")}
                </span>
                <span className="rounded-full bg-accent text-background px-2.5 py-1 font-dm text-[11px] font-bold uppercase tracking-[0.08em]">
                  {discount}% off
                </span>
              </div>
            )}
          </div>
          <p className="mt-2.5 font-dm text-[12px] text-muted">
            Pagás con <span className="font-semibold text-foreground">Mercado Pago</span>: crédito, débito o dinero en cuenta
          </p>

          {/* Talles */}
          <div ref={sizesRef} className="mt-4 pt-4 border-t border-dashed border-line scroll-mt-24">
            <p className={`mb-2.5 font-dm text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors ${sizeError ? "text-accent" : "text-muted"}`}>
              {sizeError ? "Elegí tu talle primero" : selectedSize ? `Talle ${selectedSize}` : "Elegí tu talle"}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {sizes.map((size) => {
                const stock = product.stockBySize?.[size] ?? 99;
                const outOfStock = stock === 0;
                return (
                  <button key={size}
                    onClick={() => { if (!outOfStock) { setSelectedSize(size); setSizeError(false); } }}
                    disabled={outOfStock}
                    aria-pressed={selectedSize === size}
                    aria-label={outOfStock ? `Talle ${size}, sin stock` : `Talle ${size}`}
                    className={`h-12 rounded-full font-dm font-semibold text-sm transition-colors ${
                      selectedSize === size ? "bg-foreground text-background ring-1 ring-foreground"
                      : outOfStock ? "bg-[#EFEAE2] text-[#BDB5AA] cursor-not-allowed line-through"
                      : sizeError ? "bg-background text-foreground ring-1 ring-accent"
                      : "bg-background text-foreground ring-1 ring-line hover:ring-foreground"
                    }`}>
                    {size}
                  </button>
                );
              })}
            </div>
            {selectedSize && stockForSize !== null && stockForSize !== undefined && stockForSize <= 5 && (
              <p className="font-dm text-xs text-accent mt-2">Quedan {stockForSize} en este talle</p>
            )}
          </div>

          <button ref={ctaRef} onClick={handleAddToCart}
            className={`mt-4 w-full h-14 rounded-full font-dm font-semibold text-[13px] uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 ${
              added ? "bg-[#2A7D4F] text-white" : "bg-foreground text-background hover:bg-[#3A342E]"
            }`}>
            {added ? "✓ Agregado al carrito" : (
              <>
                Comprar
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </>
            )}
          </button>
          {whatsappLink() && (
            <a
              href={whatsappLink(`¡Hola BLACK! Tengo una duda con el ${product.name}${selectedSize ? ` talle ${selectedSize}` : ""}: `)!}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-2 font-dm text-xs text-[#4A433C] underline underline-offset-4 hover:text-accent"
            >
              ¿Dudas con el talle? Escribinos por WhatsApp
            </a>
          )}
        </div>

        {/* Lo que te banca la compra (todo lo que ya cumplimos hoy) */}
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {[
            { label: "Entrega coordinada por WhatsApp", icon: <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 12.2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" /> },
            { label: "Si el talle no va, lo cambiamos", icon: <path d="M4 7h13l-3-3 M20 17H7l3 3" /> },
            { label: "10 días para arrepentirte", icon: <path d="M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" /> },
          ].map(({ label, icon }) => (
            <li key={label} className="flex flex-col items-start gap-1.5 rounded-xl bg-surface/50 px-2.5 py-2.5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {icon}
              </svg>
              <span className="font-dm text-[11px] leading-tight text-foreground/80">{label}</span>
            </li>
          ))}
        </ul>

        {product.description && (
          <p className="font-serif-it text-[1.3rem] md:text-[1.5rem] leading-[1.2] text-[#3A342E] mt-5">
            {product.description}
          </p>
        )}
      </div>

      {/* Celular: barra de compra fija cuando el botón principal ya quedó arriba */}
      <div
        className={`buy-bar md:hidden ${showBuyBar ? "buy-bar-on" : ""}`}
        aria-hidden={!showBuyBar}
      >
        <div className="min-w-0 flex-1 pl-2">
          <p className="font-dm text-[10px] text-background/60 uppercase tracking-[0.12em] truncate">
            {selectedSize ? `Talle ${selectedSize}` : product.name}
          </p>
          <p className="font-bebas text-[1.9rem] leading-none text-background">
            ${product.price.toLocaleString("es-AR")}
          </p>
        </div>
        <button
          onClick={handleAddToCart}
          tabIndex={showBuyBar ? 0 : -1}
          className={`h-12 px-6 rounded-full font-dm font-semibold text-[12px] uppercase tracking-[0.14em] transition-colors ${
            added ? "bg-[#2A7D4F] text-white" : "bg-accent text-background active:bg-[#A9441F]"
          }`}
        >
          {added ? "✓ Listo" : selectedSize ? "Comprar" : "Elegir talle"}
        </button>
      </div>
      {product.longDescription && (
        <div className="px-4 mt-6">
          <p className="font-dm text-sm text-[#4A433C] leading-relaxed">{product.longDescription}</p>
        </div>
      )}

      {product.benefits && product.benefits.length > 0 && (
        <div className="px-4 mt-5">
          <p className="font-dm text-xs text-muted uppercase tracking-widest font-semibold mb-3">Beneficios</p>
          <ul className="space-y-2">
            {product.benefits.map((b, i) => (
              <li key={i} className="flex items-center gap-2 font-dm text-sm text-[#4A433C]">
                <span className="w-1 h-1 bg-[#C2532B] rounded-full flex-shrink-0" />
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}

      {product.details && product.details.length > 0 && (
        <div className="px-4 mt-5">
          {product.details.map((d, i) => (
            <div key={i} className="flex justify-between py-2.5 border-b border-[#ECE6DD]">
              <span className="font-dm text-xs text-muted">{d.label}</span>
              <span className="font-dm text-xs text-[#1C1916] font-medium">{d.value}</span>
            </div>
          ))}
        </div>
      )}

      <div className="px-4 mt-6 border-t border-[#E3DCD1]">
        {[
          { key: "envios", title: "Envíos, cambios y devoluciones", content: (
            <>
              Por ahora coordinamos la entrega por WhatsApp: después de pagar, escribinos con tu número de
              pedido. En Tandil lo retirás o te lo llevamos; al resto del país lo mandamos por correo y te
              pasamos el costo antes de despachar. Si el talle no te va, lo cambiamos. Y tenés 10 días corridos para arrepentirte de la compra, sin costo.{" "}
              <Link href="/cambios-y-devoluciones" className="underline text-[#1C1916]">Ver cómo</Link>
            </>
          ) },
          { key: "pagos", title: "Métodos de pago", content: (
            <>
              Pagás con Mercado Pago: tarjetas de crédito y débito, dinero en cuenta y los demás medios que
              te ofrezca al pagar. Las cuotas disponibles las ves en el checkout de Mercado Pago.
            </>
          ) },
        ].map(({ key, title, content }) => (
          <div key={key} className="border-b border-[#E3DCD1]">
            <button onClick={() => toggleSection(key)}
              className="w-full flex items-center justify-between py-4 font-dm font-semibold text-sm text-[#1C1916]">
              {title}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                className={`transition-transform duration-200 ${openSection === key ? "rotate-180" : ""}`}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            {openSection === key && <p className="font-dm text-sm text-[#666] pb-4 leading-relaxed">{content}</p>}
          </div>
        ))}
      </div>

      </div>
      </div>
    </div>
  );
}