import Trazo from '../core/trazo-vivo.js'
import { BIGOTE, fino, pelo } from './local-piezas.js'
import { gente, persona } from './reparto-trazo.js'

// La gente de los locales que no es del restaurante (esa está en local-piezas.js). Cada quien es
// un `gente(k, …)`: de medio cuerpo, con la cabeza en (150, 100). Para que camine se envuelve con
// `parado` (mandil), `deCalle` o `deVestido`.

const { P, T } = Trazo
export const lentes = (r = 9.5) => fino([P.circ(138.5, 98, r, 10), P.circ(161.5, 98, r, 10), P.linea(148, 97, 152, 97, 2)])
export const mandil = T(P.poli([[132, 156], [168, 156], [173, 212], [127, 212]], true), { cls: 'ln fino tapa', amp: 0.3 }) + fino([P.linea(133, 156, 138, 147, 3), P.linea(167, 156, 162, 147, 3), P.linea(140, 184, 160, 184, 3)])

// ── Los de Soma: siempre se ven igual, en la presentación y en el CRM ──
/** Dalí: castaño, peinado de librito (la raya en medio) y playera negra. */
export const dali = (k) =>
  gente(k, {
    pelo:
      pelo([[113, 108], [108, 90], [111, 71], [124, 57], [140, 51.5], [150, 57], [160, 51.5], [176, 57], [189, 71], [192, 90], [187, 108], [183, 97], [173, 88], [161, 78], [150, 65], [139, 78], [127, 88], [117, 97]]) +
      T([P.suave([[146, 60], [132, 68], [118, 85]]), P.suave([[154, 60], [168, 68], [182, 85]])], { cls: 'ln fino rizo', amp: 0.3 }),
    pecho: T([P.suave([[132, 148.5], [150, 159], [168, 148.5]])], { cls: 'ln fino rizo', amp: 0.3 }),
    ropa: 'cabello',
  })
/** Alex: rizos negros, lentes y suéter marino. */
export const alex = persona

/** El cantinero: barba cerrada, camisa blanca, tirantes y moño. */
export const cantinero = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 98], [113, 82], [119, 66], [133, 54], [152, 50], [170, 54], [183, 66], [188, 84], [184, 99], [180, 84], [168, 73], [150, 70], [131, 74], [121, 86]]) +
      T(P.suave([[116, 104], [118, 124], [131, 139], [150, 143], [169, 139], [182, 124], [184, 104], [178, 118], [166, 128], [150, 131], [134, 128], [122, 118]], true), { cls: 'ln cabello', amp: 0.5 }) +
      T(BIGOTE, { cls: 'ln fino cabello', amp: 0.2 }),
    pecho: T([P.poli([[150, 153], [137, 146], [137, 160]], true), P.poli([[150, 153], [163, 146], [163, 160]], true)], { cls: 'ln fino cabello', amp: 0.2 }) + fino([P.linea(127, 151, 132, 212, 4), P.linea(173, 151, 168, 212, 4)]),
    ropa: 'tapa',
  })
/** De pelo chino, muy chino. */
export const chinos = (k) =>
  gente(k, {
    pelo: pelo([
      ...Array.from({ length: 25 }, (_, i) => {
        const a = ((158 + (224 * i) / 24) * Math.PI) / 180
        const r = i % 2 ? 53 : 45
        return [150 + Math.cos(a) * r, 95 + Math.sin(a) * r * 0.98]
      }),
      [182, 100], [174, 85], [150, 78], [126, 85], [118, 100],
    ]),
    pecho: fino([P.suave([[130, 149], [150, 164], [170, 149]]), P.circ(150, 169, 3, 6)]),
  })
/** De copete y chamarra: siempre se va sin pagar. */
export const galan = (k) =>
  gente(k, {
    pelo: pelo([[116, 102], [114, 82], [119, 64], [128, 48], [148, 37], [172, 40], [183, 51], [174, 60], [187, 74], [185, 102], [179, 87], [166, 76], [146, 74], [130, 78], [121, 88]]) + fino([P.suave([[141, 114.5], [150, 112.5], [159, 114.5]])], 'ln'),
    pecho: fino([P.poli([[136, 146], [126, 178], [150, 208], [174, 178], [164, 146]]), P.linea(150, 158, 150, 208, 4)]),
    ropa: 'cabello',
  })
/** La que hace las cuentas: melena corta, lentes y saco. */
export const jefa = (k) =>
  gente(k, {
    pelo: pelo([[112, 128], [107, 102], [112, 76], [128, 59], [150, 54], [172, 59], [188, 76], [193, 102], [188, 128], [177, 126], [182, 100], [175, 84], [142, 80], [124, 92], [118, 104], [123, 126]]) + lentes(),
    pecho: fino([P.poli([[137, 146], [144, 180], [150, 162]]), P.poli([[163, 146], [156, 180], [150, 162]]), P.linea(150, 180, 150, 212, 4)]),
  })
/** Barista de gorro tejido y mandil. */
export const barista = (k) =>
  gente(k, {
    pelo:
      T(P.suave([[114, 88], [115, 66], [128, 50], [150, 45], [172, 50], [185, 66], [186, 88], [150, 82]], true), { cls: 'ln cabello', amp: 0.6 }) +
      T(P.suave([[112, 82], [150, 75], [188, 82], [189, 92], [150, 86], [111, 92]], true), { cls: 'ln tapa', amp: 0.4 }),
    pecho: mandil,
  })
