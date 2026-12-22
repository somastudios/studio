import Trazo from '../core/trazo-vivo.js'
import { alguien, bola, brazo, busto, caja, calvo, cara, chispas, clienta, deCalle, dePie, destello, deVestido, duermeZ, enFila, entre, joven, JUSTO, L, lim, mano, mesa, PALMA, PUNO, raya, ruta, sala, SENALA, tiembla, tubo, verBrazo, vive, zeta as zz } from './local-piezas.js'
import { audifonos, barista, chinos, coletas, godin, jefa } from './local-gente.js'

// La cafetería por dentro. Arriba, el altillo con su ventanal y la oficina del cierre; abajo, el
// mostrador con la entrada y la barra. Seis escenas, una por cada problema frecuente del giro
// (content/nichos/cafeteria.js). Cómo queda cada una sin el problema está en
// `local-cafeteria-resuelto.js`; la forma de una escena se explica en `local-comida.js`.

const { P, D, T, G, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, pon, ve, forma } = Trazo

// ═══════════════ Las cosas del café ═══════════════

/** Una taza; el origen es el centro de su base. */
export const taza = (n) =>
  G(
    n,
    T(P.suave([[5.6, -9.6], [11, -10], [11.4, -4.4], [4.8, -3]]), { cls: 'ln', amp: 0.12 }) +
      T(D([[-7.4, -11.6], [-7.4, -11.6], [-6.6, -4.6], [-3.6, 0], [-3.6, 0], [3.6, 0], [3.6, 0], [6.6, -4.6], [7.4, -11.6], [7.4, -11.6]]), { cls: 'ln tapa', amp: 0.12 }),
  )
/** Un vaso para llevar, con tapa y faja. */
export const paraLlevar = (n) =>
  G(
    n,
    T(P.poli([[-5, 0], [-6.6, -17], [6.6, -17], [5, 0]], true), { cls: 'ln tapa', amp: 0.12 }) +
      T(P.poli([[-5.5, -4.6], [-6.2, -12], [6.2, -12], [5.5, -4.6]], true), { cls: 'ln fino papel', amp: 0.1 }) +
      T(P.poli([[-7.4, -17], [-6.2, -20.6], [6.2, -20.6], [7.4, -17]], true), { cls: 'ln papel', amp: 0.1 }),
  )
/** Un copo de espuma, de radio r. */
export const copo = (n, r = 8) =>
  G(
    n,
    T(
      P.suave(
        Array.from({ length: 20 }, (_, i) => {
          const a = (i / 20) * 6.283
          return [Math.sin(a), -Math.cos(a)].map((v) => v * r * (i % 4 ? 1.05 : 0.88))
        }),
        true,
      ),
      { cls: 'ln fino papel', amp: 0.3 },
    ),
  )

// El cartón de leche: se deja apachurrar y exprimir. `aplasta` y `tuerce` van de 0 a 1.
const contorno = (aplasta, tuerce) => {
  const h = 25 * (1 - 0.58 * aplasta)
  const lado = Array.from({ length: 7 }, (_, i) => {
    const p = i / 6
    return [8.4 * (1 - 0.74 * tuerce * Math.sin(Math.PI * p)) * (1 + 0.24 * aplasta * (i % 2 ? 1 : -1)), -h * p]
  })
  const [w] = lado[6]
  return [...lado.map(([x, y]) => [-x, y]), [-w * 0.8, -h - 4], [-w * 0.8, -h - 8], [w * 0.8, -h - 8], [w * 0.8, -h - 4], ...lado.map(([x, y]) => [x, y]).reverse()].flatMap((p) => [p, p])
}
export const carton = (n) =>
  G(
    n,
    T(D(contorno(0, 0)), { cls: 'ln papel', amp: 0.15, n: n + 'c' }) +
      G(n + 'e', raya([L(-6, -29, 6, -29, 2), L(-8, -25, 8, -25, 2)], 'ln fino tintero', 0.1) + raya([P.suave([[0, -4], [-4.4, -9], [0, -19], [4.4, -9]], true), L(0, -3, 0, -15, 2)], 'ln tintero', 0.12)),
  )
export function ponCarton(q, n, { x, y, r = 0, s = 1, aplasta = 0, tuerce = 0, o = 1 }) {
  pon(q(n), { x, y, r, sx: s, o })
  forma(q(n + 'c'), contorno(aplasta, tuerce))
  pon(q(n + 'e'), { sx: 1 - 0.7 * tuerce, sy: 1 - 0.58 * aplasta })
}
export const pato = (n) =>
  G(
    n,
    T(P.suave([[-12, -11.6], [-9.4, -8.6], [-4, -8.6], [2, -9.4], [8.4, -8.4], [10.6, -4.6], [7.6, -0.8], [0, 0], [-7.4, -0.9], [-11.4, -5.4]], true), { cls: 'ln papel', amp: 0.12 }) +
      T(P.circ(4.6, -14.6, 6, 11), { cls: 'ln papel', amp: 0.1 }) +
      T(P.poli([[9.8, -16.6], [16, -14.4], [9.6, -12.2]], true), { cls: 'ln tapa', amp: 0.08 }) +
      raya([L(6.2, -16.4, 6.7, -15.8, 2)], 'ln tintero', 0.04) +
      raya([P.suave([[-6.4, -6], [-3, -3], [2.6, -5.4]])], 'ln fino tintero', 0.08),
  )
export const estrella = (r = 5.4) => P.poli(Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * 6.283) * r * (i % 2 ? 0.44 : 1), -Math.cos((i / 10) * 6.283) * r * (i % 2 ? 0.44 : 1)]), true)
export const maceta = (n) =>
  G(
    n,
    raya([P.suave([[0, -12], [-4, -24], [-14, -30]]), P.suave([[0, -12], [1, -28], [-2, -38]]), P.suave([[0, -12], [6, -24], [15, -28]])], 'ln', 0.2) +
      T([P.suave([[-14, -30], [-9, -35], [-4, -28], [-9, -26]], true), P.suave([[-2, -38], [4, -44], [6, -34], [0, -30]], true), P.suave([[15, -28], [16, -36], [7, -34], [6, -26]], true)], { cls: 'ln tapa', amp: 0.2 }) +
      T(P.poli([[-7.4, -13], [7.4, -13], [5.4, 0], [-5.4, 0]], true), { cls: 'ln tapa', amp: 0.15 }),
  )

// ═══════════════ Los cuatro cuartos ═══════════════

