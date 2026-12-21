import Trazo from '../core/trazo-vivo.js'
import { actua, gente, mezclaPose } from './reparto-trazo.js'
import { cocinero, dueno, recepcionista, tendera } from './cortos-giro.js'

// El restaurante por dentro: cuatro cuartos en corte, como una casa de muñecas, y siete escenas,
// una por cada problema frecuente del giro. Quien las monta, mueve la cámara y amarra los hilos
// es `local.js`; aquí solo está lo que hay en el lugar y lo que le pasa a su gente.
//
// Medidas: el edificio va de (0, 0) a (600, 380). Arriba, la terraza y la oficina; abajo, el
// salón y la cocina. El piso de arriba está en y = 186 y el de abajo en y = 380.
//
// Una escena es { cuartos, foco: [x, y, ancho que se ve], dur, cartel, nudo, amarre, lazo, ata, svg(k),
// encima(k)?, paso(q, t, k) }. `nudo` (el centro), `lazo` (qué tan grande es la vuelta) y `amarre`
// (por dónde llega) dicen cómo la agarra el hilo cuando el cliente contesta que sí; `ata`, de dónde se ve agarrada con todo el local a la vista. `encima`
// va delante de los muebles del cuarto. `cartel` es el segundo que se enseña si no hay movimiento.

const { P, D, T, G, corre, capsula, madeja, manoSvg, dedos, tope, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, pon, traza, ve, forma } = Trazo

// Lo que comparten todas las escenas y decide `local.js`: 1 cuando algo los sorprende (se abre
// la fachada, los jala un hilo) y todos voltean con los ojos abiertos.
export const sala = { susto: 0, lampara: 0, hora: 0 }
const CALMA = { gira: 0, mira: [0, 0], abre: 1, cejas: [0, 0, 0, 0], boca: [0, 0, 0], feliz: 0 }
const SORPRESA = { mira: [0, 0], abre: 1.34, cejas: [-6, -5, -6, 5], boca: [0, 0, 0.32], feliz: 0 }
const act = (q, k, pose) => actua(q, k, sala.susto > 0.01 ? { ...pose, ...mezclaPose({ ...CALMA, ...pose }, SORPRESA, sala.susto), dy: (pose.dy || 0) - 9 * sala.susto } : pose)
const lim = (x, m = 1) => Math.max(-m, Math.min(m, x))

// ═══════════════ La gente ═══════════════

const pelo = (pts) => T(P.suave(pts, true), { cls: 'ln cabello', amp: 0.7 })
const fino = (formas, cls = 'ln fino') => T(formas, { cls, amp: 0.3 })
const BIGOTE = P.suave([[135, 116], [143, 111.5], [150, 114], [157, 111.5], [165, 116], [157, 116.5], [150, 116], [143, 116.5]], true)

const clienta = (k) =>
  gente(k, {
    pelo:
      pelo([[113, 90], [107, 114], [111, 138], [123, 140], [119, 118], [119, 100]]) +
      pelo([[187, 90], [193, 114], [189, 138], [177, 140], [181, 118], [181, 100]]) +
      pelo([[114, 98], [112, 78], [122, 62], [140, 55], [160, 55], [178, 62], [188, 78], [186, 98], [180, 86], [168, 78], [150, 80], [132, 78], [120, 86]]),
    pecho: fino([P.suave([[128, 149], [150, 168], [172, 149]])]),
  })
const calvo = (k) =>
  gente(k, {
    pelo: pelo([[115, 106], [111, 94], [117, 83], [121, 94], [120, 107]]) + pelo([[185, 106], [189, 94], [183, 83], [179, 94], [180, 107]]) + T(BIGOTE, { cls: 'ln fino cabello', amp: 0.2 }),
    pecho: fino([P.poli([[137, 146], [150, 161], [163, 146]]), P.linea(150, 161, 150, 210, 4)]),
    ropa: 'tapa',
  })
const joven = (k) =>
  gente(k, {
    pelo: T(P.suave([[116, 88], [117, 68], [132, 56], [150, 53], [168, 56], [183, 68], [184, 88], [150, 82]], true), { cls: 'ln cabello', amp: 0.5 }) + T(P.suave([[148, 84], [172, 80], [200, 84], [204, 90], [178, 91]], true), { cls: 'ln tapa', amp: 0.4 }),
    pecho: fino([P.suave([[132, 148], [150, 160], [168, 148]]), P.linea(141, 157, 140, 176, 3), P.linea(159, 157, 160, 176, 3)]),
  })
/** Ya con el sombrero puesto: este ya se iba. */
const deSalida = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 100], [114, 86], [120, 78], [180, 78], [186, 86], [184, 100], [178, 88], [122, 88]]) +
      T(P.suave([[122, 74], [124, 46], [138, 38], [150, 44], [162, 38], [176, 46], [178, 74]], true), { cls: 'ln tapa', amp: 0.6 }) +
      T(P.elipse(150, 76, 50, 8, 16), { cls: 'ln tapa', amp: 0.4 }) +
      fino([P.suave([[123, 66], [150, 71], [177, 66]])]),
    pecho: fino([P.poli([[137, 146], [146, 176], [150, 161]]), P.poli([[163, 146], [154, 176], [150, 161]]), P.linea(150, 176, 150, 212, 4)]) + T(P.poli([[150, 158], [145, 152], [155, 152]], true), { cls: 'ln fino cabello', amp: 0.2 }),
  })
const mesero = recepcionista
const mesera = tendera

/** El mismo personaje, de pie: piernas, zapatos y mandil. Mide 266 de la cabeza a los pies. */
const parado = (cuerpo) => (k) =>
  T(D(capsula([134, 208], [134, 314], 21)), { cls: 'ln tapa', amp: 0.4, n: k + 'l0' }) +
  T(D(capsula([166, 208], [166, 314], 21)), { cls: 'ln tapa', amp: 0.4, n: k + 'l1' }) +
  G(k + 'z0', T(P.elipse(0, 0, 16, 7.5, 10), { cls: 'ln cabello', amp: 0.3 })) +
  G(k + 'z1', T(P.elipse(0, 0, 16, 7.5, 10), { cls: 'ln cabello', amp: 0.3 })) +
  cuerpo(k) +
  T(P.poli([[109, 200], [191, 200], [194, 262], [106, 262]], true), { cls: 'ln tapa', amp: 0.4 }) +
  fino([P.linea(136, 220, 164, 220, 3), P.linea(136, 220, 138, 238, 3), P.linea(164, 220, 162, 238, 3), P.linea(138, 238, 162, 238, 3)], 'ln fino tenue')
// El torso de siempre es un busto, ancho de abajo. De pie necesita talle.
const TALLE = [[107, 218], [105, 190], [109, 165], [129, 149.5], [150, 145.5], [171, 149.5], [191, 165], [195, 190], [193, 218]]
const PIE = 108 // de la cintura al piso, para una persona de pie
/** Da el paso: `f` es en qué va la zancada y `a` qué tan larga es. */
function camina(q, k, f, a = 1) {
  const torso = q(k + 'torso')
  if (!torso._talle) {
    torso._talle = true
    forma(torso, TALLE)
    forma(q(k + 'tinte'), TALLE)
    forma(q(k + 'tblq'), corre(TALLE, 6, 6))
    manco(q, k)
  }
  for (const i of [0, 1]) {
    const g = f + i * Math.PI
    const pie = [134 + 32 * i + 30 * a * Math.sin(g), 314 - 13 * a * Math.max(0, Math.cos(g))]
    forma(q(k + 'l' + i), capsula([134 + 32 * i, 208], pie, 21))
    pon(q(k + 'z' + i), { x: pie[0] + 5, y: pie[1] + 8 })
  }
}

/** Alguien en el lugar: se coloca con `pon(q(k + 'W'), …)`, donde (x, y) es su cintura. */
const alguien = (k, cuerpo, s = 0.42) => G(k + 'W', `<g class="ps" transform="scale(${s}) translate(-150 -214)">${cuerpo(k)}</g>`)
/** Quita el brazo de siempre, cuando la escena le pone otros. */
function manco(q, k) {
  if (q(k + 'ante')._sin) return
  q(k + 'ante')._sin = true
  for (const n of ['ante', 'manga', 'm']) {
    const el = q(k + n)
    el.style.display = 'none'
    for (const x of [el, ...el.querySelectorAll('[data-hv]')]) if (x._v) x._v.duerme = x._v.nunca = true
  }
}

/** Un tubo de ancho `w` que sigue unos puntos: un brazo, una tira de papel. */
function tubo(pts, w) {
  const n = pts.length
  const lado = pts.map((_, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)]
  })
  return [...pts.map((p, i) => [p[0] + lado[i][0], p[1] + lado[i][1]]), ...pts.map((p, i) => [p[0] - lado[i][0], p[1] - lado[i][1]]).reverse()]
}
/** Un brazo libre, de hombro a muñeca, con el puño de la galería. El codo se dobla solo. */
const brazo = (n) => T(D(Array.from({ length: 14 }, (_, i) => [i, i % 3])), { cls: 'ln tapa', amp: 0.2, n: n + 'a' }) + G(n + 'm', `<g class="ps" transform="scale(0.4)">${manoSvg(n + 'f')}</g>`)
function dobla(q, n, hombro, mano, lado = 1, largo = 18, w = 7.6, pose = null) {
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
  // el punto que jala la curva: el doble de lejos que el codo, para que pase por él
  const c = [hombro[0] + dx / 2 - (dy / d) * h * 1.7 * lado, hombro[1] + dy / 2 + (dx / d) * h * 1.7 * lado]
  const eje = Array.from({ length: 7 }, (_, i) => {
    const p = i / 6
    return [0, 1].map((j) => (1 - p) ** 2 * hombro[j] + 2 * p * (1 - p) * c[j] + p * p * m[j])
  })
  forma(q(n + 'a'), tubo(eje, w))
  pon(q(n + 'm'), { x: m[0], y: m[1], r: (Math.atan2(m[1] - eje[5][1], m[0] - eje[5][0]) * 180) / Math.PI + 90 + (pose?.r || 0) })
  dedos(q, n + 'f', pose || PUNO)
  return m
}
// Las poses de una mano (ver `dedos` en el motor)
const PUNO = {}
const PALMA = { i: 1, m: 1, a: 1, g: 1, abre: 0.7 }
const VISERA = { i: 1, m: 1, a: 1, g: 0.3 }
const SENALA = { i: 1 }
const VA = { va: 1 }
/** Entre el puño y una pose. */
const aMedias = (pose, p) => Object.fromEntries(Object.entries(pose).map(([k, v]) => [k, v * p]))
const verBrazo = (q, n, o) => (ve(q(n + 'a'), o), ve(q(n + 'm'), o))
/** Dónde queda el hombro de alguien de pie en (x, y), de tamaño `s` y girado `r` grados. */
function hombro(x, y, s, r, lado) {
  const g = (r * Math.PI) / 180
  const [px, py] = [lado * 38 * s, -47 * s]
  return [x + px * Math.cos(g) - py * Math.sin(g), y + px * Math.sin(g) + py * Math.cos(g)]
}

// ═══════════════ Las cosas ═══════════════

