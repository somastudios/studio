import Trazo from '../core/trazo-vivo.js'
import { alguien, bola, brazo, busto, caja, calvo, cara, clienta, comanda, deCalle, dePie, destello, dobla, duda, enFila, entre, joven, JUSTO, L, lim, mano, mesa, PALMA, parado, PUNO, raya, ruta, sala, SENALA, tiembla, tubo, VA, verBrazo, VISERA, vive } from './local-piezas.js'
import { chinos, dona, galan, godin, taquero } from './local-gente.js'

// La taquería por dentro. Arriba, la azotea con las mesas y el cuarto de las cuentas; abajo, la
// banqueta con la fila y la plancha con su trompo. Seis escenas, una por cada problema frecuente
// del giro (content/nichos/taqueria.js). Cómo queda cada una sin el problema está en
// `local-taqueria-resuelto.js`; la forma de una escena se explica en `local-comida.js`.

const { P, D, T, G, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, pon, ve, forma, manoSvg, dedos } = Trazo

// ═══════════════ Las cosas de la taquería ═══════════════

const OLA = 18
/** El olor a taco: una cinta que ondula y acaba en mano. Llama con el dedo y se lleva gente. */
export const olor = (n) => T(D(Array.from({ length: OLA * 2 }, (_, i) => [i, i % 3])), { cls: 'ln fino vidrio', amp: 0.3, n: n + 'a' }) + G(n + 'm', `<g class="ps" transform="scale(0.46)">${manoSvg(n + 'f')}</g>`)
/** Va de `de` a `a` y se arquea `sube` hacia arriba. `r` es hacia dónde ve la mano, si no es hacia donde va. */
export function ponOlor(q, n, t, { de, a, sube = 0, w = 9, r, pose = PUNO, o = 1 }) {
  ve(q(n + 'a'), o)
  if (o <= 0) return ve(q(n + 'm'), 0)
  const eje = Array.from({ length: OLA }, (_, i) => {
    const p = i / (OLA - 1)
    return [mezcla(de[0], a[0], p), mezcla(de[1], a[1], p) - sube * Math.sin(Math.PI * p ** 0.75) + 3.6 * Math.sin(p * 10 - t * 7) * Math.sin(Math.PI * p)]
  })
  forma(q(n + 'a'), tubo(eje, (p) => w * (0.3 + 0.7 * p)))
  const [x0, y0] = eje[OLA - 2]
  pon(q(n + 'm'), { x: a[0], y: a[1], r: r ?? (Math.atan2(a[1] - y0, a[0] - x0) * 180) / Math.PI + 90, o })
  dedos(q, n + 'f', pose)
}
/** «Ven, ven»: el dedo que se dobla y se estira. */
export const VEN = (t) => ({ i: 0.62 + 0.38 * Math.sin(t * 13) })

/** Media silueta de carne: `v` va de 0 (el puro fierro) a 1 (lleno) o más (el que sobró). */
const ladoCarne = (v, alto) =>
  Array.from({ length: 8 }, (_, i) => {
    const p = i / 7
    return [(2 + (4.4 + 19 * p ** 0.8) * v) * (i % 2 ? 1 : 0.9), -alto * p]
  })
export const silueta = (v, alto = 78) => {
  const l = ladoCarne(v, alto)
  return [...l, ...l.map(([x, y]) => [-x, y]).reverse()]
}
export const TROMPO = [512, 326] // dónde se apoya el trompo
/** Una rebanada de carne. */
export const rebanada = (n) => G(n, T(P.suave([[-6, -1], [-2, -2.6], [3, -2], [6.4, 0.4], [2, 2.4], [-4, 1.8]], true), { cls: 'ln cabello', amp: 0.15 }))
export const pina = (n) =>
  G(
    n,
    T(P.suave([[-7, 0], [-8.6, -6], [-6, -12.4], [0, -14], [6, -12.4], [8.6, -6], [7, 0], [0, 1.4]], true), { cls: 'ln papel', amp: 0.2 }) +
      raya([L(-6.6, -3.6, 5, -13, 3), L(-3, 0.6, 8, -8, 3), L(6.6, -3.6, -5, -13, 3), L(3, 0.6, -8, -8, 3)], 'ln tintero', 0.1) +
      T([P.suave([[-3, -13], [-9, -20], [-1.4, -17]], true), P.suave([[3, -13], [9, -20], [1.4, -17]], true), P.suave([[-2.6, -13.4], [0, -24], [2.6, -13.4]], true)], { cls: 'ln cabello', amp: 0.15 }),
  )
/** El cuchillo: se agarra del origen y la hoja va hacia la derecha. */
export const cuchillo = (n) => G(n, T(P.poli([[5, -2.6], [32, -3.6], [38, 0.4], [32, 2.8], [5, 2.6]], true), { cls: 'ln papel', amp: 0.12 }) + T(P.rect(-9, -2.8, 15, 5.6, 2.2), { cls: 'ln tapa', amp: 0.12 }))
/** La espátula: se agarra del origen y la pala va hacia arriba. */
export const espatula = (n) => G(n, raya([L(0, 6, 0, -20)], 'ln grueso', 0.1) + T(P.poli([[-6, -20], [6, -20], [7.6, -35], [-7.6, -35]], true), { cls: 'ln papel', amp: 0.12 }) + raya([L(-2.6, -24, -3, -31, 2), L(2.6, -24, 3, -31, 2)], 'ln tintero', 0.05))
/** Un celular cualquiera, el de los clientes: `dentro` es lo que trae en la pantalla. Mide 17 × 30. */
export const telefono = (n, dentro) => G(n, T(P.rect(-8.5, -15, 17, 30, 3.2), { cls: 'ln tapa', amp: 0.12 }) + T(P.rect(-6.5, -12.4, 13, 24.8, 1.6), { cls: 'ln papel', amp: 0.08 }) + dentro)
/** La captura de la transferencia. */
export const captura = raya([P.circ(0, -4.6, 4.4, 9), P.poli([[-2, -4.8], [-0.5, -3], [2.4, -6.6]])], 'ln tintero', 0.05) + raya([L(-4, 3.4, 4, 3.4, 2), L(-4, 6.8, 1.6, 6.8, 2)], 'ln tintero', 0.05)
export const platito = (n, r = 11) => G(n, T(P.elipse(0, -1.7, r, 2.9, 14), { cls: 'ln tapa', amp: 0.1 }) + raya([P.suave([[-r * 0.55, -1.7], [0, -0.8], [r * 0.55, -1.7]])], 'ln fino tenue', 0.05))
/** Un taco. `chico` es el del plato: línea delgada y sin manchitas, que de ese tamaño lo ensucian. */
export const taco = (n, chico = false) =>
  G(
    n,
    T(P.suave([[-8, -5], [-6, -10], [-2.6, -8.4], [0.6, -11], [4, -8.4], [7, -9.6], [8.4, -4]], true), { cls: chico ? 'ln fino cabello' : 'ln cabello', amp: 0.15 }) +
      T(P.suave([[-10, 0], [-9.4, -4.4], [-5, -7.4], [0, -8], [5, -7.4], [9.4, -4.4], [10, 0], [0, 1.6]], true), { cls: chico ? 'ln fino papel' : 'ln papel', amp: 0.15 }) +
      (chico ? '' : raya([L(-4, -3, -3, -3.6, 2), L(1.6, -4.4, 2.8, -4.2, 2), L(4.6, -2, 5.4, -2.6, 2)], 'ln tintero', 0.04)),
  )
/** La tabla de picar con su montón de carne; el origen es donde se apoya. */
export const tabla = (n) => G(n, T(P.rect(-15, -3.4, 30, 3.6, 1.4), { cls: 'ln papel', amp: 0.1 }) + T(P.suave([[-9, -3.4], [-7.4, -8], [-2, -10.4], [3.4, -9], [8, -7], [9.4, -3.4]], true), { cls: 'ln cabello', amp: 0.2 }))
const molcajete = (x, y) => T(P.suave([[x - 7.4, y - 6.4], [x - 5.4, y - 1], [x, y], [x + 5.4, y - 1], [x + 7.4, y - 6.4]], true), { cls: 'ln tapa', amp: 0.12 }) + raya([L(x + 1, y - 6, x + 5.6, y - 12, 2)], 'ln', 0.08)
/** Lo que sube: el bistec, el limón y la tortilla, inflados. El nudo queda en el origen. */
/** El precio del letrero: solo se escribe cuando cambia. */
export function ponPrecio(q, n, texto) {
  const g = q(n + 'b')
  const el = g._precio || (g._precio = g.querySelector('[data-precio]'))
  if (el._ya !== texto) el.textContent = el._ya = texto
}
export const globos = [
  (n) =>
    G(
      n,
      T(P.suave([[0, -2], [-8, -5], [-14, -13], [-12, -22], [-3, -25], [5, -21], [13, -21], [14, -12], [8, -5]], true), { cls: 'ln tapa', amp: 0.3 }) +
        raya([P.suave([[-8, -11], [-9, -17], [-4, -20], [3, -16], [9, -16]]), P.circ(4, -11, 2.4, 7)], 'ln fino') +
        T(P.poli([[-2.4, 1.6], [2.4, 1.6], [0, -2.4]], true), { cls: 'ln tapa', amp: 0.1 }),
    ),
  (n) =>
    G(
      n,
      T(P.suave([[0, -2], [-8, -6], [-11, -13], [-7, -21], [0, -24], [7, -21], [11, -13], [8, -6]], true), { cls: 'ln tapa', amp: 0.3 }) +
        raya([P.circ(0, -13, 7.4, 12), L(0, -13, 0, -20, 2), L(0, -13, 6, -16.6, 2), L(0, -13, 6, -9.4, 2), L(0, -13, 0, -6, 2), L(0, -13, -6, -9.4, 2), L(0, -13, -6, -16.6, 2)], 'ln fino') +
        T(P.poli([[-2.4, 1.6], [2.4, 1.6], [0, -2.4]], true), { cls: 'ln tapa', amp: 0.1 }),
    ),
  (n) =>
    G(
      n,
      T(P.circ(0, -13, 11.6, 14), { cls: 'ln papel', amp: 0.25 }) +
        raya([P.circ(-4, -16, 1.6, 6), P.circ(3.4, -11, 2, 6), P.circ(-3, -8, 1.2, 6), P.circ(5, -18, 1.2, 6)], 'ln tintero', 0.08) +
        T(P.poli([[-2.4, 1.6], [2.4, 1.6], [0, -2.4]], true), { cls: 'ln papel', amp: 0.1 }),
    ),
]
export const moneda = (n, r = 4.4) => G(n, T(P.circ(0, 0, r, 10), { cls: 'ln papel', amp: 0.1 }) + raya([L(0, -r * 0.45, 0, r * 0.45, 2)], 'ln tintero', 0.04))
/** El letrero del precio, clavado al piso. */
export const letrero = (n, precio = '$20') =>
  G(
    n,
    raya([L(0, 0, 0, -48)], 'ln gordo', 0.12) +
      T(P.poli([[-13, 0], [13, 0], [9, -5], [-9, -5]], true), { cls: 'ln tapa', amp: 0.12 }) +
      G(n + 'b', T(P.rect(-24, -86, 48, 40, 3), { cls: 'ln papel', amp: 0.2 }) + `<text class="lo-rotulo" y="-73" style="font-size:10px">Taco</text><text class="lo-rotulo" data-precio y="-54" style="font-size:20px">${precio}</text>`),
  )

