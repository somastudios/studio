import Trazo from '../core/trazo-vivo.js'
import { actua, persona, muneca, mezclaPose } from './reparto-trazo.js'
import { DUENO, parpadea } from './trazos.js'

// Los dibujos de trazo vivo de las demás escenas de la visita. Cada función recibe un <svg>
// vacío, lo echa a andar y devuelve con qué se le avisa de lo que pasa en la escena.
//
// Un hilo une varias: la maraña. En «Lo que suele pasar» cada problema que el dueño marca le
// agrega vueltas a un nudo sobre su cabeza; en «Lo que entendimos» el punto jala la punta y el
// nudo se vuelve los renglones de su expediente. Cómo se hace y cómo se revisa: skill
// soma-animation.

const { P, D, T, G, monta, remuestra, corre, capsula, madeja, corona, rayos, manoSvg, manoLapiz, lapiz, mezclaPts, tramo, mezcla, suave, frena, acelera, salto, golpe, campana, elastico, rebota, brinco, sacude, pon, camara, traza, ve, forma, agita, punto } = Trazo

const ahora = () => performance.now() / 1000
const HEBRAS = 4
const M = 56

/** La maraña: un garabato de una sola línea, partido en cuatro hebras que se continúan. */
function marana(cx, cy, R) {
  const total = HEBRAS * (M - 1)
  const pt = (i) => {
    const t = i / total
    const a = 2 * Math.PI * 7.4 * t + 1.5 * Math.sin(2 * Math.PI * 3.1 * t)
    const r = R * (0.34 + 0.66 * Math.abs(Math.sin(2 * Math.PI * 2.6 * t + 0.6)))
    return [cx + 1.12 * r * Math.cos(a) + 0.3 * R * Math.sin(2 * Math.PI * 3.3 * t + 1), cy + 0.84 * r * Math.sin(a) + 0.24 * R * Math.cos(2 * Math.PI * 4.1 * t)]
  }
  return Array.from({ length: HEBRAS }, (_, k) => Array.from({ length: M }, (_, j) => pt(k * (M - 1) + j)))
}
const recta = (x0, x1, y) => Array.from({ length: M }, (_, j) => [mezcla(x0, x1, j / (M - 1)), y])
const hebras = (H, cls) => H.map((h, k) => T(D(h, false), { cls, amp: 1.1, n: 'h' + k })).join('')

const tramito = (x0, x1, y, n = 8) => Array.from({ length: n }, (_, i) => [mezcla(x0, x1, i / (n - 1)), y])

/**
 * «Lo que suele pasar». Un carrete de hilo y el punto, que no se están quietos nunca.
 *
 *   0        El punto está sentado en el carrete: lo mece, brinca, la punta del hilo se columpia.
 *   1 a 2    Cada problema marcado: el carrete se encoge, suelta un hilo que da un tirón y se
 *            enreda en una madeja. El hilo nuevo llega en rojo y se enfría. El punto brinca.
 *   3 a 4    La madeja ya es un lío y le sale un «?».
 *   5 a 6    Sale también el «!», azotan hilos sueltos y el punto se esconde detrás del
 *            carrete y se asoma.
 *   7 o más  Ya no cabe: la madeja se sale del cuadro, todo tiembla, y una vuelta laza al
 *            punto, que forcejea y suda.
 *
 * Si desmarca, la madeja se afloja y encoge. Devuelve { pon(n, t) }. viewBox="0 0 300 240".
 */
export function sueleVivo(svg, cuantos = 0) {
  const C = [190, 104] // el centro de la madeja
  const SP = 70 // el carrete, en x
  const PISO = 226
  const radio = (v) => (v < 1 ? 34 * Math.max(0, v) : 26 + 8 * Math.min(v, 6) + 6 * Math.max(0, Math.min(v, 10) - 6))
  let n = cuantos
  let desde = cuantos
  let tk = -9
  let sube = true
  let giro = 0 // lo que ya se ha retorcido con cada cambio

  monta(svg, {
    dur: Infinity,
    cartel: 2,
    svg: () =>
      G(
        'cam',
        T(P.linea(10, PISO, 290, PISO, 7), { cls: 'ln fino', amp: 0.5 }) +
          punto(7, 'ptd') +
          T(D(tramito(SP, SP, 150, 10), false), { cls: 'ln fino', amp: 0.5, n: 'hilo' }) +
          T(D(tramito(SP, SP, 150, 6), false), { cls: 'ln fino', amp: 0.4, n: 'cola' }) +
          G(
            'car',
            T(P.poli([[SP - 16, 186], [SP + 28, 186], [SP + 28, 224], [SP - 16, 224]], true), { cls: 'blq', amp: 0.4, n: 'csombra' }) +
              T(P.poli([[SP - 22, 180], [SP + 22, 180], [SP + 22, 218], [SP - 22, 218]], true), { cls: 'ln tapa', amp: 0.4, n: 'cuerpo' }) +
              [0, 1, 2, 3].map((k) => T(D(tramito(SP - 22, SP + 22, 186 + k * 8, 4), false), { cls: 'ln fino tenue', amp: 0.3, n: 'vu' + k })).join('') +
              T(P.elipse(SP, 218, 31, 7, 14), { cls: 'ln tapa', amp: 0.4 }) +
              T(P.elipse(SP, 180, 31, 7, 14), { cls: 'ln tapa', amp: 0.4 }) +
              T(P.elipse(SP, 180, 8, 2.2, 8), { cls: 'ln fino', amp: 0.15 }),
          ) +
          G('migas', rayos('mig', [[-62, -38, -54, -32], [66, 44, 58, 38], [-68, 40, -60, 35], [0, -70, 0, -61], [58, -52, 52, -46]])) +
          [0, 1, 2].map((k) => T(D(tramito(0, 10, 0, 8), false), { cls: 'ln fino', amp: 0.6, n: 'la' + k })).join('') +
          T(D(madeja(C[0], C[1], 34, 1, 0)), { cls: 'ln', n: 'lio' }) +
          T(D(madeja(C[0], C[1], 34, 1, 0)), { cls: 'ln tz', n: 'nuevo' }) +
          G('duda', T(P.suave([[-7, -9], [-6, -15], [0, -18], [6, -15], [6, -9], [1, -4], [0, 2]]), { cls: 'ln', amp: 0.4, n: 'signo' }) + '<circle class="lleno" cx="0" cy="10" r="2.6"/>') +
          G('admira', T(P.linea(0, -18, 0, 2, 3), { cls: 'ln ln-rojo', amp: 0.3 }) + '<circle class="rojo" cx="0" cy="10" r="2.8"/>') +
          T(D(tramito(0, 10, 0, 7), false), { cls: 'ln fino', amp: 0.5, n: 'soga' }) +
          T(P.elipse(0, 0, 12, 9.5, 10), { cls: 'ln fino', amp: 0.5, n: 'lazo' }) +
          rayos('sudor', [[-10, -12, -15, -19], [0, -14, 0, -22], [10, -12, 15, -19]]) +
          punto(7),
      ),
    paso(q, t) {
      const k = t - tk
      // 0 se encoge · 0.12 sale el hilo · 0.3 el tirón · 0.9 ya quedó
      const nv = mezcla(desde, n, rebota(tramo(k, 0.26, 0.9)))
      const vuelo = sube ? salto(tramo(k, 0, 0.24)) : 0
      const tiron = sube ? salto(tramo(k, 0.14, 0.52)) : 0
      const afloja = sube ? 0 : salto(tramo(k, 0.05, 0.8))
      const pega = sube ? golpe(k, 0.3, 0.5) : 0
      const reposo = 1 - suave(tramo(nv, 0.15, 0.9)) // sin problemas
      const mucho = suave(tramo(nv, 4.4, 5)) // ya son muchos
      const caos = suave(tramo(nv, 6.4, 7.1)) // ya no cabe
      // ── la madeja ──
      const R = radio(nv) * (1 - 0.14 * tiron + 0.06 * afloja) * (1 + 0.018 * Math.sin(t * 1.7))
      const fase = giro + t * (0.5 + 0.18 * Math.min(nv, 6) + 0.6 * caos) + 4.5 * suave(tramo(k, 0.1, 0.7)) * (sube ? 1 : -1)
      const puntos = madeja(C[0], C[1], Math.max(0.5, R), Math.min(1, 0.42 + 0.2 * nv), fase)
      const lio = q('lio')
      forma(lio, puntos)
      ve(lio, nv > 0.03 ? 1 : 0)
      agita(lio, 1 + 0.25 * Math.min(nv, 5) + 1.8 * tiron + 0.8 * caos)
      // el hilo que acaba de llegar va en rojo y se enfría
      forma(q('nuevo'), puntos)
      traza(q('nuevo'), 0.2)
      ve(q('nuevo'), sube && nv > 0.03 ? 1 - suave(tramo(k, 1.1, 2.0)) : 0)
      // hilos sueltos que azotan cuando ya son muchos
      ;[0, 1, 2].forEach((i) => {
        const g = ((i * 123 + 40 + 20 * Math.sin(t * 0.7 + i)) * Math.PI) / 180
        const largo = (18 + 9 * i) * mucho + 26 * caos
        const base = [C[0] + Math.cos(g) * R * 0.86, C[1] + Math.sin(g) * R * 0.86]
        forma(q('la' + i), Array.from({ length: 8 }, (_, j) => {
          const p = j / 7
          const lat = (5 + 7 * caos) * p * Math.sin(p * 5 - t * (7 + 2 * i) + i * 2)
          return [base[0] + Math.cos(g) * largo * p - Math.sin(g) * lat, base[1] + Math.sin(g) * largo * p + Math.cos(g) * lat]
        }))
        ve(q('la' + i), mucho * (i < 2 || caos > 0.5 ? 1 : 0))
      })
      // del carrete a la madeja: flojo, y tieso con el tirón
      const sale = [SP, 174]
      const llega = [C[0] - R * 0.62, C[1] + R * 0.62]
      forma(q('hilo'), Array.from({ length: 10 }, (_, i) => {
        const p = i / 9
        const cuelga = 16 * (1 - tiron) * Math.sin(p * Math.PI)
        return [mezcla(sale[0], llega[0], p) + 4 * (1 - tiron) * Math.sin(p * 6.3 + t * 2.2) * Math.sin(p * Math.PI), mezcla(sale[1], llega[1], p) + cuelga]
      }))
      ve(q('hilo'), nv > 0.03 ? 1 : 0)
      // en reposo, la punta del hilo cuelga del carrete y se columpia
      forma(q('cola'), Array.from({ length: 6 }, (_, i) => {
        const p = i / 5
        return [SP + 20 + 20 * p + 5 * p * Math.sin(t * 2.1 + p * 2), 176 + 22 * p * p + 3 * p * Math.cos(t * 2.1)]
      }))
      ve(q('cola'), reposo)
      // ── el carrete: adelgaza con cada hilo, se encoge antes y brinca con el tirón ──
      const a = 22 - 2.5 * Math.min(nv, 6)
      forma(q('cuerpo'), [[SP - a, 180], [SP + a, 180], [SP + a, 218], [SP - a, 218]])
      forma(q('csombra'), [[SP + 6 - a, 186], [SP + 6 + a, 186], [SP + 6 + a, 224], [SP + 6 - a, 224]])
      const mece = Math.sin(t * 0.9) // el punto, sentado, lo hace girar tantito
      const corre8 = 26 * suave(tramo(k, 0.1, 0.7)) * (sube ? 1 : -1) + 7 * reposo * mece
      ;[0, 1, 2, 3].forEach((i) => {
        const y = 184 + ((((i * 8 + corre8 + giro * 3) % 32) + 32) % 32)
        forma(q('vu' + i), tramito(SP - a, SP + a, y, 4).map(([x, yy], j) => [x, yy + (j - 1.5) * 0.8]))
      })
      const b = brinco(tramo(k, 0.3, 0.64), sube ? 8 : 0)
      const tiembla = caos * 1.2 * Math.sin(t * 31)
      pon(q('car'), { ox: SP, oy: PISO - 1, x: tiembla, y: b.dy, r: 3.5 * pega * Math.sin(k * 30) + 2 * reposo * mece, sx: (1 + 0.08 * vuelo) * b.sx, sy: (1 - 0.1 * vuelo) * b.sy })
      // ── migas y los signos ──
      pon(q('migas'), { ox: C[0], oy: C[1], r: -t * 26, sx: Math.max(0.3, R / 52), o: 0.7 * pega })
      const rr = radio(nv)
      const sx0 = Math.min(270, C[0] + rr * 0.74 + 10)
      const sy0 = Math.max(26, C[1] - rr * 0.86)
      const nervio = 6 * tiron * Math.sin(t * 30) + 5 * caos * Math.sin(t * 19)
      pon(q('duda'), { x: sx0, y: sy0, r: 12 + nervio, sx: Math.max(0, rebota(tramo(nv, 2.5, 3))) })
      pon(q('admira'), { x: Math.min(286, sx0 + 16), y: sy0 - 2, r: 16 - nervio, sx: Math.max(0, rebota(tramo(nv, 4.5, 5))) * (1 + 0.14 * caos * Math.sin(t * 9)) })
      agita(q('signo'), 1 + 2 * tiron + caos)
      // ── el punto ──
      // sentado en el carrete, en el piso, escondido detrás del carrete o lazado
      const susto = brinco(tramo(k, 0.3, 0.72), sube ? 14 : 5)
      const esconde = mucho * (1 - caos)
      const piso = 1 - reposo - esconde - caos
      const ocio = brinco(tramo(t % 4.4, 0.3, 0.8), 11)
      const enCarrete = [SP + 5 * mece, 166 + ocio.dy]
      const enPiso = [134 - 9 * (sube ? salto(tramo(k, 0.3, 0.72)) : 0), 219 + susto.dy]
      const asoma = 0.5 + 0.5 * Math.sin(t * 1.5)
      const detras = [SP + 26 + 10 * asoma * asoma, 219]
      const jalon = salto(tramo(t % 1.15, 0, 0.5))
      const lazado = [140 + 9 * jalon + 2.4 * Math.sin(t * 27), 204 - 5 * jalon]
      const px = enCarrete[0] * reposo + enPiso[0] * Math.max(0, piso) + detras[0] * esconde + lazado[0] * caos
      const py = enCarrete[1] * reposo + enPiso[1] * Math.max(0, piso) + detras[1] * esconde + lazado[1] * caos
      const mira = Math.min(1, nv / 3) * (1 - caos)
      const forc = caos * Math.sin(t * 13)
      const forma1 = { x: px, y: py, sx: (reposo > 0.5 ? ocio.sx : susto.sx) * (1 - 0.08 * mira) * (1 + 0.16 * forc), sy: (reposo > 0.5 ? ocio.sy : susto.sy) * (1 + 0.12 * mira) * (1 - 0.16 * forc) }
      const atras = esconde > 0.5 // detrás del carrete se dibuja el punto de atrás
      pon(q('pt'), { ...forma1, o: atras ? 0 : 1 })
      pon(q('ptd'), { ...forma1, o: atras ? 1 : 0 })
      // la vuelta que lo laza y la soga hasta la madeja
      pon(q('lazo'), { x: px, y: py + 1, r: 8 * Math.sin(t * 13), o: caos })
      const amarra = [C[0] - R * 0.5, C[1] + R * 0.7]
      forma(q('soga'), Array.from({ length: 7 }, (_, i) => {
        const p = i / 6
        return [mezcla(px + 9, amarra[0], p), mezcla(py - 6, amarra[1], p) + 10 * (1 - jalon) * Math.sin(p * Math.PI)]
      }))
      ve(q('soga'), caos)
      pon(q('sudor'), { x: px, y: py, sx: 0.8 + 0.3 * Math.abs(Math.sin(t * 6)), o: caos * (0.4 + 0.6 * Math.abs(Math.sin(t * 6))) })
      // ── la cámara: se sacude con cada tirón; con el caos se abre y no deja de temblar ──
      camara(q('cam'), 150 + (sube ? sacude(k, 0.3, 2.6) : 0) + 0.9 * caos * Math.sin(t * 43), 120 + (sube ? sacude(k, 0.32, 1.6) : 0) + 0.7 * caos * Math.cos(t * 37), 1 - 0.05 * caos, 150, 120)
    },
  })

  return {
    /** Ahora lleva `c` problemas marcados. `t` (opcional) es el segundo del reloj, para revisar. */
    pon(c, t) {
      if (c === n) return
      const tt = t ?? ahora()
      desde = mezcla(desde, n, rebota(tramo(tt - tk, 0.26, 0.9)))
      giro += 4.5 * (sube ? 1 : -1) * suave(tramo(tt - tk, 0.1, 0.7))
      sube = c > n
      n = c
      tk = tt
    },
  }
}

/** Cuándo pasa cada cosa en «Lo que entendimos», según cuántas filas tenga la ficha. */
export function tiemposFicha(K, listas = []) {
  // las filas que ya tienen solución llegan hechas, casi al mismo tiempo; las demás salen de
  // la madeja una por una
  const pend = Array.from({ length: K }, (_, i) => i).filter((i) => !listas[i])
  const paso = Math.min(0.46, 1.5 / Math.max(1, pend.length))
  const filas = Array.from({ length: K }, (_, i) => (listas[i] ? 0.5 + 0.12 * i : 1.6 + pend.indexOf(i) * paso))
  const sello = (pend.length ? 1.6 + (pend.length - 1) * paso : 0.95) + 0.42
  return { paso, filas, pend, sello, fin: sello + 1.75 }
}

/**
 * «Lo que entendimos». Va encima de la ficha de verdad, con sus mismas medidas. La madeja cae
 * sobre la ficha vacía y rebota. El punto llega, toma la punta y le da un tirón. Luego corre
 * por cada fila sacando el hilo, derecho: la madeja se va quedando sin hilo y baja a la fila
 * siguiente. Cuando ya no queda nada, baja una mano con el sello, toma vuelo y estampa.
 * Las filas que ya tienen solución llegan hechas; de la madeja solo sale lo pendiente.
 * `arma({ alto, filas: [[x0, y, x1, lista]], sello: [x, y] })` le da las medidas (el ancho
 * siempre es 320) y `desde(t)` lo arranca.
 */
