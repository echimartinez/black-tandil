import { processPayment } from '@/lib/orders';

// Este endpoint lo llama la página /success apenas carga.
// MercadoPago redirige al usuario a /success?payment_id=XXX&external_reference=YYY&status=approved
// Verificamos el pago contra la API de MP y procesamos la orden (stock + mails)
// con la misma función que el webhook. Si el webhook ya llegó, no se repite nada.
// Esto cubre el caso de localhost, donde el webhook no llega.

export async function POST(req: Request) {
  try {
    const { payment_id, external_reference } = await req.json();

    if (!payment_id || !external_reference) {
      return new Response(JSON.stringify({ error: 'Faltan parámetros.' }), { status: 400 });
    }

    const { status } = await processPayment(String(payment_id), String(external_reference));
    return new Response(JSON.stringify({ status }), { status: 200 });
  } catch (error: any) {
    console.error('❌ Error en confirm:', error.message);
    return new Response(JSON.stringify({ error: 'Error interno.' }), { status: 500 });
  }
}
