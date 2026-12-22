import Trazo from '../core/trazo-vivo.js'
import { icoNicho } from '../icons/render.js'
import { barbero, doctora, dueno, recepcionista, tendera } from './cortos-giro.js'
import { coletas, jefa, lentes, mandil } from './local-gente.js'
import { BIGOTE, L, caja, fino, mesa, pelo, raya } from './local-piezas.js'
import { gente } from './reparto-trazo.js'

// Lo que hace distinto a cada giro que comparte escenas (local-negocio.js): quién atiende, qué
// vende, en qué se sienta su cliente, qué hay en su bodega y cómo es su fachada. Con esto una
// misma historia («se acabó y nadie avisó») pasa en una ferretería, en una estética o en una
// veterinaria y se ve de ahí.

const { P, T, G } = Trazo

/** Algo quieto, dibujado alrededor de (0, 0) y puesto en su lugar. */
export const en = (x, y, dentro, s = 1) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${dentro}</g>`
const papel = (f, amp = 0.12) => T(f, { cls: 'ln papel', amp })
const tapa = (f, amp = 0.15) => T(f, { cls: 'ln tapa', amp })
const tinta = (f) => T(f, { cls: 'ln tintero', amp: 0.07 })
/** Una patita: la palma y tres dedos. */
const huella = (x, y, e = 1) => [P.circ(x, y, 2.7 * e, 8), P.circ(x - 3.3 * e, y - 3.4 * e, 1.2 * e, 6), P.circ(x, y - 4.6 * e, 1.2 * e, 6), P.circ(x + 3.3 * e, y - 3.4 * e, 1.2 * e, 6)]
const cruz = (x, y, e) => [L(x, y - e, x, y + e, 2), L(x - e, y, x + e, y, 2)]

// ═══════════════ Quién atiende ═══════════════

const bata = fino([P.poli([[137, 146], [146, 176], [150, 161]]), P.poli([[163, 146], [154, 176], [150, 161]]), L(150, 176, 150, 212, 4)])
/** De gorra de papel, bigote y mandil. */
const carnicero = (k) =>
  gente(k, {
    pelo:
      pelo([[115, 106], [111, 94], [117, 83], [121, 94], [120, 107]]) +
      pelo([[185, 106], [189, 94], [183, 83], [179, 94], [180, 107]]) +
      T(P.poli([[112, 87], [121, 57], [182, 51], [188, 85]], true), { cls: 'ln papel', amp: 0.35 }) +
      T(P.poli([[115, 78], [187, 74]]), { cls: 'ln fino tintero', amp: 0.2 }) +
      T(BIGOTE, { cls: 'ln fino cabello', amp: 0.2 }),
    pecho: mandil,
    ropa: 'tapa',
  })
/** Con su espejo en la frente y el cubrebocas colgado. */
const dentista = (k) =>
  gente(k, {
    pelo:
      pelo([[114, 100], [112, 79], [123, 63], [141, 55], [160, 55], [178, 63], [188, 79], [186, 100], [180, 85], [165, 75], [150, 73.5], [135, 75], [120, 85]]) +
      T(P.arco(150, 100, 40, 208, 332, 9), { cls: 'ln rizo', amp: 0.2 }) +
      T(P.circ(150, 61, 11, 12), { cls: 'ln papel', amp: 0.15 }) +
      T(P.circ(150, 61, 3.4, 7), { cls: 'ln tintero', amp: 0.08 }),
    pecho: bata + T(P.suave([[131, 149], [150, 153], [169, 149], [166, 165], [150, 171], [134, 165]], true), { cls: 'ln fino papel', amp: 0.2 }),
    ropa: 'tapa',
  })
/** La que lleva el evento: chongo bajo y diadema con micrófono. */
const organizadora = (k) =>
  gente(k, {
    pelo:
      T(P.circ(187, 122, 13, 10), { cls: 'ln cabello', amp: 0.4 }) +
      pelo([[115, 102], [112, 80], [122, 63], [140, 55], [160, 55], [178, 63], [188, 80], [186, 104], [180, 88], [160, 76], [140, 72], [124, 84]]) +
      T(P.arco(150, 98, 43, 190, 350, 11), { cls: 'ln', amp: 0.2 }) +
      T(P.rect(101, 90, 13, 24, 5), { cls: 'ln tapa', amp: 0.2 }) +
      raya([P.suave([[107, 113], [113, 128], [130, 129]])], 'ln', 0.2) +
      T(P.circ(131, 128, 3, 7), { cls: 'lleno', amp: 0.1 }),
    pecho: fino([P.poli([[137, 146], [144, 180], [150, 162]]), P.poli([[163, 146], [156, 180], [150, 162]])]),
    ropa: 'blq',
  })
/** Melena corta con fleco, lentes, bata y su cruz. */
const boticaria = (k) =>
  gente(k, {
    pelo: pelo([[112, 124], [107, 100], [112, 76], [128, 59], [150, 54], [172, 59], [188, 76], [193, 100], [188, 124], [179, 122], [182, 98], [170, 86], [150, 84], [130, 86], [118, 98], [121, 122]]) + lentes(8.8),
    pecho: bata + T(P.rect(158, 170, 17, 17, 1.5), { cls: 'ln fino papel', amp: 0.2 }) + T(cruz(166.5, 178.5, 5), { cls: 'ln tintero', amp: 0.1 }),
    ropa: 'tapa',
  })
/** De overol y con el lápiz en la oreja. */
const ferretero = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 100], [113, 82], [121, 66], [137, 57], [160, 56], [178, 65], [187, 81], [185, 100], [179, 87], [166, 78], [150, 76], [134, 78], [121, 88]]) +
      T(P.poli([[177, 92], [206, 70], [210, 76], [181, 98]], true), { cls: 'ln papel', amp: 0.15 }) +
      T(BIGOTE, { cls: 'ln fino cabello', amp: 0.2 }),
    pecho: T(P.poli([[130, 168], [170, 168], [175, 212], [125, 212]], true), { cls: 'ln fino cabello', amp: 0.3 }) + T([P.poli([[131, 168], [134, 147]]), P.poli([[169, 168], [166, 147]])], { cls: 'ln', amp: 0.3 }) + T(P.rect(141, 178, 18, 13, 1), { cls: 'ln fino rizo', amp: 0.2 }),
    ropa: 'tapa',
  })
/** De cinta en la frente y silbato. */
const entrenador = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 96], [112, 78], [120, 60], [131, 63], [140, 49], [152, 59], [166, 49], [173, 62], [186, 61], [187, 96], [180, 84], [164, 76], [148, 78], [130, 76], [121, 88]]) +
      T(P.suave([[113, 84], [150, 75], [187, 84], [188, 93], [150, 84], [112, 93]], true), { cls: 'ln papel', amp: 0.3 }),
    pecho: T([P.suave([[136, 148], [144, 166], [150, 174]]), P.suave([[164, 148], [156, 166], [150, 174]])], { cls: 'ln fino rizo', amp: 0.2 }) + T(P.circ(150, 180, 6, 9), { cls: 'ln papel', amp: 0.2 }),
    ropa: 'cabello',
  })
/** Canoso y con unos lentes enormes. */
const optico = (k) =>
  gente(k, {
    pelo:
      T([P.suave([[114, 108], [106, 98], [110, 82], [120, 74], [123, 88], [120, 106]], true), P.suave([[186, 108], [194, 98], [190, 82], [180, 74], [177, 88], [180, 106]], true)], { cls: 'ln papel', amp: 0.6 }) +
      T([P.circ(136, 98, 13, 12), P.circ(164, 98, 13, 12)], { cls: 'ln', amp: 0.2 }) +
      raya([L(148.6, 97, 151.4, 97, 2)], 'ln', 0.1),
    pecho: bata + T([P.poli([[150, 153], [137, 146], [137, 160]], true), P.poli([[150, 153], [163, 146], [163, 160]], true)], { cls: 'ln fino cabello', amp: 0.2 }),
    ropa: 'tapa',
  })
/** De cola de caballo y la cinta de medir al cuello. */
const vendedora = (k) =>
  gente(k, {
    pelo:
      pelo([[172, 62], [196, 50], [213, 66], [212, 98], [200, 124], [199, 98], [192, 78], [178, 74]]) +
      pelo([[115, 102], [112, 80], [122, 63], [140, 55], [160, 55], [178, 63], [188, 80], [185, 102], [180, 86], [160, 72], [136, 76], [121, 90]]),
    pecho:
      T([P.poli([[131, 147], [140, 146], [142, 206], [132, 206]], true), P.poli([[169, 147], [160, 146], [158, 196], [168, 196]], true)], { cls: 'ln fino papel', amp: 0.2 }) +
      T([156, 166, 176, 186, 196].flatMap((y) => [L(132, y, 136, y, 2), ...(y < 190 ? [L(168, y, 164, y, 2)] : [])]), { cls: 'ln fino tintero', amp: 0.05 }),
    ropa: 'cabello',
  })
/** De pelo esponjado, con las tijeras en el mandil. */
const estilista = (k) =>
  gente(k, {
    pelo: pelo([[111, 124], [98, 108], [104, 92], [97, 76], [113, 65], [118, 47], [137, 48], [150, 37], [164, 48], [182, 46], [187, 64], [203, 75], [196, 92], [202, 108], [189, 124], [184, 102], [176, 85], [158, 76], [140, 80], [122, 88], [116, 102]]),
    pecho: mandil + T([P.circ(144, 204, 3.6, 7), P.circ(154, 204, 3.6, 7), L(146, 200, 154, 186, 2), L(152, 200, 144, 186, 2)], { cls: 'ln fino', amp: 0.15 }),
    ropa: 'cabello',
  })
/** De moño alto con palillos y bata cruzada. */
const terapeuta = (k) =>
  gente(k, {
    pelo:
      T([L(128, 30, 174, 56), L(172, 30, 126, 56)], { cls: 'ln', amp: 0.2 }) +
      T(P.circ(150, 45, 16, 12), { cls: 'ln cabello', amp: 0.4 }) +
      pelo([[115, 102], [112, 80], [122, 64], [140, 57], [160, 57], [178, 64], [188, 80], [185, 102], [180, 86], [166, 74], [150, 71], [134, 74], [120, 86]]),
    pecho: fino([P.poli([[135, 146], [166, 196]]), P.poli([[165, 146], [152, 172]])], 'ln') + T(P.rect(112, 192, 76, 15, 2), { cls: 'ln fino cabello', amp: 0.3 }),
    ropa: 'tapa',
  })
/** De barba, bata y una huella en la bolsa. */
const veterinario = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 98], [113, 82], [119, 66], [133, 54], [152, 50], [170, 54], [183, 66], [188, 84], [184, 99], [180, 84], [168, 73], [150, 70], [131, 74], [121, 86]]) +
      T(P.suave([[116, 104], [118, 124], [131, 139], [150, 143], [169, 139], [182, 124], [184, 104], [178, 118], [166, 128], [150, 131], [134, 128], [122, 118]], true), { cls: 'ln cabello', amp: 0.5 }),
    pecho: bata + T(huella(166, 184, 1.7), { cls: 'lleno', amp: 0.1 }),
    ropa: 'tapa',
  })

export const QUIEN = {
  abarrotes: tendera, barberia: barbero, carniceria: carnicero, consultorio: doctora, dentista, escuela: jefa, eventos: organizadora, farmacia: boticaria, ferreteria: ferretero,
  general: dueno, gimnasio: entrenador, hotel: recepcionista, optica: optico, papeleria: coletas, ropa: vendedora, salon: estilista, spa: terapeuta, veterinaria: veterinario,
}

// ═══════════════ Lo que venden ═══════════════
// Cada cosa se apoya en (0, 0) y mide unos 20 × 22. Va en claro para seguirla con la vista.

const COSA = {
  // una lata
  abarrotes: () => papel(P.rect(-8, -21, 16, 21, 2)) + tapa(P.elipse(0, -21, 8, 2.4, 11)) + tinta([L(-8, -15, 8, -15, 2), L(-8, -5.6, 8, -5.6, 2), P.circ(0, -10.3, 2.4, 7)]),
  // cera para el pelo
  barberia: () => papel(P.rect(-6, -18, 12, 18, 1.6)) + tapa(P.rect(-4.4, -24, 8.8, 6, 1.4)) + tinta([L(-6, -13.4, 6, -13.4, 2), L(-6, -4.6, 6, -4.6, 2), P.suave([[-3.4, -9], [0, -10.4], [3.4, -9]])]),
  // un corte
  carniceria: () => papel(P.suave([[-11, -4], [-12.6, -12], [-6, -19], [4, -19.6], [12, -14], [11.6, -6], [4, -1], [-5, 0]], true)) + tinta([P.suave([[-8, -6], [-8.6, -12], [-4, -16], [3, -16.4], [8.6, -12.6], [8, -7], [2.6, -4], [-4, -3.4]], true), P.circ(2.6, -10.6, 2.6, 8)]),
  // un frasco
  consultorio: () => papel(P.rect(-7.4, -17, 14.8, 17, 2.4)) + tapa(P.rect(-5.2, -22.6, 10.4, 5.6, 1.4)) + tinta(cruz(0, -8.5, 4.2)),
  // pasta de dientes
  dentista: () => papel(P.poli([[-3.6, -4], [3.6, -4], [8, -23], [-8, -23]], true)) + tapa(P.rect(-4, -4.4, 8, 4.4, 1)) + tinta([L(-7.4, -20, 7.4, -20, 2), P.suave([[-4.6, -14], [0, -11], [4.6, -14]])]),
  // un libro
  escuela: () => papel(P.rect(-9, -22, 18, 22, 1.4)) + tinta([L(-5.6, -22, -5.6, 0, 3), L(-2, -16, 5.6, -16, 2), L(-2, -12, 3.6, -12, 2)]),
  // un florero
  eventos: () => raya([L(0, -9, -5, -17, 3), L(0, -9, 0, -20, 3), L(0, -9, 5.4, -16, 3)], 'ln fino', 0.1) + tapa(P.suave([[-4, -10], [-6.6, -4], [-3.6, 0], [3.6, 0], [6.6, -4], [4, -10]], true)) + papel([P.circ(-6, -19, 4, 8), P.circ(0.6, -23, 4.4, 8), P.circ(6.8, -17.6, 3.8, 8)]),
  // una caja de medicina
  farmacia: () => papel(P.rect(-10.6, -15, 21.2, 15, 1.2)) + tinta([L(-10.6, -11.6, 10.6, -11.6, 2), ...cruz(0, -5.8, 3.6)]),
  // un bote de pintura
  ferreteria: () => raya([P.arco(0, -16, 9, 182, 358, 8)], 'ln fino', 0.12) + papel(P.poli([[-8.6, -16], [8.6, -16], [7.8, 0], [-7.8, 0]], true)) + tapa(P.elipse(0, -16, 8.6, 2.4, 11)) + tinta(P.suave([[-8.2, -12], [-6, -6.4], [-3.8, -11.4], [-1.2, -5], [1.6, -11.6], [8, -12]])),
  // una caja
  general: () => papel(P.rect(-10, -17, 20, 17, 1.2)) + tinta([L(-10, -11.4, 10, -11.4, 2), L(0, -17, 0, -11.4, 2)]),
  // un termo de proteína
  gimnasio: () => papel(P.poli([[-6.6, 0], [-7.6, -17], [7.6, -17], [6.6, 0]], true)) + tapa(P.rect(2, -25, 5, 4.4, 1)) + tapa(P.rect(-8.4, -21.6, 16.8, 4.8, 1.2)) + tinta([L(2.6, -13, 6.6, -13, 2), L(2.6, -9, 6.2, -9, 2), L(2.6, -5, 5.8, -5, 2)]),
  // toallas dobladas
  hotel: () => [0, 1, 2].map((i) => papel(P.rect(-10.8, -7 - i * 6.8, 21.6, 6.6, 3))).join('') + tinta([0, 1, 2].map((i) => L(4, -3.6 - i * 6.8, 10, -3.6 - i * 6.8, 2))),
  // unos lentes
  optica: () => raya([L(-14, -9.6, -17, -14, 2), L(14, -9.6, 17, -14, 2), P.arco(0, -7.4, 2, 200, 340, 4)], 'ln', 0.08) + papel([P.circ(-7.8, -7.4, 6.6, 11), P.circ(7.8, -7.4, 6.6, 11)]) + tinta([L(-10.4, -7, -7.4, -10.6, 2), L(5.2, -7, 8.2, -10.6, 2)]),
  // un cuaderno
  papeleria: () => papel(P.rect(-8.6, -22, 17.2, 22, 1.2)) + tinta([L(-4, -15, 5, -15, 2), L(-4, -11, 5, -11, 2), L(-4, -7, 2, -7, 2)]) + raya([0, 1, 2, 3, 4].map((i) => P.arco(-8.6, -19 + i * 4, 2, 70, 290, 5)), 'ln fino', 0.08),
  // una playera
  ropa: () => papel(P.poli([[-5, -21], [-12.6, -17], [-9.6, -10.6], [-7, -12], [-7, 0], [7, 0], [7, -12], [9.6, -10.6], [12.6, -17], [5, -21]], true)) + tinta(P.arco(0, -21.4, 4.6, 10, 170, 6)),
  // el tinte
  salon: () => papel(P.poli([[-6, 0], [-6.6, -13.4], [-3, -17], [3, -17], [6.6, -13.4], [6, 0]], true)) + tapa(P.poli([[-2.6, -17], [2.6, -17], [0.9, -26], [-0.9, -26]], true)) + tinta(P.rect(-3.6, -11, 7.2, 6.6, 0.8)),
  // una vela
  spa: () => papel(P.rect(-7.4, -15, 14.8, 15, 1.6)) + raya([L(0, -15, 0, -18, 2)], 'ln', 0.06) + papel(P.suave([[0, -27], [3.6, -21], [0, -17.6], [-3.6, -21]], true)) + tinta(P.suave([[0, -4], [-3.6, -8], [0, -12], [3.6, -8]], true)),
  // croquetas
  veterinaria: () => papel(P.suave([[-9, 0], [-10.6, -9], [-9, -19], [-6.6, -22], [6.6, -22], [9, -19], [10.6, -9], [9, 0]], true)) + tinta([L(-7.6, -18.4, 7.6, -18.4, 2), ...huella(0, -6.4, 1.15)]),
}
/** Lo que vende ese giro, con nombre para moverlo. */
export const cosa = (giro, n) => G(n, COSA[giro]())
/** Una fila de lo que vende, quieta. */
const surtido = (giro, xs, y, s = 0.92) => xs.map((x) => en(x, y, COSA[giro](), s)).join('')

// ═══════════════ Los muebles de cada giro ═══════════════
// Se dibujan en dos partes: lo que va detrás de quien se sienta y lo que va delante. `y` es dónde
// queda su cintura, `posa` dónde se para algo chico, `manos` dónde descansan las suyas (a cada
// lado, y a qué altura) y `pies` dice si las piernas le cuelgan.

export const SILLA = 400 // dónde está el mueble del cliente

const sillon = {
  y: 331,
  posa: 318,
  manos: [30, 303],
  pies: true,
  atras: (x) => tapa(P.rect(x - 12, 251, 24, 17, 6)) + tapa(P.rect(x - 24, 266, 48, 62, 9)) + raya([P.suave([[x - 14, 281], [x, 285], [x + 14, 281]])], 'ln fino tenue'),
  delante: (x) => caja(x - 5, 338, 10, 30, 1) + tapa(P.suave([[x - 23, 379], [x - 18, 369], [x, 366], [x + 18, 369], [x + 23, 379]], true)) + caja(x - 30, 326, 60, 13, 6) + caja(x - 35, 305, 10, 25, 5) + caja(x + 25, 305, 10, 25, 5),
}
const camilla = (arriba = '') => ({
  y: 329,
  posa: 321,
  manos: [9.5, 330],
  pies: true,
  atras: () => arriba,
  delante: (x) => raya([L(x - 42, 338, x - 42, 379), L(x + 42, 338, x + 42, 379)], 'ln') + raya([L(x - 42, 364, x + 42, 364)]) + caja(x - 52, 328, 104, 11, 4) + T(P.poli([[x - 24, 328], [x + 24, 328], [x + 24, 347], [x - 24, 347]], true), { cls: 'ln fino papel', amp: 0.25 }),
})
const pupitre = {
  y: 346,
  posa: 325,
  manos: [13, 329],
  atras: (x) => caja(x - 17, 296, 34, 38, 5) + raya([L(x - 12, 308, x + 12, 308), L(x - 12, 318, x + 12, 318)], 'ln fino tenue'),
  delante: (x) => raya([L(x - 27, 366, x - 27, 379), L(x + 27, 366, x + 27, 379)], 'ln') + caja(x - 29, 339, 58, 28, 1) + caja(x - 34, 332, 68, 8, 2) + en(x + 20, 332, COSA.escuela(), 0.62),
}
const mesaFiesta = {
  y: 350,
  posa: 327,
  manos: [16, 331],
  atras: (x) => caja(x - 40, 296, 30, 44, 6) + caja(x + 10, 296, 30, 44, 6),
  delante: (x) => mesa(x, 334, 92, 380, 34) + en(x, 334, COSA.eventos(), 0.95),
}
const banca = {
  y: 330,
  posa: 322,
  manos: [9.5, 331],
  pies: true,
  atras: (x) => raya([L(x - 30, 296, x - 30, 379), L(x + 30, 296, x + 30, 379)], 'ln') + raya([L(x - 56, 294, x + 56, 294)], 'ln grueso', 0.1) + [-1, 1].map((l) => caja(x + l * 42 - 3.5, 276, 7, 36, 2) + caja(x + l * 51 - 3, 281, 6, 26, 2)).join(''),
  delante: (x) => raya([L(x - 9, 339, x - 9, 378), L(x + 9, 339, x + 9, 378), L(x - 22, 379, x + 22, 379)], 'ln') + caja(x - 21, 329, 42, 10, 4),
}
const cama = {
  y: 354,
  posa: 322,
  manos: [16, 334],
  atras: (x) => caja(x - 54, 284, 108, 62, 7) + raya([L(x - 46, 293, x + 46, 293)], 'ln fino tenue') + T([P.rect(x - 46, 304, 42, 26, 9), P.rect(x + 4, 304, 42, 26, 9)], { cls: 'ln papel', amp: 0.3 }),
  delante: (x) => raya([L(x - 50, 372, x - 50, 380), L(x + 50, 372, x + 50, 380)], 'ln') + tapa(P.poli([[x - 54, 338], [x + 54, 338], [x + 57, 374], [x - 57, 374]], true), 0.3) + T(P.poli([[x - 54, 330], [x + 54, 330], [x + 55, 342], [x - 55, 342]], true), { cls: 'ln papel', amp: 0.25 }) + raya([L(x - 26, 348, x - 28, 370), L(x + 2, 348, x + 2, 370), L(x + 30, 348, x + 32, 370)], 'ln fino tenue'),
}
/** Donde se sienta o se acuesta el cliente. Los giros que no atienden así tienen su propio mueble en `BODEGA`. */
export const ASIENTO = {
  barberia: sillon,
  dentista: sillon,
  salon: sillon,
  optica: sillon,
  consultorio: camilla(),
  spa: camilla(),
  veterinaria: camilla(),
  escuela: pupitre,
  eventos: mesaFiesta,
  gimnasio: banca,
  hotel: cama,
}

/** Lo que completa el cuarto de trabajo de cada quien, alrededor de SILLA. */
const BODEGA = {
  // el poste, el espejo
  barberia: () => caja(346, 220, 34, 50, 16) + raya([L(353, 240, 365, 226), L(356, 250, 371, 233)], 'ln fino tenue') + caja(334, 262, 11, 52, 1) + raya([0, 1, 2, 3].map((i) => L(334, 306 - i * 12, 345, 297 - i * 12, 2)), 'ln', 0.12) + caja(332, 256, 15, 7, 2) + caja(332, 313, 15, 7, 2),
  // la lámpara del sillón
  dentista: () => raya([P.suave([[340, 194], [340, 226], [358, 236], [368, 228]])], 'ln', 0.15) + tapa(P.poli([[360, 222], [378, 228], [373, 241], [357, 235]], true)) + T(P.poli([[359, 236], [372, 241], [404, 300], [378, 306]], true), { cls: 'cono', amp: 0.1 }) + raya([L(334, 336, 356, 336)], 'ln') + raya([L(345, 336, 345, 379), L(336, 379, 354, 379)], 'ln', 0.1) + raya([L(338, 336, 338, 326, 2), L(344, 336, 344, 324, 2), L(350, 336, 350, 327, 2)], 'ln fino'),
  // la secadora de pie y el espejo
  salon: () => raya([L(346, 379, 346, 276), L(334, 379, 358, 379), L(346, 268, 364, 262)], 'ln', 0.12) + tapa(P.suave([[366, 276], [364, 254], [376, 241], [400, 236], [424, 241], [436, 254], [434, 276], [400, 280]], true)) + raya([P.arco(400, 262, 22, 200, 340, 8)], 'ln fino tenue'),
  // la tabla de letras
  optica: () => caja(338, 214, 34, 56, 1.5, 'ln papel') + [['E', 0, 17], ['F P', 17, 11], ['T O Z', 28, 8], ['L P E D', 36, 6]].map(([s, y, c]) => `<text class="lo-rotulo" x="355" y="${230 + y}" style="font-size:${c}px">${s}</text>`).join('') + raya([L(355, 379, 355, 300), L(345, 379, 365, 379)], 'ln', 0.1) + caja(345, 292, 20, 9, 2),
  // la regla para medir y el cuerpo humano
  consultorio: () => caja(340, 226, 8, 152, 0.6) + raya(Array.from({ length: 14 }, (_, i) => L(340, 236 + i * 10, i % 2 ? 344 : 347, 236 + i * 10, 2)), 'ln fino', 0.05) + caja(338, 262, 20, 4, 1) + caja(362, 212, 30, 40, 1.5) + raya([P.circ(377, 221, 4, 8), L(377, 225, 377, 238, 3), L(369, 230, 385, 230, 3), L(377, 238, 371, 248, 3), L(377, 238, 383, 248, 3)], 'ln fino'),
  // velas y bambú
  spa: () => raya([P.suave([[340, 379], [338, 330], [342, 270]]), P.suave([[350, 379], [352, 320], [348, 250]])], 'ln') + raya([L(336, 352, 341, 352, 2), L(336, 326, 341, 326, 2), L(338, 298, 343, 298, 2), L(349, 344, 354, 344, 2), L(349, 312, 354, 312, 2), L(347, 282, 352, 282, 2)], 'ln fino') + tapa([P.suave([[342, 270], [330, 262], [327, 248], [340, 256]], true), P.suave([[348, 250], [358, 238], [370, 238], [360, 250]], true), P.suave([[350, 300], [362, 292], [370, 296], [360, 304]], true)], 0.2),
  // el termómetro del cartel y las correas
  veterinaria: () => caja(340, 216, 34, 42, 1.5, 'ln papel') + T(huella(357, 242, 2.5), { cls: 'ln tintero', amp: 0.1 }) + raya([L(336, 282, 372, 282)], 'ln') + raya([P.suave([[342, 282], [338, 312], [346, 316], [350, 282]]), P.suave([[358, 282], [355, 304], [364, 306], [366, 282]])], 'ln fino') + caja(332, 356, 20, 23, 2) + raya([L(332, 364, 352, 364)], 'ln fino'),
  // el pizarrón
  escuela: () => caja(334, 210, 118, 58, 2, 'ln cabello') + T([L(346, 224, 372, 224), L(346, 236, 364, 236), P.poli([[396, 252], [410, 226], [424, 252]], true), L(410, 226, 410, 252, 3), P.arco(376, 246, 7, 200, 520, 9)], { cls: 'ln fino rizo', amp: 0.2 }) + caja(330, 268, 126, 5, 1),
  // los globos y la guía
  eventos: () => T([P.suave([[326, 208], [352, 224], [380, 210], [408, 224], [436, 210], [462, 222]])], { cls: 'ln', amp: 0.2 }) + tapa([[340, 218], [366, 218], [394, 218], [422, 218], [449, 217]].map(([x, y]) => P.poli([[x - 7, y], [x + 7, y - 0.6], [x, y + 14]], true)), 0.2) + raya([P.suave([[346, 379], [350, 340], [344, 300]]), P.suave([[346, 379], [340, 336], [336, 288]]), P.suave([[346, 379], [356, 340], [360, 296]])], 'ln fino tenue') + tapa([P.elipse(344, 288, 9, 12, 12), P.elipse(335, 274, 9, 12, 12), P.elipse(361, 282, 9, 12, 12)], 0.2),
  // el espejo y las pesas
  gimnasio: () => caja(334, 214, 118, 46, 2) + raya([L(346, 250, 368, 222), L(356, 252, 382, 220)], 'ln fino tenue') + [0, 1, 2].map((i) => raya([L(333, 336 + i * 20, 351, 336 + i * 20)], 'ln grueso', 0.08) + caja(330, 329 + i * 20, 6, 14, 1.4) + caja(348, 329 + i * 20, 6, 14, 1.4)).join(''),
  // el cuadro, la lámpara y su mesita
  hotel: () => caja(372, 222, 56, 36, 2) + raya([P.suave([[376, 252], [388, 236], [398, 246], [410, 232], [424, 252]]), P.circ(416, 231, 3, 7)], 'ln fino') + caja(326, 330, 16, 49, 1) + tapa(P.poli([[326, 306], [342, 306], [346, 320], [326, 320]], true)) + raya([L(334, 320, 334, 330)], 'ln'),
  // el refri con sus botellas
  abarrotes: () => caja(344, 256, 62, 122, 3) + caja(350, 268, 50, 100, 1.5, 'ln fino vidrio') + raya([L(350, 294, 400, 294), L(350, 320, 400, 320), L(350, 345, 400, 345)], 'ln fino') + tapa([294, 320, 345, 368].flatMap((y, j) => [358, 368, 379, 391].map((x, i) => ((i + j) % 3 ? P.rect(x - 3.4, y - 14, 6.8, 14, 2) : P.poli([[x - 3, y], [x - 3, y - 9], [x - 1.2, y - 13], [x - 1.2, y - 17], [x + 1.2, y - 17], [x + 1.2, y - 13], [x + 3, y - 9], [x + 3, y]], true)))), 0.1) + raya([L(354, 312, 364, 276)], 'ln fino tenue') + raya([L(404, 300, 404, 322)], 'ln grueso', 0.1) + `<text class="lo-rotulo lo-claro" x="375" y="265" style="font-size:8px">Frío</text>`,
  // los ganchos con carne y la báscula
  carniceria: () =>
    raya([L(330, 216, 462, 216)], 'ln', 0.1) +
    [350, 384, 418].map((x, i) => raya([P.suave([[x, 216], [x + 3, 224], [x, 230]])], 'ln', 0.1) + tapa(P.suave([[x - 3, 230], [x + 4, 230], [x + 11, 252], [x + 9, 274 + i * 3], [x, 282 + i * 3], [x - 9, 274 + i * 3], [x - 11, 252]], true), 0.25) + raya([P.suave([[x - 6, 250], [x - 5, 264], [x + 1, 272]])], 'ln fino tenue')).join('') +
    raya([L(330, 330, 462, 330)], 'ln fino') + caja(376, 316, 48, 14, 2) + T(P.circ(400, 306, 13, 12), { cls: 'ln tapa', amp: 0.2 }) + raya([L(400, 306, 405, 298, 2), L(391, 306, 393, 306, 2), L(400, 296, 400, 298, 2), L(407, 306, 409, 306, 2)]) + caja(334, 338, 128, 42, 1),
  // la cruz y los cajoncitos
  farmacia: () => tapa(P.poli([[388, 212], [402, 212], [402, 224], [414, 224], [414, 238], [402, 238], [402, 250], [388, 250], [388, 238], [376, 238], [376, 224], [388, 224]], true), 0.25) + caja(338, 262, 116, 117, 2) + raya([0, 1, 2].map((i) => L(338, 291.25 + i * 29.25, 454, 291.25 + i * 29.25)), 'ln fino') + raya([367, 396, 425].map((x) => L(x, 262, x, 379)), 'ln fino') + raya([0, 1, 2, 3].flatMap((i) => [352.5, 381.5, 410.5, 439.5].map((x) => L(x - 3.4, 279 + i * 29.25, x + 3.4, 279 + i * 29.25, 2))), 'ln', 0.05),
  // la herramienta en la pared y los clavos a granel
  ferreteria: () =>
    caja(336, 214, 122, 74, 2) +
    raya([L(352, 226, 352, 262), P.poli([[343, 226], [343, 222], [364, 222], [364, 228], [356, 230], [343, 230]], true)], 'ln', 0.12) +
    raya([L(384, 236, 384, 270), P.arco(384, 229, 7, 120, 420, 10)], 'ln', 0.12) +
    raya([P.poli([[404, 228], [444, 240], [440, 252], [406, 236]], true), P.suave([[444, 238], [454, 240], [453, 252], [440, 253]])], 'ln', 0.12) +
    [346, 386, 426].map((x, i) => tapa(P.poli([[x - 14, 336], [x + 22, 336], [x + 19, 379], [x - 11, 379]], true), 0.2) + raya([L(x - 13, 348, x + 21, 348), L(x - 12, 368, x + 20, 368)], 'ln fino tenue') + raya([0, 1, 2, 3, 4].map((j) => L(x - 9 + j * 6, 335, x - 11 + j * 7 + i, 326, 2)), 'ln fino')).join(''),
  // la copiadora
  papeleria: () => caja(340, 312, 104, 66, 3) + caja(334, 300, 116, 13, 3) + tapa(P.poli([[344, 300], [350, 286], [434, 286], [440, 300]], true), 0.2) + caja(410, 288, 20, 6, 1, 'ln fino papel') + caja(352, 326, 60, 5, 1) + T(P.poli([[356, 330], [406, 330], [400, 346], [350, 346]], true), { cls: 'ln fino papel', amp: 0.2 }) + raya([L(340, 356, 444, 356), L(384, 366, 400, 366, 2)], 'ln fino') + caja(346, 214, 62, 46, 1.5) + raya([L(354, 224, 380, 224), L(354, 234, 396, 234), L(354, 244, 388, 244)], 'ln fino tenue'),
  // el perchero y el maniquí
  ropa: () =>
    raya([L(336, 258, 336, 379), L(424, 258, 424, 379), L(330, 379, 342, 379), L(418, 379, 430, 379)], 'ln') + raya([L(330, 258, 430, 258)], 'ln grueso', 0.1) +
    [350, 366, 382, 398, 412].map((x, i) => raya([P.suave([[x, 258], [x + 2, 262], [x, 266]])], 'ln fino') + T(P.poli([[x, 266], [x + 9, 273], [x + 8, 318 + (i % 3) * 10], [x - 8, 318 + (i % 3) * 10], [x - 9, 273]], true), { cls: i % 2 ? 'ln tapa' : 'ln cabello', amp: 0.2 })).join('') +
    tapa(P.suave([[438, 282], [448, 276], [458, 282], [461, 296], [455, 312], [460, 330], [436, 330], [441, 312], [435, 296]], true), 0.2) + raya([L(448, 330, 448, 379), L(438, 379, 458, 379), L(448, 276, 448, 268)], 'ln'),
  // cajas y una escoba
  general: () => caja(338, 330, 52, 48, 1.5) + raya([L(338, 342, 390, 342), L(364, 330, 364, 342)], 'ln fino') + caja(394, 342, 44, 36, 1.5) + raya([L(394, 352, 438, 352), L(416, 342, 416, 352)], 'ln fino') + caja(350, 294, 44, 36, 1.5) + raya([L(350, 304, 394, 304)], 'ln fino') + raya([L(452, 226, 446, 340)], 'ln') + tapa(P.poli([[438, 340], [455, 341], [461, 379], [430, 378]], true), 0.3) + raya([L(441, 350, 437, 377), L(447, 350, 446, 378), L(452, 350, 454, 378)], 'ln fino tenue') + caja(346, 214, 58, 44, 1.5) + raya([L(354, 224, 380, 224), L(354, 234, 394, 234), L(354, 244, 374, 244)], 'ln fino tenue'),
}

// ═══════════════ Los cuatro cuartos ═══════════════

const reloj = ([x, y]) =>
  T(P.circ(x, y, 13, 12), { cls: 'ln tapa', amp: 0.2 }) +
  raya([L(x, y - 11, x, y - 9, 2), L(x, y + 9, x, y + 11, 2), L(x - 11, y, x - 9, y, 2), L(x + 9, y, x + 11, y, 2)], 'ln fino', 0.05) +
  G('relojh', T(L(0, 0, 0, -5.4, 2), { cls: 'ln', amp: 0.04 })) +
  G('relojm', T(L(0, 0, 0, -8.6, 2), { cls: 'ln fino', amp: 0.04 }))
const { pon, ve } = Trazo
// En cada cuadro los cuartos se pintan primero, como siempre están, y luego la escena mueve lo que
// le toca: el reloj, el anaquel o la luna.
/** `horas` es cuánto ha pasado desde las diez y diez. */
export const ponReloj = (q, horas = 0) => {
  const h = 10.17 + horas
  pon(q('relojh'), { x: RELOJ[0], y: RELOJ[1], r: h * 30 })
  pon(q('relojm'), { x: RELOJ[0], y: RELOJ[1], r: h * 360 })
}
const RELOJ = [88, 228]
/** `p` de 0 a 1: por dónde va la luna en la ventana. */
export const ponLuna = (q, p = 0.4) => pon(q('cluna'), { x: 200 + 62 * p, y: 62 - 32 * Math.sin(Math.PI * p), o: Math.min(1, 7 * p, 7 * (1 - p)) })
export const ponAnaquel = (q, lleno = true) => ve(q('lleno'), lleno ? 1 : 0)
export const ANAQUEL = [500, 534, 568] // dónde va cada cosa en el anaquel

export function cuartos(giro) {
  const asiento = ASIENTO[giro]
  return {
    // Arriba a la izquierda vive el dueño: ahí es donde no lo dejan dormir.
    casa: {
      caja: [0, -6, 320, 193],
      fondo: () =>
        caja(196, 18, 70, 62, 2) + G('cluna', T(P.circ(0, 0, 9, 13), { cls: 'lleno', amp: 0.3 })) + raya([[208, 30], [252, 40], [218, 62], [244, 26]].map(([x, y]) => P.circ(x, y, 0.8, 4)), 'ln fino', 0.05) + raya([L(231, 18, 231, 80), L(196, 49, 266, 49)], 'ln', 0.12) + caja(190, 80, 82, 5, 1) +
        raya([P.suave([[194, 16], [186, 40], [190, 78]]), P.suave([[268, 16], [276, 40], [272, 78]])], 'ln') +
        // la cabecera y las almohadas
        caja(34, 82, 124, 70, 9) + raya([L(44, 92, 148, 92)], 'ln fino tenue') + T([P.rect(48, 104, 46, 30, 10), P.rect(98, 104, 46, 30, 10)], { cls: 'ln papel', amp: 0.3 }) +
        // el buró
        caja(170, 146, 34, 39, 1.5) + raya([L(170, 162, 204, 162), L(183, 154, 191, 154, 2), L(183, 172, 191, 172, 2)], 'ln fino') +
        raya([L(34, 178, 34, 186), L(158, 178, 158, 186)], 'ln') + tapa(P.poli([[28, 138], [164, 138], [168, 180], [24, 180]], true), 0.3) + T(P.poli([[27, 128], [165, 128], [166, 142], [26, 142]], true), { cls: 'ln papel', amp: 0.25 }) + raya([L(58, 148, 55, 176), L(96, 148, 96, 176), L(134, 148, 137, 176)], 'ln fino tenue') +
        // la foto y el sillón
        caja(14, 26, 34, 28, 1.5, 'ln fino') + raya([P.circ(26, 37, 4, 8), P.circ(36, 38, 3.4, 8), P.arco(26, 51, 7, 200, 340, 6), P.arco(37, 51, 6, 200, 340, 6)], 'ln fino tenue') +
        caja(222, 92, 72, 66, 12) + raya([L(0, 152, 34, 152), L(204, 152, 222, 152), L(294, 152, 320, 152)], 'ln fino tenue'),
      frente: () => raya([L(228, 172, 226, 186), L(288, 172, 290, 186)], 'ln') + caja(222, 148, 72, 26, 6) + caja(210, 124, 17, 50, 8) + caja(289, 124, 17, 50, 8),
      paso: (q) => ponLuna(q),
    },
    oficina: {
      caja: [326, -6, 274, 193],
      fondo: () =>
        raya([L(338, 58, 424, 58)], 'ln') +
        T([P.rect(344, 32, 10, 26, 1), P.rect(355, 36, 9, 22, 1), P.rect(365, 30, 12, 28, 1), P.poli([[380, 58], [388, 34], [397, 37], [389, 58]], true)], { cls: 'ln fino', amp: 0.2 }) + en(411, 58, COSA[giro](), 0.8) +
        caja(546, 22, 38, 42, 2, 'ln fino') + raya([L(546, 33, 584, 33), ...[0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => L(551 + j * 8.8, 41 + i * 7.4, 555 + j * 8.8, 41 + i * 7.4, 2)))], 'ln fino tenue') +
        caja(566, 146, 32, 40, 3) + raya([P.circ(582, 166, 7, 8), L(582, 166, 586, 162, 2)], 'ln fino'),
      frente: () => '',
    },
    frente: {
      caja: [0, 194, 320, 187],
      fondo: () =>
        // la puerta de la calle, el cartel de lo suyo y el reloj
        caja(6, 256, 46, 126, 1) + caja(12, 263, 34, 74, 1, 'ln fino vidrio') + raya([L(18, 300, 32, 276), L(24, 306, 34, 290)], 'ln fino tenue') +
        caja(118, 208, 58, 58, 3) + icoNicho(giro).replace('<svg', '<svg x="125" y="215" width="44" height="44"') +
        reloj(RELOJ) +
        // las repisas de atrás del mostrador
        raya([L(206, 236, 316, 236), L(206, 274, 316, 274)], 'ln fino', 0.15) + surtido(giro, [220, 246, 272, 300], 236, 0.8) + surtido(giro, [228, 256, 284], 274, 0.8) +
        raya([L(0, 348, 320, 348)], 'ln fino tenue'),
      frente: () =>
        caja(210, 322, 116, 60, 1) + raya([L(249, 330, 249, 378), L(288, 330, 288, 378)], 'ln fino tenue') + caja(204, 316, 122, 6.5, 1.5) +
        caja(300, 299, 20, 17, 2) + tapa(P.poli([[301, 299], [304, 288], [318, 288], [319, 299]], true)) + raya([L(304, 306, 316, 306, 3), L(304, 310.6, 316, 310.6, 3)], 'ln fino', 0.1),
      paso: (q) => ponReloj(q),
    },
    trabajo: {
      caja: [326, 194, 274, 187],
      fondo: () =>
        BODEGA[giro]() +
        (asiento ? asiento.atras(SILLA) : '') +
        // el anaquel
        raya([L(482, 206, 482, 379), L(592, 206, 592, 379)], 'ln') + raya([L(482, 252, 592, 252), L(482, 292, 592, 292), L(482, 332, 592, 332), L(482, 366, 592, 366)], 'ln', 0.15) +
        caja(486, 339, 46, 27, 1) + raya([L(486, 347, 532, 347)], 'ln fino') + caja(538, 343, 50, 23, 1) + raya([L(538, 350, 588, 350)], 'ln fino') +
        caja(490, 226, 40, 26, 1) + raya([L(490, 234, 530, 234), L(510, 226, 510, 234)], 'ln fino') +
        G('lleno', surtido(giro, [548, 574], 252, 0.92) + surtido(giro, ANAQUEL, 292) + surtido(giro, ANAQUEL, 332)) +
        raya([L(326, 348, 482, 348)], 'ln fino tenue'),
      frente: () => (asiento ? asiento.delante(SILLA) : ''),
      paso: (q) => ponAnaquel(q),
    },
  }
}

// ═══════════════ La fachada ═══════════════

/** Con toldo de ondas las tiendas; recto, los de cuidado; con marquesina, los demás. Igual que en la calle (calle.js). */
const toldo = (familia, X) => {
  const N = 7
  const ancho = 212 / N
  const de = Array.from({ length: N }, (_, i) => i)
  const rayas = (formas) => formas.map((f, i) => T(f, { cls: 'ln tapa', amp: 0.35 }) + (i % 2 ? '' : T(f, { cls: 'blq', amp: 0.35 }))).join('')
  if (familia === 'tiendas')
    return rayas(
      de.map((i) => {
        const [a, b] = [X(6 + i * ancho), X(6 + (i + 1) * ancho)]
        return P.suave([[a, 200], [b, 200], [b, 230], [(a + b) / 2, 240], [a, 230]].flatMap((p, j) => (j < 3 || j === 4 ? [p, p] : [p])), true)
      }),
    )
  if (familia === 'cuidado') return rayas(de.map((i) => P.poli([[X(10 + i * ancho), 204], [X(10 + (i + 1) * ancho), 204], [X(6 + (i + 1) * (ancho + 1.4)), 238], [X(6 + i * (ancho + 1.4)), 238]], true)))
  return raya([L(X(22), 206, X(8), 190, 3), L(X(200), 206, X(212), 190, 3)], 'ln') + T(P.poli([[X(4), 206], [X(222), 206], [X(214), 230], [X(12), 230]], true), { cls: 'ln tapa', amp: 0.3 }) + raya([L(X(10), 214, X(216), 214)], 'ln fino')
}
/** Media fachada: arriba las ventanas de su casa; abajo, el aparador con lo que vende y su rótulo redondo. */
export const fachadaDe = (giro, familia) => (lado) => {
  const X = (x) => (lado < 0 ? x : 600 - x)
  const R = (x, y, w, h, r) => P.rect(lado < 0 ? x : 600 - x - w, y, w, h, r)
  const linea = (x1, y1, x2, y2, n) => L(X(x1), y1, X(x2), y2, n)
  const ventana = (x) =>
    T(R(x, 44, 66, 92, 3), { cls: 'ln tapa', amp: 0.3 }) + T(R(x + 5, 49, 56, 82, 2), { cls: 'blq', amp: 0.2 }) + raya([linea(x + 33, 44, x + 33, 136), linea(x, 84, x + 66, 84)]) +
    T([P.suave([[X(x + 5), 49], [X(x + 14), 66], [X(x + 5), 92]]), P.suave([[X(x + 61), 49], [X(x + 52), 66], [X(x + 61), 92]])], { cls: 'ln fino', amp: 0.3 }) + T(R(x - 6, 136, 78, 7, 1), { cls: 'ln tapa', amp: 0.2 })
  const cx = X(256)
  return (
    T(P.poli([[X(-8), -8], [X(300), -8], [X(300), 388], [X(-8), 388]], true), { cls: 'ln tapa gordo', amp: 0.3 }) +
    raya([linea(-8, 10, 300, 10), linea(-8, 178, 300, 178), linea(-8, 188, 300, 188)], 'ln fino tenue') +
    ventana(42) +
    ventana(168) +
    // el aparador
    T(R(18, 246, 184, 112, 3), { cls: 'ln tapa', amp: 0.3 }) + T(R(24, 252, 172, 100, 2), { cls: 'blq', amp: 0.2 }) +
    raya([linea(24, 306, 196, 306), linea(24, 352, 196, 352)], 'ln fino') +
    [48, 88, 132, 172].map((x) => en(X(x), 306, COSA[giro](), 1.35)).join('') +
    [68, 110, 152].map((x) => en(X(x), 351, COSA[giro](), 1.35)).join('') +
    raya([linea(40, 300, 66, 260), linea(50, 302, 66, 278)], 'ln fino tenue') +
    toldo(familia, X) +
    raya([linea(12, 366, 208, 366), linea(24, 366, 24, 388), linea(196, 366, 196, 388)], 'ln') +
    // su rótulo redondo, arriba de la puerta
    T(P.circ(cx, 218, 26, 16), { cls: 'ln tapa', amp: 0.3 }) + icoNicho(giro).replace('<svg', `<svg x="${cx - 18}" y="200" width="36" height="36"`) +
    // su hoja de la puerta
    T(R(222, 252, 78, 136, 1), { cls: 'ln tapa', amp: 0.25 }) + T(R(230, 261, 62, 92, 2), { cls: 'ln fino vidrio', amp: 0.2 }) + T(R(288, 312, 4, 30, 2), { cls: 'ln tapa', amp: 0.1 })
  )
}