// ═══════════════ Los cuatro cuartos ═══════════════

const picado = (x0, n, y) => {
  const w = 24
  const banderas = Array.from({ length: n }, (_, i) => {
    const x = x0 + i * (w + 4)
    return P.poli([[x, y], [x + w, y], [x + w, y + 13], [x + w - 4, y + 16.4], [x + w - 8, y + 13], [x + w - 12, y + 16.4], [x + w - 16, y + 13], [x + w - 20, y + 16.4], [x, y + 13]], true)
  })
  const hoyos = Array.from({ length: n }, (_, i) => {
    const x = x0 + i * (w + 4) + w / 2
    return i % 2 ? P.circ(x, y + 7, 3, 7) : P.poli([[x, y + 3.4], [x + 3.6, y + 7], [x, y + 10.6], [x - 3.6, y + 7]], true)
  })
  return T(banderas, { cls: 'ln fino tapa', amp: 0.4 }) + raya(hoyos, 'ln fino tenue', 0.15)
}
export const CUARTOS = {
  azotea: {
    caja: [0, -6, 320, 193],
    fondo: () =>
      // los techos de enfrente
      raya([P.poli([[0, 112], [22, 112], [22, 96], [52, 96], [52, 108], [78, 108]]), P.suave([[78, 108], [80, 92], [92, 84], [104, 92], [106, 108]]), L(92, 84, 92, 74), L(88.6, 78, 95.4, 78), P.poli([[106, 108], [134, 108], [134, 90], [160, 90], [160, 104], [196, 104], [196, 94], [226, 94], [226, 110], [320, 110]])], 'ln fino tenue', 0.2) +
      raya([P.rect(30, 101, 5, 6), P.rect(40, 101, 5, 6), P.rect(140, 95, 5, 6), P.rect(150, 95, 5, 6), P.rect(204, 99, 5, 5), P.rect(214, 99, 5, 5)], 'ln fino tenue', 0.1) +
      T(P.circ(40, 40, 9, 12), { cls: 'lleno luna', amp: 0.2 }) +
      raya([[82, 30], [124, 52], [186, 26], [222, 56], [300, 20], [150, 20]].map(([x, y]) => L(x - 1.4, y, x + 1.4, y, 2)), 'ln fino tenue') +
      // el tinaco
      raya([L(262, 104, 262, 134), L(298, 104, 298, 134), L(262, 128, 298, 110)], 'ln fino') +
      T(P.suave([[258, 104], [256, 72], [262, 62], [280, 59], [298, 62], [304, 72], [302, 104]], true), { cls: 'ln tapa', amp: 0.3 }) +
      raya([P.suave([[257, 78], [280, 82], [303, 78]]), P.suave([[257, 91], [280, 95], [303, 91]])], 'ln fino tenue') +
      T(P.rect(271, 54, 18, 6, 2), { cls: 'ln tapa', amp: 0.15 }) +
      // los foquitos
      raya([P.suave([[-4, 8], [60, 22], [124, 10], [190, 24], [256, 10], [324, 20]])], 'ln fino') +
      T([[28, 16], [60, 22], [92, 17], [124, 10], [158, 17], [190, 24], [224, 17], [256, 10], [290, 15]].map(([x, y]) => P.circ(x, y + 4.6, 3, 7)), { cls: 'ln fino papel', amp: 0.15 }) +
      // el barandal
      caja(-6, 132, 332, 6, 1) +
      raya([14, 46, 78, 172, 204, 236, 268, 300].map((x) => L(x, 138, x, 186)), 'ln fino tenue'),
    frente: () => mesa(112, 146, 108, 186, 24) + molcajete(74, 145.6),
  },
  cuentas: {
    caja: [326, -6, 274, 193],
    fondo: () =>
      caja(344, 26, 38, 50, 1.5) +
      raya([L(344, 50, 382, 50)], 'ln fino') +
      T(P.suave([[352, 46], [358, 36], [364, 42], [370, 33], [376, 46]]), { cls: 'ln fino', amp: 0.15 }) +
      raya([[350, 57], [357, 57], [364, 57], [371, 57], [378, 57], [350, 63], [357, 63], [364, 63], [371, 63], [378, 63], [350, 69], [357, 69], [364, 69]].map(([x, y]) => L(x - 1.4, y, x + 1.4, y, 2)), 'ln fino tenue', 0.1) +
      raya([L(326, 151, 600, 151)], 'ln fino tenue') +
      // los costales
      T(P.suave([[556, 58], [552, 40], [558, 28], [572, 27], [580, 38], [578, 58]], true), { cls: 'ln fino tapa', amp: 0.25 }) +
      raya([P.suave([[560, 30], [566, 33], [572, 29]]), L(540, 58.6, 600, 58.6)], 'ln fino'),
    frente: () =>
      caja(538, 142, 70, 46, 1) +
      raya([L(560, 156, 584, 156)], 'ln fino') +
      caja(532, 136.5, 76, 6, 1.5) +
      // la báscula
      T(P.poli([[552, 136], [556, 120], [580, 120], [584, 136]], true), { cls: 'ln tapa', amp: 0.15 }) +
      raya([P.circ(568, 128.4, 5.4, 10), L(568, 128.4, 571, 125.4, 2)], 'ln fino', 0.1) +
      raya([L(568, 120, 568, 115), P.suave([[550, 110], [558, 115], [578, 115], [586, 110]])], 'ln', 0.12),
  },
  banqueta: {
    caja: [0, 194, 320, 187],
    fondo: () =>
      raya([P.suave([[-4, 199], [80, 203], [160, 200], [240, 203], [324, 199]])], 'ln fino') +
      picado(4, 7, 202) +
      // el pizarrón
      caja(52, 226, 96, 26, 2) +
      raya([P.suave([[64, 245], [66, 238], [74, 234.6], [82, 238], [84, 245], [74, 246]], true), P.suave([[66, 237], [70, 232], [74, 234], [79, 231.6], [83, 237]]), L(94, 234, 138, 234), L(94, 239.4, 130, 239.4), L(94, 244.8, 135, 244.8)], 'ln fino tenue', 0.2) +
      raya([L(0, 348, 320, 348)], 'ln fino tenue') +
      // el toldo del puesto
      raya([L(209, 232, 209, 316)], 'ln fino') +
      T(P.poli([[206, 214], [326, 214], [326, 230], [200, 230]], true), { cls: 'ln tapa', amp: 0.2 }) +
      T([0, 2, 4].map((i) => P.poli([[206 + i * 21, 214], [227 + i * 21, 214], [223 + i * 21, 230], [201 + i * 21, 230]], true)), { cls: 'blq', amp: 0.2 }) +
      raya(Array.from({ length: 6 }, (_, i) => P.suave([[200 + i * 21, 230], [204 + i * 21, 236], [210.5 + i * 21, 237.6], [217 + i * 21, 236], [221 + i * 21, 230]])), 'ln', 0.15),
    frente: () => caja(210, 322, 116, 60, 1) + raya([L(249, 330, 249, 378), L(288, 330, 288, 378)], 'ln fino tenue') + caja(204, 316, 122, 6.5, 1.5) + molcajete(307, 316),
  },
  // La carne del trompo la dice cada escena: `sala.carne` (1 es lleno), `sala.trompo` ({ y, r }: cuánto
  // se levanta y se ladea) y `sala.pina` (0 si la piña ya se cayó). Por la ventana pasa el día, como en
  // el altillo de la cafetería: `sala.sol` de 0 a 1 es sol y de 1 a 2, luna.
  plancha: {
    caja: [326, 194, 274, 187],
    fondo: () =>
      caja(346, 208, 66, 48, 2, 'ln tapa') +
      G('sol', T(P.circ(0, 0, 6.4, 11), { cls: 'ln', amp: 0.2 }) + raya(Array.from({ length: 8 }, (_, i) => L(Math.cos(i * 0.785) * 9.4, Math.sin(i * 0.785) * 9.4, Math.cos(i * 0.785) * 12.6, Math.sin(i * 0.785) * 12.6, 2)), 'ln fino', 0.15)) +
      G('luna', T(P.circ(0, 0, 6.4, 11), { cls: 'lleno luna', amp: 0.2 })) +
      raya([L(379, 208, 379, 256)], 'ln', 0.1) +
      caja(341, 256, 76, 4.4, 1) +
      // lo que cuelga
      raya([L(424, 222, 482, 222)], 'ln', 0.1) +
      raya([L(434, 222, 434, 240), P.arco(434, 243, 4.4, 0, 180, 6), L(429.6, 243, 438.4, 243, 2), L(452, 222, 452, 238), P.rect(447, 238, 10, 11, 1), L(470, 222, 470, 240), P.circ(470, 245, 5, 9)], 'ln fino tenue', 0.15) +
      raya([L(326, 306, 600, 306), L(326, 318, 600, 318)], 'ln fino tenue') +
      // la lumbre del trompo
      caja(548, 236, 11, 94, 2) +
      raya([244, 256, 268, 280, 292, 304, 316].map((y) => L(548, y, 543, y + 2.4, 2)), 'ln fino tenue', 0.3),
    frente: () =>
      caja(326, 336, 280, 50, 0.5) +
      raya([380, 436, 492, 548].map((x) => L(x, 342, x, 379)), 'ln fino tenue') +
      caja(322, 330, 284, 7, 1) +
      T(P.poli([[386, 330], [390, 323], [476, 323], [480, 330]], true), { cls: 'ln cabello', amp: 0.12 }) +
      G(
        'tro',
        raya([L(0, 0, 0, -108)], 'ln gordo', 0.08) +
          T(D(silueta(1)), { cls: 'ln cabello', amp: 0.4, n: 'carne' }) +
          [0, 1].map((i) => T(D(Array.from({ length: 6 }, (_, j) => [0, -j * 13]), false), { cls: 'ln fino tenue', amp: 0.3, n: 'veta' + i })).join('') +
          G('vueltas', raya([18, 32, 46, 60].map((h) => P.suave([[-1, -h], [-0.5, 3.4 - h], [0.5, 3.4 - h], [1, -h]].map(([x, y]) => [x * 19, y]))), 'ln fino tenue', 0.3)) +
          pina('pina'),
      ) +
      caja(TROMPO[0] - 24, 325, 48, 5.4, 2),
    paso(q, t) {
      const d = (((sala.sol ?? 1.4) % 2) + 2) % 2
      const p = d % 1
      const [x, y] = [mezcla(356, 402, p), 242 - 20 * salto(p)]
      const o = Math.min(1, 6 * p, 6 * (1 - p))
      pon(q('sol'), { x, y, r: 40 * d, o: d < 1 ? o : 0 })
      pon(q('luna'), { x, y, o: d < 1 ? 0 : o })
      const v = sala.carne ?? 1
      const { y: arriba = 0, r = 0 } = sala.trompo || {}
      const alto = 78 * (1 + 0.13 * Math.max(0, v - 1))
      pon(q('tro'), { x: TROMPO[0], y: TROMPO[1] - arriba, r })
      ve(q('carne'), v > 0.03 ? 1 : 0)
      ve(q('vueltas'), v > 0.12 ? 1 : 0)
      if (v > 0.03) {
        forma(q('carne'), silueta(v, alto))
        pon(q('vueltas'), { sx: v, sy: alto / 78 })
      }
      const lado = ladoCarne(v, alto)
      for (const i of [0, 1]) {
        const g = t * 1.1 + i * 2.6
        ve(q('veta' + i), v > 0.12 && Math.cos(g) > 0.1 ? 0.6 : 0)
        if (v > 0.12 && Math.cos(g) > 0.1) forma(q('veta' + i), [1, 2, 3, 4, 5, 6].map((j) => [lado[j][0] * 0.94 * Math.sin(g), lado[j][1]]))
      }
      pon(q('pina'), { y: -alto - 1, sx: 1 + 0.18 * Math.max(0, v - 1), o: sala.pina ?? 1 })
    },
  },
}