export function entendidoVivo(svg) {
  const MAXF = 6
  let cfg = null
  let t0 = 1e9
  let tm = null

  monta(svg, {
    dur: Infinity,
    cartel: 3,
    svg: () =>
      G(
        'cam',
        Array.from({ length: MAXF }, (_, i) => T(D(tramito(0, 10, 0), false), { cls: 'ln tz', amp: 0.5, n: 'f' + i })).join('') +
          G('migas', rayos('mig', [[-56, -40, -48, -34], [58, 38, 50, 32], [-60, 36, -52, 30], [0, -64, 0, -55], [52, -46, 46, -40]])) +
          T(D(madeja(0, 0, 40, 1, 0)), { cls: 'ln', n: 'lio' }) +
          G('marca', T(P.circ(0, 0, 13, 16), { cls: 'azul', amp: 0.6 }) + T(P.poli([[-5.8, 0.6], [-1.8, 4.9], [6.4, -4.7]]), { cls: 'ln ln-claro tz', amp: 0.3, n: 'ok' })) +
          corona('ray', 9, 22, 34) +
          punto(6.5) +
          // el sello y la mano que lo empuña: el origen es la base del sello
          G(
            'sello',
            T(D(capsula([4, -52], [24, -260], 18)), { cls: 'ln tapa', amp: 0.5 }) +
              T(D(capsula([0, -8], [0, -24], 9, 3)), { cls: 'ln tapa', amp: 0.3 }) +
              T(P.rect(-18, -10, 36, 10, 3.5), { cls: 'ln tapa', amp: 0.4 }) +
              T(P.linea(-14, -5.2, 14, -5.2, 3), { cls: 'ln fino tenue', amp: 0.2 }) +
              `<g transform="translate(1 -50) rotate(184)">${manoSvg('sm')}</g>`,
          ),
      ),
    paso(q, t) {
      const fuera = { x: -400, y: -400, o: 0 }
      if (!cfg) {
        for (const n of ['lio', 'migas', 'marca', 'ray', 'pt', 'sello']) pon(q(n), fuera)
        return
      }
      const u = Math.max(0, t - t0)
      const K = cfg.filas.length
      const R0 = Math.min(58, cfg.alto * 0.36)
      const centro = [160, Math.min(cfg.alto * 0.5, cfg.filas[0][1] + R0 * 0.6)]
      const inicio = (i) => [cfg.filas[i][0] - 2, cfg.filas[i][1]]
      // 0 cae · 0.45 llega el punto · 0.9 tirón · 1.3 baja a la primera fila · luego una por una
      const cae = acelera(tramo(u, 0, 0.42))
      const pega = golpe(u, 0.42, 0.3)
      const tiron = tm.pend.length ? salto(tramo(u, 0.9, 1.3)) : 0
      // dónde está la madeja y cuánto hilo le queda
      let c = [centro[0], mezcla(-R0 * 1.4, centro[1], cae) - 9 * salto(tramo(u, 0.42, 0.7))]
      let queda = 1
      const P = tm.pend
      for (let i = 0; i < K; i++) {
        const a = tm.filas[i]
        const lista = cfg.filas[i][3]
        const saca = suave(tramo(u, a, a + (lista ? 0.26 : 0.36)))
        if (!lista) {
          const j = P.indexOf(i)
          const va = suave(tramo(u, a - 0.3, a))
          const de = j === 0 ? centro : inicio(P[j - 1])
          if (u >= a - 0.3) c = [mezcla(de[0], inicio(i)[0], va), mezcla(de[1], inicio(i)[1], va) - 10 * salto(tramo(u, a - 0.3, a)) * (j ? 1 : 0)]
          queda = Math.min(queda, 1 - (j + saca) / P.length)
        }
        const [x0, y, x1] = cfg.filas[i]
        forma(q('f' + i), tramito(x0, x1, y))
        traza(q('f' + i), saca)
        ve(q('f' + i), 1 - suave(tramo(u, a + 0.42, a + 0.66)))
        agita(q('f' + i), mezcla(1.8, 0.5, saca))
      }
      for (let i = K; i < MAXF; i++) ve(q('f' + i), 0)
      // si todo llegó resuelto, la madeja es apenas un nudo que se deshace solo
      if (!P.length) queda = 0.35 * (1 - suave(tramo(u, 0.8, 1.2)))
      const R = R0 * Math.pow(Math.max(0, queda), 0.6) * (1 - 0.14 * tiron)
      const lio = q('lio')
      pon(lio, { x: c[0], y: c[1] + 4 * pega, sx: R / 40 * (1 + 0.14 * pega), sy: (R / 40) * (1 - 0.16 * pega) })
      forma(lio, madeja(0, 0, 40, 1, u * (1.6 + 2.6 * tiron) + 6 * (1 - queda)))
      ve(lio, R > 1 ? 1 : 0)
      lio.style.strokeWidth = (3.1 * 40) / Math.max(12, R) > 9 ? '9' : String((3.1 * 40) / Math.max(12, R))
      agita(lio, 2 + 1.4 * tiron)
      pon(q('migas'), { x: centro[0], y: centro[1], r: -u * 26, sx: R0 / 46, o: 0.7 * Math.max(pega, golpe(u, 1.1, 0.4)) })
      // el punto: llega, jala, y luego saca cada fila corriendo de izquierda a derecha
      const S = cfg.sello
      const punta = [centro[0] - R0 * 0.75, centro[1] + R0 * 0.7]
      let pos
      if (u < 0.9) {
        const p = tramo(u, 0.45, 0.9)
        const b = brinco(p, 26)
        pos = { x: mezcla(330, punta[0], suave(p)), y: mezcla(-14, punta[1], suave(p)) + b.dy, sx: b.sx, sy: b.sy }
      } else if (u < (P.length ? tm.filas[P[0]] : tm.sello) - 0.3) pos = { x: punta[0] - 9 * tiron, y: punta[1] + 7 * tiron, sx: 1 + 0.2 * tiron, sy: 1 - 0.16 * tiron }
      else {
        pos = { x: punta[0], y: punta[1], sx: 1, sy: 1 }
        for (let j = 0; j < P.length; j++) {
          const i = P[j]
          const a = tm.filas[i]
          const [x0, y, x1] = cfg.filas[i]
          const de = j === 0 ? punta : [cfg.filas[P[j - 1]][2], cfg.filas[P[j - 1]][1]]
          if (u >= a - 0.3) {
            const p = tramo(u, a - 0.3, a)
            const b = brinco(p, 16)
            const saca = suave(tramo(u, a, a + 0.36))
            pos = { x: mezcla(mezcla(de[0], x0, suave(p)), x1, saca), y: mezcla(de[1], y, suave(p)) + b.dy, sx: b.sx * (1 + 0.25 * salto(saca)), sy: b.sy * (1 - 0.18 * salto(saca)) }
          }
        }
        if (u >= tm.sello) {
          const p = tramo(u, tm.sello, tm.sello + 0.4)
          const b = brinco(p, 22)
          const ult = P.length ? cfg.filas[P[P.length - 1]] : [punta[0], punta[1], punta[0]]
          pos = { x: mezcla(ult[2], S[0], suave(p)), y: mezcla(ult[1], S[1], suave(p)) + b.dy, sx: b.sx, sy: b.sy }
        }
      }
      // la mano con el sello: llega, toma vuelo, estampa y se va
      const ts = tm.sello + 0.15
      const v = u - ts
      const llega = frena(tramo(v, 0, 0.6))
      const vuelo = salto(tramo(v, 0.62, 0.9))
      const baja = acelera(tramo(v, 0.88, 1.02))
      const sella = golpe(v, 1.02, 0.26)
      const quita = rebota(tramo(v, 1.3, 1.68))
      const sefue = acelera(tramo(v, 1.75, 2.3))
      const sy = 1 + (v < 1.02 ? 0.1 * baja : 0) - 0.1 * sella
      pon(q('sello'), {
        x: S[0] + mezcla(mezcla(mezcla(46, 14, llega), 0, baja), 50, sefue) + 8 * quita * (1 - sefue),
        y: S[1] + mezcla(mezcla(mezcla(-190, -50, llega) - 13 * vuelo, 2, baja) - 62 * quita, -230, sefue),
        r: mezcla(10, 0, llega) - 5 * vuelo + 7 * quita,
        sx: 2 - sy,
        sy,
        o: v < 0 ? 0 : 1,
      })
      const ya = v >= 1.02
      pon(q('marca'), { x: S[0], y: S[1], r: -10, o: ya ? 1 : 0 })
      traza(q('ok'), suave(tramo(v, 1.5, 1.85)))
      pon(q('ray'), { x: S[0], y: S[1], sx: mezcla(0.6, 1.2, frena(tramo(v, 1.02, 1.5))), o: golpe(v, 1.02, 0.5) })
      pon(q('pt'), { ...pos, o: ya ? 0 : 1 })
      camara(q('cam'), 160 + sacude(u, 0.42, 2.4) + sacude(v, 1.02, 3), cfg.alto / 2 + sacude(u, 0.43, 1.6), 1, 160, cfg.alto / 2)
    },
  })

  return {
    arma(c) {
      cfg = c
      tm = tiemposFicha(c.filas.length, c.filas.map((x) => x[3]))
    },
    desde(t) {
      t0 = t ?? ahora()
    },
  }
}

/**
 * Enlaza la ficha de una lámina (`.ve-der` con `.ve-ficha`, sus `.ve-item` y `.ve-vivo svg`)
 * con su animación: mide la ficha cuando la lámina entra, arranca el dibujo y hace aparecer
 * cada fila de verdad justo cuando su hilo termina de salir. Devuelve cuándo termina (en
 * segundos de la línea de tiempo `tl`), o 0 si no hubo animación.
 */
export function fichaViva(el, tl, { reduced = false } = {}) {
  const der = el.querySelector('.ve-der')
  const caja = der?.querySelector('.ve-vivo')
  const svg = caja?.querySelector('svg')
  const ficha = der?.querySelector('.ve-ficha')
  const items = [...el.querySelectorAll('.ve-item')].filter((x) => x.querySelector('.ve-t')).slice(0, 6)
  if (reduced || !svg || !ficha || !items.length) {
    if (caja) caja.style.visibility = 'hidden'
    return 0
  }
  const vivo = entendidoVivo(svg)
  svg._vivo = vivo
  const listas = items.map((it) => it.dataset.ok === '1')
  const tm = tiemposFicha(items.length, listas)
  const E = 0.25 // cuándo arranca dentro de la línea de tiempo
  const medir = () => {
    const r = ficha.getBoundingClientRect()
    if (!r.width) return
    const k = 320 / r.width
    const alto = r.height * k
    svg.setAttribute('viewBox', `0 0 320 ${alto.toFixed(1)}`)
    const filas = items.map((it) => {
      const tEl = it.querySelector('.ve-t')
      const b = tEl.getBoundingClientRect()
      const rango = document.createRange()
      rango.selectNodeContents(tEl)
      const ancho = Math.min(b.width, rango.getBoundingClientRect().width || b.width)
      const x0 = (b.left - r.left) * k
      return [x0, (b.top + Math.min(b.height, 30) / 2 - r.top) * k, Math.min(300, x0 + Math.max(60, ancho * k)), it.dataset.ok === '1']
    })
    vivo.arma({ alto, filas, sello: [286, Math.max(26, alto - 30)] })
    // los renglones que resuelve una misma pieza quedan amarrados por la izquierda
    const porSol = new Map()
    items.forEach((it, i) => it.dataset.sol && porSol.set(it.dataset.sol, [...(porSol.get(it.dataset.sol) || []), filas[i][1]]))
    const grupos = [...porSol.values()].filter((g) => g.length > 1)
    der.querySelector('.ve-lazos')?.remove()
    if (grupos.length) {
      const z = document.createElement('div')
      z.className = 've-vivo ve-lazos'
      z.innerHTML = `<svg class="tv cine" viewBox="0 0 320 ${alto.toFixed(1)}" aria-hidden="true"></svg>`
      der.appendChild(z)
      lazos = lazosVivos(z.firstElementChild, grupos, Math.max(5, filas[0][0] - 36))
    }
  }
  let lazos = null
  tl.call(() => {
    medir()
    vivo.desde()
  }, null, E)
  tl.fromTo(caja, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.05)
  tl.fromTo(ficha, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0)
  items.forEach((it, i) => tl.fromTo(it, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, E + tm.filas[i] + (listas[i] ? 0.3 : 0.44)))
  const fin = E + tm.fin
  tl.to(caja, { autoAlpha: 0, duration: 0.35 }, fin)
  tl.call(() => lazos?.desde(), null, E + tm.sello + 1.5)
  return { fin, filas: tm.filas.map((x) => E + x), sello: E + tm.sello + 1.17 }
}

// ── «Primero el problema» ──────────────────────────────────────────────────────────────────

const TAU = Math.PI * 2
const enAro = (r, g) => [r * Math.cos((g * Math.PI) / 180), r * Math.sin((g * Math.PI) / 180)]
/** Reparte n puntos a lo largo de una línea abierta. */
function abierta(v, n) {
  const L = [0]
  for (let i = 1; i < v.length; i++) L.push(L[i - 1] + Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]))
  const out = []
  let j = 1
  for (let i = 0; i < n; i++) {
    const d = (L[L.length - 1] * i) / (n - 1)
    while (j < v.length - 1 && L[j] < d) j++
    const p = (d - L[j - 1]) / (L[j] - L[j - 1] || 1)
    out.push([mezcla(v[j - 1][0], v[j][0], p), mezcla(v[j - 1][1], v[j][1], p)])
  }
  return out
}
const NQ = 64
const RQ = 26
// el gancho del «?»: tres cuartos de aro y la colita que baja al centro
const GANCHO = abierta([...Array.from({ length: 22 }, (_, i) => enAro(RQ, 200 + i * 10)), [8, 27], [1.5, 33], [0, 38], [0, 46]], NQ)
// la lente: el mismo aro, cerrado, empezando donde empieza el gancho
const LENTE = Array.from({ length: NQ }, (_, i) => enAro(RQ, 200 + (360 * i) / (NQ - 1)))
const MANGO = 122 // hacia dónde sale el mango de la lupa, en grados

const lente = (R) => Array.from({ length: NQ }, (_, i) => enAro(R, 200 + (360 * i) / (NQ - 1)))
// el palo del «!»: el gancho, enderezado
const PALO = abierta([[0, -34], [0, 26]], NQ)
const ZOOM = 3.2 // cuánto se acerca el plano de detalle
const RL = 90 // el radio de la lente cuando llena el cuadro
const GRIETA = [286, 100]
const PISO = 172 // donde cae la moneda
const COLADERA = [307, 177]

const fino2 = (formas, amp = 0.25) => T(formas, { cls: 'ln fino', amp })
const tenue = (formas, amp = 0.25) => T(formas, { cls: 'ln fino tenue', amp })
// Lo que cambia con el giro: el dibujo del letrero, lo que se ve por la ventana y lo que hay
// afuera. Así el local es el del cliente y no uno cualquiera.
const GIROS = {
  // la fonda: un plato hondo que humea, cortina de media ventana y una mesita con su taza
  comida: {
    rotulo: () => fino2([P.arco(230, 34, 7.5, 0, 180, 7), P.linea(221, 34, 239, 34, 3), P.suave([[226, 30], [224.6, 27.5], [226.4, 25.4]]), P.suave([[232, 30], [230.6, 27.5], [232.4, 25.4]])]),
    vitrina: () => fino2([0, 1, 2, 3].map((i) => P.arco(230.5 + i * 13, 114, 6.5, 0, 180, 5))) + tenue([P.linea(224, 138, 276, 138, 3)]) + fino2([P.arco(250, 138, 6, 180, 360, 6), P.linea(243, 138, 257, 138, 2)]),
    afuera: () => T(P.elipse(147, 150, 10, 2.8, 10), { cls: 'ln fino tapa', amp: 0.2 }) + fino2([P.linea(147, 153, 147, 176, 3), P.linea(140, 177, 154, 177, 2), P.arco(147, 146.5, 3, 0, 180, 5), P.linea(143.6, 146.5, 150.4, 146.5, 2)]),
  },
  // la tienda: una bolsa en el letrero, el aparador con su repisa y un huacal afuera
  tiendas: {
    rotulo: () => fino2([P.rect(223.5, 31, 13, 11.5, 1.5), P.arco(230, 31, 3.8, 180, 360, 6)]),
    vitrina: () => tenue([P.linea(224, 134, 276, 134, 3)]) + fino2([P.rect(230, 122, 5, 12, 1), P.rect(240, 125, 9, 9, 1), P.circ(259, 129.5, 4.4, 8), P.rect(232, 141, 10, 9, 1), P.circ(252, 146, 4, 8), P.rect(262, 139, 5, 11, 1)]),
    afuera: () => T(P.rect(137, 160, 20, 17, 1.5), { cls: 'ln fino tapa', amp: 0.25 }) + tenue([P.linea(137, 166, 157, 166, 2), P.linea(137, 171.5, 157, 171.5, 2)]) + fino2([P.circ(142.5, 156.5, 3.6, 7), P.circ(150.5, 156, 3.8, 7)]),
  },
  // la barbería: tijeras, un espejo ovalado y el poste de rayas
  cuidado: {
    rotulo: () => fino2([P.circ(224.5, 40, 2.6, 6), P.circ(231.5, 41, 2.6, 6), P.linea(226.4, 38.2, 238, 28.5, 3), P.linea(230.6, 38.6, 226.5, 28, 3)]),
    vitrina: () => fino2([P.elipse(250, 131, 12, 14, 12)]) + tenue([P.linea(244, 124, 249, 129, 2), P.linea(250, 135, 256, 141, 2)]),
    afuera: () => T(P.rect(143, 124, 9, 44, 4), { cls: 'ln fino tapa', amp: 0.2 }) + tenue([0, 1, 2, 3].map((i) => P.linea(143, 134 + i * 9, 152, 128 + i * 9, 2))) + fino2([P.circ(147.5, 120.5, 3.2, 7), P.linea(147.5, 168, 147.5, 177, 2), P.linea(142, 177, 153, 177, 2)]),
  },
  // el consultorio: una cruz, persianas y una maceta
  salud: {
    rotulo: () => T([P.linea(230, 28, 230, 43, 3), P.linea(222.5, 35.5, 237.5, 35.5, 3)], { cls: 'ln', amp: 0.2 }),
    vitrina: () => tenue([0, 1, 2, 3, 4].map((i) => P.linea(226, 120 + i * 6.5, 274, 120 + i * 6.5, 3))),
    afuera: () => T(P.poli([[139, 162], [156, 162], [153, 177], [142, 177]], true), { cls: 'ln fino tapa', amp: 0.2 }) + fino2([P.suave([[147.5, 162], [142, 152], [143, 145]]), P.suave([[147.5, 162], [148, 150], [147, 141]]), P.suave([[147.5, 162], [153, 153], [153, 146]])]),
  },
  // el hotel: una cama en el letrero, cortinas recogidas y una maleta
  estancia: {
    rotulo: () => fino2([P.linea(221.5, 43, 221.5, 30, 2), P.linea(221.5, 39, 239, 39, 3), P.linea(239, 39, 239, 43, 2), P.rect(223.5, 34.5, 5.5, 3.6, 1), P.arco(233.5, 39, 5, 180, 360, 5)]),
    vitrina: () => fino2([P.suave([[224, 114], [236, 126], [226, 150]]), P.suave([[276, 114], [264, 126], [274, 150]])]) + tenue([P.linea(228, 132, 234, 132, 2), P.linea(266, 132, 272, 132, 2)]),
    afuera: () => T(P.rect(138, 158, 19, 19, 3), { cls: 'ln fino tapa', amp: 0.25 }) + fino2([P.arco(147.5, 158, 4.4, 180, 360, 6)]) + tenue([P.linea(143, 158, 143, 177, 2), P.linea(152, 158, 152, 177, 2)]),
  },
  // cualquier otro negocio: un rótulo con su nombre, la ventana de cruz y una maceta
  otro: {
    rotulo: () => fino2([P.suave([[212, 37], [219, 32], [226, 38], [233, 33], [240, 37], [248, 34]])], 0.3),
    vitrina: () => tenue([P.linea(250, 114, 250, 152, 3), P.linea(224, 133, 276, 133, 3)], 0.3),
    afuera: () => T(P.poli([[139, 162], [156, 162], [153, 177], [142, 177]], true), { cls: 'ln fino tapa', amp: 0.2 }) + fino2([P.suave([[147.5, 162], [142, 152], [143, 145]]), P.suave([[147.5, 162], [153, 153], [153, 146]])]),
  },
}

