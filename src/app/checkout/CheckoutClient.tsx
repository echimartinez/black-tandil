"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { CheckoutResponse, CheckoutError } from "@/types";
import {
  PICKUP_POINT, PROVINCES, SHIPPING_ZONES, shippingCost, zoneFor,
} from "@/lib/shipping";

const FORM_KEY = "black_checkout";

interface Form {
  name: string; email: string; phone: string;
  method: "retiro" | "envio";
  street: string; number: string; floor: string;
  city: string; province: string; zip: string; notes: string;
}

const EMPTY: Form = {
  name: "", email: "", phone: "", method: "envio",
  street: "", number: "", floor: "", city: "", province: "", zip: "", notes: "",
};

const money = (n: number) => `$${n.toLocaleString("es-AR")}`;

const inputCls =
  "w-full border border-[#E3DCD1] bg-white px-3 py-3 font-dm text-sm text-[#1C1916] placeholder-[#BBB] focus:outline-none focus:border-[#1C1916] rounded-sm";

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="font-dm text-[11px] text-muted uppercase tracking-wider block mb-1">{label}</span>
      {children}
    </label>
  );
}

export default function CheckoutClient() {
  const { items, totalPrice, hydrated } = useCart();
  const { data: session } = useSession();
  // Arranca con lo último que cargó en este navegador. Es seguro leer
  // localStorage acá: hasta que el carrito hidrata no se muestra el formulario.
  const [form, setForm] = useState<Form>(() => {
    if (typeof window === "undefined") return EMPTY;
    try {
      const saved = localStorage.getItem(FORM_KEY);
      return saved ? { ...EMPTY, ...JSON.parse(saved) } : EMPTY;
    } catch {
      return EMPTY;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Si tiene cuenta, completamos lo que falte con su perfil
  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/profile")
      .then(r => (r.ok ? r.json() : null))
      .then(u => {
        if (!u) return;
        setForm(f => ({
          ...f,
          name: f.name || u.name || "",
          email: f.email || u.email || "",
          phone: f.phone || u.address?.phone || "",
          street: f.street || u.address?.street || "",
          city: f.city || u.address?.city || "",
          province: f.province || (PROVINCES as readonly string[]).find(p => p === u.address?.province) || "",
          zip: f.zip || u.address?.postalCode || "",
        }));
      })
      .catch(() => {});
  }, [session?.user]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const zone = useMemo(() => zoneFor(form.method, form.province, form.city), [form.method, form.province, form.city]);
  const needsProvince = form.method === "envio" && !form.province;
  const envio = needsProvince ? 0 : shippingCost(zone, totalPrice);
  const total = totalPrice + envio;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || loading) return;
    setLoading(true);
    setError(null);
    try {
      localStorage.setItem(FORM_KEY, JSON.stringify({ ...form, notes: "" }));
    } catch {}
    try {
      const { name, email, phone, method, ...address } = form;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(i => ({
            product: { _id: i.product._id ?? i.product.id },
            size: i.size,
            quantity: i.quantity,
          })),
          customer: { name, email, phone },
          shipping: method === "retiro" ? { method } : { method, ...address },
        }),
      });
      const data: CheckoutResponse | CheckoutError = await res.json();
      if (!res.ok || "error" in data) {
        throw new Error("error" in data ? data.error : "Error desconocido");
      }
      window.location.href = (data as CheckoutResponse).init_point;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(msg && msg !== "Error interno del servidor."
        ? msg
        : "Hubo un problema al procesar tu compra. Intentá de nuevo.");
      setLoading(false);
    }
  };

  if (!hydrated) {
    return <div className="min-h-[60vh]" />;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 text-center">
        <h1 className="font-bebas text-4xl text-[#1C1916]">TU CARRITO ESTÁ VACÍO</h1>
        <p className="font-dm text-sm text-muted mt-2">Elegí algo y volvé acá para pagar.</p>
        <Link href="/tienda" className="inline-block mt-6 bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest px-8 py-4 rounded-sm">
          Ir a la tienda
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handlePay} className="max-w-5xl mx-auto px-4 pt-6 pb-28 md:pb-16 md:grid md:grid-cols-[1fr_360px] md:gap-10">
      <div>
        <h1 className="font-bebas text-4xl tracking-tight text-[#1C1916] leading-none">FINALIZAR COMPRA</h1>
        <p className="font-dm text-xs text-muted mt-1">Completá tus datos y pagás en Mercado Pago.</p>

        {/* Contacto */}
        <section className="mt-6">
          <h2 className="font-dm font-semibold text-sm text-[#1C1916] mb-3">Tus datos</h2>
          <div className="grid gap-3">
            <Field label="Nombre y apellido">
              <input required autoComplete="name" value={form.name} onChange={set("name")} className={inputCls} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Mail">
                <input required type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set("email")} className={inputCls} />
              </Field>
              <Field label="WhatsApp / teléfono">
                <input required type="tel" autoComplete="tel" inputMode="tel" placeholder="249 412-3456" value={form.phone} onChange={set("phone")} className={inputCls} />
              </Field>
            </div>
          </div>
        </section>

        {/* Entrega */}
        <section className="mt-7">
          <h2 className="font-dm font-semibold text-sm text-[#1C1916] mb-3">¿Cómo lo recibís?</h2>
          <div className="grid gap-2" role="radiogroup" aria-label="Forma de entrega">
            {([
              { v: "envio", title: "Te lo mandamos", sub: "A todo el país. El costo depende de la zona." },
              { v: "retiro", title: "Retirás en Tandil", sub: PICKUP_POINT || "Gratis. Coordinamos día y hora por WhatsApp." },
            ] as const).map(o => (
              <label key={o.v}
                className={`flex items-start gap-3 border rounded-sm px-4 py-3 cursor-pointer transition-colors ${
                  form.method === o.v ? "border-[#1C1916] bg-[#EFEAE2]" : "border-[#E3DCD1] bg-white"
                }`}>
                <input type="radio" name="method" value={o.v} checked={form.method === o.v}
                  onChange={() => setForm(f => ({ ...f, method: o.v }))} className="mt-1 accent-[#1C1916]" />
                <span className="flex-1">
                  <span className="font-dm font-semibold text-sm text-[#1C1916] block">{o.title}</span>
                  <span className="font-dm text-xs text-muted">{o.sub}</span>
                </span>
                {o.v === "retiro" && <span className="font-dm font-bold text-xs text-[#1C1916]">Gratis</span>}
              </label>
            ))}
          </div>

          {form.method === "envio" && (
            <div className="grid gap-3 mt-4">
              <div className="grid grid-cols-[1fr_96px] gap-3">
                <Field label="Calle">
                  <input required autoComplete="address-line1" value={form.street} onChange={set("street")} className={inputCls} />
                </Field>
                <Field label="Altura">
                  <input required inputMode="numeric" value={form.number} onChange={set("number")} className={inputCls} />
                </Field>
              </div>
              <Field label="Piso / depto (opcional)">
                <input autoComplete="address-line2" value={form.floor} onChange={set("floor")} className={inputCls} />
              </Field>
              <div className="grid grid-cols-[1fr_110px] gap-3">
                <Field label="Ciudad">
                  <input required autoComplete="address-level2" value={form.city} onChange={set("city")} className={inputCls} />
                </Field>
                <Field label="Cód. postal">
                  <input required autoComplete="postal-code" placeholder="7000" value={form.zip} onChange={set("zip")} className={inputCls} />
                </Field>
              </div>
              <Field label="Provincia">
                <select required autoComplete="address-level1" value={form.province} onChange={set("province")} className={inputCls}>
                  <option value="">Elegí</option>
                  {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Indicaciones (opcional)">
                <textarea rows={2} maxLength={200} placeholder="Timbre, entre calles, horario" value={form.notes} onChange={set("notes")} className={inputCls} />
              </Field>
              {!needsProvince && (
                <p className="font-dm text-xs text-[#5A524A]" aria-live="polite">
                  {SHIPPING_ZONES[zone].label}: <strong>{envio ? money(envio) : "gratis"}</strong> · {SHIPPING_ZONES[zone].eta}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Resumen */}
      <aside className="mt-8 md:mt-0">
        <div className="md:sticky md:top-24 border border-[#E3DCD1] bg-white rounded-sm p-4">
          <h2 className="font-dm font-semibold text-sm text-[#1C1916] mb-3">Tu pedido</h2>
          <ul className="flex flex-col gap-3">
            {items.map(i => (
              <li key={`${i.product._id ?? i.product.id}-${i.size}`} className="flex gap-3">
                <div className="relative w-12 h-12 bg-[#EAE4DA] rounded-sm overflow-hidden flex-shrink-0">
                  <Image src={i.product.image} alt={i.product.name} fill sizes="48px" className="object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-dm text-xs font-semibold text-[#1C1916] truncate">{i.product.name}</p>
                  <p className="font-dm text-[10px] text-muted">Talle {i.size} · x{i.quantity}</p>
                </div>
                <span className="font-dm text-xs font-semibold text-[#1C1916]">{money(i.product.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 pt-3 border-t border-[#ECE6DD] font-dm text-xs space-y-1.5">
            <div className="flex justify-between"><dt className="text-muted">Productos</dt><dd className="text-[#1C1916]">{money(totalPrice)}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">Envío</dt>
              <dd className="text-[#1C1916]">{needsProvince ? "Elegí la provincia" : envio ? money(envio) : "Gratis"}</dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#ECE6DD] text-sm">
              <dt className="font-semibold text-[#1C1916]">Total</dt><dd className="font-bold text-[#1C1916]">{money(total)}</dd>
            </div>
          </dl>

          {error && <p className="font-dm text-xs text-[#C2532B] mt-3 leading-snug" role="alert">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full mt-4 bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:bg-[#3A342E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {loading ? "Procesando..." : `Pagar ${money(total)}`}
          </button>
          <p className="font-dm text-[10px] text-muted mt-2 text-center leading-snug">
            Pagás en Mercado Pago. Al pagar aceptás los{" "}
            <Link href="/terminos" className="underline">términos</Link> y la{" "}
            <Link href="/privacidad" className="underline">política de privacidad</Link>.
          </p>
        </div>
      </aside>
    </form>
  );
}