// ═══════════════ Las seis escenas ═══════════════

const S = 0.4
export const FORMADOS = [[182, chinos], [143, godin], [104, clienta]]
export const ATIENDE = 238
const LLEGA = 60 // dónde se forma el del antojo
/** Alguien que flota de la nariz: acostado en el aire, con la cara derecha. `p` es qué tan acostado va
 *  y `lado`, hacia dónde lo jalan. Devuelve su cuerpo y dónde queda su cabeza. */
export function flota(q, n, t, { x, y = 298, piso = 380, s = S, p = 1, lado = 1, o = 1 }, pose = {}) {
  const alto = piso - 108 * s
  const r = 76 * lado * p
  const c = dePie(q, n, { x, piso, s, r, sube: (alto - y + 2.4 * Math.sin(t * 5)) * p, f: t * 7, a: 0.34 * p, o }, {
    ...vive(t, 4),
    ...cara({ g: 1, abre: 0.16 * p }),
    feliz: 1,
    ...pose,
    gira: (pose.gira || 0) - 56 * lado * p,
  })
  const g = (r * Math.PI) / 180
  return { ...c, cabeza: [c.x + 114 * s * Math.sin(g), c.y - 114 * s * Math.cos(g)] }
}
/** 1 · El olor lo trae de la nariz hasta la fila; ahí se topa con la gente, y otro olor se lo lleva. */
const fila = {
  cuartos: ['banqueta'],
  foco: [132, 291, 250],
  dur: 8.7,
  cartel: 1.62,
  nudo: [120, 350],
  amarre: [210, 348],
  lazo: [92, 8.5],
  ata: [122, 344],
  svg: (k) =>
    alguien(k + 'q', taquero) +
    brazo(k + 'qi') +
    FORMADOS.map(([, c], i) => alguien(k + 'a' + i, enFila(c), S)).join('') +
    brazo(k + 'hi', 0.38) +
    alguien(k + 'h', deCalle(joven), S) +
    brazo(k + 'hd', 0.38) +
    olor(k + 'ol') +
    olor(k + 'om') +
    [0, 1, 2].map((i) => bola(k + 'pz' + i, 4.4)).join('') +
    G(k + 'es', raya([P.poli([[-9, 0], [-6, -4], [-3, 3], [0, -5], [3, 4], [6, -3], [9, 0]])], 'ln', 0.2)) +
    destello(k + 'bu', 11, 20, 9),
  encima: (k) => tabla(k + 'tb') + cuchillo(k + 'cu') + brazo(k + 'qd'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const TOPE = 2.15
    // el que trae antojo
    const jala = tramo(t, 5.85, 6.2)
    const x = t < 5 ? ruta(t, [[0.4, -96], [1.05, -28, frena], [1.7, -16], [TOPE, 46, acelera], [2.5, LLEGA]]) : ruta(t, [[5.85, LLEGA], [6.25, 52], [7.05, -120, acelera]])
    const cae = tramo(t, TOPE + 0.02, 2.46)
    const vuela = t < 5 ? 1 - acelera(cae) : suave(jala)
    const lado = t < 5 ? 1 : -1
    const asoma = entre(t, 2.75, 2.95, 3.6, 3.8)
    const triste = entre(t, 3.6, 3.9, 5.0, 5.3)
    const grune = tramo(t, 4.0, 4.06) * (1 - tramo(t, 4.5, 4.56))
    const huele = tramo(t, 5.35, 5.6)
    const h = flota(q, k + 'h', t, { x: x + 1.5 * Math.sin(t * 90) * grune, p: vuela, lado, o: t > 0.4 && t < 7.1 ? 1 : 0 }, vuela > 0.3 ? {} : {
      ...cara({ s: 0.8 * golpe(t, TOPE, 0.8) + 0.3 * asoma, p: triste, g: huele, abre: 0.3 * golpe(t, TOPE, 0.5) }),
      feliz: huele > 0.5 ? 1 : 0,
      mira: asoma > 0.3 ? [4, -1] : triste > 0.4 ? (t > 4.95 ? [-4, 0.6] : [1, 3.6]) : t > 5 ? [-4, 0] : [3, 0],
      gira: 6 * asoma + 7 * triste * (1 - tramo(t, 4.9, 5.05)) - 14 * tramo(t, 5.25, 5.4),
      dy: 5 * triste + 7 * golpe(t, 2.46, 0.24) - 5 * asoma,
    })
    // sus brazos: colgando mientras flota; luego de visera, y luego en la panza
    const suelta = (l) => [h.x + Math.sin(((76 * lado) * Math.PI) / 180) * 18 + l * 3, h.y + 23 + 2 * Math.sin(t * 6 + l)]
    const parada = (l) => (l > 0 && asoma > 0.02 ? [mezcla(h.x + 19, h.x + 17, asoma), mezcla(h.y - 4, h.y - 56, asoma)] : grune > 0.02 || (t > 3.8 && t < 5) ? [h.x + l * 7, h.y - 9] : [h.x + l * 19, h.y - 4])
    for (const l of [-1, 1]) {
      const [a, b] = [suelta(l), parada(l)]
      mano(q, k + (l < 0 ? 'hi' : 'hd'), h, l, [mezcla(b[0], a[0], vuela), mezcla(b[1], a[1], vuela)], l > 0 && asoma > 0.4 ? { ...VISERA, r: 40 } : PUNO, l, JUSTO)
    }
    pon(s('es'), { x: h.x + 23, y: h.y - 7, r: 90, sx: 0.8 + 0.3 * Math.sin(t * 30), o: grune })
    pon(s('bu'), { x: 91, y: 288, sx: 0.8 + 0.5 * tramo(t, TOPE, TOPE + 0.25), o: golpe(t, TOPE, 0.32) })
    // el olor de aquí: sale del puesto, pasa por encima de la fila, le hace «ven» y lo trae
    const punta = t < 0.75 ? ruta(t, [[0, [234, 296]], [0.3, [150, 262]], [0.72, [6, 288]]]) : [h.cabeza[0] + 21, h.cabeza[1] + 5]
    const sirve = 1 - tramo(t, 2.0, TOPE)
    ponOlor(q, k + 'ol', t, { de: [236, 302], a: punta, sube: 52 * tramo(t, 0, 0.3), r: -78, pose: VEN(t), o: t < TOPE ? sirve : 0 })
    ;[0, 1, 2].forEach((i) => {
      const p = tramo(t, 2.05 + i * 0.05, 2.6 + i * 0.05)
      pon(s('pz' + i), { x: 118 + i * 34, y: 258 - 18 * p, sx: 0.5 + p, o: 0.7 * salto(p) })
    })
    // el olor de enfrente: le toca el hombro, lo enamora y se lo lleva. Y regresa por otro
    const toc = salto(tramo(t, 4.92, 5.04)) + salto(tramo(t, 5.14, 5.26))
    const tocB = salto(tramo(t, 7.78, 7.9)) + salto(tramo(t, 8.0, 8.12))
    const vuelve = t > 7.1
    const om = vuelve ? ruta(t, [[7.2, [-40, 290]], [7.65, [74, 306], frena], [8.3, [74, 306]], [8.7, [-60, 290], acelera]]) : ruta(t, [[4.3, [-40, 282]], [4.8, [28, 308], frena], [5.35, [28, 308]], [5.6, [20, 296]]])
    const deNariz = tramo(t, 5.75, 5.95)
    const lejos = [h.cabeza[0] - 21, h.cabeza[1] + 5]
    ponOlor(q, k + 'om', t, {
      de: [-120, 250],
      a: vuelve || deNariz <= 0 ? [om[0] + 9 * (toc + tocB), om[1] + 5 * (toc + tocB)] : [mezcla(om[0], lejos[0], deNariz), mezcla(om[1], lejos[1], deNariz)],
      sube: 14,
      r: 82,
      pose: (t > 5.35 && t < 7.1) || t > 8.2 ? VEN(t) : SENALA,
      o: t > 4.3 && !(t > 7.05 && t < 7.2) ? 1 : 0,
    })
    // la fila: el golpe los recorre como fichas de dominó
    FORMADOS.forEach(([ax], i) => {
      const n = 2 - i
      const ficha = campana(t, TOPE + 0.12 + n * 0.1, 0.16)
      const oye = i === 2 ? entre(t, 7.8, 7.95, 8.35, 8.6) : 0
      const seVa = entre(t, 6.1 + i * 0.12, 6.3 + i * 0.12, 7.5, 7.7)
      dePie(q, k + 'a' + i, { x: ax + 7 * ficha, s: S, r: 11 * ficha + 1.4 * Math.sin(t * 1.5 + i * 2.1) }, {
        ...vive(t, i, 0.75),
        ...cara({ e: 0.45 * (1 - oye) * (1 - seVa), s: 0.8 * ficha + 0.35 * seVa, g: oye }),
        gira: 3 * Math.sin(t * 1.1 + i) - 12 * seVa * (i === 2 ? 1 : 0.5) - 10 * oye,
        mira: oye > 0.5 ? (t > 8.12 ? [0, 0] : [-4, 1]) : seVa > 0.4 ? [-4, 0] : [2.6, 1.2 + Math.sin(t * 1.4 + i)],
      })
    })
    // el taquero pica y pica; cuando ve que se va, le grita
    const grita = entre(t, 6.2, 6.4, 7.5, 7.75)
    const pica = Math.sin(t * 15)
    pon(s('tb'), { x: ATIENDE - 2, y: 316 })
    const c = busto(q, k + 'q', { x: ATIENDE, y: 331 - 1.4 * Math.abs(pica) * (1 - grita), r: -5 * grita }, { ...vive(t, 6), ...cara({ p: 0.5 * grita, s: 0.3 * grita, e: 0.2, abre: (0.4 + 0.4 * Math.max(0, Math.sin(t * 16))) * grita }), mira: grita > 0.3 ? [-4, 0] : [0.6 * pica, 3], gira: -4 * grita }, true)
    mano(q, k + 'qi', c, -1, [mezcla(c.x - 18, c.x - 32, grita), mezcla(311, 266 + 3 * Math.sin(t * 12), grita)], grita > 0.5 ? PALMA : PUNO, -1, JUSTO)
    const pega = [c.x + 24, 305 - 8 * Math.max(0, pica) * (1 - grita)]
    pon(s('cu'), { x: pega[0], y: pega[1], r: 165 - 15 * Math.max(0, pica) * (1 - grita), sx: 0.86, sy: 0.86 })
    mano(q, k + 'qd', c, 1, pega, PUNO, 1, JUSTO)
  },
}