const L = (x1, y1, x2, y2, n) => P.linea(x1, y1, x2, y2, n)
const caja = (x, y, w, h, r = 2, cls = 'ln tapa', amp = 0.25) => T(P.rect(x, y, w, h, r), { cls, amp })
const raya = (formas, cls = 'ln fino', amp = 0.2) => T(formas, { cls, amp })
/** Mesa con mantel; (x, y) es el centro de la tapa. */
const mesa = (x, y, w, piso, cae = 25) =>
  T([L(x, y + cae, x, piso - 3), L(x - 17, piso - 1.5, x + 17, piso - 1.5)], { cls: 'ln', amp: 0.25 }) +
  T(P.poli([[x - w / 2, y], [x + w / 2, y], [x + w / 2 + 4, y + cae], [x - w / 2 - 4, y + cae]], true), { cls: 'ln tapa', amp: 0.3 }) +
  raya([-0.36, -0.12, 0.12, 0.36].map((p) => L(x + w * p, y + 7, x + w * p * 1.05, y + cae - 2, 3)), 'ln fino tenue')
const copa = (x, y) => raya([P.suave([[x - 4.2, y - 15], [x - 3.8, y - 9.5], [x, y - 7], [x + 3.8, y - 9.5], [x + 4.2, y - 15]]), L(x, y - 7, x, y - 0.6, 3), L(x - 3.2, y - 0.5, x + 3.2, y - 0.5, 3)])
const plato = (x, y, r = 13) => T([P.elipse(x, y - 1.6, r, 2.7, 12), P.elipse(x, y - 1.9, r * 0.6, 1.3, 9)], { cls: 'ln fino', amp: 0.2 })
/** La charola con su campana: el origen es el centro de la charola. */
const charola = (n) => G(n, T(P.arco(-3, -1.5, 9.5, 180, 360, 8), { cls: 'ln tapa', amp: 0.2 }) + T(P.circ(-3, -12.4, 1.5, 6), { cls: 'ln', amp: 0.1 }) + raya([P.suave([[9, -2], [9, -8], [13, -8], [13, -2]])]) + T(P.elipse(0, 0, 19, 2.6, 12), { cls: 'ln tapa', amp: 0.2 }))
/** Rayas de velocidad: salen hacia atrás de quien pasa. */
const prisa = (n) => G(n, raya([L(0, -58, -30, -58), L(4, -34, -42, -34), L(0, -10, -26, -10), L(2, 18, -34, 18)], 'ln fino tenue'))
const duda = (n) => G(n, T(P.suave([[-5, -6], [-4.4, -10.5], [0, -12.6], [4.4, -10.5], [4.4, -6.4], [0.7, -2.8], [0, 1.4]]), { cls: 'ln', amp: 0.25 }) + '<circle class="lleno" cx="0" cy="6.4" r="1.7"/>')
const zeta = (n) => G(n, T(P.poli([[-3.4, -4], [3.4, -4], [-3.4, 4], [3.4, 4]]), { cls: 'ln fino', amp: 0.2 }))
const bola = (n, r = 4) => G(n, T(P.circ(0, 0, r, 9), { cls: 'ln fino tapa', amp: 0.4 }))
/** Rayitos de un golpe, alrededor de (0, 0). */
const destello = (n, a, b, k = 9, cls = 'ln fino') =>
  G(n, T(Array.from({ length: k }, (_, i) => L(Math.cos((i / k) * 6.283 + 0.3) * a, Math.sin((i / k) * 6.283 + 0.3) * a, Math.cos((i / k) * 6.283 + 0.3) * b, Math.sin((i / k) * 6.283 + 0.3) * b, 3)), { cls, amp: 0.2 }))
/** Una comanda; el origen es de donde cuelga. */
const comanda = (n) => G(n, T(P.poli([[-7.5, 0], [7.5, 0], [7.5, 21], [4, 19], [0.5, 21.5], [-3, 19], [-7.5, 21]], true), { cls: 'ln papel', amp: 0.25 }) + raya([L(-4.5, 5, 4.5, 5, 3), L(-4.5, 9.4, 3, 9.4, 3), L(-4.5, 13.8, 4, 13.8, 3)], 'ln tintero', 0.12))

/** Las zetas suben y se desvanecen, una tras otra. */
function duermeZ(q, k, t, x, y, si) {
  for (const i of [0, 1, 2]) {
    const p = (((t * 0.62 + i / 3) % 1) + 1) % 1
    pon(q(k + i), { x: x + 5 * i * 0 + 13 * p + 3 * Math.sin(p * 7 + i), y: y - 30 * p, r: 12 * Math.sin(p * 6), sx: 0.55 + 0.75 * p, o: si * salto(p) })
  }
}

// ═══════════════ Los cuartos ═══════════════

const estufa = () =>
  caja(362, 326, 98, 56, 3) +
  raya([L(362, 338, 460, 338), P.rect(378, 346, 66, 26, 3)]) +
  T([376, 393, 429, 446].map((x) => P.circ(x, 332, 2.4, 6)), { cls: 'ln fino', amp: 0.12 }) +
  T([L(396, 325.5, 426, 325.5, 3)], { cls: 'ln', amp: 0.1 })
const barra = () => caja(466, 334, 134, 48, 2) + raya([L(466, 342, 600, 342), L(510, 342, 510, 382), L(555, 342, 555, 382)], 'ln fino tenue')
/** La olla; el origen es el centro de su base. */
const olla = (n) => G(n, T(P.poli([[-20, -25], [20, -25], [17, 0], [-17, 0]], true), { cls: 'ln tapa', amp: 0.25 }) + T(P.elipse(0, -25, 20, 3.4, 12), { cls: 'ln tapa', amp: 0.2 }) + raya([P.suave([[-20, -20], [-26, -19], [-25, -13], [-19, -13]]), P.suave([[20, -20], [26, -19], [25, -13], [19, -13]])]))

export const CUARTOS = {
  terraza: {
    caja: [0, -6, 320, 193],
    fondo: () =>
      raya([L(0, 134, 320, 134), ...Array.from({ length: 15 }, (_, i) => L(12 + i * 21, 134, 12 + i * 21, 186, 3))], 'ln fino tenue') +
      T(P.suave([[0, 16], [40, 30], [80, 34], [120, 28], [160, 16], [200, 30], [240, 34], [280, 28], [320, 16]]), { cls: 'ln fino', amp: 0.5 }) +
      G('foA', T([[22, 25], [80, 34], [140, 23], [220, 33], [298, 23]].map(([x, y]) => P.circ(x, y + 5, 3, 7)), { cls: 'lleno', amp: 0.15 })) +
      G('foB', T([[50, 32], [110, 31], [180, 24], [262, 32]].map(([x, y]) => P.circ(x, y + 5, 3, 7)), { cls: 'lleno', amp: 0.15 })) +
      [[34, 66], [92, 58], [246, 62], [300, 84], [70, 96]].map(([x, y]) => `<circle class="lleno tenue" cx="${x}" cy="${y}" r="1"/>`).join(''),
    frente: () =>
      G('mata', T([P.suave([[292, 160], [280, 146], [274, 128], [286, 138], [293, 156]], true), P.suave([[293, 160], [292, 138], [298, 118], [303, 138], [296, 158]], true), P.suave([[295, 160], [306, 148], [316, 138], [312, 152], [300, 162]], true)], { cls: 'ln fino tapa', amp: 0.4 })) +
      T(P.poli([[282, 160], [306, 160], [302, 186], [286, 186]], true), { cls: 'ln tapa', amp: 0.25 }),
    paso(q, t) {
      ve(q('foA'), 0.65 + 0.35 * Math.sin(t * 2.1))
      ve(q('foB'), 0.65 + 0.35 * Math.sin(t * 2.1 + 2.4))
      pon(q('mata'), { ox: 294, oy: 160, r: 2.4 * Math.sin(t * 1.3) })
    },
  },
  oficina: {
    caja: [326, -6, 274, 193],
    fondo: () =>
      // la repisa con carpetas, el calendario y la caja fuerte
      raya([L(338, 56, 424, 56)], 'ln') +
      T([P.rect(344, 30, 10, 26, 1), P.rect(355, 34, 9, 22, 1), P.rect(365, 28, 12, 28, 1), P.poli([[380, 56], [388, 32], [397, 35], [389, 56]], true), P.rect(404, 38, 15, 18, 1)], { cls: 'ln fino', amp: 0.2 }) +
      caja(546, 26, 36, 38, 2, 'ln fino') +
      raya([L(546, 36, 582, 36), ...[0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => L(551 + j * 8.4, 43 + i * 7, 555 + j * 8.4, 43 + i * 7, 2)))], 'ln fino tenue') +
      caja(566, 146, 32, 40, 3) +
      T([P.circ(582, 166, 7, 8), L(582, 166, 586, 162, 2)], { cls: 'ln fino', amp: 0.15 }),
    frente: () => '',
  },
  salon: {
    caja: [0, 194, 320, 187],
    fondo: () =>
      raya([L(0, 344, 320, 344)], 'ln fino tenue') +
      caja(26, 222, 44, 34, 2, 'ln fino') +
      raya([P.suave([[36, 240], [44, 234], [54, 235], [60, 239], [54, 243], [44, 245]], true), L(60, 239, 65, 234, 2), L(60, 239, 65, 244, 2)], 'ln fino tenue') +
      T(P.circ(268, 230, 15, 12), { cls: 'ln tapa', amp: 0.25 }) +
      raya([L(268, 217.5, 268, 220, 2), L(268, 240, 268, 242.5, 2), L(255.5, 230, 258, 230, 2), L(278, 230, 280.5, 230, 2)]) +
      G('hora', T(L(0, 0, 0, -6.5, 2), { cls: 'ln', amp: 0.05 })) +
      G('minuto', T(L(0, 0, 0, -10, 2), { cls: 'ln fino', amp: 0.05 })) +
      G('lampara', T(P.poli([[153, 236], [187, 236], [232, 372], [108, 372]], true), { cls: 'cono', amp: 0.2 }) + raya([L(170, 194, 170, 220)]) + T(P.poli([[162, 220], [178, 220], [188, 235], [152, 235]], true), { cls: 'ln tapa', amp: 0.25 }) + T(P.arco(170, 235, 5, 0, 180, 6), { cls: 'ln fino', amp: 0.1 })),
    frente: () => '',
    paso(q, t) {
      // el reloj va rápido: aquí el tiempo se va volando
      pon(q('hora'), { x: 268, y: 230, r: t * 6 + sala.hora })
      pon(q('minuto'), { x: 268, y: 230, r: t * 72 + sala.hora * 12 })
      pon(q('lampara'), { ox: 170, oy: 194, r: sala.lampara + 1.1 * Math.sin(t * 1.4) })
    },
  },
  cocina: {
    caja: [326, 194, 274, 187],
    fondo: () =>
      T(P.poli([[382, 194], [440, 194], [458, 230], [364, 230]], true), { cls: 'ln tapa', amp: 0.3 }) +
      raya([L(368, 223, 454, 223)], 'ln fino tenue') +
      T(L(474, 226, 596, 226), { cls: 'ln', amp: 0.2 }) +
      raya([L(556, 280, 596, 280)], 'ln') +
      T([P.rect(560, 263, 11, 17, 2), P.rect(575, 267, 13, 13, 2)], { cls: 'ln fino', amp: 0.2 }),
    frente: () => estufa() + barra() + olla('olla') + [0, 1, 2].map((i) => T(D(Array.from({ length: 6 }, (_, j) => [411 + i * 7, 290 - j * 5]), false), { cls: 'ln fino tenue', amp: 0.4, n: 'vapor' + i })).join(''),
    paso(q, t) {
      pon(q('olla'), { x: 411, y: 325, oy: 0, r: 0.7 * Math.sin(t * 9) })
      for (const i of [0, 1, 2]) {
        const f = t * 1.7 + i * 2.1
        forma(q('vapor' + i), Array.from({ length: 6 }, (_, j) => [400 + i * 11 + 3.4 * Math.sin(j * 1.1 - f * 2), 293 - j * 6.5]))
        ve(q('vapor' + i), 0.25 + 0.2 * Math.sin(f))
      }
    },
  },
}

