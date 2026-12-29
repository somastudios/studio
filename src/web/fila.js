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

const guardadas = new Map()
/** Baja un archivo una sola vez; ya abierto pesa cincuenta veces más, así que se guarda cerrado y se abre cuando hace falta. */
export async function abreFoto(url, o = {}) {
  let b = guardadas.get(url)
  if (!b) {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${url}: ${r.status}`)
    guardadas.set(url, (b = await r.blob()))
  }
  return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...o })
}
/** La baja y la guarda, sin abrirla. */
export const adelanta = (url) => guardadas.has(url) || fetch(url).then((r) => (r.ok ? r.blob() : null)).then((b) => b && guardadas.set(url, b)).catch(() => {})
