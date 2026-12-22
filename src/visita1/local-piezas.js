import Trazo from '../core/trazo-vivo.js'
import { actua, gente, mezclaPose } from './reparto-trazo.js'
import { cocinero, dueno, recepcionista, tendera } from './cortos-giro.js'

// Las piezas con las que se arma un local por dentro (local.js): la gente, de pie o sentada, sus
// brazos y sus manos, y las cosas que se repiten (mesas, copas, comandas, el celular). Las usan
// las escenas de cada giro (local-comida.js, local-resuelto.js…).

const { P, D, T, G, dedo, corre, capsula, manoSvg, dedos, mezcla, suave, rebota, salto, tramo, campana, pon, ve, forma } = Trazo

// Lo que comparten todas las escenas y decide `local.js`: 1 cuando algo los sorprende (se abre
// la fachada, los jala un hilo) y todos voltean con los ojos abiertos. `funde` va de 0 a 1 cuando
// se cambia de escena con la misma gente: nadie brinca de una pose a otra.
// `celu` es dónde queda el aparato que se enseña al final, y `quien`, el hombro de quien lo sostiene
export const sala = { susto: 0, lampara: 0, hora: 0, funde: 1, tableta: false, celu: null, quien: null }
export const CALMA = { gira: 0, mira: [0, 0], abre: 1, cejas: [0, 0, 0, 0], boca: [0, 0, 0], feliz: 0 }
export const SORPRESA = { mira: [0, 0], abre: 1.34, cejas: [-6, -5, -6, 5], boca: [0, 0, 0.32], feliz: 0 }
const REPOSO = { ...CALMA, dy: 0, brazo: 0, dedo: 0, palma: 0, va: 0, pelo: 0, rubor: 0 }
const poses = {} // la última pose de cada quien
let antes = {}
/** Guarda cómo está cada quien, para salir de ahí al cambiar de escena. */
export const recuerdaPoses = () => (antes = { ...poses })
export function act(q, k, pose) {
  let p = pose
  if (sala.susto > 0.01) p = { ...p, ...mezclaPose({ ...CALMA, ...p }, SORPRESA, sala.susto), dy: (p.dy || 0) - 9 * sala.susto }
  if (sala.funde < 1 && antes[k]) p = { ...p, ...mezclaPose({ ...REPOSO, ...antes[k] }, { ...REPOSO, ...p }, sala.funde) }
  poses[k] = p
  actua(q, k, p)
}
export const lim = (x, m = 1) => Math.max(-m, Math.min(m, x))

// ═══════════════ La gente ═══════════════

export const pelo = (pts) => T(P.suave(pts, true), { cls: 'ln cabello', amp: 0.7 })
export const fino = (formas, cls = 'ln fino') => T(formas, { cls, amp: 0.3 })
export const BIGOTE = P.suave([[135, 116], [143, 111.5], [150, 114], [157, 111.5], [165, 116], [157, 116.5], [150, 116], [143, 116.5]], true)

export const clienta = (k) =>
  gente(k, {
    pelo:
      pelo([[113, 90], [107, 114], [111, 138], [123, 140], [119, 118], [119, 100]]) +
      pelo([[187, 90], [193, 114], [189, 138], [177, 140], [181, 118], [181, 100]]) +
      pelo([[114, 98], [112, 78], [122, 62], [140, 55], [160, 55], [178, 62], [188, 78], [186, 98], [180, 86], [168, 78], [150, 80], [132, 78], [120, 86]]),
    pecho: fino([P.suave([[128, 149], [150, 168], [172, 149]])]),
  })
export const calvo = (k) =>
  gente(k, {
    pelo: pelo([[115, 106], [111, 94], [117, 83], [121, 94], [120, 107]]) + pelo([[185, 106], [189, 94], [183, 83], [179, 94], [180, 107]]) + T(BIGOTE, { cls: 'ln fino cabello', amp: 0.2 }),
    pecho: fino([P.poli([[137, 146], [150, 161], [163, 146]]), P.linea(150, 161, 150, 210, 4)]),
    ropa: 'tapa',
  })
export const joven = (k) =>
  gente(k, {
    pelo: T(P.suave([[116, 88], [117, 68], [132, 56], [150, 53], [168, 56], [183, 68], [184, 88], [150, 82]], true), { cls: 'ln cabello', amp: 0.5 }) + T(P.suave([[148, 84], [172, 80], [200, 84], [204, 90], [178, 91]], true), { cls: 'ln tapa', amp: 0.4 }),
    pecho: fino([P.suave([[132, 148], [150, 160], [168, 148]]), P.linea(141, 157, 140, 176, 3), P.linea(159, 157, 160, 176, 3)]),
  })
/** Ya con el sombrero puesto: este ya se iba. */
export const deSalida = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 100], [114, 86], [120, 78], [180, 78], [186, 86], [184, 100], [178, 88], [122, 88]]) +
      T(P.suave([[122, 74], [124, 46], [138, 38], [150, 44], [162, 38], [176, 46], [178, 74]], true), { cls: 'ln tapa', amp: 0.6 }) +
      T(P.elipse(150, 76, 50, 8, 16), { cls: 'ln tapa', amp: 0.4 }) +
      fino([P.suave([[123, 66], [150, 71], [177, 66]])]),
    pecho: fino([P.poli([[137, 146], [146, 176], [150, 161]]), P.poli([[163, 146], [154, 176], [150, 161]]), P.linea(150, 176, 150, 212, 4)]) + T(P.poli([[150, 158], [145, 152], [155, 152]], true), { cls: 'ln fino cabello', amp: 0.2 }),
  })
