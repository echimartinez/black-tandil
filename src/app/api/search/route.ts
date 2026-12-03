import dbConnect from '@/lib/mongodb';
import Product from '@/model/Product';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q')?.trim() ?? '').slice(0, 80);
    const mode = searchParams.get('mode'); // 'suggest' = máx 5 resultados rápidos

    if (!q || q.length < 2) {
      return new Response(JSON.stringify([]), { status: 200 });
    }

    await dbConnect();

    // Búsqueda por regex case-insensitive en nombre y categoría
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const limit = mode === 'suggest' ? 5 : 20;

    const products = await Product.find({
      active: true,
      $or: [
        { name: regex },
        { category: regex },
        { description: regex },
      ],
    })
      .limit(limit)
      .select(mode === 'suggest'
        ? '_id name price image category'
        : '_id name price originalPrice image images category sizes stockBySize sale isNew')
      .lean();

    // En modo completo devolvemos talles y stock, para que la grilla de
    // resultados muestre lo mismo que la tienda (talles, "sin stock", filtros).
    const mapped = products.map((p: any) => ({
      ...p,
      _id: p._id.toString(),
      id: p._id.toString(),
      stockBySize: p.stockBySize ? Object.fromEntries(Object.entries(p.stockBySize)) : undefined,
    }));

    return new Response(JSON.stringify(mapped), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('❌ Error en búsqueda:', error.message);
    return new Response(JSON.stringify([]), { status: 200 });
  }
}
