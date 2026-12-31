// Letras que llenan el papel: cada texto se parte en los renglones que lo hagan verse más grande, y cada letra toma el
// ancho que haga falta. Lo usan la tira del diagnóstico (tira.js), el ticket de quien visita (ticket.js) y lo que se
// imprime al decir «Me pasa» (anota.js). Todo se mide en anchos de papel.
import { AIRE, ESPACIO, media, mezclas, mide, TINTA, traza } from './cinetica.js'

const { min, max, sin, PI } = Math
export const M = 0.06
const SEPARA = 0.07, ARRIBA = 0.1

/** Parte `p` (palabras) en `n` renglones, lo más parejos que se pueda. */
function reparte(p, n, ancho) {
  if (n === 1) return [p.join(' ')]
  let mejor = null
  for (let i = 1; i <= p.length - n + 1; i++) {
    const r = [p.slice(0, i).join(' '), ...reparte(p.slice(i), n - 1, ancho)], w = max(...r.map(ancho))
    if (!mejor || w < mejor.w) mejor = { r, w }
  }
  return mejor.r
}

/** Lo que lleva el papel: `{ t, c, peso, tope }` por texto. Devuelve los renglones, de dónde a dónde va cada texto y el largo. */
export function acomoda(bloques, letra, { arriba = ARRIBA, abajo = 0.06, renglones = 5 } = {}) {
  const ancho = (t) => [...t].reduce((q, c) => q + (letra(c) ? mide(letra(c), media) + AIRE : ESPACIO), 0), cabe = 1 - 2 * M, filas = [], tramos = []
  let y = arriba, n = 0
  for (const { t, c = TINTA, peso = 1, tope = 0.22 } of bloques) {
    const p = t.trim().split(/\s+/), de = y
    let mejor = null
    for (let k = 1; k <= min(renglones, p.length); k++) {
      const r = reparte(p, k, ancho), s = min(...r.map((q) => cabe / ancho(q)))
      if (!mejor || (mejor.s < 0.125 && s > mejor.s)) mejor = { r, s }
    }
    for (const r of mejor.r) {
      const s = min(tope, cabe / ancho(r))
      y += s * 0.84
      filas.push({ y: y - s * 0.12, s, llena: s < tope, c, peso, j: n++, l: [...r].map((q) => (q === ' ' ? null : letra(q))) })
    }
    tramos.push([de, y])
    y += SEPARA
  }
  return { filas, tramos, largo: filas.length ? y - SEPARA + SEPARA + abajo : 0 }
}

/** Los dibuja en `x`, con el papel empezando en (iz, y0) y `an` de ancho. `h`: los segundos que llevan respirando las letras. */
export function pinta(x, filas, iz, y0, an, h, { hasta = Infinity, desde = -Infinity } = {}) {
  for (const f of filas) {
    const y = y0 + f.y * an
    if (y < desde - an * 0.05 || y - f.s * an > hasta) continue
    const [g0, g1] = f.peso ? [600, 900] : [400, 430]
    const ks = f.l.map((l, i) => l && mezclas(62 + 60 * (sin(i * 1.25 + f.j * 2.3 + h * 0.85) * 0.5 + 0.5) ** 2, g0 + (g1 - g0) * (sin(i * 2.05 - f.j * 1.4 - h * 0.55) * 0.5 + 0.5)))
    const ws = f.l.map((l, i) => (l ? mide(l, ks[i]) + AIRE : ESPACIO)), suma = ws.reduce((a, b) => a + b, 0) * f.s, k = f.llena ? (1 - 2 * M) / suma : min(1, (1 - 2 * M) / suma)
    let X = M
    x.fillStyle = f.c
    x.beginPath()
    f.l.forEach((l, i) => {
      if (l) traza(x, l, ks[i], iz + X * an, y, f.s * k * an, f.s * an)
      X += ws[i] * f.s * k
    })
    x.fill()
  }
}