export const mesero = recepcionista
export const mesera = tendera

const piernas = (k) =>
  T(D(capsula([134, 208], [134, 314], 21)), { cls: 'ln tapa', amp: 0.4, n: k + 'l0' }) +
  T(D(capsula([166, 208], [166, 314], 21)), { cls: 'ln tapa', amp: 0.4, n: k + 'l1' }) +
  G(k + 'z0', T(P.elipse(0, 0, 16, 7.5, 10), { cls: 'ln cabello', amp: 0.3 })) +
  G(k + 'z1', T(P.elipse(0, 0, 16, 7.5, 10), { cls: 'ln cabello', amp: 0.3 }))
/** El mismo personaje, de pie: piernas, zapatos y mandil. Mide 266 de la cabeza a los pies. */
export const parado = (cuerpo) => (k) =>
  piernas(k) +
  cuerpo(k) +
  T(P.poli([[109, 200], [191, 200], [194, 262], [106, 262]], true), { cls: 'ln tapa', amp: 0.4 }) +
  fino([P.linea(136, 220, 164, 220, 3), P.linea(136, 220, 138, 238, 3), P.linea(164, 220, 162, 238, 3), P.linea(138, 238, 162, 238, 3)], 'ln fino tenue')
/** De pie, pero de cliente: camisa por fuera en vez de mandil. `tela` es la clase de esa camisa, si no es clara. */
export const deCalle = (cuerpo, tela = 'ln tapa') => (k) => piernas(k) + cuerpo(k) + T(P.suave([[107, 196], [107, 200], [106, 226], [150, 231], [194, 226], [193, 200], [193, 196]]), { cls: tela, amp: 0.4 })
/** De pie y con las manos en las bolsas: para quien nomás espera. Trae sus brazos puestos, no hay que moverlos. */
export const enFila = (cuerpo) => (k) =>
  deCalle(cuerpo)(k) + [-1, 1].map((l) => T(D(tubo([[36, 162], [44, 170], [49, 184], [49, 200], [41, 220]].map(([x, y]) => [150 + l * x, y]), 17)), { cls: 'ln tapa', amp: 0.3 })).join('')
/** De pie y de vestido. */
export const deVestido = (cuerpo) => (k) => piernas(k) + cuerpo(k) + ['ln tapa', 'blq'].map((cls) => T(P.poli([[108, 196], [192, 196], [207, 272], [93, 272]], true), { cls, amp: 0.4 })).join('')
// El torso de siempre es un busto, ancho de abajo. De pie necesita talle.
export const TALLE = [[107, 218], [105, 190], [109, 165], [129, 149.5], [150, 145.5], [171, 149.5], [191, 165], [195, 190], [193, 218]]
export const PIE = 108 // de la cintura al piso, para una persona de pie
/** Le hace talle y le quita el brazo de siempre: ya no es un busto, es alguien de cuerpo entero. */
export function entalla(q, k) {
  const torso = q(k + 'torso')
  if (torso._talle) return
  torso._talle = true
  forma(torso, TALLE)
  forma(q(k + 'tinte'), TALLE)
  forma(q(k + 'tblq'), corre(TALLE, 6, 6))
  manco(q, k)
}
/** Da el paso: `f` es en qué va la zancada y `a` qué tan larga es. */
export function camina(q, k, f, a = 1) {
  entalla(q, k)
  for (const i of [0, 1]) {
    const g = f + i * Math.PI
    const pie = [134 + 32 * i + 30 * a * Math.sin(g), 314 - 13 * a * Math.max(0, Math.cos(g))]
    forma(q(k + 'l' + i), capsula([134 + 32 * i, 208], pie, 21))
    pon(q(k + 'z' + i), { x: pie[0] + 5, y: pie[1] + 8 })
  }
}

/** Alguien en el lugar: se coloca con `pon(q(k + 'W'), …)`, donde (x, y) es su cintura. */
export const alguien = (k, cuerpo, s = 0.42) => G(k + 'W', `<g class="ps" transform="scale(${s}) translate(-150 -214)">${cuerpo(k)}</g>`)
/** Quita el brazo de siempre, cuando la escena le pone otros. */
export function manco(q, k) {
  if (q(k + 'ante')._sin) return
  q(k + 'ante')._sin = true
  for (const n of ['ante', 'manga', 'm']) {
    const el = q(k + n)
    el.style.display = 'none'
    for (const x of [el, ...el.querySelectorAll('[data-hv]')]) if (x._v) x._v.duerme = x._v.nunca = x._v.fuera = true
  }
}
/** Guarda a alguien que todavía no sale (los invitados que llegan cuando ya se resolvió): ni se ve
 *  ni se calcula, aunque se prenda la luz de su cuarto. */
export function guarda(g, si) {
  if (g._guarda === si) return
  g._guarda = si
  g.style.display = si ? 'none' : ''
  for (const x of g.querySelectorAll('[data-hv]')) if (x._v) x._v.duerme = x._v.nunca = si || !!x._v.fuera
}

/** Un tubo de ancho `w` que sigue unos puntos: un brazo, una tira de papel. `w` puede ser una función
 *  de 0 (donde empieza) a 1 (donde acaba). */
