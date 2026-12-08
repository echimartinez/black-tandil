import { describe, it, expect, beforeEach } from 'vitest';
import { db, mp, reset } from './mocks';
import { POST } from '@/app/api/checkout/route';

const ID = '6ab3153cdbb7ab7fb24d87d7';

const CUSTOMER = { name: 'Juana Pérez', email: 'juana@example.com', phone: '249 412-3456' };
const RETIRO = { method: 'retiro' };
const envio = (city: string, province: string) => ({
  method: 'envio', street: 'Pinto', number: '650', city, province, zip: '7000',
});

function req(items: unknown, shipping: unknown = RETIRO, customer: unknown = CUSTOMER) {
  return new Request('https://test.local/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, customer, shipping }),
  });
}

beforeEach(() => {
  reset();
  db.products.push({
    _id: ID, name: 'Camisaco', price: 45000, image: 'x.jpg', active: true,
    sizes: ['S', 'M'], stockBySize: { S: 2, M: 0 },
  });
});

describe('POST /api/checkout', () => {
  it('cobra el precio de la base aunque el carrito diga otro', async () => {
    const res = await POST(req([{ product: { _id: ID, price: 1 }, size: 'S', quantity: 2 }]));
    expect(res.status).toBe(200);
    expect((await res.json()).init_point).toContain('mercadopago');
    expect(mp.preferenceBody.items[0].unit_price).toBe(45000);
    expect(db.orders[0].amount).toBe(90000);
    expect(db.orders[0].status).toBe('pending');
  });

  it('manda las 3 URLs de vuelta y el webhook', async () => {
    await POST(req([{ product: { _id: ID }, size: 'S', quantity: 1 }]));
    expect(mp.preferenceBody.notification_url).toBe('https://test.local/api/webhook');
    expect(mp.preferenceBody.back_urls.failure).toBe('https://test.local/success');
    expect(mp.preferenceBody.external_reference).toBe(db.orders[0].external_reference);
  });

  it('no deja pagar un talle sin stock', async () => {
    const res = await POST(req([{ product: { _id: ID }, size: 'M', quantity: 1 }]));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/sin stock/);
    expect(db.orders).toHaveLength(0);
  });

  it('no deja pagar más unidades que el stock', async () => {
    const res = await POST(req([{ product: { _id: ID }, size: 'S', quantity: 3 }]));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/solo quedan 2/);
  });

  it('suma cantidades repetidas del mismo talle antes de validar stock', async () => {
    const res = await POST(req([
      { product: { _id: ID }, size: 'S', quantity: 2 },
      { product: { _id: ID }, size: 'S', quantity: 1 },
    ]));
    expect(res.status).toBe(409);
  });

  it('rechaza carrito vacío, talle inexistente y cantidades inválidas', async () => {
    expect((await POST(req([]))).status).toBe(400);
    expect((await POST(req([{ product: { _id: ID }, size: 'XL', quantity: 1 }]))).status).toBe(409);
    expect((await POST(req([{ product: { _id: ID }, size: 'S', quantity: 0 }]))).status).toBe(400);
    expect((await POST(req([{ product: { _id: ID }, size: 'S', quantity: 1.5 }]))).status).toBe(400);
    expect((await POST(req([{ product: { _id: 'no-es-un-id' }, size: 'S', quantity: 1 }]))).status).toBe(400);
  });

  it('rechaza productos desactivados', async () => {
    db.products[0].active = false;
    const res = await POST(req([{ product: { _id: ID }, size: 'S', quantity: 1 }]));
    expect(res.status).toBe(409);
  });

  it('retiro en Tandil: no suma envío y guarda los datos del cliente', async () => {
    const res = await POST(req([{ product: { _id: ID }, size: 'S', quantity: 1 }]));
    expect(res.status).toBe(200);
    expect(db.orders[0].amount).toBe(45000);
    expect(db.orders[0].shippingCost).toBe(0);
    expect(db.orders[0].shipping.zone).toBe('retiro');
    expect(db.orders[0].customer.email).toBe('juana@example.com');
    expect(mp.preferenceBody.items).toHaveLength(1);
    expect(mp.preferenceBody.payer.email).toBe('juana@example.com');
  });

  it('suma el envío por zona como ítem de MP y en el total de la orden', async () => {
    const casos: [string, string, string, number][] = [
      ['Tandil', 'Buenos Aires', 'tandil', 2500],
      ['Mar del Plata', 'Buenos Aires', 'bsas', 10500],
      ['Palermo', 'CABA', 'bsas', 10500],
      ['Córdoba', 'Córdoba', 'pais', 11500],
    ];
    for (const [city, province, zone, cost] of casos) {
      reset();
      db.products.push({ _id: ID, name: 'Camisaco', price: 45000, active: true, sizes: ['S'], stockBySize: { S: 5 } });
      const res = await POST(req([{ product: { _id: ID }, size: 'S', quantity: 1 }], envio(city, province)));
      expect(res.status).toBe(200);
      expect(db.orders[0].shipping.zone).toBe(zone);
      expect(db.orders[0].shippingCost).toBe(cost);
      expect(db.orders[0].amount).toBe(45000 + cost);
      const item = mp.preferenceBody.items.find((i: any) => i.id === 'envio');
      expect(item.unit_price).toBe(cost);
      const totalMP = mp.preferenceBody.items.reduce((s: number, i: any) => s + i.unit_price * i.quantity, 0);
      expect(totalMP).toBe(db.orders[0].amount);
    }
  });

  it('ignora un costo de envío que mande el navegador', async () => {
    await POST(req([{ product: { _id: ID }, size: 'S', quantity: 1 }], { ...envio('Rosario', 'Santa Fe'), cost: 0, zone: 'retiro' }));
    expect(db.orders[0].shippingCost).toBe(11500);
  });

  it('pide datos de contacto y dirección completos', async () => {
    const item = [{ product: { _id: ID }, size: 'S', quantity: 1 }];
    expect((await POST(req(item, RETIRO, { ...CUSTOMER, email: 'mal' }))).status).toBe(400);
    expect((await POST(req(item, RETIRO, { ...CUSTOMER, phone: '12' }))).status).toBe(400);
    expect((await POST(req(item, RETIRO, null))).status).toBe(400);
    expect((await POST(req(item, { method: 'envio' }))).status).toBe(400);
    expect((await POST(req(item, { ...envio('Tandil', 'Narnia') }))).status).toBe(400);
    expect((await POST(req(item, { ...envio('Tandil', 'Buenos Aires'), zip: 'abc' }))).status).toBe(400);
    expect((await POST(req(item, { method: 'drone' }))).status).toBe(400);
    expect(db.orders).toHaveLength(0);
  });
});
