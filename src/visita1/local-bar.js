import Trazo from '../core/trazo-vivo.js'
import { alguien, aMedias, bola, brazo, busto, caja, calvo, cara, chispas, clienta, comanda, deCalle, dePie, destello, deVestido, dobla, duermeZ, esquinas, guarda, joven, L, lim, llena, mano, mesa, mesera, mesero, PALMA, parado, PUNO, raya, sala, SENALA, tubo, vaso, verBrazo, VISERA, vive, zeta } from './local-piezas.js'
import { cantinero, chinos, galan, godin, jefa, nuca } from './local-gente.js'

// El bar por dentro. Arriba, la terraza y la bodega donde se hace el corte; abajo, la pista y la
// barra. Siete escenas, una por cada problema frecuente del giro (content/nichos/bar.js). Cómo
// queda cada una sin el problema está en `local-bar-resuelto.js`; la forma de una escena se
// explica en `local-comida.js`, y las medidas del edificio, en `local-giros.js`.

const { P, D, T, G, tope, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, pon, ve, forma } = Trazo

// ═══════════════ Las cosas del bar ═══════════════

const deRepisa = (x0, x1, y, n, corrida) =>
  Array.from({ length: n }, (_, i) => {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n
    const h = [27, 21, 30, 24, 28, 19][(i + corrida) % 6]
    const w = [7, 9.4, 6, 8, 7, 10][(i + corrida) % 6]
    return P.poli([[x - w / 2, y], [x - w / 2, y - h * 0.6], [x - 1.5, y - h * 0.78], [x - 1.5, y - h], [x + 1.5, y - h], [x + 1.5, y - h * 0.78], [x + w / 2, y - h * 0.6], [x + w / 2, y]], true)
  })
/** Una botella de pie; el origen es el centro de su base. `ponBotella` le baja el nivel (1 a 0). */
export const botella = (n) =>
  G(
    n,
    T(P.poli([[-6, 0], [-6, -20], [-2.4, -26], [-2.4, -35], [2.4, -35], [2.4, -26], [6, -20], [6, 0]], true), { cls: 'ln tapa', amp: 0.2 }) +
      T(D(esquinas([[-4.4, -18], [4.4, -18], [4.4, -1.6], [-4.4, -1.6]])), { cls: 'lleno', amp: 0.15, n: n + 'q' }) +
      T(P.rect(-6, -14, 12, 8, 0.6), { cls: 'ln fino tapa', amp: 0.1 }),
  )
export function ponBotella(q, n, { x, y, r = 0, s = 1, nivel = 1, o = 1 }) {
  pon(q(n), { x, y, r, sx: s, o })
  const h = 1.8 + 17 * tope(nivel)
  // boca abajo, lo que queda se va para el cuello
  const volteada = Math.cos((r * Math.PI) / 180) < 0
  forma(q(n + 'q'), esquinas(volteada ? [[-4.4, -19.4], [4.4, -19.4], [4.4, -19.4 + h * 0.98], [-4.4, -19.4 + h * 0.98]] : [[-4.4, -h], [4.4, -h], [4.4, -1.6], [-4.4, -1.6]]))
  ve(q(n + 'q'), nivel > 0.02 ? 1 : 0)
}
export const coctelera = (n) => G(n, T(P.poli([[-7.6, -5], [7.6, -5], [5.8, 14], [-5.8, 14]], true), { cls: 'ln tapa', amp: 0.2 }) + raya([L(-7, 1, 7, 1, 2)], 'ln fino', 0.1))
export const tapon = (n) => G(n, T(P.poli([[-8.2, 0], [8.2, 0], [5, -9], [-5, -9]], true), { cls: 'ln tapa', amp: 0.2 }) + T(P.rect(-3, -13, 6, 4.4, 1), { cls: 'ln tapa', amp: 0.1 }))
/** El coctel de la carta: copa abierta, con su sombrillita. El origen es la base. */
const sombrilla = () => T(L(0, 0, 0, -21, 3), { cls: 'ln fino', amp: 0.1 }) + T(P.suave([[-12, -17], [-7, -24], [0, -26.5], [7, -24], [12, -17], [6, -19], [0, -17.4], [-6, -19]], true), { cls: 'ln papel', amp: 0.2 }) + raya([L(0, -26, -4, -18.4, 2), L(0, -26, 4, -18.4, 2)], 'ln tintero', 0.1)
export const sombrillita = (n) => G(n, sombrilla())
export const copon = (n, lleno = true) =>
  G(
    n,
    (lleno ? T(P.poli([[-11.6, -20], [11.6, -20], [0, -9]], true), { cls: 'lleno', amp: 0.15, n: n + 'q' }) : '') +
      raya([P.poli([[-15, -23], [0, -8.4], [15, -23]]), L(0, -8.4, 0, -0.8, 2), L(-6, -0.6, 6, -0.6, 2)], 'ln', 0.15) +
      (lleno ? T(P.circ(12, -25, 3.6, 7), { cls: 'ln tapa', amp: 0.1 }) + `<g transform="translate(-4 -9) rotate(-24)">${sombrilla()}</g>` : ''),
  )
/** Una bandeja con lo que traiga encima; el origen es el centro de la bandeja. */
/** La misma bandeja, abrazada: se le ve la cara. */
export const disco = (n) => G(n, T(P.circ(0, 0, 14.5, 13), { cls: 'ln tapa', amp: 0.2 }) + T(P.circ(0, 0, 11, 12), { cls: 'ln fino tenue', amp: 0.2 }))
export const bandeja = (n, dentro = '') => G(n, dentro + T(P.elipse(0, 0, 21, 2.8, 12), { cls: 'ln tapa', amp: 0.2 }))
/** Un gorrito de fiesta, para ponerlo encima de alguien (el origen es la coronilla). */
export const gorrito = (n) => G(n, T(P.poli([[-7.5, 1], [0, -17], [7.5, 1]], true), { cls: 'ln tapa', amp: 0.2 }) + T(P.circ(0, -18, 2.4, 7), { cls: 'lleno', amp: 0.2 }) + raya([L(-5, -4, 4, -8, 2)], 'ln fino', 0.1))
/** Un globo; el origen es el nudo. */
export const globo = (n) => G(n, T(P.suave([[0, 0], [-9, -9], [-10.5, -20], [-6, -28], [0, -30], [6, -28], [10.5, -20], [9, -9]], true), { cls: 'ln tapa', amp: 0.4 }) + T(P.poli([[-2, 2.4], [0, -0.6], [2, 2.4]], true), { cls: 'ln tapa', amp: 0.1 }) + raya([P.suave([[-5.4, -17], [-4.8, -22], [-2, -25]])], 'ln fino', 0.1))
/** El espantasuegras: se desenrolla `largo` y lo que falta se queda hecho rollo. `cae` lo dobla. */
export const espanta = (n) => T(D(Array.from({ length: 28 }, (_, i) => [i, i % 3])), { cls: 'ln papel', amp: 0.15, n })
export function sopla(q, n, x, y, largo, cae = 0, lado = 1) {
  const TIRA = 52
  const eje = Array.from({ length: 14 }, (_, i) => {
    const p = (i / 13) * TIRA
    if (p <= largo) return [x + lado * p, y + cae * (p / TIRA) ** 2]
    const g = (p - largo) / 4.6
    const R = 4.6 * (1 - 0.055 * g)
    return [x + lado * (largo + R * Math.sin(g)), y + cae * (largo / TIRA) ** 2 + R - R * Math.cos(g)]
  })
  forma(q(n), tubo(eje, 4.2))
}
/** La lámpara de pie: el palo se queda; la pantalla es un sombrero para quien lo necesite. */
export const pantalla = (n) => G(n, T(P.poli([[-11, -13], [11, -13], [19, 11], [-19, 11]], true), { cls: 'ln tapa', amp: 0.3 }) + raya([L(-14.6, 1, 14.6, 1, 3)], 'ln fino', 0.15))

// ═══════════════ Los cuartos ═══════════════

const CIUDAD = [[0, 190], [0, 84], [22, 84], [22, 66], [52, 66], [52, 96], [78, 96], [78, 58], [104, 58], [104, 90], [140, 90], [140, 74], [168, 74], [168, 100], [204, 100], [204, 62], [234, 62], [234, 88], [272, 88], [272, 76], [320, 76], [320, 190]]
const reja = (x, y) => caja(x, y, 40, 21, 1.5, 'ln tapa', 0.2) + raya([P.rect(x + 13, y + 7, 14, 5, 2)], 'ln fino', 0.1) + T([0, 1, 2, 3].map((i) => P.rect(x + 4.5 + i * 8.6, y - 5, 4.6, 5, 1)), { cls: 'ln fino', amp: 0.1 })

