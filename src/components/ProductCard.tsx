"use client";

import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  index?: number;
  variant?: "grid" | "scroll" | "bento"; // bento = card grande del home
  // La animación de la foto hacia la ficha usa un nombre único por producto.
  // Si el mismo producto aparece dos veces en pantalla, solo una card la lleva.
  morph?: boolean;
}

const money = (n: number) => `$${n.toLocaleString("es-AR")}`;

// Card editorial: la foto manda, abajo solo nombre y precio. Nada de cajas,
// pastillas ni botones: así se ven las tiendas de streetwear hoy.
export default function ProductCard({ product, index = 0, variant = "grid", morph = true }: ProductCardProps) {
  const totalStock = product.stockBySize
    ? Object.values(product.stockBySize).reduce((a, b) => a + Number(b), 0)
    : (product.stock ?? 99);
  const sinStock = totalStock === 0;

  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : null;

  const lowStock = !sinStock && (product.sizes ?? []).some(s => {
    const qty = product.stockBySize?.[s] ?? 99;
    return qty > 0 && qty <= 2;
  });

  // Segunda foto al pasar el mouse (si la hay)
  const hoverImage = product.images?.find(src => src && src !== product.image);

  const sizes = variant === "scroll" ? "160px" : variant === "bento" ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

  const image = (
    <Image
      src={product.image}
      alt={product.name}
      fill
      sizes={sizes}
      priority={index === 0}
      loading={index === 0 ? "eager" : "lazy"}
      className={`object-cover transition-[opacity,transform] duration-700 ease-out ${
        hoverImage ? "md:group-hover:opacity-0" : "md:group-hover:scale-[1.03]"
      } ${sinStock ? "opacity-50" : ""}`}
    />
  );

  return (
    <Link
      href={`/producto/${product._id ?? product.id}`}
      className={`group block text-left ${variant === "scroll" ? "flex-shrink-0 w-40" : "w-full"}`}
    >
      <div className={`relative w-full overflow-hidden bg-surface rounded-xl ${variant === "bento" ? "aspect-[4/5] md:aspect-[3/4]" : "aspect-[4/5]"}`}>
        {morph ? (
          <ViewTransition name={`product-image-${product._id ?? product.id}`}>
            {image}
          </ViewTransition>
        ) : image}

        {hoverImage && (
          <Image
            src={hoverImage}
            alt=""
            aria-hidden="true"
            fill
            sizes={sizes}
            loading="lazy"
            className="object-cover opacity-0 transition-opacity duration-700 ease-out md:group-hover:opacity-100 hidden md:block"
          />
        )}

        {/* Etiqueta: una sola, rectangular y chica */}
        {(discount || product.isNew || sinStock) && (
          <span className={`absolute top-2.5 left-2.5 font-dm text-[10px] font-semibold uppercase tracking-[0.08em] px-2 py-0.5 rounded-full ${
            sinStock ? "bg-background text-muted" : discount ? "bg-accent text-white" : "bg-background text-foreground"
          }`}>
            {sinStock ? "Sin stock" : discount ? `-${discount}%` : "Nuevo"}
          </span>
        )}
      </div>

      <div className={variant === "scroll" ? "pt-2" : "pt-3"}>
        <h3 className={`font-dm font-medium text-foreground leading-snug ${
          variant === "bento" ? "text-base md:text-lg" : variant === "scroll" ? "text-xs line-clamp-2" : "text-sm"
        }`}>
          {product.name}
        </h3>
        <div className="flex items-baseline gap-2 mt-1">
          <p className={`font-dm text-foreground ${variant === "bento" ? "text-base" : "text-sm"}`}>
            {money(product.price)}
          </p>
          {product.originalPrice && (
            <p className="font-dm text-xs text-muted line-through">{money(product.originalPrice)}</p>
          )}
        </div>
        {lowStock && variant !== "scroll" && (
          <p className="font-dm text-[11px] text-accent mt-1">Últimas unidades</p>
        )}
      </div>
    </Link>
  );
}
