import Trazo from '../core/trazo-vivo.js'
import { alguien, brazo, busto, caja, calvo, chispas, clienta, deCalle, deSalida, deVestido, entalla, fino, joven, JUSTO, L, mano, mesero, parado, pelo, PUNO, raya } from './local-piezas.js'
import { audifonos, chinos, coletas, dona, galan, godin, jefa } from './local-gente.js'
import { ASIENTO, cosa } from './local-negocio-cosas.js'
import { QUIEN } from './local-negocio-gente.js'
import { gente } from './reparto-trazo.js'

// Las piezas chicas que usan las escenas de `local-negocio.js` y `local-negocio-mas.js`, y cómo se
// viste cada giro: quién atiende, quién se sienta y quién llega.

const { P, D, T, G, mezcla, pon, madeja, salto } = Trazo

// ═══════════════ Cada giro, vestido ═══════════════

const deBata = (cuerpo) => (k) => deCalle(cuerpo)(k) + T(P.poli([[107, 198], [193, 198], [198, 268], [102, 268]], true), { cls: 'ln tapa', amp: 0.4 }) + fino([P.linea(150, 198, 150, 266, 4), P.linea(120, 224, 136, 224, 3), P.linea(164, 224, 180, 224, 3)])
const DE_PIE = { abarrotes: parado, barberia: parado, carniceria: parado, salon: parado, papeleria: parado, consultorio: deBata, dentista: deBata, farmacia: deBata, optica: deBata, veterinaria: deBata, spa: deBata, eventos: deVestido, ropa: deVestido }

/** Un paciente de la veterinaria: orejas caídas, hocico y su cono. */
const perro = (k) =>
  gente(k, {
    pelo:
      pelo([[122, 72], [106, 67], [95, 84], [95, 108], [106, 118], [115, 102], [122, 86]]) +
      pelo([[178, 72], [194, 67], [205, 84], [205, 108], [194, 118], [185, 102], [178, 86]]) +
      T(P.suave([[143, 105], [150, 103], [157, 105], [154, 111], [150, 113], [146, 111]], true), { cls: 'ln cabello', amp: 0.15 }) +
      fino([P.suave([[130, 116], [133, 106], [141, 102]]), P.suave([[170, 116], [167, 106], [159, 102]])]) +
      T(P.poli([[126, 150], [174, 150], [216, 78], [84, 78]], true), { cls: 'cono', amp: 0.2 }) +
      raya([L(126, 150, 84, 78), L(174, 150, 216, 78)], 'ln', 0.3) +
      raya([P.elipse(150, 78, 66, 9, 18)], 'ln fino', 0.3),
    ropa: 'tapa',
  })
/** Y otro: el gato, muy serio. */
const michi = (k) =>
  gente(k, {
    pelo:
      T([P.poli([[118, 86], [114, 54], [138, 69]], true), P.poli([[182, 86], [186, 54], [162, 69]], true)], { cls: 'ln cabello', amp: 0.3 }) +
      fino([L(150, 68, 150, 78, 3), L(142, 69, 143, 77, 3), L(158, 69, 157, 77, 3)], 'ln') +
      raya([L(128, 112, 104, 108, 3), L(128, 116, 104, 118, 3), L(172, 112, 196, 108, 3), L(172, 116, 196, 118, 3)], 'ln fino', 0.2) +
      T(P.poli([[146.5, 107], [153.5, 107], [150, 111.5]], true), { cls: 'lleno', amp: 0.1 }),
    pecho: raya([P.suave([[128, 153], [150, 162], [172, 153]])], 'ln grueso', 0.2) + T(P.circ(150, 168, 5, 8), { cls: 'ln papel', amp: 0.15 }),
    ropa: 'tapa',
  })