export const CUARTOS = {
  terraza: {
    caja: [0, -6, 320, 193],
    fondo: () =>
      T(P.poli(CIUDAD), { cls: 'ln fino tenue', amp: 0.3 }) +
      [[30, 76], [42, 84], [88, 70], [94, 82], [86, 104], [150, 84], [160, 96], [214, 74], [224, 86], [214, 98], [284, 86], [302, 98]].map(([x, y]) => `<rect class="lleno tenue" x="${x}" y="${y}" width="3" height="4"/>`).join('') +
      G('luna', T(P.circ(0, 0, 11, 11), { cls: 'lleno luna', amp: 0.2 })) +
      T([P.suave([[0, 6], [54, 24], [108, 8]]), P.suave([[108, 8], [162, 26], [216, 8]]), P.suave([[216, 8], [268, 24], [320, 6]])], { cls: 'ln fino', amp: 0.4 }) +
      G('foA', T([[27, 19], [81, 20], [135, 21], [189, 22], [242, 20], [294, 18]].map(([x, y]) => P.circ(x, y + 3, 2.8, 7)), { cls: 'lleno', amp: 0.15 })) +
      G('foB', T([[54, 24], [108, 9], [162, 26], [216, 9], [268, 24]].map(([x, y]) => P.circ(x, y + 3, 2.8, 7)), { cls: 'lleno', amp: 0.15 })) +
      raya([L(0, 134, 320, 134), ...[20, 76, 132, 188, 244, 300].map((x) => L(x, 134, x, 186, 3))], 'ln fino tenue'),
    frente: () => '',
    paso(q, t) {
      ve(q('foA'), 0.6 + 0.4 * Math.sin(t * 2.4))
      ve(q('foB'), 0.6 + 0.4 * Math.sin(t * 2.4 + 2.6))
      const p = sala.luna ?? 0.36
      pon(q('luna'), { x: mezcla(36, 290, p), y: 58 - 24 * salto(p) })
    },
  },
  bodega: {
    caja: [326, -6, 274, 193],
    fondo: () =>
      raya([L(338, 52, 430, 52)], 'ln') +
      T(deRepisa(340, 428, 52, 9, 1), { cls: 'ln fino', amp: 0.2 }) +
      // el reloj cucú: el pájaro lo saca la escena del corte
      T(P.poli([[532, 34], [554, 14], [576, 34]], true), { cls: 'ln tapa', amp: 0.2 }) +
      T(P.rect(537, 34, 34, 32, 1), { cls: 'ln tapa', amp: 0.2 }) +
      T(P.circ(554, 51, 11, 11), { cls: 'ln tapa', amp: 0.2 }) +
      T(P.arco(554, 31, 5, 180, 360, 6), { cls: 'ln fino', amp: 0.1 }) +
      G('hora', T(L(0, 0, 0, -5, 2), { cls: 'ln', amp: 0.05 })) +
      G('minuto', T(L(0, 0, 0, -8, 2), { cls: 'ln fino', amp: 0.05 })) +
      G('pendulo', raya([L(0, 0, 0, 20, 2)]) + T(P.circ(0, 23, 3.6, 8), { cls: 'lleno', amp: 0.15 })) +
      reja(344, 165) + reja(350, 139) + reja(556, 165),
    frente: () => '',
    paso(q, t) {
      const va = sala.hora ?? 0
      pon(q('hora'), { x: 554, y: 51, r: 90 + t * 6 + va })
      pon(q('minuto'), { x: 554, y: 51, r: t * 72 + va * 12 })
      pon(q('pendulo'), { x: 554, y: 66, r: 16 * Math.sin(t * 4.2) })
    },
  },
  pista: {
    caja: [0, 194, 320, 187],
    fondo: () =>
      raya([L(0, 346, 320, 346)], 'ln fino tenue') +
      // la copa de neón y la bocina
      raya([P.poli([[262, 214], [284, 214], [273, 228], [262, 214]], true), L(273, 228, 273, 240, 2), L(266, 240, 280, 240, 2), L(280, 209, 270, 220, 2)], 'ln') +
      caja(10, 204, 26, 40, 2, 'ln fino tapa') +
      G('boA', T(P.circ(0, 0, 8, 9), { cls: 'ln fino', amp: 0.15 })) +
      G('boB', T(P.circ(0, 0, 4, 7), { cls: 'ln fino', amp: 0.15 })) +
      [0, 1, 2, 3, 4, 5, 6].map((i) => `<ellipse class="lleno" data-n="lu${i}" rx="3.4" ry="2.2"/>`).join('') +
      raya([L(194, 194, 194, 210)]) +
      T(P.circ(194, 226, 16, 13), { cls: 'ln tapa', amp: 0.2 }) +
      raya([P.suave([[179, 221], [194, 224.5], [209, 221]]), P.suave([[178, 229], [194, 233], [210, 229]])], 'ln fino') +
      [0, 1, 2].map((i) => T(P.elipse(0, 0, 8, 15.6, 12), { cls: 'ln fino', amp: 0.1, n: 'me' + i })).join(''),
    frente: () => '',
    paso(q, t) {
      // la bola de espejos gira: sus meridianos se abren y se cierran, y sus luces barren la pared
      for (const i of [0, 1, 2]) pon(q('me' + i), { x: 194, y: 226, sx: Math.cos(((t * 0.6 + i / 3) % 1) * Math.PI) * 1.9, sy: 1 })
      for (let i = 0; i < 7; i++) {
        const p = (t * 0.085 + i / 7) % 1
        pon(q('lu' + i), { x: 330 * p - 5, y: 212 + ((i * 47) % 118), o: 0.34 * Math.min(1, salto(p) * 3) })
      }
      const ritmo = Math.abs(Math.sin(t * 6.6)) ** 3
      pon(q('boA'), { x: 23, y: 230, sx: 1 + 0.16 * ritmo })
      pon(q('boB'), { x: 23, y: 213, sx: 1 + 0.22 * ritmo })
    },
  },
  barra: {
    caja: [326, 194, 274, 187],
    fondo: () =>
      caja(342, 204, 242, 84, 3, 'ln fino') +
      raya([L(342, 244, 584, 244), L(342, 284, 584, 284)], 'ln') +
      T([...deRepisa(346, 580, 244, 19, 0), ...deRepisa(346, 580, 284, 19, 3)], { cls: 'ln fino tenue', amp: 0.2 }),
    frente: () =>
      caja(338, 337, 250, 46, 1) +
      raya([400, 462, 524].flatMap((x) => [L(x, 337, x, 382)]), 'ln fino tenue') +
      caja(332, 330, 262, 7.4, 2) +
      // las llaves de la cerveza
      caja(345, 311, 7, 19, 1.5) + caja(338, 305, 21, 7, 3) + raya([L(343, 305, 342, 296, 2), L(354, 305, 355, 296, 2)], 'ln'),
  },
}

// ═══════════════ Las escenas ═══════════════

/** 1 · La barra no se da abasto: todos levantan la mano, las comandas hacen torre y a él le salen
 *  más brazos, hasta que revienta la coctelera. Una por una, las manos se cansan y se van. */
