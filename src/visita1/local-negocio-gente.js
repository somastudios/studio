import Trazo from '../core/trazo-vivo.js'
import { barbero, doctora, dueno, recepcionista, tendera } from './cortos-giro.js'
import { coletas, jefa, lentes, mandil } from './local-gente.js'
import { BIGOTE, L, fino, pelo, raya } from './local-piezas.js'
import { gente } from './reparto-trazo.js'

// Quién atiende en cada uno de los 18 giros que comparten escenas. Es la misma persona en la
// calle (calle.js), adentro (local-negocio.js) y en la página del dueño.

const { P, T } = Trazo

/** Una patita: la palma y tres dedos. */
export const huella = (x, y, e = 1) => [P.circ(x, y, 2.7 * e, 8), P.circ(x - 3.3 * e, y - 3.4 * e, 1.2 * e, 6), P.circ(x, y - 4.6 * e, 1.2 * e, 6), P.circ(x + 3.3 * e, y - 3.4 * e, 1.2 * e, 6)]
export const cruz = (x, y, e) => [L(x, y - e, x, y + e, 2), L(x - e, y, x + e, y, 2)]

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
/** De barba y bigote, bata y una huella en la bolsa. */
const veterinario = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 98], [113, 82], [119, 66], [133, 54], [152, 50], [170, 54], [183, 66], [188, 84], [184, 99], [180, 84], [168, 73], [150, 70], [131, 74], [121, 86]]) +
      T(P.suave([[116, 104], [118, 124], [131, 139], [150, 143], [169, 139], [182, 124], [184, 104], [178, 118], [166, 128], [150, 131], [134, 128], [122, 118]], true), { cls: 'ln cabello', amp: 0.5 }) +
      T(BIGOTE, { cls: 'ln fino cabello', amp: 0.2 }),
    pecho: bata + T(huella(166, 184, 1.7), { cls: 'lleno', amp: 0.1 }),
    ropa: 'tapa',
  })

export const QUIEN = {
  abarrotes: tendera, barberia: barbero, carniceria: carnicero, consultorio: doctora, dentista, escuela: jefa, eventos: organizadora, farmacia: boticaria, ferreteria: ferretero,
  general: dueno, gimnasio: entrenador, hotel: recepcionista, optica: optico, papeleria: coletas, ropa: vendedora, salon: estilista, spa: terapeuta, veterinaria: veterinario,
}
