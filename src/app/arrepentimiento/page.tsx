import type { Metadata } from "next";
import { LegalPage, Section } from "@/components/legal/LegalPage";
import ArrepentimientoForm from "./ArrepentimientoForm";

export const metadata: Metadata = {
  title: "Botón de arrepentimiento",
  description: "Arrepentite de tu compra en BLACK dentro de los 10 días corridos, sin costo y sin registrarte.",
  alternates: { canonical: "/arrepentimiento" },
};

export default function ArrepentimientoPage() {
  return (
    <LegalPage title="Botón de arrepentimiento" updated="diciembre 2026">
      <p>
        Tenés <strong>10 días corridos</strong> desde que recibiste tu compra para arrepentirte, sin dar
        explicaciones y sin costo. No hace falta tener cuenta. Completá el formulario y te damos el código
        de tu solicitud al toque.
      </p>
      <ArrepentimientoForm />
      <Section title="¿Qué pasa después?">
        <ol className="list-decimal pl-5 space-y-1">
          <li>Te llega el código por mail.</li>
          <li>Te escribimos para coordinar el retiro o el envío de vuelta (lo pagamos nosotros).</li>
          <li>Cuando recibimos el producto, te devolvemos el dinero por el mismo medio de pago.</li>
        </ol>
      </Section>
    </LegalPage>
  );
}