// quién se sienta en el mueble: el que va y el que también tenía esa hora
const SIENTA = { barberia: [galan, godin], salon: [clienta, dona], escuela: [coletas, joven], veterinaria: [perro, michi], gimnasio: [godin, joven], hotel: [deSalida, clienta], dentista: [clienta, calvo], consultorio: [calvo, clienta], eventos: [clienta, galan], spa: [clienta, godin], optica: [calvo, clienta], ropa: [clienta, dona] }

/** Todo lo que cambia de un giro a otro. `gente` es la que llega: nunca es la misma que atiende. */
export function viste(giro) {
  const quien = QUIEN[giro]
  return {
    giro,
    quien,
    dePie: (DE_PIE[giro] || deCalle)(quien),
    asiento: ASIENTO[giro],
    cosa: (n) => cosa(giro, n),
    sienta: SIENTA[giro] || [clienta, godin],
    capa: giro === 'barberia' || giro === 'salon', // a quien se sienta le ponen su capa
    patas: giro === 'veterinaria', // el que se sienta es el paciente
    formados: [[182, quien === jefa ? clienta : jefa], [143, chinos], [104, calvo]],
  }
}
export { audifonos, calvo, chinos, clienta, coletas, deSalida, dona, galan, godin, jefa, joven, mesero }

/** El arco de algo que brinca de `a` a `b` ([x, y]) y sube `h` a medio camino. */
export const arco = (p, a, b, h = 24) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p) - h * salto(p)]
/** 1 mientras `t` esté entre `a` y `b`. */
export const si = (t, a, b) => (t >= a && t < b ? 1 : 0)

// ═══════════════ Piezas chicas ═══════════════

const esq = (x, y, r, a) => [a, a + 45, a + 90].map((g) => [x + r * Math.cos((g * Math.PI) / 180), y + r * Math.sin((g * Math.PI) / 180)])
/** Un globo de mensaje; (0, 0) es su centro. `cola` es de qué lado le sale la puntita (0, sin ella). */
export const globo = (n, dentro, w = 30, h = 17, cola = -1, cls = 'ln papel') => {
  const [a, b, r] = [w / 2, h / 2, Math.min(6, h / 2.6)]
  const pico = [[a - r - 0.5, b], [a - r - 0.5, b], [a - r + 2.5, b + 5.4], [a - r + 2.5, b + 5.4], [a - r - 6.5, b], [a - r - 6.5, b]]
  const abajo = cola > 0 ? pico : cola < 0 ? pico.map(([x, y]) => [-x, y]).reverse() : []
  return G(n, T(P.suave([...esq(-a + r, -b + r, r, 180), ...esq(a - r, -b + r, r, 270), ...esq(a - r, b - r, r, 0), ...abajo, ...esq(-a + r, b - r, r, 90)], true), { cls, amp: 0.15 }) + dentro)
}
/** Letra chica, centrada en `x`. */
export const letra = (s, x, y, tam = 6.4, cls = '') => `<text class="lo-rotulo${cls}" x="${x}" y="${y}" style="font-size:${tam}px">${s}</text>`
/** Una hoja con sus renglones; (0, 0) es su centro. */
export const hoja = (n, w = 20, h = 26, lineas = 4) =>
  G(n, T(P.poli([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], true), { cls: 'ln papel', amp: 0.25 }) + raya(Array.from({ length: lineas }, (_, i) => L(-w / 2 + 3.4, -h / 2 + 5 + (i * (h - 8)) / Math.max(1, lineas - 1), w / 2 - (i % 2 ? 6.5 : 3.4), -h / 2 + 5 + (i * (h - 8)) / Math.max(1, lineas - 1), 2)), 'ln tintero', 0.08))