export const PIDEN = [
  // dónde está, dónde levanta la mano y qué tan alto, cuándo la levanta, cuándo se cansa y cómo la pone
  [394, 371, 306, 0.3, 5.1, SENALA],
  [450, 424, 315, 0.9, 6.1, PALMA],
  [531, 556, 306, 1.5, 5.6, { i: 1, m: 1 }],
]
const TRUENA = 3.9
const saturada = {
  cuartos: ['barra'],
  foco: [464, 289, 222],
  dur: 7.9,
  cartel: 3.4,
  nudo: [463, 322],
  amarre: [404, 320],
  lazo: [60, 9],
  ata: [463, 322],
  svg: (k) =>
    G(k + 'mas', [0, 1, 2, 3].map((i) => brazo(k + 'f' + i)).join('') + botella(k + 'o0') + vaso(k + 'o1') + comanda(k + 'o2') + vaso(k + 'o3')) +
    alguien(k + 'a', cantinero) +
    brazo(k + 'i') +
    coctelera(k + 'co') +
    tapon(k + 'cp') +
    brazo(k + 'd') +
    G(k + 'moja', chispas(k + 'sp', 6) + destello(k + 'pu', 19, 34, 11) + G(k + 'spl', T(P.suave(Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.283; const r = i % 2 ? 9 : 17 + 5 * ((i * 5) % 3); return [Math.cos(a) * r, Math.sin(a) * r * 0.86] }), true), { cls: 'lleno', amp: 0.5 }))),
  encima: (k) =>
    G(k + 'to', Array.from({ length: 9 }, (_, i) => G(k + 't' + i, T(P.poli([[-9.4, 0], [9.4, 0], [9.4, -3.6], [-9.4, -3.6]], true), { cls: 'ln papel', amp: 0.15 }))).join('')) +
    PIDEN.map((_, i) => brazo(k + 'b' + i, 0.54) + G(k + 'n' + i, nuca(i))).join(''),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.2, 7.8))
    const u = Math.min(t, TRUENA)
    const agita = t < TRUENA ? 1 : 0
    const f = 11 * u + 4.2 * u * u // cada vez más rápido
    const v = tramo(u, 0.3, 3.2)
    const rinde = suave(tramo(t, 4.9, 6.2)) * (1 - fin)
    // la gente de la barra, de espaldas: levanta la mano, insiste, se cansa y se va
    let sigue = 0
    PIDEN.forEach(([x, ax, alto, pide, cansa, pose], i) => {
      const alza = suave(tramo(t, pide, pide + 0.3)) * (1 - suave(tramo(t, cansa, cansa + 0.4)))
      const terco = suave(tramo(t, 2, 2.8)) * (1 - tramo(t, cansa - 0.6, cansa))
      const baja = 64 * acelera(tramo(t, cansa + 0.35, cansa + 0.85)) * (1 - fin)
      const brinca = 4 * Math.abs(Math.sin(t * 8 + i * 1.3)) * terco
      if (t > cansa && t < cansa + 0.9) sigue = (x - 463) / 24
      pon(s('n' + i), { x: x + 1.5 * Math.sin(t * 3 + i * 2), y: 371 + baja - brinca, r: 3 * Math.sin(t * 2.6 + i) })
      const meneo = Math.sin(t * 17 + i * 2) * terco
      const lado = ax > x ? 1 : -1
      dobla(q, k + 'b' + i, [x + 17 * lado, 398 + baja], [ax + 5 * meneo, mezcla(384, alto, alza) + baja - brinca], lado, 46, 10.5, { ...pose, r: 7 * meneo + 24 * lado * (1 - alza) })
    })
    // él
    const a = busto(q, k + 'a', { x: 463 + 2.6 * Math.sin(f) * agita * v, y: 345 - 3 * Math.abs(Math.sin(f)) * agita * v, r: 3 * Math.sin(f) * agita }, {
      ...vive(t, 0, (1 - 0.3 * v * agita) * (1 - 0.4 * rinde) * (1 - 0.9 * campana(t, 4.75, 0.1))),
      ...cara({ g: 0.6 * (1 - v) * agita, e: 0.9 * v * agita, p: rinde, s: golpe(t, TRUENA, 0.9), abre: 0.32 * v * agita }),
      gira: 4 * Math.sin(f * 0.5) * v * agita + 6 * rinde + 0.8 * sigue,
      dy: 5 * rinde,
      mira: agita ? [3 * Math.sin(t * 5) * v, -1.4 * v] : [sigue * 1.1, sigue ? 1.6 : 0],
      gota: agita && v > 0.35 ? (t * 1.6) % 1 : -1,
    }, true)
    // la coctelera, con las dos manos
    const cae = suave(tramo(t, TRUENA + 0.2, TRUENA + 0.6)) * (1 - fin)
    const c = [mezcla(487, 503, cae) + 6.5 * Math.sin(f) * agita, mezcla(298, 316, cae) + 9 * Math.sin(f) * agita]
    const inclina = mezcla(28 + 12 * Math.sin(f) * agita, 4, cae)
    pon(s('co'), { x: c[0], y: c[1], r: inclina })
    mano(q, k + 'd', a, 1, [c[0] + 5, c[1] - 6 + 10 * cae], PUNO)
    mano(q, k + 'i', a, -1, [mezcla(c[0] - 6, 441, cae), mezcla(c[1] + 9, 325, cae)], cae > 0.5 ? aMedias(PALMA, 0.5) : PUNO, cae > 0.5 ? -1 : 1, 22)
    // la tapa sale volando y le cae de sombrero
    const vuela = tramo(t, TRUENA, TRUENA + 0.8)
    const g = (inclina * Math.PI) / 180
    const enBoca = [c[0] + 5 * Math.sin(g), c[1] - 5 * Math.cos(g)]
    const enCabeza = [463 + 0.4 * rinde, 282.6 + 2 * rinde]
    const w = t > 7.45 ? 0 : vuela // de regreso no vuela: se borra de su cabeza y sale en la coctelera
    pon(s('cp'), { x: mezcla(enBoca[0], enCabeza[0], w), y: mezcla(enBoca[1], enCabeza[1], w) - 74 * salto(w), r: mezcla(inclina, -7, w) + 700 * vuela * (1 - vuela) * (t < 5 ? 1 : 0), sx: 1 + 0.25 * golpe(t, TRUENA + 0.8, 0.2), sy: 1 - 0.3 * golpe(t, TRUENA + 0.8, 0.2), o: 1 - tramo(t, 7.25, 7.45) * (1 - tramo(t, 7.6, 7.8)) })
    pon(s('pu'), { x: 488, y: 290, sx: 0.7 + 0.8 * tramo(t, TRUENA, TRUENA + 0.25), o: golpe(t, TRUENA, 0.4) })
    pon(s('spl'), { x: 486, y: 288 + 10 * tramo(t, TRUENA + 0.1, TRUENA + 0.4), sx: 0.4 + 1.1 * frena(tramo(t, TRUENA, TRUENA + 0.16)), r: 20, o: t < TRUENA ? 0 : 1 - tramo(t, TRUENA + 0.16, TRUENA + 0.4) })
    for (let i = 0; i < 6; i++) {
      const p = tramo(t, TRUENA, TRUENA + 0.7)
      const vx = [-46, -30, -12, 14, 30, 48][i]
      const goteo = (t * 1.1 + i * 0.41) % 1
      if (t < TRUENA + 0.7) pon(s('sp' + i), { x: 486 + vx * p, y: 288 - 46 * salto(p) + 40 * p * p, sx: 1.2, o: p > 0 ? 1 : 0 })
      else pon(s('sp' + i), { x: 456 + i * 7, y: 312 + 18 * goteo * goteo, sx: 0.8, o: i < 3 && !fin ? 1 - goteo : 0 }) // le escurre la barba
    }
    // los brazos de más: salen de atrás, cada uno con lo suyo
    const VAN = [[-1, [404, 278], [412, 316], 1.5], [1, [526, 268], [520, 316], 1.8], [-1, [430, 258], [394, 296], 2.5], [1, [548, 294], [502, 254], 2.8]]
    VAN.forEach(([lado, A, B, sale], i) => {
      const o = suave(tramo(t, sale, sale + 0.2)) * (1 - tramo(t, TRUENA, TRUENA + 0.12))
      const p = 0.5 + 0.5 * Math.sin(f * 0.34 + i * 1.7)
      const m = mano(q, k + 'f' + i, { ...a, o }, lado, [mezcla(a.x, mezcla(A[0], B[0], p), rebota(o)), mezcla(a.y - 20, mezcla(A[1], B[1], p), rebota(o))], PUNO, lado, 31)
      if (i === 0) ponBotella(q, k + 'o0', { x: m[0] - 4, y: m[1] + 8, r: -30 - 80 * p, s: 0.85, nivel: 0.6, o })
      else if (i === 2) pon(s('o2'), { x: m[0], y: m[1] - 12, r: 20 * Math.sin(f * 0.6), o })
      else {
        pon(s('o' + i), { x: m[0] + 2, y: m[1] + 3, r: 14 * Math.sin(f * 0.5 + i), sx: 0.85, o })
        llena(q, k + 'o' + i, 0.7)
      }
    })
    // las comandas hacen torre… y la torre se viene abajo
    for (let i = 0; i < 9; i++) {
      const llega = frena(tramo(t, 0.4 + i * 0.34, 0.75 + i * 0.34))
      const x = 520 + i * 0.32 * Math.sin(t * 3.2) * tramo(t, 1.5, 3) + 2.2 * Math.sin(i * 2.4)
      const y = 330.5 - i * 3.7
      const p = tramo(t, TRUENA + 0.1 + (8 - i) * 0.05, TRUENA + 0.75 + (8 - i) * 0.05)
      const tx = 418 + i * 19 - (i > 6 ? 30 : 0)
      pon(s('t' + i), { x: mezcla(mezcla(616, x, llega), tx, suave(p)), y: mezcla(mezcla(236, y, llega), 330, acelera(p)) - 26 * salto(p), r: 160 * (1 - llega) + (p > 0 ? 24 * Math.sin(p * 9 + i) * (1 - p) + 5 * Math.sin(i * 3) * p : 3 * Math.sin(i * 1.9)), o: (llega > 0 ? 1 : 0) * (1 - fin) })
    }
  },
}

/** 2 · Apartan para diez y no llega nadie: la mesa puesta, los globos se van desinflando y afuera
 *  hay gente que sí quería pasar. Ella ya estaba lista con el espantasuegras. */
export const SILLAS = [48, 84, 120, 156, 190]
const vacia = {
  cuartos: ['terraza'],
  foco: [180, 101, 234],
  dur: 8.2,
  cartel: 5,
  nudo: [120, 154],
  amarre: [212, 152],
  lazo: [94, 8],
  ata: [128, 150],
  svg: (k) =>
    SILLAS.map((x) => caja(x - 11, 116, 22, 34, 5, 'ln tapa', 0.2) + raya([L(x - 5, 122, x - 5, 146, 2), L(x + 5, 122, x + 5, 146, 2)], 'ln fino tenue')).join('') +
    // los que sí llegan (cuando ya se resolvió)
    G(k + 'inv', [joven, chinos, calvo, clienta].map((c, i) => alguien(k + 'v' + i, c, 0.36) + gorrito(k + 'h' + i)).join('')) +
    [0, 1, 2].map((i) => T(D(Array.from({ length: 6 }, (_, j) => [j, j]), false), { cls: 'ln fino', amp: 0.2, n: k + 'c' + i })).join('') +
    mesa(118, 146, 176, 186, 17) +
    raya(SILLAS.map((x) => P.elipse(x, 144.4, 9, 1.8, 9)), 'ln fino') +
    G(k + 'le', T(P.poli([[-27, 0], [27, 0], [24, -17], [-24, -17]], true), { cls: 'ln papel', amp: 0.2 }) + '<text class="lo-rotulo" y="-5.2">RESERVADO</text>') +
    T(D(Array.from({ length: 12 }, (_, j) => [j, j]), false), { cls: 'ln fino tenue punteada', amp: 0.1, n: k + 'vu' }) +
    [0, 1, 2].map((i) => globo(k + 'g' + i)).join('') +
    // el cordón de la entrada y los que esperan afuera
    alguien(k + 'p', deCalle(godin), 0.36) +
    caja(262, 142, 4, 44, 1) + T(P.circ(264, 139, 3.6, 8), { cls: 'ln tapa', amp: 0.1 }) + T(P.suave([[264, 145], [286, 160], [322, 146]]), { cls: 'ln', amp: 0.3 }) +
    alguien(k + 'a', deVestido(clienta)) +
    espanta(k + 'es') +
    brazo(k + 'i') +
    brazo(k + 'd') +
    gorrito(k + 'go'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    guarda(s('inv'), true)
    const fin = suave(tramo(t, 7.55, 8.1))
    sala.luna = tramo(t, 0.2, 7.4)
    const pita1 = 0.75
    const pita2 = 4.75
    const tira = 44 * (rebota(tramo(t, pita1, pita1 + 0.16)) - suave(tramo(t, pita1 + 0.5, pita1 + 0.7))) + 25 * (suave(tramo(t, pita2, pita2 + 0.45)) - suave(tramo(t, pita2 + 0.95, pita2 + 1.3)))
    const niega = suave(tramo(t, 2.35, 2.6)) * (1 - suave(tramo(t, 3.3, 3.5)))
    const espera = suave(tramo(t, 1.3, 4.6)) * (1 - fin)
    const mirarReloj = suave(tramo(t, 3.75, 3.95)) * (1 - suave(tramo(t, 4.45, 4.65)))
    const vuela = tramo(t, 5.75, 7.0)
    // el tercer globo se suelta y sale disparado
    const donde = (v) => [mezcla(104, 138, v) + 64 * Math.sin(v * 10) * (1 - v), mezcla(92, 126, v) - 46 * Math.sin(v * 7.4) * (1 - v)]
    const [vx, vy] = donde(vuela)
    forma(s('vu'), Array.from({ length: 12 }, (_, j) => donde(Math.max(0, vuela - 0.05 - 0.03 * j))))
    ve(s('vu'), tramo(vuela, 0.04, 0.1) * (1 - tramo(vuela, 0.9, 1)))
    const mira = vuela > 0 && vuela < 1 ? [lim((vx - 232) / 60) * 4.2, lim((vy - 92) / 40) * 3] : niega > 0.3 ? [4, 0.6] : mirarReloj > 0.3 ? [-3, 3.4] : [t < 1.6 ? 4 : t < 3.6 ? 3.6 : -3.4 * espera, 0.4]
    const a = dePie(q, k + 'a', { x: 232, piso: 186, s: 0.42, r: -2 * niega }, {
      ...vive(t, 1, (1 - 0.35 * espera) * (1 + 0.35 * golpe(t, 7.0, 0.5))),
      ...cara({ g: 1 - espera, e: 0.5 * mirarReloj, p: 0.7 * espera, s: golpe(t, 5.75, 0.6), abre: tira > 3 ? 0.12 : 0 }),
      gira: 5 * (tira / 44) + 5 * Math.sin(t * 13) * niega * 0.4 + 6 * espera * (vuela > 0 ? 0 : 1),
      dy: 4 * espera,
      mira: t > 7.02 && !fin ? [0, 0] : mira,
      rubor: tira > 6 ? 1 : 0,
    })
    const boca = [232 + 0.4 * (tira / 44), 101 + 1.7 * espera]
    sopla(q, k + 'es', boca[0] + 4, boca[1], Math.max(0, tira), t > 4 ? 15 : 0)
    mano(q, k + 'i', a, -1, [mezcla(218, 212, mirarReloj), mezcla(132, 121, mirarReloj)], PUNO, -1)
    const dedo = [248 + 5 * Math.sin(t * 15) * niega, mezcla(106, 112, niega)]
    mano(q, k + 'd', a, 1, niega > 0.02 ? [mezcla(242, dedo[0] + 4, niega), mezcla(106, dedo[1], niega)] : [mezcla(242, 246, espera), mezcla(106, 134, espera * (tira > 3 ? 0 : 1))], niega > 0.3 ? { ...SENALA, r: 16 * Math.sin(t * 15) } : PUNO)
    pon(s('go'), { x: 232 + 1.6 * espera, y: 77.6 + 1.8 * espera, r: -8 + 22 * espera + 3 * Math.sin(t * 2), sx: 0.9 })
    // los globos: cada vez más chiquitos y más abajo
    const aire = 1 - 0.62 * suave(tramo(t, 1.2, 5.6)) * (1 - fin)
    for (const i of [0, 1, 2]) {
      const suelto = i === 2 && vuela > 0 && !fin
      const alto = [58, 78, 70][i]
      const x = suelto ? vx : 72 + i * 16 + 3 * Math.sin(t * 1.3 + i * 2)
      const y = suelto ? vy : mezcla(146 - alto * 0.12, 146 - alto, tope((aire - 0.38) / 0.62)) + 2 * Math.sin(t * 1.7 + i)
      const chico = suelto ? mezcla(0.8, 0.34, vuela) : aire
      pon(s('g' + i), { x, y, r: suelto ? vuela * 1500 : 5 * Math.sin(t * 1.3 + i * 2) + (1 - aire) * (i - 1) * 50, sx: 0.95 * chico })
      forma(s('c' + i), Array.from({ length: 6 }, (_, j) => { const p = j / 5; return [mezcla(suelto ? 86 : x, 88, p) + 5 * Math.sin(p * 3.14 + i) * (1.4 - aire), mezcla(suelto ? 128 : y, 146, p)] }))
    }
    // lo último que hace el globo es tirar el letrero
    const tumba = acelera(tramo(t, 7.0, 7.16)) * (1 - fin)
    pon(s('le'), { x: 138, y: 145 - 5 * salto(tramo(t, 7.16, 7.34)) * (1 - fin), r: 5 * golpe(t, 7.0, 0.5) * Math.sin(t * 40), sx: 1 + 0.12 * tumba, sy: 1 - 0.8 * tumba })
    // afuera hay quien sí quería la mesa
    const asoma = suave(tramo(t, 1.75, 2.1)) - suave(tramo(t, 3.35, 3.75))
    dePie(q, k + 'p', { x: mezcla(334, 285, asoma), piso: 186, s: 0.36, f: t * 13, a: tramo(t, 3.3, 3.4) * asoma, o: asoma > 0.01 ? 1 : 0 }, { ...vive(t, 2), ...cara({ g: 1 - niega, p: niega }), mira: [-3.8, 0.4], gira: -3 })
  },
}

