import { describe, it, expect } from "vitest";
import { matchesCategory, isRealSale, withProducts } from "@/lib/categories";

const cats = [
  { slug: "hombre", subcategories: [
    { name: "Buzos", slug: "hombre/buzos" },
    { name: "Pantalones", slug: "hombre/pantalones" },
    { name: "Camisetas", slug: "camisetas" },
  ] },
  { slug: "mujer", subcategories: [{ name: "Remeras", slug: "mujer/remeras" }] },
];

describe("categorías del menú", () => {
  it("matchea por texto 'Categoría / Subcategoría'", () => {
    expect(matchesCategory("Hombre / Buzos", "hombre", "buzos")).toBe(true);
    expect(matchesCategory("Hombre / Buzos", "hombre", "pantalones")).toBe(false);
    expect(matchesCategory(undefined, "hombre")).toBe(false);
  });

  it("saca subcategorías y categorías sin productos", () => {
    const out = withProducts(cats, ["Hombre / Buzos"]);
    expect(out).toHaveLength(1);
    expect(out[0].subcategories.map(s => s.name)).toEqual(["Buzos"]);
  });

  it("sin productos el menú queda vacío", () => {
    expect(withProducts(cats, [])).toEqual([]);
  });
});

describe("ofertas", () => {
  it("solo con precio tachado mayor al precio", () => {
    expect(isRealSale({ sale: true, price: 1000 })).toBe(false);
    expect(isRealSale({ sale: true, price: 1000, originalPrice: null })).toBe(false);
    expect(isRealSale({ sale: true, price: 1000, originalPrice: 900 })).toBe(false);
    expect(isRealSale({ sale: false, price: 800, originalPrice: 1000 })).toBe(false);
    expect(isRealSale({ sale: true, price: 800, originalPrice: 1000 })).toBe(true);
  });
});
