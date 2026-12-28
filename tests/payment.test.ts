import { describe, it, expect, beforeEach } from 'vitest';
import { db, mp, reset, sent } from './mocks';
import { processPayment } from '@/lib/orders';

const PID = '6ab3153cdbb7ab7fb24d87d7';

beforeEach(() => {
  reset();
  db.products.push({ _id: PID, name: 'Camisaco', stockBySize: new Map([['S', 2]]) });
  db.orders.push({
    _id: 'o1', external_reference: 'pago_1', amount: 45000, status: 'pending', fulfilledAt: null,
    title: 'Camisaco (S)', items: [{ productId: PID, name: 'Camisaco', size: 'S', quantity: 1, price: 45000 }],
  });
});

const approved = (extra = {}) => ({
  status: 'approved', external_reference: 'pago_1', transaction_amount: 45000,
  payer: { email: 'comprador@test.com' }, ...extra,
});

describe('processPayment (webhook y /success)', () => {
  it('pago aprobado: marca la orden, descuenta stock y manda los mails', async () => {
    mp.payment = approved();
    const r = await processPayment('123');
    expect(r.status).toBe('approved');
    expect(db.orders[0].status).toBe('approved');
    expect(db.products[0].stockBySize.get('S')).toBe(1);
    expect(sent).toEqual(['cliente:comprador@test.com', 'admin']);
  });

  it('es idempotente: si MP reintenta, no descuenta stock ni manda mails dos veces', async () => {
    mp.payment = approved();
    await processPayment('123');
    await processPayment('123');
    await processPayment('123', 'pago_1');
    expect(db.products[0].stockBySize.get('S')).toBe(1);
    expect(sent).toHaveLength(2);
  });

  it('no aprueba si el monto pagado no cubre la orden', async () => {
    mp.payment = approved({ transaction_amount: 100 });
    const r = await processPayment('123');
    expect(r.status).toBe('amount_mismatch');
    expect(db.orders[0].status).toBe('pending');
    expect(sent).toHaveLength(0);
  });

  it('pago rechazado: la orden queda rechazada y el stock intacto', async () => {
    mp.payment = { status: 'rejected', external_reference: 'pago_1' };
    await processPayment('123');
    expect(db.orders[0].status).toBe('rejected');
    expect(db.products[0].stockBySize.get('S')).toBe(2);
  });

  it('pago pendiente (ej. efectivo): no toca nada', async () => {
    mp.payment = { status: 'in_process', external_reference: 'pago_1' };
    const r = await processPayment('123');
    expect(r.status).toBe('in_process');
    expect(db.orders[0].status).toBe('pending');
  });

  it('desde /success, rechaza un payment_id de otra orden', async () => {
    mp.payment = approved({ external_reference: 'pago_OTRA' });
    await expect(processPayment('123', 'pago_1')).rejects.toThrow(/no coincide/);
  });

  it('nunca deja stock negativo si se vendió de más', async () => {
    db.products[0].stockBySize.set('S', 0);
    mp.payment = approved();
    await processPayment('123');
    expect(db.products[0].stockBySize.get('S')).toBe(0);
  });

  it('con envío: exige el total con envío y le escribe al mail que dejó en el checkout', async () => {
    Object.assign(db.orders[0], {
      amount: 52500, shippingCost: 7500,
      customer: { name: 'Juana', email: 'juana@example.com', phone: '249 412-3456' },
      shipping: { method: 'envio', label: 'Envío a Buenos Aires y CABA', street: 'Pinto', number: '650', city: 'Azul', province: 'Buenos Aires', zip: '7300' },
    });
    mp.payment = approved({ transaction_amount: 45000 });
    expect((await processPayment('123')).status).toBe('amount_mismatch');
    mp.payment = approved({ transaction_amount: 52500 });
    expect((await processPayment('123')).status).toBe('approved');
    expect(sent).toEqual(['cliente:juana@example.com', 'admin']);
  });
});