/** 3 · La botella no da lo que debería: sirve de más, el compa se toma los primeros dos de cortesía
 *  y a los últimos ya no les toca nada. */
export const VASOS = [380, 407, 434, 461, 488]
const SIRVE = [[0.5, 1.2, 1.15], [1.75, 2.45, 1.15], [3.0, 3.6, 0.5], [3.95, 4.35, 0.08], [4.65, 5.15, 0]]
const BRINDA = [1.3, 2.55] // cuándo se lleva el suyo el compa
const botellas = {
  cuartos: ['barra'],
  foco: [464, 289, 222],
  dur: 8,
  cartel: 5.1,
  nudo: [446, 324],
  amarre: [376, 322],
  lazo: [71, 8.5],
  ata: [464, 322],
  svg: (k) => alguien(k + 'a', cantinero) + brazo(k + 'd') + T(D(Array.from({ length: 10 }, (_, i) => [i, i % 3])), { cls: 'lleno', amp: 0.2, n: k + 'ch' }) + botella(k + 'bo') + brazo(k + 'i') + G(k + 'go', T(P.suave([[0, -4], [2.4, 0.6], [0, 3], [-2.4, 0.6]], true), { cls: 'lleno', amp: 0.1 })),
  encima: (k) =>
    [0, 1].map((i) => T(D(Array.from({ length: 12 }, (_, j) => [j, j % 4])), { cls: 'lleno', amp: 0.2, n: k + 'ch' + i })).join('') +
    VASOS.map((_, i) => vaso(k + 'v' + i)).join('') +
    G(k + 'fal', [3, 4].map((i) => T(P.poli([[VASOS[i] - 8.4, 311], [VASOS[i] + 8.4, 311], [VASOS[i] + 6.6, 332], [VASOS[i] - 6.6, 332]], true), { cls: 'ln ln-rojo punteada', amp: 0.1 })).join('')) +
    brazo(k + 'b', 0.54) +
    G(k + 'n', nuca(1)),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.35, 7.9))
    // hacia qué vaso va, y cuánto ha salido de la botella
    let x = VASOS[0]
    let salio = 0
    let chorro = 0
    let en = 0
    SIRVE.forEach(([a, b, cuanto], i) => {
      if (i) x = mezcla(x, VASOS[i], suave(tramo(t, SIRVE[i - 1][1] + 0.05, a)))
      salio += cuanto * tramo(t, a, b)
      if (t > a && t < b) [chorro, en] = [cuanto > 0.3 ? 1 : 0, i]
    })
    x = mezcla(x, VASOS[0], fin)
    const queda = fin > 0 ? fin : 1 - salio / 2.9
    const asoma = suave(tramo(t, 5.35, 5.65)) * (1 - suave(tramo(t, 6.25, 6.5)))
    const ojo = golpe(t, 5.98, 0.45) // la última gota le cae en el ojo
    const vacio = suave(tramo(t, 6.35, 6.65)) * (1 - fin)
    const sacude_ = tramo(t, 4.6, 4.75) * (1 - tramo(t, 5.1, 5.2))
    const cx = x + 44
    const a = busto(q, k + 'a', { x: cx, y: 345 - 3 * Math.abs(Math.sin(t * 9)) * chorro, r: -2 * chorro + 3 * asoma }, {
      ...vive(t, 0),
      abre: [1 + 0.35 * asoma - 1.3 * ojo, 1 - 0.95 * Math.max(asoma, ojo)],
      ...cara({ g: tope(1.1 - salio / 1.9) * (1 - vacio), p: Math.max(vacio, 0.7 * tramo(t, 3.7, 4.4) * (1 - fin)), s: 0.6 * ojo, abre: 0.2 * asoma }),
      gira: -5 * chorro + 9 * asoma - 12 * ojo,
      mira: asoma > 0.4 ? [0, -3.6] : vacio > 0.3 ? [0, 0] : [-3.6, 2.4],
    }, true)
    // la botella: boca abajo sobre el vaso, luego la sacude y luego se asoma
    const boca = [x, 285 - 5 * Math.sin(t * 24) * sacude_]
    const gira_ = mezcla(-128 - 14 * Math.sin(t * 24) * sacude_, -197, asoma)
    const g = (gira_ * Math.PI) / 180
    const punta = [mezcla(boca[0], cx - 5, asoma), mezcla(boca[1], 288, asoma)]
    const ALTO = 35 * 1.25
    const base = [punta[0] - ALTO * Math.sin(g), punta[1] + ALTO * Math.cos(g)]
    const deja = suave(tramo(t, 6.3, 6.6)) * (1 - fin)
    ponBotella(q, k + 'bo', { x: mezcla(base[0], cx + 34, deja), y: mezcla(base[1], 330, deja), r: mezcla(gira_, 0, deja), s: 1.25, nivel: queda })
    const agarre = [mezcla(base[0] + 10 * Math.sin(g), cx + 34, deja), mezcla(base[1] - 10 * Math.cos(g), 318, deja)]
    mano(q, k + 'i', a, -1, vacio > 0.02 ? [mezcla(agarre[0], cx - 32, vacio), mezcla(agarre[1], 314, vacio)] : agarre, aMedias(PALMA, vacio), -1, mezcla(29, 37, asoma))
    mano(q, k + 'd', a, 1, [cx + mezcla(24, 32, vacio), mezcla(334, 312, vacio)], aMedias(PALMA, vacio), 1)
    const fondo = 329.5 - 15 * Math.min(1, SIRVE[en][2] * tramo(t, SIRVE[en][0], SIRVE[en][1]))
    forma(s('ch'), tubo(Array.from({ length: 5 }, (_, i) => [boca[0] + 0.9 * Math.sin(t * 30 + i * 2), mezcla(boca[1] + 1, fondo, i / 4)]), 2.6 + 0.5 * Math.sin(t * 26)))
    ve(s('ch'), chorro)
    const gotea = t < 5.2 ? tramo(t, 4.1, 4.3) : tramo(t, 5.72, 5.98)
    const [gx, g0, g1] = t < 5.2 ? [VASOS[3], 290, 326] : [cx - 5, 289, 297]
    pon(s('go'), { x: gx, y: mezcla(g0, g1, acelera(gotea)), sx: 1.1, o: gotea > 0 && gotea < 1 ? 1 : 0 })
    // los vasos: los dos primeros se desbordan y se los toma el compa
    let brindis = 0
    let hacia = null
    VASOS.forEach((vx, i) => {
      const [a0, b0, cuanto] = SIRVE[i]
      const lleva = i < 2 ? t - BRINDA[i] : -1
      const sube = i < 2 ? suave(tramo(lleva, 0, 0.3)) * (1 - suave(tramo(lleva, 0.75, 1.05))) : 0
      const tomado = i < 2 && lleva > 0.5
      const p = [mezcla(vx, 392, sube), mezcla(330, 336, sube) - 14 * salto(sube)]
      if (sube > 0.01) [brindis, hacia] = [sube, p]
      pon(s('v' + i), { x: p[0], y: p[1], r: tomado ? 180 * suave(tramo(lleva, 0.75, 1.05)) * (1 - fin) : 0, oy: -8.5, sx: 1.08, sy: 1.08 })
      llena(q, k + 'v' + i, (tomado ? 0 : cuanto * tramo(t, a0, b0)) * (1 - fin))
      if (i < 2) {
        // lo que se desborda corre por la barra y escurre
        const d = tramo(t, a0 + 0.5, b0 + 0.3) * (1 - fin)
        forma(s('ch' + i), [[vx - 13 * d, 330.6], [vx - 6, 329.6], [vx + 6, 329.6], [vx + 15 * d, 330.6], [vx + 13 * d, 332.4], [vx + 8.4, 333], [vx + 7.6, 333 + 25 * d], [vx + 6, 335 + 27 * d], [vx + 4.4, 333 + 25 * d], [vx + 3.6, 333], [vx - 4, 333], [vx - 11 * d, 332.4]])
        ve(s('ch' + i), d > 0.01 ? 1 : 0)
      }
    })
    ve(s('fal'), suave(tramo(t, 5.2, 5.4)) * (1 - fin) * (0.55 + 0.45 * Math.sin(t * 9)))
    // el compa, de espaldas: brinda, aplaude con el pulgar y se va
    const seVa = 66 * acelera(tramo(t, 4.5, 5.1)) * (1 - fin)
    const bebe = Math.max(campana(t, BRINDA[0] + 0.52, 0.3), campana(t, BRINDA[1] + 0.52, 0.3))
    pon(s('n'), { x: 380, y: 371 + 4 * bebe + seVa - 2 * Math.abs(Math.sin(t * 9)) * chorro, r: 9 * bebe })
    const pulgar = suave(tramo(t, 3.65, 3.85)) * (1 - tramo(t, 4.4, 4.6))
    dobla(q, k + 'b', [399, 396 + seVa], hacia ? [hacia[0] + 5, hacia[1] - 4] : [mezcla(408, 414, pulgar), mezcla(384, 332, Math.max(pulgar, chorro * 0.6)) + seVa], 1, 40, 10.5, pulgar > 0.3 ? { va: 1 } : PUNO)
  },
}