/** Una araña que cuelga de su hilo; (0, 0) es su cuerpo. Mueve las patas con `ponArana`. */
export const arana = (n) =>
  G(
    n,
    T(L(0, -6, 0, -230, 9), { cls: 'ln fino', amp: 0.3, n: n + 'h' }) +
      [0, 1].map((i) => G(n + 'p' + i, raya([0, 1].flatMap((j) => [-1, 1].map((l) => ((a) => P.suave([[l * 3.4, -2 + a], [l * 8.6, -6.4 + a * 2.3], [l * (13 - Math.abs(a - 1.4)), -0.6 + a * 2.9]]))(i + j * 2))), 'ln', 0.12))).join('') +
      T(P.circ(0, 0, 6.6, 11), { cls: 'ln tapa', amp: 0.2 }) +
      T([P.circ(-2.5, -1.2, 1.6, 7), P.circ(2.5, -1.2, 1.6, 7)], { cls: 'lleno', amp: 0.06 }) +
      T(P.suave([[-2, 2.6], [0, 3.6], [2, 2.6]]), { cls: 'ln fino', amp: 0.06 }),
  )
export function ponArana(q, n, t, { x, y, r = 0, s = 1, o = 1, camina = 0 }) {
  pon(q(n), { x, y, r, sx: s, o })
  for (const i of [0, 1]) pon(q(n + 'p' + i), { r: (i ? 1 : -1) * (3 + 9 * camina) * Math.sin(t * (4 + 14 * camina)), sy: 1 + 0.06 * Math.sin(t * 3 + i) })
}
/** Una telaraña en la esquina de dos cosas: sale de (0, 0) hacia abajo y a la derecha. */
export const telarana = (n) => {
  const R = [8, 14.5, 21]
  const rayo = (g, r) => [Math.cos((g * Math.PI) / 180) * r, Math.sin((g * Math.PI) / 180) * r]
  return G(n, raya([2, 32, 60, 88].map((g) => L(0, 0, ...rayo(g, 25), 3)), 'ln fino', 0.12) + raya(R.map((r) => P.suave([2, 17, 32, 46, 60, 74, 88].map((g, i) => rayo(g, i % 2 ? r * 0.9 : r)))), 'ln fino', 0.12))
}
/** Una mosca. `t` le mueve las alas. */
export const mosca = (n) => G(n, G(n + 'al', T([P.elipse(-2.2, -2.4, 2.6, 1.3, 7), P.elipse(2.2, -2.4, 2.6, 1.3, 7)], { cls: 'ln fino', amp: 0.1 })) + T(P.elipse(0, 0, 2.6, 1.8, 7), { cls: 'lleno', amp: 0.1 }))
export function ponMosca(q, n, t, { x, y, o = 1, vuela = 1 }) {
  pon(q(n), { x, y, r: 16 * Math.sin(t * 9) * vuela, o })
  pon(q(n + 'al'), { sy: 1 - 0.75 * vuela * Math.abs(Math.sin(t * 60)) })
}
/** La bola de pasto seco que cruza los pueblos vacíos; (0, 0) es su centro. */
export const rodadora = (n, r = 16) => G(n, T([D(madeja(0, 0, r, 1, 0.4, 46)), D(madeja(0, 0, r * 0.86, 1, 3.1, 40))], { cls: 'ln fino', amp: 0.5 }))
/** Piernas de quien está sentado: cuelgan del asiento. Van en `encima`, delante del mueble. */
export const cuelgan = (n) => [0, 1].map((i) => G(n + 'p' + i, T(P.rect(-6.4, -7, 12.8, 44, 6), { cls: 'ln tapa', amp: 0.25 }) + T(P.suave([[-7, 42.5], [-7, 37], [-2, 34.6], [4, 36], [9, 40], [9, 42.5]], true), { cls: 'ln cabello', amp: 0.15 }))).join('')
/** (x, y) es la orilla del asiento. `mueve` (0 a 1) las columpia. */
export const ponPiernas = (q, n, t, { x, y, abre = 8.4, mueve = 0, alto = 1, o = 1 }) => [0, 1].forEach((i) => pon(q(n + 'p' + i), { x: x + (i ? abre : -abre), y, r: (i ? -2 : 2) + 13 * mueve * Math.sin(t * 5.4 + i * 2.6), sy: alto, o }))
/** Alguien sentado en el mueble del giro. El cuerpo va en `svg` (`sentado`) y lo de adelante, en `encima` (`regazo`). */
export const sentado = (g, k, cual = 0) => alguien(k, g.sienta[cual], 0.4)
export const regazo = (g, k) => (g.asiento.pies ? cuelgan(k) : '') + (g.capa || g.patas ? '' : brazo(k + 'i', 0.38) + brazo(k + 'd', 0.38))
/** `suelta` son sus manos, si hacen algo: [[x, y, pose?, codo?], [x, y, pose?, codo?]]. */
export function ponSentado(q, g, k, t, { x, y = g.asiento.y, r = 0, o = 1, mueve = 0.4, suelta }, pose) {
  if (!g.capa) entalla(q, k)
  const c = busto(q, k, { x, y, s: 0.4, r, o }, pose, true)
  if (g.asiento.pies) ponPiernas(q, k, t, { x, y: g.asiento.y + 8, mueve, o, alto: 0.98 })
  if (g.capa || g.patas) return c
  const [dx, my] = g.asiento.manos
  const [a, b] = suelta || []
  mano(q, k + 'i', c, -1, a || [x - dx, my], a?.[2] || PUNO, a?.[3] ?? -1, JUSTO)
  mano(q, k + 'd', c, 1, b || [x + dx, my], b?.[2] || PUNO, b?.[3] ?? 1, JUSTO)
  return c
}
/** El escritorio de la oficina. Lo dibuja cada escena, delante de quien se sienta. */
export const escritorio = () =>
  caja(388, 139, 172, 7.5, 1.5) + caja(440, 146.5, 68, 28, 1) + caja(396, 146.5, 44, 39.5, 1.5) + caja(508, 146.5, 44, 39.5, 1.5) + raya([L(396, 166, 440, 166), L(508, 166, 552, 166), L(414, 156, 422, 156, 2), L(414, 176, 422, 176, 2), L(526, 156, 534, 156, 2), L(526, 176, 534, 176, 2)], 'ln fino tenue')
