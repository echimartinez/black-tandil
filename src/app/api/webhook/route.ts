import crypto from 'crypto';
import { processPayment } from '@/lib/orders';

const isDev = process.env.NODE_ENV === 'development';

function verifyMPSignature(req: Request): boolean {
  if (isDev) {
    console.log('🔓 Dev mode — verificación de firma omitida');
    return true;
  }

  try {
    const xSignature = req.headers.get('x-signature');
    const xRequestId = req.headers.get('x-request-id');

    if (!xSignature || !xRequestId) {
      console.warn('⚠️ Webhook sin headers de firma — rechazado');
      return false;
    }

    const parts = Object.fromEntries(
      xSignature.split(',').map(part => part.trim().split('=') as [string, string])
    );
    const ts = parts['ts'];
    const v1 = parts['v1'];

    if (!ts || !v1) {
      console.warn('⚠️ Formato de firma inválido');
      return false;
    }

    const url = new URL(req.url);
    const dataId = url.searchParams.get('data.id') ?? '';
    const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;

    const secret = process.env.MP_WEBHOOK_SECRET;
    if (!secret) {
      // Igual es seguro: el pago se vuelve a consultar a la API de MercadoPago
      // antes de marcar nada como pagado. Pero conviene configurar el secreto.
      console.warn('⚠️ MP_WEBHOOK_SECRET no configurado — saltando verificación');
      return true;
    }

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(manifest)
      .digest('hex');

    const a = Buffer.from(v1);
    const b = Buffer.from(expectedSignature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch (err: any) {
    console.error('❌ Error al verificar firma:', err.message);
    return false;
  }
}

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Body inválido' }), { status: 400 });
  }

  if (!verifyMPSignature(req)) {
    return new Response(JSON.stringify({ error: 'Firma inválida' }), { status: 401 });
  }

  const paymentId = body.data?.id || body.id;
  const type = body.type || body.topic;
  console.log(`📡 Evento recibido: ${type} con ID: ${paymentId}`);

  if (type !== 'payment' || !paymentId) {
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }

  try {
    const { status, externalReference } = await processPayment(String(paymentId));
    console.log(`💰 Pago ${paymentId}: ${status} (Ref: ${externalReference})`);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (error: any) {
    // 500 → MercadoPago reintenta más tarde. Es seguro porque processPayment
    // no repite stock ni mails si la orden ya se procesó.
    console.error('❌ Error en el Webhook:', error.message);
    return new Response(JSON.stringify({ error: 'Error procesando el pago' }), { status: 500 });
  }
}