/** 4 · Con las cuentas abiertas siempre se pierde algo: mientras él apunta, uno se va de puntitas.
 *  Voltea… y ahí no hay nadie, nomás una lámpara. */
const abiertas = {
  cuartos: ['pista'],
  foco: [171, 294, 222],
  dur: 8.2,
  cartel: 3,
  nudo: [146, 348],
  amarre: [216, 346],
  lazo: [71, 8.5],
  ata: [196, 340],
  svg: (k) =>
    T(P.poli([[246, 290], [266, 290], [298, 378], [214, 378]], true), { cls: 'cono', amp: 0.2, n: k + 'luz' }) +
    raya([L(256, 284, 256, 377, 4), L(244, 378, 268, 378, 2)], 'ln') +
    alguien(k + 'b', chinos, 0.4) +
    alguien(k + 'a', deCalle(galan), 0.42) +
    brazo(k + 'ai') +
    brazo(k + 'ad') +
    pantalla(k + 'pa') +
    mesa(98, 340, 106, 380, 22) +
    G(k + 'va', T([56, 98, 112, 130].map((x) => P.poli([[x - 4.4, 326], [x - 3.6, 339], [x + 3.6, 339], [x + 4.4, 326]])), { cls: 'ln fino', amp: 0.12 })) +
    T(D(Array.from({ length: 28 }, (_, i) => [i, i % 3])), { cls: 'ln papel', amp: 0.25, n: k + 'cu' }) +
    alguien(k + 'w', parado(mesero)) +
    G(k + 'li', T(P.rect(-7, -10, 14, 20, 1), { cls: 'ln papel', amp: 0.15 }) + raya([L(-4, -5, 4, -5, 2), L(-4, -1, 3, -1, 2), L(-4, 3, 4, 3, 2)], 'ln tintero', 0.08)) +
    brazo(k + 'wi') +
    brazo(k + 'wd'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.55, 8.1))
    // él apunta; voltea a los 2.7, busca, y regresa a lo suyo
    const voltea = suave(tramo(t, 2.62, 2.78)) * (1 - suave(tramo(t, 4.1, 4.3)))
    const nota = suave(tramo(t, 5.75, 5.9)) * (1 - fin)
    const apunta = t < 2.55 || (t > 4.35 && t < 5.6) ? 1 : 0
    const wx = 184
    const w = dePie(q, k + 'w', { x: wx, r: 3 * voltea - 2 * apunta }, {
      ...vive(t, 2, 1 + 0.4 * golpe(t, 5.8, 0.9)),
      ...cara({ e: 0.35 * voltea, p: nota, s: golpe(t, 5.8, 0.9), g: 0.3 * apunta }),
      gira: 5 * voltea * Math.sin(t * 3.4) - 4 * apunta,
      dy: 2 * apunta,
      mira: voltea > 0.4 ? [3.4 + Math.sin(t * 6), 0.4] : t > 6.75 && !fin ? [0, 0] : [-3.6, 2.2 * apunta + 0.6],
      gota: nota > 0.5 ? (t * 1.2) % 1 : -1,
    })
    const cabeza = [mezcla(162, 166, nota), mezcla(322, 288, nota)]
    mano(q, k + 'wi', w, -1, nota > 0.02 ? [mezcla(160, 165, nota), mezcla(326, 288, nota)] : [160, 324], nota > 0.5 ? PALMA : PUNO)
    pon(s('li'), { x: mezcla(cabeza[0] - 2, 157, nota), y: mezcla(314, 330, nota), r: -8, o: 1 - tramo(nota, 0, 0.3) })
    const visera = [wx + 14, 279]
    const garabato = [166 + 3 * Math.sin(t * 19), 314 + 1.6 * Math.sin(t * 31)]
    mano(q, k + 'wd', w, 1, [mezcla(garabato[0], mezcla(visera[0], 203, nota), Math.max(voltea, nota)), mezcla(garabato[1], mezcla(visera[1], 288, nota), Math.max(voltea, nota))], voltea > 0.4 ? { ...VISERA, r: -46 } : nota > 0.5 ? PALMA : PUNO, voltea > 0.4 || nota > 0.4 ? 1 : -1)
    // ella sigue en la fiesta y lo ve todo
    busto(q, k + 'b', { x: 78, y: 357 - 2 * Math.abs(Math.sin(t * 6.6)), s: 0.4, r: 2.4 * Math.sin(t * 6.6) }, { ...vive(t, 0), ...cara({ g: 1, abre: 0.25 * golpe(t, 1.2, 1.4) }), mira: [t < 5.4 ? 4 : 0, -0.4], gira: 4 * Math.sin(t * 6.6), feliz: t > 2.9 && t < 4 ? 1 : 0, brazo: 0 })
    // el que se va: «shh», cuatro pasitos, y se pone la pantalla
    const PASOS = [1.0, 1.4, 1.8, 2.2]
    const DE = 122
    const LAMPARA = 256
    const avance = PASOS.reduce((x, p) => x + suave(tramo(t, p, p + 0.32)) / 4, 0)
    const huye = tramo(t, 4.4, 5.6)
    const regresa = t > 7.4
    const x = regresa ? DE : mezcla(DE, LAMPARA, avance) + 84 * huye
    const brinco = PASOS.reduce((y, p) => y + 7 * salto(tramo(t, p, p + 0.32)), 0) + 6 * Math.abs(Math.sin(huye * 12)) * (huye < 1 ? 1 : 0)
    const tieso = suave(tramo(t, 2.45, 2.6)) * (1 - tramo(t, 4.35, 4.45))
    const shh = suave(tramo(t, 0.35, 0.55)) * (1 - suave(tramo(t, 0.95, 1.1)))
    const o = huye >= 1 && !regresa ? 0 : 1
    const tiembla = 0.9 * Math.sin(t * 44) * tieso * voltea
    const a = dePie(q, k + 'a', { x: x + tiembla, sube: brinco + (regresa ? -46 * (1 - tramo(t, 7.6, 8.1)) : 0), r: tieso ? 0 : 5 * tramo(t, 1, 1.1) - (huye > 0 ? 3 : 0), f: avance * 12.5 + huye * 18, a: tieso ? 0 : 0.8, o }, {
      ...vive(t, 1),
      ...cara({ g: 0.5 * shh, s: 0.8 * golpe(t, 2.5, 0.4) }),
      mira: shh > 0.4 ? [0, 0] : [t % 0.9 < 0.45 ? 3.8 : -3.8, 0],
      gira: -4 * shh,
    })
    // las manos: el dedo en la boca, luego de ratón, luego jala la pantalla
    const toma = suave(tramo(t, 2.3, 2.5)) * (1 - suave(tramo(t, 2.62, 2.75)))
    const cy = a.y - 48
    mano(q, k + 'ad', a, 1, [x + mezcla(mezcla(19, 4, shh), 15, toma), mezcla(mezcla(a.y - 22, cy + 11, shh), cy - 10, toma) + (tieso ? 20 : 0)], shh > 0.4 ? { ...SENALA, r: -30 } : tieso ? PUNO : aMedias(PALMA, 0.4))
    mano(q, k + 'ai', a, -1, [x - mezcla(17, 15, toma), mezcla(a.y - 22, cy - 10, toma) + (tieso ? 20 : 0)], tieso ? PUNO : aMedias(PALMA, 0.4))
    // la pantalla pasa del palo a su cabeza
    const puesta = suave(tramo(t, 2.42, 2.58)) * (regresa ? 0 : 1)
    pon(s('pa'), { x: mezcla(LAMPARA, x + tiembla, puesta), y: mezcla(284, cy - 5, puesta) - 9 * salto(puesta), r: 5 * Math.sin(t * 40) * tieso * voltea * 0.3 - (huye > 0 && huye < 1 ? 6 * Math.sin(huye * 24) : 0), sx: mezcla(0.95, 1.12, puesta), o: huye >= 1 && !regresa ? 0 : 1 })
    ve(s('luz'), t < 2.45 || regresa ? 1 : tieso * (1 - tramo(t, 4.3, 4.4)))
    // la cuenta: la abre y le llega al piso
    const largo = mezcla(0, 94, frena(tramo(t, 5.9, 6.7))) * (1 - fin)
    forma(s('cu'), tubo(Array.from({ length: 14 }, (_, i) => { const p = (i / 13) * Math.max(1, largo); return p < 18 ? [136 + p, 337] : p < 58 ? [154 + 1.4 * Math.sin(p * 0.2 + t * 2), 337 + (p - 18)] : [154 - (p - 58) * 0.9, 377 + 0.8 * Math.sin(p)] }), 10))
    ve(s('cu'), largo > 2 ? 1 : 0)
  },
}

