// Lo escrito a mano. Cada letra trae por dónde pasa la pluma (letra/mano.js), así que se escribe trazo por
// trazo y más despacio en las curvas, como escribe la gente.
import { ESPACIO, GRUESO, LETRAS } from './letra/mano.js'

const { cos, sin, hypot, max, min, PI, cbrt } = Math

/** Una curva hecha puntos: cuánto lleva andado la pluma en cada uno y cuánto se ha tardado. */
function anda(p, c) {
  const P = [p]
  for (let i = 0; i < c.length; i += 6) {
    const [x, y] = P[P.length - 1], n = 9
    for (let j = 1; j <= n; j++) {
      const t = j / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t
      P.push([a * x + b * c[i] + d * c[i + 2] + e * c[i + 4], a * y + b * c[i + 1] + d * c[i + 3] + e * c[i + 5]])
    }
  }
  const S = [0], T = [0]
  for (let i = 1; i < P.length; i++) {
    const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l = hypot(dx, dy) || 0.01
    let k = 0
    if (i > 1) {
      const ax = P[i - 1][0] - P[i - 2][0], ay = P[i - 1][1] - P[i - 2][1], m = hypot(ax, ay) || 0.01
      k = Math.acos(max(-1, min(1, (ax * dx + ay * dy) / (l * m)))) / l
    }
    S.push(S[i - 1] + l)
    // la mano frena en las curvas: su velocidad baja con la raíz cúbica de qué tan cerradas están
    T.push(T[i - 1] + l * cbrt(1 + k * 95))
  }
  return { S, T }
}

/**
 * Cambia el texto de `e` por el mismo texto escrito a mano y devuelve `pon(k)`: 0 en blanco, 1 completo.
 * Con `trazos` ([[inicio, curvas], …], en milésimas de em) dibuja eso en vez de letras.
 * `grueso` va en milésimas de em. `punta` es la del plumón: qué tan chata (1 es redonda) y a cuántos grados.
 */
export function aMano(e, { texto = e.textContent.trim(), grueso = GRUESO, junta = -22, punta = [1, 0], trazos = null } = {}) {
  const [q, g] = punta, a = (g * PI) / 180, c = cos(a), s = sin(a)
  // la punta chata sale de escribir en un papel estirado y luego encogerlo
  const M = [c * c + q * s * s, c * s * (1 - q), c * s * (1 - q), s * s + q * c * c], D = M[0] * M[3] - M[1] * M[2]
  const alReves = (x, y) => [(M[3] * x - M[2] * y) / D, (M[0] * y - M[1] * x) / D]
  const todos = []
  let hora = 0
  const palabras = (trazos ? ['~'] : texto.split(/\s+/)).map((w) => {
    let x = 0, html = ''
    for (const l of w) {
      const [av, ts] = trazos ? [1000, trazos] : LETRAS[l] || LETRAS[l.toLowerCase()] || [ESPACIO, []]
      for (const [p, cs] of ts) {
        const p0 = alReves(p[0] + x, p[1]), n = []
        for (let i = 0; i < cs.length; i += 2) n.push(...alReves(cs[i] + x, cs[i + 1]))
        const r = n.length ? anda(p0, n) : { S: [0, 1], T: [0, 40] }, L = r.S[r.S.length - 1]
        const f = (v) => v.toFixed(1)
        html += `<path d="M${f(p0[0])} ${f(p0[1])}${n.length ? `C${n.map(f).join(' ')}` : 'h.1'}"${n.length ? ` pathLength="${f(L)}" stroke-dasharray="${f(L)} ${f(L + 400)}"` : ''}/>`
        todos.push({ ...r, L, de: hora, punto: !n.length })
        hora += r.T[r.T.length - 1] + 34
      }
      x += av + junta
    }
    hora += 110
    return `<svg class="pluma" viewBox="0 -1000 ${x} 1000" style="width:${(x / 1000).toFixed(3)}em"><g transform="matrix(${M.map((v) => v.toFixed(4)).join(' ')} 0 0)" stroke-width="${grueso}">${html}</g></svg>`
  })
  if (trazos) e.innerHTML = palabras[0]
  else e.innerHTML = `<span class="oculto">${texto.replace(/[&<>]/g, (z) => `&#${z.charCodeAt(0)};`)}</span><span aria-hidden="true">${palabras.join(' ')}</span>`
  const caminos = [...e.querySelectorAll('path')]
  hora -= 144
  let antes = -1
  const pon = (k) => {
    k = max(0, min(1, k))
    if (k === antes) return
    antes = k
    const t = k * hora
    todos.forEach((o, i) => {
      const u = t - o.de, T = o.T
      let v = k >= 1 ? o.L : 0
      if (k < 1 && u > 0) {
        let j = 1
        while (j < T.length - 1 && T[j] < u) j++
        const m = max(0, min(1, (u - T[j - 1]) / (T[j] - T[j - 1] || 1)))
        v = u >= T[T.length - 1] ? o.L : o.S[j - 1] + (o.S[j] - o.S[j - 1]) * m
      }
      if (o.v === v) return
      o.v = v
      caminos[i].style.visibility = v > 0 ? 'visible' : 'hidden'
      if (!o.punto) caminos[i].style.strokeDashoffset = (o.L - v).toFixed(1)
    })
  }
  pon(0)
  /** Cuánto se tarda alguien en escribirlo, en segundos. */
  return Object.assign(pon, { e, dura: hora / 5200 })
}
