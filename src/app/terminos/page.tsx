import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/legal/LegalPage";
import SellerData from "@/components/legal/SellerData";
import { DEFENSA_CONSUMIDOR } from "@/lib/seller";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Términos y condiciones de compra en somosblack.ar.",
  alternates: { canonical: "/terminos" },
};

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones" updated="diciembre 2026">
      <Section title="1. Quiénes somos">
        <p>
          somosblack.ar es la tienda online de BLACK, marca de ropa urbana de Tandil, Buenos Aires. Al
          comprar en el sitio aceptás estos términos. Datos del vendedor:
        </p>
        <SellerData />
      </Section>

      <Section title="2. Productos y precios">
        <p>
          Los precios están en pesos argentinos e incluyen IVA. El precio que vale es el que ves al
          finalizar la compra. Las fotos muestran el producto real; el color puede variar un poco según tu
          pantalla. Las ofertas valen mientras dure el stock indicado en cada producto.
        </p>
      </Section>

      <Section title="3. Cómo se compra">
        <p>
          Elegís producto y talle, lo sumás al carrito y pagás con Mercado Pago. El pedido se confirma
          cuando Mercado Pago aprueba el pago: ahí te llega el mail de confirmación. Si un producto se
          queda sin stock antes de que se apruebe el pago, te avisamos y te devolvemos el total.
        </p>
      </Section>

      <Section title="4. Medios de pago">
        <p>
          Los pagos se procesan con Mercado Pago (tarjetas de crédito y débito, dinero en cuenta y los
          demás medios que Mercado Pago ofrezca al momento de pagar). Las cuotas y sus costos son los que
          muestra Mercado Pago en el checkout. BLACK no guarda datos de tarjetas.
        </p>
      </Section>

      <Section title="5. Envíos">
        <p>
          Enviamos a todo el país con una tarifa fija según la zona (Tandil, Buenos Aires y CABA, resto del
          país). El costo y el plazo estimado los ves antes de pagar, y el plazo corre desde que se aprueba el
          pago. También podés retirar gratis en Tandil: te escribimos para coordinar.
        </p>
      </Section>

      <Section title="6. Cambios, devoluciones y arrepentimiento">
        <p>
          Tenés 10 días corridos desde que recibís el producto para arrepentirte de la compra, sin costo.
          Mirá cómo hacerlo en{" "}
          <Link href="/cambios-y-devoluciones" className="underline">Cambios y devoluciones</Link> o
          directamente en el <Link href="/arrepentimiento" className="underline font-semibold">Botón de arrepentimiento</Link>.
        </p>
      </Section>

      <Section title="7. Tu cuenta">
        <p>
          Podés comprar sin cuenta. Si te registrás, cuidá tu contraseña: sos responsable de lo que se haga
          con tu cuenta. Tus datos se tratan según la <Link href="/privacidad" className="underline">Política de privacidad</Link>.
        </p>
      </Section>

      <Section title="8. Reclamos y Defensa del Consumidor">
        <p>
          Ante cualquier problema escribinos primero: lo queremos resolver. Si no quedás conforme, podés
          reclamar ante la{" "}
          <a href={DEFENSA_CONSUMIDOR.nacional} className="underline" target="_blank" rel="noopener noreferrer">
            Dirección Nacional de Defensa del Consumidor
          </a>{" "}
          o ante la{" "}
          <a href={DEFENSA_CONSUMIDOR.provincia} className="underline" target="_blank" rel="noopener noreferrer">
            Defensa del Consumidor de la Provincia de Buenos Aires
          </a>
          . Rigen las leyes de la República Argentina.
        </p>
      </Section>
    </LegalPage>
  );
}