/** 2 · Un día la carne no alcanza y otro día sobra tanta que hay que detenerla con las manos. */
const CORTES = [0.32, 0.74, 1.12, 1.46, 1.76, 2.02]
export const PLATOS = [360, 388, 416]
/** Una mano que sale de abajo con su plato. */
export const pide = (n) => brazo(n + 'b') + platito(n + 'p', 13) + G(n + 'c', T(P.suave([[-8, 0], [-6, -4.4], [-1, -6.4], [4, -5], [8, 0]], true), { cls: 'ln cabello', amp: 0.2 }))
export function ponPide(q, n, x, y, lleno = 0, o = 1) {
  dobla(q, n + 'b', [x + 7, 402], [x, y + 9], 1, Math.max(8, (402 - y - 9) * 0.53 + 2), 7.6, PUNO)
  verBrazo(q, n + 'b', o)
  pon(q(n + 'p'), { x, y, o })
  pon(q(n + 'c'), { x, y: y - 2.6, sx: lleno, o: lleno > 0 ? o : 0 })
}
const mosca = (n) => G(n, T(P.circ(0, 0, 1.9, 7), { cls: 'lleno', amp: 0.1 }) + G(n + 'a', raya([P.suave([[0, -1], [-4.4, -5.4], [-1, -5.8], [0, -1]]), P.suave([[0, -1], [4.4, -5.4], [1, -5.8], [0, -1]])], 'ln fino', 0.1)))
const carne = {
  cuartos: ['plancha'],
  foco: [468, 290, 236],
  dur: 8.7,
  cartel: 1.5,
  nudo: [462, 356],
  amarre: [336, 352],
  lazo: [92, 8.5],
  ata: [462, 352],
  svg: (k) => alguien(k + 'q', taquero) + brazo(k + 'qi'),
  encima: (k) =>
    CORTES.map((_, i) => rebanada(k + 'r' + i)).join('') +
    cuchillo(k + 'cu') +
    brazo(k + 'qd') +
    pina(k + 'pi') +
    PLATOS.map((_, i) => pide(k + 'y' + i)).join('') +
    destello(k + 'ti', 9, 18, 9) +
    destello(k + 'gr', 46, 62, 13) +
    [0, 1].map((i) => mosca(k + 'mo' + i)).join(''),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [TX, TY] = TROMPO
    const TING = 2.46
    const CAE = 4.42
    const REGRESA = 8.12
    // la carne: seis tajos y se acabó; al otro día cae uno del tamaño del local
    const quedan = 1 - CORTES.reduce((a, c) => a + suave(tramo(t, c, c + 0.13)), 0) / 6
    const vib = Math.sin(t * 190) * golpe(t, TING, 0.6)
    const grande = t > 4
    const ladea = grande ? -13 * suave(tramo(t, 6.5, 7.3)) + 0.9 * Math.sin(t * 22) * tramo(t, 7.1, 7.3) : 0
    const fin = tramo(t, REGRESA, REGRESA + 0.45)
    sala.carne = grande ? mezcla(2.5, 1, suave(fin)) : quedan
    sala.trompo = grande ? { y: 160 * (1 - acelera(tramo(t, 4.2, CAE))) + 5 * salto(tramo(t, CAE, CAE + 0.16)), r: (ladea + 1.6 * Math.sin((t - CAE) * 26) * golpe(t, CAE, 0.5)) * (1 - elastico(fin)) } : { y: 0, r: 1.5 * vib }
    sala.pina = t < TING + 0.08 || grande ? 1 : 0
    sala.sol = ruta(t, [[0, 1.42], [3.35, 1.6], [4.2, 2.3], [8.1, 2.62], [8.7, 3.42]], (p) => p)
    // el taquero
    const zas = CORTES.concat(TING).reduce((a, c) => Math.max(a, campana(t, c + 0.04, 0.12)), 0)
    const vacio = entre(t, 2.75, 2.95, 3.7, 3.9)
    const empuja = grande ? frena(tramo(t, CAE, CAE + 0.2)) * (1 - suave(tramo(t, REGRESA, 8.55))) : 0
    const aburre = entre(t, 4.95, 5.15, 6.45, 6.6)
    const detiene = entre(t, 6.5, 6.7, REGRESA, 8.3)
    const nariz = entre(t, 5.7, 5.76, 6.2, 6.24)
    const px = 452 - 36 * empuja - 3 * detiene
    const cabezazo = golpe(t, 3.02, 0.3)
    const c = busto(q, k + 'q', { x: px + 2.2 * vib, y: 345 - 9 * salto(tramo(t, CAE, CAE + 0.24)), r: 3 * zas - 5 * detiene }, {
      ...vive(t, 0, 1 + 0.25 * golpe(t, TING, 0.8)),
      ...cara({ g: tramo(t, 0, 0.2) * (1 - tramo(t, 2.3, 2.44)) + tramo(t, 8.3, 8.6), s: 0.9 * golpe(t, TING, 0.6) + 0.9 * golpe(t, CAE, 0.7), p: vacio + 0.2 * aburre, e: 0.9 * detiene + 0.3 * aburre, abre: 0.3 * vacio }),
      gira: 5 * zas * (t < TING ? 1 : 0) - 4 * vacio + 8 * aburre - 7 * detiene,
      dy: 6 * cabezazo + 4 * aburre,
      mira: t < TING ? [3.4, 1 - 2 * zas] : t < 3.05 ? [3.4, -3] : t < 3.3 ? [0, -4] : vacio > 0.3 ? [-3, 2.4] : nariz > 0.5 ? [0, 3.4] : aburre > 0.3 ? [3 * Math.sin(t * 1.9), 0.4] : t > CAE && t < 4.95 ? [4, -2] : [3.6, -1],
      gota: detiene > 0.2 ? (t * 1.5) % 1 : -1,
    }, true)
    // el cuchillo baja pegado a la carne
    const baja = (() => {
      for (const c0 of [...CORTES, TING]) if (t < c0 + 0.13) return suave(tramo(t, c0, c0 + 0.13))
      return 1
    })()
    const orilla = 4 + 17 * quedan
    const conCuchillo = 1 - tramo(t, 2.75, 2.95)
    const corta = [TX - orilla - mezcla(11, 4, baja) + 2 * vib, mezcla(286, 319, baja)]
    const apoya = [px + 23, 326]
    const alza = [px + 25, 300]
    const mD = detiene > 0.02 ? [mezcla(apoya[0], px + 30, detiene), mezcla(apoya[1], 296, detiene)] : vacio > 0.02 ? [mezcla(apoya[0], alza[0], vacio), mezcla(apoya[1], alza[1], vacio)] : conCuchillo > 0 ? [mezcla(apoya[0], corta[0], conCuchillo), mezcla(apoya[1], corta[1], conCuchillo)] : apoya
    mano(q, k + 'qd', c, 1, mD, detiene > 0.4 ? { ...PALMA, r: 20 } : vacio > 0.4 ? PALMA : PUNO, 1, JUSTO)
    pon(s('cu'), { x: mD[0], y: mD[1], r: -84 + 5 * baja, o: conCuchillo > 0.3 ? 1 : 0 })
    const barbilla = [px - 9, 314]
    const mI = detiene > 0.02 ? [mezcla(px - 22, px + 26, detiene), mezcla(326, 314, detiene)] : aburre > 0.02 ? [mezcla(px - 22, barbilla[0], aburre), mezcla(326, barbilla[1], aburre)] : vacio > 0.02 ? [mezcla(px - 22, px - 27, vacio), mezcla(326, 300, vacio)] : [px - 22, 326]
    mano(q, k + 'qi', c, -1, mI, detiene > 0.4 ? { ...PALMA, r: 20 } : vacio > 0.4 ? PALMA : PUNO, -1, JUSTO)
    // cada tajo es una rebanada que vuela a un plato
    CORTES.forEach((c0, i) => {
      const p = tramo(t, c0 + 0.06, c0 + 0.46)
      pon(s('r' + i), { x: mezcla(TX - 24, PLATOS[i % 3], p), y: mezcla(300, 312, p) - 62 * salto(p), r: -500 * p, sx: 1.15, o: p > 0 && p < 1 ? 1 : 0 })
    })
    PLATOS.forEach((x, i) => {
      const caen = [CORTES[i] + 0.46, CORTES[i + 3] + 0.46]
      const lleno = caen.some((c0) => t > c0 && t < c0 + 0.3) ? 1 : 0
      const hunde = Math.max(...caen.map((c0) => campana(t, c0 + 0.3, 0.17)))
      const sube = rebota(tramo(t, 0.05 + i * 0.08, 0.3 + i * 0.08)) * (1 - acelera(tramo(t, 3.4 + i * 0.12, 3.62 + i * 0.12)))
      const reclama = tramo(t, 2.75, 2.85) * (1 - tramo(t, 3.3, 3.4))
      ponPide(q, k + 'y' + i, x + 2 * Math.sin(t * 24 + i * 2) * reclama, 312 + 74 * (1 - sube) + 66 * hunde - 4 * Math.abs(Math.sin(t * 12 + i)) * reclama, lleno, sube > 0.01 ? 1 : 0)
    })
    pon(s('ti'), { x: TX - 3, y: 296, sx: 0.8 + 0.6 * tramo(t, TING, TING + 0.25), o: golpe(t, TING, 0.4) })
    pon(s('gr'), { x: TX, y: 322, sx: 0.9 + 0.4 * tramo(t, CAE, CAE + 0.25), sy: 0.3 + 0.1 * tramo(t, CAE, CAE + 0.25), o: golpe(t, CAE, 0.4) })
    // la piña se queda sin donde sentarse
    const v = tramo(t, TING + 0.08, 3.02)
    const rueda = acelera(tramo(t, 3.7, 4.02))
    pon(s('pi'), { x: mezcla(TX, px + 2, v) - 40 * rueda, y: mezcla(TY - 79, 281, v) - 26 * salto(v) - 5 * salto(tramo(t, 3.02, 3.2)) + 90 * rueda, r: 360 * suave(v) - 160 * rueda, sy: 1 - 0.2 * cabezazo, sx: 1 + 0.12 * cabezazo, o: t > TING + 0.08 && t < 4.02 ? 1 : 0 })
    // y no vino nadie, solo las moscas
    ;[0, 1].forEach((i) => {
      const g = t * (2.6 + i * 0.7) + i * 3
      const libre = [TX - 26 + 44 * Math.sin(g) + 6 * Math.sin(t * 17), 252 + 22 * Math.sin(g * 1.7 + 1) + 4 * Math.sin(t * 23)]
      const posa = i ? 0 : nariz
      pon(s('mo' + i), { x: mezcla(libre[0], px, posa), y: mezcla(libre[1], 298.5, posa), r: 20 * Math.sin(t * 9) * (1 - posa), sx: 1.15, o: t > 4.7 && t < 8.3 ? Math.min(1, tramo(t, 4.7, 4.9)) * (1 - tramo(t, 8.1, 8.3)) : 0 })
      pon(s('mo' + i + 'a'), { sy: posa > 0.6 ? 0.8 : 0.5 + 0.5 * Math.abs(Math.sin(t * 60 + i)) })
    })
  },
}

/** 3 · La captura, los lentes, la lupa… y su celular todavía cargando. */
export const COBRA = 258
const CAPTURAS = [
  { de: [170, 324], en: [212, 254], r: -10, codo: 1 },
  { de: [262, 176], en: [262, 236], r: 4, codo: 1, arriba: 1 },
  { de: [340, 250], en: [303, 262], r: 12, codo: -1 },
  { de: [320, 404], en: [313, 309], r: 8, codo: 1 },
]
const lupa = (n) =>
  G(
    n,
    raya([L(0, 12, 0, 27)], 'ln gordo', 0.08) +
      T(P.circ(0, 0, 13, 15), { cls: 'ln papel gordo', amp: 0.15 }) +
      G(n + 'o', T(P.circ(0, 0, 7, 11), { cls: 'ln cabello', amp: 0.15 }) + T(P.circ(-2.2, -2.4, 1.7, 6), { cls: 'papel', amp: 0.05 })) +
      T(P.suave([[-12, -5], [-6, -10], [0, -11.4], [6, -10], [12, -5], [6, -7], [0, -7.8], [-6, -7]], true), { cls: 'ln tapa', amp: 0.1, n: n + 'l' }),
  )
