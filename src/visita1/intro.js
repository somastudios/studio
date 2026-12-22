import Trazo from '../core/trazo-vivo.js'
import { actua, mezclaPose } from './reparto-trazo.js'
import { dueno } from './cortos-giro.js'
import { L, PALMA, PUNO, TALLE, aMedias, bola, brazo, entre, gato, mano, manco, mueveGato, raya, ruta, tubo } from './local-piezas.js'

// La intro de Soma: «Cuesta arriba». Un solo plano, sin cortes, que termina en el logo.
//
//   Espera (en bucle)  Una calle empinada, de noche. Un dueño sube jalando una maraña más grande
//                      que él, con su negocio atorado adentro: la caja, el reloj, los tickets, el
//                      teléfono y la calculadora. Jala tres veces. En la tercera se le regresa y
//                      lo arrastra. Se limpia el sudor, suena el teléfono y voltea a ver a quien
//                      lo mira.
//   Al toque           El punto azul nace en el dedo de quien tocó, toma vuelo y pega en la
//   0.62  golpe        maraña. Dos cuadros en negativo y todo se detiene un instante.
//   0.70  devana       El punto gira y el hilo se le enrolla: deja de ser rojo y de estar hecho
//                      bolas. Lo que traía atorado sale volando.
//   1.22  cierra       Queda el aro de Soma, enorme y quieto.
//   1.72  carrito      El aro cae al piso y resulta que es una rueda. Encima le caen la caja y,
//                      adentro, en orden, todo lo demás: un toc por cada cosa.
//   2.50  avanza       El dueño toma el carrito y sube caminando ligero. El pueblo prende sus luces.
//   3.45  clavado      La cámara se mete en la rueda hasta que el punto llena la pantalla de azul.
//   3.95  entrega      La portada sale del azul con el logo ya en su sitio (portada.js).
//
// Está armada por capas, como la animación de antes: el cielo, el cerro, las casas y la calle se
// dibujan una sola vez y nada más se deslizan (lo hace la tarjeta de video). La maraña y la carga
// son sus propias capas: ruedan enteras y hierven quince veces por segundo. Lo único que se vuelve
// a pintar en cada cuadro es el dueño. Con todo en un solo lienzo iba a la mitad de los cuadros.
//
// Nada está hecho para un tamaño: el lienzo mide lo que mide la pantalla y la cámara encuadra al
// dueño y su maraña. En vertical la cuesta es más empinada y se ve más pueblo hacia arriba.
//
// El punto es el de la presentación (no uno dibujado): `mueve(estado)` lo coloca en cada cuadro.
// Todo sale del reloj del motor y no guarda nada entre cuadros, así que se puede detener en
// cualquier instante con `Trazo.fija(s)` para revisarlo (scripts/intro.cjs).

const { P, D, T, G, tope, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, sacude, monta, pon, ve, forma, agita, duerme, corona, grados, TAU } = Trazo

// El logo, en proporciones: el aro mide 89.75 de radio en una caja de 200 y su línea 20.5; el
// punto, 72. Con el radio del aro se saca lo demás.
const GROSOR = 20.5 / 89.75
const PUNTO = 72 / 89.75

const LATE = 15 // cuántas veces por segundo se redibujan la maraña y la carga
const S = 0.42 // la gente: de la cabeza a los pies mide 112
const RB = 60 // la maraña
const R1 = 44 // el aro recién cerrado, en grande
const RW = 26 // la rueda
const EJE = RW * (1 + GROSOR / 2) // a qué altura queda su centro
const P_CALLE = 330 // cada cuánto se repite la cuadra
const P_CERRO = 430
const P_PIEDRA = 132
const P_FRENTE = 390

// ── Los tiempos del corto, en segundos desde el toque ──
const VUELA = 0.34
const PEGA = 0.62
const GIRA = 0.7
const CIERRA = 1.22
const CAE = 1.52
const RUEDA = 1.72
const LLEGAN = [1.88, 2.0, 2.1, 2.2, 2.3] // la caja y lo que va adentro
const TOMA = 2.4
const ANDA = 2.55
const CLAVA = 3.45
const CUBRE = 3.95

/** Qué suena y en qué segundo: [sonido, segundo, cómo]. */
export const SUENA = [
  ['golpe', PEGA],
  ['tuerce', GIRA + 0.02],
  ['suelta', CIERRA],
  ['golpe', RUEDA, { vol: 0.45, tono: 3 }],
  ['toc', LLEGAN[0], { vol: 0.7 }],
  ...[0, 4, 7, 12].map((tono, i) => ['anota', LLEGAN[i + 1], { vol: 0.55, tono: tono - 7 }]),
  ['aro', TOMA],
]
/** Lo que tarda en llenar la pantalla de azul. */
export const DURA = CUBRE

const CICLO = 7.4 // el bucle de la espera
const AVANCE = 30 // lo que sube en cada vuelta: poco

// El azar de siempre: la maraña sale igual en todas las pantallas.
const dado = (semilla) => () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646

// ═══════════════ La maraña que se vuelve aro ═══════════════
const NP = 37
const VUELTAS = 2
/** Tres hilos: el de adelante rodea la orilla y amarra todo; los otros dos cruzan por dentro. Al
 *  devanarse, sus saltos se acortan hasta dar vueltas parejas: el aro. [semilla, salto, azar, orilla] */
const HILOS = [[11, 1.35, 1.0, 0.74], [47, 2.1, 1.5, 0.4], [83, 1.7, 1.2, 0.62]].map(([semilla, brinca, azar, orilla]) => {
  const r = dado(semilla)
  let a = r() * TAU
  return Array.from({ length: NP }, () => ((a += brinca + azar * r()), { a, r: orilla + (1.04 - orilla) * r() }))
})
/** El hilo `i`: `p` va de enredado a devanado y `giro` son sus vueltas. */
function marana(i, p, R, giro = 0) {
  const m = HILOS[i][NP >> 1].a
  return HILOS[i].map(({ a, r }, j) => {
    const orden = ((j - (NP >> 1)) / NP) * TAU * VUELTAS + m
    const g = mezcla(a, orden, p) + giro
    const l = R * mezcla(r, 1, p)
    return [Math.cos(g) * l, Math.sin(g) * l]
  })
}

// ═══════════════ Lo que trae atorado ═══════════════
// Cada cosa se dibuja alrededor de (0, 0), parada como va en el carrito.
const COSAS = {
  caja: () =>
    T(P.rect(-46, -16, 92, 32, 2), { cls: 'ln tapa', amp: 0.35 }) +
    raya([L(-45, -5.4, 45, -5.4), L(-45, 5.2, 45, 5.2)], 'ln fino', 0.3) +
    T([P.rect(-42, -16, 6, 32, 1), P.rect(36, -16, 6, 32, 1)], { cls: 'ln fino tapa', amp: 0.2 }),
  reloj: (n) =>
    T([L(-6, -14.5, -9, -18, 3), L(6, -14.5, 9, -18, 3)], { cls: 'ln', amp: 0.15 }) +
    T(P.circ(0, 0, 14, 14), { cls: 'ln tapa', amp: 0.35 }) +
    raya([0, 90, 180, 270].map((a) => L(Math.cos(grados(a)) * 11.4, Math.sin(grados(a)) * 11.4, Math.cos(grados(a)) * 9, Math.sin(grados(a)) * 9, 2)), 'ln fino', 0.1) +
    G(n + 'h', T(L(0, 0, 0, -5.6, 3), { cls: 'ln', amp: 0.1 })) +
    G(n + 'm', T(L(0, 0, 0, -8.6, 3), { cls: 'ln', amp: 0.1 })),
  tickets: (n) => [-1, 0, 1].map((i) => G(n + 't' + (i + 1), T(P.poli([[-7, 15], [-7, -15], [7, -15], [7, 15], [3.5, 12.6], [0, 15], [-3.5, 12.6]], true), { cls: 'ln papel', amp: 0.25 }) + raya([L(-4.2, -10.5, 4.2, -10.5, 3), L(-4.2, -6, 2.4, -6, 3), L(-4.2, -1.5, 3.6, -1.5, 3)], 'ln tintero', 0.12))).join(''),
  telefono: (n) =>
    T(P.rect(-9.5, -17, 19, 34, 3.6), { cls: 'ln tapa', amp: 0.2 }) +
    T(P.rect(-7, -13.6, 14, 25, 1.6), { cls: 'ln papel', amp: 0.1 }) +
    raya([P.circ(-2.6, -8.4, 2, 7), L(1.6, -8.4, 4.8, -8.4, 2), P.rect(-4.8, -3.6, 9.6, 4.4, 1.6), P.rect(-4.8, 3, 7, 4.4, 1.6)], 'ln tintero', 0.08) +
    [0, 1, 2].map((i) => T([P.arco(0, 0, 17 + i * 5, -146 + i * 3, -108 - i * 3, 5), P.arco(0, 0, 17 + i * 5, -72 + i * 3, -34 - i * 3, 5)], { cls: 'ln fino', amp: 0.2, n: n + 'o' + i })).join(''),
  calculadora: () =>
    T(P.rect(-11, -15, 22, 30, 2.6), { cls: 'ln tapa', amp: 0.25 }) +
    T(P.rect(-7.8, -11.8, 15.6, 6.6, 1.2), { cls: 'ln papel', amp: 0.1 }) +
    raya([-5.6, 0, 5.6].flatMap((x) => [-0.8, 4.2, 9.2].map((y) => P.circ(x, y, 1, 6))), 'ln fino', 0.06),
}
const NOMBRES = ['caja', 'reloj', 'tickets', 'telefono', 'calculadora']
// dónde va cada una: enredada (en la maraña) y en orden (sobre el carrito, con el eje en 0, 0)
const ENREDADA = [[-10, 27, -14], [33, -31, 18], [-43, -14, -62], [-9, -47, -14], [45, 14, 34]]
const EN_ORDEN = [[0, -23], [-26, -46], [-7, -48], [12, -50], [31, -46]]

