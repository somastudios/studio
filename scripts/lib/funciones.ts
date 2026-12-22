// Corre las funciones de supabase/functions tal como están en el repo, todas en un solo Deno.
// Lo levanta scripts/funciones.mjs. Lo que le pidan a Stripe se va a la dirección de STRIPE_FALSO.
const DIR = new URL('../../supabase/functions/', import.meta.url)
const STRIPE = 'https://api.stripe.com'
type Atiende = (r: Request) => Response | Promise<Response>

const funciones: Record<string, Atiende> = {}
const abre = Deno.serve
let cual = ''
Object.defineProperty(Deno, 'serve', { value: (fn: Atiende) => (funciones[cual] = fn) })

const pide = globalThis.fetch
globalThis.fetch = (a: string | URL | Request, b?: RequestInit) => pide(typeof a === 'string' && a.startsWith(STRIPE) ? a.replace(STRIPE, Deno.env.get('STRIPE_FALSO')!) : a, b)

for (const f of Deno.readDirSync(DIR)) {
  if (!f.isDirectory) continue
  cual = f.name
  await import(new URL(`${f.name}/index.ts`, DIR).href)
}

abre({ port: 0, hostname: '127.0.0.1', onListen: (d) => console.log(`LISTO ${(d as Deno.NetAddr).port}`) }, (r: Request) => {
  const nombre = new URL(r.url).pathname.split('/')[3]
  return funciones[nombre]?.(r) ?? new Response('Esa función no existe.', { status: 404 })
})