/** 5 · Cuatro dineros a las tres de la mañana: los va contando, se queda dormida encima y la
 *  despierta el cucú, con una moneda pegada en la frente. */
const DINEROS = [[404, 0.25], [436, 0.65], [512, 1.05], [543, 1.45]]
const madrugada = {
  cuartos: ['bodega'],
  foco: [472, 103, 206],
  dur: 8.2,
  cartel: 3,
  nudo: [474, 150],
  amarre: [388, 150],
  lazo: [88, 8],
  ata: [474, 140],
  svg: (k) =>
    alguien(k + 'a', jefa) +
    brazo(k + 'd') +
    G(k + 'mo', T([P.circ(0, 0, 6.4, 10), P.circ(0, 0, 3.4, 8)], { cls: 'ln tapa', amp: 0.12 })) +
    // el tablón sobre dos rejas
    caja(430, 146, 88, 36, 1, 'ln fino tapa') +
    G(k + 'ta', caja(384, 139, 182, 6, 1.5)) +
    caja(394, 146, 42, 40, 1.5) + caja(512, 146, 42, 40, 1.5) + raya([P.rect(407, 156, 16, 5, 2), P.rect(525, 156, 16, 5, 2), L(394, 168, 436, 168), L(512, 168, 554, 168)], 'ln fino tenue') +
    // el frasco de la barra, el sobre de los meseros, la caja de la puerta y la terminal
    G(k + 'c0', T(P.rect(-11, -25, 22, 25, 4), { cls: 'ln tapa', amp: 0.2 }) + T(P.rect(-9, -30, 18, 6, 2), { cls: 'ln tapa', amp: 0.15 }) + T([P.elipse(-3, -5, 5, 1.7, 8), P.elipse(3, -8, 5, 1.7, 8), P.elipse(-2, -11.4, 5, 1.7, 8), P.elipse(3, -14.6, 5, 1.7, 8)], { cls: 'ln fino', amp: 0.1 })) +
    G(k + 'c1', T([P.poli([[-9, -20], [-6, -31], [4, -29], [2, -20]], true), P.poli([[-1, -20], [3, -34], [11, -30], [9, -20]], true)], { cls: 'ln fino tapa', amp: 0.15 }) + T(P.poli([[-14, 0], [14, 0], [14, -21], [-14, -21]], true), { cls: 'ln papel', amp: 0.2 }) + raya([P.poli([[-13, -20], [0, -10], [13, -20]])], 'ln tintero', 0.1)) +
    G(k + 'c2', T(P.rect(-14, -19, 28, 19, 2), { cls: 'ln tapa', amp: 0.2 }) + raya([L(-6, -14.6, 6, -14.6, 2)], 'ln') + T(P.circ(0, -7, 2.4, 7), { cls: 'ln fino', amp: 0.1 })) +
    G(k + 'c3', T(P.poli([[-5, -25], [-6, -40], [-1, -46], [4, -40], [5, -25]]), { cls: 'ln papel', amp: 0.3 }) + T(P.rect(-9, -26, 18, 26, 2.6), { cls: 'ln tapa', amp: 0.2 }) + T(P.rect(-6, -23, 12, 8, 1), { cls: 'ln fino', amp: 0.1 }) + raya([0, 1].flatMap((i) => [0, 1, 2].map((j) => L(-5 + j * 4, -10 + i * 4.4, -3.4 + j * 4, -10 + i * 4.4, 2))), 'ln fino', 0.05)) +
    destello(k + 'pu', 17, 27, 9) +
    // el cucú
    G(k + 'cu', raya([P.suave([[0, 0], [5, -2], [9, 1], [14, -1], [18, 0]])], 'ln fino') + T(P.suave([[2, 0], [-1, -6], [-7, -7], [-11, -4], [-15, -2.6], [-11, -0.6], [-7, 4], [0, 4]], true), { cls: 'ln tapa', amp: 0.2 }) + '<circle class="lleno" cx="-7.6" cy="-3.4" r="1.1"/>') +
    [0, 1, 2].map((i) => zeta(k + 'z' + i)).join(''),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.55, 8.1))
    const TOPE = 4.55
    const CUCU = 6.0
    const llegan = DINEROS.reduce((x, [, t0]) => x + golpe(t, t0 + 0.28, 0.26), 0)
    const zas = golpe(t, TOPE, 0.4)
    DINEROS.forEach(([x, t0], i) => {
      const p = tramo(t, t0, t0 + 0.28)
      const cae = golpe(t, t0 + 0.28, 0.24)
      const brinca = zas * Math.abs(Math.sin((t - TOPE) * 12)) * 9
      pon(s('c' + i), { x, y: mezcla(-20, 139, acelera(p)) - brinca - 190 * acelera(fin), r: 8 * zas * Math.sin((t - TOPE) * 20 + i) + 2 * Math.sin(i * 3), sx: 1 + 0.16 * cae, sy: 1 - 0.2 * cae, o: p > 0 ? 1 : 0 })
    })
    pon(s('ta'), { y: 2 * tope(llegan) + 2 * zas })
    // cuenta uno por uno, cada vez más despacio
    const va = 3 * (1 - (1 - tramo(t, 1.95, 4.2)) ** 1.7)
    const cansa = suave(tramo(t, 2.2, 4.3))
    const cabecea = campana(t, 3.75, 0.22) + 1.2 * campana(t, 4.2, 0.2)
    const duerme_ = acelera(tramo(t, TOPE - 0.18, TOPE)) * (1 - tramo(t, CUCU, CUCU + 0.12))
    const susto = golpe(t, CUCU, 0.9)
    const x = [0, 1, 2, 3].reduce((m, i) => (va >= i ? mezcla(DINEROS[i][0], DINEROS[Math.min(3, i + 1)][0], suave(tope(va - i))) : m), DINEROS[0][0])
    const hx = 474
    const a = busto(q, k + 'a', { x: hx, y: 159 - 10 * salto(tramo(t, CUCU, CUCU + 0.35)) }, {
      ...vive(t, 1),
      abre: (1 - 0.72 * cansa * (1 - tramo(t, CUCU, CUCU + 0.1)) + 0.4 * susto) * (1 - 0.95 * Math.max(duerme_, campana(t, 3.75, 0.2), campana(t, 4.2, 0.2))),
      ...cara({ p: 0.5 * cansa * (1 - susto), s: Math.max(susto, 0.7 * tope(llegan)), abre: 0.18 * duerme_ * (0.5 + 0.5 * Math.sin(t * 3)) + 0.14 * Math.abs(Math.sin(va * 3.14)) }),
      gira: 5 * lim((x - hx) / 60) * (1 - cansa) + 5 * duerme_ + 3 * cabecea,
      dy: 9 * cabecea + 26 * duerme_ - 5 * tope(llegan),
      mira: t < 1.9 ? [lim((DINEROS[Math.min(3, Math.floor(Math.max(0, (t - 0.05) / 0.4)))][0] - hx) / 50) * 4.2, 1] : susto > 0.05 || t > CUCU ? (t < 6.65 ? [4.2, -2.4] : t < 7.0 ? [0, -3.8] : [3.4, 2.4]) : [lim((x - hx) / 50) * 4.2, 2],
      pelo: 3 * susto * Math.sin(t * 40),
    }, true)
    const dedo = suave(tramo(t, 1.7, 1.95)) * (1 - suave(tramo(t, 4.2, 4.45)))
    mano(q, k + 'd', a, lim(x - hx) || 1, [mezcla(hx + 18, mezcla(hx, x, 0.72), dedo), mezcla(146, 116 - 3 * Math.abs(Math.sin(va * 3.14)), dedo)], { ...SENALA, r: 0 }, x < hx ? -1 : 1, 24)
    verBrazo(q, k + 'd', tramo(dedo, 0.05, 0.3))
    pon(s('pu'), { x: hx, y: 134, sx: 1.2, sy: 0.6, o: golpe(t, TOPE, 0.3) })
    duermeZ(q, k + 'z', t, 492, 112, duerme_ * tramo(t, TOPE + 0.2, TOPE + 0.6))
    // el cucú, dos veces
    const sale = salto(tramo(t, CUCU - 0.06, CUCU + 0.3)) + salto(tramo(t, CUCU + 0.32, CUCU + 0.68))
    pon(s('cu'), { x: 549 - 22 * Math.min(1, sale * 1.2), y: 29, sx: sale > 0.02 ? 1.05 : 0, r: 5 * Math.sin(t * 30) * sale, o: sale > 0.02 ? 1 : 0 })
    // la moneda en la frente: se despega, cae y se va
    const pegada = t > TOPE && t < 7.0
    const rueda = tramo(t, 7.0, 7.7)
    const cy = a.y - 48 - 9 + 26 * 0.42 * duerme_
    pon(s('mo'), { x: pegada ? hx : mezcla(hx, 610, acelera(rueda)), y: pegada ? cy : mezcla(cy, 132, tope(rueda * 3.4)) - 5 * Math.abs(Math.sin(rueda * 12)) * (1 - rueda), r: rueda * 900, sx: 0.9, o: t > CUCU - 0.1 && rueda < 1 && !fin ? 1 : 0 })
    sala.hora = 46 * tramo(t, TOPE + 0.1, CUCU)
  },
}

