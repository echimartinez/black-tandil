// Datos del vendedor que exige la normativa de Defensa del Consumidor para
// ventas a distancia. COMPLETAR antes de publicar: lo que quede vacío no se
// muestra en la web.
export const SELLER = {
  marca: "BLACK",
  razonSocial: "", // Nombre y apellido o razón social, como figura en ARCA
  cuit: "", // 20-12345678-9
  domicilio: "", // Domicilio legal / comercial (calle, número, Tandil, Buenos Aires)
  email: "somosblack01@gmail.com", // Mail de atención al cliente
  whatsapp: "+54 9 249 420-8283", // Ej: +54 9 249 123-4567
  // Días para pedir un cambio de talle/modelo (política propia, la ley no la fija).
  // Hoy la ficha dice 10; ampliarlo a 30 suele bajar el miedo a comprar talle.
  diasCambio: 10,
  horario: "Lunes a viernes de 10 a 18 h",
  instagram: "somosblack.ar",
  sitio: process.env.NEXT_PUBLIC_SITE_URL ?? "https://somosblack.ar",
};

export const DEFENSA_CONSUMIDOR = {
  nacional: "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario",
  provincia: "https://www.gba.gob.ar/consumidor",
};

// Link de WhatsApp (wa.me) con un mensaje ya escrito. Devuelve null si
// todavía no se cargó el número, así los botones no se muestran.
export function whatsappLink(text?: string): string | null {
  const digits = SELLER.whatsapp.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function mailLink(subject?: string): string | null {
  if (!SELLER.email) return null;
  return subject ? `mailto:${SELLER.email}?subject=${encodeURIComponent(subject)}` : `mailto:${SELLER.email}`;
}
