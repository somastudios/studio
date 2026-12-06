import Trazo from '../core/trazo-vivo.js'
import { gente, persona, actua, mezclaPose, muneca } from './reparto-trazo.js'

// El dibujo grande de «Antes de empezar». Es uno solo: su figura principal se transforma con
// cada compromiso (etiqueta → reloj → globo) y cada uno cuenta lo suyo, en bucle.
//
//   0 · «Hoy no vendemos nada» (9 s)   Sin nadie. Una etiqueta de precio cuelga de su cordón y
//       se le escribe el precio. El punto la mira, toma vuelo y la cruza como navaja. Un
//       instante congelado y la etiqueta se parte: la mitad de abajo resbala por el corte y
//       cae girando, la de arriba se columpia por el golpe, vuelan pedacitos y todo se sacude.
//       Lo que queda se voltea, en blanco, y el punto se mete al ojal. Al final el cordón se
//       la lleva y baja una etiqueta nueva.
//   1 · «Usted marca el ritmo» (8.8 s)   Alex explica con el dedo en alto junto a un reloj de
//       péndulo: el punto es el péndulo. Cae la pausa: se queda a media palabra, baja la mano,
//       asiente y espera; mira a un lado, revisa el reloj, tararea. El péndulo se queda quieto
//       a medio viaje. Vuelve «seguir», se anima y retoma.
//   2 · «Puede decir que no» (8.6 s)   Alex ofrece una hoja. Le cae un globo con un NO que lo
//       despeina y le ladea los lentes. Parpadea, se encoge de hombros, avienta la hoja por
//       encima del hombro y contesta con su propio globo: una palomita.
//
// Entre uno y otro no hay corte: la figura cambia de forma y de lugar, Alex entra o sale y el
// punto viaja. Cómo se hace y cómo se revisa: skill soma-animation.

const { P, D, T, G, monta, remuestra, mezclaPts, corre, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, brinco, sacude, pon, camara, traza, ve, forma, agita, punto, corona, rayos } = Trazo

const N = 96
const va = (a, b, p) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p)]
const quieto = (x, y) => ({ x, y, sx: 1, sy: 1, r: 0 })
/** Un brinco de a hasta b: dónde va el punto y cómo se deforma. */
const arco = (a, b, p, alto) => {
  const j = brinco(p, alto)
  const [x, y] = va(a, b, suave(p))
  return { x, y: y + j.dy, sx: j.sx, sy: j.sy, r: 0 }
}
const gira = ([x, y], [ox, oy], g) => {
  const a = (g * Math.PI) / 180
  return [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a)]
}
export const parpadea = (L, ...cuando) => cuando.reduce((a, c) => a * (1 - 0.92 * campana(L, c, 0.08)), 1)

// ── «Usted»: el dueño, pelo corto y camisa de cuello (lo usa «Su decisión») ──
export const DUENO = () =>
  gente('u', {
    pelo: T(P.suave([[116, 99], [115, 80], [124, 66], [140, 59], [157, 58], [171, 63], [182, 75], [185, 96], [179, 86], [168, 77], [152, 74], [136, 78], [125, 88]], true), { cls: 'ln cabello', amp: 0.7 }),
    pecho: T([P.poli([[137, 146], [146, 159], [150, 151]]), P.poli([[163, 146], [154, 159], [150, 151]]), P.linea(150, 159, 150, 210, 4)], { cls: 'ln fino', amp: 0.3 }),
    ropa: 'blq',
  })

// ── Las tres figuras: todas empiezan arriba al centro y giran hacia la derecha ──
const ETQ_V = [[160, 36], [208, 78], [208, 200], [112, 200], [112, 78]]
const ETIQUETA = remuestra(ETQ_V, N)
const RELOJ = Array.from({ length: N }, (_, i) => [150 + 66 * Math.sin((i / N) * 2 * Math.PI), 122 - 66 * Math.cos((i / N) * 2 * Math.PI)])
const GLOBO = remuestra([[150, 44], [212, 44], [232, 64], [232, 136], [212, 156], [192, 156], [202, 192], [170, 156], [88, 156], [68, 136], [68, 64], [88, 44]], N)

// El corte: una diagonal rasgada, de la orilla izquierda a la derecha de la etiqueta.
const CA = [112, 168]
const CB = [208, 104]
const DIR = [0.832, -0.555] // hacia dónde corta
const CORTE = Array.from({ length: 8 }, (_, i) => {
  const [x, y] = va(CA, CB, i / 7)
  const d = i === 0 || i === 7 ? 0 : i % 2 ? 2.4 : -2
  return [x + 0.555 * d, y + 0.832 * d]
})
const ARRIBA_V = [[160, 36], [208, 78], ...CORTE.slice().reverse(), [112, 78]]
const ABAJO_V = [...CORTE, [208, 200], [112, 200]]
const ARRIBA = remuestra(ARRIBA_V, N)
const HOYO = [160, 68]
const CLAVO = [160, -30] // de dónde cuelga
const pts = (v) => v.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
// lo que recorta cada mitad: su contorno, un poco más ancho por fuera para no comerse la línea
const REC_A = [[160, 27], [215, 75], [215, 99.5], ...CORTE.slice(1, 7).reverse(), [105, 172.5], [105, 75]]
const REC_B = [[105, 172.5], ...CORTE.slice(1, 7), [215, 99.5], [215, 207], [105, 207]]