// ═══════════════ Las escenas ═══════════════

/** 1 · En horas pico las mesas esperan de más: levantan la mano, el mesero pasa volando y a ella
 *  le hacen telaraña en el dedo. */
const PASADAS = [[0.95, 1, 0.62], [2.55, -1, 0.5], [3.55, 1, 0.34]]
const servicioLento = {
  ata: [120, 332],
  cuartos: ['salon'],
  foco: [170, 301, 194],
  dur: 7.6,
  cartel: 6,
  nudo: [170, 348],
  amarre: [251, 346],
  lazo: [83, 8],
  svg: (k) =>
    prisa(k + 'v') +
    alguien(k + 'w', parado(mesero), 0.37) +
    brazo(k + 'wi') +
    brazo(k + 'wd') +
    charola(k + 'c') +
    T(P.linea(0, 0, 0, 10, 7), { cls: 'ln fino', amp: 0.3, n: k + 'h' }) +
    G(k + 'r', T(P.circ(0, 0, 3.1, 8), { cls: 'ln cabello', amp: 0.15 }) + raya([[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]].map(([a, b]) => P.suave([[a * 2.6, b * 1.6], [a * 6, b * 2.4 - 1.6], [a * 7.6, b * 4 + 1.8]])), 'ln fino', 0.15)) +
    alguien(k + 'a', clienta) +
    T([P.linea(92, 294, 92, 334), P.linea(92, 294, 74, 330), P.linea(92, 294, 62, 312), P.linea(92, 294, 112, 330), P.suave([[82, 300], [86, 306], [92, 306], [98, 305]]), P.suave([[75, 305], [82, 314], [92, 316], [103, 314]]), P.suave([[67, 309], [78, 322], [92, 326], [109, 325]])], { cls: 'ln fino tz', amp: 0.3, n: k + 't' }) +
    alguien(k + 'b', calvo) +
    [0, 1, 2].map((i) => zeta(k + 'z' + i)).join('') +
    mesa(170, 338, 156, 380) +
    copa(120, 338) +
    copa(224, 338) +
    raya([P.poli([[162, 338], [170, 324], [178, 338]])], 'ln') +
    raya([L(166, 335, 174, 335, 2)], 'ln fino tenue'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    let mx = -60
    let va = 0
    let hacia = 1
    let gx = 0
    let viento = 0
    sala.lampara = 0
    for (const [t0, dir, d] of PASADAS) {
      const p = tramo(t, t0, t0 + d)
      const x = dir > 0 ? mezcla(-36, 356, p) : mezcla(356, -36, p)
      if (p > 0 && p < 1) [mx, va, hacia] = [x, 1, dir]
      if (t > t0 - 0.05 && t < t0 + d + 0.45) gx = lim((x - 170) / 60)
      const m = t - t0 - d * 0.5
      if (m > 0) sala.lampara = dir * 12 * Math.exp(-2 * m) * Math.sin(m * 6.4)
      viento += dir * campana(t, t0 + d * 0.5, 0.26)
    }
    const trote = Math.abs(Math.sin(t * 19))
    pon(s('wW'), { x: mx, y: 376 - PIE * 0.37 - 2.4 * trote, sx: hacia, sy: 1, r: 8 * hacia, o: va })
    camina(q, k + 'w', t * 19, 1.25)
    act(q, k + 'w', { mira: [3.4, -0.6], cejas: [-1, -5, -1, 5], boca: [0, -0.1, 0.1] })
    const wy = 376 - PIE * 0.37 - 2.4 * trote
    const m = dobla(q, k + 'wd', hombro(mx, wy, 0.37, 8 * hacia, hacia), [mx + 30 * hacia, wy - 38], -hacia, 16, 7, { i: 0.62, m: 0.62, a: 0.62, g: 0.8, abre: 1.2 })
    dobla(q, k + 'wi', hombro(mx, wy, 0.37, 8 * hacia, -hacia), [mx - 22 * hacia, wy + 6 * Math.sin(t * 19)], -hacia, 16, 7)
    verBrazo(q, k + 'wd', va)
    verBrazo(q, k + 'wi', va)
    pon(s('c'), { x: m[0] + 3 * hacia, y: m[1] - 11, sx: hacia, sy: 1, r: -4 * hacia + 4 * Math.sin(t * 23), o: va })
    pon(s('v'), { x: mx - 20 * hacia, y: 330, sx: hacia, sy: 1, o: va })
    // ella: levanta la mano, insiste, se cansa… y la mano se queda arriba
    const fin = suave(tramo(t, 7.05, 7.5))
    const sube = suave(tramo(t, 0.1, 0.5)) - 0.42 * suave(tramo(t, 1.62, 1.9)) + 0.42 * suave(tramo(t, 2.0, 2.3)) - fin
    const insiste = suave(tramo(t, 2.75, 2.95)) * (1 - suave(tramo(t, 3.95, 4.2)))
    const cansa = suave(tramo(t, 4.2, 4.8)) * (1 - fin)
    const desanimo = suave(tramo(t, 1.5, 4.6)) * (1 - fin)
    const teje = tramo(t, 5.5, 6.2) * (1 - fin)
    const laVe = suave(tramo(t, 5.5, 5.7)) * (1 - suave(tramo(t, 6.25, 6.4)))
    const alPublico = suave(tramo(t, 6.3, 6.45)) * (1 - fin)
    pon(s('aW'), { x: 130, y: 355 - 3.4 * Math.abs(Math.sin(t * 9)) * insiste, sx: -1, sy: 1, r: -2.4 * Math.sin(t * 9) * insiste })
    act(q, k + 'a', {
      gira: 13 * cansa - 3 * gx,
      dy: 6 * cansa,
      mira: [mezcla(-4 * gx, 3, laVe) * (1 - alPublico), mezcla(-0.8 + 1.6 * cansa, -3.6, laVe) * (1 - alPublico)],
      abre: (1 - 0.5 * cansa * (1 - laVe) + 0.32 * laVe) * (1 - 0.9 * campana(t, 2.15, 0.08)) * (1 - 0.9 * campana(t, 6.75, 0.09)),
      cejas: [2.4 * desanimo - 6 * laVe, 9 * desanimo - 4 * laVe, 2.4 * desanimo - 6 * laVe, -9 * desanimo + 4 * laVe],
      boca: [0, 0.7 * (1 - desanimo) - 0.55 * desanimo, 0.4 * insiste * Math.abs(Math.sin(t * 6)) + 0.2 * laVe],
      brazo: tope(sube),
      dedo: tope(sube) * 0.95,
      palma: insiste,
      mano: [7 * Math.sin(t * 18) * insiste, 0, 12 * Math.sin(t * 18) * insiste - 3 * cansa],
      pelo: -7 * viento,
      resp: 0.012 * Math.sin(t * 2.4),
    })
    // la araña baja por su hilo, se para en el dedo y teje
    const baja = frena(tramo(t, 4.85, 5.5)) - suave(tramo(t, 7.0, 7.4))
    const ay = mezcla(190, 292, tope(baja)) + 2 * Math.sin(t * 5) * tope(baja)
    const ax = 92 + 1.4 * Math.sin(t * 3.1)
    pon(s('r'), { x: ax, y: ay, r: 8 * Math.sin(t * 6), o: baja > 0.02 ? 1 : 0 })
    forma(s('h'), Array.from({ length: 7 }, (_, i) => [mezcla(92, ax, i / 6), mezcla(194, ay - 3, i / 6)]))
    ve(s('h'), baja > 0.02 ? 0.8 : 0)
    traza(s('t'), suave(teje))
    ve(s('t'), teje > 0 ? 1 : 0)
    // él: también levanta la mano, y se queda dormido
    const subeB = suave(tramo(t, 1.95, 2.3)) - acelera(tramo(t, 4.05, 4.35))
    const cae = rebota(tramo(t, 4.15, 4.7)) * (1 - fin)
    pon(s('bW'), { x: 214, y: 355 - 3 * Math.abs(Math.cos(t * 9)) * insiste, r: 2 * Math.sin(t * 9 + 1) * insiste })
    act(q, k + 'b', {
      gira: 3 * gx + 16 * cae,
      dy: 9 * cae + 1.5 * Math.sin(t * 2.2) * cae,
      mira: [4 * gx, -0.6],
      abre: (1 - 0.95 * cae) * (1 - 0.9 * campana(t, 1.3, 0.08)),
      cejas: [-3 * insiste, -6 * insiste + 4 * cae, -3 * insiste, 6 * insiste - 4 * cae],
      boca: [0, -0.2 - 0.2 * desanimo, 0.35 * insiste + 0.28 * cae * (0.6 + 0.4 * Math.sin(t * 2.2))],
      brazo: tope(subeB),
      dedo: tope(subeB),
      palma: insiste * (1 - tramo(t, 4.0, 4.1)),
      mano: [-7 * Math.sin(t * 16) * insiste, 0, -12 * Math.sin(t * 16) * insiste],
      resp: 0.012 * Math.sin(t * 2.2 + 1) + 0.02 * cae * Math.sin(t * 2.2),
    })
    duermeZ(q, k + 'z', t, 232, 290, cae * (1 - fin))
  },
}

/** 2 · La cuenta tarda en llegar: pide la cuenta en el aire, uno busca la terminal y la otra la
 *  trae, y se cruzan sin verse. La vela se acaba antes. */
