import Trazo from '../core/trazo-vivo.js'
import { L, raya } from './local-piezas.js'

// El pueblo de noche: donde empieza la presentación (intro.js) y donde termina (cortina.js). Todo
// se dibuja una sola vez, con el piso en y = 0, y luego nada más se desliza.

const { P, D, T, G, tramo, mezcla, salto, grados } = Trazo

/** Un azar que siempre sale igual. */
export const dado = (semilla) => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646

// cada cuánto se repite cada pieza
export const P_CALLE = 330
export const P_CERRO = 430
export const P_PIEDRA = 132
export const P_FRENTE = 390

/** Una cuadra. `tn` es lo empinado de la calle: las casas van derechas y se escalonan. */
export function cuadra(tn, n) {
  const casa = (x, w, h) => {
    const y = -(x + w) * tn
    return P.poli([[x, y - h], [x + w, y - h], [x + w, y + 16], [x, y + 16 + w * tn]], true)
  }
  const y = (x) => -x * tn
  const puerta = (x, w, h) => P.suave([[x, y(x) + 4], [x, y(x) - h + w * 0.5], [x + w * 0.16, y(x) - h + w * 0.14], [x + w / 2, y(x) - h], [x + w * 0.84, y(x) - h + w * 0.14], [x + w, y(x) - h + w * 0.5], [x + w, y(x) + 4]])
  const ventana = (x, h, w, a) => P.rect(x, y(x) - h, w, a, 1)
  const festones = Array.from({ length: 5 }, (_, i) => P.arco(20 + i * 8.4, y(20) - 57, 4.2, 180, 0, 5))
  return (
    // el tinaco y la antena, detrás de sus azoteas
    T([P.rect(24, y(86) - 122, 20, 21, 5), P.rect(262, y(326) - 127, 9, 12, 1)], { cls: 'ln tapa', amp: 0.2 }) +
    raya([L(34, y(86) - 126, 34, y(86) - 122, 2), L(300, y(326) - 113, 300, y(326) - 140, 4), L(292, y(326) - 136, 308, y(326) - 136, 3), L(295, y(326) - 130, 305, y(326) - 130, 3)], 'ln fino') +
    // las casas y la barda
    T([casa(4, 82, 102), casa(86, 64, 132), casa(150, 72, 48), casa(222, 104, 112)], { cls: 'ln tapa', amp: 0.45 }) +
    T([ventana(56, 74, 18, 24), P.rect(106, y(128) - 104, 24, 31, 1.5), ventana(296, 82, 17, 20)], { cls: 's0i-luz', amp: 0.15 }) +
    G(n + 'z', T([ventana(100, 44, 9, 13), ventana(133, 44, 9, 13), P.rect(236, y(282) - 92, 40, 17, 1.5), ventana(62, 36, 12, 17)], { cls: 's0i-luz', amp: 0.15 })) +
    raya(
      [
        L(0, y(86) - 97, 90, y(86) - 97, 4), L(83, y(150) - 126, 153, y(150) - 126, 4), L(219, y(326) - 107, 330, y(326) - 107, 4), L(86, y(150) - 62, 150, y(150) - 62, 4), L(147, y(222) - 43, 225, y(222) - 43, 4),
        puerta(24, 21, 47), L(34.5, y(34) + 2, 34.5, y(34) - 45, 3), puerta(107, 21, 46), L(117.5, y(117) + 2, 117.5, y(117) - 45, 3),
        L(65, y(56) - 74, 65, y(56) - 50, 3), L(56, y(56) - 62, 74, y(56) - 62, 3), L(118, y(128) - 104, 118, y(128) - 73, 3),
        // el balcón
        L(100, y(128) - 73, 136, y(128) - 73, 3), L(100, y(128) - 84, 136, y(128) - 84, 3), ...[103, 109, 115, 121, 127, 133].map((x) => L(x, y(128) - 84, x, y(128) - 73, 2)),
        // la cortina del negocio
        P.poli([[236, y(236) + 4], [236, y(282) - 68], [282, y(282) - 68], [282, y(282) + 4]]), ...[8, 16, 24, 32, 40, 48, 56].map((k) => L(237, y(282) - 68 + k, 281, y(282) - 68 + k, 3)),
      ],
      'ln fino', 0.25,
    ) +
    // el toldo, el letrero (una taza) y la maceta de la barda
    T(P.poli([[16, y(20) - 57], [22, y(20) - 69], [55, y(20) - 69], [62, y(20) - 57]], true), { cls: 'ln tapa', amp: 0.25 }) + raya(festones, 'ln', 0.15) +
    T(P.circ(296, y(296) - 46, 8.5, 11), { cls: 'ln tapa', amp: 0.25 }) +
    raya([P.poli([[292, y(296) - 49], [292.6, y(296) - 42.5], [298.6, y(296) - 42.5], [299.2, y(296) - 49], [292, y(296) - 49]]), P.arco(299, y(296) - 46.6, 2, -80, 90, 4)], 'ln fino', 0.1) +
    T([[-9, -15], [9, -14], [-4, -21], [5, -20], [0, -13]].map(([dx, dy]) => P.suave([[208, y(222) - 57], [208 + dx * 0.7 - 1.6, y(222) - 57 + dy * 0.6], [208 + dx, y(222) - 57 + dy], [208 + dx * 0.7 + 1.6, y(222) - 57 + dy * 0.55]], true)), { cls: 'ln fino tapa', amp: 0.3 }) +
    T(P.poli([[200, y(222) - 58], [216, y(222) - 58], [213.5, y(222) - 47], [202.5, y(222) - 47]], true), { cls: 'ln tapa', amp: 0.2 }) +
    // el poste
    T(P.poli([[158, y(150) - 84], [170, y(150) - 84], [205, y(190) + 12], [128, y(130) + 12]], true), { cls: 'cono', amp: 0 }) +
    raya([L(150, y(150) + 8, 150, y(150) - 90), P.suave([[150, y(150) - 90], [152, y(150) - 96], [160, y(150) - 96], [164, y(150) - 92]])], 'ln', 0.2) +
    T(P.poli([[157, y(150) - 91], [171, y(150) - 91], [168, y(150) - 84], [160, y(150) - 84]], true), { cls: 'ln s0i-luz', amp: 0.15 })
  )
}
/** El papel picado de esa cuadra, de azotea a azotea. */
export function picado(tn) {
  const [ax, ay] = [142, -150 * tn - 132]
  const [bx, by] = [236, -326 * tn - 106]
  const cae = (p) => [mezcla(ax, bx, p), mezcla(ay, by, p) + 20 * salto(p)]
  const papel = (p) => (([x, v]) => P.poli([[x - 5, v], [x + 5, v], [x + 5, v + 9], [x + 2.5, v + 12], [x, v + 9], [x - 2.5, v + 12], [x - 5, v + 9]], true))(cae(p))
  return raya(P.suave([0, 0.2, 0.4, 0.6, 0.8, 1].map(cae)), 'ln fino', 0.3) + T([0.1, 0.23, 0.36, 0.5, 0.64, 0.77, 0.9].map(papel), { cls: 'ln fino tapa', amp: 0.4 })
}
const PERFIL = [[0, -74], [34, -84], [70, -104], [112, -132], [154, -150], [200, -158], [246, -148], [292, -122], [338, -96], [386, -80], [430, -74]]
export function cerro() {
  const sobre = (x) => {
    const i = Math.max(0, PERFIL.findIndex((p) => p[0] >= x) - 1)
    return mezcla(PERFIL[i][1], PERFIL[i + 1][1], tramo(x, PERFIL[i][0], PERFIL[i + 1][0]))
  }
  const casitas = [[40, 16, 13, 14], [66, 14, 17, 22], [92, 18, 14, 12], [120, 15, 18, 26], [142, 17, 14, 10], [226, 18, 15, 14], [252, 14, 18, 24], [276, 18, 13, 10], [304, 15, 16, 20], [330, 17, 13, 8], [106, 18, 13, 48], [236, 17, 14, 46], [280, 16, 15, 44], [160, 18, 14, 40], [366, 15, 13, 10]]
  const base = ([x, , , d]) => sobre(x) + d
  return (
    T(D([...PERFIL, [430, -74], [430, 160], [430, 160], [0, 160], [0, 160], [0, -74]]), { cls: 's0i-cerro', amp: 0 }) +
    raya(P.suave(PERFIL), 'ln fino', 0.5) +
    // la iglesia
    T([P.poli([[176, -154], [176, -204], [182, -212], [188, -204], [188, -154]], true), P.poli([[190, -152], [190, -180], [212, -180], [212, -152]], true)], { cls: 'ln fino tapa', amp: 0.2 }) +
    raya([P.arco(201, -180, 9, 180, 360, 7), L(201, -189, 201, -197, 2), L(198, -194, 204, -194, 2), L(182, -212, 182, -220, 2), L(179, -217, 185, -217, 2), P.arco(182, -194, 2.6, 180, 360, 4)], 'ln fino', 0.12) +
    T(casitas.map((c) => P.poli([[c[0], base(c)], [c[0], base(c) - c[2]], [c[0] + c[1], base(c) - c[2]], [c[0] + c[1], base(c)]], true)), { cls: 'ln fino tapa', amp: 0.2 }) +
    T(casitas.map((c, i) => P.rect(c[0] + (i % 2 ? 3 : c[1] - 7), base(c) - c[2] + 4, 4, 4.6, 0.5)), { cls: 's0i-luz', amp: 0.05 })
  )
}
/** Las piedras de la calle: más grandes entre más cerca. */
export const empedrado = () => {
  const r = dado(29)
  const filas = [[8, 8, 7], [18, 11, 6], [32, 15, 5], [51, 21, 4], [77, 29, 3], [112, 40, 2]]
  return raya(
    filas.flatMap(([y, w, k]) => Array.from({ length: k }, (_, i) => (r() < 0.22 ? null : ((x, a) => P.suave([[x - a / 2, y], [x - a / 4, y - a * 0.2], [x + a / 4, y - a * 0.2], [x + a / 2, y]]))((P_PIEDRA * (i + 0.2 + 0.5 * r())) / k, w * (0.8 + 0.4 * r()))))).filter(Boolean),
    'ln fino', 0.25,
  )
}
/** Un maguey de la orilla, casi a contraluz. */
export const maguey = (x, s) =>
  T(
    [-74, 74, -52, 52, -28, 28, -4].map((a, i) => {
      const [c, d] = [Math.sin(grados(a)), Math.cos(grados(a))]
      const l = s * [46, 44, 54, 53, 60, 58, 64][i]
      const w = s * 6.4
      return P.suave([[x - d * w, -c * w], [x + c * l * 0.5 - d * w * 1.1, -d * l * 0.5 - c * w * 1.1], [x + c * l, -d * l + s * 7 * Math.abs(c)], [x + c * l * 0.5 + d * w * 1.1, -d * l * 0.5 + c * w * 1.1], [x + d * w, c * w]], true)
    }),
    { cls: 'ln tapa', amp: 0.5 },
  )