/** La etiqueta completa, con todo su detalle. `k` distingue las dos copias (una por mitad). */
const etiqueta = (k) =>
  T(P.poli(ETQ_V, true), { cls: 'ln tapa', amp: 0.6 }) +
  T(P.circ(HOYO[0], HOYO[1], 9.5, 12), { cls: 'ln fino', amp: 0.2 }) +
  T(P.circ(HOYO[0], HOYO[1], 4.4, 8), { cls: 'ln fino tapa', amp: 0.15 }) +
  G(
    k + 'det',
    // el precio: signo de pesos y tres ceros
    T(P.suave([[152, 118], [140, 111], [129, 120], [140, 131], [152, 141], [141, 153], [128, 146]]), { cls: 'ln tz', amp: 0.5, n: k + 's1' }) +
      T(P.linea(140.5, 103, 140.5, 161, 4), { cls: 'ln tz', amp: 0.4, n: k + 's2' }) +
      T([0, 1, 2].map((i) => P.elipse(167 + i * 14, 134, 5.2, 11, 10)), { cls: 'ln fino tz', amp: 0.3, n: k + 'ceros' }) +
      // la línea punteada y el código de barras
      T([0, 1, 2, 3, 4, 5, 6].map((i) => P.linea(120 + i * 12, 172, 126 + i * 12, 172, 2)), { cls: 'ln fino tenue', amp: 0.15 }) +
      T([124, 131, 141, 148, 158, 168, 175, 185, 195].map((x) => P.linea(x, 179, x, 192, 2)), { cls: 'ln fino tz', amp: 0.12, n: k + 'bar1' }) +
      T([136, 153, 163, 180, 190].map((x) => P.linea(x, 179, x, 192, 2)), { cls: 'ln tz', amp: 0.12, n: k + 'bar2' }),
  ) +
  T(P.poli(CORTE), { cls: 'ln', amp: 0.5, n: k + 'filo' })

// ── Dónde va la figura en cada compromiso: sola y grande, o a la derecha de Alex ──
const PR = [
  { x: -32, y: 12, s: 1.2 },
  { x: 119, y: -11, s: 0.78 },
  { x: 119, y: -11, s: 0.78 },
]
const aCuadro = (pr, [x, y]) => [pr.x + x * pr.s, pr.y + y * pr.s]
const ALEX = [-58, 46] // dónde va Alex en el cuadro
const FUERA = -240 // cuánto se hace a un lado cuando no sale

// ── 0 · La etiqueta ──
const D0 = 9
const TC = 3.0 // el corte
const ALTO = 0.1 // el instante congelado

// ── 1 · El reloj: el punto es el péndulo ──
const D1 = 8.81
const TP = 2.5 // cae la pausa
const TS = 5.6 // sigue
const W = 4.4 // el vaivén: en TP queda justo en un extremo y al terminar el bucle pasa por el centro
const EJE = [150, 190] // de dónde cuelga el péndulo
const LARGO = 58
const reloj1 = (L) => (L < TP ? L : L < TS ? TP : TP + (L - TS))
const BARRA_1 = remuestra([[-9, -11], [-3, -11], [-3, 11], [-9, 11]], 20)
const BARRA_2 = remuestra([[3, -11], [9, -11], [9, 11], [3, 11]], 20)
const SEGUIR_1 = remuestra([[-7, -12], [2, -6], [2, 6], [-7, 12]], 20)
const SEGUIR_2 = remuestra([[2, -6], [11, 0], [11, 0], [2, 6]], 20)