const libros = (x0, x1, y, corrida) => {
  const fs = []
  let x = x0
  for (let i = corrida; x < x1 - 5; i++) {
    const w = [6, 4.4, 7.4, 5, 5.6][i % 5]
    const h = [19, 23, 16, 21, 18][(i * 2) % 5]
    if (i % 7 !== 6) fs.push(P.poli(i % 6 === 5 ? [[x + 5, y], [x + 1, y - h], [x + 1 + w, y - h - 1], [x + 5 + w, y]] : [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], true))
    x += w + (i % 6 === 5 ? 6 : 1.4)
  }
  return fs
}
export const CUARTOS = {
  // Por el ventanal pasa el día: `sala.sol` va de 0 a 1 de sol y de 1 a 2 de luna.
  altillo: {
    caja: [0, -6, 320, 193],
    fondo: () =>
      caja(20, 14, 172, 96, 2, 'ln tapa') +
      G('sol', T(P.circ(0, 0, 8.6, 12), { cls: 'ln', amp: 0.3 }) + raya(Array.from({ length: 9 }, (_, i) => L(Math.cos(i * 0.698) * 12.6, Math.sin(i * 0.698) * 12.6, Math.cos(i * 0.698) * 17, Math.sin(i * 0.698) * 17, 2)), 'ln fino', 0.2)) +
      G('luna', T(P.circ(0, 0, 8.6, 12), { cls: 'lleno', amp: 0.3 })) +
      raya([P.suave([[22, 96], [48, 86], [76, 94], [104, 84], [134, 93], [162, 85], [190, 92]])], 'ln fino tenue') +
      raya([L(106, 14, 106, 110), L(20, 58, 192, 58)], 'ln', 0.15) +
      caja(14, 110, 184, 5, 1) +
      // el librero
      raya(libros(214, 312, 46, 0), 'ln fino tenue', 0.15) +
      raya(libros(216, 306, 78, 3), 'ln fino tenue', 0.15) +
      raya([L(210, 46.6, 318, 46.6), L(210, 78.6, 318, 78.6)], 'ln fino', 0.15) +
      raya([L(0, 151, 320, 151)], 'ln fino tenue'),
    frente: () => '',
    paso(q) {
      const d = (((sala.sol ?? 0.35) % 2) + 2) % 2
      const p = d % 1
      const [x, y] = [mezcla(26, 186, p), 74 - 42 * salto(p)]
      const o = Math.min(1, 6 * p, 6 * (1 - p))
      pon(q('sol'), { x, y, r: 40 * d, o: d < 1 ? o : 0 })
      pon(q('luna'), { x, y, o: d < 1 ? 0 : o })
    },
  },
  oficina: {
    caja: [326, -6, 274, 193],
    fondo: () =>
      // el tablero de avisos y la repisa de los costales
      caja(344, 24, 62, 42, 2) +
      raya([P.rect(351, 31, 14, 17, 0.6), P.rect(371, 29, 12, 13, 0.6), P.rect(388, 34, 12, 18, 0.6), P.rect(369, 47, 15, 12, 0.6)], 'ln fino tenue', 0.15) +
      T(P.suave([[562, 186], [558, 166], [566, 150], [584, 149], [592, 164], [590, 186]], true), { cls: 'ln tapa', amp: 0.3 }) +
      raya([P.suave([[568, 151], [576, 155], [584, 150]]), P.suave([[572, 168], [576, 162], [580, 168], [576, 174]], true)]) +
      raya([L(326, 151, 600, 151)], 'ln fino tenue') +
      G('lamp', raya([L(463, -6, 463, 12)], 'ln', 0.1) + T(P.poli([[452, 12], [474, 12], [482, 24], [444, 24]], true), { cls: 'ln tapa', amp: 0.2 })),
    frente: () => caja(380, 141, 172, 46, 1) + raya([L(438, 146, 438, 184), L(496, 146, 496, 184), L(400, 156, 418, 156), L(514, 156, 532, 156)], 'ln fino') + caja(372, 135.5, 188, 6, 1.5),
  },
  mostrador: {
    caja: [0, 194, 320, 187],
    fondo: () =>
      // la puerta de la calle
      caja(6, 256, 46, 126, 1) +
      caja(12, 263, 34, 74, 1, 'ln fino vidrio') +
      raya([L(18, 300, 32, 276), L(24, 306, 34, 290)], 'ln fino tenue') +
      // el pizarrón con el menú
      caja(84, 204, 116, 46, 2) +
      raya([L(94, 214, 124, 214), L(94, 222, 118, 222), L(94, 230, 122, 230), L(94, 238, 112, 238), L(160, 214, 190, 214), L(160, 222, 184, 222), L(160, 230, 188, 230), L(160, 238, 178, 238)], 'ln fino tenue', 0.2) +
      raya([D([[134, 218], [134, 218], [135, 229], [138, 234], [146, 234], [149, 229], [150, 218], [150, 218]]), P.suave([[150, 221], [155, 222], [154, 228], [149, 229]]), P.suave([[139, 214], [137, 211], [140, 208]]), P.suave([[146, 214], [144, 211], [147, 208]])], 'ln fino', 0.2) +
      raya([L(272, 194, 272, 214)], 'ln', 0.1) +
      T(P.suave([[258, 226], [262, 216], [272, 213], [282, 216], [286, 226]], true), { cls: 'ln tapa', amp: 0.2 }) +
      raya([L(0, 348, 320, 348)], 'ln fino tenue'),
    frente: () =>
      caja(210, 322, 116, 60, 1) +
      raya([L(249, 330, 249, 378), L(288, 330, 288, 378)], 'ln fino tenue') +
      caja(204, 316, 122, 6.5, 1.5) +
      // la caja registradora
      caja(300, 299, 20, 17, 2) +
      T(P.poli([[301, 299], [304, 288], [318, 288], [319, 299]], true), { cls: 'ln tapa', amp: 0.15 }) +
      raya([L(304, 306, 316, 306, 3), L(304, 310.6, 316, 310.6, 3)], 'ln fino', 0.1),
  },
  barra: {
    caja: [326, 194, 274, 187],
    fondo: () =>
      raya([L(338, 226, 588, 226), L(338, 250, 588, 250)], 'ln fino', 0.15) +
      raya([346, 362, 378, 398, 418, 438, 484, 504, 524, 540, 556, 572].map((x, i) => (i % 3 === 1 ? P.poli([[x - 4, 226], [x - 5, 213], [x + 5, 213], [x + 4, 226]], true) : P.poli([[x - 5, 226], [x - 5.6, 217], [x + 5.6, 217], [x + 5, 226]], true))), 'ln fino tenue', 0.12) +
      raya([350, 370, 390, 412, 510, 532, 552, 574].map((x) => P.suave([[x - 5, 252], [x - 4.4, 259], [x, 262], [x + 4.4, 259], [x + 5, 252]], true)), 'ln fino tenue', 0.12) +
      // la máquina
      caja(424, 268, 78, 46, 4) +
      caja(420, 262, 86, 7, 2) +
      raya([L(436, 292, 450, 292), L(443, 292, 443, 299), L(476, 292, 490, 292), L(483, 292, 483, 299), L(424, 306, 502, 306)], 'ln fino', 0.15) +
      T([P.circ(463, 280, 5.6, 9)], { cls: 'ln fino', amp: 0.15 }) +
      raya([L(326, 318, 600, 318)], 'ln fino tenue'),
    frente: () => caja(326, 336, 280, 50, 0.5) + raya([380, 436, 492, 548].map((x) => L(x, 342, x, 379)), 'ln fino tenue') + caja(322, 330, 284, 7, 1),
  },
}

// ═══════════════ Las seis escenas ═══════════════

const S = 0.4
/** 1 · El bostezo recorre la fila; uno se asoma y se arrepiente, y al de la oficina ya se le hizo tarde. */
export const FORMADOS = [[182, jefa], [143, chinos], [104, calvo]]
const PRISA = 62 // dónde se forma el de la oficina
export const ATIENDE = 238 // y dónde está la que atiende
const fila = {
  cuartos: ['mostrador'],
  foco: [130, 291, 250],
  dur: 8.4,
  cartel: 4.05,
  nudo: [120, 350],
  amarre: [210, 348],
  lazo: [92, 8.5],
  ata: [122, 344],
  svg: (k) =>
    alguien(k + 'q', coletas) +
    brazo(k + 'qi') +
    brazo(k + 'qd') +
    alguien(k + 'n', deCalle(joven), S) +
    brazo(k + 'nb', 0.38) +
    FORMADOS.map(([, c], i) => alguien(k + 'a' + i, enFila(c), S)).join('') +
    [0, 1, 2].map((i) => zz(k + 'z' + i)).join('') +
    brazo(k + 'gi', 0.38) +
    alguien(k + 'g', deCalle(godin), S) +
    brazo(k + 'gd', 0.38) +
    G(k + 're', T(P.circ(0, 0, 4, 9), { cls: 'ln fino papel', amp: 0.1 })) +
    [0, 1, 2].map((i) => bola(k + 'p' + i, 4.4)).join(''),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const EN = [0.9, 1.4, 1.9, 2.4]
    const bosteza = (i) => entre(t, EN[i], EN[i] + 0.28, EN[i] + 0.52, EN[i] + 0.78)
    const seVa = entre(t, 5.95, 6.1, 7.1, 7.5)
    FORMADOS.forEach(([x], i) => {
      const b = bosteza(i)
      const sueno = (1 - b) * (1 - seVa) * (0.5 + 0.5 * Math.sin(t * 1.5 + i * 2.1))
      dePie(q, k + 'a' + i, { x, s: S, r: 1.6 * Math.sin(t * 1.5 + i * 2.1) - 4 * b, sube: 2.4 * b }, {
        ...vive(t, i, mezcla(0.42, 1.1, seVa) * (1 - 0.85 * b)),
        ...cara({ e: 0.4 * (1 - b), s: 0.4 * seVa, p: 0.3 * b, abre: 1.05 * b }),
        gira: -9 * b + 7 * sueno,
        dy: 4 * sueno - 4 * b,
        mira: seVa > 0.5 ? [-4, 0.4] : [2.6, 1.6],
      })
    })
    duermeZ(q, k + 'z', t, FORMADOS[2][0] + 9, 268, entre(t, 3.1, 3.5, 5.8, 6))
    // la única que atiende no se da abasto
    const w = t * 11
    const c = busto(q, k + 'q', { x: ATIENDE + 4 * Math.sin(t * 2.6), y: 331 - 2 * Math.abs(Math.sin(w)), r: 3 * Math.sin(t * 2.6) }, { ...vive(t, 6, 1.1), ...cara({ p: 0.6, s: 0.4 }), mira: t % 2 < 1.3 ? [1.6 * Math.sin(w), 3] : [-4, 0], gota: 1 }, true)
    mano(q, k + 'qi', c, -1, [c.x - 23, 311 - 8 * Math.max(0, Math.sin(w))], PUNO, -1, JUSTO)
    mano(q, k + 'qd', c, 1, [c.x + 23, 311 - 8 * Math.max(0, -Math.sin(w))], PUNO, 1, JUSTO)
    // el que se asoma, ve la fila y se va de reversa
    const nx = ruta(t, [[3.35, -34], [3.75, 24, rebota], [4.3, 24], [5.15, -40, acelera]])
    const reversa = tramo(t, 4.3, 4.4)
    const cuenta = tramo(t, 3.7, 3.8) * (1 - reversa)
    const n = dePie(q, k + 'n', { x: nx, s: S, r: 9 * cuenta - 7 * reversa, f: -t * 13, a: 0.8 * reversa + 0.8 * (1 - tramo(t, 3.6, 3.75)), o: t > 3.3 && t < 5.2 ? 1 : 0 }, { ...vive(t, 5, 1 + 0.3 * cuenta), ...cara({ s: cuenta, e: 0.2, abre: 0.25 * reversa }), mira: [4, reversa ? -2 : 0], gira: 3 * Math.sin(t * 16) * cuenta })
    mano(q, k + 'nb', n, 1, [mezcla(nx + 20, nx + 27, cuenta), mezcla(n.y - 4, n.y - 34 + 3 * Math.sin(t * 16), cuenta)], cuenta > 0.4 ? { ...SENALA, r: 20 } : PUNO, 1)
    if (t < 3.3 || t > 5.2) verBrazo(q, k + 'nb', 0)
    // el de la oficina: llega corriendo, ve el reloj, brinca para ver qué pasa adelante, y se va
    const gx = ruta(t, [[0, -36], [0.6, PRISA, frena], [6, PRISA], [6.12, PRISA + 6], [6.75, -46, acelera]])
    const corre = (1 - tramo(t, 0.42, 0.6)) + tramo(t, 6.1, 6.16)
    const da = t > 6.05 ? -1 : 1
    const b = bosteza(3)
    const ve1 = Math.max(entre(t, 3.25, 3.45, 4.05, 4.25), entre(t, 5.05, 5.2, 5.9, 6))
    const puntas = entre(t, 4.4, 4.5, 4.95, 5.05)
    const nervio = tramo(t, 5.2, 5.3) * (1 - tramo(t, 6, 6.05))
    const g = dePie(q, k + 'g', { x: gx, s: S, lado: 1, r: 9 * corre * da - 4 * b - 7 * golpe(t, 0.6, 0.3), f: t * 21, a: Math.max(corre, 0.22 * nervio), sube: 3 * corre * Math.abs(Math.sin(t * 21)) + 6 * puntas + 2.4 * nervio * Math.abs(Math.sin(t * 25)) + 2.4 * b }, {
      ...vive(t, 3, 1 + 0.25 * nervio - 0.85 * b),
      ...cara({ e: 0.3 + 0.4 * ve1, p: 0.5 * nervio, s: 0.7 * nervio, abre: 1.1 * b + 0.3 * nervio }),
      gira: -9 * b + 6 * ve1,
      dy: 3 * ve1 - 4 * b,
      mira: ve1 > 0.4 ? [2.6, 3.6] : corre > 0.3 ? [4 * da, 0] : [3.4, -0.4],
      gota: tramo(t, 3.4, 5.9),
      pelo: 0.6 * corre,
    })
    const sacude = tiembla(t, 5.3, 5.95, 7)
    const muneca = [mezcla(gx + 20, gx + 4 + 2 * sacude, ve1), mezcla(g.y - 3, g.y - 23 + 2 * sacude, ve1)]
    const zancada = 13 * Math.sin(t * 21) * corre
    const m = mano(q, k + 'gd', g, 1, [muneca[0] + zancada, muneca[1] - 8 * corre], PUNO, 1)
    pon(s('re'), { x: m[0] + 5 - 1.4 * ve1, y: m[1] + 2.4, sx: 1 + 0.35 * ve1 })
    mano(q, k + 'gi', g, -1, [gx - 20 - zancada, g.y - 3 - 8 * corre], PUNO, -1)
    for (const i of [0, 1, 2]) {
      const p = tramo(t, 6.2 + i * 0.1, 6.75 + i * 0.1)
      pon(s('p' + i), { x: 58 - i * 18 - 8 * p, y: 374 - 9 * p, sx: 0.4 + 0.9 * p, o: salto(p) })
    }
  },
}

