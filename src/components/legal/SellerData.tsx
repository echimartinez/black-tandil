import { SELLER, whatsappLink, mailLink } from "@/lib/seller";

// Muestra solo los datos que estén cargados en src/lib/seller.ts
export default function SellerData({ dark = false }: { dark?: boolean }) {
  const rows: [string, string][] = [
    ["Titular", SELLER.razonSocial],
    ["CUIT", SELLER.cuit],
    ["Domicilio", SELLER.domicilio],
    ["Email", SELLER.email],
    ["WhatsApp", SELLER.whatsapp],
    ["Atención", SELLER.horario],
  ].filter(([, v]) => v) as [string, string][];
  if (rows.length === 0) return null;
  return (
    <dl className={`font-dm text-xs grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 ${dark ? "text-muted" : "text-[#4A433C]"}`}>
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className={dark ? "text-[#666]" : "text-muted"}>{k}</dt>
          <dd>
            {k === "Email" && mailLink() ? (
              <a href={mailLink()!} className="underline hover:text-[#C2532B]">{v}</a>
            ) : k === "WhatsApp" && whatsappLink() ? (
              <a href={whatsappLink()!} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#C2532B]">{v}</a>
            ) : v}
          </dd>
        </div>
      ))}
    </dl>
  );
}