export function tubo(pts, w) {
  const n = pts.length
  const lado = pts.map((_, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]]
    const l = (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * 2
    const m = typeof w === 'function' ? w(i / (n - 1)) : w
    return [(-(b[1] - a[1]) / l) * m, ((b[0] - a[0]) / l) * m]
  })
  return [...pts.map((p, i) => [p[0] + lado[i][0], p[1] + lado[i][1]]), ...pts.map((p, i) => [p[0] - lado[i][0], p[1] - lado[i][1]]).reverse()]
}
/** Un brazo libre, de hombro a muñeca, con el puño de la galería. El codo se dobla solo. `tela` es la
 *  clase de la ropa, si no es clara, y `manga`, la de una manga corta. */
export const brazo = (n, s = 0.4, { tela = 'ln tapa', manga = '' } = {}) =>
  T(D(Array.from({ length: 14 }, (_, i) => [i, i % 3])), { cls: tela, amp: 0.2, n: n + 'a' }) +
  (manga ? T(D(Array.from({ length: 8 }, (_, i) => [i, i % 3])), { cls: manga, amp: 0.2, n: n + 's' }) : '') +
  G(n + 'm', `<g class="ps" transform="scale(${s})">${manoSvg(n + 'f')}</g>`)
export function dobla(q, n, hombro, mano, lado = 1, largo = 18, w = 7.6, pose = null) {
  const puno = q(n + 'm')
  if (puno._cel) {
    puno._cel = false
    ve(puno, 1)
  }
  let dx = mano[0] - hombro[0]
  let dy = mano[1] - hombro[1]
  let d = Math.hypot(dx, dy) || 0.01
  const alcanza = largo * 2 - 0.4
  if (d > alcanza) {
    dx *= alcanza / d
    dy *= alcanza / d
    d = alcanza
  }
  const m = [hombro[0] + dx, hombro[1] + dy]
  const h = Math.sqrt(largo * largo - (d * d) / 4)
  // el punto que jala la curva: el doble de lejos que el codo, para que pase por él. `lado` también
  // puede ser ese punto, cuando el antebrazo tiene que subir desde un codo que queda abajo.
  const c = Array.isArray(lado) ? lado : [hombro[0] + dx / 2 - (dy / d) * h * 1.7 * lado, hombro[1] + dy / 2 + (dx / d) * h * 1.7 * lado]
  const eje = Array.from({ length: 7 }, (_, i) => {
    const p = i / 6
    return [0, 1].map((j) => (1 - p) ** 2 * hombro[j] + 2 * p * (1 - p) * c[j] + p * p * m[j])
  })
  forma(q(n + 'a'), tubo(eje, w))
  const manga = q(n + 's')
  if (manga) forma(manga, tubo(eje.slice(0, 4), (typeof w === 'function' ? w(0) : w) * 1.3))
  pon(q(n + 'm'), { x: m[0], y: m[1], r: (Math.atan2(m[1] - eje[5][1], m[0] - eje[5][0]) * 180) / Math.PI + 90 + (pose?.r || 0) })
  dedos(q, n + 'f', pose || PUNO)
  return m
}
// Las poses de una mano (ver `dedos` en el motor)
export const PUNO = {}
export const PALMA = { i: 1, m: 1, a: 1, g: 1, abre: 0.7 }
export const VISERA = { i: 1, m: 1, a: 1, g: 0.3 }
export const SENALA = { i: 1 }
export const VA = { va: 1 }
/** Entre el puño y una pose. */
export const aMedias = (pose, p) => Object.fromEntries(Object.entries(pose).map(([k, v]) => [k, v * p]))
export const verBrazo = (q, n, o) => ['a', 's', 'm'].forEach((x) => q(n + x) && ve(q(n + x), q(n + x)._cel ? 0 : o))
/** Lo que trae agarrado ya viene con su mano: la del brazo se esconde hasta que lo suelte. */
export function sinPuno(q, n) {
  q(n + 'm')._cel = true
  ve(q(n + 'm'), 0)
}
/** Dónde queda el hombro de alguien de pie en (x, y), de tamaño `s` y girado `r` grados. */
export function hombro(x, y, s, r, lado) {
  const g = (r * Math.PI) / 180
  const [px, py] = [lado * 38 * s, -47 * s]
  return [x + px * Math.cos(g) - py * Math.sin(g), y + px * Math.sin(g) + py * Math.cos(g)]
}

/** Alguien de cuerpo entero, con rodillas: las piernas van aparte (`pierna`) y el cuerpo se coloca con `k + 'W'`. */
export const deCuerpo = (k, cuerpo, mandil = true) =>
  [0, 1].map((i) => T(D(Array.from({ length: 14 }, (_, j) => [j, j % 3])), { cls: 'ln tapa', amp: 0.25, n: k + 'l' + i }) + G(k + 'z' + i, T(P.suave([[-6, 2.6], [-6.2, -1.4], [-2, -3.4], [3, -2.6], [8, -0.6], [9.4, 2.6]], true), { cls: 'ln cabello', amp: 0.15 }))).join('') +
  G(k + 'W', `<g class="ps" transform="scale(0.42) translate(-150 -214)">${cuerpo(k)}${mandil ? G(k + 'md', T(P.poli([[109, 200], [191, 200], [194, 262], [106, 262]], true), { cls: 'ln tapa', amp: 0.4 }) + raya([L(136, 220, 164, 220, 3), L(136, 220, 138, 238, 3), L(164, 220, 162, 238, 3), L(138, 238, 162, 238, 3)], 'ln fino tenue')) : ''}</g>`)
