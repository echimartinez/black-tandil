import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/legal/LegalPage";
import SellerData from "@/components/legal/SellerData";
import { SELLER, whatsappLink } from "@/lib/seller";

export const metadata: Metadata = {
  title: "Cambios y devoluciones",
  description: "Cómo cambiar un talle o devolver una compra en BLACK. 10 días corridos para arrepentirte, sin vueltas.",
  alternates: { canonical: "/cambios-y-devoluciones" },
};

export default function CambiosPage() {
  return (
    <LegalPage title="Cambios y devoluciones" updated="diciembre 2026">
      <Section title="Cambios de talle o modelo">
        <p>
          ¿No te quedó como esperabas? Lo cambiamos. Tenés <strong>{SELLER.diasCambio} días corridos</strong> desde que
          recibís el pedido para pedir el cambio, con la prenda sin uso, sin lavar y con sus etiquetas.
        </p>
        <p>
          {whatsappLink() ? (
            <a href={whatsappLink("¡Hola BLACK! Quiero cambiar un producto de mi pedido #")!} target="_blank" rel="noopener noreferrer" className="underline font-semibold text-[#1C1916]">
              Escribinos por WhatsApp
            </a>
          ) : "Escribinos"}{" "}
          con tu número de pedido y te decimos cómo seguir. El cambio queda sujeto al stock
          del talle o modelo que elijas.
        </p>
      </Section>

      <Section title="Derecho de arrepentimiento (10 días)">
        <p>
          Por ser una compra a distancia, podés arrepentirte y devolver el producto dentro de los{" "}
          <strong>10 días corridos</strong> desde que lo recibís (art. 34 de la Ley 24.240 y art. 1110 del
          Código Civil y Comercial). No tenés que dar explicaciones y no pagás nada por hacerlo: el envío
          de vuelta corre por nuestra cuenta.
        </p>
        <p>
          Lo pedís desde el{" "}
          <Link href="/arrepentimiento" className="underline font-semibold text-[#1C1916]">Botón de arrepentimiento</Link>,
          sin registrarte. Te mandamos un código de solicitud en el momento (y siempre dentro de las 24 h)
          y te devolvemos el dinero por el mismo medio de pago cuando recibimos el producto.
        </p>
      </Section>

      <Section title="Productos fallados">
        <p>
          Si te llegó algo con una falla, avisanos con una foto y lo resolvemos: cambio por uno igual o
          devolución del dinero, a tu elección, con el envío a nuestro cargo (garantía legal, art. 11 de
          la Ley 24.240).
        </p>
      </Section>

      <Section title="Contacto">
        <SellerData />
        <p>
          También por Instagram:{" "}
          <a href="https://instagram.com/somosblack.ar" className="underline" target="_blank" rel="noopener noreferrer">@somosblack.ar</a>.
        </p>
      </Section>
    </LegalPage>
  );
}
