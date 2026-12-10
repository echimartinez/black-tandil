import { Payment } from 'mercadopago';
import client from '@/lib/mercadopago';
import dbConnect from '@/lib/mongodb';
import Order from '@/model/Order';
import Product from '@/model/Product';
import User from '@/model/User';
import { sendOrderConfirmation, sendNewOrderAdmin } from '@/lib/email';

type MPStatus = string | undefined;

export interface FulfillResult {
  status: MPStatus;
  externalReference?: string;
}

interface OrderItem {
  productId?: unknown;
  name: string;
  size: string;
  quantity: number;
}

// Descuenta stock con un $inc atómico (sin leer-modificar-guardar, así dos
// pagos simultáneos no se pisan). Usa el id del producto; las órdenes viejas
// que no lo tienen caen al nombre como antes.
async function decreaseStock(items: OrderItem[]) {
  for (const item of items) {
    try {
      const sizePath = `stockBySize.${item.size}`;
      // Solo descontamos si ese talle tiene stock cargado (si no, crearíamos
      // un talle en 0 y el producto pasaría a "sin stock").
      const filter = item.productId
        ? { _id: item.productId, [sizePath]: { $exists: true } }
        : { name: item.name, [sizePath]: { $exists: true } };
      const updated = await Product.findOneAndUpdate(
        filter,
        { $inc: { [sizePath]: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        console.warn(`⚠️ Sin stock cargado para descontar: ${item.name} talle ${item.size}`);
        continue;
      }
      // Nunca dejamos stock negativo (si se vendió de más, queda en 0)
      const current = updated.stockBySize?.get(item.size) ?? 0;
      if (current < 0) {
        await Product.updateOne({ _id: updated._id }, { $set: { [`stockBySize.${item.size}`]: 0 } });
      }
      console.log(`📦 Stock ${item.name} talle ${item.size}: ${Math.max(0, current)}`);
    } catch (err: any) {
      console.error(`❌ Error al descontar stock de ${item.name}:`, err.message);
    }
  }
}

/**
 * Verifica un pago contra MercadoPago y, si está aprobado, marca la orden como
 * pagada, descuenta stock y manda los mails. Es idempotente: lo pueden llamar
 * el webhook (varias veces, MP reintenta) y la página /success, y el stock y los
 * mails se procesan una sola vez, porque solo el primero que logra pasar la
 * orden de "no pagada" a "pagada" hace el resto.
 */
export async function processPayment(
  paymentId: string,
  expectedReference?: string
): Promise<FulfillResult> {
  await dbConnect();

  const payment = new Payment(client);
  const paymentData = await payment.get({ id: paymentId });
  const status = paymentData.status;
  const externalReference = paymentData.external_reference ?? undefined;

  if (expectedReference && externalReference !== expectedReference) {
    throw new Error('La referencia del pago no coincide con la orden.');
  }
  if (!externalReference) return { status };

  if (status === 'rejected' || status === 'cancelled') {
    await Order.updateOne(
      { external_reference: externalReference, status: 'pending' },
      { status: 'rejected', payment_id: String(paymentId) }
    );
    return { status, externalReference };
  }

  if (status !== 'approved') return { status, externalReference };

  const order = await Order.findOne({ external_reference: externalReference });
  if (!order) {
    console.warn(`⚠️ No se encontró la orden ${externalReference}.`);
    return { status, externalReference };
  }

  // El monto cobrado tiene que cubrir el total de la orden
  const paid = Number(paymentData.transaction_amount ?? 0);
  if (paid + 0.01 < order.amount) {
    console.error(`❌ Pago ${paymentId} por $${paid} no cubre la orden ${externalReference} ($${order.amount}).`);
    return { status: 'amount_mismatch', externalReference };
  }

  // Paso atómico: solo una llamada consigue esto
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, fulfilledAt: null, status: { $ne: 'approved' } },
    { status: 'approved', payment_id: String(paymentId), fulfilledAt: new Date() },
    { new: true }
  );

  if (!claimed) {
    // Ya la procesó otra llamada (o un admin la marcó a mano): no repetimos nada
    return { status, externalReference };
  }

  console.log(`✅ Orden ${externalReference} marcada como PAGADA.`);

  if (claimed.items?.length > 0) {
    await decreaseStock(claimed.items);
  }

  let userEmail: string | undefined;
  let userName: string | undefined;
  if (claimed.userId) {
    const user = await User.findById(claimed.userId).select('name email');
    if (user) {
      userEmail = user.email;
      userName = user.name;
    }
  }
  // Compras sin cuenta: el mail que dejó en el checkout, o el de MercadoPago
  if (!userEmail && claimed.customer?.email) {
    userEmail = claimed.customer.email;
  }
  if (!userName && claimed.customer?.name) {
    userName = claimed.customer.name;
  }
  if (!userEmail && paymentData.payer?.email) {
    userEmail = paymentData.payer.email;
  }

  const orderData = {
    title: claimed.title,
    amount: claimed.amount,
    external_reference: claimed.external_reference,
    userName,
    userEmail,
    phone: claimed.customer?.phone,
    shippingCost: claimed.shippingCost ?? 0,
    shipping: claimed.shipping?.method ? {
      method: claimed.shipping.method,
      label: claimed.shipping.label,
      street: claimed.shipping.street,
      number: claimed.shipping.number,
      floor: claimed.shipping.floor,
      city: claimed.shipping.city,
      province: claimed.shipping.province,
      zip: claimed.shipping.zip,
      notes: claimed.shipping.notes,
    } : undefined,
  };

  await Promise.allSettled([
    userEmail ? sendOrderConfirmation({ to: userEmail, order: orderData }) : Promise.resolve(),
    sendNewOrderAdmin({ order: orderData }),
  ]);

  return { status, externalReference };
}
