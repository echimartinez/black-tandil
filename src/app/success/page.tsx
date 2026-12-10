"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { GA } from "@/components/GoogleAnalytics";
import { whatsappLink } from "@/lib/seller";

type Estado = "cargando" | "aprobado" | "pendiente" | "rechazado";

function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { clearCart, openCart } = useCart();
  const [confirmado, setConfirmado] = useState<Estado | null>(null);

  const payment_id = searchParams.get("payment_id");
  const external_reference = searchParams.get("external_reference");
  // MercadoPago manda `status` (o `collection_status`): approved, pending,
  // in_process, rejected, o "null" si la persona volvió sin pagar.
  const status = searchParams.get("status") ?? searchParams.get("collection_status");

  // Lo que se puede saber solo con la URL, sin preguntarle al servidor
  const inmediato: Estado | null =
    !status || status === "rejected" || status === "null" || status === "cancelled"
      ? "rechazado"
      : !payment_id || !external_reference
        ? "pendiente"
        : null;

  const estado: Estado = inmediato ?? confirmado ?? "cargando";

  useEffect(() => {
    if (inmediato || !payment_id || !external_reference) return;
    // Confirmamos contra el servidor (que a su vez consulta a MercadoPago)
    fetch("/api/orders/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_id, external_reference }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.status === "approved" && data.order) {
          // Una sola vez por compra, aunque recargue la página
          const key = `ga_purchase_${data.order.id}`;
          try {
            if (!localStorage.getItem(key)) {
              GA.purchase(data.order.id, data.order.amount, data.order.items);
              localStorage.setItem(key, "1");
            }
          } catch {
            GA.purchase(data.order.id, data.order.amount, data.order.items);
          }
        }
        if (data.status === "approved") setConfirmado("aprobado");
        else if (data.status === "rejected" || data.status === "cancelled") setConfirmado("rechazado");
        else setConfirmado("pendiente");
      })
      .catch(() => setConfirmado("pendiente"));
  }, [inmediato, payment_id, external_reference]);

  // El pago salió: vaciamos el carrito para que no quede la compra cargada
  useEffect(() => {
    if (estado === "aprobado") clearCart();
  }, [estado, clearCart]);

  if (estado === "cargando") {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-8 h-8 border-2 border-[#1C1916] border-t-transparent rounded-full animate-spin mb-6" />
        <p className="font-dm text-sm text-muted">Confirmando tu pago...</p>
      </div>
    );
  }

  if (estado === "aprobado") {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mb-6">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
        </div>

        <h1 className="font-bebas text-4xl tracking-tight text-[#1C1916] mb-2">¡PAGO CONFIRMADO!</h1>
        <p className="font-dm text-sm text-muted mb-8 max-w-xs">
          Tu compra fue procesada con éxito. Te mandamos el detalle por email y lo podés ver en tu perfil.
        </p>

        <div className="flex flex-col gap-3 w-full max-w-xs">
          {whatsappLink() && (
            <a
              href={whatsappLink(`¡Hola BLACK! Ya pagué el pedido #${(external_reference ?? "").slice(-8)}. Quiero coordinar la entrega. Mi nombre y dirección: `)!}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#25D366] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:opacity-90 transition-opacity"
            >
              Coordinar la entrega por WhatsApp
            </a>
          )}
          <button
            onClick={() => router.push("/perfil")}
            className="w-full bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:bg-[#3A342E] transition-colors"
          >
            Ver mis pedidos
          </button>
          <button
            onClick={() => router.push("/")}
            className="w-full border border-[#E3DCD1] text-muted font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:border-[#1C1916] hover:text-[#1C1916] transition-colors"
          >
            Seguir comprando
          </button>
        </div>
      </div>
    );
  }

  if (estado === "rechazado") {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-6">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#C2532B" strokeWidth="2.5">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </div>

        <h1 className="font-bebas text-4xl tracking-tight text-[#1C1916] mb-2">EL PAGO NO SE COMPLETÓ</h1>
        <p className="font-dm text-sm text-muted mb-8 max-w-xs">
          No se realizó ningún cobro. Tu carrito sigue guardado: podés intentarlo de nuevo con otro medio de pago.
        </p>

        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => { router.push("/tienda"); openCart(); }}
            className="w-full bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:bg-[#3A342E] transition-colors"
          >
            Volver al carrito
          </button>
          <button
            onClick={() => router.push("/")}
            className="w-full border border-[#E3DCD1] text-muted font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:border-[#1C1916] hover:text-[#1C1916] transition-colors"
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  // pendiente
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <div className="w-16 h-16 rounded-full bg-yellow-50 flex items-center justify-center mb-6">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ca8a04" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 8v4M12 16h.01"/>
        </svg>
      </div>

      <h1 className="font-bebas text-4xl tracking-tight text-[#1C1916] mb-2">PAGO EN PROCESO</h1>
      <p className="font-dm text-sm text-muted mb-8 max-w-xs">
        Tu pago está siendo procesado. Te avisaremos cuando se confirme. Podés revisar el estado en tu perfil.
      </p>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={() => router.push("/perfil")}
          className="w-full bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:bg-[#3A342E] transition-colors"
        >
          Ver mis pedidos
        </button>
        <button
          onClick={() => router.push("/")}
          className="w-full border border-[#E3DCD1] text-muted font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:border-[#1C1916] hover:text-[#1C1916] transition-colors"
        >
          Volver al inicio
        </button>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#1C1916] border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}