/**
 * El local del cliente: piso, pared, toldo de rayas, letrero, puerta y ventana, con lo propio
 * de su giro. A la derecha la grieta, en rojo, por donde se le va el dinero, y la coladera.
 */
const local = (k, giro = 'otro') => {
  const g = GIROS[giro] || GIROS.otro
  const raya = (i) => [[166 + i * 25.6, 56], [166 + (i + 1) * 25.6, 56], [156 + (i + 1) * 29.6, 80], [156 + i * 29.6, 80]]
  return (
    T(P.linea(132, 177, 318, 177, 6), { cls: 'ln fino', amp: 0.5 }) +
    g.afuera() +
    T(P.rect(170, 84, 132, 93, 2), { cls: 'blq', amp: 0.6 }) +
    T(P.rect(164, 78, 132, 99, 2), { cls: 'ln tapa', amp: 0.6 }) +
    // el toldo: una raya sí y una no con tinte
    T(P.poli([[156, 80], [304, 80], [294, 56], [166, 56]], true), { cls: 'tapa', amp: 0.5 }) +
    T([0, 2, 4].map((i) => P.poli(raya(i), true)), { cls: 'tinte', amp: 0.4 }) +
    T(P.poli([[156, 80], [304, 80], [294, 56], [166, 56]], true), { cls: 'ln', amp: 0.5 }) +
    T([1, 2, 3, 4].map((i) => P.linea(166 + i * 25.6, 57, 156 + i * 29.6, 80, 3)), { cls: 'ln fino', amp: 0.3 }) +
    T([0, 1, 2, 3, 4].map((i) => P.arco(170.8 + i * 29.6, 80, 14.8, 0, 180, 7)), { cls: 'ln tapa', amp: 0.4 }) +
    T([0, 2, 4].map((i) => ({ pts: [...P.arco(170.8 + i * 29.6, 80, 14.8, 0, 180, 7).pts], closed: true })), { cls: 'tinte', amp: 0.4 }) +
    T([0, 1, 2, 3, 4].map((i) => P.arco(170.8 + i * 29.6, 80, 14.8, 0, 180, 7)), { cls: 'ln', amp: 0.4 }) +
    // el letrero cuelga de dos alambres
    G(k + 'letrero', T([P.linea(214, 22, 214, 15, 2), P.linea(246, 22, 246, 15, 2)], { cls: 'ln fino', amp: 0.2 }) + T(P.rect(198, 22, 64, 27, 4), { cls: 'ln tapa', amp: 0.4 }) + g.rotulo()) +
    // la puerta, con su vidrio
    T(P.rect(180, 118, 30, 59, 2), { cls: 'ln tapa', amp: 0.5 }) +
    T(P.rect(185, 123, 20, 18, 2), { cls: 'tinte', amp: 0.3 }) +
    T(P.rect(185, 123, 20, 18, 2), { cls: 'ln fino', amp: 0.3 }) +
    '<circle class="lleno" cx="204" cy="152" r="2.2"/>' +
    // la ventana
    T(P.rect(224, 114, 52, 38, 2), { cls: 'tinte', amp: 0.5 }) +
    g.vitrina() +
    T(P.rect(224, 114, 52, 38, 2), { cls: 'ln', amp: 0.5 }) +
    T(P.linea(221, 153.5, 279, 153.5, 3), { cls: 'ln fino', amp: 0.3 }) +
    T([P.linea(231, 121, 238, 128, 2), P.linea(257, 139, 266, 148, 2)], { cls: 'ln fino tenue', amp: 0.2, n: k + 'brillo' }) +
    // la coladera
    T(P.rect(COLADERA[0] - 8, COLADERA[1] - 1.5, 16, 5, 1.5), { cls: 'ln fino tapa', amp: 0.2 }) +
    tenue([-4, 0, 4].map((d) => P.linea(COLADERA[0] + d, COLADERA[1], COLADERA[0] + d, COLADERA[1] + 2.4, 2)), 0.1) +
    G(
      k + 'fuga',
      T(P.poli([[288, 84], [284, 90], [289, 95], [285, 100]]), { cls: 'ln ln-rojo', amp: 0.5, n: k + 'grieta' }) +
        // la moneda: de canto se ve como raya; de frente, redonda con su marca
        G(k + 'gota', T(P.circ(0, 0, 4.6, 10), { cls: 'ln fino tapa', amp: 0.15 }) + T(P.linea(0, -2, 0, 2, 2), { cls: 'ln fino', amp: 0.08 })) +
        rayos(k + 'plin', [[-5, -3, -9, -8], [0, -4, 0, -10], [5, -3, 9, -8]]),
    )
  )
}
/**
 * La moneda: se asoma por la grieta, se suelta, cae girando, rebota, rueda y se va por la
 * coladera. `u` va de 0 a 1.5. Devuelve dónde va, para que la cámara pueda seguirla.
 */
function gotea(q, k, u) {
  const asoma = rebota(tramo(u, 0, 0.42))
  const cae = acelera(tramo(u, 0.48, 0.86))
  const bota = salto(tramo(u, 0.86, 1.04))
  const rueda = suave(tramo(u, 0.9, 1.18))
  const seva = acelera(tramo(u, 1.16, 1.3))
  const x = mezcla(GRIETA[0] - 0.5, COLADERA[0], rueda)
  const y = mezcla(GRIETA[1] + 5, PISO, cae) - 5 * bota + 9 * seva
  // en el aire gira sobre su canto; en el piso rueda de frente
  const canto = u < 0.86 ? Math.abs(Math.cos(Math.max(0, u - 0.48) * 22)) : 1
  pon(q(k + 'gota'), { x, y, r: 360 * rueda, sx: Math.max(0, asoma) * Math.max(0.16, canto) * (1 - 0.8 * seva), sy: Math.max(0, asoma) * (1 - 0.3 * seva), o: u < 0 || u > 1.3 ? 0 : 1 })
  pon(q(k + 'plin'), { x: COLADERA[0], y: COLADERA[1] - 2, sx: 0.7 + 0.6 * frena(tramo(u, 1.26, 1.5)), o: golpe(u, 1.26, 0.24) })
  return [x, y]
}

/**
 * «Primero el problema», en tres planos (10.9 s, en bucle).
 *   1 · La pregunta   General. Un «?» frente al local; su punto es el punto azul. El punto se
 *                     mete al gancho, el gancho se cierra y queda una lupa. Se acerca al local
 *                     y la lente crece hasta llenar el cuadro: entramos a lo que ve.
 *   2 · Busca         Detalle, a través de la lente. Sube al letrero, baja a la ventana, y de
 *                     pronto la grieta, en rojo: se frena en seco. Una moneda se asoma, cae,
 *                     rueda y se va por la coladera. Por ahí se le va el dinero.
 *   3 · Aquí está     General. Salimos de la lente. La lupa se hace a un lado, el punto brinca
 *                     a la grieta y la marca con un aro. El local se sacude. La lupa se abre,
 *                     se endereza y queda un «!» rojo, grueso y latiendo: ya hay respuesta.
 * `giro` es la familia del negocio (comida, tiendas, cuidado, salud, estancia, otro): el local
 * es el del cliente. Devuelve { desde(t) }. El <svg> lleva viewBox="0 0 320 200".
 */
export function premisaVivo(svg, giro = 'otro') {
  const SALE = [70, 80]
  const FRENTE = [238, 112]
  const A = [232, 48] // el letrero
  const B = [250, 133] // la ventana
  const Cg = [284, 98] // la grieta
  const Dg = [297, 164] // la coladera
  const ASIDE = [124, 92] // a dónde se hace la lupa en el plano 3: al claro, para que el «!» se lea
  const fino = (el, z) => el.style.setProperty('--z', z.toFixed(3))
  const mascara = (n) => `<circle class="mascara" data-n="${n}" cx="160" cy="100" r="${RL + 100}"/>`
  const aro = (n) => G(n, T(P.linea(...enAro(RQ, MANGO), ...enAro(RQ + 27, MANGO), 4), { cls: 'ln tz', amp: 0.4, n: n + 'mango' }) + T(D(GANCHO, false), { cls: 'ln', amp: 0.8, n: n + 'aro' }))

  const corto = {
    cartel: 9.2,
    abre: [70, 80],
    cierra: [285, 98],
    t0: 0,
    planos: [
      {
        nombre: 'La pregunta',
        dur: 3.5,
        svg: () => G('p1mundo', local('p1', giro)) + mascara('p1mas') + aro('p1') + punto(6.5, 'p1pt'),
        paso(q, t) {
          // 0.3 brinca el punto · 0.75 toma vuelo · 0.95 se cierra · 1.6 se acerca · 2.7 entra
          const lupa = elastico(tramo(t, 0.95, 1.6))
          const vuelo = salto(tramo(t, 0.72, 0.98))
          const va = rebota(tramo(t, 1.6, 2.5))
          const atras = salto(tramo(t, 2.45, 2.75))
          const entra = Math.pow(suave(tramo(t, 2.7, 3.5)), 1.4)
          const duda = 1 - suave(tramo(t, 0.72, 1.1))
          const c = [mezcla(mezcla(SALE[0], FRENTE[0], va), 160, entra), mezcla(mezcla(SALE[1], FRENTE[1], va), 100, entra) + 2 * Math.sin(t * 2.3) * (1 - entra) + 3 * vuelo]
          const R = mezcla(RQ * (1 - 0.08 * atras), RL, entra)
          forma(q('p1aro'), entra > 0 ? lente(R) : mezclaPts(GANCHO, LENTE, Math.max(0, lupa)))
          agita(q('p1aro'), 1 + 1.4 * salto(tramo(t, 0.95, 1.6)))
          q('p1aro').style.strokeWidth = String(mezcla(3.1, 5, entra))
          traza(q('p1mango'), suave(tramo(t, 1.2, 1.55)) * (1 - suave(tramo(t, 2.7, 3.0))))
          pon(q('p1'), { x: c[0], y: c[1], r: 7 * duda * Math.sin(t * 2.6 + 0.4) - 6 * salto(tramo(t, 1.6, 2.1)), sx: 1 + 0.07 * vuelo, sy: 1 - 0.07 * vuelo })
          // el punto: abajo es el punto del «?»; brinca, y luego se mete a la lente y mira al frente
          const adentro = suave(tramo(t, 1.0, 1.45))
          const b0 = brinco(tramo(t, 0.28, 0.7), 10)
          const b = brinco(tramo(t, 1.0, 1.45), 20)
          const s = mezcla(1, 9 / 6.5, entra)
          pon(q('p1pt'), { x: c[0] + 8 * adentro * (1 - entra) * (t > 1.6 ? 1 : 0), y: c[1] + mezcla(59, 0, adentro) + (t < 0.9 ? b0.dy : b.dy), sx: s * (t < 0.9 ? b0.sx : b.sx), sy: s * (t < 0.9 ? b0.sy : b.sy) })
          // el local: el letrero se mece cuando la lupa llega; la gotera apenas se nota
          pon(q('p1letrero'), { ox: 230, oy: 22, r: 5 * golpe(t, 2.3, 1.1) * Math.sin((t - 2.3) * 9) })
          ve(q('p1fuga'), 0.22)
          gotea(q, 'p1', (t % 2.1) - 0.2)
          // la cámara se mete: el mundo crece y su línea se adelgaza lo mismo, para que no engorde
          const z = mezcla(1, ZOOM, entra)
          camara(q('p1mundo'), mezcla(160, FRENTE[0] + 12, entra), mezcla(100, FRENTE[1] - 7, entra), z)
          fino(q('p1mundo'), z)
          ve(q('p1mas'), entra)
        },
      },
      {
        nombre: 'Busca',
        dur: 4.0,
        svg: () =>
          G('p2mundo', local('p2', giro)) +
          mascara('p2mas') +
          G('p2rim', T(P.circ(160, 100, RL, 36), { cls: 'ln rim', amp: 0.9 }) + T(P.arco(160, 100, RL - 13, 196, 236, 8), { cls: 'ln fino tenue', amp: 0.4 })) +
          corona('p2ray', 9, 16, 30) +
          punto(9, 'p2pt'),
        paso(q, t) {
          // 0.1 sube al letrero · 1.0 baja a la ventana · 1.95 se va a la grieta · 2.45 la encuentra
          // 2.55 se asoma la moneda · 3.03 se suelta y la sigue · 3.8 se va por la coladera
          const p1 = suave(tramo(t, 0.1, 0.7))
          const p2 = rebota(tramo(t, 1.0, 1.7))
          const p3 = rebota(tramo(t, 1.95, 2.45))
          const sigue = suave(tramo(t, 3.02, 3.62))
          let c = [mezcla(FRENTE[0] + 12, A[0], p1), mezcla(FRENTE[1] - 7, A[1], p1)]
          c = [mezcla(c[0], B[0], p2), mezcla(c[1], B[1], p2)]
          c = [mezcla(c[0], Cg[0], p3), mezcla(c[1], Cg[1], p3)]
          c = [mezcla(c[0], Dg[0], sigue), mezcla(c[1], Dg[1], sigue)]
          const halla = golpe(t, 2.45, 0.45)
          const salpica = golpe(t, 3.81, 0.4)
          camara(q('p2mundo'), c[0] + sacude(t, 2.45, 0.9) + sacude(t, 3.81, 0.5), c[1] + 0.5 * Math.sin(t * 2.2), ZOOM)
          fino(q('p2mundo'), ZOOM)
          // lo que se va encontrando
          pon(q('p2letrero'), { ox: 230, oy: 22, r: 4 * Math.sin(t * 3.1) * (1 - p2) })
          ve(q('p2brillo'), 0.5 + 0.5 * Math.sin(t * 5))
          ve(q('p2fuga'), mezcla(0.25, 1, suave(tramo(t, 2.4, 2.6))))
          gotea(q, 'p2', t - 2.55)
          // la lente: se aplasta al frenar y se sacude al encontrar
          pon(q('p2rim'), { ox: 160, oy: 100, r: 2.5 * halla * Math.sin((t - 2.45) * 28), sx: 1 + 0.03 * halla - 0.02 * salpica, sy: 1 - 0.03 * halla + 0.02 * salpica })
          // el punto es la pupila: mira hacia donde va, y se agranda cuando la ve
          const mira = t < 0.7 ? [2, -9] : t < 1.0 ? [8 * Math.sin(t * 9), -2] : t < 1.7 ? [5, 9] : t < 1.95 ? [7 * Math.sin(t * 10), 2] : t < 2.45 ? [10, -6] : [0, 6 * sigue]
          const g = 1 + 0.45 * halla + 0.25 * salpica
          pon(q('p2pt'), { x: 160 + mira[0] * (1 - halla), y: 100 + mira[1] * (1 - halla), sx: g, sy: g })
          pon(q('p2ray'), { x: 160, y: 100, sx: mezcla(0.7, 1.5, frena(tramo(t, 2.45, 2.9))), o: golpe(t, 2.45, 0.5) })
        },
      },
      {
        nombre: 'Aquí está',
        dur: 4.2,
        svg: () =>
          G('p3mundo', local('p3', giro) + G('p3onda', T(P.circ(0, 0, 13, 12), { cls: 'ln fino', amp: 0.3 })) + G('p3marca', T(P.circ(0, 0, 13, 14), { cls: 'ln ln-azul tz', amp: 0.4, n: 'p3mk' }))) +
          mascara('p3mas') +
          aro('p3') +
          '<circle class="rojo" data-n="p3punto" cx="0" cy="0" r="5.4"/>' +
          corona('p3ray', 8, 18, 30) +
          punto(6.5, 'p3pt'),
        paso(q, t) {
          // 0 salimos de la lente · 0.85 se hace a un lado · 1.25 brinca el punto · 1.7 marca
          // 1.9 la lupa se abre y se endereza · 2.5 ya es «!»
          const sale = suave(tramo(t, 0, 0.85))
          const z = mezcla(ZOOM, 1, Math.pow(sale, 0.8))
          camara(q('p3mundo'), mezcla(Dg[0], 160, sale) + sacude(t, 1.7, 2.6), mezcla(Dg[1], 100, sale) + sacude(t, 1.72, 1.6), z)
          fino(q('p3mundo'), z)
          ve(q('p3mas'), 1 - sale)
          ve(q('p3fuga'), 1)
          gotea(q, 'p3', ((t + 0.6) % 1.9) - 0.1)
          // la lupa: de llenar el cuadro a su tamaño, sobre la grieta; luego se hace a un lado
          const aside = rebota(tramo(t, 0.85, 1.35))
          const c = [mezcla(mezcla(160, Cg[0] - 6, sale), ASIDE[0], aside), mezcla(mezcla(100, Cg[1] + 16, sale), ASIDE[1], aside)]
          const abre = suave(tramo(t, 1.9, 2.25))
          const recta = elastico(tramo(t, 2.2, 2.9))
          const R = mezcla(RL, RQ, Math.pow(sale, 0.7))
          const pts = sale < 1 ? lente(R) : recta > 0 ? mezclaPts(GANCHO, PALO, recta) : mezclaPts(LENTE, GANCHO, abre)
          forma(q('p3aro'), pts)
          const rojo = suave(tramo(t, 2.35, 2.8))
          const late = 1 + 0.16 * Math.sin(t * 7)
          q('p3aro').style.strokeWidth = String(mezcla(mezcla(5, 3.1, sale), 6.6 * late, rojo))
          q('p3aro').style.stroke = rojo > 0.5 ? 'var(--problema)' : ''
          agita(q('p3aro'), 1 + 1.5 * salto(tramo(t, 1.9, 2.9)))
          traza(q('p3mango'), suave(tramo(t, 0.5, 0.85)) * (1 - suave(tramo(t, 1.8, 2.05))))
          const gusto = brinco(tramo(t, 3.0, 3.45), 9)
          pon(q('p3'), { x: c[0], y: c[1] + gusto.dy, r: -8 * salto(tramo(t, 0.85, 1.2)) + 4 * golpe(t, 2.9, 0.5) * Math.sin((t - 2.9) * 22), sx: gusto.sx, sy: gusto.sy })
          // el punto negro del «!» nace cuando el palo ya está derecho
          pon(q('p3punto'), { x: c[0], y: c[1] + 41 + gusto.dy, sx: Math.max(0, rebota(tramo(t, 2.7, 3.0))) * late })
          // el punto azul sale de la lente, brinca a la grieta y la marca
          const brinca = tramo(t, 1.25, 1.7)
          const b = brinco(brinca, 46)
          const pega = golpe(t, 1.7, 0.25)
          const s = mezcla(9 / 6.5, 1, sale)
          pon(q('p3pt'), { x: mezcla(c[0], GRIETA[0] - 1, suave(brinca)), y: mezcla(c[1], GRIETA[1] - 2, suave(brinca)) + b.dy + 2 * pega, sx: s * b.sx * (1 + 0.35 * pega), sy: s * b.sy * (1 - 0.3 * pega) })
          pon(q('p3marca'), { x: GRIETA[0] - 1, y: GRIETA[1] - 2 })
          traza(q('p3mk'), suave(tramo(t, 1.72, 2.1)))
          const o = ((t - 1.75) % 1.1) / 1.1
          pon(q('p3onda'), { x: GRIETA[0] - 1, y: GRIETA[1] - 2, sx: 1 + 1.3 * frena(o), o: t > 1.75 ? 0.7 * (1 - o) : 0 })
          pon(q('p3ray'), { x: GRIETA[0] - 1, y: GRIETA[1] - 2, sx: mezcla(0.6, 1.2, frena(tramo(t, 1.7, 2.15))), o: golpe(t, 1.7, 0.5) })
          pon(q('p3letrero'), { ox: 230, oy: 22, r: 6 * golpe(t, 1.7, 1.0) * Math.sin((t - 1.7) * 11) })
        },
      },
    ],
  }
  monta(svg, corto)
  return {
    desde(t) {
      corto.t0 = t ?? ahora()
    },
  }
}