const transferencia = {
  cuartos: ['banqueta'],
  foco: [226, 291, 216],
  dur: 8.6,
  cartel: 4.62,
  nudo: [200, 350],
  amarre: [292, 350],
  lazo: [64, 9],
  ata: [214, 344],
  svg: (k) => alguien(k + 'b', dona) + G(k + 'gl', T([P.circ(-11.6, 0, 9.6, 11), P.circ(11.6, 0, 9.6, 11)], { cls: 'ln vidrio', amp: 0.15 }) + raya([L(-2, -1, 2, -1, 2)], 'ln', 0.05)),
  encima: (k) =>
    brazo(k + 'c0') +
    telefono(k + 'f0', captura) +
    alguien(k + 'a', deCalle(galan)) +
    [1, 2, 3].map((i) => brazo(k + 'c' + i) + telefono(k + 'f' + i, captura)).join('') +
    brazo(k + 'ad') +
    telefono(k + 'fa', captura) +
    lupa(k + 'lu') +
    brazo(k + 'bi') +
    telefono(k + 'mi', G(k + 'gi', raya([P.arco(0, 0, 4.6, 0, 250, 9)], 'ln tintero gordo', 0.05))) +
    brazo(k + 'bd') +
    duda(k + 'du'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const NACEN = [2.75, 3.1, 3.4, 3.65]
    const SE_VAN = 6.62
    const adios = (i) => tramo(t, SE_VAN + i * 0.09, SE_VAN + 0.14 + i * 0.09)
    const saca = entre(t, 5.15, 5.45, 8.35, 8.6)
    const cansa = entre(t, 6.15, 6.35, 7.0, 7.2)
    const sola = tramo(t, 7.3, 7.5)
    // el que paga: se la pone enfrente
    const muestra = suave(tramo(t, 0.05, 0.4)) * (1 - suave(tramo(t, SE_VAN, SE_VAN + 0.2)))
    const vase = tramo(t, 6.95, 7.75)
    const llega = tramo(t, 8.0, 8.55)
    const ax = t < 7.9 ? mezcla(172, 78, acelera(vase)) : mezcla(78, 172, frena(llega))
    const a = dePie(q, k + 'a', { x: ax, lado: 1, r: 3 * muestra * campana(t, 5.8, 0.5) - 4 * salto(vase), f: (t < 7.9 ? -1 : 1) * t * 14, a: 0.8 * (salto(vase) + salto(llega)) }, {
      ...vive(t, 2),
      ...cara({ g: 0.8, abre: 0.4 * entre(t, 0.4, 0.5, 0.9, 1) * Math.max(0, Math.sin(t * 18)) }),
      mira: saca > 0.5 && t < 6.6 ? [4, 1.6] : vase > 0.1 && t < 7.9 ? [-3.4, 0] : [3.8, -0.4],
      feliz: t > 6.7 && t < 7.8 ? 1 : 0,
    })
    const junta = entre(t, 5.5, 5.75, 6.5, 6.6)
    const fa = [mezcla(ax + 22, 216 + 5 * junta, muestra), mezcla(a.y - 14, 297 + 3 * junta, muestra)]
    mano(q, k + 'ad', a, 1, [fa[0] - 1, fa[1] + 9], PUNO, 1, JUSTO)
    pon(s('fa'), { x: fa[0], y: fa[1], r: 6 * muestra, sx: mezcla(0.6, 1.06, muestra), o: 1 })
    // todos los demás
    CAPTURAS.forEach(({ de, en, r, codo, arriba }, i) => {
      const p = rebota(tramo(t, NACEN[i], NACEN[i] + 0.24)) * (1 - acelera(adios(i)))
      const tiembla_ = 1.3 * Math.sin(t * 19 + i * 2) * tramo(t, 4, 4.2) * (1 - junta)
      const x = mezcla(de[0], en[0] + (COBRA - en[0]) * 0.16 * junta, p) + tiembla_
      const y = mezcla(de[1], en[1] + (296 - en[1]) * 0.12 * junta, p)
      const hay = t > NACEN[i] && t < SE_VAN + 0.14 + i * 0.09 ? 1 : 0
      const m = arriba ? [x, y - 11] : [x + (de[0] < x ? -4 : 4), y + 10]
      dobla(q, k + 'c' + i, de, m, codo, Math.max(9, Math.hypot(m[0] - de[0], m[1] - de[1]) * 0.53 + 2), 7.6, PUNO)
      verBrazo(q, k + 'c' + i, hay)
      pon(s('f' + i), { x, y, r, sx: 1.06, o: hay })
    })
    // ella: entrecierra los ojos, se pone los lentes, saca la lupa
    const lentes = suave(tramo(t, 1.05, 1.3)) * (1 - suave(tramo(t, 8.2, 8.5)))
    const lente = rebota(tramo(t, 1.95, 2.2)) * (1 - acelera(tramo(t, 5.15, 5.35)))
    // a cuál le toca la lupa: cada vez más rápido
    const PASEO = [[1.95, 4], [2.95, 0], [3.3, 1], [3.6, 2], [3.88, 3], [4.12, 4], [4.32, 1], [4.5, 2], [4.66, 0], [4.8, 3], [4.92, 4], [5.03, 1]]
    const donde = (i) => (i === 4 ? fa : CAPTURAS[i].en)
    let n = 0
    while (n < PASEO.length - 1 && t >= PASEO[n + 1][0]) n++
    const va = suave(tramo(t, PASEO[n][0], PASEO[n][0] + 0.12))
    const hacia = [0, 1].map((j) => mezcla(donde(PASEO[Math.max(0, n - 1)][1])[j], donde(PASEO[n][1])[j], va))
    const dir = [hacia[0] - COBRA, hacia[1] - 284]
    const d = Math.hypot(...dir) || 1
    const [ux, uy] = [dir[0] / d, dir[1] / d]
    const busca = lente > 0.2
    const acerca = entre(t, 0.5, 0.8, 1.7, 1.95)
    const niega = 8 * tiembla(t, 6.2, 6.6, 2.4)
    const b = busto(q, k + 'b', { x: COBRA - 7 * acerca, y: 331, r: -5 * acerca + (busca ? 3 * ux : 0) }, {
      ...vive(t, 0, mezcla(1, 0.4, entre(t, 0.55, 0.75, 1.85, 1.95)) * (1 - 0.45 * sola)),
      ...cara({ e: 0.55 * acerca + 0.5 * tramo(t, 4, 4.3) * (1 - tramo(t, 6.1, 6.3)) + 0.6 * sola, s: 0.5 * campana(t, 3.4, 0.5), p: cansa, abre: 0.25 * campana(t, 6.3, 0.2) }),
      gira: (busca ? 7 * ux : -4 * acerca) + niega + 5 * sola,
      mira: busca ? [3.8 * ux, 3.4 * uy] : saca > 0.4 && t < 6.2 ? [2.6, 3.2] : sola > 0.3 ? [2.6, 3.2] : [-3.8, 0.6],
      gota: t > 4 && t < 6.2 ? (t * 1.3) % 1 : -1,
    }, true)
    const cab = [b.x + 47.9 * Math.sin((b.r * Math.PI) / 180), b.y - 47.9 * Math.cos((b.r * Math.PI) / 180)]
    pon(s('gl'), { x: cab[0] + (busca ? 1.6 * ux : 0), y: mezcla(cab[1] - 13, cab[1] - 0.8, lentes), r: b.r * 1.4 + niega * 0.6, sx: 0.44, sy: 0.44 })
    const L_ = [cab[0] + 9 * ux, cab[1] + 6 * uy + 30 * (1 - lente)]
    pon(s('lu'), { x: L_[0], y: L_[1], r: 30, sx: 0.4 + 0.75 * lente, o: lente > 0.02 ? 1 : 0 })
    pon(s('luo'), { x: 4 * ux, y: 2 + 3.6 * uy, sx: 1 + 0.18 * campana(t, 2.4, 0.2) })
    // la mano de la lupa; al final, el «ya, ya, pásele»
    const conL = [L_[0] - 14.4, L_[1] + 25]
    const va_ = entre(t, 6.35, 6.5, 7.05, 7.25)
    const mI = va_ > 0.02 ? [mezcla(b.x - 21, b.x - 27, va_), mezcla(312, 293, va_)] : lente > 0.05 ? [mezcla(b.x - 21, conL[0], lente), mezcla(312, conL[1], lente)] : lentes > 0 && t < 1.45 ? [mezcla(b.x - 21, cab[0] - 8, salto(tramo(t, 0.95, 1.45))), mezcla(312, cab[1] + 2, salto(tramo(t, 0.95, 1.45)))] : [b.x - 21, 312]
    mano(q, k + 'bi', b, -1, mI, va_ > 0.4 ? { ...VA, r: -30 } : PUNO, -1, JUSTO)
    // su celular: sigue pensando
    const m = [mezcla(b.x + 21, b.x + 25, saca), mezcla(334, 302 - 2 * sola, saca)]
    pon(s('mi'), { x: m[0], y: m[1], r: 5, sx: 0.8 + 0.4 * saca, o: saca > 0.02 ? 1 : 0 })
    pon(s('gi'), { r: t * 260 })
    mano(q, k + 'bd', b, 1, saca > 0.02 ? [m[0] + 5, m[1] + 13] : [b.x + 21, 312], PUNO, 1, JUSTO)
    pon(s('du'), { x: cab[0] + 1, y: 246 - 3 * Math.abs(Math.sin(t * 5)), sx: 1.15 * rebota(tramo(t, 7.55, 7.8)) * (1 - tramo(t, 8.3, 8.5)), r: 6 * Math.sin(t * 4), o: t > 7.55 ? 1 : 0 })
  },
}