/** La jarrita de la leche; el pico queda arriba a la izquierda. */
export const jarra = (n) => G(n, T(D([[-6, -13], [-6, -13], [-8, 0], [-8, 0], [8, 0], [8, 0], [6, -13], [6, -13]]), { cls: 'ln tapa', amp: 0.15 }) + raya([P.suave([[7, -10], [13, -9], [12, -3], [8, -3]])], 'ln', 0.1))
/** 2 · El mismo latte, con gotero o con torre de espuma. Y el cliente en medio. */
export const TAZAS = [434, 494]
const CLIENTE = [463, 400]
/** Dónde queda la espuma: en torre sobre la taza, y luego en la cara de quien se la tomó. */
const TORRE = [[0, 0, 1.1], [-3, -11, 1], [3, -21, 0.95], [-2, -30, 0.85], [2, -39, 0.75], [0, -47, 0.62]]
const BARBAS = [[-10, 8, 0.95], [0, 13.5, 1.05], [10, 8, 0.95], [-8, -14, 0.9], [8, -14, 0.9], [0, -20, 1]]
const distinto = {
  cuartos: ['barra'],
  foco: [463, 292, 222],
  dur: 8.6,
  cartel: 5.3,
  nudo: [463, 358],
  amarre: [396, 356],
  lazo: [66, 9],
  ata: [463, 346],
  svg: (k) => alguien(k + 'a', barista) + alguien(k + 'b', coletas) + ['ai', 'ad', 'bi', 'bd'].map((n) => brazo(k + n)).join(''),
  encima: (k) =>
    alguien(k + 'c', calvo) +
    brazo(k + 'ci') +
    brazo(k + 'cd') +
    taza(k + 't0') +
    taza(k + 't1') +
    T(D(tubo([[0, 0], [0, 4], [0, 8]], 2.4)), { cls: 'lleno', amp: 0.3, n: k + 'ch' }) +
    G(k + 'go', T(P.poli([[-1.8, 0], [-1.8, -12], [1.8, -12], [1.8, 0], [0, 6]], true), { cls: 'ln fino vidrio', amp: 0.1 }) + T(P.elipse(0, -15, 3.4, 4.4, 9), { cls: 'ln tapa', amp: 0.1 })) +
    chispas(k + 'g', 1) +
    jarra(k + 'ja') +
    TORRE.map((_, i) => copo(k + 'e' + i)).join('') +
    destello(k + 'pu', 20, 28, 11, 'ln fino') +
    raya([L(0, 0, 0, -9, 3), L(8, 2, 13, -5, 3), L(-8, 2, -13, -5, 3)], 'ln', 0.15).replace('<path', `<path data-n="${k}gr"`),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [X0, X1] = TAZAS
    const discute = entre(t, 4.45, 4.7, 6.75, 6.95)
    const turno = Math.sin(t * 7.4) // a quién le toca gritar
    const SOPLA = 7
    const cae = tramo(t, SOPLA + 0.12, SOPLA + 0.3) * (1 - tramo(t, 7.95, 8.2)) // la espuma en su cara
    // el del gotero
    const mide = 1 - tramo(t, 1.75, 1.95) + tramo(t, 8.1, 8.4)
    const gotea = [0.35, 0.85, 1.35].reduce((m, x0) => Math.max(m, golpe(t, x0, 0.2)), 0)
    const a = busto(q, k + 'a', { x: 403 + 12 * discute, y: 345, r: 7 * discute + 2 * mide }, {
      ...vive(t, 0),
      ...cara({ e: 0.45 * mide + 1 * discute, g: 0.5 * (1 - mide) * (1 - discute), s: cae, abre: discute * Math.max(0, turno) * 0.95 }),
      abre: mide > 0.5 ? [0.12, 1.1] : 1 + 0.3 * cae,
      boca: mide > 0.5 ? [4, 0.2, 0.05] : undefined,
      gira: 8 * mide + 5 * discute + 4 * Math.sin(t * 15) * discute * Math.max(0, turno),
      mira: mide > 0.5 ? [3, 2.6] : discute > 0.3 ? [4, 0] : [2.6, 2.6],
      rubor: discute,
    }, true)
    const niega = 5 * Math.sin(t * 15)
    const gA = [X0, 304 - 2 * gotea]
    pon(s('go'), { x: mezcla(gA[0], 384, 1 - mide), y: mezcla(gA[1], 325, 1 - mide), o: mide })
    const p = [0.35, 0.85, 1.35].find((x0) => t >= x0 && t < x0 + 0.24)
    pon(s('g0'), { x: X0, y: p === undefined ? 0 : mezcla(311, 321, acelera((t - p) / 0.24)), sx: 0.8, o: p === undefined ? 0 : 1 })
    const empuja0 = entre(t, 1.9, 2.1, 2.2, 2.4)
    mano(q, k + 'ad', a, 1, discute > 0.05 ? [mezcla(424, 444 + niega, discute), mezcla(324, 292, discute)] : [mezcla(424 + 8 * empuja0, gA[0] + 1, mide), mezcla(325, gA[1] - 18, mide)], discute > 0.3 ? SENALA : PUNO, discute > 0.05 ? 1 : 1, 17)
    mano(q, k + 'ai', a, -1, [382, 326], PUNO, -1, JUSTO)
    // la de la torre
    const sirve = 1 - tramo(t, 1.7, 1.9) + tramo(t, 8.1, 8.4)
    const ola = Math.sin(t * 9)
    const b = busto(q, k + 'b', { x: 523 - 12 * discute, y: 345 - 2 * sirve * Math.abs(ola), r: -7 * discute + 3 * sirve * ola }, {
      ...vive(t, 1),
      ...cara({ g: 1 - discute, e: discute, s: cae, abre: 0.5 * sirve + discute * Math.max(0, -turno) * 0.95 }),
      gira: -5 * discute - 4 * Math.sin(t * 15) * discute * Math.max(0, -turno) + 4 * sirve * ola,
      mira: sirve > 0.5 ? [-3, 1.4] : discute > 0.3 ? [-4, 0] : [-2.6, 2.6],
      feliz: sirve > 0.5 && t < 1.7 ? 1 : 0,
      rubor: discute,
    }, true)
    const jarra = [mezcla(X1 + 21, 540, 1 - sirve), mezcla(262 + 4 * ola, 330, 1 - sirve)]
    pon(s('ja'), { x: jarra[0], y: jarra[1], r: -64 * sirve })
    mano(q, k + 'bd', b, 1, [jarra[0] + mezcla(4, 9, sirve), jarra[1] - mezcla(6, 1, sirve)], PUNO, 1, 25)
    mano(q, k + 'bi', b, -1, [mezcla(mezcla(503, 497, 1 - sirve), 482 - niega, discute), mezcla(325, 292, discute)], discute > 0.3 ? SENALA : PUNO, -1, 17)
    const cuantos = 6 * tramo(t, 0.15, 1.6)
    const alto = 316 - 9 * cuantos
    const hay = sirve > 0.5 && t < 1.66 && t > 0.05
    forma(s('ch'), tubo([0, 0.5, 1].map((v) => [mezcla(jarra[0] - 12, X1 + 1, Math.sqrt(v)), mezcla(jarra[1] - 3, Math.min(alto + 6, 318), v)]), 3))
    ve(s('ch'), hay ? 1 : 0)
    // el cliente: ve para un lado, ve para el otro, y se las toma
    const TOMA = [2.45, 3.45]
    const toma = TOMA.map((x0) => entre(t, x0, x0 + 0.2, x0 + 0.42, x0 + 0.6))
    const amargo = entre(t, 2.78, 2.9, 3.3, 3.45)
    const nevado = tramo(t, 3.78, 3.86) * (1 - tramo(t, SOPLA, SOPLA + 0.04))
    const infla = tramo(t, 6.75, 6.98) * (1 - tramo(t, SOPLA, SOPLA + 0.1))
    const sopla = entre(t, SOPLA, SOPLA + 0.05, SOPLA + 0.3, SOPLA + 0.5)
    const [cx, cy] = CLIENTE
    const tirita = 1.6 * tiembla(t, 2.82, 3.4, 13)
    const c = busto(q, k + 'c', { x: cx + tirita, y: cy - 3 * infla }, {
      ...vive(t, 2),
      ...cara({ e: 0.9 * amargo + 0.35 * discute, g: t > 7.4 ? 0.8 : 0.2, s: 0.7 * campana(t, 3.95, 0.25), abre: 0.7 * Math.max(...toma) + 0.35 * sopla }),
      ...(amargo > 0.3 ? { abre: 0.08, boca: [6 * Math.sin(t * 30), -1, 0] } : {}),
      gira: -10 * toma[0] + 10 * toma[1] + 9 * tiembla(t, 2.85, 3.35, 4) - 6 * infla,
      mira: t < 1.9 ? [t % 0.9 < 0.45 ? -3.8 : 3.8, -2.6] : discute > 0.3 ? [turno > 0 ? -4 : 4, -2.4] : [0, 0],
      rubor: infla,
      feliz: t > 7.3 && t < 8.1 ? 1 : 0,
    }, true)
    const tz = [X0, X1].map((x, i) => {
      const lleva = toma[i]
      const lado = i ? 1 : -1
      const p = { x: mezcla(x + (i ? 0 : 3 * empuja0), cx + tirita + lado * 9.5, lleva), y: mezcla(330, cy - 32, lleva) - 6 * salto(lleva), r: -lado * 54 * lleva }
      pon(s('t' + i), { ...p, sx: i ? 1.15 : 0.62 })
      // la agarra, se la lleva a la boca y la regresa
      const va = suave(tramo(t, TOMA[i] - 0.24, TOMA[i])) * (1 - suave(tramo(t, TOMA[i] + 0.6, TOMA[i] + 0.8)))
      mano(q, k + (i ? 'cd' : 'ci'), c, lado, [mezcla(cx + 24 * lado, p.x + 4 * lado, va), mezcla(396, p.y - 4, va)], PUNO, lado, JUSTO)
      return p
    })
    // la espuma: torre, barba y, de un soplido, a quien le toque
    const [hx, hy] = [c.x, c.y - 47.9]
    TORRE.forEach(([dx, dy, z], i) => {
      const nace = rebota(tramo(t, 0.15 + i * 0.25, 0.42 + i * 0.25))
      const pasa = suave(tramo(t, 3.66, 3.84))
      const vuela = frena(tramo(t, SOPLA, SOPLA + 0.24))
      const quien = i % 2 ? b : a
      const lado = i % 2 ? 1 : -1
      const menea = 0.055 * dy * Math.sin(t * 6) * (1 - pasa)
      // la torre va parada en la taza: cuando la inclina, se le viene encima
      const g = (tz[1].r * 0.8 * Math.PI) / 180
      const [ax, ay] = [dx + menea, dy - 17]
      const torre = [tz[1].x + ax * Math.cos(g) - ay * Math.sin(g), tz[1].y + ax * Math.sin(g) + ay * Math.cos(g)]
      const de = [mezcla(torre[0], hx + BARBAS[i][0], pasa), mezcla(torre[1], hy + BARBAS[i][1], pasa)]
      const llega = [quien.x + [0, 0, -9, 9, 8, -7][i], quien.y - 47.9 + [6, 6, -8, -9, 5, 6][i]]
      const seQuita = tramo(t, 7.95 + i * 0.03, 8.2 + i * 0.03)
      pon(s('e' + i), { x: mezcla(de[0], llega[0], vuela), y: mezcla(de[1], llega[1], vuela) - 14 * salto(vuela) + 8 * seQuita, r: 40 * vuela * lado, sx: mezcla(mezcla(z, BARBAS[i][2], pasa) * nace, 0.62, vuela) * (1 - seQuita), o: nace > 0 ? 1 - seQuita : 0 })
    })
    pon(s('pu'), { x: hx, y: hy + 6, sx: 0.8 + 0.6 * tramo(t, SOPLA, SOPLA + 0.2), o: golpe(t, SOPLA, 0.24) })
    pon(s('gr'), { x: 463, y: 262, sx: 0.9 + 0.2 * Math.abs(turno), o: discute * (0.4 + 0.6 * Math.abs(turno)) })
  },
}