/** Una pierna de la cadera al pie: la rodilla se dobla sola, hacia adelante. */
export function pierna(q, n, cad, pie, giro) {
  const [dx, dy] = [pie[0] - cad[0], pie[1] - cad[1]]
  const d = Math.hypot(dx, dy) || 0.01
  const l = Math.max(23.6, d * 0.505)
  const h = Math.sqrt(l * l - (d * d) / 4)
  const c = [cad[0] + dx / 2 + (dy / d) * h * 1.7, cad[1] + dy / 2 - (dx / d) * h * 1.7]
  const eje = Array.from({ length: 7 }, (_, i) => ((p) => [0, 1].map((j) => (1 - p) ** 2 * cad[j] + 2 * p * (1 - p) * c[j] + p * p * pie[j]))(i / 6))
  forma(q(n), tubo(eje, (p) => 9.6 - 1.6 * p))
  pon(q(n.replace('l', 'z')), { x: pie[0] + 1, y: pie[1] + 1.4, r: giro })
}

// ═══════════════ Las cosas ═══════════════

export const L = (x1, y1, x2, y2, n) => P.linea(x1, y1, x2, y2, n)
export const caja = (x, y, w, h, r = 2, cls = 'ln tapa', amp = 0.25) => T(P.rect(x, y, w, h, r), { cls, amp })
export const raya = (formas, cls = 'ln fino', amp = 0.2) => T(formas, { cls, amp })
/** Mesa con mantel; (x, y) es el centro de la tapa. */
export const mesa = (x, y, w, piso, cae = 25) =>
  T([L(x, y + cae, x, piso - 3), L(x - 17, piso - 1.5, x + 17, piso - 1.5)], { cls: 'ln', amp: 0.25 }) +
  T(P.poli([[x - w / 2, y], [x + w / 2, y], [x + w / 2 + 4, y + cae], [x - w / 2 - 4, y + cae]], true), { cls: 'ln tapa', amp: 0.3 }) +
  raya([-0.36, -0.12, 0.12, 0.36].map((p) => L(x + w * p, y + 7, x + w * p * 1.05, y + cae - 2, 3)), 'ln fino tenue')
export const copa = (x, y) => raya([P.suave([[x - 4.2, y - 15], [x - 3.8, y - 9.5], [x, y - 7], [x + 3.8, y - 9.5], [x + 4.2, y - 15]]), L(x, y - 7, x, y - 0.6, 3), L(x - 3.2, y - 0.5, x + 3.2, y - 0.5, 3)])
export const plato = (x, y, r = 13) => T([P.elipse(x, y - 1.6, r, 2.7, 12), P.elipse(x, y - 1.9, r * 0.6, 1.3, 9)], { cls: 'ln fino', amp: 0.2 })
/** La charola con su campana: el origen es el centro de la charola. */
export const charola = (n) => G(n, T(P.arco(-3, -1.5, 9.5, 180, 360, 8), { cls: 'ln tapa', amp: 0.2 }) + T(P.circ(-3, -12.4, 1.5, 6), { cls: 'ln', amp: 0.1 }) + raya([P.suave([[9, -2], [9, -8], [13, -8], [13, -2]])]) + T(P.elipse(0, 0, 19, 2.6, 12), { cls: 'ln tapa', amp: 0.2 }))
/** Rayas de velocidad: salen hacia atrás de quien pasa. */
export const prisa = (n) => G(n, raya([L(0, -58, -30, -58), L(4, -34, -42, -34), L(0, -10, -26, -10), L(2, 18, -34, 18)], 'ln fino tenue'))
export const duda = (n) => G(n, T(P.suave([[-5, -6], [-4.4, -10.5], [0, -12.6], [4.4, -10.5], [4.4, -6.4], [0.7, -2.8], [0, 1.4]]), { cls: 'ln', amp: 0.25 }) + '<circle class="lleno" cx="0" cy="6.4" r="1.7"/>')
export const zeta = (n) => G(n, T(P.poli([[-3.4, -4], [3.4, -4], [-3.4, 4], [3.4, 4]]), { cls: 'ln fino', amp: 0.2 }))
export const bola = (n, r = 4) => G(n, T(P.circ(0, 0, r, 9), { cls: 'ln fino tapa', amp: 0.4 }))
/** Rayitos de un golpe, alrededor de (0, 0). */
export const destello = (n, a, b, k = 9, cls = 'ln fino') =>
  G(n, T(Array.from({ length: k }, (_, i) => L(Math.cos((i / k) * 6.283 + 0.3) * a, Math.sin((i / k) * 6.283 + 0.3) * a, Math.cos((i / k) * 6.283 + 0.3) * b, Math.sin((i / k) * 6.283 + 0.3) * b, 3)), { cls, amp: 0.2 }))
/** Una comanda; el origen es de donde cuelga. */
export const comanda = (n) => G(n, T(P.poli([[-7.5, 0], [7.5, 0], [7.5, 21], [4, 19], [0.5, 21.5], [-3, 19], [-7.5, 21]], true), { cls: 'ln papel', amp: 0.25 }) + raya([L(-4.5, 5, 4.5, 5, 3), L(-4.5, 9.4, 3, 9.4, 3), L(-4.5, 13.8, 4, 13.8, 3)], 'ln tintero', 0.12))

/**
 * El celular, de frente a la cámara: el origen es su centro y mide 19 × 34. Trae la mano de quien
 * lo sostiene, dibujada en sus mismas medidas: así crece con él cuando lo acercan a la cámara.
 * `ponCelular` lo voltea: con `cara` en 0 se ve la espalda y en 1 la pantalla. Si la solución
 * corre en una tableta (`sala.tableta`), al voltearse ya es una tableta (TABLETA).
 *
 * La mano se dibuja como la de su lado derecho (la de la izquierda se voltea): de frente, el
 * pulgar sube por la orilla de adentro, las yemas asoman por la de afuera y abajo se ve la palma.
 * De espaldas se ve el dorso: los dedos cruzan por atrás del aparato y el pulgar asoma por la
 * orilla. Por eso el brazo llega sin mano, hasta el puño de la manga (`traeCel`, `ensena`).
 */