/** Barista de coletas. */
export const coletas = (k) =>
  gente(k, {
    pelo:
      pelo([[114, 92], [100, 90], [91, 104], [95, 124], [106, 128], [110, 112], [116, 102]]) +
      pelo([[186, 92], [200, 90], [209, 104], [205, 124], [194, 128], [190, 112], [184, 102]]) +
      pelo([[115, 100], [113, 80], [123, 64], [140, 57], [160, 57], [177, 64], [187, 80], [185, 100], [180, 88], [120, 88]]),
    pecho: mandil,
  })
/** El de la oficina: lentes, corbata y prisa. */
export const godin = (k) =>
  gente(k, {
    pelo: pelo([[116, 98], [114, 80], [122, 64], [136, 56], [152, 58], [176, 59], [188, 76], [185, 98], [180, 84], [168, 72], [148, 70], [130, 80], [121, 88]]) + lentes(),
    pecho: fino([P.poli([[137, 146], [145, 158], [150, 152]]), P.poli([[163, 146], [155, 158], [150, 152]])]) + T(P.poli([[146, 153], [154, 153], [157, 192], [150, 201], [143, 192]], true), { cls: 'ln fino cabello', amp: 0.3 }),
    ropa: 'tapa',
  })
/** El que trabaja con audífonos: no oye nada. */
export const audifonos = (k) =>
  gente(k, {
    pelo:
      pelo([[116, 96], [112, 78], [121, 60], [132, 62], [140, 50], [152, 58], [166, 50], [174, 62], [186, 66], [187, 96], [180, 84], [164, 76], [148, 78], [130, 76], [121, 88]]) +
      T(P.arco(150, 98, 43, 188, 352, 11), { cls: 'ln', amp: 0.2 }) +
      T([P.rect(101, 90, 13, 26, 5), P.rect(186, 90, 13, 26, 5)], { cls: 'ln tapa', amp: 0.2 }),
    pecho: fino([P.suave([[128, 150], [138, 164], [150, 168], [162, 164], [172, 150]]), P.linea(144, 168, 143, 186, 3), P.linea(156, 168, 157, 186, 3)]),
  })
/** El taquero: paliacate amarrado y bigotón. */
export const taquero = (k) =>
  gente(k, {
    pelo:
      T(P.suave([[184, 78], [196, 70], [204, 76], [194, 82], [206, 88], [200, 95], [186, 86]], true), { cls: 'ln tapa', amp: 0.4 }) +
      T(P.suave([[115, 90], [116, 70], [130, 56], [150, 52], [170, 56], [184, 70], [185, 90], [150, 80]], true), { cls: 'ln tapa', amp: 0.4 }) +
      fino([[128, 72], [141, 63], [156, 68], [170, 65], [176, 78], [146, 74]].map(([x, y]) => P.circ(x, y, 1.6, 6))) +
      T(P.suave([[131, 118], [138, 110.5], [150, 113], [162, 110.5], [169, 118], [160, 117.5], [150, 116.5], [140, 117.5]], true), { cls: 'ln cabello', amp: 0.2 }),
    pecho: mandil,
    ropa: 'tapa',
  })

/** La doña que cobra: chongo, aretes y mandil. */
export const dona = (k) =>
  gente(k, {
    pelo:
      T(P.circ(150, 47, 15, 11), { cls: 'ln cabello', amp: 0.4 }) +
      fino([P.suave([[141, 42], [150, 39], [158, 44]]), P.suave([[140, 50], [150, 46.5], [160, 52]])], 'ln fino rizo') +
      pelo([[115, 106], [111, 86], [119, 68], [134, 58], [166, 58], [181, 68], [189, 86], [185, 106], [179, 92], [165, 78], [150, 73], [135, 78], [121, 92]]) +
      T([P.circ(114, 118, 3.4, 7), P.circ(186, 118, 3.4, 7)], { cls: 'ln fino papel', amp: 0.2 }),
    pecho: mandil + fino([P.suave([[128, 150], [139, 158], [150, 160], [161, 158], [172, 150]])]),
  })

/** Alguien de espaldas, en primer plano: solo se le ve la nuca. El origen es el centro de la cabeza. */
export const nuca = (cual = 0) =>
  T(P.suave([[-44, 46], [-36, 27], [-14, 18], [14, 18], [36, 27], [44, 46]]), { cls: 'ln tapa', amp: 0.3 }) +
  (cual === 0 ? T(P.circ(0, -20, 7.5, 8), { cls: 'ln cabello', amp: 0.3 }) : '') +
  T(P.circ(0, 0, 17, 14), { cls: 'ln cabello', amp: 0.4 }) +
  (cual === 1 ? T(P.suave([[-17, -3], [-15, -14], [0, -19], [15, -14], [17, -3], [0, 1]], true), { cls: 'ln tapa', amp: 0.3 }) + fino([P.arco(0, -3, 6, 200, 340, 6)]) : '') +
  (cual === 2 ? fino([P.suave([[-9, -13], [-6, 2], [-8, 14]]), P.suave([[2, -16], [3, 1], [1, 16]]), P.suave([[11, -11], [10, 3], [10, 12]])], 'ln fino rizo') : '')