// ── Una figura que cambia de forma con cada paso ────────────────────────────────────────────
// Es el sistema de «Antes de empezar», suelto: cada paso es { dur, forma, giro(L), svg(),
// detalle(q, L), punto(L) }. Al cambiar de paso lo de antes se desvanece, la figura cambia y se
// pasa tantito, el punto viaja a su nuevo lugar y lo nuevo se dibuja.

const quieto = (x, y) => ({ x, y, sx: 1, sy: 1 })
const va2 = (a, b, p) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p)]
/** Un brinco de a hasta b. */
const arco = (a, b, p, alto) => {
  const j = brinco(p, alto)
  const [x, y] = va2(a, b, suave(p))
  return { x, y: y + j.dy, sx: j.sx, sy: j.sy }
}
/** El punto que va a la fracción p de una línea de puntos. */
const sobre = (pts, p) => {
  const f = Math.max(0, Math.min(1, p)) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return va2(pts[i], pts[i + 1], f - i)
}

function figuraViva(svg, PASOS, { inicial = 0, r = 7, despues = '', centro = [160, 100] } = {}) {
  const vista = (k) => PASOS[k].vista || [centro[0], centro[1], 1]
  let de = inicial
  let a = inicial
  let t0 = null
  let sale = null
  let ultimo = PASOS[inicial].punto(0)

  monta(svg, {
    dur: Infinity,
    cartel: 3,
    svg: () => G('cam', T(D(corre(PASOS[inicial].forma, 7, 7)), { cls: 'blq', n: 'sombra' }) + T(D(PASOS[inicial].forma), { cls: 'ln tapa', n: 'figura' }) + PASOS.map((p, k) => G('d' + k, p.svg())).join('') + despues + punto(r)),
    paso(q, t) {
      if (t0 === null) t0 = t
      const u = t - t0
      const cambia = de !== a
      const pts = cambia ? mezclaPts(PASOS[de].forma, PASOS[a].forma, elastico(tramo(u, 0.12, 0.98))) : PASOS[a].forma
      const presente = suave(tramo(u, cambia ? 0.6 : 0.15, cambia ? 0.98 : 0.6))
      const L = Math.max(0, u - (cambia ? 0.8 : 0.3)) % PASOS[a].dur
      const g = PASOS[a].giro(L)
      const giro = { ox: g.ox, oy: g.oy, r: g.r * presente }
      forma(q('figura'), pts)
      forma(q('sombra'), corre(pts, 7, 7))
      agita(q('figura'), 1 + (cambia ? 1.6 * salto(tramo(u, 0.1, 0.95)) : 0))
      pon(q('figura'), giro)
      pon(q('sombra'), giro)
      PASOS.forEach((p, k) => {
        const d = q('d' + k)
        ve(d, k === a ? presente : k === de ? 1 - tramo(u, 0, 0.18) : 0)
        if (k !== a) return
        pon(d, giro)
        p.detalle(q, L)
      })
      const fin = PASOS[a].punto(L)
      let pos = fin
      if (cambia && sale && u < 0.85) {
        const p = tramo(u, 0.05, 0.85)
        const j = brinco(p, 30)
        pos = { x: mezcla(sale.x, fin.x, suave(p)), y: mezcla(sale.y, fin.y, suave(p)) + j.dy, sx: j.sx, sy: j.sy }
      }
      pon(q('pt'), pos)
      ultimo = pos
      // la cámara: cada paso tiene su encuadre; al llegar la figura, todo se sacude tantito
      const v0 = vista(de)
      const v1 = vista(a)
      const m = cambia ? suave(tramo(u, 0.1, 0.9)) : 1
      const z = mezcla(v0[2], v1[2], m)
      camara(q('cam'), mezcla(v0[0], v1[0], m) + (cambia ? sacude(u, 0.9, 1.8) : 0), mezcla(v0[1], v1[1], m) + (cambia ? sacude(u, 0.92, 1.2) : 0), z, centro[0], centro[1])
      q('cam').style.setProperty('--z', z.toFixed(3))
    },
  })

  return {
    /** Vuelve a empezar el paso actual en el segundo `t` del reloj (para revisarlo). */
    desde(t) {
      de = a
      t0 = t
    },
    /** Se transforma al paso `i`. */
    ir(i, t) {
      if (i === a || !PASOS[i]) return
      de = a
      a = i
      sale = { ...ultimo }
      t0 = t ?? ahora()
    },
    /** Queda en el paso `i` sin transformarse (al entrar a la escena). */
    pon(i, t) {
      if (!PASOS[i]) return
      de = a = i
      sale = null
      t0 = t ?? ahora()
    },
  }
}

// ── «Cómo trabajamos» ───────────────────────────────────────────────────────────────────────

const NF = 96
// todas empiezan arriba al centro y giran hacia la derecha, para que el cambio no se tuerza
const F_LENTE = Array.from({ length: NF }, (_, i) => enAro(56, -90 + (360 * i) / NF)).map(([x, y]) => [160 + x, 104 + y])
const F_ROMBO = remuestra([[160, 32], [238, 110], [160, 188], [82, 110]], NF)
const F_PANTALLA = remuestra([[160, 46], [244, 46], [252, 54], [252, 152], [244, 160], [76, 160], [68, 152], [68, 54], [76, 46]], NF)
const F_HOJA = remuestra([[160, 26], [198, 26], [226, 54], [226, 192], [94, 192], [94, 26]], NF)
const F_LOCAL = remuestra([[160, 40], [236, 40], [248, 78], [236, 78], [236, 192], [84, 192], [84, 78], [72, 78], [84, 40]], NF)
const MINI = marana(160, 104, 17).flat()
// 02 · tres rutas que salen del mismo nudo: una topa con pared, otra da demasiadas vueltas
const NUDO = [160, 166]
const RUTA_A = abierta([NUDO, [146, 146], [126, 128], [112, 113]], 24)
const RUTA_B = abierta([NUDO, [160, 142], [160, 118], [160, 98], [169, 86], [178, 92], [174, 103], [163, 101], [160, 90]], 34)
const RUTA_C = abierta([NUDO, [174, 146], [194, 128], [206, 114]], 24)
const META = [212, 107]
const FIRMA = [[112, 170], [122, 158], [130, 172], [140, 156], [150, 172], [162, 160], [174, 170], [188, 164]]
const RUBRICA = [[108, 180], [136, 176], [170, 181], [198, 174]]
// 05 · el local de «Primero el problema», ya atendido
const GRIETA_L = [[226, 94], [222, 102], [228, 108], [223, 117]]
const PARCHE = [225, 106]
const LLAVE = [98, 152] // el interruptor
const MEDIDOR = [160, 30]