const VUELTAS = [
  // quién, cuándo, hacia dónde, cuánto tarda
  ['w', 2.15, 1, 0.55],
  ['v', 2.75, 1, 0.85],
  ['w', 3.7, -1, 0.75],
  ['v', 4.45, -1, 0.6],
  ['w', 5.05, 1, 0.5],
  ['v', 5.5, 1, 0.42],
]
const cuentaTarda = {
  ata: [150, 140],
  cuartos: ['terraza'],
  foco: [172, 106, 196],
  dur: 7.6,
  cartel: 3.2,
  nudo: [150, 156],
  amarre: [214, 154],
  lazo: [66, 7.5],
  svg: (k) =>
    G(k + 'l', T(P.suave([...Array.from({ length: 12 }, (_, i) => { const a = 0.92 + (i / 11) * 4.44; return [Math.cos(a) * 11, Math.sin(a) * 11] }), ...Array.from({ length: 9 }, (_, i) => { const a = 5.0 - (i / 8) * 3.72; return [4.6 + Math.cos(a) * 8.9, Math.sin(a) * 8.9] })], true), { cls: 'lleno', amp: 0.15 })) +
    prisa(k + 'pw') +
    alguien(k + 'w', parado(mesero), 0.37) +
    brazo(k + 'wi') +
    brazo(k + 'wd') +
    duda(k + 'd') +
    prisa(k + 'pv') +
    alguien(k + 'v', parado(mesera), 0.37) +
    brazo(k + 'vi') +
    brazo(k + 'vd') +
    // la terminal, con su tirita
    G(k + 'x', caja(-7, -12, 14, 23, 2.4) + T(P.rect(-4.4, -9.4, 8.8, 7, 1), { cls: 'ln fino', amp: 0.1 }) + raya([0, 1].flatMap((i) => [0, 1, 2].map((j) => L(-3.6 + j * 3.4, 1.4 + i * 4, -2.4 + j * 3.4, 1.4 + i * 4, 2))), 'ln fino', 0.05) + T(P.suave([[-3.6, -12], [-4.6, -19], [0, -24], [3, -18], [3.6, -12]]), { cls: 'ln papel', amp: 0.4 })) +
    alguien(k + 'a', deSalida) +
    T(P.suave([[176, 92], [181, 80], [185, 92], [190, 79], [194, 91], [199, 80], [203, 90], [208, 83], [226, 86]]), { cls: 'ln tz', amp: 0.5, n: k + 'g' }) +
    mesa(150, 144, 118, 186, 24) +
    plato(132, 144, 15) +
    raya([P.suave([[158, 143], [162, 137], [168, 139], [174, 136], [176, 143]])]) +
    // la vela
    G(k + 'f', T(P.suave([[0, -9], [2.6, -3.6], [1.8, 0], [0, 1], [-1.8, 0], [-2.6, -3.6]], true), { cls: 'lleno', amp: 0.35 })) +
    T(P.poli([[196, 122], [203, 122], [203, 143], [196, 143]], true), { cls: 'ln tapa', amp: 0.15, n: k + 'c' }) +
    raya([L(192, 143.4, 207, 143.4, 3)], 'ln') +
    [0, 1].map((i) => bola(k + 'h' + i, 3)).join(''),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.0, 7.5))
    // la luna cruza el cielo mientras él espera
    const cielo = tramo(t, 0, 7.4)
    pon(s('l'), { x: mezcla(64, 272, cielo), y: 78 - 26 * salto(cielo), o: Math.min(1, cielo * 8, (1 - cielo) * 8) })
    // el mesero llega, dice que sí y sale corriendo a buscar quien trae la terminal
    const llega = rebota(tramo(t, 1.15, 1.5))
    const pos = { w: [llega > 0 && t < 2.15 ? mezcla(352, 238, llega) : -80, 0, -1], v: [-80, 0, 1] }
    let gx = t > 1.15 && t < 2.2 ? 0.9 : 0
    for (const [quien, t0, dir, d] of VUELTAS) {
      const p = tramo(t, t0, t0 + d)
      if (p <= 0 || p >= 1) continue
      const desde = quien === 'w' && t0 < 2.2 ? 238 : dir > 0 ? -36 : 356
      const x = mezcla(desde, dir > 0 ? 356 : -36, quien === 'w' && t0 < 2.2 ? acelera(p) : p)
      pos[quien] = [x, 1, dir]
      gx = lim((x - 150) / 60)
    }
    for (const quien of ['w', 'v']) {
      const [x, corre, dir] = pos[quien]
      const trote = corre * Math.abs(Math.sin(t * 19))
      pon(s(quien + 'W'), { x, y: 182 - PIE * 0.37 - 2.4 * trote, sx: dir, sy: 1, r: 7 * corre * dir, o: x > -70 ? 1 : 0 })
      camina(q, k + quien, t * 19, 1.2 * corre)
      pon(s('p' + quien), { x: x - 20 * dir, y: 138, sx: dir, sy: 1, o: corre })
    }
    const [wx, wCorre, wDir] = pos.w
    const asiente = campana(t, 1.72, 0.12) + campana(t, 1.96, 0.12)
    const busca = wCorre * suave(tramo(t, 3.6, 3.75))
    act(q, k + 'w', { gira: 6 * asiente + 8 * Math.sin(t * 9) * busca, dy: 4 * asiente, mira: [busca ? 4 * Math.sin(t * 9) : -2.4 * (1 - wCorre) + 3 * wCorre, 0], cejas: busca ? [-4, -6, -4, 6] : [-1, 0, -1, 0], boca: busca ? [0, -0.5, 0.25] : [0, 0.8, 0], gota: busca ? (t * 1.7) % 1 : -1 })
    // la mano de visera cuando busca; si no, dice que sí con el puño en alto
    const wy = 182 - PIE * 0.37 - 2.4 * wCorre * Math.abs(Math.sin(t * 19))
    const wr = 7 * wCorre * wDir
    dobla(q, k + 'wd', hombro(wx, wy, 0.37, wr, wDir), busca ? [wx + 15 * wDir, wy - 40] : [wx + 23 * wDir, wy - 26 - 5 * asiente], wDir, 16, 7, busca ? { ...VISERA, r: -46 * wDir } : wCorre ? PUNO : VA)
    dobla(q, k + 'wi', hombro(wx, wy, 0.37, wr, -wDir), [wx - 21 * wDir, wy + 4 + 7 * wCorre * Math.sin(t * 19)], -wDir, 16, 7)
    for (const n of ['wi', 'wd']) verBrazo(q, k + n, wx > -70 ? 1 : 0)
    pon(s('d'), { x: wx + 4 * wDir, y: 74 - 3 * Math.abs(Math.sin(t * 8)), sx: busca ? 1 : 0, o: busca })
    const [vx, vCorre, vDir] = pos.v
    act(q, k + 'v', { mira: [3, 0], feliz: 0, cejas: [-1, 0, -1, 0], boca: [0, 0.7, 0.1], pelo: -3 * vCorre })
    const vy = 182 - PIE * 0.37 - 2.4 * vCorre * Math.abs(Math.sin(t * 19))
    const vm = dobla(q, k + 'vd', hombro(vx, vy, 0.37, 7 * vCorre * vDir, vDir), [vx + 27 * vDir, vy - 40], -vDir, 16, 7)
    dobla(q, k + 'vi', hombro(vx, vy, 0.37, 7 * vCorre * vDir, -vDir), [vx - 21 * vDir, vy + 7 * Math.sin(t * 19)], -vDir, 16, 7)
    for (const n of ['vi', 'vd']) verBrazo(q, k + n, vx > -70 ? 1 : 0)
    pon(s('x'), { x: vm[0] + 2 * vDir, y: vm[1] - 15, r: 8 * vDir + 5 * Math.sin(t * 21), sx: 1.12, o: vCorre })
    // él: escribe en el aire, los ve pasar y se rinde con la barbilla en el puño
    const alza = suave(tramo(t, 0.15, 0.5)) - suave(tramo(t, 2.0, 2.4)) + 0.75 * suave(tramo(t, 2.95, 3.15)) - 0.75 * suave(tramo(t, 3.75, 4.1))
    const firma = suave(tramo(t, 0.5, 0.6)) * (1 - suave(tramo(t, 1.5, 1.6)))
    const cansa = suave(tramo(t, 4.0, 6.2)) * (1 - fin)
    const suspira = campana(t, 6.6, 0.32)
    pon(s('aW'), { x: 146, y: 162 })
    act(q, k + 'a', {
      gira: 3.4 * gx + 5 * cansa,
      dy: 5 * cansa + 3 * suspira,
      mira: [4 * gx * (1 - 0.5 * cansa), -0.4 + 1.2 * cansa],
      abre: (1 - 0.62 * cansa) * (1 - 0.9 * campana(t, 2.5, 0.08)) * (1 - 0.95 * campana(t, 5.3, 0.16)),
      cejas: [2 * cansa, 7 * cansa, 2 * cansa, -7 * cansa],
      boca: [0, 0.6 * (1 - suave(tramo(t, 2.6, 4))) - 0.5 * cansa, 0.3 * suspira],
      brazo: tope(alza),
      dedo: tope(alza),
      mano: [9 * Math.sin(t * 15) * firma, 5 * Math.sin(t * 30) * firma, 7 * Math.sin(t * 15) * firma],
      resp: 0.012 * Math.sin(t * 2.2) + 0.03 * suspira,
    })
    traza(s('g'), suave(tramo(t, 0.55, 1.45)))
    ve(s('g'), 1 - suave(tramo(t, 1.7, 2.1)))
    // la vela se derrite: esa es la hora que lleva esperando
    const alto = mezcla(21, 1.6, suave(tramo(t, 0.2, 6.1))) + 19.4 * fin
    forma(s('c'), [[196, 143 - alto], [203, 143 - alto], [203 + (21 - alto) * 0.16, 143], [196 - (21 - alto) * 0.16, 143]].flatMap((p) => [p, p]))
    const viva = t < 6.15 || t > 7.2 ? 1 : 0
    pon(s('f'), { x: 199.5, y: 142 - alto, r: 7 * Math.sin(t * 7), sx: viva * (0.9 + 0.12 * Math.sin(t * 13)), sy: viva * (1 + 0.16 * Math.sin(t * 17)) })
    for (const i of [0, 1]) {
      const p = tramo(t, 6.15 + i * 0.16, 7.0 + i * 0.16)
      pon(s('h' + i), { x: 199.5 + (i ? 5 : -3) * p, y: 138 - 24 * p, sx: 0.4 + 1.1 * p, o: p > 0 ? 0.8 * (1 - p) : 0 })
    }
  },
}

/** 3 · Los meseros se pelean las mesas, o nadie las atiende: la jalan de los dos lados con el
 *  cliente en medio; se cansan, se van los dos, y por ahí pasa una bola de paja. */
