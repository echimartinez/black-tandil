import { processPayment } from '@/lib/orders';
import dbConnect from '@/lib/mongodb';
import Order from '@/model/Order';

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

    // Para medir la venta en Analytics devolvemos el monto y los productos
    // (solo si el pago está aprobado; nada de datos personales).
    if (status === 'approved') {
      await dbConnect();
      const order = await Order.findOne({ external_reference: String(external_reference) })
        .select('amount items.productId items.name items.size items.quantity items.price')
        .lean<{ amount: number; items?: { productId?: unknown; name: string; size: string; quantity: number; price: number }[] }>();
      if (order) {
        return Response.json({
          status,
          order: {
            id: String(external_reference),
            amount: order.amount,
            items: (order.items ?? []).map(i => ({
              item_id: String(i.productId ?? ''),
              item_name: i.name,
              item_variant: i.size,
              price: i.price,
              quantity: i.quantity,
            })),
          },
        });
      }
    }
    return new Response(JSON.stringify({ status }), { status: 200 });
  } catch (error: any) {
    console.error('❌ Error en confirm:', error.message);
    return new Response(JSON.stringify({ error: 'Error interno.' }), { status: 500 });
  }
}