const METODO = [
  {
    // Diagnóstico: una lupa sobre la maraña. El punto la rodea, buscando de dónde sale: el
    // hilo rojo es la causa.
    dur: (Math.PI * 2) / 1.5,
    forma: F_LENTE,
    giro: (L) => ({ ox: 160, oy: 104, r: 4 * Math.sin(L * 1.5) }),
    svg: () =>
      T(P.linea(160 + 56 * Math.cos(2.13), 104 + 56 * Math.sin(2.13), 160 + 96 * Math.cos(2.13), 104 + 96 * Math.sin(2.13), 4), { cls: 'ln', amp: 0.5 }) +
      T(P.arco(160, 104, 44, 196, 246, 6), { cls: 'ln fino tenue', amp: 0.3 }) +
      T(D(MINI, false), { cls: 'ln fino', amp: 1.2, n: 'mini' }) +
      T(D(MINI, false), { cls: 'ln tz', amp: 1.2, n: 'causa' }),
    detalle(q, L) {
      agita(q('mini'), 1.4 + 0.8 * Math.sin(L * 3))
      agita(q('causa'), 1.4 + 0.8 * Math.sin(L * 3))
      // el hilo rojo late cuando el punto pasa cerca
      traza(q('causa'), 0.2)
      ve(q('causa'), 0.55 + 0.45 * Math.sin(L * 1.5 - 1.2))
    },
    punto: (L) => ({ x: 160 + 34 * Math.cos(L * 1.5 - 1.2), y: 104 + 30 * Math.sin(L * 1.5 - 1.2), sx: 1, sy: 1 }),
  },
  {
    // Soluciones: tres rutas salen del nudo. El punto prueba la primera y topa con pared,
    // regresa; la segunda da demasiadas vueltas y lo marea; la tercera llega, y se pinta de azul.
    dur: 7.2,
    forma: F_ROMBO,
    giro: (L) => ({ ox: 160, oy: 110, r: 1.6 * Math.sin(L * 1.3) + 3 * golpe(L, 1.6, 0.4) * Math.sin((L - 1.6) * 24) }),
    svg: () =>
      T(D(RUTA_A, false), { cls: 'ln fino tz', amp: 0.4, n: 'ruA' }) +
      T(D(RUTA_B, false), { cls: 'ln fino tz', amp: 0.4, n: 'ruB' }) +
      T(D(RUTA_C, false), { cls: 'ln fino tz', amp: 0.4, n: 'ruC' }) +
      T(D(RUTA_C, false), { cls: 'ln ln-azul tz', amp: 0.4, n: 'elegida' }) +
      G('muro', T(P.linea(-8, 7, 8, -7, 3), { cls: 'ln', amp: 0.3 })) +
      rayos('choque', [[-4, -6, -9, -13], [2, -7, 4, -15], [-8, -1, -16, -3]]) +
      T(P.circ(META[0], META[1], 9, 10), { cls: 'ln fino tz', amp: 0.3, n: 'meta' }) +
      corona('logro', 7, 13, 21) +
      '<circle class="rojo" cx="160" cy="166" r="3.4"/>',
    detalle(q, L) {
      const fin = 1 - suave(tramo(L, 6.5, 7.1))
      traza(q('ruA'), suave(tramo(L, 0.1, 0.6)) * fin)
      traza(q('ruB'), suave(tramo(L, 0.3, 0.9)) * fin)
      traza(q('ruC'), suave(tramo(L, 0.5, 1.0)) * fin)
      traza(q('meta'), suave(tramo(L, 0.8, 1.1)) * fin)
      pon(q('muro'), { x: 108, y: 109, r: 9 * golpe(L, 1.6, 0.45) * Math.sin((L - 1.6) * 30), sx: rebota(tramo(L, 0.5, 0.8)) * fin })
      pon(q('choque'), { x: 112, y: 113, sx: 0.8 + 0.7 * frena(tramo(L, 1.6, 2.0)), o: golpe(L, 1.6, 0.45) })
      // las dos que no sirvieron se apagan
      ve(q('ruA'), 1 - 0.65 * suave(tramo(L, 2.0, 2.4)))
      ve(q('ruB'), 1 - 0.65 * suave(tramo(L, 3.7, 4.0)))
      traza(q('elegida'), suave(tramo(L, 4.0, 4.7)) * fin)
      pon(q('logro'), { x: META[0], y: META[1], sx: mezcla(0.6, 1.2, frena(tramo(L, 4.7, 5.2))), o: golpe(L, 4.7, 0.5) })
    },
    punto(L) {
      if (L < 1.0) return { x: NUDO[0], y: NUDO[1] - 9 * salto(tramo(L, 0.55, 0.95)), sx: 1, sy: 1 }
      if (L < 1.6) {
        const [x, y] = sobre(RUTA_A, acelera(tramo(L, 1.0, 1.6)))
        return { x, y, sx: 1.15, sy: 0.9 }
      }
      if (L < 2.2) {
        // topa: se aplasta contra la pared y regresa de un rebote
        const g = golpe(L, 1.6, 0.2)
        const [x, y] = sobre(RUTA_A, 1 - frena(tramo(L, 1.72, 2.2)))
        return { x, y: y - 10 * salto(tramo(L, 1.72, 2.2)), sx: 1 - 0.35 * g, sy: 1 + 0.3 * g }
      }
      if (L < 3.3) {
        const [x, y] = sobre(RUTA_B, suave(tramo(L, 2.35, 3.3)))
        return { x, y, sx: 1, sy: 1 }
      }
      if (L < 3.95) {
        // regresa mareado, de lado a lado
        const p = suave(tramo(L, 3.4, 3.95))
        const [x, y] = va2(RUTA_B[RUTA_B.length - 1], NUDO, p)
        return { x: x + 5 * Math.sin(L * 26) * (1 - p), y, sx: 1 - 0.1 * Math.sin(L * 26), sy: 1 + 0.1 * Math.sin(L * 26) }
      }
      if (L < 4.7) {
        const [x, y] = va2(sobre(RUTA_C, suave(tramo(L, 4.0, 4.6))), META, suave(tramo(L, 4.55, 4.7)))
        return { x, y, sx: 1, sy: 1 }
      }
      if (L < 6.5) {
        const g = golpe(L, 4.7, 0.25)
        return { x: META[0], y: META[1], sx: 1 + 0.35 * g, sy: 1 + 0.35 * g }
      }
      return arco(META, NUDO, tramo(L, 6.5, 7.1), 24)
    },
  },
  {
    // Demostración: la pantalla con su «reproducir». El punto lo oprime y el sistema se arma
    // solo: entran tres tarjetas, crecen las barras. El punto da un clic y termina de corona.
    dur: 6.8,
    forma: F_PANTALLA,
    giro: (L) => ({ ox: 160, oy: 104, r: 1.6 * golpe(L, 1.42, 0.4) * Math.sin((L - 1.42) * 22) }),
    svg: () =>
      T([P.linea(160, 160, 160, 184, 3), P.linea(126, 186, 194, 186, 4)], { cls: 'ln', amp: 0.4 }) +
      T(P.linea(70, 62, 250, 62, 6), { cls: 'ln fino tenue tz', amp: 0.3, n: 'barra' }) +
      G('play', T(P.poli([[-16, -22], [22, 0], [-16, 22]], true), { cls: 'ln tapa', amp: 0.4 })) +
      [0, 1, 2].map((i) => G('tj' + i, T(P.rect(80, 70 + i * 28, 72, 22, 5), { cls: 'tinte', amp: 0.3, n: 'tjf' + i }) + T(P.rect(80, 70 + i * 28, 72, 22, 5), { cls: 'ln fino', amp: 0.3 }) + T(P.linea(88, 81 + i * 28, [136, 124, 132][i], 81 + i * 28, 3), { cls: 'ln fino tenue', amp: 0.2 }))).join('') +
      T(P.linea(166, 150, 242, 150, 4), { cls: 'ln fino tz', amp: 0.3, n: 'base' }) +
      [0, 1, 2].map((i) => G('ba' + i, T(P.rect(174 + i * 22, 150 - [26, 44, 64][i], 14, [26, 44, 64][i], 2), { cls: 'ln fino tapa', amp: 0.3 }))).join('') +
      T(P.poli([[86, 80], [90, 85], [98, 75]]), { cls: 'ln ln-azul tz', amp: 0.2, n: 'ok' }),
    detalle(q, L) {
      const fin = 1 - suave(tramo(L, 6.1, 6.7))
      const anda = suave(tramo(L, 1.45, 1.7)) * fin
      pon(q('play'), { x: 160, y: 104, sx: (1 - 0.25 * golpe(L, 1.4, 0.2)) * (1 - anda), o: 1 - anda })
      traza(q('barra'), anda)
      ;[0, 1, 2].forEach((i) => {
        // las tarjetas entran por la izquierda, una tras otra, y se pasan tantito
        const e = rebota(tramo(L, 1.6 + i * 0.16, 2.05 + i * 0.16))
        pon(q('tj' + i), { x: -34 * (1 - e), o: Math.max(0, Math.min(1, e * 2)) * fin })
        ve(q('tjf' + i), i === 0 ? golpe(L, 3.4, 0.9) : 0)
        // y las barras crecen desde su base
        pon(q('ba' + i), { ox: 181 + i * 22, oy: 150, sy: Math.max(0.001, rebota(tramo(L, 2.1 + i * 0.2, 2.6 + i * 0.2))), o: L < 2.1 + i * 0.2 ? 0 : fin })
      })
      traza(q('base'), suave(tramo(L, 1.9, 2.3)) * fin)
      traza(q('ok'), suave(tramo(L, 3.45, 3.7)) * fin)
    },
    punto(L) {
      const espera = [228, 136]
      const tope = [225, 81]
      if (L < 1.0) return { x: espera[0], y: espera[1] + 2 * Math.sin(L * 5), sx: 1, sy: 1 }
      if (L < 1.4) return arco(espera, [160, 104], tramo(L, 1.0, 1.4), 26)
      if (L < 2.9) {
        const g = golpe(L, 1.4, 0.25)
        return { x: 160, y: 104, sx: 1 + 0.35 * g, sy: 1 - 0.3 * g }
      }
      if (L < 3.4) return arco([160, 104], [92, 81], tramo(L, 2.9, 3.4), 16)
      if (L < 3.9) {
        const g = golpe(L, 3.4, 0.22)
        return { x: 92, y: 81, sx: 1 + 0.3 * g, sy: 1 - 0.25 * g }
      }
      if (L < 4.5) return arco([92, 81], tope, tramo(L, 3.9, 4.5), 30)
      if (L < 6.1) {
        const g = golpe(L, 4.5, 0.25)
        return { x: tope[0], y: tope[1] + 1.4 * Math.sin(L * 3), sx: 1 + 0.3 * g, sy: 1 - 0.25 * g }
      }
      return arco(tope, espera, tramo(L, 6.1, 6.7), 16)
    },
  },
  {
    // Plano: una hoja con lo acordado. El punto firma al pie y remata con su rúbrica.
    dur: 5.4,
    forma: F_HOJA,
    giro: (L) => ({ ox: 160, oy: 110, r: -2 + 1.2 * Math.sin(L * 1.2) + 1.5 * golpe(L, 3.4, 0.4) * Math.sin((L - 3.4) * 22) }),
    svg: () =>
      T(P.poli([[198, 26], [198, 54], [226, 54]]), { cls: 'ln fino', amp: 0.3 }) +
      T(P.linea(112, 54, 160, 54, 4), { cls: 'ln tz', amp: 0.4, n: 'tit' }) +
      [0, 1, 2, 3].map((i) => T([P.rect(111, 71 + i * 20, 9, 9, 2)], { cls: 'ln fino tz', amp: 0.2, n: 'cj' + i }) + T(P.linea(128, 76 + i * 20, [206, 190, 206, 168][i], 76 + i * 20, 4), { cls: 'ln fino tz', amp: 0.4, n: 're' + i })).join('') +
      T(P.suave(FIRMA), { cls: 'ln ln-azul tz', amp: 0.5, n: 'firma' }) +
      T(P.suave(RUBRICA), { cls: 'ln ln-azul tz', amp: 0.5, n: 'rubrica' }),
    detalle(q, L) {
      const fin = 1 - suave(tramo(L, 4.8, 5.3))
      traza(q('tit'), suave(tramo(L, 0.05, 0.4)) * fin)
      ;[0, 1, 2, 3].forEach((i) => {
        traza(q('cj' + i), suave(tramo(L, 0.2 + i * 0.22, 0.5 + i * 0.22)) * fin)
        traza(q('re' + i), suave(tramo(L, 0.3 + i * 0.22, 0.85 + i * 0.22)) * fin)
      })
      traza(q('firma'), suave(tramo(L, 2.1, 3.0)) * fin)
      traza(q('rubrica'), acelera(tramo(L, 3.1, 3.4)) * fin)
    },
    punto(L) {
      const espera = [240, 60]
      if (L < 1.5) return { x: espera[0], y: espera[1] + 2 * Math.sin(L * 4.4), sx: 1, sy: 1 }
      if (L < 2.0) return arco(espera, FIRMA[0], tramo(L, 1.5, 2.0), 24)
      if (L < 3.0) {
        const [x, y] = sobre(abierta(FIRMA, 30), suave(tramo(L, 2.1, 3.0)))
        return quieto(x, y)
      }
      if (L < 3.4) {
        // la rúbrica: un trazo rápido de regreso y hacia adelante
        const [x, y] = sobre(abierta([FIRMA[FIRMA.length - 1], ...RUBRICA], 20), acelera(tramo(L, 3.0, 3.4)))
        return { x, y, sx: 1.25, sy: 0.85 }
      }
      if (L < 4.8) {
        const g = golpe(L, 3.4, 0.25)
        return { x: 204, y: 172, sx: 1 + 0.3 * g, sy: 1 - 0.25 * g }
      }
      return arco([204, 172], espera, tramo(L, 4.8, 5.4), 20)
    },
  },
  {
    // Implementación: vuelve el local de «Primero el problema», ya atendido. El punto le pone
    // un parche a la grieta y deja de fugarse; sube el interruptor y se encienden los vidrios;
    // se sube al medidor y la aguja llega al otro lado. Lo que se prometió, medido.
    dur: 7.8,
    forma: F_LOCAL,
    giro: (L) => ({ ox: 160, oy: 192, r: 1.6 * golpe(L, 1.75, 0.4) * Math.sin((L - 1.75) * 24) }),
    svg: () =>
      T([0, 1, 2, 3].map((i) => P.arco(101 + i * 39.3, 78, 19.6, 0, 180, 7)), { cls: 'ln', amp: 0.4, n: 'itoldo' }) +
      G('ipuerta', T(P.rect(113, 138, 20, 16, 2), { cls: 'azul', amp: 0.2, n: 'iluz2' }) + T(P.poli([[108, 192], [108, 132], [138, 132], [138, 192]]), { cls: 'ln', amp: 0.4 }) + T(P.rect(113, 138, 20, 16, 2), { cls: 'ln fino', amp: 0.2 })) +
      G('ivent', T(P.rect(152, 126, 50, 34, 2), { cls: 'azul', amp: 0.3, n: 'iluz' }) + T(P.rect(152, 126, 50, 34, 2), { cls: 'ln fino', amp: 0.4 }) + T([P.linea(177, 126, 177, 160, 3), P.linea(152, 143, 202, 143, 3)], { cls: 'ln fino tenue', amp: 0.3 })) +
      T(P.poli(GRIETA_L), { cls: 'ln ln-rojo', amp: 0.5, n: 'igrieta' }) +
      G('imon', T(P.circ(0, 0, 4.4, 9), { cls: 'ln fino tapa', amp: 0.15 }) + T(P.linea(0, -2, 0, 2, 2), { cls: 'ln fino', amp: 0.08 })) +
      G('iparche', T(P.rect(-10, -6.5, 20, 13, 3), { cls: 'ln tapa', amp: 0.25 }) + T([P.linea(-5, -3, -5, 3, 2), P.linea(0, -3, 0, 3, 2), P.linea(5, -3, 5, 3, 2)], { cls: 'ln fino tenue', amp: 0.1 })) +
      rayos('izas', [[-9, -9, -15, -16], [0, -11, 0, -20], [9, -9, 15, -16]]) +
      T(P.rect(LLAVE[0] - 6, LLAVE[1] - 10, 12, 20, 3), { cls: 'ln fino tapa', amp: 0.2, n: 'icaja' }) +
      G('ipal', T(P.linea(0, 0, 0, -9, 2), { cls: 'ln', amp: 0.15 })) +
      // el medidor
      T(P.arco(MEDIDOR[0], MEDIDOR[1], 22, 180, 360, 12), { cls: 'ln tz', amp: 0.3, n: 'iarco' }) +
      T([200, 232, 270, 308, 340].map((g) => P.linea(MEDIDOR[0] + 17 * Math.cos((g * Math.PI) / 180), MEDIDOR[1] + 17 * Math.sin((g * Math.PI) / 180), MEDIDOR[0] + 21 * Math.cos((g * Math.PI) / 180), MEDIDOR[1] + 21 * Math.sin((g * Math.PI) / 180), 2)), { cls: 'ln fino tenue tz', amp: 0.1, n: 'imarcas' }) +
      G('iaguja', T(P.linea(0, 0, 0, -17, 3), { cls: 'ln ln-azul', amp: 0.2 })) +
      T(P.poli([[190, 20], [196, 27], [208, 12]]), { cls: 'ln ln-azul tz', amp: 0.3, n: 'ilisto' }),
    detalle(q, L) {
      const fin = 1 - suave(tramo(L, 7.1, 7.7))
      cae(q('itoldo'), L, 0.1)
      pon(q('ipuerta'), { ox: 123, oy: 192, sy: Math.max(0.001, rebota(tramo(L, 0.35, 0.75))) })
      brota(q('ivent'), L, 0.6, 177, 143)
      // la grieta y su fuga, hasta que llega el parche
      const parche = rebota(tramo(L, 1.75, 2.05)) * fin
      ve(q('igrieta'), suave(tramo(L, 0.8, 1.0)) * (1 - suave(tramo(L, 1.75, 1.85)) * (L < 7.1 ? 1 : 0)))
      const f = (L * 1.5) % 1
      pon(q('imon'), { x: 224, y: mezcla(122, 186, f * f), sx: Math.max(0.2, Math.abs(Math.cos(f * 9))), o: L > 0.9 && L < 1.75 ? 1 - tramo(f, 0.85, 1) : 0 })
      pon(q('iparche'), { x: PARCHE[0], y: PARCHE[1], r: -18, sx: Math.max(0, parche) })
      pon(q('izas'), { x: PARCHE[0], y: PARCHE[1], sx: 0.7 + 0.6 * frena(tramo(L, 1.75, 2.2)), o: golpe(L, 1.75, 0.45) })
      // el interruptor y las luces: primero la ventana, luego el vidrio de la puerta
      traza(q('icaja'), 1)
      const sube = rebota(tramo(L, 2.75, 3.05)) * fin
      pon(q('ipal'), { x: LLAVE[0], y: LLAVE[1] + 1, r: 180 - 180 * Math.max(0, sube) })
      const luz = (a) => suave(tramo(L, a, a + 0.12)) * (0.75 + 0.25 * Math.sign(Math.sin(L * 50)) * (L < a + 0.35 ? 1 : 0) + (L >= a + 0.35 ? 0.25 : 0)) * fin
      // encendidas se ven azules: las prendió el punto
      ve(q('iluz'), 0.62 * luz(2.95))
      ve(q('iluz2'), 0.62 * luz(3.15))
      // el medidor: se dibuja, y la aguja cruza y se queda temblando
      traza(q('iarco'), suave(tramo(L, 3.2, 3.6)) * fin)
      traza(q('imarcas'), suave(tramo(L, 3.4, 3.7)) * fin)
      const mide = rebota(tramo(L, 4.0, 4.7)) * fin
      pon(q('iaguja'), { x: MEDIDOR[0], y: MEDIDOR[1], r: mezcla(-72, 58, mide) + 2 * Math.sin(L * 9) * (L > 4.7 ? 1 : 0), o: suave(tramo(L, 3.6, 3.8)) * fin })
      traza(q('ilisto'), suave(tramo(L, 4.7, 5.0)) * fin)
    },
    punto(L) {
      const espera = [262, 176]
      if (L < 1.3) return { x: espera[0], y: espera[1] + 2 * Math.sin(L * 4), sx: 1, sy: 1 }
      if (L < 1.75) return arco(espera, [PARCHE[0] + 12, PARCHE[1] - 2], tramo(L, 1.3, 1.75), 30)
      if (L < 2.3) {
        const g = golpe(L, 1.75, 0.22)
        return { x: PARCHE[0] + 12 - 3 * g, y: PARCHE[1] - 2, sx: 1 - 0.3 * g, sy: 1 + 0.25 * g }
      }
      if (L < 2.75) return arco([PARCHE[0] + 12, PARCHE[1] - 2], [LLAVE[0], LLAVE[1] + 14], tramo(L, 2.3, 2.75), 34)
      if (L < 3.3) {
        // empuja el interruptor hacia arriba
        const e = rebota(tramo(L, 2.75, 3.05))
        return { x: LLAVE[0], y: LLAVE[1] + 14 - 14 * Math.max(0, e), sx: 1, sy: 1 }
      }
      if (L < 3.9) return arco([LLAVE[0], LLAVE[1]], MEDIDOR, tramo(L, 3.3, 3.9), 40)
      if (L < 7.1) {
        const g = golpe(L, 3.9, 0.25)
        return { x: MEDIDOR[0], y: MEDIDOR[1], sx: 0.8 * (1 + 0.3 * g), sy: 0.8 * (1 - 0.25 * g) }
      }
      return arco(MEDIDOR, espera, tramo(L, 7.1, 7.7), 30)
    },
  },
]

/** «Cómo trabajamos»: una figura por paso. El <svg> lleva viewBox="44 0 240 212". */
export const metodoVivo = (svg, inicial = 0) => figuraViva(svg, METODO, { inicial, centro: [164, 106] })

// ── «¿Hasta dónde quiere llegar?» ───────────────────────────────────────────────────────────

const F_PUESTO = remuestra([[160, 104], [212, 104], [222, 126], [208, 126], [208, 192], [112, 192], [112, 126], [98, 126], [108, 104]], NF)
const F_EDIFICIO = remuestra([[160, 22], [226, 22], [226, 86], [250, 86], [250, 192], [70, 192], [70, 86], [94, 86], [94, 22]], NF)
const vive = (L) => ({ ox: 160, oy: 192, r: 0.7 * Math.sin(L * 1.3) })
const luzDe = (q, L, x, y, cuando, tam = 1) => {
  const luz = rebota(tramo(L, cuando, cuando + 0.4))
  pon(q('luz'), { x, y, sx: tam * luz * (1 + 0.08 * Math.sin(L * 6)), r: L * 14, o: luz })
}

/** Una pieza que cae de arriba y rebota. */
const cae = (el, L, cuando, alto = 46) => {
  const p = rebota(tramo(L, cuando, cuando + 0.42))
  pon(el, { y: -alto * (1 - p), o: L < cuando ? 0 : 1 })
}
/** Una pieza que brota desde su centro. */
const brota = (el, L, cuando, ox, oy) => pon(el, { ox, oy, sx: Math.max(0, rebota(tramo(L, cuando, cuando + 0.32))) })
/** El polvo que levanta la figura al asentarse. */
const polvo = (q, L, x0, x1) => {
  const g = golpe(L, 0.1, 0.55)
  pon(q('polvoi'), { x: x0 - 10 * (1 - g), y: 190, o: g })
  pon(q('polvod'), { x: x1 + 10 * (1 - g), y: 190, o: g })
}

const ALCANCE = [
  {
    // Essential: un puesto. Lo justo, y ya atiende. Cae el toldo y se pone la barra.
    dur: 1e6,
    vista: [160, 144, 1.55],
    forma: F_PUESTO,
    giro: vive,
    svg: () =>
      T([0, 1, 2].map((i) => P.arco(116.3 + i * 36.7, 126, 18.3, 0, 180, 7)), { cls: 'ln', amp: 0.4, n: 'a0toldo' }) +
      T(P.linea(112, 158, 208, 158, 4), { cls: 'ln tz', amp: 0.4, n: 'a0barra' }) +
      T([P.linea(136, 172, 136, 180, 2), P.linea(160, 170, 160, 180, 2), P.linea(184, 172, 184, 180, 2)], { cls: 'ln fino tenue tz', amp: 0.2, n: 'a0tabla' }),
    detalle(q, L) {
      cae(q('a0toldo'), L, 0.1, 30)
      traza(q('a0barra'), suave(tramo(L, 0.45, 0.8)))
      traza(q('a0tabla'), suave(tramo(L, 0.7, 1.0)))
      pon(q('luz'), { x: 160, y: 150, sx: 0, o: 0 })
      polvo(q, L, 108, 212)
    },
    punto: (L) => {
      const b = brinco(tramo(L % 3.2, 0.2, 0.7), 9)
      return { x: 160, y: 150 + b.dy, sx: b.sx, sy: b.sy }
    },
  },
  {
    // Advanced: el local completo. Cae el toldo, sube la puerta, brota la ventana y se enciende.
    dur: 1e6,
    vista: [160, 106, 1.14],
    forma: F_LOCAL,
    giro: vive,
    svg: () =>
      T([0, 1, 2, 3].map((i) => P.arco(101 + i * 39.3, 78, 19.6, 0, 180, 7)), { cls: 'ln', amp: 0.4, n: 'a1toldo' }) +
      T(P.poli([[112, 192], [112, 132], [146, 132], [146, 192]]), { cls: 'ln', amp: 0.4, n: 'a1puerta' }) +
      '<circle class="lleno" data-n="a1perilla" cx="139" cy="164" r="2.4"/>' +
      G('a1vent', T(P.rect(166, 126, 50, 34, 2), { cls: 'ln fino', amp: 0.4 }) + T([P.linea(191, 126, 191, 160, 3), P.linea(166, 143, 216, 143, 3)], { cls: 'ln fino tenue', amp: 0.3 })),
    detalle(q, L) {
      cae(q('a1toldo'), L, 0.1)
      pon(q('a1puerta'), { ox: 129, oy: 192, sy: Math.max(0, rebota(tramo(L, 0.35, 0.75))) })
      ve(q('a1perilla'), tramo(L, 0.75, 0.85))
      brota(q('a1vent'), L, 0.6, 191, 143)
      luzDe(q, L, 160, 28, 0.95, 0.8)
      polvo(q, L, 80, 240)
    },
    punto: (L) => {
      const g = golpe(L, 0.6, 0.25)
      return { x: 160, y: 28, sx: 1 + 0.3 * g, sy: 1 - 0.25 * g }
    },
  },
  {
    // Enterprise: dos pisos. Todo llega por partes: toldo, puerta doble, ventanas de abajo y,
    // una por una, las de arriba. La luz se ve desde lejos.
    dur: 1e6,
    vista: [160, 92, 1],
    forma: F_EDIFICIO,
    giro: vive,
    svg: () =>
      [0, 1, 2].map((i) => G('a2a' + i, T(P.rect(106 + i * 38, 38, 26, 30, 2), { cls: 'ln fino', amp: 0.4 }) + T(P.linea(106 + i * 38, 53, 132 + i * 38, 53, 2), { cls: 'ln fino tenue', amp: 0.2 }))).join('') +
      T([0, 1, 2, 3].map((i) => P.arco(92.5 + i * 45, 86, 22.5, 0, 180, 7)), { cls: 'ln', amp: 0.4, n: 'a2toldo' }) +
      G('a2puerta', T(P.poli([[140, 192], [140, 134], [180, 134], [180, 192]]), { cls: 'ln', amp: 0.4 }) + T(P.linea(160, 134, 160, 192, 3), { cls: 'ln fino', amp: 0.3 })) +
      G('a2vi', T(P.rect(86, 130, 38, 34, 2), { cls: 'ln fino', amp: 0.4 })) +
      G('a2vd', T(P.rect(196, 130, 38, 34, 2), { cls: 'ln fino', amp: 0.4 })),
    detalle(q, L) {
      cae(q('a2toldo'), L, 0.1)
      pon(q('a2puerta'), { ox: 160, oy: 192, sy: Math.max(0, rebota(tramo(L, 0.3, 0.7))) })
      brota(q('a2vi'), L, 0.55, 105, 147)
      brota(q('a2vd'), L, 0.67, 215, 147)
      ;[0, 1, 2].forEach((i) => brota(q('a2a' + i), L, 0.85 + i * 0.14, 119 + i * 38, 53))
      luzDe(q, L, 160, 8, 1.3, 1.15)
      polvo(q, L, 66, 254)
    },
    punto: (L) => {
      const g = golpe(L, 0.6, 0.25)
      return { x: 160, y: 8, sx: 1 + 0.3 * g, sy: 1 - 0.25 * g }
    },
  },
]

