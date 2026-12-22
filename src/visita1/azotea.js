import Trazo from '../core/trazo-vivo.js'
import { L, PALMA, PUNO, aMedias, brazo, dobla, gato, mueveGato, raya, verBrazo } from './local-piezas.js'
import { capa } from './calle.js'
import { P_CALLE, P_CERRO, cerro, cuadra } from './pueblo.js'

// «La azotea»: el dibujo de «El siguiente paso». Es de noche en la azotea de su negocio, con el
// pueblo atrás, y cada respuesta deja algo:
//   · quién decide  Una silla de director vacía, con un «?» en la lona y el gato encima. «Yo decido»:
//                   se sienta él. «Alguien más»: llega otra silla y ahí se va escribiendo el nombre.
//   · qué día       Del tendedero cae un calendario con la hoja de hoy. Vuela una hoja por cada día
//                   que falta y el cielo pasa esos días, con su sol y su luna.
//   · a qué hora    Cae un reloj; las manecillas van a la hora y el cielo también.
//   · con quién     De cerca, la mano escribe su nombre en la silla.
//   · quedamos      Todo junto: el sello en el día, él con los brazos arriba y luego descansando.
//
// Las capas quietas (el cerro, las casas, la azotea) se dibujan una vez y solo se deslizan; lo que
// se mueve va en un solo <svg>, en unidades del mundo, con el piso en y = 0.

const { P, D, T, G, monta, remuestra, corre, capsula, mezclaPts, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, brinco, sacude, pon, traza, ve, forma, agita, corona, lapiz, manoLapiz } = Trazo

const ahora = () => performance.now() / 1000
const modulo = (a, n) => ((a % n) + n) % n
const DIA = 864e5
const fechaDe = (iso) => new Date(`${iso}T12:00:00`)

// ── Medidas ──
export const POSTE = 111 // los postes del tendedero, a cada lado
export const SOGA = -204
const S = 0.62 // el tamaño de la silla
const LONA = [-44 * S, -104 * S, 88 * S, 43 * S]
const ALTO_LONA = LONA[1] - 1
/** Lo que siempre tiene que caber en cada pregunta: ancho, alto y a qué altura queda el centro. */
const CUADROS = { sil: [124, 112, -50], cal: [196, 222, -109], rel: [240, 222, -109], tar: [98, 100, -52], junto: [240, 222, -109] }
const CAE = 0.3 // lo que tarda en bajar algo hasta el tendedero

// ── Los números, escritos a mano en una caja de 10 × 16. Un punto repetido es una esquina ──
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
/** Las cifras de un número de uno o dos dígitos, centradas en x = 0. */
function cifras(n, y = 30, s = 2.35) {
  const d = String(n).split('').map(Number)
  const ancho = d.length * 10 * s + (d.length - 1) * 3 * s
  return d.map((c, i) => CIFRAS[c].map(([a, b]) => [-ancho / 2 + i * 13 * s + a * s, y + b * s]))
}
const cifra0 = () => D(CIFRAS[0].map(([a, b]) => [a, b]), false)

// ── El calendario: el origen es la soga, entre sus dos pinzas ──
const HOJA = remuestra([[-36, 5], [36, 5], [42, 11], [42, 79], [36, 85], [-36, 85], [-42, 79], [-42, 11]], 72)
const GLOBO = remuestra([[-32, 9], [32, 9], [42, 19], [42, 61], [32, 71], [-4, 71], [-21, 88], [-18, 71], [-32, 71], [-42, 61], [-42, 19]], 72)
export const pinza = (x) => T(P.rect(x - 2.6, -6.5, 5.2, 15, 1.6), { cls: 'ln papel', amp: 0.12 }) + raya([L(x, -5, x, 0, 2)], 'ln fino tintero', 0.05)
const calendario = () =>
  G(
    'cal',
    T(D(corre(HOJA, 4, 4)), { cls: 'blq', amp: 0.4, n: 'calb' }) +
      T(D(HOJA), { cls: 'ln tapa', amp: 0.5, n: 'calh' }) +
      G('cab', T(L(-42, 25, 42, 25, 5), { cls: 'ln', amp: 0.35 }) + raya([L(-11, 16, 11, 16, 3)], 'ln fino tenue')) +
      T(cifra0(), { cls: 'ln tz az-num', amp: 0.4, n: 'd0' }) +
      T(cifra0(), { cls: 'ln tz az-num', amp: 0.4, n: 'd1' }) +
      G('tp', [0, 1, 2].map((i) => G('tp' + i, `<circle class="${i === 2 ? 'azul' : 'lleno'}" r="4.6"/>`)).join('')) +
      T([P.poli([[-20, 41], [-13, 49], [1, 31]]), P.poli([[-3, 46], [0, 49], [14, 31]])], { cls: 'ln ln-azul tz', amp: 0.3, n: 'ok2' }) +
      T(P.elipse(0, 53.5, 36.5, 27, 20), { cls: 'ln ln-azul tz', amp: 0.5, n: 'aro' }) +
      T(P.poli([[21, 13], [27, 20], [38.5, 6]]), { cls: 'ln ln-azul tz', amp: 0.25, n: 'ok' }) +
      pinza(-20) + pinza(20),
  )
/** Una hoja arrancada, con el día que ya pasó. */
const volada = (n) => G(n, T(P.suave([[-42, 25], [-42, 25], [0, 25], [42, 25], [42, 25], [42, 79], [36, 85], [36, 85], [4, 85], [-36, 85], [-36, 85], [-42, 79]], true), { cls: 'ln tapa', amp: 0.5 }) + T(cifra0(), { cls: 'ln az-num', amp: 0.4, n: n + 'a' }) + T(cifra0(), { cls: 'ln az-num', amp: 0.4, n: n + 'b' }))
const HOJAS = 7

// ── El reloj: el origen es la soga ──
const EJE = 46
const RADIO = 37
const reloj = () =>
  G(
    'rel',
    T(P.circ(4, EJE + 4, RADIO, 20), { cls: 'blq', amp: 0.4 }) +
      T(P.circ(0, 6, 3.4, 8), { cls: 'ln', amp: 0.15 }) +
      T(P.circ(0, EJE, RADIO, 20), { cls: 'ln tapa', amp: 0.5 }) +
      raya(
        Array.from({ length: 12 }, (_, i) => {
          const g = (i * Math.PI) / 6
          const r0 = i % 3 ? RADIO - 7 : RADIO - 10.5
          return L(Math.sin(g) * r0, EJE - Math.cos(g) * r0, Math.sin(g) * (RADIO - 4.6), EJE - Math.cos(g) * (RADIO - 4.6), 2)
        }),
        'ln fino', 0.1,
      ) +
      G('hh', T(L(0, 5, 0, -17, 3), { cls: 'ln', amp: 0.2 })) +
      G('mh', T(L(0, 6, 0, -26, 3), { cls: 'ln fino', amp: 0.2 })) +
      pinza(0),
  )

