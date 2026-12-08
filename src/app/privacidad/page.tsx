import type { Metadata } from "next";
import { LegalPage, Section } from "@/components/legal/LegalPage";
import SellerData from "@/components/legal/SellerData";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos guarda somosblack.ar, para qué los usa y cómo pedir que los borremos.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" updated="diciembre 2026">
      <Section title="Qué datos guardamos">
        <ul className="list-disc pl-5 space-y-1">
          <li>Los que cargás al crear tu cuenta: nombre, email y contraseña (guardada cifrada).</li>
          <li>Los de tus pedidos: productos, talles, montos y los datos de envío y contacto que nos des.</li>
          <li>Si entrás con Google, tu nombre, email y foto de perfil.</li>
          <li>Datos de navegación anónimos con Google Analytics, para saber qué funciona en la tienda.</li>
        </ul>
        <p>No guardamos datos de tarjetas: el pago lo procesa Mercado Pago.</p>
      </Section>

      <Section title="Para qué los usamos">
        <p>
          Para procesar y enviar tus pedidos, avisarte el estado de tu compra, atender cambios y reclamos,
          y mejorar la tienda. Solo te mandamos novedades si nos lo pedís, y podés darte de baja cuando
          quieras.
        </p>
      </Section>

      <Section title="Con quién los compartimos">
        <p>
          Solo con quienes necesitamos para venderte: Mercado Pago (pagos), la empresa de envíos (tu
          nombre, dirección y teléfono), el servicio de mails y el hosting del sitio. No vendemos tus datos.
        </p>
      </Section>

      <Section title="Tus derechos">
        <p>
          Podés pedir ver, corregir o borrar tus datos en cualquier momento escribiéndonos. Respondemos
          dentro de los plazos de la Ley 25.326 de Protección de Datos Personales.
        </p>
        <p className="text-xs text-[#888]">
          La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la Ley
          N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes
          resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de
          protección de datos personales.
        </p>
      </Section>

      <Section title="Contacto">
        <SellerData />
      </Section>
    </LegalPage>
  );
}