function pose1(L) {
  const explica = 1 - suave(tramo(L, TP, TP + 0.25)) + suave(tramo(L, 5.9, 6.4))
  const baja = suave(tramo(L, 2.9, 3.5)) * (1 - suave(tramo(L, 5.7, 6.15)))
  const espera = suave(tramo(L, 3.5, 3.9)) * (1 - suave(tramo(L, 5.5, 5.7)))
  const sorp = golpe(L, TP, 0.5)
  const claro = salto(tramo(L, 3.0, 3.45))
  const anima = rebota(tramo(L, 5.65, 6.1)) * (1 - suave(tramo(L, 6.3, 6.8)))
  const lado = suave(tramo(L, 3.7, 4.0)) * (1 - suave(tramo(L, 4.5, 4.8)))
  const alReloj = suave(tramo(L, 4.8, 5.1)) * (1 - suave(tramo(L, 5.5, 5.7)))
  return {
    gira: 2.5 * explica * Math.sin(L * 3.1) - 4 * lado + 3 * alReloj + 2 * espera * Math.sin(L * 1.6) - 3 * sorp,
    dy: 1.2 * explica * Math.abs(Math.sin(L * 5.2)) + 2.6 * claro - 2 * sorp - 1.5 * anima,
    sy: 1,
    mira: [mezcla(2.2, 0, espera) - 3.4 * lado + 3.2 * alReloj, -0.4 + 0.4 * lado - 2.2 * alReloj],
    abre: (1 + 0.45 * sorp + 0.2 * anima) * parpadea(L, 1.2, 2.62, 4.25, 5.62, 7.4),
    feliz: 0,
    cejas: [-2.2 * explica * (0.5 + 0.5 * Math.sin(L * 3.1)) - 3.5 * sorp - 2.5 * anima - 0.6 * espera, -3 * explica, -1.2 * explica - 3.5 * sorp - 2.5 * anima, 2 * explica],
    // habla; con la pausa se queda a media palabra, cierra y sonríe; mientras espera, tararea
    boca: [0.7 * espera * Math.sin(L * 2.3), mezcla(0.35, 0.85, baja), 0.55 * explica * Math.abs(Math.sin(L * 9.5)) + 0.5 * sorp + 0.16 * espera],
    brazo: mezcla(0.9, 0.35, baja),
    dedo: Math.min(1, 1 - suave(tramo(L, 2.75, 3.0)) + frena(tramo(L, 5.75, 6.0))),
    mano: [mezcla(4, 20, baja), mezcla(-6 + 3 * explica * Math.sin(L * 6.2), 78, baja), mezcla(8, 0, baja)],
    pelo: 2 * explica * Math.sin(L * 3.1 - 0.5) - 5 * sorp - 3 * salto(tramo(L, 3.06, 3.5)) + 3 * anima,
    lentes: [0, 0],
    rubor: 0,
    gota: -1,
    resp: 0.012 * Math.sin(L * 1.8),
  }
}

// ── 2 · El NO ──
const D2 = 8.6
const TN = 1.6 // cae el NO
const SUELTA = 3.62 // suelta la hoja
const RESP = [238, 158] // el globo con el que contesta Alex
const INSIGNIA = [262, 146]
const RINCON = [288, 236] // donde espera el punto

function pose2(L) {
  const ofrece = Math.min(1, 1 - suave(tramo(L, 1.6, 1.75)) + suave(tramo(L, 8.0, 8.5)))
  const pega = golpe(L, TN, 0.55)
  const atur = suave(tramo(L, 1.6, 1.7)) * (1 - suave(tramo(L, 2.7, 3.0)))
  const aHoja = suave(tramo(L, 2.2, 2.4)) * (1 - suave(tramo(L, 2.65, 2.85)))
  const encoge = salto(tramo(L, 2.8, 3.5))
  const lanza = suave(tramo(L, 3.4, 3.6)) * (1 - suave(tramo(L, 3.9, 4.2)))
  const contesta = rebota(tramo(L, 4.1, 4.6)) * (1 - suave(tramo(L, 7.7, 8.1)))
  const gusto = suave(tramo(L, 4.9, 5.2)) * (1 - suave(tramo(L, 6.4, 6.8)))
  const asiente = salto(tramo(L, 5.0, 5.4)) + salto(tramo(L, 5.5, 5.9))
  const caen = suave(tramo(L, 1.6, 1.72)) * (1 - rebota(tramo(L, 2.5, 2.85)))
  return {
    gira: mezcla(-1, 3, ofrece) - 7 * pega + 2.5 * contesta * (1 - gusto) + 4 * lanza,
    dy: 3 * pega - 2.5 * encoge + 2.6 * asiente,
    sy: 1,
    mira: [3 * ofrece + 3 * atur * (1 - aHoja) + 2.4 * aHoja + 1.5 * contesta, -0.5 * ofrece - 2.4 * atur * (1 - aHoja) + 2.2 * aHoja],
    abre: (1 - 0.95 * campana(L, TN + 0.05, 0.11)) * (1 + 0.4 * atur) * parpadea(L, 2.1, 2.45, 6.9),
    feliz: gusto,
    cejas: [-2.5 * ofrece - 5 * atur - 3 * encoge - 1.5 * contesta, -3 * ofrece - 8 * encoge, -2.5 * ofrece - 5 * atur - 3 * encoge - 1.5 * contesta, 3 * ofrece + 8 * encoge],
    boca: [0.8 * encoge, mezcla(mezcla(0.5, 0.9, ofrece), 1.2, Math.max(contesta, 0) * (1 - atur)) - 0.7 * atur, 0.35 * ofrece * Math.abs(Math.sin(L * 8)) * (L < 1.3 || L > 8.2 ? 1 : 0) + 0.5 * atur + 0.2 * gusto],
    brazo: mezcla(mezcla(0.8, 1, lanza), 0.75, Math.max(0, contesta)),
    dedo: frena(tramo(L, 4.2, 4.45)) * (1 - tramo(L, 7.7, 7.9)),
    mano: [mezcla(mezcla(6, -36, lanza), 16, Math.max(0, contesta)), mezcla(mezcla(-4, -6, lanza), 6, Math.max(0, contesta)), mezcla(mezcla(6, -50, lanza), 24, Math.max(0, contesta))],
    pelo: -13 * pega * Math.cos((L - TN) * 14) - 4 * atur + 4 * lanza - 3 * salto(tramo(L, 5.06, 5.46)),
    lentes: [3.2 * caen, 7 * caen],
    rubor: 0.8 * gusto,
    gota: -1,
    resp: 0.012 * Math.sin(L * 1.8) + 0.035 * encoge,
  }
}
const FUERA_POSE = pose1(0)