/** Una nota de música. */
const nota = (n) => G(n, T(P.elipse(-2.2, 0, 3.2, 2.3, 9), { cls: 'lleno', amp: 0.1 }) + raya([P.suave([[0.8, -0.6], [0.9, -11], [4.4, -8.6], [5, -5.4]])], 'ln', 0.1))
/** 3 · Quedaba un cartón: lo sacude, lo vacía, lo hace acordeón y lo exprime. Sale una gota. */
const leche = {
  cuartos: ['barra'],
  foco: [470, 290, 226],
  dur: 8.4,
  cartel: 5.15,
  nudo: [452, 358],
  amarre: [388, 356],
  lazo: [70, 9],
  ata: [452, 346],
  svg: (k) =>
    // el refri, y su luz
    G(k + 'rf', caja(538, 224, 52, 110, 2) + T(P.rect(542, 228, 44, 104, 1.5), { cls: 'cono', amp: 0.1 }) + raya([L(542, 262, 586, 262), L(542, 304, 586, 304)], 'ln fino', 0.1)) +
    G(k + 'lz', T(P.poli([[542, 230], [486, 210], [486, 330], [542, 330]], true), { cls: 'cono', amp: 0.2 })) +
    G(k + 'pt', caja(-52, 0, 52, 110, 2) + raya([L(-46, 46, -46, 66)], 'ln', 0.1)) +
    alguien(k + 'a', barista) +
    raya([P.suave([[0, 0], [-6, -7], [-9, -2], [-3, 1]], true), P.suave([[0, 0], [6, -7], [9, -2], [3, 1]], true), L(0, -3, 0, 3, 2)], 'ln fino', 0.2).replace('<path', `<path data-n="${k}pa"`),
  encima: (k) =>
    taza(k + 'ta') +
    carton(k + 'c') +
    brazo(k + 'ei') +
    brazo(k + 'ed') +
    chispas(k + 'g', 1) +
    [0, 1].map((i) => nota(k + 'f' + i)).join('') +
    destello(k + 'pl', 3, 8, 7, 'ln fino') +
    alguien(k + 'b', godin),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const abierto = entre(t, 0.12, 0.34, 1.05, 1.3)
    pon(s('pt'), { x: 590, y: 224, sx: 1 - 0.88 * abierto })
    ve(s('lz'), abierto)
    const CAE = 5.62
    // por dónde anda el cartón: [x, y, giro, aplastado, torcido]
    const EN_REFRI = [564, 304, 0, 0, 0]
    const [cx, cy, cr, aplasta, tuerce] = ruta(t, [
      [0.42, EN_REFRI], [0.85, [495, 297, 8, 0, 0]], [1.62, [495, 297, 8, 0, 0]], // junto a la oreja
      [1.92, [443, 290, -138, 0, 0]], [2.5, [443, 290, -138, 0, 0]], // de cabeza, y nada
      [2.78, [462, 250, -176, 0, 0]], [3.4, [462, 250, -176, 0, 0]], // a ver, qué trae
      [3.66, [455, 304, -90, 0, 0]], [3.8, [455, 304, -90, 0, 0]], [4.0, [447, 304, -90, 1, 0]], [4.16, [456, 304, -90, 0, 0]], [4.34, [447, 304, -90, 1, 0]], [4.5, [456, 304, -90, 0.1, 0]], // acordeón
      [4.74, [456, 303, -90, 0, 0]], [5.3, [456, 303, -90, 0, 1]], [6.2, [456, 303, -90, 0, 1]], // toalla
      [6.55, [504, 330, 12, 0.5, 0.7]], [7.75, [504, 330, 12, 0.5, 0.7]], [8.05, EN_REFRI],
    ])
    const suena = 4 * tiembla(t, 0.92, 1.6, 6.5)
    const escurre = 3.4 * tiembla(t, 1.96, 2.46, 5)
    const fuerza = tramo(t, 4.8, 5.3) * (1 - tramo(t, 6.05, 6.2))
    const rabia = 0.9 * Math.sin(t * 52) * fuerza
    ponCarton(q, k + 'c', { x: cx + suena + rabia, y: cy + escurre, r: cr + 5 * Math.sin(t * 40) * (Math.abs(suena) > 0.1 ? 1 : 0), aplasta, tuerce, s: 1.12, o: t > 8.0 ? 1 - tramo(t, 8, 8.05) + tramo(t, 8.3, 8.38) : 1 })
    // él
    const oye = entre(t, 0.8, 0.95, 1.55, 1.7)
    const asoma = entre(t, 2.65, 2.85, 3.35, 3.5)
    const presume = entre(t, 6.2, 6.45, 7.1, 7.4)
    const triste = entre(t, 7.35, 7.6, 8, 8.3)
    const alcanza = entre(t, 0.36, 0.48, 0.5, 0.8) + entre(t, 7.7, 7.9, 8.05, 8.3)
    const seHace = entre(t, 3.45, 3.68, 6.2, 6.45) // se hace a un lado para apretar con las dos manos
    const a = busto(q, k + 'a', { x: 462 + 8 * alcanza + 18 * seHace, y: 345 - 2 * fuerza, r: 5 * alcanza + 1.4 * Math.sin(t * 30) * fuerza + 4 * seHace }, {
      ...vive(t, 0),
      ...cara({ g: presume, e: 0.9 * fuerza + 0.4 * aplasta, p: 0.5 * asoma + triste, s: 0.35 * campana(t, 1.2, 0.35) + 0.5 * campana(t, 3.12, 0.22), abre: 0.12 * presume }),
      ...(fuerza > 0.5 ? { abre: 0.14, boca: [0, -0.4, 0.42] } : {}),
      gira: 9 * oye + 4 * alcanza - 3 * asoma - 5 * seHace,
      dy: -3 * asoma,
      mira: oye > 0.4 ? [3.4, -2.6] : asoma > 0.4 ? [0.4, -4] : (t > 1.8 && t < 2.6) || seHace > 0.4 ? [-3.6, 1.6] : t < 0.8 ? [4, 0] : [-2.6, 1.6],
      rubor: fuerza,
      feliz: presume > 0.6 && t < 7 ? 1 : 0,
      gota: triste,
    }, true)
    // sus manos van a donde vaya el cartón
    const g = (cr * Math.PI) / 180
    const en = (u, v) => [cx + suena + rabia + u * Math.cos(g) - v * Math.sin(g), cy + escurre + u * Math.sin(g) + v * Math.cos(g)]
    const punta = -1.12 * (25 * (1 - 0.58 * aplasta) + 8)
    const libre = [mezcla(486, 492, presume), mezcla(326, 306, presume)]
    const trae = (t > 0.4 && t < 6.35) || (t > 7.72 && t < 8.1)
    mano(q, k + 'ed', a, 1, trae ? en(0, seHace > 0.4 ? 2 : -9) : t < 0.42 ? [mezcla(486, 560, tramo(t, 0.2, 0.42)), mezcla(326, 296, tramo(t, 0.2, 0.42))] : libre, presume > 0.4 ? PALMA : PUNO, 1, JUSTO)
    mano(q, k + 'ei', a, -1, seHace > 0.02 ? [mezcla(438, en(0, punta)[0], seHace), mezcla(326, en(0, punta)[1], seHace)] : [mezcla(438, 432, presume), mezcla(326, 306, presume)], presume > 0.4 ? PALMA : PUNO, -1, JUSTO)
    // la polilla que vivía ahí
    const vuela = tramo(t, 2.95, 4.2)
    pon(s('pa'), { x: 463 + 34 * vuela + 9 * Math.sin(t * 7), y: 250 - 44 * vuela - 5 * Math.sin(t * 11), sx: (0.7 + 0.3 * vuela) * (0.35 + 0.65 * Math.abs(Math.sin(t * 26))), sy: 0.9, o: vuela > 0 && vuela < 1 ? 1 : 0 })
    ;[3.86, 4.2].forEach((x0, j) => {
      const p = tramo(t, x0, x0 + 0.8)
      pon(s('f' + j), { x: 434 + (j ? 12 : -10) * p + 3 * Math.sin(p * 9), y: 290 - 30 * p, r: 12 * Math.sin(p * 9), sx: 0.7 + 0.5 * tramo(p, 0, 0.3), o: salto(p) })
    })
    // la gota
    const cuelga = tramo(t, 4.95, 5.5)
    const baja = acelera(tramo(t, 5.5, CAE))
    pon(s('g0'), { x: 418, y: mezcla(309 + 3 * cuelga, 322, baja), sx: 1.1 * cuelga, o: t > 4.95 && t < CAE ? 1 : 0 })
    pon(s('pl'), { x: 418, y: 314, sx: 0.7 + 0.8 * tramo(t, CAE, CAE + 0.2), o: golpe(t, CAE, 0.3) })
    pon(s('ta'), { x: 418, y: 330 - 2 * salto(tramo(t, CAE, CAE + 0.16)), sx: 1.1 })
    // el cliente, que nomás quería su latte
    const seVa = tramo(t, 7.15, 7.85) * (1 - tramo(t, 8.05, 8.4))
    const ya = entre(t, 6.5, 6.6, 7.2, 7.4)
    const anda = t > 7.1 && t < 7.9 ? 1 : 0
    busto(q, k + 'b', { x: 394 - 76 * suave(seVa), y: 400 - 3 * campana(t, CAE + 0.2, 0.2) - 3 * anda * Math.abs(Math.sin(t * 13)), r: -2 - 5 * anda }, {
      ...vive(t, 3, 1 - 0.45 * ya),
      ...cara({ g: 0.4 * (1 - tramo(t, 1.9, 2.4)), e: 0.75 * Math.max(ya, anda), p: 0.4 * tramo(t, 2.4, 3), s: 0.6 * entre(t, 5.1, 5.3, 5.8, 6.1) }),
      gira: 3 + 4 * ya - 6 * anda,
      mira: anda ? [-4, 0] : ya > 0.4 ? [0, 0.4] : t > 4.9 && t < 6.4 ? [2.8, -3.6] : [lim((cx - 400) / 16, 3.8), -3],
      brazo: 0,
    })
  },
}