export const TABLETA = [46, 32.6]
/** Dónde queda la muñeca de quien lo enseña, contada desde el centro del aparato. */
export const MUNECA = 24.6
const yema = (y) => dedo([[12.4, y + 0.5], [10, y], [7.6, y - 0.5]], [5.4, 5.4, 5], true)
const PALMA_ATRAS = () => T(P.suave([[-5.6, MUNECA], [-11.4, 21.6], [-14, 16.6], [-12.6, 8], [-6, 2], [6, 2], [9.4, 5], [11.2, 12], [9.4, 19.4], [5.6, MUNECA]], true), { cls: 'ln tapa', amp: 0.16 })
const MANGA = () => T(P.rect(-7.4, MUNECA - 2.6, 14.8, 5.8, 2.2), { cls: 'ln tapa', amp: 0.15 })
const DORSO = () => T(P.suave([[-5.6, MUNECA], [-7.2, 19.6], [-6.4, 13.4], [2, 11], [12.6, 11.6], [14.4, 16], [10.2, 21], [5.6, MUNECA]], true), { cls: 'ln tapa', amp: 0.14 })
export const celular = (n, final = false) => {
  const [w, h] = TABLETA
  const cuadro = (x, y) => P.rect(x, y, 7.4, 6.6, 0.9)
  return G(
    n,
    G(n + 'a', PALMA_ATRAS()) +
    G(n + 't', T(D(dedo([[11.6, 6.4], [13, 0.4], [10.6, -5.4]], [6, 5.8, 5.2], false), false), { cls: 'ln tapa', amp: 0.12 })) +
    G(
      n + 'f',
      T(P.rect(-9.5, -17, 19, 34, 3.6), { cls: 'ln tapa', amp: 0.15 }) +
        G(
          n + 'c',
          T(P.rect(-7.3, -14.2, 14.6, 28.4, 1.8), { cls: 'ln papel', amp: 0.1 }) +
            raya([L(-5, -10.4, 2.6, -10.4, 2)], 'ln tintero', 0.06) +
            raya([P.rect(-5, -7, 4.4, 6, 0.8), P.rect(0.7, -7, 4.4, 6, 0.8), P.rect(-5, 0.8, 4.4, 6, 0.8), P.rect(0.7, 0.8, 4.4, 6, 0.8)], 'ln tintero', 0.06) +
            T(P.rect(-5, 8.8, 10.1, 3.6, 1.6), { cls: 'azul', amp: 0.06 }),
        ) +
        G(n + 'e', T(P.circ(-5, -12.4, 1.7, 7), { cls: 'ln fino', amp: 0.1 })),
    ) +
      G(
        n + 'd',
        T(D(dedo([[-10.9, 16.2], [-13, 10], [-11.8, 3.6], [-8.4, -1.8]], [6.2, 6.4, 6, 5.4], false), false), { cls: 'ln tapa', amp: 0.12 }) +
          T([8.6, 2.8, -3].map((y) => D(yema(y))), { cls: 'ln tapa', amp: 0.12 }),
      ) +
      G(n + 'o', DORSO() + T([1, 6.7, 12.4].map((y) => D(dedo([[12.6, y + 1.4], [2, y + 0.6], [-8.4, y]], [5.8, 5.6, 5.2], true))), { cls: 'ln tapa', amp: 0.12 })) +
      (final
        ? G(
            n + 'b',
            T(P.rect(-w / 2, -h / 2, w, h, 3), { cls: 'ln tapa', amp: 0.15 }) +
              T(P.rect(-w / 2 + 2.4, -h / 2 + 2.4, w - 4.8, h - 4.8, 1.6), { cls: 'ln papel', amp: 0.1 }) +
              raya([L(-17, -9.6, -6, -9.6, 2), L(12, -5, 17, -5, 2), L(12, -1.4, 17, -1.4, 2), L(12, 2.2, 15.4, 2.2, 2)], 'ln tintero', 0.06) +
              raya([cuadro(-17, -6.4), cuadro(-7.6, -6.4), cuadro(1.8, -6.4), cuadro(-17, 2.4), cuadro(-7.6, 2.4), cuadro(1.8, 2.4)], 'ln tintero', 0.06) +
              T(P.rect(11.6, 6, 6.4, 3.4, 1.5), { cls: 'azul', amp: 0.06 }) +
              G(n + 'bd', T(D(dedo([[-9.4, 20.6], [-9.6, 15.6], [-6.4, 10.6]], [6.6, 6.2, 5.6], false), false), { cls: 'ln tapa', amp: 0.12 })),
          )
        : '') +
      G(n + 'u', MANGA()),
  )
}
/** `lado` es de qué mano está: 1 la que queda a la derecha de su cuerpo, −1 la de la izquierda y 0
 *  si nadie lo sostiene (en el buró). */