/** «¿Hasta dónde quiere llegar?»: el local se construye con el nivel. viewBox="44 -22 240 232". */
export function alcanceVivo(svg, inicial = 0) {
  const lineas = (s) => rayos(s, [[0, 0, -9 * (s === 'pi' ? 1 : -1), -7], [0, 0, -12 * (s === 'pi' ? 1 : -1), 0], [0, 0, -8 * (s === 'pi' ? 1 : -1), 6]])
  return figuraViva(svg, ALCANCE, { inicial, centro: [164, 94], despues: G('polvoi', lineas('pi')) + G('polvod', lineas('pd')) + G('luz', corona('a-rayos', 7, 13, 23)) })
}

// ── «Antes de cerrar» ───────────────────────────────────────────────────────────────────────

/**
 * La libreta, en detalle. Una mano con lápiz espera a un lado, golpeteando. Cada respuesta
 * trae la mano a su renglón: levanta la punta, escribe meciendo la muñeca, y luego palomea si
 * «también le pasa» o tacha si no. La goma del lápiz es el punto azul. `valores` es lo ya contestado: true, false o null por
 * renglón. Devuelve { pon(i, valor, t) }. viewBox="0 0 240 200".
 */
export function rondaVivo(svg, valores = []) {
  const N = Math.max(1, Math.min(3, valores.length || 3))
  const Y = [68, 108, 148]
  const REPOSO = [168, 172]
  const est = Array.from({ length: N }, (_, i) => ({ v: valores[i] ?? null, t: -9 }))
  const garabato = (y) => P.suave(Array.from({ length: 9 }, (_, k) => [78 + k * 12.5, y + (k % 2 ? -2.6 : 2.2) * (k && k < 8 ? 1 : 0.3)]))
  let ultima = -1
  let sale = REPOSO // dónde estaba la punta cuando le llegó trabajo

  monta(svg, {
    dur: Infinity,
    cartel: 2,
    svg: () =>
      G(
        'cam',
        G(
          'hoja',
          T(P.rect(40, 32, 172, 156, 6), { cls: 'blq', amp: 0.5 }) +
            T(P.rect(34, 26, 172, 156, 6), { cls: 'ln tapa', amp: 0.6 }) +
            T(Array.from({ length: 9 }, (_, k) => P.arco(50 + k * 17.5, 26, 4.6, 150, 390, 6)), { cls: 'ln fino', amp: 0.2 }) +
            T(P.linea(48, 46, 120, 46, 4), { cls: 'ln fino tenue', amp: 0.3 }) +
            Array.from({ length: N }, (_, i) => {
              const y = Y[i]
              return (
                T(P.rect(50, y - 8, 15, 15, 3), { cls: 'ln fino', amp: 0.25 }) +
                T(P.linea(76, y + 10, 192, y + 10, 5), { cls: 'ln fino tenue', amp: 0.3 }) +
                T(garabato(y), { cls: 'ln tz', amp: 0.5, n: 're' + i }) +
                T(P.poli([[52, y], [56.5, y + 5], [67, y - 8]]), { cls: 'ln ln-azul tz', amp: 0.3, n: 'ok' + i }) +
                T(P.poli([[72, y + 5], [110, y - 5], [146, y + 4], [184, y - 5]]), { cls: 'ln tz', amp: 0.4, n: 'ta' + i })
              )
            }).join(''),
        ) +
          // la mano que escribe: el origen es la punta del lápiz
          manoLapiz('lm'),
      ),
    paso(q, t) {
      // en reposo la mano no se mueve: los dedos hacen de bisagra y solo la punta golpetea
      let punta = REPOSO
      let sube = 0.8 * (salto(tramo(t % 2.6, 0.2, 0.42)) + salto(tramo(t % 2.6, 0.46, 0.68)))
      let aprieta = 0
      let mece = 1.5 * Math.sin(t * 1.7)
      let tacha = 0
      est.forEach((e, i) => {
        const k = t - e.t
        const y = Y[i]
        const hay = e.v !== null
        // 0 va al renglón · 0.3 escribe · 0.85 brinca a la marca · 0.95 palomea o tacha · 1.25 se va
        traza(q('re' + i), hay ? suave(tramo(k, 0.3, 0.82)) : 0)
        traza(q('ok' + i), e.v === true ? suave(tramo(k, 0.97, 1.22)) : 0)
        traza(q('ta' + i), e.v === false ? suave(tramo(k, 0.97, 1.2)) : 0)
        agita(q('re' + i), 1 + 1.5 * (k > 0.3 && k < 0.85 ? 1 : 0))
        if (i !== ultima || k > 1.65 || !hay) return
        const va = rebota(tramo(k, 0, 0.3))
        const escribe = tramo(k, 0.3, 0.82)
        const marca = e.v ? [[52, y], [56.5, y + 5], [67, y - 8]] : [[72, y + 5], [110, y - 5], [146, y + 4], [184, y - 5]]
        let p = [mezcla(sale[0], 78, va), mezcla(sale[1], y, va)]
        sube = salto(tramo(k, 0, 0.3))
        if (k >= 0.3) {
          p = [mezcla(78, 178, suave(escribe)), y + 2.4 * Math.sin(k * 46) * (escribe < 1 ? 1 : 0)]
          sube = 0
        }
        if (k >= 0.82) {
          p = [mezcla(178, marca[0][0], suave(tramo(k, 0.82, 0.97))), mezcla(y, marca[0][1], suave(tramo(k, 0.82, 0.97)))]
          sube = salto(tramo(k, 0.82, 0.97))
        }
        if (k >= 0.97) {
          p = sobre(abierta(marca, 16), suave(tramo(k, 0.97, 1.21)))
          sube = 0
        }
        if (k >= 1.25) {
          const r = suave(tramo(k, 1.25, 1.65))
          const fin = marca[marca.length - 1]
          p = [mezcla(fin[0], REPOSO[0], r), mezcla(fin[1], REPOSO[1], r)]
          sube = salto(r)
        }
        punta = p
        aprieta = suave(tramo(k, 0.2, 0.32)) * (1 - suave(tramo(k, 1.22, 1.35)))
        // la muñeca se mece con cada trazo
        mece = -3 * aprieta + 2.6 * aprieta * Math.sin(k * 23)
        if (e.v === false) tacha = golpe(k, 1.0, 0.3)
      })
      lapiz(q, 'lm', punta[0], punta[1], { r: mece, sube, aprieta })
      pon(q('hoja'), { ox: 120, oy: 104, r: -3 + 1.2 * tacha * Math.sin(t * 40) })
      camara(q('cam'), 120 + 2.2 * tacha * Math.sin(t * 70), 100, 1, 120, 100)
    },
  })

  return {
    /** El renglón `i` quedó en `v` (true: también le pasa, false: no). */
    pon(i, v, t) {
      if (!est[i] || est[i].v === v) return
      const tt = t ?? ahora()
      // de dónde sale la mano: del reposo, o de donde la dejó el renglón anterior si iba de regreso
      sale = REPOSO
      est[i] = { v, t: tt }
      ultima = i
    },
  }
}

// ── «¿Cuál le urge más?» y los lazos de la ficha ────────────────────────────────────────────

/**
 * Los problemas que marcó, colgando como hilos de una barra. Se mecen mientras nadie elige.
 * Al elegir uno, el punto baja por él y lo tensa; los demás se enrollan arriba, guardados
 * para después. `n` es cuántos hilos (2 a 6) y `elegido` el que ya estaba elegido, o -1.
 * Devuelve { elige(i, t) }. viewBox="44 -22 240 232".
 */
export function urgeVivo(svg, n, elegido = -1) {
  const N = Math.max(2, Math.min(6, n))
  const X = (i) => 92 + (i * 144) / (N - 1)
  const TOPE = 6
  const NP = 18
  let sel = elegido >= 0 && elegido < N ? elegido : -1
  let antes = sel
  let ts = -9
  let ultimo = [X(0), TOPE - 9]
  let sale = null
  // lo que mide cada estado: [largo, cuánto ondea, cuánto se enrolla]
  const estado = (i, s) => (s < 0 ? [96 + 14 * ((i * 7) % 3), 1, 0] : s === i ? [150, 0, 0] : [30, 0.4, 1])

  monta(svg, {
    dur: Infinity,
    cartel: 2,
    svg: () =>
      T(P.linea(70, TOPE, 258, TOPE, 8), { cls: 'ln', amp: 0.5 }) +
      T([P.linea(70, TOPE - 9, 70, TOPE + 9, 2), P.linea(258, TOPE - 9, 258, TOPE + 9, 2)], { cls: 'ln', amp: 0.3 }) +
      Array.from({ length: N }, (_, i) => T(D(Array.from({ length: NP }, (_, k) => [X(i), TOPE + k * 6]), false), { cls: 'ln', amp: 0.5, n: 'h' + i }) + G('n' + i, T(P.circ(0, 0, 3.4, 8), { cls: 'ln fino tapa', amp: 0.2 }))).join('') +
      punto(7.5),
    paso(q, t) {
      const k = t - ts
      const p = suave(tramo(k, 0.18, 0.7))
      const tiron = golpe(k, 0.55, 0.4)
      let fin = null
      for (let i = 0; i < N; i++) {
        const A = estado(i, antes)
        const B = estado(i, sel)
        const L = mezcla(A[0], B[0], p) + (sel === i ? 7 * tiron : 0)
        const onda = mezcla(A[1], B[1], p)
        const rollo = mezcla(A[2], B[2], p)
        const mece = 7 * Math.sin(t * 1.1 + i * 1.7)
        const pts = Array.from({ length: NP }, (_, j) => {
          const f = j / (NP - 1)
          // colgando: se mece desde la barra; enrollado: una espiral pegada a la barra
          const cx = X(i) + onda * f * (mece + 4 * Math.sin(f * 5 + t * 1.6 + i))
          const cy = TOPE + L * f
          const ang = f * 11
          const rad = 9 * (1 - 0.55 * f)
          return [mezcla(cx, X(i) + rad * Math.sin(ang), rollo), mezcla(cy, TOPE + 13 - rad * Math.cos(ang), rollo)]
        })
        forma(q('h' + i), pts)
        agita(q('h' + i), sel === i ? 0.4 + 2 * tiron : 1)
        q('h' + i).style.strokeWidth = sel === i ? String(mezcla(3.1, 4.4, p)) : ''
        pon(q('n' + i), { x: pts[NP - 1][0], y: pts[NP - 1][1], o: sel === i ? 0 : 1 - rollo })
        if (sel === i) fin = pts[NP - 1]
      }
      // el punto: pasea sobre la barra y, al elegir, baja por el hilo y cuelga de la punta
      let pos
      if (sel < 0) {
        const i = Math.floor(t / 0.9) % N
        pos = arco([X(i), TOPE - 9], [X((i + 1) % N), TOPE - 9], tramo((t / 0.9) % 1, 0.4, 1), 12)
      } else if (k < 0.55 && sale) pos = arco(sale, fin, tramo(k, 0, 0.55), 26)
      else pos = { x: fin[0], y: fin[1] + 2 * Math.sin(t * 2.4), sx: 1 + 0.3 * tiron, sy: 1 - 0.22 * tiron }
      ultimo = [pos.x, pos.y]
      pon(q('pt'), pos)
    },
  })
  return {
    /** Eligió el hilo `i`. */
    elige(i, t) {
      if (i === sel || i < 0 || i >= N) return
      antes = sel
      sel = i
      sale = [...ultimo]
      ts = t ?? ahora()
    },
  }
}

/**
 * Los lazos de la ficha: cuando una misma pieza resuelve varios problemas, un trazo azul une
 * esos renglones por la izquierda y los amarra con un nudo. `grupos` es una lista de listas de
 * alturas (en las unidades del viewBox). Devuelve { desde(t) }.
 */
export function lazosVivos(svg, grupos, x = 9) {
  let t0 = 1e9
  monta(svg, {
    dur: Infinity,
    cartel: 9,
    svg: () =>
      grupos
        .map((ys, g) => {
          const a = Math.min(...ys)
          const b = Math.max(...ys)
          const pts = [[x + 7, a], [x, a], ...ys.slice(1, -1).flatMap((y) => [[x, y], [x + 5, y], [x, y]]), [x, b], [x + 7, b]]
          // un nudo en cada renglón amarrado, no a media altura: ahí puede haber otro renglón
          return T(P.poli(pts), { cls: 'ln fino ln-azul tz', amp: 0.35, n: 'lz' + g }) + G('nd' + g, ys.map((y) => `<circle class="azul" cx="${x + 7}" cy="${y}" r="2.7"/>`).join(''))
        })
        .join(''),
    paso(q, t) {
      grupos.forEach((ys, g) => {
        const k = t - t0 - g * 0.18
        traza(q('lz' + g), suave(tramo(k, 0, 0.55)))
        const s = rebota(tramo(k, 0.4, 0.75))
        pon(q('nd' + g), { ox: x, oy: (Math.min(...ys) + Math.max(...ys)) / 2, sx: s, o: s > 0 ? 1 : 0 })
      })
    },
  })
  return {
    desde(t) {
      t0 = t ?? ahora()
    },
  }
}

// ── «El siguiente paso» ─────────────────────────────────────────────────────────────────────

// Los números, escritos a mano en una caja de 10 × 16. Un punto repetido es una esquina.
const CIFRAS = [
  [[5, 0], [8.4, 2.5], [9.2, 8], [8.4, 13.5], [5, 16], [1.6, 13.5], [0.8, 8], [1.6, 2.5], [5, 0]],
  [[2, 4.5], [6, 0], [6, 0], [6, 16]],
  [[1.2, 4], [3, 0.8], [6.6, 0.4], [8.8, 3.4], [7.6, 7.6], [1, 16], [1, 16], [9.2, 16]],
  [[1.2, 2], [5, 0], [8.6, 2.8], [5.4, 7.4], [5.4, 7.4], [8.9, 11.4], [5.2, 16], [1, 13.8]],
  [[7.2, 16], [7.2, 0], [7.2, 0], [0.6, 11], [0.6, 11], [9.8, 11]],
  [[8.8, 0], [2.2, 0], [2.2, 0], [1.6, 7], [1.6, 7], [5.2, 5.8], [8.9, 9.6], [7.8, 14.2], [4.2, 16], [1, 13.8]],
  [[8, 0.8], [4, 3.2], [1.5, 9], [2.2, 14], [5.2, 16], [8.5, 13], [7.6, 9], [4.2, 8], [1.8, 11]],
  [[1, 0], [9, 0], [9, 0], [4, 16]],
  [[5, 7.4], [2.2, 5], [2.6, 1.6], [5, 0], [7.4, 1.6], [7.8, 5], [5, 7.4], [1.6, 11], [2.2, 14.6], [5, 16], [7.8, 14.6], [8.4, 11], [5, 7.4]],
  [[8.5, 5], [6, 8], [3, 8], [1.2, 5], [2.5, 1.5], [5.5, 0], [8.4, 2.4], [8.5, 8], [7, 13], [4, 16]],
]
const cifra = (n, x, y, s) => CIFRAS[n].map(([a, b]) => [x + a * s, y + b * s])
/** Las cifras de un número de uno o dos dígitos, centradas en x. */
function cifras(n, cx, y, s) {
  const d = String(n).split('').map(Number)
  const ancho = d.length * 10 * s + (d.length - 1) * 3 * s
  return d.map((c, i) => cifra(c, cx - ancho / 2 + i * 13 * s, y, s))
}
/** Un renglón de letra corrida: sube y baja según `altos`. */
const letra = (x0, y, ancho, altos) => abierta(altos.map((a, k) => [x0 + (ancho * k) / (altos.length - 1), y + a]), 48)
const modulo = (a, n) => ((a % n) + n) % n

/**
 * La cita. Un dibujo que lleva la cuenta: cada dato del formulario la va llenando.
 *  · día       el punto arranca la hoja del calendario y abajo queda el número, escrito
 *  · hora      el punto es el eje del reloj; las manecillas giran hasta la hora y se pasan tantito
 *  · nombre    la mano lo escribe en la tarjeta, más largo con cada letra (igual el puesto)
 *  · teléfono  diez puntos se llenan uno por uno; al completarse el teléfono vibra
 *  · decide    «yo decido» palomea la silla; «alguien más» deja caer una segunda silla
 *  · mensaje   el calendario se vuelve un globo de chat y las manecillas se quedan colgando
 *  · listo     sello, rayos, tres saltos en eco y el punto queda de broche
 * La cámara se acerca a lo que está cambiando y regresa al plano general.
 * `inicial` es lo ya contestado. Devuelve { pon(campo, valor, t), listo(t) }.
 * viewBox="0 0 272 192". El <svg> lleva overflow: hidden (el antebrazo sale del cuadro).
 */