/** 4 · Terminal contra cajón: la balanza nunca queda pareja, hasta que le mete el dedo. */
export const PIVOTE = [500, 84]
/** La balanza a `g` grados: pone el fiel y los platos, y devuelve dónde quedó cada plato. */
export function ponBalanza(q, k, g) {
  const [px, py] = PIVOTE
  const a = (g * Math.PI) / 180
  pon(q(k + 'fi'), { x: px, y: py, r: g })
  return [-1, 1].map((l, i) => {
    const p = [px + l * 43 * Math.cos(a), py + l * 43 * Math.sin(a)]
    pon(q(k + 'pl' + i), { x: p[0], y: p[1], r: -0.35 * g })
    return [p[0], p[1] + 32]
  })
}
export const balanza = (k) =>
  raya([L(500, 134, 500, 84), P.suave([[484, 135], [488, 130], [500, 128], [512, 130], [516, 135]], true)], 'ln gordo', 0.15) +
  G(k + 'fi', T(L(-44, 0, 44, 0, 6), { cls: 'ln gordo', amp: 0.15 }) + T(P.poli([[-2.4, 0], [0, -11], [2.4, 0]], true), { cls: 'lleno', amp: 0.1 }) + T(P.circ(0, 0, 3, 8), { cls: 'ln tapa', amp: 0.1 })) +
  [0, 1].map((i) => G(k + 'pl' + i, raya([L(0, 0, -17, 30, 3), L(0, 0, 17, 30, 3)], 'ln fino', 0.12) + T(P.suave([[-20, 30], [-20, 30], [-13, 37], [0, 39], [13, 37], [20, 30], [20, 30]], true), { cls: 'ln tapa', amp: 0.15 }))).join('')