export function ponCelular(q, n, { x, y, r = 0, s = 1, cara = 1, o = 1, lado = 1 }) {
  const g = Math.max(0.17, Math.abs(1 - 2 * cara)) // de canto todavía tiene grueso
  const tableta = q(n + 'b') // solo la trae el que se enseña al final
  const deTableta = tableta && cara > 0.5 && sala.tableta
  pon(q(n), { x, y, r, sx: s * (deTableta ? 0.9 : 1), o })
  // gira nada más el aparato: la mano que lo voltea se queda entera
  pon(q(n + 'f'), { sx: g, sy: 1, o: deTableta ? 0 : 1 })
  if (tableta) pon(tableta, { sx: g, sy: 1, o: deTableta ? 1 : 0 })
  ve(q(n + 'c'), cara > 0.5 ? 1 : 0)
  ve(q(n + 'e'), cara > 0.5 ? 0 : 1)
  for (const [m, si] of [['a', cara > 0.5], ['u', true], ['t', cara <= 0.5], ['o', cara <= 0.5], ['d', cara > 0.5 && !deTableta], ['bd', deTableta]]) {
    const el = q(n + m)
    if (!el) continue
    ve(el, lado && si ? 1 : 0)
    pon(el, { sx: (lado || 1) / (m === 'bd' ? g : 1), sy: 1 })
  }
}
/** Dónde queda la muñeca de quien trae un celular en (x, y), de tamaño `s` y girado `r` grados. */
export function enMuneca(x, y, s, r = 0) {
  const [a, l] = [(r * Math.PI) / 180, MUNECA * s - 1]
  return [x - Math.sin(a) * l, y + Math.cos(a) * l]
}
/** Alguien con su celular en la mano: coloca el aparato y dobla el brazo hasta su muñeca. La mano es
 *  la del aparato, así que nunca salen dos. Con la mano abajo del hombro, el codo queda afuera. */
export function traeCel(q, n, ph, de, lado, { x, y, s = 0.5, r = 0, cara = 0, o = 1, codo, largo } = {}) {
  ponCelular(q, ph, { x, y, s, r, cara, lado, o })
  const a = enMuneca(x, y, s, r)
  const h = hombro(de.x, de.y, de.s, de.r, lado)
  const cabe = Math.min(47 * de.s, Math.hypot(a[0] - h[0], a[1] - h[1]) * 0.6 + 4.4)
  const m = mano(q, n, de, lado, a, PUNO, codo ?? lado * mezcla(-1, 1, tramo(h[1] - a[1], -3, 13)), largo ?? cabe)
  if (o > 0) sinPuno(q, n)
  return m
}
/** La palomita de Soma: azul, se escribe de un trazo. El origen es su centro. */
export const palomita = (n, s = 1) => G(n, T(P.poli([[-8 * s, 0], [-2 * s, 6.4 * s], [9 * s, -7.6 * s]]), { cls: 'ln ln-azul tz grueso', amp: 0.2, n: n + 't' }))
/** Un plato servido, con su campana y su vapor. El origen es donde se apoya. */
export const servido = (n) =>
  G(
    n,
    T(P.elipse(0, -1.8, 20, 3.4, 14), { cls: 'ln tapa', amp: 0.15 }) +
      T(P.suave([[-12, -3], [-11, -9], [-5, -12], [1, -9.5], [6, -12], [11.6, -8], [12, -3]], true), { cls: 'ln tapa', amp: 0.25 }) +
      [0, 1, 2].map((i) => T(D(Array.from({ length: 5 }, (_, j) => [i * 7 - 7, -15 - j * 4]), false), { cls: 'ln fino tenue', amp: 0.3, n: n + 'v' + i })).join('') +
      G(n + 'k', T(P.arco(0, -3, 16, 180, 360, 9), { cls: 'ln tapa', amp: 0.2 }) + T(L(-16.6, -3, 16.6, -3), { cls: 'ln', amp: 0.15 }) + T(P.circ(0, -21, 2, 7), { cls: 'ln tapa', amp: 0.1 })),
  )
/** `abre` (0 a 1) levanta la campana; `t` mueve el vapor. */
export function ponServido(q, n, { x, y, s = 1, sy = s, abre = 0, t = 0, o = 1 }) {
  pon(q(n), { x, y, sx: s, sy, o })
  pon(q(n + 'k'), { x: 13 * abre, y: -26 * abre, r: 38 * abre, ox: 16, oy: -3, o: 1 - tramo(abre, 0.6, 1) })
  for (const i of [0, 1, 2]) {
    forma(q(n + 'v' + i), Array.from({ length: 5 }, (_, j) => [i * 7 - 7 + 2 * Math.sin(j * 1.3 - t * 4 + i * 2), -15 - j * 4]))
    ve(q(n + 'v' + i), 0.6 * tramo(abre, 0.4, 1) * (0.6 + 0.4 * Math.sin(t * 2 + i)))
  }
}
/** Tres ondas azules que salen de (0, 0) hacia la derecha (o hacia donde se gire). */
export const ondas = (n) => [0, 1, 2].map((i) => T(P.arco(0, 0, 7 + i * 5.5, -38, 38, 6), { cls: 'ln ln-azul', amp: 0.15, n: n + i })).join('')
/** Las zetas suben y se desvanecen, una tras otra. */
export function duermeZ(q, k, t, x, y, si) {
  for (const i of [0, 1, 2]) {
    const p = (((t * 0.62 + i / 3) % 1) + 1) % 1
    pon(q(k + i), { x: x + 5 * i * 0 + 13 * p + 3 * Math.sin(p * 7 + i), y: y - 30 * p, r: 12 * Math.sin(p * 6), sx: 0.55 + 0.75 * p, o: si * salto(p) })
  }
}

