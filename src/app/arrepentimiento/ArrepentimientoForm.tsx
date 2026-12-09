"use client";

import { useState } from "react";

const input =
  "w-full bg-white border border-[#E3DCD1] rounded-sm px-4 py-3 font-dm text-sm text-[#1C1916] focus:border-[#1C1916] outline-none";

export default function ArrepentimientoForm() {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/arrepentimiento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Error");
      setCode(json.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos enviar la solicitud.");
    } finally {
      setSending(false);
    }
  }

  if (code) {
    return (
      <div role="status" className="bg-[#1C1916] text-white rounded-sm p-6">
        <p className="font-dm text-xs uppercase tracking-widest text-muted">Solicitud recibida</p>
        <p className="font-bebas text-4xl mt-1">{code}</p>
        <p className="font-dm text-sm text-[#CCC] mt-2">
          Guardá este código. Te lo mandamos también por mail y te escribimos para coordinar la devolución.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 bg-[#EAE4DA] p-5 rounded-sm">
      <label className="block">
        <span className="font-dm text-xs font-semibold text-[#1C1916]">Nombre y apellido *</span>
        <input name="name" required autoComplete="name" className={`${input} mt-1`} />
      </label>
      <label className="block">
        <span className="font-dm text-xs font-semibold text-[#1C1916]">Email con el que compraste *</span>
        <input name="email" type="email" required autoComplete="email" className={`${input} mt-1`} />
      </label>
      <label className="block">
        <span className="font-dm text-xs font-semibold text-[#1C1916]">Teléfono</span>
        <input name="phone" type="tel" autoComplete="tel" className={`${input} mt-1`} />
      </label>
      <label className="block">
        <span className="font-dm text-xs font-semibold text-[#1C1916]">Número de pedido (si lo tenés)</span>
        <input name="orderRef" className={`${input} mt-1`} placeholder="Ej: #a1b2c3d4" />
      </label>
      <label className="block">
        <span className="font-dm text-xs font-semibold text-[#1C1916]">Comentario</span>
        <textarea name="comment" rows={3} className={`${input} mt-1`} />
      </label>
      {/* Campo trampa para bots, invisible para personas */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {error && <p role="alert" className="font-dm text-xs text-[#C2532B]">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="w-full bg-[#1C1916] text-white font-dm font-semibold text-xs uppercase tracking-widest py-4 rounded-sm hover:bg-[#3A342E] disabled:opacity-50"
      >
        {sending ? "Enviando..." : "Quiero arrepentirme de mi compra"}
      </button>
    </form>
  );
}
