import Link from "next/link";
import { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="w-full max-w-2xl mx-auto px-5 pt-8 pb-24">
      <nav aria-label="Breadcrumb" className="font-dm text-xs text-[#888] mb-4">
        <Link href="/" className="hover:text-[#111]">Inicio</Link> <span aria-hidden="true">›</span> {title}
      </nav>
      <h1 className="font-bebas text-5xl leading-none tracking-tight text-[#111]">{title}</h1>
      <p className="font-dm text-xs text-[#888] mt-2">Última actualización: {updated}</p>
      <div className="legal-body font-dm text-sm text-[#444] leading-relaxed mt-8 space-y-6">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-dm font-bold text-base text-[#111]">{title}</h2>
      {children}
    </section>
  );
}