/** Puntos con las esquinas vivas, para los trazos que cambian de forma. */
export const esquinas = (pts) => pts.flatMap((p) => [p, p])
/** Un vaso; el origen es el centro de su base. `llena` le pone el nivel (0 a 1). */
export const vaso = (n) => G(n, T(D(esquinas([[-4.6, -1], [4.6, -1], [4.6, 0], [-4.6, 0]])), { cls: 'lleno', amp: 0.15, n: n + 'q' }) + raya([P.poli([[-6.6, -17], [-5, 0], [5, 0], [6.6, -17]])], 'ln', 0.12))
export function llena(q, n, v) {
  const h = 15.4 * Math.min(1, Math.max(0.03, v))
  const a = 4.4 + 1.3 * (h / 15.4)
  forma(q(n + 'q'), esquinas([[-a, -h], [a, -h], [4.4, -0.8], [-4.4, -0.8]]))
  ve(q(n + 'q'), v > 0.02 ? 1 : 0)
}
/** Gotas sueltas: `n0`, `n1`… */
export const chispas = (n, k) => Array.from({ length: k }, (_, i) => G(n + i, T(P.suave([[0, -3.6], [2.1, 0.4], [0, 2.7], [-2.1, 0.4]], true), { cls: 'lleno', amp: 0.1 }))).join('')

/** El gato de Soma: no hace nada, pero voltea cuando algo pasa. Sale en la intro, en la banqueta y en
 *  la despedida. Mide unos 45 de alto; el origen es donde se sienta. */
export const gato = (n = 'gato') =>
  G(
    n,
    T(D([[14, -2], [22, -4], [26, -12], [21, -18], [24, -23]], false), { cls: 'ln', amp: 0.3, n: n + 'Cola' }) +
      T(P.suave([[-9, 0], [-10, -12], [-6, -21], [3, -22], [11, -14], [14, -3], [12, 0]], true), { cls: 'ln tapa', amp: 0.3 }) +
      G(n + 'Cab', T(P.suave([[-9, -4], [-10.5, -13], [-7.5, -9.5], [-1, -10.5], [4.5, -9.5], [7.5, -13], [6.5, -4], [3, 1], [-5, 1]], true), { cls: 'ln tapa', amp: 0.25 }) + `<ellipse class="lleno" data-n="${n}Oi" cx="-5" cy="-4.4" rx="1.2" ry="1.5"/><ellipse class="lleno" data-n="${n}Od" cx="2" cy="-4.4" rx="1.2" ry="1.5"/>` + T([L(-12, -2, -7, -2.6, 2), L(9, -2, 4, -2.6, 2)], { cls: 'ln fino tenue', amp: 0.1 })),
  )
/** `susto` (0 a 1) le abre los ojos y `voltea` lo hace mirar de un lado a otro. */
export function mueveGato(q, t, { n = 'gato', x = 0, y = 0, s = 1, susto = 0, voltea = 0 } = {}) {
  const c = 0.5 + 0.5 * Math.sin(t * 1.3)
  pon(q(n), { x, y, sx: s })
  forma(q(n + 'Cola'), [[13, -2], [21, -3 - 2 * c], [26, -10 - 4 * c], [21 + 4 * c, -17 - 3 * c], [25 + 5 * Math.sin(t * 1.3 + 1), -23]])
  pon(q(n + 'Cab'), { x: -2 - 1.6 * susto + 1.4 * voltea * Math.sin(t * 0.5), y: -19 - 3 * susto, r: -5 + 4 * Math.sin(t * 0.6) - 6 * susto })
  const ry = (1.5 * (t % 3.7 < 0.14 ? 0.15 : 1 + 0.5 * susto)).toFixed(2)
  for (const o of ['Oi', 'Od']) {
    const el = q(n + o)
    if (el._ry !== ry) el.setAttribute('ry', (el._ry = ry))
  }
}

// ═══════════════ Atajos para escribir escenas ═══════════════

/** Algo que empieza entre `a` y `b` y termina entre `c` y `d`: 0 → 1 → 0. */
export const entre = (t, a, b, c, d) => suave(tramo(t, a, b)) * (1 - suave(tramo(t, c, d)))
/** Un valor (o varios) que pasa por sus claves: [[segundo, valor, curva?], …]. La curva es la de llegada a esa clave. */
export function ruta(t, claves, curva = suave) {
  let i = 0
  while (i < claves.length - 1 && t >= claves[i + 1][0]) i++
  const [t0, a] = claves[i]
  const sigue = claves[i + 1]
  if (!sigue || t <= t0) return a
  const p = (sigue[2] || curva)(tramo(t, t0, sigue[0]))
  return Array.isArray(a) ? a.map((v, j) => mezcla(v, sigue[1][j], p)) : mezcla(a, sigue[1], p)
}
/** Una sacudida: `veces` por segundo, entre `a` y `b`. */
export const tiembla = (t, a, b, veces = 8) => Math.sin(t * veces * 6.283) * tramo(t, a, a + 0.08) * (1 - tramo(t, b - 0.08, b))

/** Una cara, sumando ánimos de 0 a 1: `g` gusto, `e` hartazgo, `p` pena, `s` susto. `abre` es la boca. */
export const cara = ({ g = 0, e = 0, p = 0, s = 0, abre = 0 }) => {
  const sube = -3 * g + 3 * e - 2.5 * p - 6 * s
  const gira = 10 * e - 9 * p - 5 * s
  return { cejas: [sube, gira, sube, -gira], boca: [0, 0.85 * g - 0.5 * e - 0.55 * p, abre + 0.35 * s] }
}
/** Respirar y parpadear sin pensarlo, cada quien a su ritmo. `abre` es qué tan abiertos trae los ojos. */
export const vive = (t, i = 0, abre = 1) => ({ resp: 0.012 * Math.sin(t * 2.3 + i * 1.7), abre: abre * (1 - 0.92 * campana((((t + i * 1.37) % 3.3) + 3.3) % 3.3, 1.9, 0.08)) })