// ── La silla de director, vista por detrás: el origen es el piso, al centro ──
const e = (pts) => pts.map(([x, y]) => [x * S, y * S])
const barra = (x, y, w, h, r) => P.rect(x * S, y * S, w * S, h * S, r * S)
const PUNTOS = Array.from({ length: 10 }, (_, i) => -19.8 + i * 4.4)
/** `mas` va sobre la lona, debajo del nombre. */
const silla = (n, mas = '') =>
  G(
    n,
    T([D(capsula(...e([[-38, -36], [36, -4]]), 3.6)), D(capsula(...e([[38, -36], [-36, -4]]), 3.6))], { cls: 'ln tapa', amp: 0.15 }) +
      T([barra(-50, -5, 24, 6, 2.5), barra(26, -5, 24, 6, 2.5)], { cls: 'ln tapa', amp: 0.15 }) +
      T(barra(-44, -43, 88, 10, 3), { cls: 'ln tapa', amp: 0.2 }) +
      T([barra(-54, -68, 17, 8, 3), barra(37, -68, 17, 8, 3)], { cls: 'ln tapa', amp: 0.15 }) +
      T([barra(-47, -109, 7, 72, 3), barra(40, -109, 7, 72, 3)], { cls: 'ln tapa', amp: 0.15 }) +
      G(
        n + 'L',
        T(P.rect(...LONA, 1.6), { cls: 'ln papel', amp: 0.25 }) +
          raya([L(LONA[0] + 3, LONA[1] + 2, LONA[0] + 3, LONA[1] + LONA[3] - 2), L(-LONA[0] - 3, LONA[1] + 2, -LONA[0] - 3, LONA[1] + LONA[3] - 2)], 'ln fino tintero punteada', 0.05) +
          G(n + 'duda', T(P.suave([[-5.4, -56], [-4.6, -60.4], [0, -62.6], [4.8, -60.2], [5, -55.6], [1.4, -52.4], [0, -49.4]]), { cls: 'ln tintero az-num', amp: 0.2 })) +
          `<text class="az-nombre" data-n="${n}nom"></text>` +
          mas,
      ),
  )

/** Quien se sienta, de espaldas: el origen es el piso. Mide lo que la gente de los locales. */
const espalda = (k) =>
  G(
    k,
    T([P.rect(-11.5, -25, 8, 22, 2), P.rect(3.5, -25, 8, 22, 2)], { cls: 'ln tapa', amp: 0.2 }) +
      T([P.suave([[-14, 0.6], [-13, -4], [-7.5, -5.4], [-2.4, -4], [-2, 0.6]], true), P.suave([[14, 0.6], [13, -4], [7.5, -5.4], [2.4, -4], [2, 0.6]], true)], { cls: 'ln cabello', amp: 0.15 }) +
      T(P.suave([[-16, -24], [-19, -46], [-18, -59], [-11, -66], [0, -68], [11, -66], [18, -59], [19, -46], [16, -24]], true), { cls: 'ln tapa', amp: 0.3 }) +
      G(
        k + 'cab',
        T(P.rect(-5, -8, 10, 12, 2), { cls: 'ln tapa', amp: 0.15 }) +
          T([P.elipse(-13, -11.6, 2.4, 3.4, 8), P.elipse(13, -11.6, 2.4, 3.4, 8)], { cls: 'ln tapa', amp: 0.12 }) +
          G(k + 'mecha', T(P.suave([[-5, 2], [-4.4, -3.4], [-1.4, -1.8], [1, -5.6], [3.6, -2.2], [6, -2.8], [5.6, 2]], true), { cls: 'ln cabello', amp: 0.2 })) +
          T(P.suave([[-12.6, -9], [-13.4, -17], [-9.6, -24.4], [0, -27.4], [9.6, -24.4], [13.4, -17], [12.6, -9], [10.4, -3.6], [7.4, -5], [5, -2.4], [2.4, -4.6], [0, -2], [-2.4, -4.6], [-5, -2.4], [-7.4, -5], [-10.4, -3.6]], true), { cls: 'ln cabello', amp: 0.3 }) +
          raya([P.suave([[1.4, -20.6], [-3.4, -21.6], [-7.8, -17.4], [-8.8, -10]]), P.suave([[0.4, -17.8], [-3.2, -14.6], [-3.8, -8.4]]), P.suave([[3, -18.4], [4, -13.6], [2.6, -7.8]]), P.suave([[4.4, -20.8], [8.6, -17.4], [8.8, -9.6]])], 'ln fino rizo', 0.2),
      ) +
      brazo(k + 'bi', 0.38) + brazo(k + 'bd', 0.38),
  )

/** La azotea de su negocio: el pretil, el piso, el tinaco, la antena y los postes del tendedero. */
export const techoDe = (fija = false, maceta = true) =>
  capa(
    'techo',
    raya([L(-104, -18, -104, -66), L(-114, -61, -94, -61, 3), L(-111, -54, -97, -54, 3), L(-108, -47, -100, -47, 3)], 'ln fino') +
      T(P.rect(-700, -17, 1400, 22, 0), { cls: 'cl-muro', amp: 0 }) +
      raya([L(-700, -17, 700, -17, 60)], 'ln', 0.3) + raya([L(-700, -12.5, 700, -12.5, 60)], 'ln fino tenue', 0.3) +
      // el tinaco, sobre su base
      T([P.rect(83, -24, 34, 7, 1)], { cls: 'ln tapa', amp: 0.2 }) +
      T(P.suave([[86, -24], [85, -42], [87, -53], [94, -57], [106, -57], [113, -53], [115, -42], [114, -24]], true), { cls: 'ln tapa', amp: 0.3 }) +
      T(P.rect(94, -61, 12, 4.5, 1.5), { cls: 'ln tapa', amp: 0.15 }) +
      raya([P.arco(100, -170, 131, 83.6, 96.4, 6), P.arco(100, -162, 131, 83.6, 96.4, 6)], 'ln fino tenue', 0.2) +
      // la maceta del pretil
      (maceta ? T([[-7, -9], [6, -10], [-3, -15], [2, -14], [0, -8]].map(([dx, dy]) => P.suave([[62, -25], [62 + dx * 0.5 - 1.2, -25 + dy * 0.6], [62 + dx, -25 + dy], [62 + dx * 0.6 + 1.2, -25 + dy * 0.5]], true)), { cls: 'ln fino tapa', amp: 0.25 }) +
      T(P.poli([[56, -26], [68, -26], [66, -17], [58, -17]], true), { cls: 'ln tapa', amp: 0.15 }) : '') +
      T(P.rect(-700, 0, 1400, 500, 0), { cls: 's0i-suelo az-piso', amp: 0 }) +
      raya([L(-700, 0, 700, 0, 60)], 'ln', 0.35) +
      raya([[-84, 9, 26], [-30, 7, 14], [36, 8, 20]].map(([x, y, w]) => L(x, y, x + w, y, 3)), 'ln fino tenue', 0.25) +
      [-1, 1].map((d) => T([P.rect(d * POSTE - 2.2, SOGA - 12, 4.4, 12 - SOGA, 1), P.rect(d * POSTE - 11, SOGA - 7, 22, 4.4, 1.5)], { cls: 'ln tapa', amp: 0.2 })).join(''),
    'cl-calle',
    fija,
  )