/** 6 · Ofrecen un coctel y ya no hay con qué: ella ya se lo está imaginando, y le llega la copa vacía
 *  con su sombrillita. */
const sinInsumo = {
  cuartos: ['pista'],
  foco: [156, 290, 212],
  dur: 8,
  cartel: 6.5,
  nudo: [128, 352],
  amarre: [194, 350],
  lazo: [67, 8.5],
  ata: [128, 346],
  svg: (k) =>
    G(k + 'n', T(P.suave(Array.from({ length: 21 }, (_, i) => { const a = (i / 21) * 6.283; const r = 0.9 + 0.13 * Math.abs(Math.sin(a * 3.5 + 0.4)); return [Math.sin(a) * 33 * r, -Math.cos(a) * 27 * r] }), true), { cls: 'ln tapa', amp: 0.5 }) + `<g transform="translate(0 15) scale(0.98)">${copon(k + 'nc')}</g>`) +
    [0, 1].map((i) => bola(k + 'o' + i, 2.6 + i * 1.6)).join('') +
    destello(k + 'pf', 20, 35, 10) +
    alguien(k + 'w', parado(mesera)) +
    alguien(k + 'a', chinos) +
    brazo(k + 'ai') +
    mesa(128, 342, 124, 380, 22) +
    G(k + 'nu', T(P.suave([[-20, 4], [-24, -4], [-17, -11], [-8, -10], [0, -16], [9, -11], [18, -11], [23, -3], [18, 4]], true), { cls: 'ln tapa', amp: 0.4 })) +
    [0, 1, 2, 3, 4].map((i) => T(L(0, 0, -1.4, 6, 2), { cls: 'ln fino', amp: 0.1, n: k + 'll' + i })).join('') +
    copon(k + 'c', false) +
    sombrillita(k + 'so') +
    brazo(k + 'ad') +
    bandeja(k + 'ch') +
    disco(k + 'di') +
    brazo(k + 'wi') +
    brazo(k + 'wd'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.45, 7.95))
    const HX = 104 // dónde está sentada ella
    const LLEGA = 3.35
    const VE = 4.35
    const antoja = suave(tramo(t, 0.35, 0.7)) * (1 - suave(tramo(t, VE, VE + 0.1)))
    const triste = suave(tramo(t, VE + 0.1, VE + 0.5)) * (1 - fin)
    const lluvia = suave(tramo(t, 5.7, 6.0)) * (1 - fin)
    // ella: se emociona, espera brincando, ve la copa, y saca la sombrilla
    const brinca = antoja * Math.abs(Math.sin(t * 7)) * 3
    const a = busto(q, k + 'a', { x: HX, y: 359 - brinca }, {
      ...vive(t, 0, (1 - 0.45 * triste) * (1 - 0.95 * campana(t, 5.3, 0.1))),
      ...cara({ g: antoja, e: 0.5 * triste, p: 0.4 * triste, s: 0.8 * golpe(t, VE, 0.6), abre: 0.4 * antoja * Math.abs(Math.sin(t * 7)) }),
      gira: -4 * antoja * Math.sin(t * 3.5) + 4 * triste * (1 - lluvia),
      dy: 5 * triste,
      feliz: antoja > 0.8 && t > 0.9 && t < 1.9 ? 1 : 0,
      mira: t < 2 ? [2.4, -3] : t < VE - 0.4 ? [4, 0] : lluvia > 0.5 ? [0, 0] : [3, 3.2],
      rubor: antoja,
    }, true)
    const infla = rebota(tramo(t, 0.4, 0.8))
    const poof = tramo(t, VE, VE + 0.14)
    pon(s('n'), { x: HX + 4, y: 246 + 1.6 * Math.sin(t * 2), sx: infla * (1 + 0.25 * poof), o: 1 - poof })
    for (const i of [0, 1]) pon(s('o' + i), { x: HX + 3, y: 287 - i * 8, sx: rebota(tramo(t, 0.3 + i * 0.1, 0.5 + i * 0.1)), o: 1 - poof })
    pon(s('pf'), { x: HX + 4, y: 246, sx: 0.8 + 0.5 * tramo(t, VE, VE + 0.25), o: golpe(t, VE, 0.36) })
    // la mesera: dice que sí, corre a la barra, regresa y no sabe dónde meterse
    const va = tramo(t, 1.95, 2.45)
    const viene = frena(tramo(t, LLEGA - 0.35, LLEGA + 0.2))
    const seVa = tramo(t, 6.9, 7.5)
    const fuera = 372
    const x = t < 2.5 ? mezcla(222, fuera, acelera(va)) : mezcla(mezcla(fuera, 212, viene), 222, suave(seVa))
    const corre = (t < 2.5 ? tramo(t, 1.95, 2.05) : 1 - tramo(t, LLEGA, LLEGA + 0.2)) * (t > 1.95 ? 1 : 0)
    const pena = suave(tramo(t, VE - 0.2, VE + 0.1)) * (1 - fin)
    const w = dePie(q, k + 'w', { x, lado: t < 2.5 && t > 1.95 ? 1 : -1, r: (t < 2.5 ? 9 : -8) * corre, sube: 2.4 * corre * Math.abs(Math.sin(t * 19)), f: t * 19, a: 1.1 * corre }, {
      ...vive(t, 1, 1 + 0.3 * golpe(t, VE, 0.6)),
      ...cara({ g: 0.9 * (1 - pena), p: pena, abre: 0.2 * (t < 1.9 ? Math.abs(Math.sin(t * 8)) * tramo(t, 0.2, 0.4) : 0) }),
      gira: 4 * campana(t, 1.3, 0.14) + 4 * campana(t, 1.62, 0.14) - 6 * pena,
      mira: [3.4, 0.6 + 1.6 * pena],
      gota: pena > 0.5 ? (t * 1.25) % 1 : -1,
    })
    // la bandeja: vacía de ida; de regreso trae la copa con pura sombrillita
    const deja = suave(tramo(t, 3.75, 4.1))
    const trae = t > 2.5 && deja < 0.5
    const enMano = [x - 30, w.y - 27 + 1.4 * Math.sin(t * 19) * corre]
    const abrazada = [x - 5, w.y - 9]
    const pega = suave(tramo(t, 4.12, 4.42))
    const ch = t < 2.5 ? abrazada : [mezcla(enMano[0], abrazada[0], pega), mezcla(enMano[1], abrazada[1], pega)]
    const parada = t < 2.5 || t > 4.28
    pon(s('ch'), { x: ch[0], y: ch[1], r: -3, sx: 1.05, o: parada ? 0 : 1 })
    pon(s('di'), { x: ch[0], y: ch[1], sx: t < 2.5 ? 1 : 0.4 + 0.6 * tramo(t, 4.28, 4.42), sy: 1, o: parada ? 1 : 0 })
    mano(q, k + 'wi', w, -1, trae || !parada ? [enMano[0] + 4, enMano[1] + 5] : [ch[0] - 8, ch[1] + 7], PUNO, -1, 21)
    mano(q, k + 'wd', w, 1, pena > 0.1 ? [mezcla(x + 20, x + 14, pena), mezcla(w.y - 4, w.y - 50, pena)] : [x + 20, w.y - 6 + 6 * Math.sin(t * 19) * corre], pena > 0.4 ? PALMA : PUNO)
    const enMesa = [154, 341]
    const copa = [mezcla(enMano[0] - 2, enMesa[0], deja), mezcla(enMano[1] - 1, enMesa[1], deja) - 10 * salto(deja)]
    const hayCopa = t > 2.5 ? 1 - fin : 0
    pon(s('c'), { x: copa[0], y: copa[1], sx: 1.35, r: 4 * Math.sin(t * 19) * (trae ? corre : 0) + 7 * golpe(t, 4.1, 0.3) * Math.sin(t * 50), o: hayCopa })
    // la sombrillita: de la copa a su mano, y la abre porque le está lloviendo
    const toma = suave(tramo(t, 5.15, 5.5)) * (1 - fin)
    const alto = [mezcla(copa[0] - 5, HX + 15, toma), mezcla(copa[1] - 12, 290, toma) - 8 * salto(toma)]
    pon(s('so'), { x: alto[0], y: alto[1], r: mezcla(-24, 6 + 2 * Math.sin(t * 3), toma), sx: mezcla(1.2, 1.8, rebota(tramo(t, 5.5, 5.75)) * (1 - fin)), o: hayCopa })
    // emocionada, los puños van en los cachetes; luego se quedan en la mesa
    const estira = suave(tramo(t, 4.95, 5.15)) * (1 - fin)
    const cachete = antoja
    const enLaMesa = [HX + 25, 334]
    mano(q, k + 'ad', a, 1, [mezcla(mezcla(enLaMesa[0], HX + 17, cachete), alto[0], estira), mezcla(mezcla(enLaMesa[1], 309 - brinca, cachete), alto[1] + 2, estira)], PUNO, 1, mezcla(mezcla(13, 17, cachete), 21, estira))
    mano(q, k + 'ai', a, -1, [mezcla(HX - 24, HX - 17, cachete), mezcla(334, 309 - brinca, cachete)], PUNO, -1, mezcla(13, 17, cachete))
    pon(s('nu'), { x: HX + 2, y: 226, sx: 1.25 * rebota(lluvia), o: lluvia > 0.02 ? 1 : 0 })
    for (let i = 0; i < 5; i++) {
      const p = (t * 1.9 + i * 0.23) % 1
      pon(s('ll' + i), { x: HX - 18 + i * 10 - 2 * p, y: mezcla(232, 258 + (i % 2) * 4, p), o: lluvia * (1 - tramo(p, 0.8, 1)) })
    }
  },
}

/** 7 · Se llena y no se vende: cuatro amigos, una cerveza y cuatro popotes. Les ofrecen más y
 *  todos dicen que no al mismo tiempo. */