/** Alguien de pie sobre `piso`: `f` y `a` son su zancada (ver `camina`). Devuelve de dónde le salen los brazos. */
export function dePie(q, n, { x, piso = 380, s = 0.42, lado = 1, r = 0, sube = 0, f = 0, a = 0, o = 1 }, pose) {
  const y = piso - PIE * s - sube
  pon(q(n + 'W'), { x, y, sx: lado, sy: 1, r, o })
  camina(q, n, f, a)
  act(q, n, pose)
  return { x, y, s, r, o }
}
/** Alguien de medio cuerpo, sentado o detrás de un mueble; (x, y) es su cintura. `suelto`: trae sus propios brazos. */
export function busto(q, n, { x, y, s = 0.42, lado = 1, r = 0, o = 1 }, pose, suelto = false) {
  if (suelto) manco(q, n)
  pon(q(n + 'W'), { x, y, sx: lado, sy: 1, r, o })
  act(q, n, pose)
  return { x, y, s, r, o }
}
/** Con este largo el brazo mide lo que haga falta: se estira hasta donde vaya la mano y el codo nunca cuelga. */
export const JUSTO = -1
/** Su mano va a `a`. `lado` es el hombro (−1 el de la izquierda, 1 el de la derecha) y `codo`, para dónde se dobla.
 *  `largo` también puede ser una función del largo justo. */
export function mano(q, n, de, lado, a, pose = PUNO, codo = lado, largo, w = 18 * de.s) {
  q(n + 'm')._cel = false
  verBrazo(q, n, de.o)
  const h = hombro(de.x, de.y, de.s, de.r, lado)
  const d = Math.hypot(a[0] - h[0], a[1] - h[1])
  const justo = Math.max(14 * de.s, d * 0.53 + 2)
  let mide = largo === JUSTO ? justo : typeof largo === 'function' ? largo(justo) : largo
  // cuando el brazo nomás cuelga, casi no dobla el codo
  if (largo === undefined) mide = mezcla(47 * de.s, justo * 1.04, tramo((a[1] - h[1]) / (d || 1), 0.62, 0.9))
  return dobla(q, n, h, a, codo, mide, w, pose)
}
/** El final de todas las resueltas: el celular pasa de la mano a la cámara, dándose la vuelta.
 *  `de` y `a` son [x, y, tamaño] y `lado`, la mano que lo trae; devuelve dónde va, qué tan
 *  adelante, de qué tamaño y qué tan girado, que es lo que pide `sostiene`. */
export function presenta(q, n, t, t0, de, a, r = 0, lado = 1) {
  const p = suave(tramo(t, t0, t0 + 0.42))
  const x = mezcla(de[0], a[0], p)
  const y = mezcla(de[1], a[1], p) - 10 * salto(p) + (p === 1 ? 0.8 * Math.sin(t * 2.4) : 0)
  const s = mezcla(de[2], a[2], rebota(tramo(t, t0, t0 + 0.55)))
  const gira = mezcla(r, 0, p) + 5 * salto(p)
  ponCelular(q, n, { x, y, s, r: gira, cara: tramo(t, t0 + 0.08, t0 + 0.34), lado })
  return [x, y, p, s * (sala.tableta ? 0.9 : 1), gira]
}
// De la bolsa a la cámara: la muñeca queda debajo del aparato y el antebrazo se ensancha, porque
// se está acercando a quien mira.
const muneca = ([x, y, , s, r]) => enMuneca(x, y, s, r)
const cerca = (w, p) => (k) => w * (1 + 0.85 * p * k * k)
/** El brazo de quien enseña el aparato. `h` es su hombro y `donde`, lo que devolvió `presenta`. */
export function sostiene(q, n, h, donde, codo, largo, w = 7.6) {
  if (donde[2] === 1) sala.quien = h
  const m = dobla(q, n, h, muneca(donde), codo, largo, cerca(w, donde[2]), PUNO)
  sinPuno(q, n)
  return m
}
/** Lo mismo, con la mano que lo sostiene: sale en `desde` y queda en `a`. `suple` es el brazo de ese
 *  mismo lado que traía hasta entonces: se quita justo cuando entra este. */
export function ensena(q, n, quien, lado, t, t0, de, a, { codo = lado, r = 0, desde = t0 - 0.1, largo, suple } = {}) {
  const donde = presenta(q, n + 'ph', t, t0, de, a, r, lado)
  const p = donde[2]
  ve(q(n + 'ph'), tramo(t, desde, desde + 0.1))
  if (p === 1) sala.quien = hombro(quien.x, quien.y, quien.s, quien.r, lado)
  // `largo` puede ser [al empezar, al enseñarlo]: así el codo no le cuelga cuando lo trae cerca
  const m = mano(q, n + 'pm', quien, lado, muneca(donde), PUNO, codo, Array.isArray(largo) ? mezcla(...largo, p) : largo, cerca(18 * quien.s, p))
  sinPuno(q, n + 'pm')
  if (t < desde) verBrazo(q, n + 'pm', 0)
  else if (suple) verBrazo(q, suple, 0)
  return m
}
/** Las piezas de `ensena`: su brazo y el celular. */
export const aparato = (n) => brazo(n + 'pm') + celular(n + 'ph', true)

export { cocinero, dueno }