const mesasSinDueno = {
  ata: [214, 336],
  cuartos: ['salon'],
  foco: [162, 304, 218],
  dur: 7.4,
  cartel: 2.3,
  nudo: [160, 348],
  amarre: [225, 346],
  lazo: [66, 7.5],
  svg: (k) =>
    alguien(k + 'w', parado(mesero), 0.4) +
    alguien(k + 'v', parado(mesera), 0.4) +
    G(
      k + 'm',
      alguien(k + 'a', joven) +
        [0, 1, 2].map((i) => G(k + 'e' + i, T(P.poli([[0, -3.6], [1, -1], [3.6, 0], [1, 1], [0, 3.6], [-1, 1], [-3.6, 0], [-1, -1]], true), { cls: 'ln fino tapa', amp: 0.1 }))).join('') +
        mesa(160, 338, 120, 380) +
        G(k + 'p', plato(150, 338, 14)) +
        G(k + 'q', copa(186, 338)),
    ) +
    ['wi', 'wd', 'vi', 'vd'].map((n) => brazo(k + n)).join('') +
    [0, 1, 2, 3].map((i) => bola(k + 'h' + i, 4)).join('') +
    G(k + 'b', T(D(madeja(0, 0, 11, 1, 0, 60)), { cls: 'ln fino', amp: 0.3 })),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    // el jaloneo: cada tirón es más largo y más rápido
    const JALON = [[0.55, -1, 7], [1.05, 1, 11], [1.5, -1, 15], [1.9, 1, 17], [2.25, -1, 20], [2.55, 1, 21], [2.82, -1, 23], [3.06, 1, 24]]
    let dx = 0
    let antes = 0
    for (let i = 0; i < JALON.length; i++) {
      const [t0, dir, a] = JALON[i]
      const sig = JALON[i + 1]?.[0] ?? 3.3
      if (t >= t0) {
        dx = mezcla(antes, dir * a, rebota(tramo(t, t0, Math.min(sig, t0 + 0.32))))
        antes = dir * a
      }
    }
    const suelta = tramo(t, 3.3, 3.55)
    dx = mezcla(dx, 0, rebota(suelta))
    const pelea = suave(tramo(t, 0.35, 0.6)) * (1 - tramo(t, 3.3, 3.4))
    const vuelve = suave(tramo(t, 6.75, 7.3))
    const vel = Math.sin(t * 20) * pelea
    pon(s('m'), { x: dx, y: -2.4 * Math.abs(vel) * tramo(t, 1.4, 3), r: 0.05 * dx, ox: 160, oy: 380 })
    // los dos meseros: jalan recargados hacia atrás; al soltar salen de espaldas
    const seVa = acelera(tramo(t, 3.3, 3.7))
    const entra = frena(tramo(t, 0, 0.42))
    for (const [quien, lado] of [['w', -1], ['v', 1]]) {
      const x = 160 + lado * (86 + 30 * (1 - Math.max(entra * (t < 3.3 ? 1 : 0), 0)) * (t < 3.3 ? 1 : 0) + 130 * seVa) + dx * 0.9 * (t < 3.4 ? 1 : 0)
      const mio = lim((dx * lado) / 26) // 1 cuando va ganando
      const asoma = t > 6.75 ? 1 : 0
      const xx = asoma ? 160 + lado * mezcla(170, 116, vuelve) : x
      const y = 380 - PIE * 0.4
      const r = lado * (9 + 9 * Math.max(0, mio)) * pelea + lado * 34 * seVa
      pon(s(quien + 'W'), { x: xx, y: y - 12 * salto(tramo(t, 3.3, 3.7)), sx: -lado, sy: 1, r, ox: 0, oy: 0, o: t > 3.75 && !asoma ? 0 : 1 })
      camina(q, k + quien, pelea * t * 26, 0.5 * pelea + 0.9 * (1 - entra))
      act(q, k + quien, { mira: [3.6, 0.6], abre: 1 - 0.3 * Math.max(0, mio) * pelea + 0.35 * seVa, cejas: [3.4 * pelea, 12 * pelea, 3.4 * pelea, -12 * pelea], boca: [0, -0.5 * pelea, 0.45 * pelea * Math.abs(Math.sin(t * 9 + lado))], rubor: pelea, gira: 4 * vel * lado })
      // los brazos van del hombro a la orilla de la mesa
      const alto = y - 12 * salto(tramo(t, 3.3, 3.7))
      const orilla = [160 + lado * 63 + dx, 342]
      for (const [n, cual] of [['i', -lado], ['d', lado]]) {
        const libre = [xx + cual * 26 - lado * 4, alto - 2]
        const mano = [mezcla(orilla[0] + (cual === lado ? lado * 3 : 0), libre[0], suelta), mezcla(orilla[1] + (cual === lado ? 5 : 0), libre[1], suelta)]
        dobla(q, k + quien + n, hombro(xx, alto, 0.4, r, cual), t < 0.3 || asoma ? libre : mano, lado, 19)
        verBrazo(q, k + quien + n, t > 3.75 && !asoma ? 0 : 1)
      }
    }
    // el cliente se marea y, cuando se van, busca a alguien
    const mareo = suave(tramo(t, 1.4, 2.6)) * (1 - suave(tramo(t, 4.4, 4.8)))
    const solo = suave(tramo(t, 4.6, 4.8)) * (1 - suave(tramo(t, 6.9, 7.2)))
    const busca = t < 5.2 ? -1 : t < 5.75 ? 1 : 0
    pon(s('aW'), { x: 160, y: 355, r: -0.32 * dx })
    act(q, k + 'a', {
      gira: -0.5 * dx + 5 * mareo * Math.sin(t * 5) + 5 * solo * busca,
      mira: [solo ? 4.4 * busca * solo : mareo * 3.4 * Math.cos(t * 14), mareo * 2.6 * Math.sin(t * 14) * (1 - solo)],
      abre: (1 + 0.25 * pelea) * (1 - 0.9 * campana(t, 5.98, 0.09)) * (1 - 0.9 * campana(t, 6.3, 0.09)),
      cejas: [-4 * pelea + 2 * solo, -7 * pelea + 6 * solo, -4 * pelea + 2 * solo, 7 * pelea - 6 * solo],
      boca: [0, -0.3 * pelea - 0.4 * solo, 0.4 * mareo * (0.5 + 0.5 * Math.sin(t * 11))],
      pelo: -0.45 * dx,
      brazo: 0,
      mano: [0, 4 * solo, 0],
    })
    for (const i of [0, 1, 2]) {
      const g = t * 6 + (i * 6.283) / 3
      pon(s('e' + i), { x: 160 + 26 * Math.cos(g) - 0.4 * dx, y: 284 + 6 * Math.sin(g), r: t * 90, sx: 0.8 + 0.3 * Math.sin(g), o: mareo * (Math.sin(g) > -0.75 ? 1 : 0.3) })
    }
    pon(s('p'), { x: -0.55 * dx, y: 0, r: 0 })
    pon(s('q'), { ox: 186, oy: 338, r: -0.7 * dx + 9 * Math.sin(t * 13) * Math.exp(-3 * Math.max(0, t - 3.3)) * tramo(t, 3.3, 3.31) })
    // el polvo de los zapatos
    for (const i of [0, 1, 2, 3]) {
      const p = (t * 2.1 + i * 0.25) % 1
      const lado = i % 2 ? 1 : -1
      pon(s('h' + i), { x: 160 + lado * (100 + 16 * p) + dx * 0.9, y: 377 - 8 * p, sx: 0.3 + 0.9 * p, o: pelea * tramo(t, 1, 1.6) * 0.7 * (1 - p) })
    }
    // y por ahí pasa…
    const rueda = tramo(t, 4.75, 6.75)
    pon(s('b'), { x: mezcla(-24, 344, rueda), y: 369 - 9 * Math.abs(Math.sin(rueda * 11)), r: rueda * 900, o: rueda > 0 && rueda < 1 ? 0.85 : 0 })
  },
}

/** 4 · Las comandas se pierden: una se suelta del riel, el cocinero la quiere cachar dos veces y
 *  cae en la sopa. La saca escurriendo y ya no se lee. */
const comandasPerdidas = {
  ata: [411, 306],
  cuartos: ['cocina'],
  foco: [468, 298, 196],
  dur: 7.4,
  cartel: 4.6,
  nudo: [411, 312],
  amarre: [386, 309],
  lazo: [27, 14],
  svg: (k) =>
    [0, 1, 2, 3].map((i) => comanda(k + 'c' + i)).join('') +
    alguien(k + 'a', cocinero) +
    '',
  // lo que va delante de la estufa
  encima: (k) =>
    destello(k + 'r', 20, 29, 10) +
    [0, 1, 2, 3, 4].map((i) => G(k + 'g' + i, T(P.suave([[0, -3.4], [2, 0.4], [0, 2.6], [-2, 0.4]], true), { cls: 'ln fino tapa', amp: 0.1 }))).join('') +
    comanda(k + 'x') +
    G(k + 'm', T(D([[-7.5, 0], [0, -1], [7.5, 0], [9, 7], [5.5, 13], [8, 20], [2, 23.5], [-4, 20], [-8.5, 22], [-6, 13], [-9, 7]]), { cls: 'ln papel', amp: 0.7, n: k + 'mo' }) + raya([P.suave([[-4, 6], [0, 8], [4, 5]]), P.suave([[-4, 12], [-1, 10], [3, 13]]), L(-1, 16, 0, 19, 2)], 'ln tintero', 0.4)) +
    brazo(k + 'b') +
    duda(k + 'd'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    manco(q, k + 'a')
    const fin = suave(tramo(t, 6.9, 7.35))
    // las que sí se quedan colgadas, y la nueva que llega al final
    const X = [500, 522, 566, 588]
    for (const i of [0, 1, 2, 3]) pon(s('c' + i), { x: X[i], y: 227, r: 3 * Math.sin(t * 2.2 + i * 1.7) + 9 * golpe(t, 0.75, 0.5) * Math.sin(t * 24 + i) })
    // la que se suelta: hoja al viento hasta la olla
    const p = tramo(t, 0.75, 2.75)
    const enRiel = t < 0.75 || t > 6.9
    const px = enRiel ? 544 : mezcla(544, 411, suave(p)) + 24 * Math.sin(p * 9.4) * (1 - p * 0.7)
    const py = enRiel ? 227 - 26 * (t > 6.9 ? 1 - rebota(tramo(t, 6.9, 7.3)) : 0) : 227 + 62 * Math.pow(p, 1.25) - 11 * Math.abs(Math.sin(p * 9.4)) * (1 - p)
    pon(s('x'), { x: px, y: py, r: enRiel ? 4 * Math.sin(t * 2.2) + 14 * Math.sin(t * 30) * tramo(t, 0.45, 0.75) * (t < 1 ? 1 : 0) : 46 * Math.cos(p * 9.4) * (1 - p * 0.6), sx: 1, sy: p > 0.94 && !enRiel ? 1 - tramo(p, 0.94, 1) : 1, o: t > 2.75 && t < 6.9 ? 0 : 1 })
    // el cocinero: el brazo la sigue y falla dos veces
    const caeA = 2.75
    const susto = golpe(t, caeA, 0.9)
    const saca = suave(tramo(t, 3.55, 4.05)) * (1 - tramo(t, 6.6, 6.7))
    const lee = suave(tramo(t, 4.05, 4.3)) * (1 - suave(tramo(t, 5.35, 5.5)))
    const alPublico = suave(tramo(t, 5.4, 5.55)) * (1 - fin)
    const CX = 498
    const inclina = -9 * campana(t, 1.45, 0.3) - 15 * campana(t, 2.15, 0.32) - 6 * suave(tramo(t, 3.2, 3.6)) * (1 - suave(tramo(t, 4.0, 4.3)))
    const cx = CX + 0.7 * inclina
    pon(s('aW'), { x: cx, y: 345, r: 0.5 * inclina })
    let mira = [0, 0]
    if (t < caeA) mira = [lim((px - cx) / 26) * 4, lim((py - 298) / 40) * 3.4]
    else if (t < 3.6) mira = [-4, 1.6]
    else if (lee > 0.1 && alPublico < 0.5) mira = [-2.6, 1.4]
    act(q, k + 'a', {
      gira: 0.4 * inclina + 4 * susto * Math.sin(t * 34) + 3 * lee * Math.sin(t * 2.4) + 7 * alPublico * (1 - fin),
      dy: -4 * susto + 2 * lee,
      mira: alPublico > 0.5 ? [0, 0] : mira,
      abre: (1 + 0.4 * susto - 0.5 * lee) * (1 - 0.9 * campana(t, 0.4, 0.08)) * (1 - 0.92 * campana(t, 5.95, 0.09)),
      cejas: [-3 * tramo(t, 0.7, 0.9) * (1 - lee) - 4 * susto + 3 * lee, -5 * susto + 8 * lee, -3 * tramo(t, 0.7, 0.9) * (1 - lee) - 4 * susto - 5 * lee, 5 * susto - 2 * lee],
      boca: [0, 0.4 * (1 - tramo(t, 0.7, 1)) - 0.4 * lee - 0.45 * alPublico, 0.6 * susto + 0.2 * campana(t, 1.45, 0.25) + 0.3 * campana(t, 2.15, 0.25)],
      gota: t > 4.4 && t < 6 ? (t * 0.8) % 1 : -1,
      resp: 0.012 * Math.sin(t * 2.4),
    })
    const base = [cx - 24, 328 + 0.2 * inclina]
    const reposo = [cx - 32, 346]
    const manotazo = Math.max(campana(t, 1.45, 0.26), campana(t, 2.15, 0.26))
    let mano = [mezcla(reposo[0], px + 16, suave(manotazo)), mezcla(reposo[1], py + 14, suave(manotazo))]
    // mete la mano a la olla y la saca
    const mete = suave(tramo(t, 3.1, 3.45)) * (1 - suave(tramo(t, 6.2, 6.5)))
    const arriba = [mezcla(428, 452, saca), mezcla(306, 290, saca)]
    mano = [mezcla(mano[0], arriba[0], mete), mezcla(mano[1], arriba[1], mete)]
    const m = dobla(q, k + 'b', base, mano, -1, 23, 7.6, aMedias(PALMA, Math.max(manotazo, mete * (1 - tramo(t, 3.35, 3.5)), tramo(t, 6.0, 6.15) * mete)))
    verBrazo(q, k + 'b', tramo(Math.max(manotazo, mete), 0.02, 0.2)) // si no lo usa, lo tiene detrás de la barra
    // la comanda mojada, colgando de su mano
    const colgada = t > 3.5 && t < 6.3 ? 1 : 0
    const tira = tramo(t, 6.0, 6.35)
    pon(s('m'), { x: m[0] - 6 - 60 * tira, y: m[1] - 7 - 34 * salto(tira) + 10 * tira, r: 7 * Math.sin(t * 5) - 200 * tira, sx: 1.45, sy: 1.45 * (0.4 + 0.6 * saca), o: colgada * (1 - tramo(tira, 0.8, 1)) })
    // salpica
    pon(s('r'), { x: 411, y: 299, sx: 0.5 + 0.8 * tramo(t, caeA, caeA + 0.22), o: golpe(t, caeA, 0.34) })
    for (let i = 0; i < 5; i++) {
      const g = tramo(t, caeA, caeA + 0.62)
      const vx = [-34, -17, 3, 19, 36][i]
      const cayendo = (t * 1.3 + i * 0.37) % 1
      if (t < 3.6) pon(s('g' + i), { x: 411 + vx * g, y: 298 - (52 - Math.abs(vx) * 0.5) * salto(g) + 22 * g, r: vx * g, sx: 0.9, o: g > 0 && g < 1 ? 1 : 0 })
      else pon(s('g' + i), { x: m[0] - 13 + i * 6, y: m[1] + 27 + 26 * cayendo * cayendo, sx: 0.7, o: i < 3 && colgada && tira === 0 ? 1 - cayendo : 0 })
    }
    pon(s('d'), { x: 466, y: 256 - 2 * Math.sin(t * 4), sx: rebota(tramo(t, 5.45, 5.7)) * (1 - fin), r: -8 })
  },
}

