import dbConnect from '@/lib/mongodb';
import Category from '@/model/Category';
import Product from '@/model/Product';
import { withProducts } from '@/lib/categories';

// Menú público: solo categorías con productos activos (el admin usa
// /api/admin/categories y sigue viendo todas).
export async function GET() {
  await dbConnect();
  const [categories, products] = await Promise.all([
    Category.find().sort({ order: 1, createdAt: 1 }).lean<{ slug: string; subcategories?: { name: string; slug: string }[] }[]>(),
    Product.find({ active: true }).select('category').lean<{ category?: string }[]>(),
  ]);
  const visible = withProducts(categories, products.map(p => p.category));
  return new Response(JSON.stringify(visible), { status: 200 });
}
