import mongoose from "mongoose";
import { Preference } from "mercadopago";
import client from "../../../lib/mercadopago";
import dbConnect from "../../../lib/mongodb";
import Order from "../../../model/Order";
import Product from "../../../model/Product";
import { auth } from "@/auth";
import { parseCheckoutDetails, shippingCost, ShippingError, SHIPPING_ZONES } from "@/lib/shipping";

// Lo único que tomamos del navegador es QUÉ quiere comprar (id, talle, cantidad).
// Nombre, precio, imagen y stock salen siempre de la base: así nadie puede
// editar el carrito en localStorage y pagar menos.
interface RequestedItem {
  productId: string;
  size: string;
  quantity: number;
}

class CheckoutError extends Error {}

function parseRequestedItems(items: unknown): RequestedItem[] {
  if (!Array.isArray(items) || items.length === 0) {
    throw new CheckoutError("El carrito está vacío.");
  }
  if (items.length > 50) {
    throw new CheckoutError("El carrito tiene demasiados productos.");
  }

  const merged = new Map<string, RequestedItem>();
  items.forEach((raw: any, index) => {
    const productId = String(raw?.product?._id ?? raw?.product?.id ?? "");
    if (!mongoose.isValidObjectId(productId)) {
      throw new CheckoutError(`Producto ${index + 1}: ya no está disponible. Quitalo del carrito y volvé a agregarlo.`);
    }
    const size = typeof raw?.size === "string" ? raw.size.trim() : "";
    if (!size) throw new CheckoutError(`Producto ${index + 1}: talle inválido.`);
    const quantity = Number(raw?.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new CheckoutError(`Producto ${index + 1}: cantidad inválida.`);
    }

    // Si el mismo producto+talle viene dos veces, sumamos las cantidades
    const key = `${productId}::${size}`;
    const prev = merged.get(key);
    merged.set(key, { productId, size, quantity: (prev?.quantity ?? 0) + quantity });
  });

  return [...merged.values()];
}

export async function POST(req: Request) {
  try {
    await dbConnect();
    const session = await auth();
    const { items, customer: rawCustomer, shipping: rawShipping } = await req.json();

    let requested: RequestedItem[];
    let details: ReturnType<typeof parseCheckoutDetails>;
    try {
      requested = parseRequestedItems(items);
      details = parseCheckoutDetails(rawCustomer, rawShipping);
    } catch (e: any) {
      if (!(e instanceof CheckoutError || e instanceof ShippingError)) throw e;
      return new Response(JSON.stringify({ error: e.message }), { status: 400 });
    }

    const ids = [...new Set(requested.map(i => i.productId))];
    const products = await Product.find({ _id: { $in: ids }, active: true }).lean<any[]>();
    const byId = new Map(products.map(p => [String(p._id), p]));

    let lines;
    try {
      lines = requested.map(item => {
        const product = byId.get(item.productId);
        if (!product) {
          throw new CheckoutError("Uno de los productos ya no está disponible. Quitalo del carrito.");
        }
        if (product.sizes?.length && !product.sizes.includes(item.size)) {
          throw new CheckoutError(`${product.name}: el talle ${item.size} no existe.`);
        }
        // Si el producto maneja stock por talle, no dejamos pagar más de lo que hay
        if (product.stockBySize) {
          const available = Number(product.stockBySize[item.size] ?? 0);
          if (item.quantity > available) {
            throw new CheckoutError(
              available === 0
                ? `${product.name} talle ${item.size} se quedó sin stock.`
                : `${product.name} talle ${item.size}: solo quedan ${available}.`
            );
          }
        }
        const price = Number(product.price);
        if (!(price > 0)) throw new CheckoutError(`${product.name}: precio inválido.`);
        return { product, price, size: item.size, quantity: item.quantity };
      });
    } catch (e: any) {
      if (e instanceof CheckoutError) {
        return new Response(JSON.stringify({ error: e.message }), { status: 409 });
      }
      throw e;
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    if (!baseUrl) throw new Error("NEXT_PUBLIC_BASE_URL no está configurada.");

    const pedidoId = `pago_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const { customer, shipping, zone } = details;
    const zoneInfo = SHIPPING_ZONES[zone];
    const envio = shippingCost(zone, subtotal);
    const totalAmount = subtotal + envio;

    await Order.create({
      external_reference: pedidoId,
      title: lines.map(l => `${l.product.name} (${l.size})`).join(", "),
      amount: totalAmount,
      status: "pending",
      userId: session?.user?.id ?? null,
      shippingCost: envio,
      customer,
      shipping: { ...shipping, zone, label: zoneInfo.label },
      items: lines.map(l => ({
        productId: l.product._id,
        name: l.product.name,
        size: l.size,
        quantity: l.quantity,
        price: l.price,
        image: l.product.image ?? null,
      })),
    });

    const preference = new Preference(client);
    const response = await preference.create({
      body: {
        items: lines.map(l => ({
          id: String(l.product._id),
          title: `${l.product.name} - Talle ${l.size}`,
          unit_price: l.price,
          quantity: l.quantity,
          currency_id: "ARS",
        })).concat(envio > 0 ? [{
          // El envío va como un ítem más: así el monto que cobra MP es el
          // mismo que guardamos en la orden y processPayment lo valida entero.
          id: "envio",
          title: zoneInfo.label,
          unit_price: envio,
          quantity: 1,
          currency_id: "ARS",
        }] : []),
        payer: {
          name: customer.name,
          email: customer.email,
          phone: { number: customer.phone },
        },
        notification_url: `${baseUrl}/api/webhook`,
        external_reference: pedidoId,
        // Las tres vuelven a /success, que muestra el estado según el `status`
        // que agrega MercadoPago (approved / pending / rejected / null).
        back_urls: {
          success: `${baseUrl}/success`,
          failure: `${baseUrl}/success`,
          pending: `${baseUrl}/success`,
        },
        auto_return: "approved",
      },
    });

    return new Response(JSON.stringify({ init_point: response.init_point }), { status: 200 });
  } catch (error: any) {
    console.error("❌ Error en Checkout:", error.message);
    return new Response(JSON.stringify({ error: "Error interno del servidor." }), { status: 500 });
  }
}