/** 5 · El cierre se alarga: barre cada vez más despacio, se duerme parada en la escoba y la
 *  despierta el sol. */
const silla = (x, y) => raya([L(x - 13, y, x + 13, y, 3), L(x - 12, y, x - 15, y - 24, 3), L(x + 12, y, x + 15, y - 24, 3), L(x + 13, y, x + 16, y + 11, 3), L(x - 13, y, x - 14, y + 2, 2)], 'ln')
const cierreEterno = {
  ata: [268, 231],
  cuartos: ['salon'],
  foco: [172, 300, 200],
  dur: 8,
  cartel: 5.2,
  nudo: [168, 356],
  amarre: [197, 353],
  lazo: [30, 9],
  svg: (k) =>
    // la ventana: la luna baja y al final sale el sol
    `<clipPath id="lo-vent"><rect x="80" y="214" width="54" height="48"/></clipPath>` +
    caja(78, 212, 58, 52, 2, 'ln tapa') +
    `<g clip-path="url(#lo-vent)">` +
    G(k + 'l', T(P.circ(0, 0, 9, 10), { cls: 'lleno', amp: 0.2 })) +
    G(k + 's', T(P.circ(0, 0, 11, 10), { cls: 'ln tapa', amp: 0.3 }) + destello(k + 'sr', 14.5, 21, 9, 'ln')) +
    '</g>' +
    raya([L(107, 212, 107, 264), L(78, 238, 136, 238)]) +
    mesa(64, 338, 62, 380, 16) +
    silla(64, 325) +
    mesa(276, 338, 62, 380, 16) +
    silla(276, 325) +
    alguien(k + 'a', parado(mesera), 0.42) +
    G(k + 'e', T(L(0, -34, 0, 38, 5), { cls: 'ln', amp: 0.15 }) + T(P.poli([[-6, 36], [6, 36], [11, 53], [-11, 53]], true), { cls: 'ln tapa', amp: 0.4 }) + raya([L(-4, 41, -6, 52, 2), L(0, 41, 0, 52, 2), L(4, 41, 6, 52, 2)], 'ln fino tenue')) +
    brazo(k + 'i') +
    brazo(k + 'd') +
    [0, 1, 2].map((i) => bola(k + 'h' + i, 3.4)).join('') +
    [0, 1, 2].map((i) => zeta(k + 'z' + i)).join('') +
    bola(k + 'g', 6),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    sala.lampara = 0
    // cada barrida es más lenta que la anterior
    const cansa = suave(tramo(t, 0.6, 4.2))
    const f = 9 * Math.min(t, 4.4) - 0.92 * Math.min(t, 4.4) ** 2
    const despierta = tramo(t, 6.1, 6.2)
    const duermeA = suave(tramo(t, 4.1, 4.6)) * (1 - despierta)
    const barre = (1 - suave(tramo(t, 3.9, 4.4))) + suave(tramo(t, 7.1, 7.5))
    const vaiven = Math.sin(t > 7 ? t * 9 : f) * barre
    const x = 166 + 5 * vaiven
    const salta = salto(tramo(t, 6.1, 6.45))
    pon(s('aW'), { x, y: 380 - PIE * 0.42 - 9 * salta, r: 3 * vaiven + 7 * duermeA + 1.5 * Math.sin(t * 2.1) * duermeA })
    camina(q, k + 'a', 0, 0)
    const ronca = 0.5 + 0.5 * Math.sin(t * 3.1)
    act(q, k + 'a', {
      gira: 4 * vaiven + 17 * duermeA + 2 * ronca * duermeA,
      dy: 3 * cansa * (1 - despierta) + 8 * duermeA,
      mira: [mezcla(2.5 * vaiven, -3.4, despierta * (1 - suave(tramo(t, 6.7, 6.8)))) + 3.6 * suave(tramo(t, 6.75, 6.85)) * (1 - tramo(t, 7.1, 7.2)), mezcla(2.4, -2, despierta) + 2 * suave(tramo(t, 7.1, 7.3))],
      abre: (1 - 0.62 * cansa * (1 - despierta)) * (1 - 0.95 * duermeA) * (1 + 0.4 * golpe(t, 6.1, 1)) * (1 - 0.9 * campana(t, 1.6, 0.09)) * (1 - 0.95 * campana(t, 3.1, 0.2)),
      cejas: [2 * cansa - 7 * golpe(t, 6.1, 1), 7 * cansa, 2 * cansa - 7 * golpe(t, 6.1, 1), -7 * cansa],
      boca: [0, -0.3 * cansa, 0.32 * duermeA * ronca + 0.5 * golpe(t, 6.1, 0.8) + 0.7 * campana(t, 3.1, 0.3)],
    })
    const ex = x + 27 + 9 * vaiven
    const ey = 326 - 5 * salta
    const er = -20 * vaiven - 9 * duermeA
    pon(s('e'), { x: ex, y: ey, r: er })
    const g = (er * Math.PI) / 180
    const enEscoba = (d) => [ex - Math.sin(g) * d, ey + Math.cos(g) * d]
    const cy = 380 - PIE * 0.42 - 9 * salta
    const cr = 3 * vaiven + 7 * duermeA
    dobla(q, k + 'd', hombro(x, cy, 0.42, cr, 1), enEscoba(-17), 1, 16)
    dobla(q, k + 'i', hombro(x, cy, 0.42, cr, -1), enEscoba(1), 1, 24)
    for (const i of [0, 1, 2]) {
      const p = (f / 6.283 + i / 3) % 1
      pon(s('h' + i), { x: ex + (12 + 16 * p) * (vaiven > 0 ? 1 : -1), y: 376 - 9 * p, sx: 0.4 + p, o: 0.7 * barre * (1 - p) * Math.abs(Math.cos(f)) })
    }
    duermeZ(q, k + 'z', t, x + 20, 284, duermeA)
    pon(s('g'), { x: x + 13, y: 312, sx: duermeA * (0.35 + 0.75 * ronca) })
    // las horas se van: la luna baja y sale el sol
    const luna = tramo(t, 0, 5.4)
    pon(s('l'), { x: mezcla(92, 124, luna), y: mezcla(224, 276, acelera(luna)) })
    const sol = rebota(tramo(t, 5.85, 6.3)) - acelera(tramo(t, 7.4, 7.9))
    pon(s('s'), { x: 107, y: mezcla(290, 239, sol), r: t * 14 })
    sala.hora = -300 + 330 * suave(tramo(t, 0, 6))
  },
}

/** 6 · Se ofrece algo que ya se acabó: de un lado del muro el mesero lo promete; del otro, el
 *  cocinero voltea la olla y no cae nada. */