/** La terminal; el origen es su base. */
export const terminal = (n) => G(n, T(P.rect(-7.4, -23, 14.8, 23, 2.4), { cls: 'ln tapa', amp: 0.15 }) + T(P.rect(-5, -20.4, 10, 7, 0.8), { cls: 'ln fino papel', amp: 0.08 }) + raya([0, 1, 2, 3, 4, 5].map((j) => L(-4.4 + (j % 3) * 3.6, -9.4 + 4 * Math.floor(j / 3), -3.2 + (j % 3) * 3.6, -9.4 + 4 * Math.floor(j / 3), 2)), 'ln fino', 0.05))
/** El cajón del efectivo; el origen es su base. */
export const cajon = (n) => G(n, T(P.rect(-14, -11, 28, 11, 1.4), { cls: 'ln tapa', amp: 0.15 }) + raya([L(-4, -5.5, 4, -5.5, 3)], 'ln', 0.08) + T(P.poli([[-10, -11], [-8, -17], [1, -18], [2, -11]], true), { cls: 'ln fino papel', amp: 0.1 }) + T(P.poli([[1, -11], [2, -16], [10, -15], [10, -11]], true), { cls: 'ln fino papel', amp: 0.1 }))
export const moneda = (n, r = 5) => G(n, T(P.circ(0, 0, r, 10), { cls: 'ln tapa', amp: 0.12 }) + raya([L(0, -r * 0.45, 0, r * 0.45, 2)], 'ln fino', 0.05))
const cierre = {
  cuartos: ['oficina'],
  foco: [462, 101, 212],
  dur: 8.4,
  cartel: 5.4,
  nudo: [456, 160],
  amarre: [384, 158],
  lazo: [84, 8.5],
  ata: [462, 150],
  svg: (k) => alguien(k + 'a', coletas) + brazo(k + 'i'),
  encima: (k) =>
    balanza(k) +
    terminal(k + 'te') +
    cajon(k + 'cj') +
    [0, 1, 2, 3, 4].map((i) => moneda(k + 'm' + i)).join('') +
    G(k + 'mi', T(P.suave([[-5, 0], [-5, 0], [-3.6, -3.6], [0, -5], [3.6, -3.6], [5, 0], [5, 0], [2, 1.6], [0, -1], [-2, 1.4]], true), { cls: 'ln tapa', amp: 0.1 })) +
    brazo(k + 'd') +
    destello(k + 'pu', 13, 20, 9) +
    destello(k + 'ta', 24, 32, 11),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    // cada cosa que se pone la vuelve a ladear: [segundo, grados]
    const PONE = [[0, 0], [0.42, -13], [1.02, 12], [1.55, -8], [1.98, 8], [2.4, -5], [3.05, 1.6], [3.75, 13], [4.75, 0], [5.85, 17], [7.7, 0]]
    let i = 0
    while (i < PONE.length - 1 && t >= PONE[i + 1][0]) i++
    const [t0, meta] = PONE[i]
    const u = t - t0
    const g = i ? meta + (PONE[i - 1][1] - meta) * Math.exp(-(i === 8 ? 16 : 5) * u) * Math.cos((i === 8 ? 0 : 13) * u) : 0
    const platos = ponBalanza(q, k, g)
    const SUELTA = 5.85
    const vuelan = tramo(t, SUELTA, SUELTA + 0.02)
    // las piezas: de la mano al plato
    const pone = (n, x0, de, plato, dx, dy = 0, mas = {}) => {
      const p = suave(tramo(t, x0 - 0.28, x0))
      const [px, py] = platos[plato]
      const fuera = tramo(t, 7.55, 7.75)
      pon(s(n), { x: mezcla(de[0], px + dx, p), y: mezcla(de[1], py + dy, p) - 10 * salto(p) - 30 * fuera, o: (t > x0 - 0.3 ? 1 : 0) * (1 - fuera), ...mas })
      return p
    }
    pone('te', 0.42, [430, 130], 0, 0)
    pone('cj', 1.02, [452, 130], 1, 0)
    // las monedas: dos y dos; la última, a la mitad
    const MON = [[1.55, 0, -12], [1.98, 1, -9], [2.4, 0, 12], [2.4, 0, 12], [2.4, 1, 12]]
    const mordida = t > 2.86
    const cabeza = 404
    ;[0, 1, 2, 3, 4].forEach((j) => {
      const [x0, plato, dx] = MON[j]
      if (j === 1) return pone('m1', x0, [446, 128], 1, dx, -16)
      if (j === 3 || j === 4) {
        // estas salen volando de la nada cuando se dispara el plato
        const p = tramo(t, SUELTA + j * 0.03, SUELTA + 0.62 + j * 0.12)
        const cae = [404 + (j - 3) * 11 - 5, 86]
        const rebote = tramo(t, SUELTA + 0.62 + j * 0.12, SUELTA + 1.1 + j * 0.12)
        return pon(s('m' + j), { x: mezcla(457, cae[0], p) + (j === 3 ? -18 : 20) * rebote, y: mezcla(110, cae[1], p) - 92 * salto(p) + 52 * rebote * rebote - 12 * salto(rebote), r: 400 * p, o: p > 0 && rebote < 1 ? 1 : 0 })
      }
      const p = tramo(t, SUELTA + j * 0.05, SUELTA + 0.6 + j * 0.1)
      if (!p) return pone('m' + j, x0, [440, 128], plato, dx, -4)
      const rebote = tramo(t, SUELTA + 0.6 + j * 0.1, SUELTA + 1.05 + j * 0.1)
      pon(s('m' + j), { x: mezcla(platos[0][0] + dx, 404 + (j ? 6 : -4), p) + (j ? 24 : -20) * rebote, y: mezcla(108, 86, p) - 84 * salto(p) + 52 * rebote * rebote - 12 * salto(rebote), r: 500 * p, o: rebote < 1 ? 1 : 0 })
    })
    const llueve = [0, 1, 2, 3, 4].reduce((m, j) => m + golpe(t, SUELTA + 0.6 + j * 0.11, 0.16), 0)
    const enBoca = entre(t, 2.55, 2.72, 2.86, 3.0)
    const pMedia = suave(tramo(t, 2.86, 3.05))
    const cayoT = tramo(t, SUELTA, SUELTA + 0.7)
    pon(s('mi'), { x: mezcla(408, platos[1][0] + 13, pMedia), y: mezcla(116, platos[1][1] - 13, pMedia) - 14 * salto(pMedia), o: t > 2.8 && t < 7.6 ? 1 : 0 })
    // la terminal también vuela, y le cae de sombrero
    if (vuelan) pon(s('te'), { x: mezcla(457, 404, cayoT), y: mezcla(116, 91.5, cayoT) - 74 * salto(cayoT) + 3 * Math.min(1, llueve), r: -360 * cayoT - 8 * tramo(t, 7.3, 7.5), o: 1 - tramo(t, 7.6, 7.8) })
    // ella
    const casi = entre(t, 3.05, 3.2, 3.68, 3.76)
    const voltea = entre(t, 4.05, 4.15, 4.45, 4.55)
    const tranza = entre(t, 4.62, 4.75, 5.8, 5.86)
    const a = busto(q, k + 'a', { x: cabeza, y: 157 + 3 * Math.min(1, llueve), r: 3 * casi }, {
      ...vive(t, 1, 1 - 0.6 * Math.min(1, llueve)),
      ...cara({ g: 0.9 * tranza + 0.4 * casi, e: 0.7 * campana(t, 3.9, 0.2) + 0.8 * tramo(t, 6.7, 6.9) * (1 - tramo(t, 7.8, 8.2)), s: 0.9 * campana(t, 6.0, 0.25) + 0.7 * campana(t, 3.8, 0.12), abre: 0.5 * enBoca }),
      ...(casi > 0.5 ? { abre: [1.15, 0.14], boca: [4, 0.4, 0.08] } : {}),
      gira: 6 * casi + 3 * g * 0.12 + 6 * Math.sin(t * 13) * voltea,
      mira: voltea > 0.4 ? [t < 4.26 ? -4 : 4, 0] : tranza > 0.4 ? [t % 0.8 < 0.4 ? -2 : 1.5, 0.6] : t > 5.9 && t < 6.5 ? [0.6, -4] : t > 6.7 && t < 7.8 ? [0, 0.6] : [3.8, 0.8 + 0.12 * g],
      feliz: tranza > 0.8 && t > 5.05 && t < 5.7 ? 1 : 0,
    }, true)
    // su mano: agarra, pone, muerde y mete el dedo
    const reposo = [428, 131]
    const m = ruta(t, [
      [0, reposo], [0.14, [430, 118]], [0.42, [450, 104]], [0.62, reposo], [0.74, [452, 118]], [1.02, [474, 100]], [1.22, reposo],
      [1.55, [446, 112]], [1.7, reposo], [1.98, [474, 104]], [2.14, reposo], [2.42, [466, 112]], [2.7, [410, 118]], [2.88, [410, 118]], [3.05, [476, 106]], [3.3, reposo],
      [4.6, reposo], [4.75, [platos[0][0] - 6, platos[0][1] - 1]], [5.84, [platos[0][0] - 6, platos[0][1] - 1]], [5.95, [436, 96]], [6.3, reposo],
    ])
    mano(q, k + 'd', a, 1, m, tranza > 0.2 ? { ...SENALA, r: 34 } : PUNO, 1, JUSTO)
    mano(q, k + 'i', a, -1, [381, 130], PUNO, -1, JUSTO)
    pon(s('pu'), { x: 404, y: 78, sx: 0.8 + 0.3 * Math.min(1, llueve), sy: 0.55, o: 0.9 * Math.min(1, llueve) })
    const pega = golpe(t, 3.78, 0.24) + golpe(t, SUELTA, 0.24)
    pon(s('ta'), { x: 543, y: 126, sx: 0.8 + 0.2 * pega, sy: 0.5, o: Math.min(1, pega) })
  },
}