const nadie = () => ({ x: 0, s: 1, fuera: 1 })

/**
 * Monta la azotea en un <div> vacío. `inicial` es lo ya contestado:
 *  · hoy, dia        fechas «2026-12-22»; `dia` es null si falta
 *  · hora            de 0 a 23, o null
 *  · mensaje         true si se acuerda por mensaje
 *  · decide          'si', 'no' o ''; `decisor` es el nombre de esa otra persona
 *  · nombre, puesto  de con quién quedamos; `tel`, cuántos dígitos lleva
 *  · hecho           true si la cita ya está apartada
 * Devuelve { pon(campo, valor), mira(cual, seco), listo(), encuadra(suelo, techo), tarda, hojas }.
 */
export function montaAzotea(cont, inicial = {}, { reduced = false } = {}) {
  // Con movimiento reducido todo pasa de golpe: se pinta el final.
  const reloj0 = () => (reduced ? -99 : ahora())
  const numero = (iso) => (iso ? fechaDe(iso).getDate() : null)
  const faltan = (iso) => (iso ? Math.max(0, Math.round((fechaDe(iso) - fechaDe(inicial.hoy)) / DIA)) : 0)

  const S0 = {
    dia: { v: inicial.dia ?? null, cola: [], t: -99, cada: 0 },
    hora: { v: inicial.hora ?? null, t: -99 },
    msj: { v: !!inicial.mensaje, t: -99 },
    dec: { v: inicial.decide || '', antes: inicial.decide || '', t: -99 },
    tel: { v: Math.min(10, inicial.tel || 0), antes: Math.min(10, inicial.tel || 0), t: -99 },
    listo: { v: !!inicial.hecho, t: -99 },
    letra: -99, // la última vez que se escribió algo
  }
  const textos = { nombre: inicial.nombre || '', puesto: inicial.puesto || '', decisor: inicial.decisor || '' }
  let pieza = 'sil' // de qué se está preguntando
  let base = numero(inicial.dia) ?? numero(inicial.hoy) // el número que tenía la hoja antes de volar

  // ── El cielo: `cielo` es qué día y qué hora es allá afuera (0.875 son las 9 de esta noche) ──
  const NOCHE = 0.875
  const cieloDe = () => (S0.msj.v || !S0.dia.v ? NOCHE : faltan(S0.dia.v) + (S0.hora.v == null ? 6.8 : S0.hora.v) / 24)
  let cielo = { de: cieloDe(), a: cieloDe(), t: -99, dura: 1 }
  const cieloEn = (t) => mezcla(cielo.de, cielo.a, suave(tramo(t - cielo.t, 0, cielo.dura)))

  // ── Las manecillas: 'libre' (giran solas), 'hora' (van a la hora y se pasan) o 'cuelga' ──
  let H = S0.hora.v != null ? { modo: 'hora', t: -99, h0: 0, m0: 0, h1: (S0.hora.v % 12) * 30, m1: 0 } : { modo: 'libre', t: 0, h0: 200, m0: 0 }
  const manecillas = (t) => {
    const k = t - H.t
    if (H.modo === 'hora') {
      const p = elastico(tramo(k, 0.1, 1.15))
      return [mezcla(H.h0, H.h1, p), mezcla(H.m0, H.m1, p)]
    }
    const g = Math.max(0, k)
    return [H.h0 + 3 * g, H.m0 + 36 * g]
  }

  // ── Lo que cuelga: baja del cielo, se recorre por la soga o se va ──
  const colgado = { cal: { de: nadie(), a: nadie(), t: -99 }, rel: { de: nadie(), a: nadie(), t: -99 } }
  function cuelga(n, t) {
    const { de, a, t: t0 } = colgado[n]
    const k = t - t0
    if (de.fuera && !a.fuera) return { x: a.x, s: a.s, sube: 1 - acelera(tramo(k, 0, CAE)), peso: elastico(tramo(k, CAE, CAE + 1.1)), r: 9 * Math.exp(-3.4 * Math.max(0, k - CAE)) * Math.sin(Math.max(0, k - CAE) * 9) }
    if (!de.fuera && a.fuera) return { x: de.x, s: de.s, sube: acelera(tramo(k, 0, 0.32)), peso: 1 - tramo(k, 0, 0.14), r: 0 }
    const p = suave(tramo(k, 0, 0.6))
    const dx = a.x - de.x
    const f = Math.max(0, k - 0.5)
    return { x: mezcla(de.x, a.x, p), s: mezcla(de.s, a.s, p), sube: a.fuera, peso: 1 - a.fuera, r: -dx * 0.16 * salto(tramo(k, 0, 0.62)) + dx * 0.11 * Math.exp(-3 * f) * Math.sin(f * 8) }
  }
  function acomoda(n, a, seco, t) {
    const c = cuelga(n, t)
    const igual = colgado[n].a
    if (igual.x === a.x && igual.s === a.s && igual.fuera === a.fuera) return
    colgado[n] = seco ? { de: a, a, t: -99 } : { de: { x: c.x, s: c.s, fuera: c.sube > 0.5 ? 1 : 0 }, a, t }
  }

  // ── El gato: está donde no haya nadie sentado ──
  const BARDA = [-82, -17.5]
  const sitioGato = () => (S0.dec.v === '' ? [0, ALTO_LONA] : S0.dec.v === 'no' ? [SEP, ALTO_LONA] : BARDA)
  const SEP = 31 // con dos sillas, lo que se abre cada una
  let salta = { de: sitioGato(), a: sitioGato(), t: -99 }
  const gatoEn = (t) => {
    const p = tramo(t - salta.t, 0.12, 0.62)
    const j = brinco(p, 24)
    return { x: mezcla(salta.de[0], salta.a[0], suave(p)), y: mezcla(salta.de[1], salta.a[1], suave(p)) + j.dy, vuela: salto(p) }
  }

  // ── El punto: es el del «?», arranca las hojas, es el eje del reloj y acaba de broche ──
  let pt = { de: [0, -44], t: -99, via: '' }
  let ultimo = [0, -44]
  const modoPunto = () => (S0.listo.v ? 'broche' : pieza === 'sil' ? (S0.dec.v === 'si' ? 'lona' : 'duda') : pieza === 'cal' ? 'hoja' : S0.msj.v ? 'hoja' : 'eje')
  let modo = modoPunto()
  // la mano con el lápiz: solo está cuando hay algo que escribir
  const escribiendo = () => !S0.listo.v && (pieza === 'tar' || (pieza === 'sil' && S0.dec.v === 'no'))
  let lapicera = { v: escribiendo(), t: -99 }

  // ── La cámara ──
  let [W, Hh] = [1440, 810]
  let suelo = 0 // en vertical, dónde empieza el texto
  let techo = 0 // y dónde termina el encabezado
  let z1 = 1
  let cam = [0, 1, 0, 0] // x del mundo, acercamiento, y dónde cae (x, 0) en la pantalla
  let viaje = { de: cam, a: cam, t: -99 }
  let l = null
  let luces = []
  let lonas = {}
  const vertical = () => W < Hh
  const lugar = () => (vertical() ? { x: W / 2, y0: techo || Hh * 0.08, y1: Math.max(Hh * 0.26, (suelo || Hh * 0.5) - 6), w: W } : { x: W * 0.745, y0: techo || Hh * 0.09, y1: Hh * 0.885, w: W * 0.47 })
  function encuadre(cual) {
    const v = lugar()
    const dos = S0.dec.v === 'no'
    let [ancho, alto, cy] = CUADROS[cual] || CUADROS.junto
    if (cual === 'sil' && dos) ancho = 154
    const z = Math.min((v.y1 - v.y0) / alto, v.w / ancho)
    // de cerca se recorre tantito, para que quepa la mano que escribe
    return [cual === 'tar' ? 7 - (dos ? SEP : 0) : cual === 'sil' && dos ? 10 : 0, z, v.x, (v.y0 + v.y1) / 2 - cy * z]
  }
  const camEn = (t) => {
    const p = suave(tramo(t - viaje.t, 0, 0.8))
    return viaje.de.map((v, i) => (i === 1 ? v * (viaje.a[1] / v) ** p : mezcla(v, viaje.a[i], p)))
  }
  /** Acomoda una capa quieta. `hondo` es qué tanto la acerca la cámara: 0 nada, 1 igual que lo de enfrente. */
  function desliza(el, x, y, hondo) {
    const s = z1 * (cam[1] / z1) ** hondo
    const tr = `translate3d(${(cam[2] + (x - cam[0]) * s).toFixed(2)}px,${(cam[3] + y * s).toFixed(2)}px,0) scale(${(s / z1).toFixed(4)})`
    if (tr !== el._t) el.style.transform = el._t = tr
  }

  // ── Los textos de las lonas ──
  function escribe(n, texto, abajo = '') {
    const el = l?.q(n + 'nom')
    if (!el) return
    el.textContent = texto
    el.setAttribute('font-size', 12)
    const mide = el.getComputedTextLength?.() || texto.length * 5
    lonas[n] = { texto, mide, abajo }
    const p = l.q(n + 'pue')
    if (p) p.textContent = abajo
  }
  function rotula() {
    if (!l) return
    escribe('A', S0.dec.v === '' ? '' : textos.nombre.trim() || (S0.dec.v && pieza !== 'tar' ? 'Yo' : ''), textos.puesto.trim())
    escribe('B', textos.decisor.trim())
  }

  const dibuja = () => {
    const estrella = (i) => `<circle class="lleno s0i-estrella" cx="${((i * 37 + 11) % 100).toFixed(1)}%" cy="${(2 + ((i * 53) % 46)).toFixed(1)}%" r="${(0.8 + ((i * 7) % 5) * 0.22).toFixed(2)}" opacity="${(0.3 + ((i * 3) % 5) * 0.12).toFixed(2)}"/>`
    const nube = (n) => G(n, raya([P.suave([[-44, 0], [-30, -7], [-14, -4], [2, -11], [20, -5], [44, 0]]), L(-26, 6, 30, 6, 4)], 'ln fino', 0.6))
    return (
      `<svg class="s0i-todo" data-n="cielo">${[0, 1, 2].map((g) => `<g data-n="es${g}">${Array.from({ length: 11 }, (_, i) => estrella(i * 3 + g)).join('')}</g>`).join('')}` +
      G('luna', '<circle class="s0i-halo" r="46"/>' + T(P.circ(0, 0, 24, 18), { cls: 'ln s0i-luna', amp: 0.4 }) + raya([P.arco(-7, -6, 5, 20, 300, 7), P.arco(8, 5, 3.4, 0, 280, 6)], 'ln fino tenue s0i-crater', 0.2)) +
      G('sol', '<circle class="az-brillo" r="74"/><circle class="az-brillo" r="54"/>' + G('solr', raya(Array.from({ length: 12 }, (_, i) => ((g, r) => L(Math.cos(g) * 31, Math.sin(g) * 31, Math.cos(g) * r, Math.sin(g) * r, 2))((i / 12) * Math.PI * 2, i % 2 ? 38 : 44)), 'ln az-rayo', 0.2)) + T(P.circ(0, 0, 23, 18), { cls: 'ln az-sol', amp: 0.4 })) +
      `<g class="s0i-lejos">${nube('nu0')}${nube('nu1')}</g></svg>` +
      capa('lejos', [0, 1, 2].map((i) => G('ce' + i, cerro())).join(''), 's0i-lejos', false) +
      '<div class="az-dia" data-n="dia"></div>' +
      capa('casas', [0, 1, 2, 3].map((i) => G('ca' + i, cuadra(0, 'ca' + i))).join(''), 's0i-casas', false) +
      techoDe() +
      `<svg class="s0i-todo" data-n="escena"><g data-n="mundo">` +
      T(D(Array.from({ length: 27 }, (_, i) => [i, 0]), false), { cls: 'ln fino', amp: 0.25, n: 'soga' }) +
      reloj() + calendario() +
      corona('ray', 11, 48, 58) +
      Array.from({ length: HOJAS }, (_, i) => volada('ho' + i)).join('') +
      silla('B') +
      espalda('yo') +
      silla(
        'A',
        // puesto y teléfono: salen de cerca, cuando se pregunta con quién quedamos
        raya([L(-17, -53, 17, -53, 3)], 'ln fino tintero tenue', 0.1).replace('<path', '<path data-n="Al0"') +
          raya([L(-10, -46.8, 10, -46.8, 3)], 'ln fino tintero tenue', 0.1).replace('<path', '<path data-n="Al1"') +
          '<text class="az-puesto" data-n="Apue" y="-45.2"></text>' +
          G('Atel', T(PUNTOS.map((x) => P.circ(x, -41, 1.25, 6)), { cls: 'ln tintero az-hueco', amp: 0.05 }) + PUNTOS.map((x, i) => G('td' + i, `<circle class="az-tinta" cx="${x.toFixed(1)}" cy="-41" r="1.5"/>`)).join('')),
      ) +
      gato() +
      `<g class="ps" transform="scale(0.32)">${manoLapiz('lm')}</g>` +
      G('pt', T(P.circ(0, 0, 4.6), { cls: 'azul', amp: 0.35 })) +
      '</g></svg>'
    )
  }

  // La hoja que sigue: cuántas ya volaron y qué número quedó
  const vueltas = (t) => {
    const { cola, t: t0, cada } = S0.dia
    if (!cola.length) return { van: 0, num: numero(S0.dia.v) ?? base, desde: -99 }
    const van = Math.max(0, Math.min(cola.length, Math.floor((t - t0 - 0.24) / cada) + 1))
    return { van, num: van ? cola[van - 1] : base, desde: t0 + 0.24 + (van - 1) * cada }
  }
  let puesto // el número que ya está dibujado en el calendario
  const voladas = [] // y el de cada hoja en el aire

  function paso(q, t) {
    if (!l) return
    cam = camEn(t)
    const kl = S0.listo.v ? t - S0.listo.t : -1
    const Li = kl >= 0
    const kd = t - S0.dec.t
    const m = S0.msj.v ? suave(tramo(t - S0.msj.t, 0, 0.5)) : 1 - suave(tramo(t - S0.msj.t, 0, 0.5))

    // ── el cielo ──
    const T0 = cieloEn(t)
    const corre0 = tramo(t - cielo.t, 0, 0.12) * (1 - tramo(t - cielo.t, cielo.dura - 0.25, cielo.dura)) // 1 mientras pasan los días
    const h = modulo(T0, 1) * 24
    const claro = suave(tramo(h, 5.4, 7.6)) * (1 - suave(tramo(h, 16.8, 18.4)))
    const v = lugar()
    const zg = Math.min((v.y1 - v.y0) / CUADROS.junto[1], v.w / CUADROS.junto[0])
    const piso = (v.y0 + v.y1) / 2 - CUADROS.junto[2] * zg
    // se quedan a media escena, entre el calendario y el reloj; al pasar los días cruzan completo. La luna
    // de esta noche va a un lado: al centro la taparían el gato y luego el calendario
    const hoy = 1 - suave(tramo(T0 - NOCHE, 0, 0.35))
    const astro = (el, f, brilla) => {
      const u = 2 * f - 1
      const x = mezcla(Math.sign(u) * mezcla(21 * Math.abs(u) ** 3, 150 * Math.abs(u), corre0), 80, hoy)
      const o = brilla * tramo(1.12 - Math.abs(u), 0, 0.1)
      pon(el, { x: v.x + x * zg, y: piso - (50 + 118 * Math.cos((u * Math.PI) / 2.1)) * zg, sx: zg * 0.38, o })
    }
    astro(q('sol'), (h - 5.4) / 12.6, h > 4 && h < 19 ? 1 : 0)
    astro(q('luna'), modulo(h - 16.6, 24) / 14.4, modulo(h - 16.6, 24) < 16 ? 1 - 0.7 * claro : 0)
    pon(q('solr'), { r: t * 9 })
    q('dia').style.opacity = claro.toFixed(3)
    // el parpadeo va por escalones: cada cambio repinta todo el cielo
    for (let i = 0; i < 3; i++) ve(q('es' + i), (1 - claro) * (0.72 + 0.07 * Math.round(4 * Math.sin(t * (0.7 + 0.35 * i) + i * 2))))
    const luz = (1 - 0.72 * claro).toFixed(2)
    if (luz !== luces._v) {
      luces._v = luz
      for (const x of luces) x.style.opacity = luz
    }
    for (let i = 0; i < 2; i++) {
      const largo = W + 170 * zg
      pon(q('nu' + i), { x: modulo((t * (4 + 2.5 * i) + 60 * (T0 - NOCHE)) * zg + largo * (0.56 + 0.32 * i), largo) - 80 * zg, y: piso - (150 + 34 * i) * zg, sx: zg * (0.55 + 0.2 * i) })
    }
    desliza(q('lejos'), 0, 0, 0.3)
    desliza(q('casas'), 0, 0, 0.5)
    desliza(q('techo'), 0, 0, 1)
    q('mundo').setAttribute('transform', `translate(${cam[2].toFixed(2)} ${cam[3].toFixed(2)}) scale(${cam[1].toFixed(4)}) translate(${(-cam[0]).toFixed(2)} 0)`)

    // ── el tendedero: cada cosa que cuelga lo vence, y al caer lo hace rebotar ──
    const C = cuelga('cal', t)
    const R = cuelga('rel', t)
    const cargas = [[C.x - 20 * C.s, 5.2 * C.s * C.peso], [C.x + 20 * C.s, 5.2 * C.s * C.peso], [R.x, 8.4 * R.s * R.peso]]
    const eco = (c) => (Li ? 7 * salto(tramo(kl, c, c + 0.3)) : 0)
    const cerca = 48 * suave(tramo(cam[1] / z1, 1.25, 2.1))
    const alto = (x) => SOGA - cerca + 5 * (1 - (x / POSTE) ** 2) + 0.7 * Math.sin(t * 1.3 + x * 0.03) + cargas.reduce((s, [cx, w]) => s + w * (x < cx ? (x + POSTE) / (cx + POSTE) : (POSTE - x) / (POSTE - cx)), 0)
    forma(q('soga'), Array.from({ length: 27 }, (_, i) => ((x) => [x, alto(x)])(-POSTE + (i / 26) * 2 * POSTE)))

    // ── el calendario ──
    const hoja = vueltas(t)
    const jala = golpe(t, hoja.desde, 0.3)
    const [ya, yb] = [alto(C.x - 20 * C.s), alto(C.x + 20 * C.s)]
    const ladeo = (Math.atan2(yb - ya, 40 * C.s) * 80) / Math.PI // menos de lo que marca la soga: se lee mejor
    const cal = { x: C.x, y: (ya + yb) / 2 - 210 * C.sube - eco(0.12), sx: C.s, r: ladeo + C.r + 1.1 * Math.sin(t * 0.9) + 4 * jala * Math.sin((t - hoja.desde) * 26), o: C.sube > 0.98 ? 0 : 1 }
    pon(q('cal'), cal)
    /** Un punto del calendario, en el mundo. */
    const enCal = ([x, y]) => {
      const g = (cal.r * Math.PI) / 180
      return [cal.x + (x * Math.cos(g) - y * Math.sin(g)) * C.s, cal.y + (x * Math.sin(g) + y * Math.cos(g)) * C.s]
    }
    if (cal.o) {
      const cuerpo = mezclaPts(HOJA, GLOBO, m)
      forma(q('calh'), cuerpo)
      forma(q('calb'), corre(cuerpo, 4, 4))
      ve(q('cab'), 1 - m)
      if (hoja.num !== puesto) {
        puesto = hoja.num
        cifras(puesto).forEach((c, i) => forma(q('d' + i), c))
      }
      const ultima = hoja.van === S0.dia.cola.length
      const k = t - hoja.desde
      ve(q('d0'), 1 - m)
      ve(q('d1'), puesto > 9 ? 1 - m : 0)
      traza(q('d0'), ultima && hoja.van ? suave(tramo(k, 0.05, 0.32)) : 1)
      traza(q('d1'), ultima && hoja.van ? suave(tramo(k, 0.18, 0.46)) : 1)
      agita(q('d0'), 1 + 1.4 * golpe(k, 0.05, 0.6))
    }
    // «Escribiendo…», y el sello cuando queda apartada
    ve(q('tp'), m * (Li ? 1 - tramo(kl, 0, 0.2) : 1))
    const tecla = (i) => 41 - 5 * salto(tramo((t * 1.15 - i * 0.16) % 1, 0, 0.42))
    for (let i = 0; i < 3; i++) pon(q('tp' + i), { x: -16 + 16 * i, y: tecla(i) })
    traza(q('aro'), Li && !S0.msj.v ? suave(tramo(kl, 0.12, 0.5)) : 0)
    traza(q('ok'), Li && !S0.msj.v ? suave(tramo(kl, 0.42, 0.66)) : 0)
    traza(q('ok2'), Li && S0.msj.v ? suave(tramo(kl, 0.15, 0.6)) : 0)
    const cc = enCal([0, 45])
    pon(q('ray'), { x: cc[0], y: cc[1], sx: C.s * (0.86 + 0.4 * frena(tramo(kl, 0.12, 0.62))), r: 14 * tramo(kl, 0.12, 0.62), o: Li ? golpe(kl, 0.12, 0.6) : 0 })

    // las hojas que ya se fueron: se las lleva el aire, dando vueltas
    for (let i = 0; i < HOJAS; i++) {
      const el = q('ho' + i)
      const k = t - (S0.dia.t + 0.24 + i * S0.dia.cada)
      const p = tramo(k, 0, 0.95)
      if (i >= S0.dia.cola.length || p <= 0 || p >= 1) {
        ve(el, 0)
        continue
      }
      const num = i ? S0.dia.cola[i - 1] : S0.dia.antes
      if (voladas[i] !== num) {
        voladas[i] = num
        const c = cifras(num)
        forma(q(`ho${i}a`), c[0])
        if (c[1]) forma(q(`ho${i}b`), c[1])
      }
      ve(q(`ho${i}b`), num > 9 ? 1 : 0)
      const lado = i % 2 ? -1 : 1
      const [x, y] = enCal([0, 45])
      const lejos = frena(p) // se la lleva el aire hacia el pueblo: cada vez más lejos y más chica
      const s = C.s * mezcla(1, 0.17, lejos)
      pon(el, {
        x: x + (92 + 13 * (i % 3)) * p ** 1.25 + lado * 5 * Math.sin(p * 9),
        y: y - 45 - (34 + 10 * (i % 2)) * Math.sin(p * 2.9) + 6 * p,
        r: cal.r + 26 * salto(tramo(p, 0, 0.5)) * lado + 130 * p * p,
        sx: s * mezcla(1, Math.cos(p * 11), tramo(p, 0.06, 0.24)),
        sy: s,
        ox: 0, oy: 45,
        o: 1 - tramo(p, 0.8, 1),
      })
    }

    // ── el reloj ──
    const rel = { x: R.x, y: alto(R.x) - 210 * R.sube - eco(0.22), sx: R.s, r: R.r * 1.3 + 1.6 * Math.sin(t * 0.8 + 1), o: R.sube > 0.98 ? 0 : 1 }
    pon(q('rel'), rel)
    const [ah, am] = manecillas(t)
    pon(q('hh'), { y: EJE, r: ah - rel.r })
    pon(q('mh'), { y: EJE, r: am - rel.r })

    // ── las sillas y quién se sienta ──
    const dos = S0.dec.v === 'no'
    const abre = dos ? suave(tramo(kd, 0, 0.4)) : S0.dec.antes === 'no' ? 1 - suave(tramo(kd, 0, 0.4)) : 0
    const sienta = S0.dec.v ? (S0.dec.antes ? 1 : tramo(kd, 0.06, 0.52)) : 1 - tramo(kd, 0, 0.3)
    const hay = S0.dec.v || kd < 0.3
    const vence = S0.dec.v && !S0.dec.antes ? golpe(kd, 0.5, 0.34) : 0
    const Ax = -SEP * abre
    pon(q('A'), { x: Ax, y: 0, sx: 1 + 0.07 * vence, sy: 1 - 0.1 * vence })
    ve(q('Aduda'), S0.dec.v === '' ? 1 : 1 - tramo(kd, 0, 0.18))
    // la otra silla cae del cielo y se queda con la duda, hasta que tenga nombre
    const llegaB = dos ? tramo(kd, 0.1, 0.5) : 0
    pon(q('B'), { x: SEP * (0.4 + 0.6 * abre), y: -170 * (1 - acelera(llegaB)), sy: 1 - 0.13 * golpe(kd, 0.5, 0.3) * (dos ? 1 : 0), r: dos ? 4 * golpe(kd, 0.5, 0.45) * Math.sin((kd - 0.5) * 30) : 0, o: dos && llegaB > 0 ? 1 : 0 })
    ve(q('Bduda'), lonas.B?.texto ? 0 : 1)
    // la lona de la A: en «con quién quedamos» se abre en tres renglones
    const conDatos = textos.puesto.trim() || S0.tel.v
    const filas = pieza === 'tar' ? suave(tramo(t - viaje.t, 0, 0.5)) : pieza === 'junto' ? (conDatos ? 1 : 1 - suave(tramo(t - viaje.t, 0, 0.5))) : 0
    const nombra = (n, f) => {
      const o = lonas[n]
      if (!o) return
      const letra = Math.min(mezcla(13.2, 11, f), (12 * (LONA[2] - 13)) / Math.max(1, o.mide)) // si el nombre es largo, se achica
      o.ancho = (o.mide * letra) / 12
      const y = mezcla(LONA[1] + LONA[3] / 2, -54.4, f) + letra * 0.35
      if (o.letra === letra && o.y === y) return
      ;[o.letra, o.y] = [letra, y]
      const el = q(n + 'nom')
      el.setAttribute('font-size', letra.toFixed(2))
      el.setAttribute('y', y.toFixed(2))
    }
    nombra('A', filas)
    nombra('B', 0)
    ve(q('Apue'), filas)
    // los renglones vacíos solo se ven mientras se llenan
    const falta = pieza === 'tar' ? filas : 0
    ve(q('Atel'), S0.tel.v ? filas : falta)
    ve(q('Al0'), lonas.A?.texto ? 0 : falta)
    ve(q('Al1'), lonas.A?.abajo ? 0 : falta)
    const kt = t - S0.tel.t
    const lleno = S0.tel.v >= 10 && S0.tel.antes < 10
    for (let i = 0; i < 10; i++) {
      const s = i < Math.min(S0.tel.antes, S0.tel.v) ? 1 : i < S0.tel.v ? rebota(tramo(kt - (i - S0.tel.antes) * 0.04, 0, 0.22)) : 0
      const ola = lleno ? salto(tramo(kt, 0.3 + i * 0.05, 0.55 + i * 0.05)) : 0
      pon(q('td' + i), { ox: PUNTOS[i], oy: -41, y: -1.1 * ola, sx: s * (1 + 0.24 * ola), o: s > 0 ? 1 : 0 })
    }

    // él, de espaldas, viendo el pueblo
    ve(q('yo'), hay ? 1 : 0)
    if (hay) {
      const j = S0.dec.v ? brinco(sienta, 13) : { dy: 0, sx: 1, sy: 1 }
      const gusto = Li ? suave(tramo(kl, 0.1, 0.34)) * (1 - suave(tramo(kl, 1.7, 2.2))) : 0
      const descansa = Li ? suave(tramo(kl, 1.9, 2.5)) : 0
      const salta0 = Li ? Math.abs(Math.sin(tramo(kl, 0.1, 1.7) * Math.PI * 3)) * 5 * gusto : 0
      const lado = dos ? -1 : 1
      const x = Ax + lado * 86 * (1 - sienta)
      const y = j.dy - salta0 + 0.4 * Math.sin(t * 2.1)
      pon(q('yo'), { x, y, sx: j.sx, sy: j.sy, r: lado * 9 * (1 - sienta) + 2.2 * gusto * Math.sin(kl * 11) })
      // voltea a ver lo que cae, sigue las hojas y, cuando está solo, el pueblo
      const mira = (pieza === 'rel' ? 9 : 0) * suave(tramo(t - viaje.t, 0.2, 0.7)) + 7 * corre0 * Math.sin(T0 * 6.28)
      pon(q('yocab'), { x: mira * 0.18, y: -66 - 1.2 * corre0, r: mira + 3.4 * Math.sin(t * 0.7) * Math.sin(t * 0.23) - 5 * descansa, sy: 1 + 0.02 * Math.sin(t * 2.1) })
      pon(q('yomecha'), { y: -25.4, r: 7 * Math.sin(t * 2.3) + 16 * corre0 })
      for (const d of [-1, 1]) {
        const n = d < 0 ? 'yobi' : 'yobd'
        const quieta = [d * 27, -44]
        const arriba = [d * (27 + 3 * Math.sin(kl * 13 + d)), -101]
        const nuca = [d * 5, -74]
        const a = [0, 1].map((c) => mezcla(mezcla(quieta[c], arriba[c], gusto), nuca[c], descansa))
        dobla(q, n, [d * 15, -60], a, d, 19, 7.4, gusto > 0.1 ? aMedias(PALMA, gusto) : PUNO)
        verBrazo(q, n, 1)
      }
    }

    // ── el gato ──
    const g = gatoEn(t)
    mueveGato(q, t, { x: g.x, y: g.y, s: 0.74, susto: Math.max(g.vuela, golpe(kl, 0.12, 0.9) * (Li ? 1 : 0), 0.8 * corre0), voltea: 1 })

    // ── la mano que escribe ──
    const entra = lapicera.v ? frena(tramo(t - lapicera.t, 0.25, 0.75)) : 1 - tramo(t - lapicera.t, 0, 0.3)
    ve(q('lm'), entra > 0.01 ? 1 : 0)
    if (entra > 0.01) {
      const n = pieza === 'tar' ? 'A' : 'B'
      const Lx = n === 'A' ? Ax : SEP
      const ks = t - S0.letra
      const metas = { nombre: [Lx + (lonas.A?.ancho || 0) / 2 + 1, -51.5], puesto: [Lx + (q('Apue').getComputedTextLength?.() || 0) / 2 + 1, -45.4], decisor: [Lx + (lonas.B?.ancho || 0) / 2 + 1, -47], tel: [Lx + PUNTOS[Math.max(0, S0.tel.v - 1)] + 1, -41] }
      const reposo = [Lx + 30, -34]
      const a = metas[ultimoCampo] || reposo
      const va = suave(tramo(ks, 0, 0.14)) * (1 - suave(tramo(ks, 1.1, 1.6)))
      const [x, y] = [0, 1].map((c) => mezcla(reposo[c], a[c], va) + (c ? 60 : 76) * (1 - entra))
      const aprieta = va
      lapiz(q, 'lm', x / 0.32, (y - 3.4 * salto(tramo(ks, 0, 0.14)) * (1 - va)) / 0.32, { r: -3 * va + 2.4 * va * Math.sin(ks * 23) * (ks < 0.6 ? 1 : 0.25) + 1.4 * Math.sin(t * 1.7) * (1 - va), sube: (1 - va) * 0.7 * (salto(tramo(t % 2.6, 0.2, 0.42)) + salto(tramo(t % 2.6, 0.46, 0.68))), aprieta })
    }

    // ── el punto ──
    let casa
    if (modo === 'broche') {
      const [x, y] = enCal([0, 9])
      casa = { x, y, sx: 0.9 + 0.3 * golpe(kl, 0.45, 0.3) }
    } else if (modo === 'duda') casa = { x: dos ? SEP * (0.4 + 0.6 * abre) : Ax, y: -45.4 + (dos ? -170 * (1 - acelera(llegaB)) : 0), sx: (0.44 + 0.05 * Math.sin(t * 3)) * (lonas.B?.texto && dos ? 0 : 1) }
    else if (modo === 'lona') casa = { x: Ax - LONA[2] / 2 + 5, y: LONA[1] + 5, sx: 0.4 }
    else if (modo === 'hoja') {
      const i = Math.floor(t / 0.7) % 3
      const de = [[-26, 25], [0, 25], [26, 25]]
      const p = tramo((t / 0.7) % 1, 0.35, 1)
      const [a, b] = [enCal(de[i]), enCal(de[(i + 1) % 3])]
      const b0 = brinco(p, 9)
      casa = { x: mezcla(a[0], b[0], suave(p)), y: mezcla(a[1], b[1], suave(p)) + b0.dy - 4, sx: b0.sx, sy: b0.sy }
      // jalando hojas: se queda en la esquina y da un tirón con cada una
      const { cola, t: t0, cada } = S0.dia
      const fin = t0 + 0.24 + cola.length * cada
      if (cola.length && t < fin + 0.3) {
        const [x, y] = enCal([38, 28])
        const p0 = suave(tramo(t, t0, t0 + 0.22)) * (1 - suave(tramo(t, fin, fin + 0.3)))
        casa = { x: mezcla(casa.x, x + 7 * jala, p0), y: mezcla(casa.y, y - 5 * jala, p0) - 12 * salto(p0), sx: 1 + 0.35 * jala * p0, sy: 1 - 0.25 * jala * p0 }
      }
      if (S0.msj.v) casa = { ...casa, sx: 0 }
    } else {
      const gr = golpe(t - S0.hora.t, 0.12, 0.3)
      const a = (rel.r * Math.PI) / 180
      casa = { x: rel.x - Math.sin(a) * EJE * R.s, y: rel.y + Math.cos(a) * EJE * R.s, sx: 1 + 0.32 * gr + 0.05 * Math.sin(t * 3) }
    }
    const kp = t - pt.t
    let pos = casa
    if (kp < 0.5) {
      const p = kp / 0.5
      const b0 = brinco(p, 26)
      pos = { x: mezcla(pt.de[0], casa.x, suave(p)), y: mezcla(pt.de[1], casa.y, suave(p)) + b0.dy, sx: mezcla(pt.s, casa.sx, p) * b0.sx, sy: mezcla(pt.s, casa.sy ?? casa.sx, p) * b0.sy }
    }
    ultimo = [pos.x, pos.y, pos.sx]
    const tiembla = S0.dia.cola.length ? sacude(t, hoja.desde, 1.2) : 0
    pon(q('pt'), { ...pos, x: pos.x + tiembla, o: pos.sx > 0.02 ? 1 : 0 })
  }

  let ultimoCampo = ''
  /** Lo que cambia de lugar con cada respuesta: el punto brinca y la mano entra o sale. */
  function muda(t) {
    if (escribiendo() !== lapicera.v) lapicera = { v: !lapicera.v, t }
    const nuevo = modoPunto()
    if (nuevo === modo) return
    modo = nuevo
    pt = { de: [ultimo[0], ultimo[1]], s: ultimo[2] ?? 1, t }
  }
  const refresca = () => reduced && Trazo.modo('suave')
  function pasa(dura, t) {
    cielo = { de: cieloEn(t), a: cieloDe(), t, dura }
  }

  const api = {
    /** Cambió un dato. `t` (opcional) es el segundo en que pasa: para revisarla cuadro por cuadro. */
    pon(campo, v, te) {
      const t = te ?? reloj0()
      if (campo === 'dia') {
        if (S0.dia.v === v) return
        const antes = S0.dia.v
        base = numero(antes) ?? numero(inicial.hoy)
        S0.listo.v = false
        if (!v) S0.dia = { v, cola: [], t: -99, cada: 0 }
        else {
          // de la hoja de hoy (o de la que eligió antes) a la nueva, una por día; si se regresa, una sola
          const desde = fechaDe(antes || inicial.hoy)
          const n = Math.round((fechaDe(v) - desde) / DIA)
          const cola = n > 0 ? Array.from({ length: Math.min(HOJAS, n) }, (_, i) => new Date(+desde + (n - Math.min(HOJAS, n) + i + 1) * DIA).getDate()) : [numero(v)]
          S0.dia = { v, antes: base, cola, t, cada: Math.min(0.26, 1.35 / cola.length) }
        }
        pasa(0.35 + S0.dia.cola.length * S0.dia.cada, t)
      } else if (campo === 'hora') {
        if (S0.hora.v === v) return
        const [h0, m0] = manecillas(t)
        S0.hora = { v, t }
        S0.listo.v = false
        H = v == null ? { modo: 'libre', t, h0, m0 } : { modo: 'hora', t, h0, m0, h1: h0 + modulo((v % 12) * 30 - h0, 360), m1: m0 + modulo(-m0, 360) + 360 }
        if (v != null) pasa(1.05, t)
      } else if (campo === 'mensaje') {
        if (S0.msj.v === !!v) return
        S0.msj = { v: !!v, t }
        S0.listo.v = false
        pasa(0.8, t)
      } else if (campo === 'decide') {
        if (S0.dec.v === v) return
        S0.dec = { v, antes: S0.dec.v, t }
        const g = gatoEn(t)
        salta = { de: [g.x, g.y], a: sitioGato(), t: t + 0.1 }
        if (v === 'no') viaje = { de: camEn(t), a: encuadre(pieza), t }
        rotula()
      } else if (campo === 'tel') {
        const n = Math.min(10, v)
        if (S0.tel.v === n) return
        S0.tel = { v: n, antes: S0.tel.v, t }
        ultimoCampo = 'tel'
        S0.letra = t
      } else if (campo in textos) {
        textos[campo] = String(v ?? '')
        ultimoCampo = campo
        S0.letra = t
        rotula()
      }
      muda(t)
      refresca()
    },
    /** De qué se está preguntando: 'sil', 'cal', 'rel', 'tar', o 'junto' para ver todo. */
    mira(cual, seco, te) {
      pieza = cual
      if (cual !== 'junto') S0.listo = { v: false, t: -99 }
      const t = te ?? reloj0()
      const c = cual === 'sil' ? nadie() : cual === 'cal' || S0.msj.v ? { x: 0, s: 1.3, fuera: 0 } : { x: -57, s: 0.94, fuera: 0 }
      const r = cual === 'sil' || cual === 'cal' || S0.msj.v ? nadie() : { x: 58, s: 1.06, fuera: 0 }
      acomoda('cal', c, seco, t)
      acomoda('rel', r, seco, t)
      rotula()
      const a = encuadre(cual)
      viaje = seco || !l ? { de: a, a, t: -99 } : { de: camEn(t), a, t }
      muda(t)
      refresca()
    },
    /** La cita quedó apartada. */
    listo(te) {
      const t = te ?? reloj0()
      S0.listo = { v: true, t }
      muda(t)
      refresca()
    },
    /** En vertical, `y` es dónde empieza el texto y `arriba`, dónde termina el encabezado. */
    encuadra(y, arriba, seco = true) {
      ;[suelo, techo] = [y ?? suelo, arriba ?? techo]
      const caja = cont.getBoundingClientRect()
      ;[W, Hh] = [Math.max(1, cont.offsetWidth || caja.width || innerWidth), Math.max(1, cont.offsetHeight || caja.height || innerHeight)]
      z1 = encuadre('junto')[1]
      if (!l) {
        l = monta(cont, { dur: 1e9, svg: dibuja, paso })
        l.cada = 3
        for (const x of l.vivos) if (x.el.closest('[data-n="lejos"], [data-n="casas"], [data-n="techo"]')) x.duerme = x.nunca = true
        luces = [...cont.querySelectorAll('.s0i-luz')]
        const q = l.q
        for (let i = 0; i < 3; i++) pon(q('ce' + i), { x: -150 + (i - 1) * P_CERRO * 0.6, y: -6, sx: 0.6 })
        for (let i = 0; i < 4; i++) pon(q('ca' + i), { x: -86 + (i - 2) * P_CALLE * 0.5, y: -2, sx: 0.5 })
        document.fonts?.ready?.then(rotula)
        rotula()
      }
      for (const g of cont.querySelectorAll('[data-z]')) g.setAttribute('transform', `scale(${z1.toFixed(4)})`)
      for (const x of cont.querySelectorAll('.s0i-todo')) x.setAttribute('viewBox', `0 0 ${W} ${Hh}`)
      const a = encuadre(pieza)
      const t = reloj0()
      viaje = seco ? { de: a, a, t: -99 } : t - viaje.t > 0.8 ? { de: camEn(t), a, t } : { ...viaje, a }
      paso(l.q, reduced ? 0 : ahora())
    },
    /** En qué segundo vuela cada hoja del último día que se eligió: para que suene. */
    get hojas() {
      return S0.dia.cola.map((_, i) => 0.24 + i * S0.dia.cada)
    },
    /** Lo que tarda en pasar lo último que se eligió, en milisegundos. */
    get tarda() {
      return Math.round((0.24 + S0.dia.cola.length * S0.dia.cada + 0.62) * 1000)
    },
  }
  return api
}
