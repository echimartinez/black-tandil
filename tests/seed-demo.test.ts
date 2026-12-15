import { describe, it, expect } from 'vitest';
import { DEMO_PRODUCTS } from '../scripts/seed-demo.mjs';
import { isRealSale, matchesCategory } from '@/lib/categories';

type Demo = {
  name: string; price: number; originalPrice?: number; sale?: boolean; image: string;
  category: string; description: string; sizes: string[]; stockBySize: Record<string, number>;
};
const products = DEMO_PRODUCTS as Demo[];

describe('productos de muestra', () => {
  it('trae varios productos, con nombres únicos', () => {
    expect(products.length).toBeGreaterThanOrEqual(8);
    expect(new Set(products.map(p => p.name)).size).toBe(products.length);
  });

  it('usa solo fotos de la carpeta demo/ de Cloudinary', () => {
    for (const p of products) expect(p.image).toMatch(/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.*\/demo\/[a-z-]+\.jpg$/);
  });

  it('tiene stock cargado para cada talle que ofrece', () => {
    for (const p of products) {
      expect(Object.keys(p.stockBySize).sort()).toEqual([...p.sizes].sort());
      expect(Object.values(p.stockBySize).some(n => n > 0)).toBe(true);
    }
  });

  it('las ofertas muestran precio tachado real', () => {
    const sale = products.filter(p => p.sale);
    expect(sale.length).toBeGreaterThan(0);
    for (const p of sale) expect(isRealSale(p)).toBe(true);
  });

  it('cada producto cae en una de las categorías de la tienda', () => {
    const slugs = ['remeras', 'buzos', 'camisacos', 'pantalones'];
    for (const p of products) expect(p.category).toMatch(/^Hombre \/ /);
    for (const p of products) expect(slugs.some(s => matchesCategory(p.category, s))).toBe(true);
  });

  it('los textos no prometen lo que el checkout no cumple', () => {
    for (const p of products) expect(p.description).not.toMatch(/premium|cuotas|lo mejor para vos|% ?off/i);
  });
});