const ofrecenAgotado = {
  ata: [323, 288],
  cuartos: ['salon', 'cocina'],
  foco: [320, 302, 238],
  dur: 7.8,
  cartel: 3.1,
  nudo: [323, 300],
  amarre: [323, 279],
  lazo: [15, 22],
  svg: (k) =>
    alguien(k + 'a', clienta, 0.4) +
    mesa(222, 340, 76, 380, 22) +
    copa(200, 340) +
    // lo que ella se está imaginando
    G(k + 'n', T(P.suave(Array.from({ length: 21 }, (_, i) => { const a = (i / 21) * 6.283; const r = 0.9 + 0.13 * Math.abs(Math.sin(a * 3.5 + 0.4)); return [Math.sin(a) * 30 * r, -Math.cos(a) * 22 * r] }), true), { cls: 'ln tapa', amp: 0.5 }) + T(P.elipse(0, 8, 17, 3, 12), { cls: 'ln', amp: 0.15 }) + T(P.suave([[-11, 7], [-9, -1], [-3, -5], [4, -4], [10, 0], [11, 7]], true), { cls: 'ln tapa', amp: 0.3 }) + raya([P.suave([[-5, -8], [-7, -11], [-4, -14]]), P.suave([[1, -8], [-1, -11], [2, -14]]), P.suave([[7, -6], [5, -9], [8, -12]])], 'ln fino', 0.3)) +
    [0, 1].map((i) => bola(k + 'o' + i, 2.6 + i * 1.6)).join('') +
    destello(k + 'pf', 18, 32, 9) +
    alguien(k + 'w', parado(mesero), 0.42) +
    brazo(k + 'wd') +
    G(k + 'mn', T(P.poli([[-9, -13], [9, -13], [9, 13], [-9, 13]], true), { cls: 'ln papel', amp: 0.2 }) + raya([L(-5, -7, 5, -7, 2), L(-5, -2, 3, -2, 2), L(-5, 3, 5, 3, 2), L(-5, 8, 2, 8, 2)], 'ln tintero', 0.1)) +
    // el muro con su ventanita
    '<rect class="lo-luz" x="319" y="262" width="8" height="56"/><g>' + T(P.rect(319, 194, 8, 70, 0.5), { cls: 'ln tapa', amp: 0.15 }) + T(P.rect(319, 318, 8, 62, 0.5), { cls: 'ln tapa', amp: 0.15 }) + T(P.rect(311, 315, 24, 4.5, 1), { cls: 'ln tapa', amp: 0.15 }) + '</g>' +
    alguien(k + 'c', cocinero, 0.4) +
    caja(342, 336, 262, 46, 2) +
    raya([L(342, 344, 604, 344), L(398, 344, 398, 382), L(454, 344, 454, 382), L(510, 344, 510, 382)], 'ln fino tenue') +
    olla(k + 'ol') +
    [0, 1].map((i) => G(k + 'mo' + i, raya([P.suave([[0, 0], [4, -4], [6, 0], [2, 1.4]], true), P.suave([[0, 0], [-4, -4], [-6, 0], [-2, 1.4]], true)], 'ln fino', 0.2) + '<circle class="lleno" r="1.5"/>')).join('') +
    G(k + 'go', T(P.suave([[0, -3.8], [2.2, 0.4], [0, 2.8], [-2.2, 0.4]], true), { cls: 'ln fino tapa', amp: 0.1 })) +
    brazo(k + 'ci') +
    brazo(k + 'cd') +
    comanda(k + 'x'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    manco(q, k + 'c')
    sala.lampara = 0
    const fin = suave(tramo(t, 7.3, 7.75))
    const truena = 5.75
    // ella: se le antoja, y luego se le cae la cara
    const antoja = suave(tramo(t, 0.7, 1.0)) * (1 - suave(tramo(t, truena, truena + 0.12)))
    const triste = suave(tramo(t, truena + 0.05, truena + 0.4)) * (1 - fin)
    pon(s('aW'), { x: 216, y: 357, r: 1.6 * Math.sin(t * 5) * antoja })
    act(q, k + 'a', { gira: -4 * antoja + 3 * Math.sin(t * 2.4) * antoja + 9 * triste, dy: 6 * triste, mira: [3 - 3 * triste, -2 + 3 * triste], feliz: antoja > 0.6 ? 1 : 0, abre: 1 - 0.35 * triste, cejas: [-3 * antoja + 2 * triste, 9 * triste, -3 * antoja + 2 * triste, -9 * triste], boca: [0, 0.5 + 0.6 * antoja - 1.2 * triste, 0.55 * antoja * (0.5 + 0.5 * Math.sin(t * 7))], brazo: 0, rubor: antoja, gota: -1 })
    const infla = rebota(tramo(t, 0.75, 1.15))
    const poof = tramo(t, truena, truena + 0.14)
    pon(s('n'), { x: 214, y: 246 + 1.6 * Math.sin(t * 2), sx: infla * (1 + 0.25 * poof), o: 1 - poof })
    for (const i of [0, 1]) pon(s('o' + i), { x: 215 + i * 1, y: 281 - i * 8, sx: rebota(tramo(t, 0.6 + i * 0.1, 0.85 + i * 0.1)), o: 1 - poof })
    pon(s('pf'), { x: 214, y: 246, sx: 0.8 + 0.5 * tramo(t, truena, truena + 0.25), o: golpe(t, truena, 0.36) })
    // el mesero: presume el platillo, manda la comanda y luego no sabe dónde meterse
    const presume = suave(tramo(t, 0.15, 0.45)) * (1 - suave(tramo(t, 2.5, 2.75)))
    const manda = suave(tramo(t, 2.55, 2.85)) * (1 - suave(tramo(t, 3.3, 3.5)))
    const helado = suave(tramo(t, 4.75, 4.9)) * (1 - fin)
    const esconde = suave(tramo(t, 6.25, 6.55)) * (1 - fin)
    const wy = 380 - PIE * 0.42
    pon(s('wW'), { x: 283 + 2 * manda, y: wy, sx: -1, sy: 1, r: -3 * presume + 5 * manda })
    camina(q, k + 'w', 0, 0)
    act(q, k + 'w', { gira: 5 * presume * Math.sin(t * 4) - 5 * helado, mira: [presume ? 3.4 : -3.6 * (manda + (t > 3.5 && t < 5 ? 1 : 0)) + 2.6 * helado * (1 - esconde), presume ? 1 : 0], feliz: t > 1.2 && t < 2.3 ? 1 : 0, abre: 1 + 0.35 * golpe(t, 4.8, 0.7), cejas: [-3 * presume - 5 * helado, -2 * presume - 8 * helado, -3 * presume - 5 * helado, 2 * presume + 8 * helado], boca: [0, 0.9 * (1 - helado) - 0.4 * helado, 0.35 * presume * Math.abs(Math.sin(t * 8)) + 0.2 * helado], gota: helado > 0.5 ? (t * 1.3) % 1 : -1 })
    // la carta en la mano: la enseña, y al final se tapa la cara
    const carta = [mezcla(mezcla(268, 252, presume), 283, esconde), mezcla(mezcla(338, 312, presume), 297, esconde)]
    const mano = manda > 0.02 ? [mezcla(carta[0], 313, manda), mezcla(carta[1], 304, manda)] : carta
    dobla(q, k + 'wd', hombro(283 + 2 * manda, wy, 0.42, 0, manda > 0.3 ? 1 : -1), mano, manda > 0.3 ? 1 : -1, 19, 7.6, manda > 0.3 ? SENALA : PUNO)
    pon(s('mn'), { x: carta[0] - 3, y: carta[1] - 14, r: -7 * presume + 3 * Math.sin(t * 6) * presume, sx: 1 + 0.35 * esconde, sy: 1 + 0.35 * esconde })
    // la comanda cruza la ventanita
    const cruza = suave(tramo(t, 2.85, 3.35))
    pon(s('x'), { x: mezcla(311, 356, cruza), y: 292 - 7 * salto(cruza), r: -12 + 22 * cruza + 3 * Math.sin(t * 5), sx: 0.95, o: t > 2.6 && t < 5.2 ? 1 : 0 })
    // el cocinero: primero voltea la olla; luego lee la comanda y se asoma a decir que no
    const vacia = suave(tramo(t, 0.9, 1.25)) * (1 - suave(tramo(t, 2.7, 3.0)))
    const agita_ = vacia * Math.sin(t * 22) * (campana(t, 1.75, 0.35) + campana(t, 2.35, 0.25))
    const lee = suave(tramo(t, 3.3, 3.5)) * (1 - suave(tramo(t, 4.25, 4.4)))
    const asoma = suave(tramo(t, 4.35, 4.65)) * (1 - suave(tramo(t, 5.6, 5.95)))
    const niega = asoma * Math.sin(t * 13)
    const cx = mezcla(388, 353, asoma)
    pon(s('cW'), { x: cx, y: 351 - 6 * asoma, sx: -1, sy: 1, r: -7 * asoma })
    act(q, k + 'c', {
      gira: 12 * niega + 5 * agita_ + 3 * vacia,
      mira: [asoma > 0.3 ? 4 : vacia > 0.3 ? 1.6 : lee > 0.3 ? 3.4 : 0, vacia > 0.3 ? -1.4 : lee > 0.3 ? -0.6 : 0],
      abre: (1 + 0.45 * golpe(t, 3.45, 0.7)) * (1 - 0.9 * campana(t, 2.62, 0.09)) * (1 - 0.35 * asoma),
      cejas: [2 * vacia - 6 * golpe(t, 3.45, 0.7) + 2 * asoma, 7 * vacia + 7 * asoma, 2 * vacia - 6 * golpe(t, 3.45, 0.7) + 2 * asoma, -7 * vacia - 7 * asoma],
      boca: [0, -0.5 * vacia - 0.5 * asoma, 0.5 * golpe(t, 3.45, 0.5)],
    })
    const volteo = -168 * vacia
    const ox = mezcla(430, 412, vacia)
    const oy = 336 - 46 * vacia - 6 * Math.abs(agita_)
    pon(s('ol'), { x: ox, y: oy, r: volteo + 6 * agita_, ox: 0, oy: -12 })
    // una mano a cada asa; con la izquierda toma la comanda y luego se apoya en la ventanita
    const izq = lee > 0.02 ? [mezcla(ox - 24, 366, lee), mezcla(oy - 10, 312, lee)] : [ox - 24, oy - 12]
    dobla(q, k + 'ci', [cx - 20, 334 - 6 * asoma], [mezcla(izq[0], 337, asoma), mezcla(izq[1], 312, asoma)], -1, 20)
    dobla(q, k + 'cd', [cx + 20, 334 - 6 * asoma], [ox + 22, oy - 10], 1, 20)
    verBrazo(q, k + 'ci', Math.max(vacia, lee, asoma) > 0.03 ? 1 : 0)
    verBrazo(q, k + 'cd', vacia > 0.03 ? 1 : 0)
    // cae una gota y salen volando dos moscas
    const gota = tramo(t, 1.9, 2.25)
    pon(s('go'), { x: 412, y: mezcla(306, 330, acelera(gota)), o: gota > 0 && gota < 1 ? 1 : 0 })
    for (const i of [0, 1]) {
      const v = tramo(t, 2.0 + i * 0.22, 3.6 + i * 0.22)
      pon(s('mo' + i), { x: 412 + (i ? 1 : -1) * 40 * v + 9 * Math.sin(v * 17 + i), y: 300 - 58 * v + 6 * Math.cos(v * 21), sx: 1, sy: 0.6 + 0.4 * Math.sin(t * 60), o: v > 0 && v < 1 ? Math.min(1, (1 - v) * 4) : 0 })
    }
  },
}

/** 7 · La caja no cuadra al cerrar: cuenta, le falta una, vuelve a contar… y la que falta se va
 *  rodando. */