/** 4 · Tanto contesta que acaba hablándole a la espátula y friendo el celular. */
const TIESO = [[-12, -5.4], [0, -5.8], [12, -5.4], [13, -2.6], [12.4, 0], [8, 0.8], [4, 0.8], [0, 0.8], [-4, 0.8], [-8, 0.8], [-12.4, 0], [-13, -2.6]]
const GUANGO = [[-12, -5.4], [0, -6], [12, -5.4], [13.6, 1], [12.8, 11], [10, 20], [6.2, 22], [2, 13], [-2.6, 23], [-6.8, 28], [-11.4, 16], [-13.6, 4]]
const adentro = (pts) => pts.map(([x, y]) => [x * 0.72, -1.4 + (y + 1.4) * 0.72])
const CARNES = [404, 430, 456]
const mensajes = {
  cuartos: ['plancha'],
  foco: [446, 290, 224],
  dur: 8.6,
  cartel: 6.35,
  nudo: [440, 356],
  amarre: [336, 352],
  lazo: [86, 8.5],
  ata: [446, 352],
  svg: (k) => alguien(k + 'q', taquero),
  encima: (k) =>
    CARNES.map((_, i) => G(k + 'm' + i, T(P.suave([[-10, 0], [-10.6, -4], [-3, -7], [4, -6], [10.6, -4], [10, 0]], true), { cls: 'ln papel', amp: 0.2 }) + raya([L(-5, -4.4, -3, -1.6, 2), L(0, -5, 2, -2, 2), L(5, -4.2, 7, -1.6, 2)], 'ln tintero', 0.05))).join('') +
    [0, 1, 2].map((i) => T(D(Array.from({ length: 6 }, (_, j) => [0, -j * 9]), false), { cls: 'ln fino tenue', amp: 0.5, n: k + 'hu' + i })).join('') +
    G(k + 'de', T(D(TIESO), { cls: 'ln tapa', amp: 0.25, n: k + 'dea' }) + T(D(adentro(TIESO)), { cls: 'ln papel', amp: 0.15, n: k + 'deb' })) +
    espatula(k + 'es') +
    brazo(k + 'qi') +
    telefono(k + 'te', raya([P.circ(0, -3, 4.2, 9), L(-3, 6, 3, 6, 2)], 'ln tintero', 0.05)) +
    brazo(k + 'qd') +
    G(k + 'ri', raya([P.arco(0, 0, 13, 205, 245, 4), P.arco(0, 0, 19, 208, 242, 4), P.arco(0, 0, 13, -65, -25, 4), P.arco(0, 0, 19, -62, -28, 4)], 'ln', 0.2)) +
    alguien(k + 'c', chinos) +
    destello(k + 'cr', 20, 29, 11),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const QX = 438
    const CRUZA = 2.7
    sala.carne = 1
    sala.trompo = null
    sala.pina = 1
    sala.sol = 1.42
    const suena = entre(t, 0.62, 0.68, 0.98, 1.04)
    const otra = entre(t, 7.3, 7.36, 7.9, 7.96)
    const toma = suave(tramo(t, 1.0, 1.22))
    const cruza = suave(tramo(t, CRUZA, CRUZA + 0.24))
    const habla = tramo(t, 1.3, 1.4) * (1 - tramo(t, 4.55, 4.7))
    const mira = entre(t, 4.72, 4.92, 5.3, 5.45) // «¿bueno?», se le queda viendo a la espátula
    const baja = suave(tramo(t, 5.45, 5.72)) // va por el celular
    const alza = suave(tramo(t, 5.85, 6.2))
    const oido = suave(tramo(t, 6.75, 7.05))
    const fin = tramo(t, 8.15, 8.5)
    const boca = Math.max(0, Math.sin(t * 17) * Math.sin(t * 5.3 + 1))
    const quema = tramo(t, 1.6, 3.4) * (1 - fin)
    const susto = campana(t, 5.5, 0.3)
    const c = busto(q, k + 'q', { x: QX, y: 345, r: 2.4 * Math.sin(t * 5) * habla }, {
      ...vive(t, 0, 1 + 0.3 * susto),
      ...cara({ g: 0.8 * (1 - tramo(t, 1.5, 2)) + 0.7 * oido, e: 0.35 * habla * tramo(t, 2, 2.5), s: 0.9 * susto, p: 0.7 * entre(t, 5.7, 5.9, 6.7, 6.9) + 0.25 * oido, abre: 0.75 * boca * habla + 0.3 * boca * tramo(t, 7.05, 7.2) }),
      gira: 5 * toma * (1 - cruza) - 6 * cruza * (1 - mira) * (1 - tramo(t, 5.3, 5.5)) + 3 * Math.sin(t * 6) * habla - 7 * oido,
      mira: t < 0.62 ? [-2.6, 3] : t < 1.1 ? [4, 1.4] : t < CRUZA ? [Math.sin(t * 6) > 0 ? -2.6 : 3, 2.8] : mira > 0.3 ? [-3.8, 1] : t > 5.3 && t < 6.2 ? [1.6, 3.6] : alza > 0.5 && t < 6.8 ? [-3, 1.4] : t < 5 ? [2, 3] : [-0.6, 0],
      gota: quema > 0.6 && t < 5.2 ? (t * 1.4) % 1 : -1,
    }, true)
    // la mano de la espátula (la izquierda del cuadro): la voltea, se la lleva a la oreja, recoge el celular
    const volteo = salto(tramo((t * 1.9) % 1, 0.2, 0.62)) * (1 - cruza)
    const enPlancha = [QX - 27 + 6 * Math.sin(t * 5), 303 - 5 * volteo]
    const enOreja = [QX - 23, 316]
    const enCara = [QX - 25, 318]
    const debajo = [QX - 6, 306]
    const colgado = [QX - 36, 296]
    const junto = [QX - 33, 312]
    const rE = ruta(t, [[0, 196], [CRUZA, 196], [CRUZA + 0.24, 12], [4.72, 12], [4.92, -4], [5.45, -4], [5.72, 128], [5.85, 128], [6.2, 40], [6.75, 40], [7.05, 14], [8.15, 14], [8.5, 196]])
    const pE = t < 4.7 ? [0, 1].map((j) => mezcla(enPlancha[j], enOreja[j], cruza)) : ruta(t, [[4.72, enOreja], [4.92, enCara], [5.45, enCara], [5.72, debajo], [5.85, debajo], [6.2, colgado], [6.75, colgado], [7.05, junto], [8.15, junto], [8.5, enPlancha]])
    pon(s('es'), { x: pE[0], y: pE[1], r: rE - 14 * volteo })
    mano(q, k + 'qi', c, -1, pE, PUNO, -1, JUSTO)
    // la del celular: a la oreja, y luego a voltear carne con él
    const enMesa = [498, 315]
    const orejaD = [QX + 21, 299]
    const friendo = [QX + 16 + 5 * Math.sin(t * 6), 316 - 4 * salto(tramo((t * 1.7) % 1, 0.3, 0.7))]
    const suelta = suave(tramo(t, 4.5, 4.7))
    const pT = cruza > 0 ? [0, 1].map((j) => mezcla(orejaD[j], friendo[j], cruza)) : [0, 1].map((j) => mezcla(enMesa[j], orejaD[j], toma))
    pon(s('te'), { x: pT[0], y: pT[1], r: (cruza > 0 ? mezcla(10, 84, cruza) : mezcla(-7, 10, toma)) + 5 * Math.sin(t * 70) * suena, sx: 1, sy: cruza > 0 ? mezcla(1, 0.92, cruza) : 1, o: t < 3.5 ? 1 : 0 })
    const reposo = [QX + 23, 326]
    const mT = toma <= 0 && t < 1 ? [mezcla(reposo[0], enMesa[0], suave(tramo(t, 0.75, 0.98))), mezcla(reposo[1], enMesa[1] + 8, suave(tramo(t, 0.75, 0.98)))] : suelta > 0 ? [mezcla(friendo[0] + 7, reposo[0], suelta), mezcla(friendo[1] - 5, reposo[1], suelta)] : [pT[0] + mezcla(3, 7, cruza), pT[1] + mezcla(8, -5, cruza)]
    mano(q, k + 'qd', c, 1, mT, PUNO, 1, JUSTO)
    // el celular se derrite, como reloj de Dalí
    const derrite = t < 5.8 ? 0.94 * suave(tramo(t, 3.5, 5.2)) : 1
    const pD = t < 5.72 ? [QX + 16, 324] : t < 5.85 ? [QX + 16, 323] : [pE[0] + 26 * Math.sin((rE * Math.PI) / 180) + 3, pE[1] - 26 * Math.cos((rE * Math.PI) / 180) - 1]
    const estira = 1 + 0.35 * campana(t, 6.2, 0.35) + 0.05 * Math.sin(t * 6) * alza
    const pts = TIESO.map((p, i) => [mezcla(p[0], GUANGO[i][0], derrite), mezcla(p[1], GUANGO[i][1], derrite) * (p[1] < -4 ? 1 : estira) + (i > 4 && i < 11 ? 1.6 * Math.sin(t * 5 + i) * derrite : 0)])
    forma(s('dea'), pts)
    forma(s('deb'), adentro(pts))
    pon(s('de'), { x: pD[0] + 2.4 * Math.sin(t * 80) * otra, y: pD[1], r: 5 * Math.sin(t * 5) * alza, o: t >= 3.5 && t < 8.35 ? 1 - tramo(t, 8.2, 8.35) : 0 })
    // lo que está en la plancha
    CARNES.forEach((x, i) => {
      const brinca = t < CRUZA ? salto(tramo((t * 1.9 - i * 0.33 + 1) % 1, 0.3, 0.62)) * (i === 0 ? 1 : 0.25) : t < 4.4 && i > 0 ? 0.6 * salto(tramo((t * 1.7) % 1, 0.4, 0.8)) : 0
      pon(s('m' + i), { x, y: 323 - 20 * brinca, r: 200 * brinca * (i ? 0.2 : 1), sx: 1 - 0.18 * quema })
      const fuerza = 0.35 + 0.65 * quema
      forma(s('hu' + i), Array.from({ length: 6 }, (_, j) => [x + (2 + 5 * fuerza) * Math.sin(j * 1.1 - t * 4 + i * 2) * (j / 5), 316 - j * (5 + 7.4 * fuerza)]))
      ve(s('hu' + i), 0.25 + 0.6 * fuerza)
    })
    const donde = t < 2 ? enMesa : [pD[0], pD[1] + 6]
    pon(s('ri'), { x: donde[0], y: donde[1], sx: 0.95 + 0.12 * Math.sin(t * 40), o: Math.max(suena, otra) })
    pon(s('cr'), { x: QX, y: 306, sx: 0.8 + 0.7 * tramo(t, CRUZA, CRUZA + 0.24), o: golpe(t, CRUZA + 0.02, 0.3) })
    // el que está esperando lo ve todo
    const raro = tramo(t, 2.95, 3.15) * (1 - fin)
    busto(q, k + 'c', { x: 376, y: 402 + 5 * tramo(t, 6.9, 7.5) * (1 - fin), r: 3 }, { ...vive(t, 3, 1 + 0.3 * raro), ...cara({ g: 0.6 * (1 - tramo(t, 1.4, 1.8)), e: 0.4 * entre(t, 1.6, 2, 2.8, 2.95), s: 0.7 * raro, abre: 0.3 * campana(t, 3.1, 0.3) + 0.35 * campana(t, 6.3, 0.5) }), mira: t > 5.3 ? [3.6, -3] : t > 2.95 ? [Math.sin(t * 3.4) > 0 ? 2.4 : 4, -2.8] : [3.4, -3], gira: 4, brazo: 0 })
  },
}

