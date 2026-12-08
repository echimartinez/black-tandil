import { describe, it, expect, beforeEach, vi } from 'vitest';
import crypto from 'crypto';
import { db, mp, reset } from './mocks';
import { POST } from '@/app/api/webhook/route';

const SECRET = 'secreto-de-prueba';

function signed(id: string, secret = SECRET) {
  const ts = '1700000000';
  const requestId = 'req-1';
  const v1 = crypto.createHmac('sha256', secret).update(`id:${id};request-id:${requestId};ts:${ts};`).digest('hex');
  return new Request(`https://test.local/api/webhook?data.id=${id}&type=payment`, {
    method: 'POST',
    headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId },
    body: JSON.stringify({ type: 'payment', data: { id } }),
  });
}

beforeEach(() => {
  reset();
  vi.stubEnv('MP_WEBHOOK_SECRET', SECRET);
  db.orders.push({ _id: 'o1', external_reference: 'pago_1', amount: 10, status: 'pending', fulfilledAt: null, items: [] });
  mp.payment = { status: 'approved', external_reference: 'pago_1', transaction_amount: 10 };
});

describe('POST /api/webhook', () => {
  it('acepta una notificación firmada por Mercado Pago', async () => {
    const res = await POST(signed('999'));
    expect(res.status).toBe(200);
    expect(db.orders[0].status).toBe('approved');
  });

  it('rechaza una firma falsa (401) y no toca la orden', async () => {
    const res = await POST(signed('999', 'otro-secreto'));
    expect(res.status).toBe(401);
    expect(db.orders[0].status).toBe('pending');
  });

  it('rechaza notificaciones sin firma', async () => {
    const res = await POST(new Request('https://test.local/api/webhook', {
      method: 'POST', body: JSON.stringify({ type: 'payment', data: { id: '1' } }),
    }));
    expect(res.status).toBe(401);
  });
});
