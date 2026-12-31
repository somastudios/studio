// La miniatura borrosa de cada foto (herramientas/3d/minis.py). Vienen pegadas en el programa, así que cuando la señal
// está mala se ve una foto enfocándose y nunca un hueco.
import MINIS from './minis.json'

/** Un paso de desenfoque: cada punto se promedia con los de alrededor. `r` es a cuántos puntos de distancia. */
function borra(c, r) {
  const w = c.width, h = c.height, x = c.getContext('2d'), a = x.getImageData(0, 0, w, h), b = new Float32Array(w * h * 4), d = a.data
  // con el color ya multiplicado por su transparencia, para que la orilla no se ensucie
  for (let i = 0; i < d.length; i += 4) {
    const k = d[i + 3] / 255
    b[i] = d[i] * k
    b[i + 1] = d[i + 1] * k
    b[i + 2] = d[i + 2] * k
    b[i + 3] = d[i + 3]
  }
  const pasa = (n, m, salto, linea) => {
    const t = new Float32Array(n)
    for (let j = 0; j < m; j++)
      for (let q = 0; q < 4; q++) {
        for (let i = 0; i < n; i++) t[i] = b[(j * linea + i * salto) * 4 + q]
        for (let i = 0; i < n; i++) {
          let s = 0
          for (let e = -r; e <= r; e++) s += t[Math.min(n - 1, Math.max(0, i + e))] * (r + 1 - Math.abs(e))
          b[(j * linea + i * salto) * 4 + q] = s / (r + 1) ** 2
        }
      }
  }
  pasa(w, h, 1, w)
  pasa(h, w, w, 1)
  for (let i = 0; i < d.length; i += 4) {
    const k = b[i + 3] ? 255 / b[i + 3] : 0
    d[i] = b[i] * k
    d[i + 1] = b[i + 1] * k
    d[i + 2] = b[i + 2] * k
    d[i + 3] = b[i + 3]
  }
  x.putImageData(a, 0, 0)
}

const hechas = new Map()
/** La miniatura de una foto, más grande y sin cuadritos: un lienzo, o null si esa foto no tiene. */
export function mini(id) {
  if (!MINIS[id]) return Promise.resolve(null)
  if (!hechas.has(id))
    hechas.set(id, (async () => {
      const im = new Image()
      im.src = `data:image/webp;base64,${MINIS[id]}`
      await im.decode()
      const c = Object.assign(document.createElement('canvas'), { width: im.width * 4, height: im.height * 4 }), x = c.getContext('2d', { willReadFrequently: true })
      x.imageSmoothingQuality = 'high'
      x.drawImage(im, 0, 0, c.width, c.height)
      borra(c, 6)
      return c
    })().catch(() => null))
  return hechas.get(id)
}
