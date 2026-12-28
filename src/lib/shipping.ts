// Envíos: tarifa fija por zona + retiro gratis en Tandil.
// Los precios se cobran tal cual en Mercado Pago, así que REVISALOS antes de
// publicar. Referencia: Correo Argentino (MiCorreo Clásico) a domicilio,
// paquete de hasta 1 kg, nov-2026: $10.227 a $11.221 según zona.
// La zona la calcula siempre el servidor con la provincia y la
// ciudad: el navegador solo dice "retiro" o "envío" y la dirección.

export type ShippingZone = "retiro" | "tandil" | "bsas" | "pais";

export interface ZoneInfo {
  label: string;
  cost: number;
  eta: string;
}

export const SHIPPING_ZONES: Record<ShippingZone, ZoneInfo> = {
  retiro: { label: "Retiro en Tandil", cost: 0, eta: "Coordinamos día y hora por WhatsApp" },
  tandil: { label: "Envío en Tandil", cost: 2500, eta: "24 a 48 h hábiles" }, // lo llevás vos o un cadete,
  bsas: { label: "Envío a Buenos Aires y CABA", cost: 10500, eta: "3 a 6 días hábiles" },
  pais: { label: "Envío al resto del país", cost: 11500, eta: "4 a 8 días hábiles" },
};

// Dónde se retira. Si queda vacío, la web dice que lo coordinamos por WhatsApp.
export const PICKUP_POINT = "";

// Envío gratis desde este monto de productos (0 = desactivado).
export const FREE_SHIPPING_FROM = 0;

export const PROVINCES = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes",
  "Entre Ríos", "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones",
  "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz", "Santa Fe",
  "Santiago del Estero", "Tierra del Fuego", "Tucumán",
] as const;

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export function zoneFor(method: "retiro" | "envio", province: string, city: string): ShippingZone {
  if (method === "retiro") return "retiro";
  const p = norm(province);
  if (p === "buenos aires" && /^tandil\b|gardey|vela|de la canal|azucena|fulton|iraola/.test(norm(city))) {
    return "tandil";
  }
  if (p === "buenos aires" || p === "caba") return "bsas";
  return "pais";
}

export function shippingCost(zone: ShippingZone, subtotal: number): number {
  if (zone === "retiro") return 0;
  if (FREE_SHIPPING_FROM > 0 && subtotal >= FREE_SHIPPING_FROM) return 0;
  return SHIPPING_ZONES[zone].cost;
}

export interface CheckoutCustomer {
  name: string;
  email: string;
  phone: string;
}

export interface CheckoutShipping {
  method: "retiro" | "envio";
  street?: string;
  number?: string;
  floor?: string;
  city?: string;
  province?: string;
  zip?: string;
  notes?: string;
}

export class ShippingError extends Error {}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Valida y limpia lo que manda el formulario. Tira ShippingError con un
// mensaje para mostrarle al cliente.
export function parseCheckoutDetails(rawCustomer: unknown, rawShipping: unknown) {
  const c = (rawCustomer ?? {}) as Record<string, unknown>;
  const s = (rawShipping ?? {}) as Record<string, unknown>;

  const customer: CheckoutCustomer = {
    name: str(c.name, 80),
    email: str(c.email, 120).toLowerCase(),
    phone: str(c.phone, 30),
  };
  if (customer.name.length < 2) throw new ShippingError("Poné tu nombre y apellido.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) throw new ShippingError("Revisá el mail.");
  if (customer.phone.replace(/\D/g, "").length < 8) throw new ShippingError("Revisá el teléfono (con característica).");

  const method = s.method === "retiro" ? "retiro" : s.method === "envio" ? "envio" : null;
  if (!method) throw new ShippingError("Elegí si retirás o te lo mandamos.");

  if (method === "retiro") {
    return { customer, shipping: { method } as CheckoutShipping, zone: "retiro" as ShippingZone };
  }

  const shipping: CheckoutShipping = {
    method,
    street: str(s.street, 100),
    number: str(s.number, 10),
    floor: str(s.floor, 20),
    city: str(s.city, 60),
    province: str(s.province, 40),
    zip: str(s.zip, 10),
    notes: str(s.notes, 200),
  };
  if (!shipping.street) throw new ShippingError("Falta la calle.");
  if (!shipping.number) throw new ShippingError("Falta la altura (o poné S/N).");
  if (!shipping.city) throw new ShippingError("Falta la ciudad.");
  if (!(PROVINCES as readonly string[]).includes(shipping.province!)) throw new ShippingError("Elegí la provincia.");
  if (!/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(shipping.zip!)) throw new ShippingError("Revisá el código postal (ej: 7000).");

  return { customer, shipping, zone: zoneFor(method, shipping.province!, shipping.city!) };
}

export function formatAddress(s: CheckoutShipping | undefined | null): string {
  if (!s || s.method === "retiro") return "Retiro en Tandil";
  return [
    `${s.street} ${s.number}${s.floor ? `, ${s.floor}` : ""}`,
    `${s.city} (${s.zip}), ${s.province}`,
  ].join(" · ");
}