const MONEDAS = 7
const cajaNoCuadra = {
  ata: [474, 138],
  cuartos: ['oficina'],
  foco: [478, 104, 200],
  dur: 8,
  cartel: 3.4,
  nudo: [474, 150],
  amarre: [383, 150],
  lazo: [92, 8],
  svg: (k) =>
    alguien(k + 'a', dueno) +
    brazo(k + 'd') +
    // el escritorio
    caja(388, 139, 172, 7.5, 1.5) +
    caja(440, 146.5, 68, 28, 1) +
    caja(396, 146.5, 44, 39.5, 1.5) +
    caja(508, 146.5, 44, 39.5, 1.5) +
    raya([L(396, 166, 440, 166), L(508, 166, 552, 166), L(414, 156, 422, 156, 2), L(414, 176, 422, 176, 2), L(526, 156, 534, 156, 2), L(526, 176, 534, 176, 2)], 'ln fino tenue') +
    // la sumadora y su tira
    T(D(Array.from({ length: 24 }, (_, i) => [540, 120 - i])), { cls: 'ln papel', amp: 0.3, n: k + 'ti' }) +
    G(k + 'su', T(P.poli([[-16, 0], [16, 0], [13, -17], [-13, -17]], true), { cls: 'ln tapa', amp: 0.2 }) + raya([0, 1].flatMap((i) => [0, 1, 2, 3].map((j) => L(-8.6 + j * 5.2, -11 + i * 5, -6.6 + j * 5.2, -11 + i * 5, 2))), 'ln fino', 0.08)) +
    // las dos pilas: lo vendido y lo que hay
    raya([L(410, 138, 436, 138, 3), L(490, 138, 516, 138, 3)], 'ln') +
    Array.from({ length: MONEDAS * 2 - 1 }, (_, i) => G(k + 'm' + i, T(P.elipse(0, 0, 10.5, 3.1, 12), { cls: 'ln tapa', amp: 0.12 }))).join('') +
    G(k + 'fa', T(P.elipse(0, 0, 11.5, 3.6, 12), { cls: 'ln ln-rojo punteada', amp: 0.1 })) +
    G(k + 'ex', T(L(0, -9, 0, 0, 3), { cls: 'ln ln-rojo', amp: 0.15 }) + '<circle class="rojo" cx="0" cy="5" r="1.5"/>') +
    destello(k + 'pu', 16, 25, 9) +
    G(k + 'ro', T([P.circ(0, 0, 6.4, 10), P.circ(0, 0, 3.4, 8)], { cls: 'ln tapa', amp: 0.12 })),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.35, 7.85))
    const PILA = [423, 503] // dónde va cada una
    const y0 = 136
    const golpeMesa = 5.35
    // cuenta dos veces, la segunda más rápido: toca cada moneda y la moneda brinca
    const cuenta1 = tramo(t, 0.35, 1.85) * (MONEDAS - 1)
    const cuenta2 = tramo(t, 2.75, 3.6) * (MONEDAS - 1)
    const va = t < 2.3 ? cuenta1 : cuenta2
    const contando = (t > 0.35 && t < 1.9) || (t > 2.75 && t < 3.65)
    const tumba = tramo(t, golpeMesa, golpeMesa + 0.5)
    for (let i = 0; i < MONEDAS * 2 - 1; i++) {
      const pila = i < MONEDAS ? 0 : 1
      const n = pila ? i - MONEDAS : i
      const toque = contando ? campana(va, n, 0.55) : 0
      const brinca = golpe(t, golpeMesa, 0.42) * Math.abs(Math.sin((t - golpeMesa) * 11)) * (3 + n * 2.6)
      const ladea = tumba * (1 - fin) * Math.sin(n * 2.3 + pila) * (2 + n * 0.9)
      pon(s('m' + i), { x: PILA[pila] + 0.8 * Math.sin(n * 2.1) + ladea + (pila ? 2.6 : -2.6) * toque, y: y0 - n * 4.9 - 1.6 * toque - brinca, r: ladea * 1.3 })
    }
    // falta una: el hueco en rojo
    const falta = (suave(tramo(t, 1.85, 2.0)) - suave(tramo(t, 2.6, 2.75)) + suave(tramo(t, 3.6, 3.7))) * (1 - suave(tramo(t, golpeMesa, golpeMesa + 0.1)))
    const late = 1 + 0.1 * Math.sin(t * 14)
    pon(s('fa'), { x: 503, y: y0 - (MONEDAS - 1) * 4.9, sx: rebota(tope(falta)) * late, sy: rebota(tope(falta)) * late, o: tope(falta) })
    pon(s('ex'), { x: 503, y: y0 - (MONEDAS - 1) * 4.9 - 14 - 2 * Math.abs(Math.sin(t * 7)), sx: rebota(tope(falta)), o: tope(falta) })
    // la sumadora escupe tira y tira
    const tecla = (t > 1.95 && t < 2.6) || (t > 3.7 && t < 5.1)
    const largo = 9 + 26 * tramo(t, 1.95, 2.6) + 98 * tramo(t, 3.7, 5.1)
    const queda = largo * (1 - fin) + 9 * fin
    pon(s('su'), { x: 541, y: 139 - (tecla ? 1.2 * Math.abs(Math.sin(t * 38)) : 0), sx: 1, sy: tecla ? 1 - 0.05 * Math.abs(Math.sin(t * 38)) : 1 })
    // la tira sube, se enrosca hacia afuera y cae por la orilla del escritorio hasta el piso
    const enTira = (p) => {
      if (p < 16) return [541, 122 - p]
      const g = (p - 16) / 13
      if (g < Math.PI * 0.9) return [554 - 13 * Math.cos(g), 106 - 13 * Math.sin(g)]
      const cae = p - 16 - 13 * Math.PI * 0.9
      return [566.4 + 2.4 * Math.sin(cae * 0.1 + t * 1.6), 102 + cae]
    }
    forma(s('ti'), tubo(Array.from({ length: 12 }, (_, i) => enTira((i / 11) * Math.min(queda, 134))), 11))
    // él
    const mareo = suave(tramo(t, 3.7, 5.1))
    const cabezazo = acelera(tramo(t, golpeMesa - 0.22, golpeMesa)) * (1 - suave(tramo(t, 6.15, 6.45)))
    const busca = suave(tramo(t, 6.2, 6.4)) * (1 - fin)
    const rueda = tramo(t, 6.0, 7.5)
    const rx = mezcla(452, 604, frena(rueda) * 0.4 + rueda * 0.6)
    pon(s('aW'), { x: 463, y: 158 + 2 * cabezazo, r: 0.8 * Math.sin(t * 1.9) })
    act(q, k + 'a', {
      gira: 3 * Math.sin(t * 2) + 6 * tope(falta) + 2 * cabezazo,
      dy: 27 * cabezazo + 2 * mareo,
      sy: 1 - 0.06 * golpe(t, golpeMesa, 0.2),
      mira: contando ? [3.4 * Math.sin(va * 3.14) * 0.4 + 1.4, 3.2 - va * 0.45] : busca ? [lim((rx - 463) / 34) * 4.4, 1.2] : [3 * tope(falta), 1.4 * tope(falta)],
      abre: (1 + 0.4 * golpe(t, 1.9, 0.6) + 0.35 * golpe(t, 3.62, 0.5) - 0.45 * mareo * (1 - busca) + 0.25 * busca) * (1 - 0.95 * cabezazo) * (1 - 0.9 * campana(t, 2.45, 0.08)),
      cejas: [-4 * golpe(t, 1.9, 0.6) + 3 * mareo * (1 - busca) - 4 * busca, 8 * mareo * (1 - busca), -4 * golpe(t, 1.9, 0.6) + 3 * mareo * (1 - busca) - 4 * busca, -8 * mareo * (1 - busca)],
      boca: [0, contando ? 0.1 : -0.5 * tope(falta) - 0.3 * mareo, contando ? 0.22 * Math.abs(Math.sin(va * 3.14)) : 0.3 * golpe(t, 1.9, 0.5) + 0.25 * busca],
      brazo: 0,
      mano: [0, 30 * cabezazo, 0],
      gota: mareo > 0.2 && cabezazo < 0.2 && !busca ? (t * 1.1) % 1 : -1,
      resp: 0.012 * Math.sin(t * 2.2),
    })
    // el dedo que cuenta
    const cuentaYa = suave(tramo(t, 0.1, 0.35)) * (1 - suave(tramo(t, 1.9, 2.1))) + suave(tramo(t, 2.5, 2.75)) * (1 - suave(tramo(t, 3.65, 3.85)))
    dobla(q, k + 'd', [444, 141], [mezcla(446, 441, cuentaYa), mezcla(152, y0 - va * 4.9 + 5 - 1.5 * Math.abs(Math.sin(va * 3.14)), cuentaYa)], 1, 14, 7.6, { ...SENALA, r: -74 })
    verBrazo(q, k + 'd', tramo(cuentaYa, 0.05, 0.3))
    pon(s('pu'), { x: 463, y: 134, sx: 1.2, sy: 0.7, o: golpe(t, golpeMesa, 0.3) })
    // ahí va la que faltaba
    const y = rx < 562 ? 131 : 131 + 49 * acelera(tramo(rx, 562, 590))
    pon(s('ro'), { x: rx, y: y - 7 * Math.abs(Math.sin(rueda * 9)) * (1 - rueda), r: rx * 9, o: rueda > 0 && rueda < 1 ? 1 : 0 })
  },
}

/** Cada problema del giro, con su escena. */
export const ESCENAS = {
  'servicio-lento': servicioLento,
  'cuenta-tarda': cuentaTarda,
  'mesas-sin-dueno': mesasSinDueno,
  'comandas-perdidas': comandasPerdidas,
  'cierre-eterno': cierreEterno,
  'ofrecen-agotado': ofrecenAgotado,
  'caja-no-cuadra': cajaNoCuadra,
}
/** Lo que se ve en cada cuarto cuando no se ha marcado nada ahí: un día cualquiera. */
export const DIA = { terraza: 'cuenta-tarda', oficina: 'caja-no-cuadra', salon: 'servicio-lento', cocina: 'comandas-perdidas' }

// ═══════════════ La fachada ═══════════════

/** Media fachada (lado −1 la izquierda, 1 la derecha): se abre como la puerta de una casa de muñecas. */
export function fachada(lado) {
  const X = (x) => (lado < 0 ? x : 600 - x)
  const R = (x, y, w, h, r) => P.rect(lado < 0 ? x : 600 - x - w, y, w, h, r)
  const linea = (x1, y1, x2, y2, n) => L(X(x1), y1, X(x2), y2, n)
  const ventana = (x) =>
    T(R(x, 44, 66, 92, 3), { cls: 'ln tapa', amp: 0.3 }) +
    T(R(x + 5, 49, 56, 82, 2), { cls: 'blq', amp: 0.2 }) +
    raya([linea(x + 33, 44, x + 33, 136), linea(x, 84, x + 66, 84)]) +
    T([P.suave([[X(x + 5), 49], [X(x + 14), 66], [X(x + 5), 92]]), P.suave([[X(x + 61), 49], [X(x + 52), 66], [X(x + 61), 92]])], { cls: 'ln fino', amp: 0.3 }) +
    T(R(x - 6, 136, 78, 7, 1), { cls: 'ln tapa', amp: 0.2 })
  const N = 8
  const ancho = 308 / N
  const toldo = Array.from({ length: N }, (_, i) => {
    const a = X(-8 + i * ancho)
    const b = X(-8 + (i + 1) * ancho)
    return P.suave([[a, 198], [b, 198], [b, 230], [(a + b) / 2, 240], [a, 230]].flatMap((p, j) => (j < 3 || j === 4 ? [p, p] : [p])), true)
  })
  return (
    T(P.poli([[X(-8), -8], [X(300), -8], [X(300), 388], [X(-8), 388]], true), { cls: 'ln tapa gordo', amp: 0.3 }) +
    raya([linea(-8, 8, 300, 8), linea(-8, 180, 300, 180), linea(-8, 190, 300, 190)], 'ln fino tenue') +
    ventana(42) +
    ventana(168) +
    // el aparador, con su brillo y su jardinera
    T(R(22, 252, 172, 96, 3), { cls: 'ln tapa', amp: 0.3 }) +
    T(R(28, 258, 160, 84, 2), { cls: 'blq', amp: 0.2 }) +
    raya([linea(52, 318, 92, 266), linea(66, 318, 90, 288)], 'ln fino') +
    T([P.suave([[X(34), 356], [X(42), 342], [X(54), 352], [X(66), 338], [X(80), 351], [X(96), 340], [X(110), 352], [X(126), 338], [X(140), 351], [X(156), 341], [X(170), 352], [X(182), 356]])], { cls: 'ln fino tapa', amp: 0.6 }) +
    T(R(26, 356, 164, 18, 2), { cls: 'ln tapa', amp: 0.25 }) +
    // su hoja de la puerta
    T(R(238, 252, 62, 136, 1), { cls: 'ln tapa', amp: 0.25 }) +
    T(R(248, 264, 42, 70, 3), { cls: 'ln fino vidrio', amp: 0.2 }) +
    T(R(286, 314, 4, 26, 2), { cls: 'ln tapa', amp: 0.1 }) +
    // el toldo a rayas
    toldo.map((f, i) => T(f, { cls: i % 2 ? 'ln tapa' : 'ln tapa', amp: 0.35 }) + (i % 2 ? '' : T(f, { cls: 'blq', amp: 0.35 }))).join('')
  )
}