// ═══════════════ El pueblo ═══════════════
/** Una cuadra. `tn` es lo empinado de la calle: las casas van derechas y se escalonan. */
function cuadra(tn, n) {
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
function picado(tn) {
  const [ax, ay] = [142, -150 * tn - 132]
  const [bx, by] = [236, -326 * tn - 106]
  const cae = (p) => [mezcla(ax, bx, p), mezcla(ay, by, p) + 20 * salto(p)]
  const papel = (p) => (([x, v]) => P.poli([[x - 5, v], [x + 5, v], [x + 5, v + 9], [x + 2.5, v + 12], [x, v + 9], [x - 2.5, v + 12], [x - 5, v + 9]], true))(cae(p))
  return raya(P.suave([0, 0.2, 0.4, 0.6, 0.8, 1].map(cae)), 'ln fino', 0.3) + T([0.1, 0.23, 0.36, 0.5, 0.64, 0.77, 0.9].map(papel), { cls: 'ln fino tapa', amp: 0.4 })
}
const PERFIL = [[0, -74], [34, -84], [70, -104], [112, -132], [154, -150], [200, -158], [246, -148], [292, -122], [338, -96], [386, -80], [430, -74]]
function cerro() {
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
const empedrado = () => {
  const r = dado(29)
  const filas = [[8, 8, 7], [18, 11, 6], [32, 15, 5], [51, 21, 4], [77, 29, 3], [112, 40, 2]]
  return raya(
    filas.flatMap(([y, w, k]) => Array.from({ length: k }, (_, i) => (r() < 0.22 ? null : ((x, a) => P.suave([[x - a / 2, y], [x - a / 4, y - a * 0.2], [x + a / 4, y - a * 0.2], [x + a / 2, y]]))((P_PIEDRA * (i + 0.2 + 0.5 * r())) / k, w * (0.8 + 0.4 * r()))))).filter(Boolean),
    'ln fino', 0.25,
  )
}
/** Un maguey de la orilla, casi a contraluz. */
const maguey = (x, s) =>
  T(
    [-74, 74, -52, 52, -28, 28, -4].map((a, i) => {
      const [c, d] = [Math.sin(grados(a)), Math.cos(grados(a))]
      const l = s * [46, 44, 54, 53, 60, 58, 64][i]
      const w = s * 6.4
      return P.suave([[x - d * w, -c * w], [x + c * l * 0.5 - d * w * 1.1, -d * l * 0.5 - c * w * 1.1], [x + c * l, -d * l + s * 7 * Math.abs(c)], [x + c * l * 0.5 + d * w * 1.1, -d * l * 0.5 + c * w * 1.1], [x + d * w, c * w]], true)
    }),
    { cls: 'ln tapa', amp: 0.5 },
  )

// ═══════════════ El dueño ═══════════════
const quien = (k) =>
  [0, 1].map((i) => T(D(Array.from({ length: 14 }, (_, j) => [j, j % 3])), { cls: 'ln tapa', amp: 0.25, n: k + 'l' + i }) + G(k + 'z' + i, T(P.suave([[-6, 2.6], [-6.2, -1.4], [-2, -3.4], [3, -2.6], [8, -0.6], [9.4, 2.6]], true), { cls: 'ln cabello', amp: 0.15 }))).join('') +
  G(k + 'W', `<g class="ps" transform="scale(${S}) translate(-150 -214)">${dueno(k)}${G(k + 'md', T(P.poli([[109, 200], [191, 200], [194, 262], [106, 262]], true), { cls: 'ln tapa', amp: 0.4 }) + raya([L(136, 220, 164, 220, 3), L(136, 220, 138, 238, 3), L(164, 220, 162, 238, 3), L(138, 238, 162, 238, 3)], 'ln fino tenue'))}</g>`)
/** Una pierna de la cadera al pie: la rodilla se dobla sola, hacia adelante. */
function pierna(q, n, cad, pie, giro) {
  const [dx, dy] = [pie[0] - cad[0], pie[1] - cad[1]]
  const d = Math.hypot(dx, dy) || 0.01
  const l = Math.max(23.6, d * 0.505)
  const h = Math.sqrt(l * l - (d * d) / 4)
  const c = [cad[0] + dx / 2 + (dy / d) * h * 1.7, cad[1] + dy / 2 - (dx / d) * h * 1.7]
  const eje = Array.from({ length: 7 }, (_, i) => ((p) => [0, 1].map((j) => (1 - p) ** 2 * cad[j] + 2 * p * (1 - p) * c[j] + p * p * pie[j]))(i / 6))
  forma(q(n), tubo(eje, (p) => 9.6 - 1.6 * p))
  pon(q(n.replace('l', 'z')), { x: pie[0] + 1, y: pie[1] + 1.4, r: giro })
}
/** Dónde está un pie que da pasos: [[despega, pisa, dónde, alto]…]. Con alto 0, se arrastra. */
function pisa(t, u, pasos) {
  let h = 0
  for (const [a, b, a_u, alto = 7] of pasos) {
    if (t <= a) break
    const p = tramo(t, a, b)
    h = p < 1 ? alto * salto(p) : 0
    u = mezcla(u, a_u, alto ? suave(p) : acelera(p))
  }
  return [u, h]
}

const CARA = { gira: 0, mira: [2.6, -0.8], abre: 1, feliz: 0, cejas: [0, 4, 0, -4], boca: [0, -0.2, 0], rubor: 0, gota: -1, pelo: 0, resp: 0 }
const SUSTO = { mira: [0, 0], abre: 1.42, cejas: [-6.5, -4, -6.5, 4], boca: [0, 0, 0.5], feliz: 0 }

/**
 * La espera en el segundo t: dónde va cada quien, en unidades a lo largo de la cuesta. Cada vuelta
 * termina como empezó, pero 30 más arriba: así sube para siempre y el pueblo nunca se repite igual.
 */
function espera(s, junto = 0) {
  const n = Math.floor(s / CICLO)
  const t = s - n * CICLO
  const u = n * AVANCE
  // cuánto se esfuerza: tres jalones, cada uno más fuerte
  const jala = Math.max(0.6 * entre(t, 0.46, 0.62, 1.1, 1.36), 0.8 * entre(t, 1.66, 1.8, 2.26, 2.5), entre(t, 2.78, 2.92, 3.62, 3.7))
  const tiembla = entre(t, 2.95, 3.1, 3.6, 3.66) * Math.sin(t * 61)
  const resbala = entre(t, 3.66, 3.74, 4.2, 4.42)
  const mira = entre(t, 4.72, 4.95, 6.3, 6.55) // voltea a ver a quien lo mira
  const suena = entre(t, 5.28, 5.34, 5.86, 5.92)
  const deReojo = entre(t, 5.36, 5.5, 5.88, 6.02) // y de reojo, el teléfono
  const seca = entre(t, 4.62, 4.9, 5.2, 5.5)
  const bolaU = ruta(t, [[0, 0], [0.62, 0], [1.15, 20], [1.4, 18], [1.78, 18], [2.3, 42], [2.55, 40], [2.95, 41], [3.3, 54], [3.64, 55], [4.28, 25, acelera], [4.42, 31], [4.62, 30], [CICLO, 30]])
  const m = {
    u: ruta(t, [[0, 107], [0.34, 104], [0.6, 123], [1.15, 142], [1.45, 138], [1.62, 136], [1.78, 144], [2.3, 166], [2.58, 162], [2.72, 160], [2.9, 169], [3.3, 181], [3.64, 183], [4.28, 141, acelera], [4.55, 139], [6.5, 139], [CICLO, 137]]) + 0.7 * tiembla,
    alto: ruta(t, [[0, 44], [0.34, 45], [0.6, 38.5], [1.15, 39], [1.45, 43], [1.78, 38], [2.3, 37.5], [2.58, 43], [2.9, 37], [3.3, 36], [3.64, 35], [4.28, 37], [4.5, 44], [CICLO, 44]]) + 0.7 * Math.sin(t * 2.3) * (1 - jala),
    r: ruta(t, [[0, 7], [0.34, -5], [0.6, 25], [1.15, 28], [1.45, 13], [1.62, 8], [1.78, 27], [2.3, 31], [2.58, 15], [2.72, 9], [2.9, 31], [3.3, 35], [3.64, 37], [3.82, -13], [4.28, -23], [4.5, 7], [4.8, 3], [6.4, 2], [CICLO, 7]]) + 0.8 * tiembla,
    pies: [
      pisa(t, 93, [[0.86, 1.06, 113], [2.0, 2.2, 139], [3.02, 3.22, 159], [3.68, 4.28, 129, 0], [6.7, 6.92, 123, 4]]),
      pisa(t, 119, [[0.4, 0.6, 137], [1.62, 1.8, 159], [2.74, 2.92, 181], [3.68, 4.28, 153, 0], [6.98, 7.18, 149, 4]]),
    ],
  }
  const manos = {
    d: ruta(t, [[0, [12, -17]], [4.5, [12, -17]], [4.9, [13, -54]], [5.2, [-5, -57]], [5.55, [12, -17]], [CICLO, [12, -17]]]),
    i: [3, -12],
  }
  m.u += u + junto
  for (const p of m.pies) p[0] += u + junto
  const pose = {
    ...CARA,
    gira: -0.55 * m.r + ruta(t, [[0, 0], [4.7, 0], [4.95, -4], [5.36, -4], [5.5, -9], [5.88, -9], [6.1, -3], [6.5, 0], [CICLO, 0]]) + 5 * campana(t, 4.45, 0.2),
    mira: [mezcla(mezcla(2.6, 0, mira), -3, deReojo), mezcla(mezcla(-0.8, 0.2, mira), 1.6, deReojo)],
    abre: (1 - 0.62 * jala) * (1 - 0.7 * campana(t, 4.5, 0.22)) * (1 - 0.92 * campana(t, 5.1, 0.07)) * (1 - 0.92 * campana(t, 6.2, 0.07)) * (1 + 0.35 * resbala),
    cejas: [2 * jala - 5 * resbala - 2.6 * mira, 4 + 15 * jala - 6 * resbala - 16 * mira, 2 * jala - 5 * resbala - 2.6 * mira, -4 - 15 * jala + 6 * resbala + 16 * mira],
    boca: [0, -0.2 - 0.75 * jala - 0.2 * mira, 0.42 * jala + 0.55 * resbala + 0.5 * campana(t, 4.52, 0.22)],
    rubor: entre(t, 2.8, 3.2, 4.6, 5.4),
    gota: t > 2.95 && t < 3.95 ? tramo(t, 2.95, 3.95) : t > 4.2 && t < 5 ? tramo(t, 4.2, 5) : -1,
    pelo: 5 * resbala * Math.sin(t * 24),
    resp: 0.012 * Math.sin(t * 2.4) + 0.03 * Math.sin(t * 9) * entre(t, 4.2, 4.4, 5.6, 6.4),
  }
  return { t, u, bolaU: bolaU + u, m, manos, pose, jala, resbala, tiembla, suena, seca }
}

/** Al tocar, el tiempo se frena: la espera sigue, pero casi detenida. */
const camaraLenta = (k) => {
  const x = Math.min(1, k / 0.25)
  return Math.min(k, 0.25) - 0.225 * (x ** 3 - x ** 4 / 2) + 0.1 * Math.max(0, k - 0.25)
}
/** Lo que han avanzado el dueño y su carrito desde que arrancan. */
const andado = (k) => {
  const x = Math.max(0, k - ANDA)
  return x < 0.45 ? (155 * x * x) / 0.9 : 155 * (x - 0.225)
}
const afuera = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)) // sale rápido y llega suave