/** 5 · La tarjeta de los sellos: saca de todo menos la tarjeta, y acaba con el sello en la frente. */
export const BOLSA = [221, 316]
export const PATO = 255 // dónde acaba parado el pato
export const sello = (n) => G(n, T(P.rect(-7, -5, 14, 5, 1), { cls: 'ln tapa', amp: 0.1 }) + T(P.poli([[-2.4, -5], [-2, -11], [2, -11], [2.4, -5]], true), { cls: 'ln tapa', amp: 0.1 }) + T(P.circ(0, -14, 4, 9), { cls: 'ln tapa', amp: 0.1 }))
const tarjeta = (w, h) => T(P.rect(-w / 2, -h / 2, w, h, 1.2), { cls: 'ln papel', amp: 0.12 }) + raya([L(-w / 2 + 2.4, -h / 2 + 3, w / 2 - 4, -h / 2 + 3, 2), L(-w / 2 + 2.4, 0.6, w / 2 - 6, 0.6, 2)], 'ln fino tintero', 0.08)
const sellos = {
  cuartos: ['mostrador'],
  foco: [212, 291, 214],
  dur: 8.6,
  cartel: 2.35,
  nudo: [186, 350],
  amarre: [252, 348],
  lazo: [58, 9],
  ata: [204, 344],
  svg: (k) => alguien(k + 'b', coletas) + brazo(k + 'bd'),
  encima: (k) =>
    brazo(k + 'ai') +
    alguien(k + 'a', deVestido(clienta)) +
    G(k + 'es', T(estrella(6), { cls: 'lleno', amp: 0.15 })) +
    Array.from({ length: 7 }, (_, i) => G(k + 'w' + i, tarjeta(17, 11))).join('') +
    [0, 1, 2].map((i) => G(k + 'v' + i, tarjeta(13, 8.6))).join('') +
    pato(k + 'pa') +
    brazo(k + 'ad') +
    G(k + 'cr', tarjeta(20, 13) + raya([P.suave([[-3, 2.4], [1, -1], [5, 1], [1, 4]], true), P.poli([[5, 1], [8, -1], [8, 3.4]], true)], 'ln fino tintero', 0.1)) +
    // la bolsa
    G(k + 'bo', raya([P.suave([[-9, -22], [-8, -36], [8, -36], [9, -22]])], 'ln', 0.15) + T(D([[-16, -23], [-16, -23], [-18, -10], [-16, 0], [-16, 0], [16, 0], [16, 0], [18, -10], [16, -23], [16, -23], [0, -20]]), { cls: 'ln tapa', amp: 0.3 }) + T(P.suave([[0, -4], [-6, -10], [-3, -15], [0, -12], [3, -15], [6, -10]], true), { cls: 'ln fino', amp: 0.15 })) +
    sello(k + 'se') +
    brazo(k + 'bs') +
    destello(k + 'pu', 11, 19, 9) +
    destello(k + 'ta', 15, 23, 10),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [BX, BY] = BOLSA
    const PAM = 6.55
    const hurga = entre(t, 0.15, 0.3, 1.1, 1.25) + entre(t, 1.95, 2.05, 3.0, 3.1)
    const cartera = entre(t, 1.2, 1.62, 1.95, 2.3)
    const clavado = entre(t, 3.35, 3.6, 4.35, 4.6)
    const triunfo = entre(t, 4.7, 4.86, 5.35, 5.6)
    const derrota = entre(t, 5.65, 5.9, 6.4, 6.52)
    const sellada = tramo(t, PAM, PAM + 0.03) * (1 - tramo(t, 8.1, 8.35))
    const golpeF = golpe(t, PAM, 0.3)
    const mete = Math.sin(t * 21)
    // ella
    const x = 170
    const a = dePie(q, k + 'a', { x: x + 14 * clavado, r: 3 * hurga + 50 * clavado - 7 * golpeF, sube: -2 * clavado + 3 * salto(tramo(t, 4.7, 5)), f: t * 16, a: 0.55 * clavado }, {
      ...vive(t, 1, 1 + 0.2 * triunfo),
      ...cara({ g: triunfo + 0.7 * tramo(t, 7.3, 7.6), p: derrota, s: 0.9 * golpeF, e: 0.3 * hurga, abre: 0.7 * triunfo }),
      ...(hurga > 0.5 ? { boca: [4, 0.2, 0.05] } : {}),
      gira: 5 * hurga * Math.sin(t * 5) + 8 * derrota - 6 * golpeF,
      dy: 5 * derrota,
      mira: hurga > 0.4 ? [1 + 2 * Math.sin(t * 5), -3] : triunfo > 0.4 ? [3.4, -2.6] : derrota > 0.4 ? [2, 3.4] : sellada && t > 6.95 && t < 7.5 ? [0, -4] : [3.6, 0],
      feliz: t > 7.55 && t < 8.1 ? 1 : 0,
    })
    pon(s('bo'), { x: BX + 1.6 * mete * hurga, y: BY, r: 3 * mete * hurga + 9 * Math.sin(t * 26) * clavado, sx: 1.02 + 0.05 * mete * hurga, sy: 1.02 - 0.05 * mete * hurga })
    // sus manos: adentro de la bolsa, con la cartera, y con la tarjeta equivocada
    const dentro = (v) => [BX - 3 + v * 5, BY - 15 + 6 * mete * v]
    const cartX = BX - 4
    const alza = [cartX, mezcla(BY - 16, 226, cartera)]
    const caida = derrota > 0.02 || t > 5.9
    const mA = triunfo > 0.02 ? [mezcla(BX - 6, x + 28, triunfo), mezcla(BY - 16, 262, triunfo)] : caida ? [x + 20, a.y - 4] : cartera > 0.02 ? alza : clavado > 0.05 ? [BX - 2, BY - 14] : dentro(1)
    mano(q, k + 'ad', a, 1, mA, PUNO, 1, JUSTO)
    mano(q, k + 'ai', a, -1, hurga > 0.05 || clavado > 0.05 ? dentro(-1) : [x - 20, a.y - 4], PUNO, -1, hurga > 0.05 || clavado > 0.05 ? 26 : JUSTO)
    // la cartera de acordeón: sale para arriba y se desdobla
    Array.from({ length: 7 }, (_, i) => {
      const nace = tramo(t, 1.24 + i * 0.05, 1.42 + i * 0.05)
      const suelta = tramo(t, 1.98 + i * 0.03, 2.4 + i * 0.03)
      const y = alza[1] + 6 + i * 10.4 * Math.min(1, cartera * 1.2)
      pon(s('w' + i), { x: cartX + (i % 2 ? 4 : -4) - 40 * suelta * (i % 2 ? 0.7 : 1), y: Math.min(y, BY - 20) - 30 * salto(suelta) + 70 * suelta * suelta, r: (i % 2 ? 16 : -16) * cartera + 200 * suelta * (i % 2 ? 1 : -1), o: nace * (1 - tramo(suelta, 0.8, 1)) })
    })
    // y luego todo lo demás
    ;[2.1, 2.36, 2.62].forEach((x0, i) => {
      const p = tramo(t, x0, x0 + 0.62)
      pon(s('v' + i), { x: BX - (70 + 26 * i) * p, y: BY - 24 - (74 + 9 * i) * salto(p) + 60 * p * p, r: -420 * p, o: p > 0 && p < 1 ? 1 : 0 })
    })
    const pP = tramo(t, 2.8, 3.25)
    const bota = salto(tramo(t, 3.25, 3.45))
    pon(s('pa'), { x: mezcla(BX, PATO, pP), y: mezcla(BY - 22, 316, acelera(pP)) - 34 * salto(pP) - 5 * bota, r: 360 * suave(pP), sx: 1 + 0.14 * golpe(t, 3.25, 0.16), sy: 1 - 0.2 * golpe(t, 3.25, 0.16), o: t > 2.8 ? 1 - tramo(t, 8.2, 8.4) : 0 })
    pon(s('cr'), { x: mA[0] + 2, y: mA[1] - 13, r: 6 * Math.sin(t * 14) * triunfo, sx: 1.15, o: triunfo > 0.1 ? 1 : 0 })
    pon(s('ta'), { x: mA[0] + 2, y: mA[1] - 13, sx: 0.9 + 0.3 * tramo(t, 4.75, 5), o: golpe(t, 4.8, 0.45) })
    // la barista: ve pasar las cosas, dice que no con la cabeza y resuelve
    const niega = 9 * tiembla(t, 5.2, 5.85, 2.6)
    const alzaS = suave(tramo(t, 6.15, 6.4))
    const pega = acelera(tramo(t, 6.42, PAM))
    const vuelve = suave(tramo(t, 6.75, 7.1))
    const ojos = t > 2.8 && t < 3.35 ? [-3.4 + 6 * pP, 1] : clavado > 0.3 ? [-3.6, 1.4] : t > 3.3 && t < 3.6 ? [-1.6, 3.6] : [-3.6, 0]
    const b = busto(q, k + 'b', { x: 288 - 4 * clavado - 8 * pega * (1 - vuelve), y: 331, r: -4 * clavado - 5 * pega * (1 - vuelve) }, {
      ...vive(t, 0),
      ...cara({ e: 0.5 * entre(t, 1.6, 2, 5.7, 5.9), s: 0.6 * campana(t, 3.35, 0.2) + 0.4 * campana(t, 1.75, 0.25), g: 0.9 * tramo(t, 7.1, 7.4), p: 0.4 * campana(t, 5.95, 0.2) }),
      gira: niega + 3 * clavado,
      mira: ojos,
      feliz: t > 7.55 && t < 8.1 ? 1 : 0,
    }, true)
    const f = [a.x + 1, a.y - 47.9 - 9.5]
    const base = [281, 316]
    const enS = alzaS * (1 - vuelve)
    const de = [mezcla(base[0], 236, alzaS), mezcla(base[1], 262, alzaS)]
    const sx = mezcla(mezcla(de[0], f[0] + 3, pega), base[0], vuelve)
    const sy = mezcla(mezcla(de[1], f[1] + 1, pega), base[1], vuelve) - 18 * salto(vuelve) - 3 * Math.abs(Math.sin(t * 9)) * (1 - alzaS)
    pon(s('se'), { x: sx, y: sy, r: 90 * enS, sx: 1.1 })
    mano(q, k + 'bs', b, -1, [sx + 14 * enS, sy - 14 * (1 - enS)], PUNO, -1, JUSTO)
    mano(q, k + 'bd', b, 1, [305, 312], PUNO, 1, JUSTO)
    pon(s('es'), { x: f[0], y: f[1] + 2, r: -8, sx: 0.8 + 0.4 * golpe(t, PAM, 0.2), o: sellada })
    pon(s('pu'), { x: f[0], y: f[1], sx: 0.9 + 0.6 * tramo(t, PAM, PAM + 0.2), o: golpeF })
  },
}

