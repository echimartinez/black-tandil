import { vi } from 'vitest';

// Base de datos en memoria mínima para los modelos que usa el checkout
export const db = {
  products: [] as any[],
  orders: [] as any[],
  users: [] as any[],
};

export const mp = {
  payment: null as any, // lo que devuelve Payment.get
  preferenceBody: null as any,
};

export const sent: string[] = [];

vi.mock('@/lib/mongodb', () => ({ default: vi.fn(async () => ({})) }));
vi.mock('@/lib/mercadopago', () => ({ default: {} }));
vi.mock('@/auth', () => ({ auth: vi.fn(async () => null) }));
vi.mock('@/lib/email', () => ({
  sendOrderConfirmation: vi.fn(async (p: any) => { sent.push(`cliente:${p.to}`); }),
  sendNewOrderAdmin: vi.fn(async () => { sent.push('admin'); }),
}));

vi.mock('mercadopago', () => ({
  Payment: class { async get() { return mp.payment; } },
  Preference: class {
    async create({ body }: any) {
      mp.preferenceBody = body;
      return { init_point: 'https://sandbox.mercadopago.com.ar/checkout?pref=1' };
    }
  },
}));

const lean = (v: any) => ({ lean: async () => v, select: () => ({ lean: async () => v }) });

function matches(doc: any, filter: any): boolean {
  return Object.entries(filter).every(([k, v]: [string, any]) => {
    const val = k.split('.').reduce((o, p) => (o == null ? o : o instanceof Map ? o.get(p) : o[p]), doc);
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if ('$in' in v) return v.$in.map(String).includes(String(val));
      if ('$ne' in v) return val !== v.$ne;
      if ('$exists' in v) return (val !== undefined) === v.$exists;
    }
    return String(val) === String(v) || val === v;
  });
}

vi.mock('@/model/Product', () => ({
  default: {
    find: (f: any) => lean(db.products.filter(p => matches(p, f))),
    findOneAndUpdate: async (f: any, u: any) => {
      const p = db.products.find(x => matches(x, f));
      if (!p) return null;
      for (const [path, inc] of Object.entries(u.$inc ?? {})) {
        const size = path.split('.')[1];
        p.stockBySize.set(size, p.stockBySize.get(size) + (inc as number));
      }
      return p;
    },
    updateOne: async (f: any, u: any) => {
      const p = db.products.find(x => matches(x, f));
      for (const [path, val] of Object.entries(u.$set ?? {})) p.stockBySize.set(path.split('.')[1], val);
    },
  },
}));

vi.mock('@/model/Order', () => ({
  default: {
    create: async (o: any) => { const doc = { _id: `o${db.orders.length + 1}`, fulfilledAt: null, ...o }; db.orders.push(doc); return doc; },
    findOne: async (f: any) => db.orders.find(o => matches(o, f)) ?? null,
    updateOne: async (f: any, u: any) => { const o = db.orders.find(x => matches(x, f)); if (o) Object.assign(o, u); },
    findOneAndUpdate: async (f: any, u: any) => {
      const o = db.orders.find(x => x._id === f._id && x.fulfilledAt === null && x.status !== 'approved');
      if (!o) return null;
      Object.assign(o, u);
      return o;
    },
  },
}));

vi.mock('@/model/User', () => ({
  default: { findById: () => ({ select: async () => null }) },
}));

export function reset() {
  db.products = [];
  db.orders = [];
  db.users = [];
  mp.payment = null;
  mp.preferenceBody = null;
  sent.length = 0;
}
