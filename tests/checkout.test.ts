import { describe, it, expect, beforeEach } from 'vitest';
import { db, mp, reset } from './mocks';
import { POST } from '@/app/api/checkout/route';

const ID = '6ab3153cdbb7ab7fb24d87d7';

function req(items: unknown) {
  return new Request('https://test.local/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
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
});
