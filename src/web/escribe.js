// Lo escrito a mano. Se ve con su letra de siempre, con todo y la tinta dispareja; lo que hace esto es que se
// escriba: cada letra trae por dónde pasa la pluma (letra/mano.js) y ese recorrido la va destapando, más
// despacio en las curvas, como escribe la gente. Ya escrita, queda la letra y nada más.
import { ESPACIO, LETRAS } from './letra/mano.js'

const { sin, hypot, max, min, cbrt, floor } = Math
const DESTAPA = 150 // qué tan ancho destapa la pluma, en milésimas de em: el grueso de la tinta y su orilla
let serie = 0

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
  return { P, S, T }
}

const azar = (i) => ((s) => s - floor(s))(sin(i * 127.1 + 3.7) * 43758.5453)
const ruido = (x) => ((i, f) => ((f = f * f * (3 - 2 * f)), azar(i) * (1 - f) + azar(i + 1) * f))(floor(x), x - floor(x))
/** Un trazo que no es letra, con la misma tinta: orilla dispareja, y más grueso donde la pluma cae y da vuelta. */
function tinta({ P, S }, g) {
  const L = S[S.length - 1], n = floor(L / (g * 0.42)), A = [], B = []
  let j = 1
  const en = (s) => {
    while (j < S.length - 1 && S[j] < s) j++
    const m = (s - S[j - 1]) / (S[j] - S[j - 1] || 1)
    return [P[j - 1][0] + (P[j][0] - P[j - 1][0]) * m, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * m, P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]]
  }
  for (let i = 0; i <= n; i++) {
    const [x, y, dx, dy] = en((i / n) * L), l = hypot(dx, dy) || 1, q = i / n
    const punta = min(1, 0.35 + q * n * 0.4, 0.3 + (1 - q) * n * 0.3), w = (g / 2) * punta
    const a = w * (0.74 + 0.5 * ruido(i * 0.55) + 0.14 * azar(i)), b = w * (0.74 + 0.5 * ruido(i * 0.55 + 40) + 0.14 * azar(i + 90))
    A.push(`${(x - (dy / l) * a).toFixed(1)} ${(y + (dx / l) * a).toFixed(1)}`)
    B.unshift(`${(x + (dy / l) * b).toFixed(1)} ${(y - (dx / l) * b).toFixed(1)}`)
  }
  return `M${A.join('L')}L${B.join('L')}Z`
}

/**
 * Cambia el texto de `e` por el mismo texto, con la misma letra, listo para escribirse, y devuelve `pon(k)`:
 * 0 en blanco, 1 completo. `junta` es el espacio entre letras, en milésimas de em (el letter-spacing de
 * siempre). Con `trazos` ([[inicio, curvas], …]) dibuja eso, de `grueso`, en vez de letras.
 */
export function aMano(e, { texto = e.textContent.trim(), junta = -20, trazos = null, grueso = 40 } = {}) {
  const todos = [], seguro = (s) => s.replace(/[&<>]/g, (z) => `&#${z.charCodeAt(0)};`), f = (v) => v.toFixed(1)
  let hora = 0
  const palabras = (trazos ? ['~'] : texto.split(/\s+/)).map((w) => {
    let x = 0, pasa = '', ve = ''
    const xs = [], id = `pluma-${++serie}`
    for (const l of w) {
      const [av, ts] = trazos ? [1000, trazos] : LETRAS[l] || LETRAS[l.toLowerCase()] || [ESPACIO, []]
      xs.push(x)
      for (const [p, cs] of ts) {
        const p0 = [p[0] + x, p[1]], n = cs.map((v, i) => (i % 2 ? v : v + x))
        const r = n.length ? anda(p0, n) : { S: [0, 1], T: [0, 40] }, L = r.S[r.S.length - 1]
        pasa += `<path d="M${f(p0[0])} ${f(p0[1])}${n.length ? `C${n.map(f).join(' ')}` : 'h.1'}"${n.length ? ` pathLength="${f(L)}" stroke-dasharray="${f(L)} ${f(L + 400)}"` : ''}/>`
        if (trazos) ve += `<path d="${tinta(r, grueso)}"/>`
        todos.push({ S: r.S, T: r.T, L, de: hora, punto: !n.length })
        hora += r.T[r.T.length - 1] + 34
      }
      x += av + junta
    }
    hora += 110
    ve ||= `<text x="${xs.join(' ')}" y="0" font-size="1000">${seguro(w)}</text>`
    return `<svg class="pluma" viewBox="0 -1000 ${x} 1000" style="width:${(x / 1000).toFixed(3)}em"><mask id="${id}" maskUnits="userSpaceOnUse" x="-500" y="-1500" width="${x + 3600}" height="2700"><g stroke-width="${trazos ? grueso * 2 : DESTAPA}">${pasa}</g></mask><g class="tinta" data-m="url(#${id})">${ve}</g></svg>`
  })
  e.innerHTML = trazos ? palabras[0] : `<span class="oculto">${seguro(texto)}</span><span aria-hidden="true">${palabras.join(' ')}</span>`
  const caminos = [...e.querySelectorAll('mask path')], tintas = [...e.querySelectorAll('.tinta')]
  hora -= 144
  let antes = -1, como = ''
  const pon = (k) => {
    k = max(0, min(1, k))
    if (k === antes) return
    // en blanco no se ve, a medias la va destapando la pluma, y ya escrita no hay nada que tapar
    const va = k === 0 ? 'nada' : k === 1 ? 'toda' : 'va'
    if (va !== como)
      for (const g of tintas) (g.style.visibility = va === 'nada' ? 'hidden' : ''), va === 'va' ? g.setAttribute('mask', g.dataset.m) : g.removeAttribute('mask')
    como = va
    antes = k
    if (k === 0 || k === 1) return
    const t = k * hora
    todos.forEach((o, i) => {
      const u = t - o.de, T = o.T
      let v = 0
      if (u > 0) {
        let j = 1
        while (j < T.length - 1 && T[j] < u) j++
        v = u >= T[T.length - 1] ? o.L : o.S[j - 1] + (o.S[j] - o.S[j - 1]) * max(0, min(1, (u - T[j - 1]) / (T[j] - T[j - 1] || 1)))
      }
      if (o.v === v) return
      o.v = v
      caminos[i].style.visibility = v > 0 ? '' : 'hidden'
      if (!o.punto) caminos[i].style.strokeDashoffset = (o.L - v).toFixed(1)
    })
  }
  pon(0)
  return pon
}
