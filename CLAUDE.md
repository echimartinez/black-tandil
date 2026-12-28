@AGENTS.md

# BLACK: tienda online (somosblack.ar)

Tienda de ropa urbana de Tandil que vende a todo el país. Next.js, MongoDB (mongoose), NextAuth, Mercado Pago (Checkout Pro), Resend, Cloudinary y Vercel. Respondé en español rioplatense.

## Comandos
- `npm run dev`: local en http://localhost:3000 (pide `.env.local`, copiado de `.env.example`).
- `npm run build`, `npm run lint`, `npx tsc --noEmit`.
- `npm test`: Vitest, tests en `tests/` (checkout, pago, webhook, vendedor, categorías).
- `scripts/seed-demo.mjs`: productos de muestra marcados `demo: true`. Sin flag solo muestra qué haría; `--cargar` y `--borrar` tocan la base, así que preguntá antes.
- El CI (`.github/workflows/ci.yml`) corre tipos y tests en cada PR. No corre lint: correlo vos.

## Cómo se publica
- Cada push a `main` se publica solo en producción. Trabajá siempre en una rama y abrí un PR por tarea.
- Los previews de Vercel piden login de Vercel: para capturas, levantá la tienda y usá un navegador local.

## Reglas que no se rompen
- **El repo es público.** Nunca subas claves, tokens, archivos `.env`, datos de clientes ni nombres de cuentas internas. Revisá el diff antes de cada commit. Si encontrás una clave ya expuesta, avisá antes de tocar nada.
- Pagos siempre en modo de prueba hasta que Ezequiel diga lo contrario.
- Precios, stock y totales se calculan en el servidor (`src/app/api/checkout`, `src/lib/orders.ts`). El pedido se confirma por el webhook (`src/app/api/webhook`), nunca por lo que diga el navegador.
- Lo legal argentino ya existe y no se saca: botón de arrepentimiento (`src/app/api/arrepentimiento`, modelo `Arrepentimiento`) y datos del vendedor (`src/lib/seller.ts`).

## Marca y diseño
- Voz: canchera, urbana, de Tandil. Nada de "calidad premium" ni "lo mejor para vos". Ejemplo: "Buzo oversize negro. Pesado, holgado y listo para el frío de Tandil. Va con todo."
- El inicio tiene un hero tipográfico, sin fotos (decisión del 22/12/2026). No vuelvas a poner fotos ahí.
- Pensá primero en el celular.

## Preguntá antes de
- Tocar la base real (borrar, migrar, cargar o borrar muestras).
- Manejar claves o variables de entorno, publicar en producción o cambiar dominios.
- Cualquier cosa con datos de clientes o pagos reales, o activar servicios pagos.

Al preguntar, decí el riesgo y tu recomendación en una línea.

## Antes de dar algo por terminado
Corré tipos, lint y tests, y mostrá la salida. Si cambió algo visual, sacá capturas en celular (390 px) y escritorio.
