// Carga productos de MUESTRA para ver la tienda llena antes de tener las fotos reales.
// Todos quedan marcados con demo: true y se borran con un solo comando.
//
// Uso (lee MONGODB_URI de .env.local, nunca se sube al repo):
//   node --env-file=.env.local scripts/seed-demo.mjs          -> muestra qué haría, no toca nada
//   node --env-file=.env.local scripts/seed-demo.mjs --cargar -> borra la muestra anterior y carga la nueva
//   node --env-file=.env.local scripts/seed-demo.mjs --borrar -> borra solo los productos de muestra
//
// No toca productos reales (los que no tienen demo: true) ni categorías existentes.
// Las fotos son generadas con IA y están en Cloudinary, carpeta demo/.

import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';

const IMG = 'https://res.cloudinary.com/dhtnlmmyf/image/upload/f_auto,q_auto/demo';

const stock = (s, m, l, xl) => ({ S: s, M: m, L: l, XL: xl });

export const DEMO_PRODUCTS = [
  {
    name: 'Buzo oversize negro',
    price: 54900,
    image: `${IMG}/buzo-oversize-negro.jpg`,
    category: 'Buzos',
    description: 'Pesado, holgado y listo para el frío de Tandil. Va con todo.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(3, 5, 4, 2),
    featured: true,
    isNew: true,
  },
  {
    name: 'Buzo canguro gris',
    price: 49900,
    originalPrice: 58900,
    sale: true,
    image: `${IMG}/buzo-canguro-gris.jpg`,
    category: 'Buzos',
    description: 'El de todos los días. Bolsillo canguro, capucha y gris que combina con cualquier cosa.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(2, 4, 3, 1),
    featured: true,
  },
  {
    name: 'Remera oversize negra',
    price: 27900,
    image: `${IMG}/remera-oversize-negra.jpg`,
    category: 'Remeras',
    description: 'Hombro caído, calce suelto. La base de cualquier look.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(6, 8, 6, 3),
    featured: true,
    isNew: true,
  },
  {
    name: 'Remera boxy blanca',
    price: 25900,
    image: `${IMG}/remera-boxy-blanca.jpg`,
    category: 'Remeras',
    description: 'Corte cuadrado y corto. Blanca, limpia, para tirarle cualquier cosa arriba.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(4, 6, 5, 2),
  },
  {
    name: 'Remera oversize terracota',
    price: 24900,
    originalPrice: 29900,
    sale: true,
    image: `${IMG}/remera-oversize-terracota.jpg`,
    category: 'Remeras',
    description: 'Color tierra lavado. Para salir del negro sin perder la onda.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(2, 3, 1, 0),
    isNew: true,
  },
  {
    name: 'Camisaco escocés',
    price: 64900,
    image: `${IMG}/camisaco-escoces.jpg`,
    category: 'Camisacos',
    description: 'Cuadros negro y gris. Abierto como campera o cerrado como camisa.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(2, 3, 3, 1),
    featured: true,
  },
  {
    name: 'Camisaco gabardina tierra',
    price: 67900,
    image: `${IMG}/camisaco-gabardina-tierra.jpg`,
    category: 'Camisacos',
    description: 'Gabardina marrón con bolsillos al pecho. Entre camisa y campera, para el entretiempo.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(1, 3, 2, 1),
    featured: true,
    isNew: true,
  },
  {
    name: 'Cargo negro',
    price: 52900,
    image: `${IMG}/cargo-negro.jpg`,
    category: 'Pantalones',
    description: 'Calce relajado y bolsillos laterales. Aguanta todo el día.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(3, 4, 4, 2),
    featured: true,
  },
  {
    name: 'Jogger gris',
    price: 44900,
    originalPrice: 52900,
    sale: true,
    image: `${IMG}/jogger-gris.jpg`,
    category: 'Pantalones',
    description: 'Frisa, cordón y puño. Para la casa, la calle o el viaje.',
    sizes: ['S', 'M', 'L', 'XL'],
    stockBySize: stock(2, 3, 2, 0),
  },
];

const DEMO_CATEGORIES = [
  { name: 'Remeras', slug: 'remeras', order: 1 },
  { name: 'Buzos', slug: 'buzos', order: 2 },
  { name: 'Camisacos', slug: 'camisacos', order: 3 },
  { name: 'Pantalones', slug: 'pantalones', order: 4 },
];

async function main() {
  const mode = process.argv.includes('--cargar') ? 'cargar' : process.argv.includes('--borrar') ? 'borrar' : 'ver';
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Falta MONGODB_URI. Corré: node --env-file=.env.local scripts/seed-demo.mjs');
    process.exit(1);
  }

  const host = uri.replace(/^mongodb(\+srv)?:\/\/([^@]*@)?/, '').split(/[/?]/)[0];
  console.log(`Base: ${host}`);

  if (mode === 'ver') {
    console.log(`Cargaría ${DEMO_PRODUCTS.length} productos de muestra:`);
    for (const p of DEMO_PRODUCTS) console.log(`  - ${p.name} (${p.category}) $${p.price}`);
    console.log('Nada cambió. Para cargarlos: --cargar. Para borrarlos: --borrar.');
    return;
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const db = mongoose.connection.db;
  const products = db.collection('products');

  const removed = await products.deleteMany({ demo: true });
  console.log(`Borrados ${removed.deletedCount} productos de muestra anteriores.`);

  if (mode === 'cargar') {
    const now = Date.now();
    const docs = DEMO_PRODUCTS.map((p, i) => ({
      originalPrice: null,
      sale: false,
      isNew: false,
      featured: false,
      active: true,
      images: [p.image],
      ...p,
      demo: true,
      // El primero de la lista queda como el más nuevo
      createdAt: new Date(now - i * 60_000),
    }));
    await products.insertMany(docs);
    console.log(`Cargados ${docs.length} productos de muestra.`);

    const categories = db.collection('categories');
    for (const c of DEMO_CATEGORIES) {
      const r = await categories.updateOne(
        { slug: c.slug },
        { $setOnInsert: { ...c, highlight: false, subcategories: [], createdAt: new Date() } },
        { upsert: true },
      );
      if (r.upsertedCount) console.log(`Creada la categoría ${c.name}.`);
    }
  }

  await mongoose.disconnect();
}

// pathToFileURL arma bien la ruta también en Windows (C:\...)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}