/** 5 · Se comió una torre de tacos. «¿Cuántos fueron?» «Tres.» */
export const TORRE = 12
export const COME = [98, 146] // el que come y la altura de la mesa
const cuantos = {
  cuartos: ['azotea'],
  foco: [152, 101, 232],
  dur: 8.6,
  cartel: 5.05,
  nudo: [128, 160],
  amarre: [232, 178],
  lazo: [66, 9],
  ata: [118, 158],
  svg: (k) => Array.from({ length: TORRE }, (_, i) => platito(k + 'p' + i, 12.5)).join('') + alguien(k + 'a', calvo) + brazo(k + 'ai') + taco(k + 'ta') + brazo(k + 'ad') + destello(k + 'tr', 12, 24, 9),
  encima: (k) =>
    brazo(k + 'wd', 0.38) +
    alguien(k + 'w', parado(dona), S) +
    G(k + 'no', comanda(k + 'nh')) +
    brazo(k + 'wi', 0.38) +
    duda(k + 'du') +
    ['ru', 'rv'].map((n) => G(k + n, T(P.circ(0, 0, 9, 13), { cls: 'ln tapa', amp: 0.12 }) + raya([P.circ(0, 0, 5.4, 10), L(0, -7.6, 0, -6.6, 2)], 'ln fino', 0.08))).join('') +
    G(k + 'nt', raya([L(3, 0, 3, -11), P.suave([[3, -11], [6, -9], [8, -10]])], 'ln', 0.1) + T(P.elipse(0, 0, 3.2, 2.4, 8), { cls: 'lleno', amp: 0.08 })),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [X, Y] = COME
    const CADA = 0.235
    const come = 1 - tramo(t, 3.0, 3.15)
    const ESCONDE = 4.08
    const cae = acelera(tramo(t, ESCONDE, ESCONDE + 0.16))
    const fin = tramo(t, 8.2, 8.5)
    // la torre
    for (let i = 0; i < TORRE; i++) {
      const p = tramo(t, 0.12 + i * CADA, 0.3 + i * CADA)
      const mece = i * 0.42 * Math.sin(t * 5 - i * 0.18) * (1 - cae)
      pon(s('p' + i), { x: 146 + mece + 16 * cae, y: mezcla(Y, 185, cae) - i * 3.7 * (1 - 0.1 * cae) - 22 * (1 - acelera(p)), r: mece * 0.6, o: p > 0 ? 1 - fin : 0 })
    }
    pon(s('tr'), { x: 162, y: 182, sx: 1, sy: 0.4, o: golpe(t, ESCONDE + 0.16, 0.35) })
    // el que come: rápido, rapidísimo, y luego se hace el que la Virgen le habla
    const mord = Math.abs(Math.sin((t * Math.PI) / CADA / 1)) * come
    const llena = entre(t, 3.05, 3.2, 3.6, 3.75)
    const ve_ = entre(t, 3.75, 3.86, 4.0, 4.1)
    const silba = entre(t, 4.3, 4.42, 4.75, 4.85)
    const dice = suave(tramo(t, 4.85, 5.05)) * (1 - suave(tramo(t, 8.0, 8.25)))
    const ay = Math.max(entre(t, 5.3, 5.42, 6.05, 6.2), entre(t, 6.62, 6.72, 7.2, 7.32)) // ahí va uno; ahí va otro
    const cinco = suave(tramo(t, 7.3, 7.48)) * (1 - suave(tramo(t, 8.0, 8.25)))
    const a = busto(q, k + 'a', { x: X - 3 * llena, y: 163 - 1.6 * mord - 2 * campana(t, 6.4, 0.14) - 2 * campana(t, 7.46, 0.14), r: -3 * llena }, {
      ...vive(t, 1),
      ...cara({ g: 0.8 * come + llena + 0.9 * dice * (1 - ay), s: 0.8 * ve_ + 0.9 * ay, abre: 0.75 * mord * come + 0.35 * campana(t, 3.2, 0.14) + 0.25 * campana(t, 6.42, 0.14) + 0.3 * campana(t, 7.48, 0.16) }),
      ...(silba > 0.4 ? { boca: [0, -0.2, 0.22] } : {}),
      gira: 4 * mord - 7 * silba + 5 * ay,
      mira: come > 0.5 ? [1, 2.8] : ve_ > 0.4 ? (t < 3.92 ? [4, 1] : [4, -1.4]) : silba > 0.4 ? [-3, -3.4] : ay > 0.4 ? [3.8, 3] : t > 3.5 ? [3.6, -0.6] : [0, 0],
      feliz: llena > 0.5 || (come > 0.5 && t % 0.94 < 0.3) ? 1 : 0,
      gota: ay > 0.3 ? (t * 1.4) % 1 : -1,
    }, true)
    const boca_ = [X + 2, 163 - 34]
    const enMesa = [X - 14, 140]
    const tac = [mezcla(enMesa[0], boca_[0], mord), mezcla(enMesa[1], boca_[1], mord)]
    pon(s('ta'), { x: tac[0], y: tac[1], r: -20 * mord, sx: 0.8, o: come > 0.5 ? 1 : 0 })
    // «tres»… «cuatro»… «cinco»
    const cuenta = campana(t, 6.42, 0.16) + campana(t, 7.46, 0.16)
    const tres = [X - 28, 116 + 1.4 * Math.sin(t * 5) - 5 * cuenta]
    const mI = dice > 0 ? [mezcla(X - 21, tres[0], dice), mezcla(143, tres[1], dice)] : [mezcla(X - 21, tac[0] - 6, come), mezcla(143, tac[1] + 3, come)]
    mano(q, k + 'ai', a, -1, mI, dice > 0.5 ? { i: 1, m: 1, a: 1, g: tramo(t, 6.36, 6.5), abre: 0.6 } : PUNO, -1, JUSTO)
    // de un manotazo, la torre para abajo
    const manotazo = entre(t, 3.96, 4.08, 4.24, 4.4)
    const mD = manotazo > 0.02 ? [mezcla(X + 21, 146 + 14 * cae, manotazo), mezcla(143, mezcla(112, 140, cae), manotazo)] : cinco > 0 ? [mezcla(X + 21, X + 28, cinco), mezcla(143, 117 - 1.4 * Math.sin(t * 5), cinco)] : [mezcla(X + 21, tac[0] + 8, come), mezcla(143, tac[1] + 3, come)]
    mano(q, k + 'ad', a, 1, mD, cinco > 0.4 ? SENALA : PUNO, 1, JUSTO)
    pon(s('nt'), { x: X - 20 - 16 * tramo(t, 4.35, 4.85), y: 108 - 20 * tramo(t, 4.35, 4.85), r: -10 + 14 * Math.sin(t * 8), o: silba })
    // los platos que lo delatan: salen rodando y se quedan bailando hasta caer
    const rueda = (n, t0, hasta, dura) => {
      const p = tramo(t, t0, t0 + dura)
      const x = mezcla(150, hasta, frena(p))
      const cayendo = tramo(t, t0 + dura, t0 + dura + 0.5)
      const canto = 1 - rebota(cayendo) * 0.74 + 0.16 * Math.sin(cayendo * 30) * (1 - cayendo) * (cayendo > 0 ? 1 : 0)
      pon(s(n), { x, y: mezcla(177, 183.6, suave(cayendo)), r: cayendo > 0 ? 0 : ((x - 150) / 9) * 57.3, sy: canto, sx: 1 + 0.2 * suave(cayendo), o: t > t0 ? 1 - fin : 0 })
      return x
    }
    const r1 = rueda('ru', 5.3, 190, 0.6)
    const r2 = rueda('rv', 6.62, 247, 0.64)
    // la doña
    const viene = tramo(t, 3.2, 3.72)
    const seVa = tramo(t, 7.95, 8.5)
    const wx = t < 7.9 ? mezcla(330, 216, frena(viene)) : mezcla(216, 330, acelera(seVa))
    const anda = salto(viene) + salto(seVa)
    const sigue = Math.max(entre(t, 5.36, 5.5, 6.2, 6.32), entre(t, 6.66, 6.8, 7.3, 7.42))
    const ceja = Math.max(entre(t, 6.34, 6.44, 6.62, 6.72), entre(t, 7.42, 7.52, 7.94, 8.0))
    const w = dePie(q, k + 'w', { x: wx, piso: 186, s: S, lado: -1, r: -3 * salto(viene) + 3 * salto(seVa), f: t * 15 * (t < 7.9 ? 1 : -1), a: 0.8 * anda, o: t > 3.2 ? 1 : 0 }, {
      ...vive(t, 2),
      ...cara({ g: 0.6 * (1 - tramo(t, 5.4, 5.6)), s: 0.5 * sigue, abre: 0.4 * entre(t, 3.76, 3.8, 4.0, 4.05) }),
      ...(ceja > 0.2 ? { cejas: [2, 6, -8, -9], boca: [0, -0.4, 0] } : {}),
      // va volteada (lado −1): a su derecha es la izquierda del cuadro
      mira: sigue > 0.3 ? [lim((wx - (t < 6.5 ? r1 : r2)) / 7, 4), 3.4] : t > 7.7 && t < 8 ? [0, 0] : [3.8, 0.4],
      gira: 6 * sigue * (t < 6.5 ? 1 : -1) + 5 * ceja,
    })
    const nota = [w.x - 16, w.y - 20]
    pon(s('no'), { x: nota[0], y: nota[1] - 6, r: 8, sx: 0.95, o: t > 3.2 ? 1 : 0 })
    mano(q, k + 'wd', w, -1, [nota[0] - 3, nota[1] + 10], PUNO, -1, JUSTO)
    // la otra mano se le va a la cintura
    const enCintura = tramo(t, 6.34, 6.5)
    mano(q, k + 'wi', w, 1, [mezcla(w.x + 17, w.x + 11, enCintura), mezcla(w.y - 6, w.y - 3, enCintura)], PUNO, 1, JUSTO)
    if (t < 3.2) (verBrazo(q, k + 'wd', 0), verBrazo(q, k + 'wi', 0))
    pon(s('du'), { x: w.x - 2, y: 60 - 2 * Math.abs(Math.sin(t * 6)), sx: 1.3 * rebota(tramo(t, 3.74, 3.95)) * (1 - tramo(t, 4.7, 4.85)), o: t > 3.74 && t < 4.85 ? 1 : 0 })
  },
}

