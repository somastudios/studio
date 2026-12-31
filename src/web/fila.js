// Subir una foto a la tarjeta de video ocupa a la página unos milisegundos. Si cae a medio dedazo, se siente como un
// tirón. Por eso las fotos se bajan y se abren cuando sea, pero para subirse hacen fila: pasa una por cuadro y nada más
// cuando la página está quieta. Lo que ya se está viendo no espera.
const fila = []
let seMovio = -1e9, sinFila = false

/** Espera su turno. `urge()` dice si ya hace falta: entonces pasa aunque la página se esté moviendo. */
export const turno = (urge = () => false) => (sinFila ? Promise.resolve() : new Promise((pasa) => fila.push({ pasa, urge })))
/** La página avisa que se está moviendo. */
export const semueve = (ahora) => (seMovio = ahora)
/** Una vez por cuadro. */
export function atiende(ahora) {
  if (!fila.length) return
  const i = ahora - seMovio > 160 ? Math.max(0, fila.findIndex((q) => q.urge())) : fila.findIndex((q) => q.urge())
  if (i >= 0) fila.splice(i, 1)[0].pasa()
}
/** Para revisar: nadie espera. */
export const quePasen = () => ((sinFila = true), fila.splice(0).forEach((q) => q.pasa()))

const guardados = new Map()
/**
 * Baja un archivo una sola vez, aunque lo pidan dos al mismo tiempo; si se cae la señal, se puede volver a pedir. Se
 * guarda cerrado: ya abierto, una foto pesa cincuenta veces más.
 */
export function archivo(url) {
  let p = guardados.get(url)
  if (p) return p
  p = fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${url}: ${r.status}`)
    return r.blob()
  })
  guardados.set(url, p)
  p.catch(() => guardados.delete(url))
  return p
}
/** La abre, a la medida que se le pida. */
export const abreFoto = async (url, o = {}) => createImageBitmap(await archivo(url), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...o })
/** La baja y la guarda, sin abrirla. */
export const adelanta = (url) => archivo(url).catch(() => {})