/**
 * Monta la intro en un <div> vacío. Se queda esperando hasta que alguien llame a `toca(x, y)`.
 *  · `mueve(estado)` coloca el punto azul: { x, y, d, r, sx, sy } en pixeles.
 *  · `inunda({ x, y, r })` pinta un círculo azul de ese radio, encima de todo.
 *  · `alCubrir()` avisa que la pantalla ya es azul: la portada quita esto y sale de ahí.
 *  · `t0` es el segundo del reloj en que empieza (para revisarla cuadro por cuadro).
 */
export function montaIntro(svg, { mueve, inunda, alCubrir, t0 = null } = {}) {
  let [W, H] = [1440, 810]
  let [th, sn, cs, tn] = [0, 0, 1, 0]
  let z0 = 1
  let parado = false // ya cubrió: no se calcula más
  let toque = null // { t, x, y, en }
  let ya = 0
  const vertical = () => W < H
  const junto = () => (vertical() ? -20 : 0) // en vertical el dueño va más pegado a la maraña
  /** Un punto de la calle: `u` a lo largo de la cuesta y `h` de alto (derecho desde el piso). */
  const en = (u, h = 0) => [u * cs - h * sn, -u * sn - h * cs]

  const cuantas = () => ({ calle: vertical() ? 3 : 4, cerro: 3, piedra: vertical() ? 4 : 6, frente: 3 })
  const varias = (n, k, f) => Array.from({ length: k }, (_, i) => G(n + i, f(i))).join('')
  /** Una capa del fondo: se dibuja una vez y luego solo se desliza. */
  const capa = (n, dentro, cls = '') => `<svg class="s0i-capa ${cls}" data-n="${n}">${dentro}</svg>`
  function dibuja() {
    const k = cuantas()
    const r = dado(7)
    const estrella = (i) => `<circle class="lleno" data-n="e${i}" cx="${(r() * 100).toFixed(1)}%" cy="${(3 + r() * (vertical() ? 34 : 40)).toFixed(1)}%" r="${(0.8 + r() * 1.3).toFixed(2)}" opacity="${(0.25 + r() * 0.5).toFixed(2)}"/>`
    const nubes = [[P.suave([[-44, 0], [-30, -7], [-14, -4], [2, -11], [20, -5], [44, 0]]), L(-26, 6, 30, 6, 4)], [P.suave([[-34, 0], [-22, -5], [-8, -3], [6, -8], [20, -4], [34, 0]]), L(-20, 5, 22, 5, 4)]]
    return (
      `<svg class="s0i-todo" data-n="cielo">${Array.from({ length: 22 }, (_, i) => estrella(i)).join('')}${G('luna', '<circle class="s0i-halo" r="46"/>' + T(P.circ(0, 0, 24, 18), { cls: 'ln s0i-luna', amp: 0.4 }) + raya([P.arco(-7, -6, 5, 20, 300, 7), P.arco(8, 5, 3.4, 0, 280, 6), P.arco(2, -14, 2.4, 40, 320, 5)], 'ln fino tenue', 0.2))}</svg>` +
      nubes.map((n, i) => capa('nube' + i, raya(n, 'ln fino', 0.6), 's0i-lejos')).join('') +
      capa('lejos', varias('ce', k.cerro, cerro), 's0i-lejos') +
      capa('casas', varias('ca', k.calle, (i) => cuadra(tn, 'ca' + i)), 's0i-casas') +
      capa('vivas', varias('pp', k.calle, () => picado(tn)) + gato('gt'), 's0i-casas') +
      capa('calle', G('suelo', T(P.poli([[-520, 520 * tn], [520, -520 * tn], [520, 520], [-520, 520]], true), { cls: 's0i-suelo', amp: 0 })) + `<g class="s0i-piedras">${varias('pi', k.piedra, empedrado)}</g>` + G('raya', T(L(-520, 520 * tn, 520, -520 * tn, 52), { cls: 'ln', amp: 0.5 }))) +
      // la noche: apaga el pueblo entero de un jalón, sin que se transparente lo que hay detrás
      '<i class="s0i-noche" data-n="noche"></i>' +
      // la carga: la caja y sus cosas cuando ya no están enredadas
      capa('carga', [1, 2, 3, 4, 0].map((i) => G('co' + i, COSAS[NOMBRES[i]]('co' + i))).join(''), 's0i-viva') +
      // la maraña, con todo lo que trae atorado; de adentro sale el aro
      capa(
        'bola',
        G('fondoB', T(P.circ(0, 0, RB * 0.95, 22), { cls: 'luz', amp: 1 })) +
          [2, 1].map((i) => G('h' + i, T(D(marana(i, 0, RB)), { cls: 's0i-hilo' + (i > 1 ? ' s0i-hilo--atras' : ''), amp: 0.7, n: 'hi' + i }))).join('') +
          G('enredo', [1, 2, 3, 4, 0].map((i) => G('en' + i, COSAS[NOMBRES[i]]('en' + i))).join('')) +
          G('fondoA', T(P.circ(0, 0, 1, 18), { cls: 'luz', amp: 0 })) +
          G('h0', T(D(marana(0, 0, RB)), { cls: 's0i-hilo', amp: 0.7, n: 'hi0' })),
        's0i-viva',
      ) +
      `<svg class="s0i-todo" data-n="escena">` +
      G(
        'mundo',
        varias('po', 5, () => T(P.circ(0, 0, 5, 9), { cls: 'ln fino tapa', amp: 0.5 })) +
          // los cabos sueltos
          [0, 1, 2].map((i) => T(D(Array.from({ length: 7 }, (_, j) => [j, j % 2]), false), { cls: 's0i-hilo', amp: 0.3, n: 'su' + i })).join('') +
          G('onda', T(P.circ(0, 0, 50, 24), { cls: 'ln fino', amp: 0.6 })) +
          G('r1', corona('r1c', 11, 60, 84)) + G('r2', corona('r2c', 14, 58, 80)) +
          // el dueño, la cuerda y sus brazos
          T(D([[0, 0], [1, 0], [2, 0], [3, 0]], false), { cls: 'ln s0i-asa', amp: 0.2, n: 'asa' }) +
          quien('q') +
          T(D(Array.from({ length: 14 }, (_, j) => [j, j % 2]), false), { cls: 's0i-hilo s0i-hilo--cuerda', amp: 0.25, n: 'cuerda' }) +
          brazo('bi') + brazo('bd'),
      ) +
      T(D(Array.from({ length: 16 }, (_, j) => [j, j % 2])), { cls: 'azul s0i-estela', amp: 0, n: 'estela' }) +
      '</svg>' +
      capa('frente', varias('fr', k.frente, () => maguey(0, 1) + maguey(250, 0.72)), 's0i-frente')
    )
  }

  // ── La cámara: [x, y del mundo, acercamiento, x, y de la pantalla] ──
  const deEspera = (c) => {
    const [x, y] = en(c + 52)
    return [x, y - (vertical() ? 40 : 47), z0, W * 0.5, H * (vertical() ? 0.635 : 0.57)]
  }
  const mezclaCam = (a, b, p) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p), a[2] * (b[2] / a[2]) ** p, mezcla(a[3], b[3], p), mezcla(a[4], b[4], p)]
  let cam = [0, 0, 1, 0, 0]
  const aPantalla = ([x, y]) => [cam[3] + (x - cam[0]) * cam[2], cam[4] + (y - cam[1]) * cam[2]]
  /** Dónde va la cámara en la espera: a la mitad entre la orilla de la maraña y la espalda del dueño, así siempre caben los dos. */
  const sigue = (E) => (E.bolaU - 74 + E.m.u + 32) / 2 - 52

  /** Acomoda una capa: (x, y) es lo que se corre en el mundo, `hondo` cuánto le toca del acercamiento (1 todo). */
  function desliza(el, x, y, hondo, o = 1) {
    const [cx, cy, z, px, py] = cam
    const e = z0 * (z / z0) ** hondo
    const t = `translate3d(${(px + (x - cx) * e).toFixed(2)}px,${(py + (y - cy) * e).toFixed(2)}px,0) scale(${e.toFixed(4)})`
    if (t !== el._t) el.style.transform = el._t = t
    tenue(el, o)
  }
  /** La opacidad de una capa entera; en cero ni se calcula ni se compone. */
  function tenue(el, o) {
    o = Math.round(tope(o) * 100) / 100
    if (o === el._o) return
    if (!o !== !el._o || el._o === undefined) duerme(el, !o)
    el._o = o
    el.style.opacity = o
  }

  function pintaMundo(q, t, c, k) {
    const [cx, cy, z, px, py] = cam
    const ancho = (W / 2 + Math.abs(px - W / 2)) / Math.min(z, z0) / cs
    q('mundo').setAttribute('transform', `translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${z.toFixed(4)}) translate(${(-cx).toFixed(3)} ${(-cy).toFixed(3)})`)
    // el pueblo se apaga mientras el hilo se devana, para que el aro se lea solo; luego prende sus luces
    const noche = k < 0 ? 0 : Math.max(0.88 * suave(tramo(k, GIRA, 1.05)) * (1 - suave(tramo(k, 1.5, 1.85))), tramo(k, CLAVA + 0.12, CLAVA + 0.34))
    tenue(q('noche'), noche)
    const K = cuantas()

    // las casas se vienen un poco con la cámara: están al otro lado de la calle
    const lado = c * 0.18
    const n0 = Math.floor((c - lado - ancho - 20) / (P_CALLE / cs))
    const luces = k < 0 ? 0 : suave(tramo(k, ANDA - 0.1, ANDA + 0.5))
    for (let i = 0; i < K.calle; i++) {
      const [x, y] = en(((n0 + i) * P_CALLE) / cs, 17)
      pon(q('ca' + i), { x, y })
      ve(q('ca' + i + 'z'), luces)
      pon(q('pp' + i), { x, y, ox: 190, oy: -190 * tn - 120, sx: 1, sy: 1 + 0.07 * Math.sin(t * 1.9 + n0 + i), r: 0.9 * Math.sin(t * 1.3 + n0 + i) })
    }
    // el gato vive en una de cada tres bardas
    const cual = Array.from({ length: K.calle }, (_, i) => i).find((i) => (((n0 + i) % 3) + 3) % 3 === 0)
    const seVe = cual !== undefined && noche < 0.8
    duerme(q('gt'), !seVe)
    if (seVe) {
      const [x, y] = en(((n0 + cual) * P_CALLE) / cs, 17)
      mueveGato(q, t, { n: 'gt', x: x + 172, y: y - 222 * tn - 48, s: 0.72, susto: k < 0 ? 0 : golpe(k, PEGA, 0.6), voltea: 1 })
    }
    for (const n of ['casas', 'vivas']) desliza(q(n), lado * cs, -lado * sn, 0.85)

    // el cerro no sube con la cámara: por eso se siente lejos
    const nc = Math.floor((cx * 0.3 - ancho - 20) / P_CERRO)
    const [, base] = en(c + 52)
    for (let i = 0; i < K.cerro; i++) pon(q('ce' + i), { x: (nc + i) * P_CERRO })
    desliza(q('lejos'), cx * 0.7, base + (cy - base) * 0.25 + (vertical() ? -78 : -6), 0.45)

    // la calle
    const ns = Math.round(cx / 120)
    pon(q('suelo'), { x: ns * 120, y: -ns * 120 * tn })
    pon(q('raya'), { x: ns * 120, y: -ns * 120 * tn })
    const np = Math.floor((c - ancho - 10) / P_PIEDRA)
    for (let i = 0; i < K.piedra; i++) {
      const [x, y] = en((np + i) * P_PIEDRA)
      pon(q('pi' + i), { x, y, r: -th })
    }
    desliza(q('calle'), 0, 0, 1)

    // los magueyes de la orilla pasan más rápido que nosotros
    const nf = Math.floor((cx * 1.35 - ancho * 1.1) / P_FRENTE)
    for (let i = 0; i < K.frente; i++) pon(q('fr' + i), { x: (nf + i) * P_FRENTE })
    desliza(q('frente'), -cx * 0.35, cy + (H - py) / z + 9, 1, (k > 0.9 && k < 1.6) || k > CLAVA ? 0 : 1)

    // el cielo, en pixeles
    const w = z0 * (vertical() ? 1.15 : 0.95)
    pon(q('luna'), { x: W * (vertical() ? 0.24 : 0.2), y: H * (vertical() ? 0.17 : 0.2), sx: w })
    for (const i of [0, 1]) {
      const largo = W + 180 * z0
      const x = ((((t * (i ? 5 : 8) * z0 + largo * (i ? 0.62 : 0.2)) % largo) + largo) % largo) - 90 * z0
      const el = q('nube' + i)
      el.style.transform = `translate3d(${x.toFixed(2)}px,${(H * (vertical() ? [0.12, 0.27][i] : [0.11, 0.3][i])).toFixed(1)}px,0) scale(${(w * 0.9).toFixed(3)})`
    }
    // las estrellas titilan de a una por cuadro
    const e = Math.floor(t * 60) % 22
    if (e < 8) q('e' + e).setAttribute('opacity', (0.4 + 0.35 * Math.sin(t * (1.2 + e * 0.3) + e * 2)).toFixed(2))
  }

  /** Una capa que se dibuja alrededor de su propio centro: rueda y se aplasta entera, sin volver a pintarse. */
  function planta(el, [x, y], { sx = 1, sy = 1, r = 0 }) {
    const [X, Y] = aPantalla([x, y])
    const z = cam[2]
    const t = `translate3d(${X.toFixed(2)}px,${Y.toFixed(2)}px,0) scale(${(z * sx).toFixed(4)},${(z * sy).toFixed(4)}) rotate(${r.toFixed(2)}deg)`
    if (t !== el._t) el.style.transform = el._t = t
  }
  /** La maraña (o el aro). `p` va de enredado a devanado y `grueso`, de hilo a logo. */
  function pintaBola(q, { c, R, giro = 0, p = 0, grueso = 0, sx = 1, sy = 1 }) {
    planta(q('bola'), c, { sx, sy, r: (giro * 180) / Math.PI })
    for (const i of [0, 1, 2]) {
      const hay = i === 0 ? 1 : 1 - tramo(grueso, 0, 0.6)
      ve(q('h' + i), hay)
      if (hay) forma(q('hi' + i), marana(i, p, R))
      agita(q('hi' + i), mezcla(1, 0.55, p))
    }
    q('hi0').style.strokeWidth = grueso > 0 ? `${mezcla(1.7, GROSOR * R, grueso).toFixed(2)}px` : ''
    pon(q('fondoB'), { sx: R / RB, o: grueso > 0.5 ? 0 : 1 })
    pon(q('fondoA'), { sx: R, o: grueso > 0.5 ? 1 : 0 })
  }
  const ROJO = [255, 75, 58]
  const BLANCO = [239, 236, 228]
  let tinte = -1
  function tine(q, p) {
    if (p === tinte) return
    tinte = p
    for (const i of [0, 1, 2]) q('hi' + i).style.stroke = p ? `rgb(${ROJO.map((v, j) => Math.round(mezcla(v, BLANCO[j], p))).join(' ')})` : ''
  }
  /** Las cosas por dentro: el reloj corre, los tickets se abanican y el teléfono suena. `n` es 'en' (enredadas) o 'co' (sueltas). */
  function detalles(q, n, t, prisa, suena, orden) {
    t = Math.floor(t * LATE) / LATE // al paso del hervor, para no repintar de más
    pon(q(n + '1h'), { r: (t * (prisa ? 150 : 20)) % 360 })
    pon(q(n + '1m'), { r: (t * (prisa ? 900 : 120)) % 360 })
    for (const i of [0, 1, 2]) {
      pon(q(n + '2t' + i), { x: mezcla((i - 1) * 6, (i - 1) * 2.4, orden), y: mezcla(Math.abs(i - 1) * 3, (i - 1) * -1.6, orden), r: mezcla((i - 1) * 24 + 4 * Math.sin(t * 5 + i), 0, orden), oy: 15 })
      ve(q(n + '3o' + i), suena * (0.5 + 0.5 * Math.sin(t * 22 - i * 1.6)))
    }
  }

  function pintaDueno(q, m, manos, pose) {
    const [px, py] = en(m.u)
    const de = { x: px, y: py - m.alto, s: S, r: m.r, o: 1 }
    const g = grados(m.r)
    const cu = (x, y) => [de.x + x * Math.cos(g) - y * Math.sin(g), de.y + x * Math.sin(g) + y * Math.cos(g)]
    if (!q('qtorso')._talle) {
      q('qtorso')._talle = true
      forma(q('qtorso'), TALLE)
      forma(q('qtinte'), TALLE)
      forma(q('qtblq'), TALLE.map(([x, y]) => [x + 6, y + 6]))
      manco(q, 'q')
    }
    m.pies.forEach(([u, h], i) => {
      const [fx, fy] = en(u, h)
      pierna(q, 'ql' + i, cu(i ? 4.6 : -4.6, -1), [fx, fy - 3.6], -th + (h > 0.5 ? 9 : 0))
    })
    pon(q('qW'), { x: de.x, y: de.y, r: m.r })
    pon(q('qmd'), { ox: 150, oy: 204, r: -0.62 * m.r })
    actua(q, 'q', pose)
    const [d, i] = [cu(...manos.d), cu(...manos.i)]
    mano(q, 'bi', de, -1, i, manos.pi || PUNO, manos.ci ?? -1)
    mano(q, 'bd', de, 1, d, manos.pd || PUNO, manos.cd ?? 1)
    return { de, cu, d, i }
  }

  /** La cuerda: de la maraña al hombro, del hombro a las manos, y la punta que cuelga. */
  function pintaCuerda(q, t, desde, cuerpo, tenso, recoge = 0) {
    ve(q('cuerda'), recoge >= 1 ? 0 : 1)
    if (recoge >= 1) return
    const hom = cuerpo.cu(-9, -25)
    const [mx, my] = cuerpo.i
    const flojo = 15 * (1 - tenso)
    const pts = Array.from({ length: 9 }, (_, i) => {
      const p = i / 8
      return [mezcla(desde[0], hom[0], p), mezcla(desde[1], hom[1], p) + flojo * salto(p) + (tenso > 0.95 ? 0.7 * Math.sin(t * 70 + p * 9) * salto(p) : 0)]
    })
    pts.push([mezcla(hom[0], mx, 0.45) - 1, mezcla(hom[1], my, 0.45) - 1.5], [mx, my], [mx + 3, my + 8], [mx + 2 + 2 * Math.sin(t * 3), my + 17], [mx + 4 + 3.5 * Math.sin(t * 3 - 0.6), my + 25])
    forma(q('cuerda'), recoge > 0 ? pts.map(([x, y], i) => [mezcla(x, desde[0], recoge ** 0.6), mezcla(y, desde[1], recoge ** 0.6) + 10 * Math.sin(i * 1.4 + t * 40) * salto(recoge)]) : pts)
  }
  /** Los cabos sueltos que cuelgan de la maraña. */
  function pintaCabos(q, t, c, R, vuelo, o) {
    ;[[2.7, 34], [3.7, 28], [4.5, 24]].forEach(([a, l], i) => {
      ve(q('su' + i), o)
      if (o > 0) forma(q('su' + i), Array.from({ length: 7 }, (_, j) => ((p) => [c[0] + Math.cos(a) * R * 0.86 + Math.cos(a) * l * p * (1 + 0.3 * vuelo), c[1] + Math.sin(a) * R * 0.86 + Math.sin(a) * l * p * 0.5 + 16 * p * p + 5 * p * Math.sin(t * 3.4 + i * 2 - p * 4)])(j / 6)))
    })
  }
  const pintaPolvo = (q, u, p) => {
    for (let i = 0; i < 5; i++) {
      const [x, y] = en(u + (i - 2) * 9 - 26 * p * (0.6 + i * 0.12), 3 + (8 + 4 * (i % 3)) * p)
      pon(q('po' + i), { x, y, sx: 0.35 + 0.9 * p, o: p <= 0 || p >= 1 ? 0 : 0.8 * (1 - p) })
    }
  }

  // ═══════════════ La espera ═══════════════
  function pintaEspera(q, s, k = -1) {
    const E = espera(s, junto())
    const c = sigue(E)
    cam = deEspera(c)
    const tiembla = 0.5 * E.tiembla + sacude(E.t, 4.3, 2.2, 0.35)
    cam[3] += tiembla * z0
    cam[4] -= tiembla * 0.5 * z0
    if (k >= 0) {
      // mientras el punto vuela, la cámara ya se va acercando
      const [x, y] = en(E.bolaU, RB)
      cam = mezclaCam(cam, [x, y, z0 * 1.22, W * 0.5, H * 0.5], 0.5 * acelera(tramo(k, 0.1, PEGA)))
    }
    pintaMundo(q, s, c, k)
    const centro = en(E.bolaU, RB + 1.5)
    const giro = E.bolaU / RB
    pintaBola(q, { c: centro, R: RB, giro, sx: 1 + 0.03 * E.jala, sy: 1 - 0.03 * E.jala })
    ENREDADA.forEach(([x, y, r], i) => pon(q('en' + i), { x, y, r: r + (i === 3 ? 7 * E.suena * Math.sin(s * 90) : 0) }))
    detalles(q, 'en', s, 1, E.suena, 0)
    ve(q('enredo'), 1)
    tenue(q('carga'), 0)
    // el toque se nota: levanta la vista y ve venir el punto
    let pose = E.pose
    if (k >= 0) {
      const w = suave(tramo(k, 0.06, 0.2))
      const lado = tope((toque.x / W - 0.5) * 2 + 0.5) * 2 - 1
      pose = { ...pose, ...mezclaPose(pose, { ...SUSTO, mira: [mezcla(3 * lado, -3, tramo(k, 0.3, 0.55)), mezcla(-2.4, 1.6, tramo(k, 0.3, 0.55))] }, w), gota: -1 }
    }
    const cuerpo = pintaDueno(q, E.m, E.manos, pose)
    const ata = [centro[0] + Math.cos(-0.5) * RB * 0.9, centro[1] + Math.sin(-0.5) * RB * 0.9]
    pintaCuerda(q, s, ata, cuerpo, tope(0.12 + 1.2 * E.jala + E.resbala))
    pintaCabos(q, s, centro, RB, E.jala, 1)
    pintaPolvo(q, E.m.u - 4, tramo(E.t, 3.72, 4.6))
    for (const n of ['onda', 'r1', 'r2', 'asa', 'estela']) ve(q(n), 0)
    tine(q, 0)
    return { E, centro, cuerpo }
  }

  // ═══════════════ El corto ═══════════════
  /** El punto, del dedo a la maraña: nace, toma vuelo y sale disparado. En pixeles. */
  function vuelo(k, destino) {
    const desde = [toque.x, toque.y]
    let [dx, dy] = [desde[0] - destino[0], desde[1] - destino[1]]
    let l = Math.hypot(dx, dy)
    if (l < 24) [dx, dy, l] = [0, -1, 1]
    const lejos = Math.max(l * 1.1, Math.min(W, H) * 0.42)
    const alto = [destino[0] + (dx / l) * lejos, destino[1] + (dy / l) * lejos]
    const toma = suave(tramo(k, 0.1, VUELA))
    const va = tramo(k, VUELA, PEGA)
    const e = va * va * (0.4 + 0.6 * va)
    return [0, 1].map((i) => mezcla(mezcla(desde[i], alto[i], toma), destino[i], e))
  }

  function pintaCorto(q, s, k) {
    const E = espera(toque.en + camaraLenta(PEGA), junto())
    const B0 = E.bolaU
    const w = andado(k)
    const c0 = sigue(E)

    // ── la rueda: dónde va su centro, cuánto mide y qué tan devanada está ──
    const pm = suave(tramo(k, GIRA + 0.06, CIERRA - 0.02))
    const grueso = rebota(tramo(k, CIERRA - 0.02, CIERRA + 0.16))
    const baja = acelera(tramo(k, CAE, RUEDA))
    const pulso = k < CIERRA ? 0 : 0.16 * Math.exp(-(k - CIERRA) * 8) * Math.cos((k - CIERRA) * 30)
    const R = k < CAE ? mezcla(mezcla(RB, RB * 0.9, golpe(k, PEGA, 0.2)), R1, pm) * (1 + pulso) : mezcla(R1, RW, baja)
    const brinca = k > RUEDA ? 7 * salto(tramo(k, RUEDA, RUEDA + 0.14)) : 0
    const alto = mezcla(RB + 1.5, EJE, baja) + brinca + (k > ANDA ? 0.8 * Math.abs(Math.sin(w * 0.11)) : 0)
    const u = B0 + w
    const centro = en(u, alto)
    const giro = B0 / RB + 13 * tramo(k, GIRA, CIERRA) ** 2.2
    // se aplasta con el golpe del punto, al caer al piso y cuando le cae la caja
    const aplasta = 0.24 * golpe(k, PEGA, 0.16) + 0.26 * golpe(k, RUEDA, 0.12) * (k < RUEDA + 0.12 ? 1 : 0) + 0.18 * Math.exp(-Math.max(0, k - LLEGAN[0]) * 11) * Math.cos((k - LLEGAN[0]) * 34) * (k >= LLEGAN[0] ? 1 : 0)

    // ── la cámara ──
    const cerca = [centro[0], centro[1], (0.34 * Math.min(W, H)) / (R1 * 1.115), W * 0.5, H * 0.5]
    const [vx, vy] = en(B0 + 42 + w * 0.93)
    const lejos = [vx, vy - (vertical() ? 40 : 47), z0 * 1.04, W * 0.5, H * (vertical() ? 0.635 : 0.57)]
    const inicio = (() => {
      const a = deEspera(c0)
      const [x, y] = en(B0, RB)
      return mezclaCam(a, [x, y, z0 * 1.22, W * 0.5, H * 0.5], 0.5)
    })()
    cam = mezclaCam(inicio, cerca, frena(tramo(k, PEGA + 0.03, 1.1)))
    cam[2] *= 1 + 0.06 * suave(tramo(k, 1.05, CAE)) + 0.05 * golpe(k, CIERRA, 0.2)
    if (k > CAE - 0.02) cam = mezclaCam(cam, lejos, afuera(tramo(k, CAE - 0.02, CAE + 0.62)))
    if (k > CLAVA - 0.1) {
      // el clavado: la rueda se va al centro y la cámara se mete hasta que todo es azul
      const [ax, ay] = aPantalla(centro)
      const p = tramo(k, CLAVA - 0.1, CLAVA + 0.3)
      const mete = tramo(k, CLAVA, CUBRE) ** 2.1
      const final = (Math.hypot(W, H) * 1.06) / (PUNTO * RW)
      cam = [centro[0], centro[1], cam[2] * (1 - 0.07 * salto(tramo(k, CLAVA - 0.1, CLAVA + 0.06))) * (final / cam[2]) ** mete, mezcla(ax, W / 2, suave(p)), mezcla(ay, H / 2, suave(p))]
    }
    const sac = sacude(k, PEGA, 11, 0.3) + sacude(k, CIERRA, 7, 0.26) + sacude(k, RUEDA, 6, 0.2) + sacude(k, LLEGAN[0], 7, 0.24) + [1, 2, 3, 4].reduce((a, i) => a + sacude(k, LLEGAN[i], 2, 0.12), 0)
    cam[3] += sac * 0.5
    cam[4] += sac

    pintaMundo(q, s, mezcla(c0, B0 + w * 0.93, suave(tramo(k, CAE - 0.02, CAE + 0.5))), k)

    // ── el hilo: del rojo del problema al blanco del logo ──
    tine(q, tramo(k, GIRA + 0.12, CIERRA - 0.04))
    pintaBola(q, { c: centro, R, giro, p: pm, grueso, sx: 1 + aplasta * 0.55, sy: 1 - aplasta })
    pintaCabos(q, s, centro, R, 0, 1 - tramo(k, GIRA, GIRA + 0.12))

    // ── lo que traía: sale volando y luego cae en orden, cada cosa en su lugar ──
    const alLlegar = (i) => (k < LLEGAN[i] ? 0 : Math.exp(-(k - LLEGAN[i]) * 10) * Math.sin((k - LLEGAN[i]) * 34))
    const hundido = [1, 2, 3, 4].reduce((a, i) => a + 1.7 * golpe(k, LLEGAN[i], 0.14), 0)
    const vaiven = k > ANDA ? 1.6 * Math.sin(w * 0.13) * tramo(k, ANDA, ANDA + 0.3) : 0
    const g = grados(-th + vaiven) // lo ladeado del carrito
    const volando = k < 1.5
    ve(q('enredo'), k < GIRA ? 1 : 0)
    if (k < GIRA) detalles(q, 'en', s, 1, 0, 0)
    // vuelan por delante de la maraña; en el carrito van detrás de la rueda
    const carga = q('carga')
    if (carga._vuela !== volando) carga.style.zIndex = (carga._vuela = volando) ? 3 : 1
    tenue(carga, k < GIRA ? 0 : 1)
    if (k >= GIRA) {
      planta(carga, centro, { r: volando ? 0 : -th + vaiven })
      detalles(q, 'co', s, k < CIERRA ? 1 : 0, 0, tramo(k, CIERRA, CIERRA + 0.1))
    }
    ENREDADA.forEach(([ex, ey, er], i) => {
      if (k < GIRA) return
      const el = q('co' + i)
      if (volando) {
        const sale = GIRA + 0.05 + i * 0.055
        const p = frena(tramo(k, sale, sale + 0.5))
        const [a, b] = [Math.cos(giro), Math.sin(giro)]
        const [x, y] = [ex * a - ey * b, ex * b + ey * a]
        const lejos_ = 1 + (260 / (Math.hypot(ex, ey) || 1)) * p
        return pon(el, { x: x * lejos_, y: y * lejos_ - 40 * p, r: er + (giro * 180) / Math.PI + 220 * p * (i % 2 ? 1 : -1), sx: 1 + 1.5 * p, o: p >= 0.98 ? 0 : 1 })
      }
      // cae derecho, aunque el carrito esté de lado
      const falta = 1 - acelera(tramo(k, LLEGAN[i] - 0.26, LLEGAN[i]))
      const caida = (H / z0) * 0.95 * falta
      const [ox, oy] = EN_ORDEN[i]
      const y = oy + (i ? hundido * 0.7 : hundido) - 3.4 * alLlegar(i) * (i ? 1 : 0.4)
      pon(el, {
        x: ox - caida * Math.sin(g),
        y: y - caida * Math.cos(g),
        r: (i % 2 ? 26 : -20) * falta + 7 * alLlegar(i) * (i ? (i % 2 ? 1 : -1) : 0.25) + (i && k > ANDA ? 1.6 * Math.sin(w * 0.2 + i) : 0),
        o: falta >= 1 ? 0 : 1,
      })
    })

    // ── el dueño: se le va la carga, trastabilla, voltea, no lo cree, toma el carrito y sube ──
    const M1 = B0 + 141 + junto()
    const M2 = B0 + 103
    const va = k > ANDA
    const quieto = tramo(k, ANDA, ANDA + 0.16)
    const paso = (i) => {
      const parado_ = i ? pisa(k, E.m.pies[1][0], [[0.88, 1.06, M1 - 10], [1.7, 1.86, M2 - 9]]) : pisa(k, E.m.pies[0][0], [[0.72, 0.9, M1 + 8], [1.54, 1.7, M2 + 9]])
      if (!va) return parado_
      const f = w / 72 + i * 0.5 + 0.12
      const p = f - Math.floor(f)
      const suelo = p < 0.5
      const z = (p - 0.5) * 2
      const off = suelo ? 18 - 72 * p : -18 + 36 * suave(z)
      return [mezcla(parado_[0] + w, M2 + w + off, quieto), suelo ? 0 : 9 * Math.sin(Math.PI * z) * quieto]
    }
    const m = {
      u: ruta(k, [[PEGA, E.m.u], [GIRA, E.m.u + 1], [0.94, M1 - 5, frena], [1.14, M1], [1.54, M1], [1.86, M2], [9, M2]]) + w,
      alto: ruta(k, [[PEGA, E.m.alto], [GIRA, E.m.alto], [0.84, 35], [1.06, 43], [1.4, 44.5], [1.7, 42], [1.9, 44.5], [ANDA - 0.12, 44.5], [ANDA, 42], [ANDA + 0.2, 44], [9, 44]]) + (va ? 1.5 * Math.cos((w / 36) * TAU) * quieto : 0) + 5 * salto(tramo(k, 2.26, 2.42)),
      r: ruta(k, [[PEGA, E.m.r], [GIRA, E.m.r + 3], [0.86, 38], [1.06, -9], [1.26, 2], [1.5, 0], [1.9, -5], [2.3, -4], [ANDA - 0.1, -8], [ANDA + 0.2, 10], [ANDA + 0.5, 6], [9, 6]]),
      pies: [paso(0), paso(1)],
    }
    // las manos: molinete al irse de frente, se abren de sorpresa, y una toma el mango
    const aspa = (l) => ((a) => [l * 16 + Math.cos(a) * 26, -20 + Math.sin(a) * 26])(-0.4 + l * (k - GIRA) * 15 + (l < 0 ? 3 : 0))
    const suelta = tramo(k, GIRA, GIRA + 0.08)
    const frenan = suave(tramo(k, 1.04, 1.24))
    const lista = (a, b, p) => a.map((v, i) => mezcla(v, b[i], p))
    const balancea = 11 * Math.sin((w / 72) * TAU) * quieto
    const despues = {
      d: ruta(k, [[1.24, [21, 3]], [1.72, [21, 3]], [1.94, [27, -17]], [2.26, [26, -15]], [TOMA, [31, -39]], [ANDA, [30, -36]], [ANDA + 0.24, [19, 0]], [9, [19, 0]]]),
      i: ruta(k, [[1.24, [-21, 3]], [1.72, [-21, 3]], [1.94, [-27, -17]], [2.24, [-26, -14]], [TOMA, [-24, -8]], [9, [-24, -7]]]),
    }
    despues.d = [despues.d[0] + balancea, despues.d[1] - 0.25 * Math.abs(balancea)]
    const manos = {
      d: lista(lista(E.manos.d, aspa(1), suelta), despues.d, frenan),
      i: lista(lista(E.manos.i, aspa(-1), suelta), despues.i, frenan),
      pd: aMedias(PALMA, Math.max(entre(k, GIRA, GIRA + 0.1, 1.1, 1.3), entre(k, 1.76, 1.92, 2.26, 2.36))),
      pi: aMedias(PALMA, Math.max(entre(k, GIRA, GIRA + 0.1, 1.1, 1.3), entre(k, 1.76, 1.92, 2.26, 2.36))),
    }
    // la cara: ve caer cada cosa en su lugar
    const cayendo = [0, 1, 2, 3, 4].reduce((a, i) => Math.max(a, campana(k, LLEGAN[i] - 0.13, 0.08)), 0)
    const pose = {
      ...CARA,
      gira: -0.5 * m.r + ruta(k, [[PEGA, 0], [1.5, 0], [1.72, -11], [TOMA - 0.1, -10], [ANDA, 0], [9, 3]]),
      mira: ruta(k, [[PEGA, [-3, 1.6]], [GIRA, [0, 0]], [0.9, [2, 1]], [1.3, [0, 0]], [1.5, [0, 0]], [1.62, [-3, -1.6]], [TOMA - 0.04, [-3, 1.6]], [ANDA, [0, 0]], [ANDA + 0.2, [2.8, -0.8]], [9, [2.8, -0.8]]]),
      abre: ruta(k, [[PEGA, 0.1], [GIRA, 0.1], [0.78, 1.45], [1.3, 1.3], [1.6, 1.45], [2.26, 1.4], [TOMA, 1], [9, 1]]),
      cejas: ruta(k, [[PEGA, [2, 16, 2, -16]], [GIRA, [2, 16, 2, -16]], [0.8, [-6, -8, -6, 8]], [1.5, [-5, -4, -5, 4]], [2.26, [-7, -4, -7, 4]], [TOMA, [-3, -7, -3, 7]], [ANDA + 0.2, [-1.5, 3, -1.5, -3]], [9, [-1.5, 3, -1.5, -3]]]),
      boca: ruta(k, [[PEGA, [0, -0.8, 0.5]], [GIRA, [0, -0.8, 0.5]], [0.8, [0, 0, 0.75]], [1.3, [0, 0, 0.3]], [1.75, [0, 0.1, 0.42]], [2.2, [0, 0.5, 0.45]], [TOMA, [0, 1.3, 0.35]], [ANDA + 0.2, [0, 1.15, 0.1]], [9, [0, 1.15, 0.1]]]),
      feliz: entre(k, TOMA - 0.06, TOMA + 0.02, ANDA + 0.04, ANDA + 0.12),
      rubor: 0.7,
      pelo: 6 * golpe(k, 0.86, 0.4) * Math.sin(k * 40) + (va ? 1.5 * Math.sin(w * 0.17) : 0),
      resp: 0.012 * Math.sin(k * 6),
    }
    pose.mira = [pose.mira[0], pose.mira[1] - 1.6 * cayendo]
    const cuerpo = pintaDueno(q, m, manos, pose)
    pintaCuerda(q, s, [centro[0] + Math.cos(-0.5) * R * 0.9, centro[1] + Math.sin(-0.5) * R * 0.9], cuerpo, 1, k < GIRA ? 0 : Math.max(0.001, tramo(k, GIRA, GIRA + 0.24)))
    // el mango: el cabo que quedaba suelto, ya derecho
    const sale = rebota(tramo(k, TOMA - 0.16, TOMA))
    ve(q('asa'), sale > 0.01 ? 1 : 0)
    if (sale > 0.01) {
      const ox = 46
      const a = [centro[0] + ox * Math.cos(g) + 16 * Math.sin(g), centro[1] + ox * Math.sin(g) - 16 * Math.cos(g)]
      forma(q('asa'), Array.from({ length: 4 }, (_, i) => [mezcla(a[0], cuerpo.i[0], (sale * i) / 3), mezcla(a[1], cuerpo.i[1], (sale * i) / 3) + 1.5 * salto(i / 3)]))
    }
    pintaPolvo(q, k < 1.6 ? M1 - 16 : B0 - 34, k < 1.6 ? tramo(k, 0.92, 1.4) : tramo(k, RUEDA, RUEDA + 0.42))

    // ── los rayos de cada golpe ──
    const rayo = (n, en_, dura, a, b) => {
      const p = golpe(k, en_, dura)
      const e = mezcla(b, a, p)
      pon(q(n), { x: centro[0], y: centro[1], sx: e, o: p })
    }
    rayo('r1', PEGA, 0.26, 0.92, 1.5)
    rayo('r2', CIERRA, 0.3, 0.86, 1.32)
    const ola = tramo(k, CIERRA, CIERRA + 0.4)
    pon(q('onda'), { x: centro[0], y: centro[1], sx: mezcla(0.9, 3.4, frena(ola)), o: k < CIERRA || ola >= 1 ? 0 : 0.7 * (1 - ola) })
    ve(q('estela'), 0)

    // ── el punto: el centro de la rueda, siempre ──
    const late = 1 + 0.5 * Math.exp(-(k - PEGA) * 9) * Math.cos((k - PEGA) * 26) + (k > CIERRA ? 0.26 * Math.exp(-(k - CIERRA) * 7) * Math.cos((k - CIERRA) * 20) : 0)
    const d = PUNTO * (k < CAE ? R1 : R) * late * cam[2]
    const [x, y] = aPantalla(centro)
    if (k < CLAVA) return mueve?.({ x, y, d, r: 0, sx: 1 + aplasta * 0.55, sy: 1 - aplasta })
    mueve?.({ x, y, d: 0, r: 0, sx: 1, sy: 1 })
    inunda?.({ x, y, r: d / 2 })
  }

  let vivas = []
  let latido = -1
  function paso(q, s) {
    if (parado) return
    if (latido !== Math.floor(s * LATE)) {
      latido = Math.floor(s * LATE)
      for (const v of vivas) v.fresco = true
    }
    if (t0 === null) t0 = s
    const t = (ya = s - t0)
    const k = toque ? t - toque.t : -1
    svg.classList.toggle('negativo', k >= PEGA && k < PEGA + 0.055)
    if (k < PEGA) {
      const { centro } = pintaEspera(q, toque ? toque.en + camaraLenta(Math.max(0, k)) : t, k)
      if (!toque) return // sin toque no hay punto
      // el punto nace en el dedo
      const destino = aPantalla(centro)
      const p = vuelo(k, destino)
      const a = vuelo(k - 0.012, destino)
      const [vx, vy] = [p[0] - a[0], p[1] - a[1]]
      const v = Math.hypot(vx, vy)
      const nace = rebota(tramo(k, 0, 0.16))
      const encoge = 0.24 * salto(tramo(k, 0.14, VUELA + 0.02)) // se agacha antes de salir
      const estira = 0.55 * tope(v / (H * 0.075)) * tramo(k, VUELA, VUELA + 0.06)
      const d = mezcla(Math.max(46, 17 * z0), PUNTO * R1 * cam[2], tramo(k, VUELA, PEGA)) * nace
      mueve?.({ x: p[0], y: p[1], d, r: (Math.atan2(vy, vx) * 180) / Math.PI, sx: (1 + estira) * (1 - encoge), sy: (1 / (1 + estira)) * (1 + encoge * 0.7) })
      const largo = 0.085 * tramo(k, VUELA + 0.03, PEGA)
      ve(q('estela'), largo > 0.004 ? 0.55 : 0)
      if (largo > 0.004) forma(q('estela'), tubo(Array.from({ length: 8 }, (_, i) => vuelo(k - (largo * (7 - i)) / 7, destino)), (x) => d * 0.72 * x ** 1.4 + 0.5))
      return
    }
    pintaCorto(q, s, Math.min(k, CUBRE))
    if (k >= CUBRE && alCubrir) {
      parado = true
      queueMicrotask(() => alCubrir())
    }
  }

  function encuadra() {
    const caja = svg.getBoundingClientRect()
    const antes = vertical()
    ;[W, H] = [Math.max(1, caja.width || innerWidth), Math.max(1, caja.height || innerHeight)]
    z0 = Math.min(H / 232, W / 238)
    const nuevo = !svg.firstChild
    if (nuevo || antes !== vertical()) {
      // si giraron la tableta, la cuesta es otra: se dibuja de nuevo en un lienzo limpio
      if (!nuevo) {
        const limpio = svg.cloneNode(false)
        svg.replaceWith(limpio)
        svg = limpio
        tinte = -1
      }
      th = vertical() ? 21 : 13.5
      ;[sn, cs, tn] = [Math.sin(grados(th)), Math.cos(grados(th)), Math.tan(grados(th))]
      const l = monta(svg, { dur: 1e9, svg: dibuja, paso })
      l.cada = 4 // cada trazo hierve quince veces por segundo, repartidos; lo que se mueve, en todos los cuadros
      // el fondo no hierve: si se volviera a dibujar habría que pintarlo entero en cada cuadro
      vivas = l.vivos.filter((v) => v.el.closest('.s0i-viva'))
      for (const v of vivas) v.cada = 1e9
      for (const v of l.vivos) if (v.el.closest('.s0i-capa:not(.s0i-viva), [data-n="cielo"]') && !v.el.closest('[data-n="gt"]')) v.duerme = v.nunca = true
    }
    for (const el of svg.querySelectorAll('.s0i-todo')) el.setAttribute('viewBox', `0 0 ${W} ${H}`)
  }
  encuadra()

  return {
    encuadra,
    /** El toque, en pixeles de la pantalla. Sin lugar (con una tecla), el punto sale del cielo. */
    toca(x = W * (vertical() ? 0.5 : 0.62), y = H * 0.12) {
      if (!toque) toque = { t: ya, x, y, en: ya }
    },
    /** Para revisarla: la espera con el reloj en cero o, con `en`, el corto como si hubieran tocado en ese segundo de la espera. */
    revisa({ en: en_, x = W * (vertical() ? 0.5 : 0.62), y = H * 0.16 } = {}) {
      t0 = 0
      toque = en_ === undefined ? null : { t: 0, x, y, en: en_ }
    },
    destruir() {
      parado = true
      svg.innerHTML = ''
      svg.remove()
    },
  }
}