export const AMIGOS = [[50, calvo], [90, clienta], [166, joven], [206, chinos]]
export const EN_MEDIO = 128
const llenos = {
  cuartos: ['terraza'],
  foco: [150, 102, 242],
  dur: 7.8,
  cartel: 2.6,
  nudo: [128, 157],
  amarre: [228, 155],
  lazo: [102, 8.5],
  ata: [170, 154],
  svg: (k) =>
    alguien(k + 'w', parado(mesera)) +
    AMIGOS.map(([, c], i) => alguien(k + 'a' + i, c, 0.38)).join('') +
    mesa(EN_MEDIO, 147, 204, 186, 23) +
    botella(k + 'bo') +
    G(k + 'cu', T(P.poli([[-13, -15], [13, -15], [10, 0], [-10, 0]], true), { cls: 'ln tapa', amp: 0.2 }) + raya([P.arco(0, -15, 13.4, 20, 160, 8)], 'ln fino')) +
    AMIGOS.map((_, i) => T(D(Array.from({ length: 5 }, (_, j) => [j, j]), false), { cls: 'ln', amp: 0.15, n: k + 'p' + i })).join('') +
    G(k + 'ot', bandeja(k + 'ch', [-13, -4.4, 4.4, 13].map((x) => `<g transform="translate(${x} -1) scale(0.8)">${T(P.poli([[-5, -14], [5, -14], [4.4, -1], [-4.4, -1]], true), { cls: 'lleno', amp: 0.1 })}${raya([P.poli([[-6.4, -17], [-5, 0], [5, 0], [6.4, -17]])], 'ln', 0.1)}</g>`).join(''))) +
    brazo(k + 'wi') +
    brazo(k + 'wd'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.2, 7.7))
    sala.luna = tramo(t, 0, 7.4)
    const toma = suave(tramo(t, 1.35, 1.7)) * (1 - suave(tramo(t, 3.0, 3.3))) + suave(tramo(t, 5.75, 6.0)) * (1 - suave(tramo(t, 6.6, 6.8)))
    const baila = (1 - toma) * (1 - tramo(t, 3.1, 3.3) * (1 - tramo(t, 5.5, 5.7)))
    const no = suave(tramo(t, 4.0, 4.15)) * (1 - suave(tramo(t, 5.0, 5.15)))
    const queda = 0.75 - 0.34 * tramo(t, 1.7, 3.0) - 0.36 * tramo(t, 5.95, 6.5) + 0.7 * fin
    const seca = tramo(t, 6.45, 6.6) * (1 - fin) // ya no sale nada
    const compas = Math.sin(t * 6.6)
    AMIGOS.forEach(([x], i) => {
      const alcentro = (EN_MEDIO - x) / 38
      const ola = Math.sin((t - i * 0.045) * 15) // la ola: todos dicen que no, uno tras otro
      const y = 163 - 3.4 * Math.abs(Math.sin(t * 6.6 + (i % 2) * 1.57)) * baila
      const r = 5 * compas * (i % 2 ? 1 : -1) * baila + 5.5 * alcentro * toma
      busto(q, k + 'a' + i, { x: x + 3 * alcentro * toma, y, s: 0.38, r }, {
        ...vive(t, i, (1 - 0.35 * toma) * (1 + 0.3 * seca)),
        ...cara({ g: 0.9 * baila + 0.35 * no, p: 0.7 * seca, abre: 0.13 * toma + 0.25 * baila * (0.5 + 0.5 * compas) }),
        gira: 13 * ola * no + 4 * compas * baila,
        mira: toma > 0.3 ? [seca ? 0 : 3.4 * lim(alcentro), seca ? 0 : 1.6] : t > 3.2 && t < 5.5 ? [no > 0.3 ? 0 : 4, 0.2] : [0, 0],
        feliz: baila > 0.6 && (i + Math.floor(t * 1.6)) % 3 === 0 ? 1 : 0,
        rubor: toma,
        brazo: 0,
      })
      // su popote, de la botella a la boca
      const g = (r * Math.PI) / 180
      const boca = [x + 3 * alcentro * toma + 35.5 * Math.sin(g), y - 35.5 * Math.cos(g)]
      const afuera = i === 0 || i === 3 ? 1 : 0
      const lejos = [mezcla(EN_MEDIO, x, afuera ? 0.34 : 0.3), afuera ? 92 : 84]
      const punta = [mezcla(lejos[0], boca[0] + 2 * Math.sign(EN_MEDIO - x), toma), mezcla(lejos[1], boca[1], toma)]
      // los de afuera pasan por encima de los de adentro
      forma(s('p' + i), Array.from({ length: 5 }, (_, j) => { const p = j / 4; return [mezcla(EN_MEDIO + (i - 1.5) * 1.2, punta[0], p), mezcla(113, punta[1], p) - (afuera ? 34 : 9) * salto(p) * toma] }))
    })
    ponBotella(q, k + 'bo', { x: EN_MEDIO, y: 142 - 1.4 * toma * Math.abs(Math.sin(t * 24)), s: 0.92, nivel: queda, r: 5 * seca * Math.sin(t * 30) })
    pon(s('cu'), { x: EN_MEDIO, y: 147 })
    // la mesera: llega contenta con la bandeja llena, y así como llegó se va
    const llega = frena(tramo(t, 3.1, 3.7))
    const seVa = tramo(t, 5.1, 5.85)
    const x = mezcla(mezcla(370, 251, llega), 370, acelera(seVa))
    const anda = (1 - tramo(t, 3.5, 3.7)) + tramo(t, 5.1, 5.2)
    const triste = suave(tramo(t, 4.25, 4.6))
    const w = dePie(q, k + 'w', { x, piso: 186, lado: seVa > 0.05 ? 1 : -1, r: (seVa > 0 ? 4 : -6) * anda, sube: 2 * anda * Math.abs(Math.sin(t * 15)), f: t * 15, a: 0.9 * anda, o: t > 3.1 && t < 5.9 ? 1 : 0 }, {
      ...vive(t, 3),
      ...cara({ g: 1 - triste, p: triste, abre: 0.25 * campana(t, 3.85, 0.2) }),
      gira: 7 * triste,
      dy: 5 * triste,
      mira: [3.4, 0.4],
    })
    const alto = [x - 26 * (seVa > 0.05 ? -1 : 1), w.y - 57 + 40 * triste]
    pon(s('ch'), { x: alto[0], y: alto[1] - 5, r: 3 * Math.sin(t * 15) * anda, o: w.o })
    const lado = seVa > 0.05 ? 1 : -1
    mano(q, k + 'wi', w, lado, [alto[0], alto[1]], PALMA, lado, 24)
    mano(q, k + 'wd', w, -lado, [x - 21 * lado, w.y - 2 + 5 * Math.sin(t * 15) * anda], PUNO, -lado)
  },
}

/** Cada problema del giro, con su escena. */
export const ESCENAS = {
  'barra-saturada': saturada,
  'apartan-y-no-llegan': vacia,
  'botellas-rinden-menos': botellas,
  'cuentas-abiertas': abiertas,
  'corte-de-madrugada': madrugada,
  'coctel-sin-insumo': sinInsumo,
  'lleno-sin-venta': llenos,
}
/** Una noche cualquiera. */
export const DIA = { terraza: 'lleno-sin-venta', bodega: 'corte-de-madrugada', pista: 'coctel-sin-insumo', barra: 'barra-saturada' }
export const CABEZAS = [[104, 284], [222, 262], [50, 84], [90, 84], [206, 82], [474, 86], [463, 268]]

// ═══════════════ La fachada ═══════════════

/** De ladrillo, con dos ojos de buey en la puerta y una copa de neón de cada lado. */
export function fachada(lado) {
  const X = (x) => (lado < 0 ? x : 600 - x)
  const R = (x, y, w, h, r) => P.rect(lado < 0 ? x : 600 - x - w, y, w, h, r)
  const linea = (x1, y1, x2, y2, n) => L(X(x1), y1, X(x2), y2, n)
  const ladrillos = Array.from({ length: 34 }, (_, i) => {
    const y = 24 + ((i * 53) % 340)
    const x = 6 + ((i * 97) % 280)
    return linea(x, y, x + 15, y, 2)
  })
  const ventana = (x) =>
    T(R(x, 46, 74, 84, 34), { cls: 'ln tapa', amp: 0.3 }) + T(R(x + 6, 52, 62, 72, 28), { cls: 'blq', amp: 0.2 }) + raya([linea(x + 37, 46, x + 37, 130), linea(x, 92, x + 74, 92)]) + T(R(x - 5, 130, 84, 7, 1), { cls: 'ln tapa', amp: 0.2 })
  return (
    T(P.poli([[X(-8), -8], [X(300), -8], [X(300), 388], [X(-8), 388]], true), { cls: 'ln tapa gordo', amp: 0.3 }) +
    raya(ladrillos, 'ln fino tenue') +
    raya([linea(-8, 180, 300, 180), linea(-8, 190, 300, 190)], 'ln') +
    ventana(34) +
    ventana(166) +
    // la copa de neón, con su aceituna
    raya([P.poli([[X(74), 236], [X(142), 236], [X(108), 280]], true), linea(108, 280, 108, 322), linea(86, 322, 130, 322), linea(132, 224, 104, 262)], 'ln gordo', 0.4) +
    T(P.circ(X(106), 256, 6, 9), { cls: 'ln tapa', amp: 0.3 }) +
    // la puerta, con marquesina y ojo de buey
    T(P.poli([[X(214), 236], [X(300), 236], [X(300), 218], [X(206), 218]], true), { cls: 'ln tapa', amp: 0.2 }) +
    T(R(228, 240, 72, 148, 1), { cls: 'ln tapa', amp: 0.25 }) +
    T(P.circ(X(264), 288, 21, 13), { cls: 'ln tapa', amp: 0.3 }) +
    T(P.circ(X(264), 288, 15.5, 12), { cls: 'ln fino vidrio', amp: 0.2 }) +
    raya([linea(256, 294, 268, 279, 2)], 'ln fino') +
    T(R(287, 320, 4.4, 30, 2), { cls: 'ln tapa', amp: 0.1 }) +
    // los tambos de la cerveza
    [28, 62].map((x) => T(R(x, 344, 30, 42, 6), { cls: 'ln tapa', amp: 0.25 }) + raya([linea(x, 356, x + 30, 356), linea(x, 374, x + 30, 374)], 'ln fino')).join('')
  )
}
export { RESUELTAS } from './local-bar-resuelto.js'