/** Polvo que se levanta: `n0`, `n1`… Se mueve con `ponPolvo`. */
export const polvo = (n, k = 3, r = 4) => Array.from({ length: k }, (_, i) => G(n + i, T(P.circ(0, 0, r, 9), { cls: 'ln fino tapa', amp: 0.4 }))).join('')
export function ponPolvo(q, n, k, p, x, y, abre = 16) {
  for (let i = 0; i < k; i++) {
    const a = -Math.PI * (0.12 + (0.76 * i) / Math.max(1, k - 1))
    pon(q(n + i), { x: x + Math.cos(a) * abre * p, y: y + Math.sin(a) * abre * 0.7 * p, sx: 0.4 + 0.8 * p, o: p > 0 && p < 1 ? 1 - p : 0 })
  }
}
/** Las dos manos de alguien, en un solo renglón. `a` y `b` son [x, y, pose?, codo?]. */
export function manos(q, n, de, a, b, largo) {
  mano(q, n + 'i', de, -1, a, a[2] || PUNO, a[3] ?? -1, largo)
  mano(q, n + 'd', de, 1, b, b[2] || PUNO, b[3] ?? 1, largo)
}
/** Los nombres de las piezas de un brazo, para la lista `quita` de una escena resuelta. */
export const delBrazo = (n) => [n + 'a', n + 'm']
/** Gotas de susto que salen de una cabeza. */
export const sudor = (n) => chispas(n, 3)
export const ponSudor = (q, n, p, x, y) => [0, 1, 2].forEach((i) => pon(q(n + i), { x: x + (i - 1) * (9 + 9 * p), y: y - 8 * Math.sin(Math.PI * p) + (i === 1 ? -5 : 0), r: (i - 1) * 50, o: p > 0 && p < 1 ? 1 - p * p : 0 }))