/** 6 · Todo sube menos el letrero, y él ahí, agarrado. */
export const LETRERO = [402, 186]
const NUDOS = [[-15, -17], [1, -25], [16, -16]]
const sube = {
  cuartos: ['cuentas'],
  foco: [456, 96, 218],
  dur: 8.6,
  cartel: 4.35,
  nudo: [446, 170],
  amarre: [340, 178],
  lazo: [62, 8.5],
  ata: [440, 168],
  svg: (k) =>
    letrero(k + 'le') +
    [0, 1, 2].map((i) => T(D([[0, 0], [0, -6], [0, -12], [0, -18]], false), { cls: 'ln fino', amp: 0.2, n: k + 'hi' + i })).join('') +
    globos.map((g, i) => g(k + 'gb' + i)).join('') +
    brazo(k + 'ad', 0.38) +
    alguien(k + 'a', parado(taquero), S) +
    brazo(k + 'ai', 0.38) +
    [0, 1, 2, 3].map((i) => moneda(k + 'mo' + i, 4.6)).join('') +
    [0, 1, 2].map((i) => destello(k + 'gr' + i, 5, 10, 6)).join('') +
    destello(k + 'pu', 16, 27, 11) +
    destello(k + 'ta', 8, 17, 9),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const SUELTA = 5.12
    const TECHO = SUELTA + 0.12
    ponPrecio(q, k + 'le', '$20')
    const POP = 6.95
    const PISO = 7.42
    pon(s('le'), { x: LETRERO[0], y: LETRERO[1], r: 1.4 * Math.sin(t * 24) * tramo(t, 3, 4.6) * (1 - tramo(t, SUELTA, SUELTA + 0.1)) + 3 * Math.sin((t - SUELTA) * 30) * golpe(t, SUELTA, 0.6) })
    // cada cosa que sube lo jala más
    const infla = [0.62, 1.12, 1.62].map((c) => rebota(tramo(t, c, c + 0.3)))
    const mas = suave(tramo(t, 2.4, 4.4))
    const pop = t > POP ? 1 : 0
    const desinfla = suave(tramo(t, POP + 0.1, 7.9))
    const jalon = infla[0] * 3 + infla[1] * 5 + infla[2] * 9 + 24 * mas
    const vuelo = t < SUELTA ? jalon + 1.4 * Math.sin(t * 9) * mas : t < TECHO ? mezcla(41, 62, tramo(t, SUELTA, TECHO)) : t < PISO - 0.26 ? 44 + 18 * Math.exp(-8 * (t - TECHO)) * Math.cos(11 * (t - TECHO)) + 1.6 * Math.sin(t * 2.6) : 44 * (1 - acelera(tramo(t, PISO - 0.26, PISO)))
    const agarrado = t < SUELTA ? 1 : 0
    const cuelga = t >= SUELTA && t < PISO
    const inclina = agarrado * (26 * mas + 2 * infla[2])
    const estira = 1 + 0.17 * mas * agarrado - 0.1 * golpe(t, SUELTA + 0.12, 0.2) - 0.14 * golpe(t, PISO, 0.24)
    const x = 446 + 12 * mas * agarrado + (cuelga ? 14 : 0) * (1 - tramo(t, PISO - 0.26, PISO)) + (t > SUELTA ? 0 : 0)
    const susto = golpe(t, SUELTA, 0.9)
    const a = dePie(q, k + 'a', { x, piso: 186, s: S, r: inclina + (cuelga ? 4 * Math.sin(t * 3) : 0), sube: vuelo, f: t * 8, a: 0.42 * Math.min(1, vuelo / 24) * (agarrado || cuelga ? 1 : 0) }, {
      ...vive(t, 0, 1 + 0.25 * susto),
      ...cara({ g: 1 - tramo(t, 0.62, 0.8), s: 0.4 * (campana(t, 0.8, 0.2) + campana(t, 1.3, 0.2) + campana(t, 1.8, 0.2)) + susto, e: 0.8 * mas * agarrado, p: cuelga ? 0.9 * tramo(t, 5.9, 6.1) : 0.5 * tramo(t, PISO, 7.6), abre: 0.4 * susto + 0.25 * mas * agarrado }),
      gira: -inclina * 0.6 + (cuelga ? -8 * tramo(t, 5.9, 6.1) : 0),
      mira: t < 0.62 ? [-3.4, 1] : agarrado ? (t % 1.1 < 0.6 && mas > 0.1 ? [-3.8, 2.4] : [3.4, -3.6]) : cuelga ? [-3.4, 3.8] : [-2, 2],
      gota: mas > 0.3 && agarrado ? (t * 1.6) % 1 : -1,
    })
    pon(s('aW'), { x: a.x, y: a.y, sx: 2 - estira, sy: estira, r: a.r, o: 1 })
    const hombros = { ...a, y: a.y - 47 * S * (estira - 1) }
    // de una mano, el letrero
    const vuelve = suave(tramo(t, 7.6, 7.9))
    const orilla = [LETRERO[0] + 25, 128]
    const colgando = [a.x - 18, a.y - 2 + 2 * Math.sin(t * 4)]
    mano(q, k + 'ai', hombros, -1, agarrado ? orilla : [mezcla(colgando[0], orilla[0], vuelve), mezcla(colgando[1], orilla[1], vuelve)], PUNO, 1, JUSTO)
    // y de la otra, lo que sube
    const alto = agarrado ? Math.min(1, vuelo / 30) : cuelga ? 1 : 1 - suave(tramo(t, PISO, PISO + 0.3))
    const m = [a.x + mezcla(21, 17 + 8 * mas, alto), a.y - mezcla(8, 60, alto) * (agarrado ? 1 : 0.96)]
    mano(q, k + 'ad', hombros, 1, m, PUNO, 1, JUSTO)
    const techo = 1.5
    NUDOS.forEach(([dx, dy], i) => {
      const lleno = mezcla(0.42, 1, infla[i]) * (1 + 0.34 * mas) * mezcla(1, 0.42, desinfla)
      const quien = i === 1 && pop ? 0 : 1
      const mece = 2.4 * Math.sin(t * 2.3 + i * 2)
      const abre = mezcla(0.6, 1.25, infla[i]) * (cuelga ? 1.12 : 1)
      const gx = m[0] + dx * abre * (1 + 0.3 * mas) + mece
      const gy = Math.max(techo + 25 * lleno, m[1] + dy * mezcla(0.35, 1, infla[i]) + mezcla(0, 24, desinfla) * (1 - tramo(t, 8.1, 8.5)))
      const topa = Math.max(0, techo + 25 * lleno + 1 - (m[1] + dy))
      pon(s('gb' + i), { x: gx, y: gy, r: dx * 0.7 + mece * 2, sx: lleno * (1 + 0.012 * Math.min(12, topa)), sy: lleno * (1 - 0.014 * Math.min(12, topa)), o: quien * (i === 1 ? 1 : 1) + (i === 1 && t > 8.2 ? tramo(t, 8.2, 8.5) : 0) })
      forma(s('hi' + i), Array.from({ length: 4 }, (_, j) => [mezcla(m[0], gx, j / 3) + Math.sin(j * 2 + t * 5) * (j % 3 ? 0.8 : 0), mezcla(m[1] - 3, gy + 1, j / 3)]))
      ve(s('hi' + i), i === 1 && pop ? tramo(t, 8.2, 8.5) : 1)
    })
    // se le va saliendo el dinero
    ;[2.55, 3.05, 3.5, 6.1].forEach((c, i) => {
      const y0 = i < 3 ? 134 - 6 * i : 116
      const p = tramo(t, c, c + 0.34)
      const bota = tramo(t, c + 0.34, c + 0.62)
      const rueda = tramo(t, c + 0.34, c + 1.1)
      pon(s('mo' + i), { x: (i < 3 ? 462 + 4 * i : 474) + 30 * frena(rueda) * (i % 2 ? -0.5 : 1), y: mezcla(y0, 181.4, acelera(p)) - 12 * salto(bota), r: 300 * p + 400 * frena(rueda), o: p > 0 ? 1 - tramo(t, c + 1.5, c + 1.8) : 0 })
    })
    // se le sueltan los dedos, uno por uno
    ;[4.3, 4.62, 4.9].forEach((c, i) => pon(s('gr' + i), { x: orilla[0] + 4, y: orilla[1] - 5 + i * 5, sx: 0.8 + 0.5 * tramo(t, c, c + 0.2), o: golpe(t, c, 0.26) }))
    pon(s('pu'), { x: a.x + 18, y: 4, sx: 1.2 + 0.6 * tramo(t, TECHO, TECHO + 0.23), sy: 0.6, o: golpe(t, TECHO, 0.42) })
    pon(s('ta'), { x: m[0] + 2, y: 22, sx: 0.8 + 0.8 * tramo(t, POP, POP + 0.2), o: golpe(t, POP, 0.34) })
  },
}

export const ESCENAS = {
  'fila-hora-fuerte': fila,
  'carne-sobra-o-falta': carne,
  'transferencia-sin-confirmar': transferencia,
  'pedidos-por-mensaje': mensajes,
  'cuantos-fueron': cuantos,
  'sube-la-carne': sube,
}
/** Una noche cualquiera. */
export const DIA = { azotea: 'cuantos-fueron', cuentas: 'sube-la-carne', banqueta: 'fila-hora-fuerte', plancha: 'carne-sobra-o-falta' }
export const CABEZAS = [[182, 268], [143, 268], [104, 268], [252, 262], [98, 92], [446, 72], [452, 272]]

// ═══════════════ La fachada: una cortina de negocio ═══════════════

export const CORTINA = true
/** Media cortina: lámina de arriba a abajo y, pintado, un trompo contento. Las dos mitades se ven como una sola. */
export function fachada(lado) {
  const X = (x) => (lado < 0 ? x : 600 - x)
  const linea = (x1, y1, x2, y2, n) => L(X(x1), y1, X(x2), y2, n)
  const de = (pts) => pts.map(([x, y]) => [X(x), y])
  // media silueta, del centro de arriba al centro de abajo
  const cuerpo = [[300, 118], [262, 116], [222, 120], [214, 134], [224, 146], [212, 158], [226, 172], [222, 186], [236, 200], [234, 214], [248, 228], [248, 242], [262, 256], [264, 268], [280, 276], [300, 277]]
  const pinita = [[300, 60], [280, 63], [268, 78], [266, 96], [272, 112], [300, 118]]
  return (
    T(P.poli([[X(-8), -8], [X(301), -8], [X(301), 388], [X(-8), 388]], true), { cls: 'tapa', amp: 0 }) +
    raya([linea(-8, -8, 300, -8), linea(-8, -8, -8, 388)], 'ln gordo', 0.25) +
    // la lámina
    raya(Array.from({ length: 26 }, (_, i) => linea(12, 10 + i * 13.4, 300, 10 + i * 13.4, 6)), 'ln fino tenue', 0.25) +
    raya([linea(12, -8, 12, 388), linea(-1, -8, -1, 388)], 'ln', 0.2) +
    // el trompo pintado
    T(P.suave(de([[300, 40], [292, 20], [286, 44], [272, 30], [280, 56], [300, 62]]), true), { cls: 'tapa', amp: 0.2 }) +
    raya([P.suave(de([[300, 18], [293, 34], [290, 58]])), P.suave(de([[290, 58], [282, 40], [268, 30], [274, 48], [284, 62]])), P.suave(de([[281, 62], [268, 52], [256, 52], [266, 62], [276, 68]]))], 'ln', 0.25) +
    T(P.suave(de([...pinita, [300, 60]]), true), { cls: 'tapa', amp: 0.2 }) +
    T(P.suave(de(pinita)), { cls: 'ln', amp: 0.25 }) +
    raya([linea(272, 74, 300, 106), linea(286, 62, 300, 78), linea(267, 94, 286, 116), linea(270, 106, 300, 74), linea(268, 88, 292, 61), linea(284, 116, 300, 100)], 'ln fino tenue') +
    T(P.suave(de([...cuerpo, [300, 118]]), true), { cls: 'tapa', amp: 0.2 }) +
    T(P.suave(de([...cuerpo, [300, 118]]), true), { cls: 'blq', amp: 0.3 }) +
    T(P.suave(de(cuerpo)), { cls: 'ln gordo', amp: 0.3 }) +
    // su cara
    T(P.elipse(X(277), 168, 5, 7.4, 10), { cls: 'lleno', amp: 0.2 }) +
    raya([P.suave(de([[266, 152], [276, 147], [286, 151]]))], 'ln', 0.2) +
    T(P.suave(de([[300, 186], [288, 182], [270, 188], [262, 182], [268, 197], [286, 197], [300, 191]]), true), { cls: 'lleno', amp: 0.2 }) +
    raya([P.suave(de([[272, 204], [284, 214], [300, 217]]))], 'ln', 0.2) +
    // el fierro y la base
    raya([linea(296, 277, 296, 300), linea(262, 300, 300, 300)], 'ln', 0.15) +
    // la barra de abajo, la jaladera y el candado
    T(P.poli([[X(12), 358], [X(301), 358], [X(301), 382], [X(12), 382]], true), { cls: 'tapa', amp: 0.1 }) +
    raya([linea(12, 358, 300, 358), linea(12, 382, 300, 382)], 'ln', 0.2) +
    raya([P.suave(de([[150, 366], [150, 374], [176, 374], [176, 366]]))], 'ln', 0.15) +
    T(P.poli([[X(286), 330], [X(301), 330], [X(301), 354], [X(286), 354]], true), { cls: 'tapa', amp: 0.1 }) +
    raya([P.suave(de([[291, 330], [291, 320], [300, 316]])), P.poli(de([[300, 330], [286, 330], [286, 354], [300, 354]]))], 'ln', 0.15)
  )
}
export { RESUELTAS } from './local-taqueria-resuelto.js'