export function citaViva(svg, inicial = {}) {
  const CL = [190, 54] // el eje del reloj
  const GENERAL = [136, 96, 1]
  const F_CAL = [92, 64, 1.42]
  const F_REL = [178, 62, 1.42]
  const F_TAR = [170, 130, 1.4]
  const F_SIL = [92, 130, 1.4]
  const REPOSO = [209, 184]
  const ESPERA = 1.3 // cuánto se queda la mano en el renglón antes de regresar
  const BRINCOS = [[36, 62], [56, 80], [76, 62]]
  const ESQ = [90, 91] // la esquina de la hoja, donde pega el punto
  const CAL_F = remuestra([[20, 18], [92, 18], [98, 24], [98, 92], [92, 98], [20, 98], [14, 92], [14, 24]], 72)
  const GLOBO_F = remuestra([[24, 22], [88, 22], [98, 32], [98, 74], [88, 84], [52, 84], [35, 101], [38, 84], [24, 84], [14, 74], [14, 32]], 72)
  const NOMBRE = letra(132, 126, 82, [-8, 2, -3.5, 2.4, -4, 2, -6.5, 2.2, -3, 2.6, -3.6, 2, -7, 2.4, -2.5, 1.5])
  const PUESTO = letra(132, 142.5, 58, [-3.4, 1.4, -2.4, 1.6, -3.2, 1.4, -2.2, 1.6, -3, 1.2])
  const DECISOR = letra(50, 183, 38, [-5, 1.4, -2.6, 1.6, -3, 1.4, -4, 1.4, -2])
  const LUNA = [...Array.from({ length: 8 }, (_, i) => enAro(7, 55 + i * 35.7)), ...Array.from({ length: 5 }, (_, i) => [4.4 + enAro(5.6, 245 - i * 32.5)[0], enAro(5.6, 245 - i * 32.5)[1]])]
  const XD = (i) => 131 + i * 9.3
  const TOPE = { nom: 14, pue: 14, dnom: 10 }

  const S = {
    dia: { v: inicial.dia ?? null, antes: inicial.dia ?? null, t: -9 },
    hora: { v: inicial.hora ?? null, t: -9 },
    msj: { v: !!inicial.mensaje, t: -9 },
    nom: { v: inicial.nombre || 0, antes: inicial.nombre || 0, t: -9 },
    pue: { v: inicial.puesto || 0, antes: inicial.puesto || 0, t: -9 },
    tel: { v: Math.min(10, inicial.tel || 0), antes: Math.min(10, inicial.tel || 0), t: -9 },
    dec: { v: inicial.decide || '', antes: inicial.decide || '', t: -9 },
    dnom: { v: inicial.decisor || 0, antes: inicial.decisor || 0, t: -9 },
    listo: { v: !!inicial.hecho, t: -9 },
  }
  const astroDe = () => (S.msj.v || S.hora.v == null ? '' : S.hora.v >= 18 ? 'luna' : 'sol')
  let astro = { v: astroDe(), antes: '', t: -9 }
  // las manecillas: 'libre' (giran solas), 'hora' (van a la hora y se pasan) o 'cuelga'
  let H = S.msj.v ? { modo: 'cuelga', t: -9, h0: 180, m0: 180, h1: 180, m1: 180 } : S.hora.v != null ? { modo: 'hora', t: -9, h0: 0, m0: 0, h1: (S.hora.v % 12) * 30, m1: 0 } : { modo: 'libre', t: 0, h0: 200, m0: 0 }
  let mano = { campo: '', de: REPOSO, t: -9, lejos: false }
  let base = GENERAL // a dónde regresa la cámara: todo, o la pieza de la que se está preguntando
  let cam = { de: GENERAL, a: GENERAL, t: -9, hasta: 0 }
  let pt = { de: BRINCOS[0], t: -9, via: '' }
  let ultimo = BRINCOS[0]
  let pintado // el número que tiene puesto la hoja
  let volado // y el que se llevó la hoja arrancada
  let serie = 0

  const fr = (c, tope, t) => Math.min(1, mezcla(c.antes, c.v, suave(tramo(t - c.t, 0, 0.16))) / tope)
  const manecillas = (t) => {
    const k = t - H.t
    if (H.modo === 'hora') {
      const p = elastico(tramo(k, 0.12, 1.15))
      return [mezcla(H.h0, H.h1, p), mezcla(H.m0, H.m1, p)]
    }
    if (H.modo === 'cuelga') {
      const p = rebota(tramo(k, 0, 0.7))
      return [mezcla(H.h0, H.h1, p) + 5 * Math.sin(t * 2.1) * p, mezcla(H.m0, H.m1, p) + 7 * Math.sin(t * 2.6 + 1) * p]
    }
    const g = Math.max(0, k)
    return [H.h0 + 3 * g, H.m0 + 36 * g]
  }
  const modoManos = () => (S.msj.v ? 'cuelga' : S.hora.v != null ? 'hora' : 'libre')
  const modoPunto = () => (S.listo.v ? 'broche' : S.msj.v ? 'escribe' : S.dia.v == null ? 'hoja' : 'eje')
  const meta = (t) => {
    if (mano.campo === 'tel') return [XD(Math.max(0, Math.min(9, S.tel.v - 1))), 156]
    if (mano.campo === 'nom') return sobre(NOMBRE, fr(S.nom, TOPE.nom, t))
    if (mano.campo === 'pue') return sobre(PUESTO, fr(S.pue, TOPE.pue, t))
    if (mano.campo === 'dnom') return sobre(DECISOR, fr(S.dnom, TOPE.dnom, t))
    return REPOSO
  }
  const manoEn = (t) => {
    const k = t - mano.t
    // en reposo la mano no se mueve: solo la punta golpetea
    if (!mano.campo || k > ESPERA + 0.55) return { p: REPOSO, sube: 0.8 * (salto(tramo(t % 2.6, 0.2, 0.42)) + salto(tramo(t % 2.6, 0.46, 0.68))), aprieta: 0, mece: 1.5 * Math.sin(t * 1.7) }
    const a = meta(t)
    const toca = mano.campo === 'tel'
    if (k < 0.2) {
      const p = suave(k / 0.2)
      return { p: [mezcla(mano.de[0], a[0], p), mezcla(mano.de[1], a[1], p)], sube: mano.lejos || toca ? salto(p) : 0, aprieta: mano.lejos ? p : 1, mece: -3 * (mano.lejos ? p : 1) }
    }
    if (k < ESPERA) return { p: [a[0], a[1] + (!toca && k < 0.55 ? 1.5 * Math.sin(k * 40) : 0)], sube: 0, aprieta: 1, mece: -3 + 2.2 * Math.sin(k * 23) * (k < 0.7 ? 1 : 0.25) }
    const r = suave(tramo(k, ESPERA, ESPERA + 0.55))
    return { p: [mezcla(a[0], REPOSO[0], r), mezcla(a[1], REPOSO[1], r)], sube: salto(r), aprieta: 1 - r, mece: -3 * (1 - r) }
  }
  const camEn = (t) => {
    const k = t - cam.t
    const va3 = (A, B, p) => [mezcla(A[0], B[0], p), mezcla(A[1], B[1], p), mezcla(A[2], B[2], p)]
    return k < cam.hasta ? va3(cam.de, cam.a, suave(tramo(k, 0, 0.45))) : va3(cam.a, base, suave(tramo(k, cam.hasta, cam.hasta + 0.7)))
  }
  const silla = (n, extra) =>
    G(
      n,
      T([P.linea(5, 24, 5, 27, 2), P.linea(21, 24, 21, 27, 2), P.linea(2, 35, 0, 56, 3), P.linea(24, 35, 26, 56, 3)], { cls: 'ln', amp: 0.25 }) +
        T(P.rect(2, 0, 22, 24, 5), { cls: 'ln tapa', amp: 0.4 }) +
        T(P.rect(-1, 27, 28, 8, 3), { cls: 'ln tapa', amp: 0.3 }) +
        extra,
    )
  const rejas = (n) => T([P.linea(10, 6, 10, 18, 2), P.linea(16, 6, 16, 18, 2)], { cls: 'ln fino tenue', amp: 0.15, n })

  monta(svg, {
    dur: Infinity,
    cartel: 2,
    svg: () =>
      G(
        'cam',
        // el calendario de taco, que también sabe ser globo de chat
        G(
          'calg',
          T(D(corre(CAL_F, 5, 5)), { cls: 'blq', amp: 0.5, n: 'calb' }) +
            T(D(CAL_F), { cls: 'ln tapa', amp: 0.6, n: 'cal' }) +
            G('cab', T(P.linea(14, 38, 98, 38, 5), { cls: 'ln', amp: 0.4 }) + T([P.linea(36, 9, 36, 27, 3), P.linea(76, 9, 76, 27, 3)], { cls: 'ln', amp: 0.3 }) + T(P.linea(45, 30, 67, 30, 3), { cls: 'ln fino tenue', amp: 0.3 })) +
            T([P.linea(30, 60, 82, 60, 4), P.linea(30, 76, 66, 76, 4)], { cls: 'ln fino tenue', amp: 0.3, n: 'bl' }) +
            T(D(cifra(0, 30, 50, 2.3), false), { cls: 'ln tz', amp: 0.5, n: 'd0' }) +
            T(D(cifra(0, 60, 50, 2.3), false), { cls: 'ln tz', amp: 0.5, n: 'd1' }) +
            T(P.circ(56, 68, 27, 16), { cls: 'ln ln-azul tz', amp: 0.5, n: 'aro' }) +
            T(P.poli([[80, 27], [85, 33], [94, 21]]), { cls: 'ln ln-azul tz', amp: 0.3, n: 'ok' }) +
            G('tp', G('tp0', '<circle class="lleno" r="4.4"/>') + G('tp1', '<circle class="lleno" r="4.4"/>')) +
            T([P.poli([[36, 54], [43, 62], [57, 44]]), P.poli([[53, 59], [56, 62], [70, 44]])], { cls: 'ln ln-azul tz', amp: 0.3, n: 'ok2' }),
        ) +
          // el reloj
          G(
            'relg',
            T(P.circ(CL[0] + 5, CL[1] + 5, 38, 20), { cls: 'blq', amp: 0.5 }) +
              T(P.circ(CL[0], CL[1], 38, 20), { cls: 'ln tapa', amp: 0.6 }) +
              T(
                Array.from({ length: 12 }, (_, i) => {
                  const [c, s] = enAro(1, i * 30 - 90)
                  const r0 = i % 3 ? 31.5 : 28
                  return P.linea(CL[0] + c * r0, CL[1] + s * r0, CL[0] + c * 33.5, CL[1] + s * 33.5, 2)
                }),
                { cls: 'ln fino', amp: 0.12 },
              ) +
              G('hh', T(P.linea(0, 5, 0, -18, 3), { cls: 'ln', amp: 0.2 })) +
              G('mh', T(P.linea(0, 6, 0, -27, 3), { cls: 'ln fino', amp: 0.2 })) +
              `<circle class="lleno" cx="${CL[0]}" cy="${CL[1]}" r="3"/>`,
          ) +
          G('sol', T(P.circ(0, 0, 4.6, 9), { cls: 'ln fino', amp: 0.2 }) + corona('solr', 8, 7.6, 11)) +
          G('luna', T(P.suave(LUNA, true), { cls: 'ln fino', amp: 0.2 })) +
          // la tarjeta: quién, qué hace y a qué número
          G(
            'targ',
            T(P.rect(101, 113, 132, 60, 6), { cls: 'blq', amp: 0.5 }) +
              T(P.rect(96, 108, 132, 60, 6), { cls: 'ln tapa', amp: 0.6 }) +
              T([P.circ(113, 123, 4.6, 8), P.arco(113, 138.5, 8.5, 205, 335, 6)], { cls: 'ln fino', amp: 0.2 }) +
              T(P.linea(130, 131, 218, 131, 5), { cls: 'ln fino tenue', amp: 0.3 }) +
              T(P.suave(NOMBRE), { cls: 'ln tz', amp: 0.4, n: 'nom' }) +
              T(P.suave(PUESTO), { cls: 'ln fino tz', amp: 0.3, n: 'pue' }) +
              G('ondas', T([P.arco(111, 156, 12.5, 148, 212, 4), P.arco(111, 156, 12.5, -32, 32, 4)], { cls: 'ln fino ln-azul', amp: 0.2 })) +
              G('tel', T(P.rect(105.5, 148, 11, 16, 2.5), { cls: 'ln fino tapa', amp: 0.15 }) + T(P.linea(109, 160.6, 113, 160.6, 2), { cls: 'ln fino', amp: 0.1 })) +
              T(Array.from({ length: 10 }, (_, i) => P.circ(XD(i), 156, 2.7, 7)), { cls: 'ln fino tenue', amp: 0.12 }) +
              Array.from({ length: 10 }, (_, i) => G('td' + i, `<circle class="lleno" cx="${XD(i)}" cy="156" r="3.2"/>`)).join(''),
          ) +
          // quién se sienta en la segunda visita
          T(P.linea(12, 171, 88, 171, 5), { cls: 'ln fino tenue', amp: 0.3 }) +
          silla('si1', rejas('sil1')) +
          silla('si0', rejas('sil0') + T(P.poli([[7, 12], [11.5, 17.5], [19.5, 6]]), { cls: 'ln ln-azul tz', amp: 0.25, n: 'sich' })) +
          T(P.suave(DECISOR), { cls: 'ln fino tz', amp: 0.3, n: 'dec' }) +
          // la hoja que se arranca
          G(
            'vuela',
            T(P.rect(14, 38, 84, 60, 5), { cls: 'ln tapa', amp: 0.5 }) +
              T([P.linea(30, 60, 82, 60, 4), P.linea(30, 76, 66, 76, 4)], { cls: 'ln fino tenue', amp: 0.3, n: 'vbl' }) +
              T(D(cifra(0, 30, 50, 2.3), false), { cls: 'ln', amp: 0.5, n: 'v0' }) +
              T(D(cifra(0, 60, 50, 2.3), false), { cls: 'ln', amp: 0.5, n: 'v1' }),
          ) +
          corona('ray', 11, 50, 61) +
          manoLapiz('lm') +
          punto(5.5),
      ),
    paso(q, t) {
      const kd = S.dia.v == null ? 9 : t - S.dia.t
      const kh = t - S.hora.t
      const km = t - S.msj.t
      const kl = S.listo.v ? t - S.listo.t : -1
      const L = kl >= 0
      const m = S.msj.v ? suave(tramo(km, 0, 0.5)) : 1 - suave(tramo(km, 0, 0.5))
      // tres saltos en eco cuando se aparta la fecha: calendario, reloj, tarjeta
      const eco = (c) => (L ? -6 * salto(tramo(kl, c, c + 0.3)) : 0)

      // ── calendario ──
      const cuerpo = mezclaPts(CAL_F, GLOBO_F, m)
      forma(q('cal'), cuerpo)
      forma(q('calb'), corre(cuerpo, 5, 5))
      ve(q('cab'), 1 - m)
      const visto = kd < 0.28 ? S.dia.antes : S.dia.v
      if (visto !== pintado) {
        pintado = visto
        if (visto != null) cifras(visto, 56, 50, 2.3).forEach((c, i) => forma(q('d' + i), c))
      }
      const dos = visto != null && visto > 9
      ve(q('bl'), visto == null ? 1 - m : 0)
      ve(q('d0'), visto != null ? 1 - m : 0)
      ve(q('d1'), dos ? 1 - m : 0)
      traza(q('d0'), kd < 0.28 ? 1 : suave(tramo(kd, 0.36, 0.66)))
      traza(q('d1'), kd < 0.28 ? 1 : suave(tramo(kd, 0.52, 0.84)))
      agita(q('d0'), 1 + 1.4 * golpe(kd, 0.36, 0.6))
      const golpeHoja = golpe(kd, 0.28, 0.6)
      pon(q('calg'), { ox: 56, oy: 12, r: 3 * golpeHoja * Math.sin((kd - 0.28) * 27), y: eco(0.12) })
      // la hoja arrancada cuelga un instante de la esquina y cae girando
      if (kd >= 0.28 && kd < 1.12) {
        if (volado !== serie) {
          volado = serie
          const viejo = S.dia.antes
          ve(q('vbl'), viejo == null ? 1 : 0)
          ve(q('v0'), viejo != null ? 1 : 0)
          ve(q('v1'), viejo != null && viejo > 9 ? 1 : 0)
          if (viejo != null) cifras(viejo, 56, 50, 2.3).forEach((c, i) => forma(q('v' + i), c))
        }
        const cae = acelera(tramo(kd, 0.42, 1.12))
        pon(q('vuela'), { ox: 14, oy: 38, x: 52 * cae, y: 118 * cae, r: 17 * frena(tramo(kd, 0.28, 0.46)) + 78 * tramo(kd, 0.42, 1.12), o: 1 - tramo(kd, 0.92, 1.12) })
      } else ve(q('vuela'), 0)
      // por mensaje: los puntos de «escribiendo…» (el tercero es el punto azul)
      ve(q('tp'), m * (L ? 1 - tramo(kl, 0, 0.2) : 1))
      const tecla = (i) => 54 - 5 * salto(tramo((t * 1.15 - i * 0.16) % 1, 0, 0.42))
      pon(q('tp0'), { x: 40, y: tecla(0) })
      pon(q('tp1'), { x: 56, y: tecla(1) })
      // el sello
      traza(q('aro'), L && !S.msj.v ? suave(tramo(kl, 0.12, 0.5)) : 0)
      traza(q('ok'), L && !S.msj.v ? suave(tramo(kl, 0.42, 0.66)) : 0)
      traza(q('ok2'), L && S.msj.v ? suave(tramo(kl, 0.15, 0.6)) : 0)
      pon(q('ray'), { x: 56, y: 60, sx: 0.82 + 0.4 * frena(tramo(kl, 0.12, 0.62)), r: 14 * tramo(kl, 0.12, 0.62), o: L ? golpe(kl, 0.12, 0.6) : 0 })

      // ── reloj ──
      const [ah, am] = manecillas(t)
      pon(q('hh'), { x: CL[0], y: CL[1], r: ah })
      pon(q('mh'), { x: CL[0], y: CL[1], r: am })
      pon(q('relg'), { y: eco(0.22), o: 1 - 0.55 * m })
      const ka = t - astro.t
      for (const a of ['sol', 'luna']) {
        const s = astro.v === a ? rebota(tramo(ka, 0.2, 0.55)) : astro.antes === a ? 1 - suave(tramo(ka, 0, 0.2)) : 0
        pon(q(a), { x: 126, y: 24, sx: s, r: a === 'sol' ? t * 24 : -14 + 5 * Math.sin(t * 1.3), o: s > 0.02 ? 1 : 0 })
      }

      // ── tarjeta ──
      traza(q('nom'), fr(S.nom, TOPE.nom, t))
      traza(q('pue'), fr(S.pue, TOPE.pue, t))
      agita(q('nom'), 1 + 1.2 * golpe(t, S.nom.t, 0.4))
      const kt = t - S.tel.t
      for (let i = 0; i < 10; i++) {
        const s = i < Math.min(S.tel.antes, S.tel.v) ? 1 : i < S.tel.v ? rebota(tramo(kt - (i - S.tel.antes) * 0.04, 0, 0.22)) : 0
        pon(q('td' + i), { ox: XD(i), oy: 156, sx: s, o: s > 0 ? 1 : 0 })
      }
      const completo = S.tel.v >= 10 && S.tel.antes < 10
      const zumba = completo ? golpe(kt, 0.25, 0.95) : 0
      pon(q('tel'), { ox: 111, oy: 156, r: 14 * zumba * Math.sin(kt * 58), y: -2 * zumba })
      pon(q('ondas'), { ox: 111, oy: 156, sx: 1 + 0.25 * zumba, o: completo ? Math.max(golpe(kt, 0.25, 0.24), golpe(kt, 0.52, 0.24), golpe(kt, 0.79, 0.24)) : 0 })
      pon(q('targ'), { y: eco(0.32) })

      // ── sillas ──
      const kc = t - S.dec.t
      const otra = S.dec.v === 'no'
      const junta = otra ? suave(tramo(kc, 0, 0.3)) : S.dec.antes === 'no' ? 1 - suave(tramo(kc, 0, 0.3)) : 0
      const si = S.dec.v === 'si'
      pon(q('si0'), { x: mezcla(37, 20, junta), y: 114 - (si ? 8 * salto(tramo(kc, 0, 0.32)) : 0), ox: 13, oy: 56, sy: 1 - (si ? 0.1 * golpe(kc, 0.32, 0.2) : 0) })
      traza(q('sich'), si ? suave(tramo(kc, 0.12, 0.42)) : 0)
      ve(q('sil0'), si ? 1 - tramo(kc, 0, 0.2) : 1)
      pon(q('si1'), {
        x: 56,
        y: 114 - (otra ? 64 * (1 - acelera(tramo(kc, 0, 0.3))) : 0),
        ox: 13,
        oy: 56,
        sy: 1 - (otra ? 0.2 * golpe(kc, 0.3, 0.25) : 0),
        r: otra ? 5 * golpe(kc, 0.3, 0.4) * Math.sin(kc * 30) : 0,
        o: otra ? tramo(kc, 0, 0.1) : S.dec.antes === 'no' ? 1 - tramo(kc, 0, 0.2) : 0,
      })
      traza(q('dec'), otra ? fr(S.dnom, TOPE.dnom, t) : 0)

      // ── la mano ──
      const M = manoEn(t)
      lapiz(q, 'lm', M.p[0], M.p[1], { r: M.mece, sube: M.sube, aprieta: M.aprieta })

      // ── el punto: brinca en la hoja, es el eje del reloj, escribe en el chat o queda de broche ──
      const modo = modoPunto()
      let casa
      if (modo === 'broche') casa = { x: 56, y: mezcla(18, 22, m) + eco(0.12), sx: 1 + 0.3 * golpe(kl, 0.45, 0.3) }
      else if (modo === 'escribe') casa = { x: 72, y: tecla(2) }
      else if (modo === 'hoja') {
        const i = Math.floor(t / 0.7) % 3
        casa = arco(BRINCOS[i], BRINCOS[(i + 1) % 3], tramo((t / 0.7) % 1, 0.35, 1), 10)
      } else {
        const g = golpe(kh, 0.12, 0.3)
        casa = { x: CL[0], y: CL[1] + eco(0.22), sx: 1 + 0.32 * g + 0.05 * Math.sin(t * 3) }
      }
      const kp = t - pt.t
      let pos = casa
      if (pt.via === 'hoja' && kp < 0.9) {
        if (kp < 0.28) pos = arco(pt.de, ESQ, kp / 0.28, 16)
        else if (kp < 0.36) pos = { x: ESQ[0], y: ESQ[1], sx: 1.35, sy: 0.7 }
        else pos = arco(ESQ, [casa.x, casa.y], tramo(kp, 0.36, 0.9), 30)
      } else if (!pt.via && kp < 0.45) pos = arco(pt.de, [casa.x, casa.y], kp / 0.45, 22)
      ultimo = [pos.x, pos.y]
      pon(q('pt'), pos)

      // ── cámara ──
      const c = camEn(t)
      const tiembla = sacude(kd, 0.28, 2) + (L ? sacude(kl, 0.12, 2.6) : 0)
      camara(q('cam'), c[0] + tiembla, c[1], c[2] * (1 + (L ? 0.05 * golpe(kl, 0.12, 0.4) : 0)), 136, 96)
    },
  })

  return {
    /**
     * Cambió un dato. `campo` es 'dia' (el número, o null), 'hora' (0 a 23, o null), 'mensaje'
     * (true o false), 'nombre', 'puesto' o 'decisor' (cuántas letras lleva), 'tel' (cuántos
     * dígitos) o 'decide' ('si', 'no' o '').
     */
    pon(campo, v, t) {
      const te = t ?? ahora()
      const punto0 = modoPunto()
      const mano0 = manoEn(te).p
      const cam0 = camEn(te)
      const [h0, m0] = manecillas(te)
      let foco = null
      let dur = 1.3
      let escribe = ''
      let via = null
      if (campo === 'dia') {
        if (S.dia.v === v) return
        S.dia = v == null ? { v, antes: null, t: -9 } : { v, antes: S.dia.v, t: te }
        if (v != null) {
          foco = F_CAL
          via = 'hoja'
          serie++
        }
        S.listo.v = false
      } else if (campo === 'hora') {
        if (S.hora.v === v) return
        S.hora = { v, t: te }
        if (v != null) foco = F_REL
        S.listo.v = false
      } else if (campo === 'mensaje') {
        if (S.msj.v === !!v) return
        S.msj = { v: !!v, t: te }
        foco = F_CAL
        S.listo.v = false
      } else if (campo === 'decide') {
        if (S.dec.v === v) return
        S.dec = { v, antes: S.dec.v, t: te }
        foco = F_SIL
      } else {
        const k = { nombre: 'nom', puesto: 'pue', tel: 'tel', decisor: 'dnom' }[campo]
        if (!k) return
        const n = k === 'tel' ? Math.min(10, v) : v
        if (S[k].v === n) return
        S[k] = { v: n, antes: S[k].v, t: te }
        escribe = k
        foco = k === 'dnom' ? F_SIL : F_TAR
        dur = 1.7
      }
      if (escribe) mano = { campo: escribe, de: mano0, t: te, lejos: Math.hypot(mano0[0] - meta(te)[0], mano0[1] - meta(te)[1]) > 16 }
      if (foco && base === GENERAL) cam = { de: cam0, a: foco, t: te, hasta: dur }
      const a = astroDe()
      if (a !== astro.v) astro = { v: a, antes: astro.v, t: te }
      const mm = modoManos()
      if (mm === 'hora' && (campo === 'hora' || H.modo !== 'hora')) H = { modo: mm, t: te, h0, m0, h1: h0 + modulo((S.hora.v % 12) * 30 - h0, 360), m1: m0 + modulo(-m0, 360) + 360 }
      else if (mm === 'cuelga' && H.modo !== 'cuelga') H = { modo: mm, t: te, h0, m0, h1: h0 + modulo(180 - h0 + 180, 360) - 180, m1: m0 + modulo(180 - m0 + 180, 360) - 180 }
      else if (mm === 'libre' && H.modo !== 'libre') H = { modo: mm, t: te, h0, m0 }
      if (via) pt = { de: [...ultimo], t: te, via }
      else if (modoPunto() !== punto0) pt = { de: [...ultimo], t: te, via: '' }
    },
    /** Deja la cámara en una pieza ('cal', 'rel', 'tar', 'sil'), en todo junto ('junto') o en el plano general. */
    mira(cual, seco) {
      const te = ahora()
      const de = camEn(te)
      base = { cal: [57, 58, 2], rel: [190, 54, 2.05], tar: [172, 146, 1.42], sil: [46, 151, 2.1], junto: [126, 98, 0.9] }[cual] || GENERAL
      cam = seco ? { de: base, a: base, t: -9, hasta: 0 } : { de, a: base, t: te, hasta: 0.46 }
    },
    /** La cita quedó apartada. */
    listo(t) {
      const te = t ?? ahora()
      const de = camEn(te)
      if (base !== GENERAL) base = [126, 98, 0.9]
      cam = { de, a: base, t: te, hasta: 0.46 }
      S.listo = { v: true, t: te }
      pt = { de: [...ultimo], t: te, via: '' }
    },
  }
}