/**
 * Echa a andar el dibujo en un <svg viewBox="0 0 320 266"> vacío. Devuelve { desde(t), ir(i, t) }.
 * `alPaso(i, p)` (opcional) recibe en cada cuadro el compromiso en pantalla y cuánto lleva de su
 * vuelta, de 0 a 1: con eso se llena la pista.
 * `ir` transforma la figura a la del compromiso `i`. `t` (opcional) es el segundo del reloj en
 * que empieza; sirve para revisarlo con Trazo.fija().
 */
export function acuerdoVivo(svg, inicial = 0, alPaso = null) {
  let de = inicial
  let a = inicial
  let t0 = null
  let sale = null // dónde estaba el punto cuando empezó el cambio
  let ultimo = quieto(70, 220)
  let pose = FUERA_POSE
  let poseSale = null
  let L0 = 0 // en qué segundo del bucle va la etiqueta
  let cortadaAlSalir = false

  monta(svg, {
    dur: Infinity,
    cartel: 4,
    svg: () =>
      `<defs><clipPath id="va-ca"><polygon points="${pts(REC_A)}"/></clipPath><clipPath id="va-cb"><polygon points="${pts(REC_B)}"/></clipPath></defs>` +
      G(
        'cam',
        G(
          'prop',
          G(
            'e0',
            T(P.poli(corre(ETQ_V, 7, 7), true), { cls: 'blq', amp: 0.5, n: 'st' }) +
              T(P.poli(corre(ABAJO_V, 7, 7), true), { cls: 'blq', amp: 0.5, n: 'sb' }) +
              `<g data-n="abajo" clip-path="url(#va-cb)">${etiqueta('b')}</g>` +
              G(
                'colg',
                T(D(Array.from({ length: 7 }, (_, i) => [160, mezcla(CLAVO[1], 58, i / 6)]), false), { cls: 'ln fino', amp: 0.4, n: 'cordon' }) +
                  T(P.poli(corre(ARRIBA_V, 7, 7), true), { cls: 'blq', amp: 0.5, n: 'sa' }) +
                  `<g data-n="arriba" clip-path="url(#va-ca)">${etiqueta('a')}</g>` +
                  T(P.elipse(160, 53, 3.6, 5, 8), { cls: 'ln fino', amp: 0.15 }),
              ) +
              rayos('migas', [[-4, -3, -9, -8], [3, -2, 9, -9], [-2, 4, -8, 10], [5, 3, 12, 6], [0, -5, 1, -12]]) +
              T(P.linea(CA[0] - DIR[0] * 58, CA[1] - DIR[1] * 58, CB[0] + DIR[0] * 60, CB[1] + DIR[1] * 60, 6), { cls: 'ln ln-azul tz', amp: 0.6, n: 'tajo' }),
          ) +
            T(D(corre(RELOJ, 7, 7)), { cls: 'blq', n: 'sombra' }) +
            T(D(RELOJ), { cls: 'ln tapa', n: 'figura' }) +
            // 1 · el reloj: horas, manecillas, el péndulo y la insignia de pausa
            G(
              'd1',
              T(P.arco(150, 52, 7, 180, 360, 6), { cls: 'ln fino', amp: 0.2 }) +
                T(Array.from({ length: 12 }, (_, i) => {
                  const g = (i * 30 * Math.PI) / 180
                  const r0 = i % 3 ? 55 : 49
                  return P.linea(150 + Math.sin(g) * r0, 122 - Math.cos(g) * r0, 150 + Math.sin(g) * 60, 122 - Math.cos(g) * 60, 2)
                }), { cls: 'ln fino tenue', amp: 0.2 }) +
                G('pend', T(P.linea(0, 0, 0, LARGO, 4), { cls: 'ln fino', amp: 0.3 })) +
                G('hora', T(P.linea(0, 4, 0, -28, 3), { cls: 'ln', amp: 0.3 })) +
                G('minu', T(P.linea(0, 6, 0, -46, 4), { cls: 'ln', amp: 0.3 })) +
                G('segu', T(P.linea(0, 10, 0, -52, 4), { cls: 'ln fino', amp: 0.2 })) +
                '<circle class="lleno" cx="150" cy="122" r="5"/>' +
                G('insig', T(P.circ(0, 0, 25, 14), { cls: 'ln tapa', amp: 0.4 }) + T(D(BARRA_1), { cls: 'lleno', amp: 0.3, n: 'b1' }) + T(D(BARRA_2), { cls: 'lleno', amp: 0.3, n: 'b2' })),
            ) +
            // 2 · el NO
            G('d2', T(P.poli([[112, 128], [112, 72], [150, 128], [150, 72]]), { cls: 'ln tz', amp: 0.6, n: 'ene' }) + T(P.elipse(187, 100, 19, 28, 16), { cls: 'ln tz', amp: 0.6, n: 'o' })),
        ) +
          G('hoja', T(P.rect(-14, -19, 28, 38, 3), { cls: 'ln tapa', amp: 0.3 }) + T([P.linea(-8, -10, 8, -10, 3), P.linea(-8, -2, 8, -2, 3), P.linea(-8, 6, 3, 6, 3)], { cls: 'ln fino tenue', amp: 0.2 })) +
          G('alexg', persona('a')) +
          corona('noray', 10, 46, 62) +
          G('resp', T(P.poli([[-22, -16], [22, -16], [26, -12], [26, 12], [22, 16], [-8, 16], [-20, 27], [-16, 16], [-22, 16], [-26, 12], [-26, -12]], true), { cls: 'ln tapa', amp: 0.4 }) + T(P.poli([[-9, 0], [-2, 7], [11, -8]]), { cls: 'ln ln-azul tz', amp: 0.3, n: 'paloma' })) +
          punto(7),
      ),
    paso(q, t) {
      if (t0 === null) t0 = t
      const u = t - t0
      const cambia = de !== a
      const m = cambia ? suave(tramo(u, 0.1, 0.9)) : 1
      const pr = { x: mezcla(PR[de].x, PR[a].x, m), y: mezcla(PR[de].y, PR[a].y, m), s: mezcla(PR[de].s, PR[a].s, m) }
      const etq = a === 0 && (!cambia || u >= 0.98) // la etiqueta ya está en escena, con todo su detalle
      const L = a === 0 ? (cambia ? Math.max(0, 0.9 + u - 0.98) : u) % D0 : Math.max(0, u - (cambia ? 0.8 : 0.3)) % (a === 1 ? D1 : D2)
      const presente = suave(tramo(u, cambia ? 0.6 : 0.15, cambia ? 0.98 : 0.6))
      alPaso?.(a, L / (a === 0 ? D0 : a === 1 ? D1 : D2))
      let tiembla = 0 // la sacudida de la cámara
      let caida = 0 // el NO, cuánto está arriba
      let aplasta = 0
      let fin = quieto(70, 220) // dónde queda el punto

      // ── la figura que cambia ──
      const de0 = cortadaAlSalir ? ARRIBA : ETIQUETA
      const formaDe = (k) => (k === 0 ? de0 : k === 1 ? RELOJ : GLOBO)
      const fig = cambia ? mezclaPts(formaDe(de), a === 0 ? ETIQUETA : formaDe(a), elastico(tramo(u, 0.12, 0.98))) : formaDe(a)
      forma(q('figura'), fig)
      forma(q('sombra'), corre(fig, 7, 7))
      agita(q('figura'), 1 + (cambia ? 1.6 * salto(tramo(u, 0.1, 0.95)) : 0))
      ve(q('figura'), etq ? 0 : 1)
      ve(q('sombra'), etq ? 0 : 1)
      q('e0').style.display = etq ? '' : 'none'
      ve(q('d1'), a === 1 ? presente : de === 1 && cambia ? 1 - tramo(u, 0, 0.18) : 0)
      ve(q('d2'), a === 2 ? presente : de === 2 && cambia ? 1 - tramo(u, 0, 0.18) : 0)

      // ── 0 · la etiqueta ──
      if (etq) {
        L0 = L
        const Lr = L < TC ? L : L < TC + ALTO ? TC : L - ALTO // con el instante congelado
        const tau = Lr - TC // segundos desde el corte
        const ya = tau > 0 && Lr < 8.9
        const baja = rebota(tramo(Lr, 0, 0.7)) // la etiqueta nueva baja por su cordón
        const sube = acelera(tramo(Lr, 8.3, 8.9)) // y al final el cordón se lleva la cortada
        const tira = salto(tramo(Lr, 8.1, 8.42))
        const y0 = -260 * (1 - baja) - 270 * sube + 7 * tira
        // se mece; se queda quieta cuando el punto apunta; el corte le da un empujón
        const mece = 3.6 * Math.sin(Lr * 1.9) * (1 - suave(tramo(Lr, 2.2, 2.8)) + suave(tramo(Lr, 5.2, 6.2))) + 7 * golpe(Lr, 0.62, 0.9) * Math.sin((Lr - 0.62) * 9)
        const empujon = tau > 0 ? 11 * Math.exp(-1.4 * tau) * Math.sin(7 * tau) : 0
        const ang = mece + empujon
        pon(q('colg'), { ox: CLAVO[0], oy: CLAVO[1], y: y0, r: ang })
        // el cordón vibra con el corte
        const vibra = tau > 0 ? 2.6 * Math.exp(-3 * tau) : 0
        forma(q('cordon'), Array.from({ length: 7 }, (_, i) => [160 + vibra * Math.sin(i * 1.3 + tau * 40) * Math.sin((i / 6) * Math.PI), mezcla(CLAVO[1], 58, i / 6)]))
        // el precio se escribe, y luego el código de barras
        for (const k of ['a', 'b']) {
          traza(q(k + 's1'), suave(tramo(Lr, 0.9, 1.4)))
          traza(q(k + 's2'), suave(tramo(Lr, 1.3, 1.6)))
          traza(q(k + 'ceros'), suave(tramo(Lr, 1.5, 2.0)))
          traza(q(k + 'bar1'), suave(tramo(Lr, 1.9, 2.2)))
          traza(q(k + 'bar2'), suave(tramo(Lr, 2.0, 2.3)))
          ve(q(k + 'filo'), ya ? 1 : 0)
        }
        // la mitad de arriba se voltea: por detrás está en blanco
        const vuelta = tramo(Lr, 4.3, 4.85)
        const cara = Math.max(0.05, Math.abs(Math.cos(vuelta * Math.PI)))
        pon(q('arriba'), { ox: 160, oy: 100, sx: cara, sy: 1 })
        pon(q('sa'), { ox: 160, oy: 100, sx: cara, sy: 1 })
        ve(q('adet'), vuelta > 0.5 ? 0 : 1)
        // la mitad de abajo: antes del corte cuelga con la otra; después resbala y cae girando
        const cae = Math.max(0, tau - 0.1)
        const resbala = 11 * frena(tramo(tau, 0, 0.2))
        const ab = ya ? { ox: 160, oy: 168, x: -DIR[0] * resbala - 30 * cae, y: -DIR[1] * resbala + 560 * cae * cae, r: -6 * frena(tramo(tau, 0, 0.2)) - 170 * cae } : { ox: CLAVO[0], oy: CLAVO[1], y: y0, r: ang }
        pon(q('abajo'), ab)
        pon(q('sb'), ab)
        // entera tiene una sola sombra; partida, una por mitad
        pon(q('st'), { ox: CLAVO[0], oy: CLAVO[1], y: y0, r: ang })
        ve(q('st'), ya || Lr >= 8.9 ? 0 : 1)
        ve(q('sa'), ya ? 1 : 0)
        const fuera = ya && cae > 0.75
        ve(q('abajo'), fuera || Lr >= 8.9 ? 0 : 1)
        ve(q('sb'), ya && !fuera ? 1 : 0)
        // pedacitos y el tajo azul
        pon(q('migas'), { x: 160 + 16 * tau, y: 136 + 150 * tau * tau, sx: 0.8 + 2.6 * frena(tramo(tau, 0, 0.5)), r: 90 * tau, o: tau > 0 ? 1 - tramo(tau, 0.25, 0.7) : 0 })
        traza(q('tajo'), acelera(tramo(Lr, 2.86, TC)))
        ve(q('tajo'), Lr < 2.86 ? 0 : 1 - suave(tramo(tau, 0.05, 0.45)))
        tiembla = sacude(Lr, TC, 3.4, 0.4)
        // el punto: mira, se acerca, toma vuelo, corta, frena, vuelve y se mete al ojal
        const espera = [70, 196]
        const cerca = [92, 214]
        const atras = [CA[0] - DIR[0] * 58, CA[1] - DIR[1] * 58]
        const lejos = [CB[0] + DIR[0] * 60, CB[1] + DIR[1] * 60]
        const hombro = [212, 70]
        const ojal = gira(HOYO, CLAVO, ang)
        let p
        if (Lr < 1.2) p = { x: espera[0], y: espera[1] + 2.4 * Math.sin(Lr * 3.4), sx: 1, sy: 1, r: 0 }
        else if (Lr < 1.7) p = arco(espera, cerca, tramo(Lr, 1.2, 1.7), 18)
        else if (Lr < 2.3) p = { x: cerca[0], y: cerca[1], sx: 1 - 0.08 * Math.sin(Lr * 9), sy: 1 + 0.12 * Math.sin(Lr * 9), r: 0 }
        else if (Lr < 2.86) {
          // toma vuelo: se echa atrás sobre la misma línea que va a cortar, y se encoge
          const v = suave(tramo(Lr, 2.3, 2.7))
          const [x, y] = va(cerca, [atras[0] - DIR[0] * 14, atras[1] - DIR[1] * 14], v)
          p = { x, y, sx: 1 - 0.22 * v, sy: 1 + 0.2 * v, r: -33.7 }
        } else if (Lr <= TC) {
          const c = acelera(tramo(Lr, 2.86, TC))
          const [x, y] = va([atras[0] - DIR[0] * 14, atras[1] - DIR[1] * 14], lejos, c)
          p = { x, y, sx: 1 + 1.7 * Math.sin(c * Math.PI), sy: 1 - 0.35 * Math.sin(c * Math.PI), r: -33.7 }
        } else if (Lr < 3.5) {
          const f = frena(tramo(Lr, TC, 3.4))
          p = { x: lejos[0] + DIR[0] * 16 * f, y: lejos[1] + DIR[1] * 16 * f, sx: 1 + 0.5 * (1 - f), sy: 1 - 0.2 * (1 - f), r: -33.7 * (1 - f) }
        } else if (Lr < 4.1) p = arco([lejos[0] + DIR[0] * 16, lejos[1] + DIR[1] * 16], hombro, tramo(Lr, 3.5, 4.1), 30)
        else if (Lr < 4.85) p = { x: hombro[0], y: hombro[1] + 2 * salto(tramo(Lr, 4.2, 4.6)), sx: 1 + 0.12 * salto(tramo(Lr, 4.2, 4.6)), sy: 1 - 0.14 * salto(tramo(Lr, 4.2, 4.6)), r: 0 }
        else if (Lr < 5.3) p = arco(hombro, ojal, tramo(Lr, 4.85, 5.3), 26)
        else if (Lr < 8.1) {
          const g = golpe(Lr, 5.3, 0.25)
          p = { x: ojal[0], y: ojal[1], sx: 0.72 * (1 + 0.3 * g), sy: 0.72 * (1 - 0.25 * g), r: 0 }
        } else p = arco(ojal, espera, tramo(Lr, 8.1, 8.7), 14)
        const [fx, fy] = aCuadro(pr, [p.x, p.y])
        fin = { ...p, x: fx, y: fy }
      }

      // ── 1 · el reloj ──
      if (a === 1) {
        const c = reloj1(L)
        const th = 20 * Math.sin(W * c)
        pon(q('pend'), { x: EJE[0], y: EJE[1], r: -th })
        pon(q('hora'), { x: 150, y: 122, r: -52 })
        pon(q('minu'), { x: 150, y: 122, r: 20 + 14 * c + 5 * golpe(L, TP, 0.4) * Math.sin((L - TP) * 26) })
        // el segundero avanza a brincos, y con la pausa se queda temblando
        const tic = c * 2.5
        pon(q('segu'), { x: 150, y: 122, r: 6 * (Math.floor(tic) + rebota(Math.min(1, (tic % 1) * 3))) + 2.4 * golpe(L, TP, 0.6) * Math.sin((L - TP) * 34) })
        // la insignia: dos barras que al seguir se juntan en una flecha
        const sale1 = rebota(tramo(L, TP - 0.05, TP + 0.3)) * (1 - suave(tramo(L, 6.2, 6.6)))
        const sigue = suave(tramo(L, TS - 0.15, TS + 0.2))
        forma(q('b1'), mezclaPts(BARRA_1, SEGUIR_1, sigue))
        forma(q('b2'), mezclaPts(BARRA_2, SEGUIR_2, sigue))
        pon(q('insig'), { x: 214, y: 66, sx: Math.max(0, sale1) * (1 + 0.14 * golpe(L, TS + 0.2, 0.3)), r: 8 * golpe(L, TP + 0.3, 0.4) * Math.sin((L - TP) * 22) })
        tiembla = sacude(L, TP, 1.6, 0.3)
        // el punto es el péndulo; en pausa se queda en su extremo, rebotando bajito
        const quietoP = L >= TP && L < TS ? 1 : 0
        const largo = LARGO + 2.2 * quietoP * Math.abs(Math.sin(L * 4.6))
        const rad = (th * Math.PI) / 180
        const [fx, fy] = aCuadro(pr, [EJE[0] + Math.sin(rad) * largo, EJE[1] + Math.cos(rad) * largo])
        const g = golpe(L, TP, 0.25)
        fin = { x: fx, y: fy, sx: 1 + 0.25 * g, sy: 1 - 0.2 * g, r: 0 }
      }

      // ── 2 · el NO ──
      if (a === 2) {
        // el globo se va hacia arriba, y regresa cayendo con todo su peso
        caida = L < 0.45 ? acelera(tramo(L, 0, 0.45)) : L < 1.3 ? 1 : 1 - acelera(tramo(L, 1.3, TN))
        aplasta = golpe(L, TN, 0.28)
        const escrito = L < 0.45 ? 1 : L < 1.3 ? 0 : rebota(tramo(L, TN - 0.03, TN + 0.16))
        traza(q('ene'), escrito)
        traza(q('o'), escrito)
        agita(q('ene'), 1 + 2.5 * golpe(L, TN, 0.6))
        agita(q('o'), 1 + 2.5 * golpe(L, TN, 0.6))
        tiembla = sacude(L, TN, 3.6, 0.42)
        const centro = aCuadro(pr, [150, 100])
        pon(q('noray'), { x: centro[0], y: centro[1], sx: mezcla(0.8, 1.25, frena(tramo(L, TN, TN + 0.5))), o: golpe(L, TN, 0.5) })
        // el punto espera en su rincón, brinca con el golpe y al final se sube al globo de Alex
        const susto = brinco(tramo(L, TN, TN + 0.45), 22)
        if (L < 4.55) fin = { x: RINCON[0], y: RINCON[1] + susto.dy + 2 * Math.sin(L * 3.1), sx: susto.sx, sy: susto.sy, r: 0 }
        else if (L < 5.05) fin = arco(RINCON, INSIGNIA, tramo(L, 4.55, 5.05), 34)
        else if (L < 7.8) {
          const g = golpe(L, 5.05, 0.25)
          fin = { x: INSIGNIA[0], y: INSIGNIA[1] + 1.6 * Math.sin(L * 2.1), sx: 0.8 * (1 + 0.3 * g), sy: 0.8 * (1 - 0.25 * g), r: 0 }
        } else fin = arco(INSIGNIA, RINCON, tramo(L, 7.8, 8.4), 26)
      }
      // el globo con el que contesta
      const cont = a === 2 ? Math.max(0, rebota(tramo(L, 4.25, 4.7)) * (1 - suave(tramo(L, 7.75, 8.1)))) : 0
      pon(q('resp'), { x: RESP[0], y: RESP[1] + 1.6 * Math.sin(L * 2.1), ox: -20, oy: 27, sx: cont })
      traza(q('paloma'), a === 2 ? suave(tramo(L, 4.6, 4.95)) : 0)
      if (a !== 2) ve(q('noray'), 0)

      // ── la figura en su lugar: sola y grande, o chica junto a Alex ──
      const sq = 1 - 0.12 * aplasta
      q('prop').setAttribute('transform', `translate(${pr.x.toFixed(2)} ${(pr.y - 250 * caida + 5 * aplasta).toFixed(2)}) scale(${pr.s.toFixed(4)}) translate(150 100) rotate(${(3 * aplasta * Math.sin(L * 30)).toFixed(2)}) scale(${(2 - sq).toFixed(4)} ${sq.toFixed(4)}) translate(-150 -100)`)
      q('prop').style.setProperty('--z', pr.s.toFixed(3))

      // ── Alex: entra por la izquierda en el segundo compromiso y se queda para el tercero ──
      const esta = (k) => (k >= 1 ? 0 : 1)
      const lado = cambia ? mezcla(esta(de), esta(a), a >= 1 ? rebota(tramo(u, 0.15, 0.8)) : suave(tramo(u, 0, 0.5))) : esta(a)
      q('alexg').setAttribute('transform', `translate(${(ALEX[0] + FUERA * lado).toFixed(2)} ${ALEX[1]})`)
      ve(q('alexg'), lado > 0.98 ? 0 : 1)
      const nueva = a === 1 ? pose1(L) : a === 2 ? pose2(L) : FUERA_POSE
      pose = poseSale && u < 0.6 ? mezclaPose(poseSale, nueva, suave(tramo(u, 0, 0.6))) : nueva
      actua(q, 'a', pose)
      const alza = 1 - tramo(pose.mano[1], 30, 70)
      for (const n of ['am', 'aante', 'amanga']) ve(q(n), alza)

      // ── la hoja: en su mano, y luego volando por encima del hombro ──
      const w = muneca(pose.brazo)
      const mx = w[0] + pose.mano[0] + ALEX[0] + FUERA * lado
      const my = w[1] + pose.mano[1] + ALEX[1]
      const rm = ((mezcla(-39, 3, pose.brazo) + pose.mano[2]) * Math.PI) / 180
      const enMano = [mx + Math.sin(rm) * 30, my - Math.cos(rm) * 30]
      if (a === 2 && L < SUELTA) pon(q('hoja'), { x: enMano[0], y: enMano[1], r: (rm * 180) / Math.PI + 6 * golpe(L, TN, 0.6) * Math.sin((L - TN) * 24), o: presente })
      else if (a === 2 && L < 8.0) {
        // vuela hacia atrás y arriba, girando
        const v = L - SUELTA
        const de1 = pose2(SUELTA)
        const w1 = muneca(de1.brazo)
        const r1 = ((mezcla(-39, 3, de1.brazo) + de1.mano[2]) * Math.PI) / 180
        const x1 = w1[0] + de1.mano[0] + ALEX[0] + Math.sin(r1) * 30
        const y1 = w1[1] + de1.mano[1] + ALEX[1] - Math.cos(r1) * 30
        pon(q('hoja'), { x: x1 - 170 * v, y: y1 - 210 * v + 300 * v * v, r: (r1 * 180) / Math.PI - 420 * v, o: v < 1.1 ? 1 : 0 })
      } else pon(q('hoja'), { x: enMano[0], y: enMano[1], r: (rm * 180) / Math.PI, sx: a === 2 ? rebota(tramo(L, 8.0, 8.4)) : 0, o: a === 2 ? 1 : 0 })

      // ── el punto: en su lugar, o viajando hacia él ──
      let pos = fin
      if (cambia && sale && u < 0.85) {
        const p = tramo(u, 0.05, 0.85)
        const j = brinco(p, 34)
        pos = { x: mezcla(sale.x, fin.x, suave(p)), y: mezcla(sale.y, fin.y, suave(p)) + j.dy, sx: j.sx, sy: j.sy, r: 0 }
      }
      pon(q('pt'), pos)
      ultimo = pos
      camara(q('cam'), 160 + tiembla, 133 + 0.6 * tiembla, a === 0 && etq ? 1 + 0.035 * suave(tramo(L, 2.2, 2.9)) * (1 - suave(tramo(L, 3.4, 4.2))) : 1, 160, 133)
    },
  })

  return {
    /** Vuelve a empezar el compromiso actual en el segundo `t` del reloj (para revisarlo). */
    desde(t) {
      de = a
      poseSale = null
      t0 = t
    },
    ir(i, t) {
      if (i === a || i < 0 || i > 2) return
      cortadaAlSalir = a === 0 && L0 > TC + ALTO && L0 < 8.3
      de = a
      a = i
      sale = { ...ultimo }
      poseSale = JSON.parse(JSON.stringify(pose))
      t0 = t ?? performance.now() / 1000
    },
  }
}
