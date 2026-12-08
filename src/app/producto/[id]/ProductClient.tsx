"use client";

import { useState, useRef, useEffect } from "react";
import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { Product } from "@/types";
import { GA } from "@/components/GoogleAnalytics";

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

  const images = product.images?.length ? product.images : [product.image];
  const sizes = product.sizes ?? ["S", "M", "L", "XL"];

  const productId = String(product._id ?? product.id);
  useEffect(() => {
    GA.viewProduct({ id: productId, name: product.name, price: product.price });
  }, [productId, product.name, product.price]);

  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError(true);
      sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
        className="px-4 py-3 border-b border-[#E0DED8] bg-white font-dm text-xs text-[#888]"
      >
        <ol className="flex items-center gap-1 min-w-0">
          {crumbs.map(c => (
            <li key={c.href} className="flex items-center gap-1 shrink-0">
              <Link href={c.href} className="hover:text-[#111] transition-colors">
                {c.label}
              </Link>
              <span aria-hidden="true">›</span>
            </li>
          ))}
          <li className="min-w-0 truncate text-[#111] font-medium" aria-current="page">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* Celular: una columna. Escritorio: galería a la izquierda (fija) e info a la derecha */}
      <div className="md:grid md:grid-cols-2 md:gap-10 md:max-w-6xl md:mx-auto md:px-6 md:pt-6">
      <div className="md:sticky md:top-20 md:self-start">
      {/* Galería con swipe */}
      <div
        className="relative w-full aspect-square bg-[#ECEAE4] overflow-hidden md:rounded-sm"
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
        <div className="flex gap-2 px-4 mt-3 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setSelectedImage(i)}
              aria-label={`Ver foto ${i + 1}`}
              className={`flex-shrink-0 w-16 h-16 rounded-sm overflow-hidden border-2 transition-all ${
                i === selectedImage ? "border-[#111]" : "border-transparent opacity-50"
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
      {/* Info */}
      <div className="px-4 pt-5">
        <span className="text-[10px] font-dm text-[#E63A2E] uppercase tracking-widest font-semibold">
          {product.category ?? "Producto"}
        </span>
        <h1 className="font-bebas text-4xl tracking-tight text-[#111] mt-0.5 leading-none">{product.name}</h1>
        {product.description && <p className="font-dm text-sm text-[#888] mt-1">{product.description}</p>}
        <div className="flex items-baseline gap-3 mt-3">
          <p className="font-dm font-bold text-2xl text-[#111]">${product.price.toLocaleString("es-AR")}</p>
          {product.originalPrice && (
            <p className="font-dm text-base text-[#AAA] line-through">${product.originalPrice.toLocaleString("es-AR")}</p>
          )}
        </div>
        <p className="font-dm text-xs text-[#888] mt-0.5">Pagás con Mercado Pago: tarjeta, débito o dinero en cuenta</p>
      </div>

      {/* Talles */}
      <div ref={sizesRef} className="px-4 mt-6 scroll-mt-20">
        <div className="flex items-center justify-between mb-3">
          <p className={`font-dm text-xs uppercase tracking-widest font-semibold transition-colors ${sizeError ? "text-[#E63A2E]" : "text-[#888]"}`}>
            {sizeError ? "⚠ Seleccioná un talle" : "Talles"}
          </p>
        </div>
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
                className={`py-3 border rounded-sm font-dm font-semibold text-sm transition-all relative ${
                  selectedSize === size ? "bg-[#111] text-white border-[#111]"
                  : outOfStock ? "bg-[#F5F4F0] text-[#CCC] border-[#E0DED8] cursor-not-allowed line-through"
                  : "bg-white text-[#111] border-[#E0DED8] hover:border-[#111]"
                }`}>
                {size}
                {!outOfStock && stock <= 3 && (
                  <span className="absolute -top-2 -right-2 bg-[#E63A2E] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap">
                    Quedan {stock}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {selectedSize && stockForSize !== null && stockForSize !== undefined && stockForSize <= 5 && (
          <p className="font-dm text-xs text-[#E63A2E] mt-2">Quedan {stockForSize} en este talle</p>
        )}
      </div>

      {/* Botón agregar al carrito */}
      <div className="px-4 mt-5">
        <button onClick={handleAddToCart}
          className={`w-full font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm transition-all ${
            added ? "bg-[#2A7D4F] text-white" : "bg-[#111] text-white hover:bg-[#333]"
          }`}>
          {added ? "✓ Agregado al carrito" : "Agregar al carrito"}
        </button>
      </div>

      {product.longDescription && (
        <div className="px-4 mt-6">
          <p className="font-dm text-sm text-[#444] leading-relaxed">{product.longDescription}</p>
        </div>
      )}

      {product.benefits && product.benefits.length > 0 && (
        <div className="px-4 mt-5">
          <p className="font-dm text-xs text-[#888] uppercase tracking-widest font-semibold mb-3">Beneficios</p>
          <ul className="space-y-2">
            {product.benefits.map((b, i) => (
              <li key={i} className="flex items-center gap-2 font-dm text-sm text-[#444]">
                <span className="w-1 h-1 bg-[#E63A2E] rounded-full flex-shrink-0" />
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}

      {product.details && product.details.length > 0 && (
        <div className="px-4 mt-5">
          {product.details.map((d, i) => (
            <div key={i} className="flex justify-between py-2.5 border-b border-[#F0EDE6]">
              <span className="font-dm text-xs text-[#888]">{d.label}</span>
              <span className="font-dm text-xs text-[#111] font-medium">{d.value}</span>
            </div>
          ))}
        </div>
      )}

      <div className="px-4 mt-6 border-t border-[#E0DED8]">
        {[
          { key: "envios", title: "Envíos, cambios y devoluciones", content: (
            <>
              Enviamos a todo el país con tarifa fija por zona, y en Tandil podés retirar gratis. El costo lo
              ves antes de pagar. Si el talle no te va, lo
              cambiamos. Y tenés 10 días corridos para arrepentirte de la compra, sin costo.{" "}
              <Link href="/cambios-y-devoluciones" className="underline text-[#111]">Ver cómo</Link>
            </>
          ) },
          { key: "pagos", title: "Métodos de pago", content: (
            <>
              Pagás con Mercado Pago: tarjetas de crédito y débito, dinero en cuenta y los demás medios que
              te ofrezca al pagar. Las cuotas disponibles las ves en el checkout de Mercado Pago.
            </>
          ) },
        ].map(({ key, title, content }) => (
          <div key={key} className="border-b border-[#E0DED8]">
            <button onClick={() => toggleSection(key)}
              className="w-full flex items-center justify-between py-4 font-dm font-semibold text-sm text-[#111]">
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