/** 6 · Un café y ya se mudó: lámpara, cuadro, planta y almohada. Los otros dos siguen parados. */
export const VIVE = [104, 146] // el centro de su mesa
const altillo = {
  cuartos: ['altillo'],
  foco: [150, 100, 240],
  dur: 8.8,
  cartel: 4.7,
  nudo: [104, 158],
  amarre: [178, 156],
  lazo: [78, 8.5],
  ata: [110, 152],
  svg: (k) =>
    alguien(k + 'b', enFila(calvo), S) +
    alguien(k + 'c', enFila(chinos), S) +
    G(k + 'cu', T(P.rect(-13, -10, 26, 20, 1), { cls: 'ln tapa', amp: 0.15 }) + raya([P.suave([[-9, 6], [-3, -2], [1, 3], [5, -3], [9, 6]]), P.circ(-4, -5, 1.8, 6)], 'ln fino', 0.1)) +
    alguien(k + 'a', audifonos) +
    brazo(k + 'ai') +
    brazo(k + 'ad') +
    // el gorro de dormir
    G(k + 'go', T(P.suave([[-15, 2], [-14, -8], [-5, -17], [8, -17], [20, -8], [23, 4], [17, -2], [13, -3], [15, 2], [0, -1]], true), { cls: 'ln tapa', amp: 0.2 }) + T(P.circ(23, 7, 3.4, 8), { cls: 'ln papel', amp: 0.12 })) +
    [0, 1, 2].map((i) => zz(k + 'z' + i)).join('') +
    mesa(VIVE[0], VIVE[1], 152, 186, 22),
  encima: (k) =>
    G(k + 'al', T(P.suave([[-22, -1], [-24, -9], [-14, -13], [0, -12], [14, -13], [24, -9], [22, -1], [0, 0]], true), { cls: 'ln papel', amp: 0.25 })) +
    G(k + 'la', raya([L(0, -2, 0, -20), P.suave([[0, -20], [2, -30], [12, -32]])], 'ln', 0.15) + T(P.poli([[7, -36], [16, -36], [22, -24], [4, -24]], true), { cls: 'ln tapa', amp: 0.15 }) + T(P.elipse(0, -1.4, 7, 2, 9), { cls: 'ln tapa', amp: 0.1 }) + G(k + 'lu', T(P.poli([[4, -24], [22, -24], [34, 0], [-6, 0]], true), { cls: 'cono', amp: 0.1 }))) +
    maceta(k + 'pl') +
    // la compu, de espaldas
    G(k + 'co', T(P.rect(-19, -25, 38, 24, 2), { cls: 'ln tapa', amp: 0.15 }) + T(P.circ(0, -13, 3, 8), { cls: 'ln fino', amp: 0.1 }) + T(P.rect(-22, -2.4, 44, 2.6, 1), { cls: 'ln tapa', amp: 0.1 })) +
    taza(k + 'ta') +
    destello(k + 'd0', 12, 18, 8, 'ln fino') +
    destello(k + 'd1', 12, 18, 8, 'ln fino') +
    destello(k + 'd2', 12, 18, 8, 'ln fino'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [X, Y] = VIVE
    sala.sol = ruta(t, [[0, 0.32], [2.6, 0.62], [4.3, 1.25], [6.3, 1.72], [7.6, 2.18], [8.8, 2.32]], (p) => p) % 2
    const guarda_ = tramo(t, 8.1, 8.5)
    const llega = (x0) => rebota(tramo(t, x0, x0 + 0.26)) * (1 - suave(guarda_))
    const PONE = { la: 1.0, cu: 1.65, pl: 2.3, al: 3.35, go: 3.7 }
    const duerme = entre(t, 4.15, 4.5, 6.5, 6.75)
    const cansado = tramo(t, 3, 3.6) * (1 - tramo(t, 6.6, 6.8))
    const teclea = (1 - tramo(t, 3.2, 3.4)) * (1 - entre(t, 0.35, 0.5, 0.75, 0.9))
    const estira = entre(t, 6.7, 6.95, 7.3, 7.55)
    const sorbe = Math.max(entre(t, 0.3, 0.48, 0.72, 0.9), entre(t, 7.5, 7.66, 7.9, 8.05))
    const a = busto(q, k + 'a', { x: X, y: 163 + 2 * duerme - 3 * estira, r: 2 * Math.sin(t * 2.2) * (1 - duerme) }, {
      ...vive(t, 0, mezcla(1, 0.4, cansado)),
      ...cara({ g: 0.8 * (1 - cansado), e: 0.2 * cansado, abre: 0.9 * Math.max(campana(t, 3.15, 0.3), 0.8 * estira) + 0.12 * duerme * (0.5 + 0.5 * Math.sin(t * 3)) }),
      gira: 13 * duerme + 3 * Math.sin(t * 6) * teclea - 6 * estira - 8 * sorbe,
      dy: 23 * duerme - 10 * sorbe,
      mira: teclea > 0.5 ? [1.6 * Math.sin(t * 3), 3.2] : [0, 2],
      feliz: estira > 0.5 ? 1 : 0,
      ...(duerme > 0.5 || estira > 0.6 ? { abre: 0.06 } : {}),
    }, true)
    const h = (y) => [a.x, a.y - 47.9 + y + 0.42 * 23 * duerme]
    const gr = 13 * duerme * 0.9
    pon(s('go'), { x: h(0)[0] + 3 * duerme, y: h(-9)[1] - 26 * (1 - llega(PONE.go)), r: gr - 6, sx: 1, o: llega(PONE.go) > 0.02 ? Math.min(1, llega(PONE.go) * 2) : 0 })
    duermeZ(q, k + 'z', t, X + 24, 92, duerme)
    // sus manos: teclean atrás de la pantalla, toman el café y ponen cada cosa
    const tec = 2 * Math.sin(t * 30) * teclea
    const poneD = Math.max(entre(t, 0.9, 1.0, 1.15, 1.35), 0)
    const poneI = entre(t, 2.2, 2.3, 2.45, 2.65)
    const cafe = [X + 47, Y]
    const mD = sorbe > 0.02 ? [mezcla(cafe[0], X + 14, sorbe), mezcla(cafe[1] - 7, a.y - 46, sorbe)] : estira > 0.02 ? [X + 34 * estira + 12, mezcla(140, 92, estira)] : poneI > 0.02 ? [mezcla(X + 14, X + 58, poneI), mezcla(140, 132, poneI)] : [X + 14, 140 + tec]
    const mI = estira > 0.02 ? [X - 34 * estira - 12, mezcla(140, 92, estira)] : poneD > 0.02 ? [mezcla(X - 14, X - 52, poneD), mezcla(140, 132, poneD)] : [X - 14, 140 - tec]
    mano(q, k + 'ad', a, 1, mD, PUNO, 1, 21)
    mano(q, k + 'ai', a, -1, mI, PUNO, -1, 21)
    pon(s('ta'), sorbe > 0.02 ? { x: mD[0] - 5, y: mD[1] + 6, r: -48 * sorbe, sx: 0.72 } : { x: cafe[0], y: cafe[1], r: 0, sx: 0.72 })
    // la mudanza
    const cosa = (n, x0, x, y, mas = 1) => {
      const p = llega(x0)
      pon(s(n), { x, y, sx: mas * (0.4 + 0.6 * p), sy: mas * p, o: p > 0.03 ? 1 : 0 })
    }
    cosa('la', PONE.la, X - 62, Y, 1.12)
    ve(s('lu'), tramo(t, 3.2, 3.5) * (1 - tramo(t, 6.4, 6.8)))
    cosa('cu', PONE.cu, X - 50, 74, 1.1)
    cosa('pl', PONE.pl, X + 66, Y)
    cosa('al', PONE.al, X, Y + 1)
    pon(s('co'), { x: X + 1, y: Y, o: 1 - tramo(t, 3.28, 3.4) + tramo(t, 6.9, 7.1) })
    ;[['d0', PONE.la, X - 56, 126], ['d1', PONE.cu, X - 50, 74], ['d2', PONE.pl, X + 66, 126]].forEach(([n, x0, x, y]) => pon(s(n), { x, y, sx: 1.1 + 0.6 * tramo(t, x0, x0 + 0.25), o: golpe(t, x0 + 0.1, 0.26) }))
    // los que esperan mesa
    const vence = tramo(t, 4.4, 5) * (1 - tramo(t, 6.8, 7))
    const enojo = tramo(t, 1.7, 2.4) * (1 - vence)
    ;[['b', 209, 0], ['c', 246, 1]].forEach(([n, x, i]) => {
      const reclina = vence * (i ? -9 : 5)
      dePie(q, k + n, { x: x + (i ? -5 : 2) * vence, piso: 186, s: S, r: reclina + 1.5 * Math.sin(t * 1.7 + i * 2) }, {
        ...vive(t, i + 1, mezcla(1, 0.34, Math.max(vence, 0.4 * enojo))),
        ...cara({ e: 0.9 * enojo, p: 0.5 * vence, g: 0.5 * (1 - tramo(t, 1, 1.4)) + 0.5 * tramo(t, 8.5, 8.8), s: 0.5 * campana(t, 1.12, 0.2) + 0.5 * campana(t, 2.42, 0.2), abre: 0.8 * campana(t, 3.9 + 0.35 * i, 0.32) }),
        gira: 9 * vence * (i ? -1 : 1) + (i ? 3 : -3) * enojo,
        mira: vence > 0.5 ? [0, 3] : enojo > 0.6 && t % 2.6 < 0.7 ? [i ? -4 : 4, 0] : [-4, 0.8],
      })
    })
  },
}

export const ESCENAS = {
  'fila-de-la-manana': fila,
  'cada-barista-distinto': distinto,
  'se-acaba-la-leche': leche,
  'cierre-no-cuadra': cierre,
  'tarjetas-de-sellos': sellos,
  'mesa-toda-la-tarde': altillo,
}
export const DIA = { altillo: 'mesa-toda-la-tarde', oficina: 'cierre-no-cuadra', mostrador: 'fila-de-la-manana', barra: 'cada-barista-distinto' }
export const CABEZAS = [[182, 268], [143, 268], [104, 268], [62, 268], [104, 92], [209, 74], [246, 74], [404, 84], [403, 274], [523, 274]]

// ═══════════════ La fachada ═══════════════

/** Media fachada: ventanales de piso a techo, toldo y una taza que echa humo. */
export function fachada(lado) {
  const X = (x) => (lado < 0 ? x : 600 - x)
  const R = (x, y, w, h, r) => P.rect(lado < 0 ? x : 600 - x - w, y, w, h, r)
  const linea = (x1, y1, x2, y2, n) => L(X(x1), y1, X(x2), y2, n)
  const vidrio = (x, y, w, h) => T(R(x, y, w, h, 2), { cls: 'ln tapa', amp: 0.3 }) + T(R(x + 5, y + 5, w - 10, h - 10, 1.5), { cls: 'blq', amp: 0.2 }) + raya([linea(x + w / 2, y, x + w / 2, y + h), linea(x + 12, y + h * 0.55, x + 28, y + h * 0.2), linea(x + 18, y + h * 0.62, x + 28, y + h * 0.4)], 'ln fino')
  const N = 6
  const ancho = 200 / N
  const toldo = Array.from({ length: N }, (_, i) => P.poli([[X(12 + i * ancho), 206], [X(12 + (i + 1) * ancho), 206], [X(8 + (i + 1) * (ancho + 1.4)), 238], [X(8 + i * (ancho + 1.4)), 238]], true))
  return (
    T(P.poli([[X(-8), -8], [X(300), -8], [X(300), 388], [X(-8), 388]], true), { cls: 'ln tapa gordo', amp: 0.3 }) +
    raya([linea(-8, 10, 300, 10), linea(-8, 180, 300, 180), linea(-8, 190, 300, 190)], 'ln fino tenue') +
    vidrio(30, 34, 108, 122) +
    vidrio(160, 34, 108, 122) +
    raya([linea(24, 162, 274, 162)], 'ln') +
    // el ventanal de abajo, con su toldo
    vidrio(18, 240, 184, 118) +
    toldo.map((f, i) => T(f, { cls: 'ln tapa', amp: 0.3 }) + (i % 2 ? '' : T(f, { cls: 'blq', amp: 0.3 }))).join('') +
    raya([linea(10, 366, 206, 366), linea(24, 366, 24, 388), linea(192, 366, 192, 388)], 'ln') +
    // la taza de la entrada
    T(P.circ(X(254), 220, 24, 14), { cls: 'ln tapa', amp: 0.3 }) +
    raya([D([[X(243), 216], [X(243), 216], [X(244), 228], [X(249), 233], [X(258), 233], [X(263), 228], [X(264), 216], [X(264), 216]]), P.suave([[X(264), 219], [X(270), 220], [X(269), 227], [X(263), 228]]), P.suave([[X(249), 212], [X(247), 208], [X(250), 204]]), P.suave([[X(257), 212], [X(255), 208], [X(258), 204]])], 'ln', 0.25) +
    // su hoja de la puerta
    T(R(222, 252, 78, 136, 1), { cls: 'ln tapa', amp: 0.25 }) +
    T(R(230, 261, 62, 92, 2), { cls: 'ln fino vidrio', amp: 0.2 }) +
    T(R(288, 312, 4, 30, 2), { cls: 'ln tapa', amp: 0.1 })
  )
}
export { RESUELTAS } from './local-cafeteria-resuelto.js'
