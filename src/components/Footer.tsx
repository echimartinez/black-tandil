import Link from "next/link";
import SellerData from "@/components/legal/SellerData";
import { DEFENSA_CONSUMIDOR } from "@/lib/seller";

const LINKS = [
  { href: "/tienda", label: "Tienda" },
  { href: "/cambios-y-devoluciones", label: "Cambios y devoluciones" },
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Política de privacidad" },
];

export default function Footer() {
  return (
    <footer className="bg-[#1C1916] text-white mt-12 pb-20 md:pb-0">
      <div className="w-full max-w-6xl mx-auto px-4 py-8">
        <p className="font-logo text-3xl mb-1">SOMOSBLACK.AR</p>
        <p className="font-dm text-xs text-white/60 tracking-wide">
          Ropa urbana de Tandil · Envíos a todo el país ·{" "}
          <a href="https://instagram.com/somosblack.ar" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
            @somosblack.ar
          </a>
        </p>

        <Link
          href="/arrepentimiento"
          className="mt-6 inline-flex items-center justify-center border border-white text-white font-dm font-bold text-[11px] uppercase tracking-widest px-5 py-3 rounded-sm hover:bg-white hover:text-[#1C1916] transition-colors"
        >
          Botón de arrepentimiento
        </Link>

        <nav aria-label="Información legal" className="mt-6 grid grid-cols-2 gap-y-2 gap-x-4 md:flex md:gap-6">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} className="font-dm text-xs text-[#AAA] hover:text-white transition-colors">
              {l.label}
            </Link>
          ))}
          <a href={DEFENSA_CONSUMIDOR.nacional} target="_blank" rel="noopener noreferrer" className="font-dm text-xs text-[#AAA] hover:text-white transition-colors">
            Defensa del Consumidor
          </a>
        </nav>

        <div className="mt-6">
          <SellerData dark />
        </div>

        <div className="border-t border-[#3A342E] mt-6 pt-4 text-xs text-[#777] font-dm">
          © {new Date().getFullYear()} BLACK. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
