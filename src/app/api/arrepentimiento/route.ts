import crypto from 'crypto';
import dbConnect from '@/lib/mongodb';
import Arrepentimiento from '@/model/Arrepentimiento';
import { sendArrepentimiento } from '@/lib/email';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(v: unknown, max: number) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// Botón de arrepentimiento: no pide cuenta ni login (lo exige la norma).
// Devuelve el código de solicitud en el momento y lo manda por mail.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  // Campo trampa para bots: una persona nunca lo completa
  if (clean(body.website, 200)) return Response.json({ ok: true, code: 'ARR-000000' });

  const name = clean(body.name, 120);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 40);
  const orderRef = clean(body.orderRef, 80);
  const comment = clean(body.comment, 1000);

  if (!name) return Response.json({ error: 'Poné tu nombre.' }, { status: 400 });
  if (!EMAIL_RE.test(email)) return Response.json({ error: 'Revisá el email.' }, { status: 400 });

  try {
    await dbConnect();
    const code = `ARR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    await Arrepentimiento.create({ code, name, email, phone, orderRef, comment });
    await sendArrepentimiento({ code, name, email, phone, orderRef, comment });
    return Response.json({ ok: true, code }, { status: 201 });
  } catch (err) {
    console.error('❌ Error en arrepentimiento:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'No pudimos registrar la solicitud. Probá de nuevo o escribinos.' }, { status: 500 });
  }
}