// ── Segunda visita ──────────────────────────────────────────────────────────────────────────

/**
 * «Cómo se paga». Vuelve la etiqueta del primer día, la que el punto tachó. Ahora el punto sí
 * escribe en ella: dibuja el signo de pesos, sube al ojal y la etiqueta se mece contenta.
 * viewBox="92 -18 136 226".
 */
export function precioVivo(svg) {
  const ESE = abierta([[180, 104], [160, 96], [141, 107], [158, 125], [180, 139], [160, 159], [139, 149]], 30)
  const HOYO = [160, 66]
  monta(svg, {
    dur: 7,
    cartel: 4,
    svg: () =>
      G(
        'tag',
        T(P.linea(160, -16, 160, 40, 4), { cls: 'ln fino', amp: 0.4 }) +
          T(P.poli([[122, 86], [166, 46], [210, 86], [210, 202], [122, 202]], true), { cls: 'blq', amp: 0.5 }) +
          T(P.poli([[116, 80], [160, 40], [204, 80], [204, 196], [116, 196]], true), { cls: 'ln tapa', amp: 0.6 }) +
          T(P.circ(HOYO[0], HOYO[1], 6.5, 10), { cls: 'ln fino', amp: 0.25 }) +
          T(P.suave(ESE), { cls: 'ln tz', amp: 0.5, n: 's1' }) +
          T(P.linea(160, 86, 160, 170, 4), { cls: 'ln tz', amp: 0.4, n: 's2' }) +
          T(P.linea(134, 182, 186, 182, 4), { cls: 'ln fino tz', amp: 0.4, n: 's3' }) +
          punto(7),
      ),
    paso(q, t) {
      const fin = 1 - suave(tramo(t, 6.2, 6.8))
      traza(q('s1'), suave(tramo(t, 1.0, 1.9)) * fin)
      traza(q('s2'), suave(tramo(t, 2.05, 2.4)) * fin)
      traza(q('s3'), suave(tramo(t, 3.2, 3.6)) * fin)
      const gusto = golpe(t, 3.0, 0.9)
      pon(q('tag'), { ox: 160, oy: -16, r: 4 * Math.sin(t * 1.9) + 5 * gusto * Math.sin((t - 3) * 14) })
      let pos
      if (t < 0.5) pos = quieto(...HOYO)
      else if (t < 1.0) pos = arco(HOYO, ESE[0], tramo(t, 0.5, 1.0), 18)
      else if (t < 1.9) pos = quieto(...sobre(ESE, suave(tramo(t, 1.0, 1.9))))
      else if (t < 2.05) pos = arco(ESE[ESE.length - 1], [160, 86], tramo(t, 1.9, 2.05), 6)
      else if (t < 2.4) pos = quieto(160, mezcla(86, 170, suave(tramo(t, 2.05, 2.4))))
      else if (t < 3.0) pos = arco([160, 170], HOYO, tramo(t, 2.4, 3.0), 30)
      else pos = { x: HOYO[0], y: HOYO[1], sx: 1 + 0.3 * golpe(t, 3.0, 0.25), sy: 1 - 0.25 * golpe(t, 3.0, 0.25) }
      pon(q('pt'), pos)
    },
  })
}

/**
 * «Formas de pago»: tres iconos que hierven, uno por renglón. `svgs` son los tres <svg
 * viewBox="0 0 64 48">, en orden: tarjeta, transferencia, efectivo.
 */
export function pagoVivo(svgs) {
  const OBRAS = [
    {
      // la tarjeta: el punto recorre la banda
      svg: () => T(P.rect(8, 9, 48, 30, 5), { cls: 'ln tapa', amp: 0.4 }) + T(P.linea(8, 19, 56, 19, 4), { cls: 'ln', amp: 0.3 }) + T(P.linea(14, 31, 30, 31, 3), { cls: 'ln fino tenue', amp: 0.2 }) + punto(3.4),
      paso: (q, t) => pon(q('pt'), { x: mezcla(16, 48, suave(tramo(t % 3, 0.3, 1.5))) - 32 * suave(tramo(t % 3, 2.2, 2.9)), y: 31 }),
    },
    {
      // la transferencia: el punto va de una flecha a la otra
      svg: () =>
        T([P.linea(10, 17, 50, 17, 4), P.poli([[43, 10], [51, 17], [43, 24]])], { cls: 'ln', amp: 0.35 }) + T([P.linea(54, 33, 14, 33, 4), P.poli([[21, 26], [13, 33], [21, 40]])], { cls: 'ln', amp: 0.35 }) + punto(3.4),
      paso(q, t) {
        const u = t % 3.2
        const ida = suave(tramo(u, 0.2, 1.2))
        const vuelta = suave(tramo(u, 1.8, 2.8))
        pon(q('pt'), u < 1.5 ? { x: mezcla(12, 40, ida), y: 17, o: 1 - tramo(u, 1.3, 1.5) } : { x: mezcla(52, 24, vuelta), y: 33, o: tramo(u, 1.6, 1.8) * (1 - tramo(u, 3.0, 3.2)) })
      },
    },
    {
      // el efectivo: un billete, y el punto es la moneda que brinca
      svg: () => T(P.rect(8, 12, 48, 26, 3), { cls: 'ln tapa', amp: 0.4 }) + T(P.circ(32, 25, 6.5, 9), { cls: 'ln fino', amp: 0.2 }) + T([P.linea(14, 18, 18, 18, 2), P.linea(46, 32, 50, 32, 2)], { cls: 'ln fino tenue', amp: 0.2 }) + punto(3.4),
      paso(q, t) {
        const b = brinco(tramo(t % 2.6, 0.2, 0.8), 10)
        pon(q('pt'), { x: 32, y: 25 + b.dy, sx: b.sx, sy: b.sy })
      },
    },
  ]
  svgs.forEach((svg, i) => svg && OBRAS[i] && monta(svg, { dur: Infinity, cartel: 1, ...OBRAS[i] }))
}

/**
 * «Su decisión». El dueño piensa, con la mano en la barbilla. Si dice que sí, baja la mano,
 * sonríe y asiente, y a su lado se dibuja una palomita. Si lo va a pensar, aparece el reloj en
 * pausa del primer día y él asiente tranquilo: usted marca el ritmo.
 * Devuelve { elige(cual, t) } con cual = 'si' | 'pensar' | ''. viewBox="24 22 262 220".
 */
export function decisionVivo(svg, inicial = '') {
  const C = [236, 76] // el centro de lo que se dibuja a su lado
  let est = inicial
  let te = -9
  let pose = null
  let poseSale = null

  const posar = (t, u) => {
    const idea = Math.sin(t * 0.9)
    if (!est)
      return {
        gira: -3 + 1.5 * idea,
        dy: 0,
        mira: [2.4, -2.2 + 0.6 * idea],
        abre: parpadea(t % 4.4, 1.2, 3.6),
        feliz: 0,
        cejas: [-2.4, -6, 0.4, 2],
        boca: [0.7, 0.1, 0],
        brazo: 0,
        mano: [0, 0, 0],
        pelo: 1.5 * idea,
        rubor: 0,
        resp: 0.012 * Math.sin(t * 1.8),
      }
    const si = est === 'si'
    const asiente = salto(tramo(u, 0.35, 0.8)) + (si ? salto(tramo(u, 0.85, 1.3)) : 0)
    const gusto = si ? suave(tramo(u, 0.3, 0.6)) * (1 - suave(tramo(u, 2.2, 2.6))) : 0
    return {
      gira: si ? 2.5 : -1.5,
      dy: 2.8 * asiente,
      mira: si ? [1.5, 0] : [3, -1.4],
      abre: parpadea(u, 0.15, 3.2),
      feliz: gusto,
      cejas: [-2 * (si ? 1 : 0.4), 0, -2 * (si ? 1 : 0.4), 0],
      boca: [0, si ? 1.2 : 0.75, 0.25 * gusto],
      brazo: 0,
      mano: [20, 80, 0],
      pelo: -3 * salto(tramo(u, 0.4, 0.85)),
      rubor: gusto,
      resp: 0.012 * Math.sin(t * 1.8),
    }
  }

  monta(svg, {
    dur: Infinity,
    cartel: 2,
    svg: () =>
      `<g transform="translate(-34 24)">${DUENO()}</g>` +
      // pensando: tres bolitas que suben
      [0, 1, 2].map((i) => G('bo' + i, T(P.circ(0, 0, 3 + i * 1.6, 7), { cls: 'ln fino', amp: 0.2 }))).join('') +
      G(
        'cosa',
        T(P.circ(0, 0, 27, 16), { cls: 'ln tapa tz', amp: 0.5, n: 'aro' }) +
          T(P.poli([[-12, 1], [-3, 11], [14, -10]]), { cls: 'ln tz', amp: 0.4, n: 'paloma' }) +
          T([P.linea(0, 0, 0, -17, 3), P.linea(0, 0, 11, 6, 3)], { cls: 'ln fino tz', amp: 0.3, n: 'agujas' }) +
          T([P.linea(38, -10, 38, 10, 3), P.linea(46, -10, 46, 10, 3)], { cls: 'ln tz', amp: 0.3, n: 'pausa' }),
      ) +
      punto(6.5),
    paso(q, t) {
      const u = t - te
      const nueva = posar(t, u)
      pose = poseSale && u < 0.5 ? mezclaPose(poseSale, nueva, suave(tramo(u, 0, 0.5))) : nueva
      actua(q, 'u', pose)
      const mano = Math.max(0, 1 - Math.hypot(pose.mano[0], pose.mano[1]) / 40)
      for (const x of ['um', 'uante', 'umanga']) ve(q(x), mano)
      // las bolitas de pensar
      ;[0, 1, 2].forEach((i) => {
        const f = (t * 0.45 + i / 3) % 1
        pon(q('bo' + i), { x: mezcla(152, C[0] - 8, f), y: mezcla(108, C[1] + 6, f) - 10 * Math.sin(f * Math.PI), o: est ? 0 : Math.sin(f * Math.PI) })
      })
      // lo que se dibuja a su lado
      const p = est ? suave(tramo(u, 0.25, 0.75)) : 0
      pon(q('cosa'), { x: C[0], y: C[1] + 1.6 * Math.sin(t * 2), r: 3 * golpe(u, 0.75, 0.4) * Math.sin(u * 24) })
      traza(q('aro'), p)
      traza(q('paloma'), est === 'si' ? suave(tramo(u, 0.6, 0.95)) : 0)
      traza(q('agujas'), est === 'pensar' ? suave(tramo(u, 0.6, 0.95)) : 0)
      traza(q('pausa'), est === 'pensar' ? suave(tramo(u, 0.85, 1.15)) : 0)
      // el punto: da vueltas mientras piensa y luego se queda de aviso en la esquina
      const b = brinco(tramo(u, 0.2, 0.7), 22)
      const ronda = { x: C[0] + 16 * Math.cos(t * 1.7), y: C[1] + 10 * Math.sin(t * 1.7), sx: 1, sy: 1 }
      const aviso = { x: C[0] + 20, y: C[1] - 21 + b.dy, sx: b.sx, sy: b.sy }
      pon(q('pt'), est ? aviso : ronda)
    },
  })

  return {
    elige(cual, t) {
      if (cual === est) return
      poseSale = pose ? JSON.parse(JSON.stringify(pose)) : null
      est = cual
      te = t ?? ahora()
    },
  }
}
