"use client";

import { useState } from "react";
import Image from "next/image";
import { useCart } from "@/context/CartContext";
import { CheckoutResponse, CheckoutError } from "@/types";
import { GA } from "@/components/GoogleAnalytics";

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, totalPrice, totalItems, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const handleCheckout = async () => {
    if (items.length === 0) return;
    setLoading(true);
    setCheckoutError(null);
    GA.beginCheckout(totalPrice, items.map(i => ({
      item_id: String(i.product._id ?? i.product.id),
      item_name: i.product.name,
      item_variant: i.size,
      price: i.product.price,
      quantity: i.quantity,
    })));
    try {
      // Solo mandamos qué se compra; el precio lo pone el servidor desde la base
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(i => ({
            product: { _id: i.product._id ?? i.product.id },
            size: i.size,
            quantity: i.quantity,
          })),
        }),
      });
      const data: CheckoutResponse | CheckoutError = await res.json();
      if (!res.ok || "error" in data) {
        throw new Error("error" in data ? data.error : "Error desconocido");
      }
      window.location.href = (data as CheckoutResponse).init_point;
    } catch (error: any) {
      console.error("ERROR", error);
      setCheckoutError(error?.message && error.message !== "Error interno del servidor."
        ? error.message
        : "Hubo un problema al procesar tu compra. Intentá de nuevo.");
      setLoading(false);
    }
  };

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeCart}
      />

      {/* Drawer — mismo ancho que NavDrawer pero desde la derecha */}
      <div role="dialog" aria-modal="true" aria-label="Carrito"
        className={`fixed top-0 right-0 h-full w-[86%] max-w-[420px] bg-background z-50 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header — fondo negro igual al NavDrawer */}
        <div className="bg-[#1C1916] px-5 py-5 border-b border-[#222] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bebas text-2xl tracking-tight text-white leading-none">CARRITO</span>
            {totalItems > 0 && (
              <span className="bg-[#C2532B] text-white text-[9px] font-dm font-bold w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0">
                {totalItems > 9 ? "9+" : totalItems}
              </span>
            )}
          </div>
          <button onClick={closeCart} aria-label="Cerrar carrito" className="text-muted hover:text-white transition-colors p-2 -m-1">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center gap-3">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#CCC" strokeWidth="1.2">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
              <p className="font-dm text-sm text-muted">Tu carrito está vacío</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map((item) => {
                const maxQty = item.product.stockBySize?.[item.size] ?? 99;
                const atMax = item.quantity >= maxQty;
                return (
                <div key={`${item.product._id ?? item.product.id}-${item.size}`}
                  className="flex gap-2.5 pb-4 border-b border-[#ECE6DD] last:border-0">
                  <div className="relative w-16 h-16 bg-[#EAE4DA] rounded-sm overflow-hidden flex-shrink-0">
                    <Image src={item.product.image} alt={item.product.name} fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-dm font-semibold text-xs text-[#1C1916] leading-tight truncate">{item.product.name}</p>
                    <p className="font-dm text-[10px] text-muted mt-0.5">Talle: {item.size}</p>
                    <p className="font-dm font-bold text-xs text-[#1C1916] mt-1">
                      ${(item.product.price * item.quantity).toLocaleString("es-AR")}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2">
                      <button onClick={() => updateQuantity((item.product._id ?? item.product.id)!, item.size, item.quantity - 1)}
                        aria-label={`Restar una unidad de ${item.product.name}`}
                        className="w-8 h-8 border border-[#E3DCD1] rounded-sm flex items-center justify-center text-[#1C1916] hover:bg-[#EFEAE2] transition-colors text-xs font-bold">
                        −
                      </button>
                      <span className="font-dm text-xs w-5 text-center" aria-live="polite">{item.quantity}</span>
                      <button onClick={() => updateQuantity((item.product._id ?? item.product.id)!, item.size, item.quantity + 1)}
                        disabled={atMax}
                        aria-label={`Sumar una unidad de ${item.product.name}`}
                        className="w-8 h-8 border border-[#E3DCD1] rounded-sm flex items-center justify-center text-[#1C1916] hover:bg-[#EFEAE2] transition-colors text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed">
                        +
                      </button>
                      <button onClick={() => removeItem((item.product._id ?? item.product.id)!, item.size)}
                        aria-label={`Quitar ${item.product.name} del carrito`}
                        className="ml-auto p-2 text-[#AAA] hover:text-[#C2532B] transition-colors">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                          <path d="M10 11v6M14 11v6"/>
                          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                        </svg>
                      </button>
                    </div>
                    {atMax && maxQty < 99 && (
                      <p className="font-dm text-[10px] text-muted mt-1">
                        {maxQty === 1 ? "Es la última de este talle" : `Te llevás las últimas ${maxQty} de este talle`}
                      </p>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-4 py-4 border-t border-[#E3DCD1] bg-background flex-shrink-0">
            <div className="flex justify-between items-center mb-3">
              <span className="font-dm text-xs text-muted">Total</span>
              <span className="font-dm font-bold text-base text-[#1C1916]">
                ${totalPrice.toLocaleString("es-AR")}
              </span>
            </div>
            {checkoutError && (
              <p className="font-dm text-xs text-[#C2532B] mb-3 leading-snug" role="alert">
                {checkoutError}
              </p>
            )}
            <button onClick={handleCheckout} disabled={loading}
              className="w-full bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:bg-[#3A342E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? "Procesando..." : "Finalizar compra"}
            </button>
            <button onClick={clearCart}
              className="w-full mt-2 text-[10px] font-dm text-[#AAA] hover:text-[#C2532B] transition-colors py-1">
              Vaciar carrito
            </button>
          </div>
        )}
      </div>
    </>
  );
}
