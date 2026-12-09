import Link from "next/link";
import { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="w-full max-w-2xl mx-auto px-5 pt-8 pb-24">
      <nav aria-label="Breadcrumb" className="font-dm text-xs text-muted mb-4">
        <Link href="/" className="hover:text-[#1C1916]">Inicio</Link> <span aria-hidden="true">›</span> {title}
      </nav>
      <h1 className="font-bebas text-5xl leading-none tracking-tight text-[#1C1916]">{title}</h1>
      <p className="font-dm text-xs text-muted mt-2">Última actualización: {updated}</p>
      <div className="legal-body font-dm text-sm text-[#4A433C] leading-relaxed mt-8 space-y-6">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-dm font-bold text-base text-[#1C1916]">{title}</h2>
      {children}
    </section>
  );
}
