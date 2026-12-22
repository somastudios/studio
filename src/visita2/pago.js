import Trazo from '../core/trazo-vivo.js'
import { sonido } from '../core/sonido.js'
import { capas, creaCalle, deMandil } from '../visita1/calle.js'
import { brazoA, brazosDe, deSoma, habla, losDeSoma, mirada } from '../visita1/calle-gente.js'
import { dueno } from '../visita1/cortos-giro.js'
import { L, PALMA, PUNO, SENALA, VA, aMedias, alguien, brazo, cara, celular, deCalle, dePie, entre, gato, manco, mueveGato, ondas, palomita, parado, ponCelular, raya, ruta, vive } from '../visita1/local-piezas.js'

// «Formas de pago»: el dueño y los de Soma en una mesa, afuera de su negocio. Se ve pagar de cada
// manera, una tras otra, y todas acaban igual: la tableta dice que sí, sale el recibo, el dueño lo
// lee y lo clava en el pincho. Es lo que dice el texto, en siete segundos.
//
//   transferencia  La manda desde su teléfono: la moneda cruza la mesa y cae en la tableta.
//   efectivo       Saca los billetes, se los da y los cuentan delante de él.
//   tarjeta        Le llega un enlace, acerca su tarjeta al teléfono y listo.
//
// `u` son los segundos desde que la tableta confirma: de ahí en adelante las tres son la misma.

const { P, T, G, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, pon, ve, forma, traza } = Trazo

/** Lo que entra con la línea de tiempo de la lámina; después sigue sola. */
export const ENTRA = 1.1
const CONFIRMA = { transferencia: 2.05, efectivo: 2.75, tarjeta: 2.6 } // el segundo en que la tableta dice que sí
const CLAVA = 3.05 // y cuánto después el recibo queda en el pincho
const COLA = 4.7
const QUIETO = { transferencia: 1.62, efectivo: 0.98, tarjeta: 1.8 } // el instante que se enseña sin movimiento

const [DUENO, PRIMERO, SEGUNDO] = [-52, 55, 95] // dónde está parado cada quien
const TAPA = -42 // la mesa
const TAB = [13, TAPA] // la tableta, parada en la mesa
const PINCHO = [-17, TAPA]
const TEL = [-50, -61] // su teléfono, cuando lo trae en la mano
const CRUCE = [3, -75] // donde el recibo cambia de manos

// ═══════════════ Las cosas ═══════════════

const recibo = (n) =>
  G(
    n,
    T(P.poli([[-6.8, -12], [6.8, -12], [6.8, 11], [4.5, 13], [2.3, 11], [0, 13], [-2.3, 11], [-4.5, 13], [-6.8, 11]], true), { cls: 'ln papel', amp: 0.2 }) +
      raya([L(-4.2, -8, 4.2, -8, 2), L(-4.2, -4.6, 1.6, -4.6, 2), L(-4.2, -1.2, 3, -1.2, 2)], 'ln fino tintero', 0.12) +
      T(P.poli([[-3, 5], [-0.7, 7.4], [3.6, 2]]), { cls: 'ln ln-azul', amp: 0.12 }),
  )
const taza = (n) =>
  G(
    n,
    raya([P.suave([[4.2, -6.2], [8, -5.6], [7.2, -2.6], [3.8, -2.4]])], 'ln', 0.12) +
      T(P.poli([[-5, -8], [5, -8], [3.9, 0], [-3.9, 0]], true), { cls: 'ln papel', amp: 0.15 }) +
      [0, 1].map((i) => T(P.linea(i * 4 - 2, -10, i * 4 - 2, -20, 5), { cls: 'ln fino tenue', amp: 0.25, n: n + 'v' + i })).join(''),
  )
const humea = (q, n, t) => [0, 1].forEach((i) => forma(q(n + 'v' + i), Array.from({ length: 5 }, (_, j) => [i * 4 - 2 + 1.5 * Math.sin(j * 1.5 - t * 3.4 + i * 2), -10.5 - j * 2.5])))
const billete = (n) => G(n, T(P.rect(-9.5, -5, 19, 10, 1), { cls: 'ln papel', amp: 0.15 }) + raya([P.circ(0, 0, 2.6, 9), L(-6.8, -2, -6.8, 2, 2), L(6.8, -2, 6.8, 2, 2)], 'ln fino tintero', 0.1))
const mesa = () =>
  G(
    'mesa',
    T(P.rect(-2.6, TAPA + 3, 5.2, 50, 1), { cls: 'ln tapa', amp: 0.2 }) +
      T(P.suave([[-16, 14], [-14, 10.4], [-3, 8], [3, 8], [14, 10.4], [16, 14]], true), { cls: 'ln tapa', amp: 0.2 }) +
      T(P.rect(-35, TAPA, 70, 4.8, 2.3), { cls: 'ln tapa', amp: 0.25 }),
  )
/** Donde se cobra: el origen es su base. En la pantalla, primero la cuenta y luego la palomita. */
const tableta = () =>
  G(
    'tab',
    T(P.poli([[-7, 0], [7, 0], [5, -3.4], [-5, -3.4]], true), { cls: 'ln tapa', amp: 0.12 }) +
      T(P.rect(-15.5, -25, 31, 22.4, 2.8), { cls: 'ln tapa', amp: 0.2 }) +
      T(P.rect(-12.9, -22.6, 25.8, 17.6, 1.4), { cls: 'ln papel', amp: 0.15 }) +
      G('tabA', raya([L(-9, -18.4, 1.5, -18.4, 2), L(-9, -14.4, 8.6, -14.4, 2), L(-9, -10.4, 5, -10.4, 2)], 'ln tintero', 0.12)) +
      G('tabB', palomita('si', 0.86)),
  )

// ═══════════════ La escena ═══════════════

/** Dónde va el recibo (su centro), ya fuera de la tableta: [x, y, giro]. */
const RECIBO = [
  [1.0, [TAB[0], -79, 0]],
  [1.13, [TAB[0], -84, 9], frena],
  [1.5, [...CRUCE, -5]],
  [1.64, [...CRUCE, -5]],
  [1.98, [-27, -67, -10]],
  [2.7, [-27, -68, -8]],
  [2.95, [PINCHO[0], -82, 0]],
  [CLAVA, [PINCHO[0], TAPA - 9, 0], acelera],
]

/**
 * Monta la escena en un <div> vacío.
 *  · `formas` son las que se aceptan, en el orden de los renglones: ['transferencia', 'efectivo'].
 *  · `alCambiar(forma)` avisa cuál se está viendo: la lámina prende su renglón.
 *  · `reloj.t` son los segundos que lleva: lo mueve la línea de tiempo hasta ENTRA y luego sigue solo.
 */
export function montaPago(cont, { giro = 'otro', familia = 'otro', icono = '', negocio = '', quienes = [], formas = ['transferencia', 'efectivo'], reloj = { t: 0 }, alCambiar, reduced = false } = {}) {
  const van = losDeSoma(quienes)
  const dos = van.length > 1
  let i = 0 // cuál se está viendo
  let fija = false // la eligieron: se repite
  let suena = true // la primera vuelta, y la que elijan
  let hechos = 0 // cuántos recibos lleva en el pincho
  let desde = null // el segundo del motor en que se acabó la línea de tiempo
  let inicio = null // y en el que empezó esta forma
  let antes = 0
  let ojos = [20, -60] // a dónde ven todos
  let visto = 0

  function dibuja() {
    const C = capas({ giro, familia, icono, negocio })
    const cuerpo = deMandil(familia) ? parado : deCalle
    return (
      C.cielo + C.nube + C.lejos + C.vecinos + C.dentro + C.fachada + C.rotulo + C.calle + C.bandera +
      `<svg class="s0i-capa s0i-viva" data-n="gente" data-fija><g data-z><g transform="translate(${dos ? -13 : 0} 0)">${
        (dos ? deSoma('B', van[1]) + brazosDe('Bi', van[1]) + taza('suya') + brazosDe('Bd', van[1]) : '') +
        (van.length ? deSoma('A', van[0]) : '') +
        alguien('q', cuerpo(dueno), 0.43) +
        recibo('sale') +
        mesa() +
        G('pincho', T(P.suave([[-9, 0], [-7.4, -3], [7.4, -3], [9, 0]], true), { cls: 'ln cabello', amp: 0.12 }) + raya([L(0, -2.6, 0, -25, 3)], 'ln gordo', 0.1)) +
        [0, 1, 2].map((k) => G('pila' + k, T(P.suave([[-9, 1.2], [-4, -1.6], [3.6, -0.5], [8.8, -2.4], [9.3, 0.3], [3.6, 2], [-3.8, 1], [-8.4, 3.4]], true), { cls: 'ln papel', amp: 0.12 }))).join('') +
        tableta() +
        celular('tel') +
        G('tarjeta', T(P.rect(-9, -5.8, 18, 11.6, 1.8), { cls: 'ln cabello', amp: 0.15 }) + raya([L(-8, -2, 8, -2, 3), L(-6, 2.4, -1, 2.4, 2)], 'ln fino rizo', 0.1)) +
        [0, 1, 2].map((k) => billete('bi' + k)).join('') +
        recibo('trae') +
        (van.length ? brazosDe('Ad', van[0]) + brazosDe('Ai', van[0]) : '') +
        brazo('qi') + brazo('qd') +
        G('ondas', ondas('on')) +
        [0, 1, 2, 3].map((k) => G('es' + k, `<circle class="lleno" r="${(2.8 - k * 0.5).toFixed(2)}"/>`)).join('') +
        G('moneda', T(P.circ(0, 0, 10, 16), { cls: 'ln papel', amp: 0.15 }) + raya([P.suave([[3.3, -3.4], [0, -5], [-3.3, -2.8], [0, 0], [3.3, 2.8], [0, 5], [-3.3, 3.4]]), L(0, -7, 0, 7, 2)], 'ln tintero', 0.1)) +
        G('aviso', T(P.circ(0, 0, 3.6, 12), { cls: 'azul', amp: 0.12 })) +
        gato('gt')
      }</g></g></svg>`
    )
  }

  // ── Lo que viaja ──

  /** Un brazo que cuelga, casi derecho. */
  const suelto = (de, lado) => [de.x + 19.5 * lado, de.y + 17]
  /** Y el del lado de la mesa, recargado en la orilla. */
  const recargado = (de, lado) => [de.x + 21 * lado, TAPA - 3.6]
  /** Un arco de `a` a `b` que sube `alto`. */
  const arco = (a, b, alto, p) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p) - alto * 4 * p * (1 - p)]
  const pantalla = [TAB[0], TAPA - 14]

  function pintaMoneda(q, m, s) {
    const vuela = m === 'transferencia' ? tramo(s, 1.22, CONFIRMA.transferencia) : 0
    const si = vuela > 0 && vuela < 1
    const va = (p) => arco([TEL[0] + 6, TEL[1] - 8], pantalla, 56, p)
    const [x, y] = va(vuela)
    pon(q('moneda'), { x, y, r: 14 * vuela, sx: Math.max(0.12, Math.abs(Math.cos(vuela * 11))) * mezcla(1, 0.7, tramo(vuela, 0.85, 1)), sy: mezcla(1, 0.7, tramo(vuela, 0.85, 1)), o: si ? 1 : 0 })
    for (const k of [0, 1, 2, 3]) {
      const p = vuela - 0.075 * (k + 1)
      const [ex, ey] = va(Math.max(0, p))
      pon(q('es' + k), { x: ex, y: ey, o: si && p > 0 ? 0.55 - 0.12 * k : 0 })
    }
    return si ? [x, y] : null
  }
  /** El enlace que le llega y el «ya pagó» que regresa: el punto de Soma, de la tableta al teléfono. */
  function pintaAviso(q, m, s) {
    const va = m === 'tarjeta' ? tramo(s, 0.42, 1.06) : 0
    const vuelve = m === 'tarjeta' ? tramo(s, 1.98, CONFIRMA.tarjeta) : 0
    const si = (va > 0 && va < 1) || (vuelve > 0 && vuelve < 1)
    const [x, y] = vuelve > 0 ? arco([TEL[0] + 4, TEL[1] - 12], pantalla, 40, vuelve) : arco(pantalla, [TEL[0], TEL[1] - 6], 40, va)
    pon(q('aviso'), { x, y, sx: 1 + 0.25 * salto(vuelve || va), o: si ? 1 : 0 })
    // el teléfono vibra al recibirlo, y otra vez cuando pasa la tarjeta
    const vibra = m === 'tarjeta' ? Math.max(campana(s, 1.18, 0.16), campana(s, 1.86, 0.16)) : 0
    pon(q('ondas'), { x: TEL[0] + 7, y: TEL[1] - 12, r: -48, sx: 0.8, o: vibra })
    return { ojo: si ? [x, y] : null, vibra }
  }
  function pintaRecibo(q, u) {
    // sale de la tableta a tirones; mientras, va por detrás de ella
    const sale = [0, 1, 2, 3].reduce((x, k) => x + frena(tramo(u, 0.28 + k * 0.17, 0.4 + k * 0.17)) / 4, 0)
    pon(q('sale'), { x: TAB[0], y: mezcla(-54, -79, sale), o: u > 0.2 && u < 1 ? 1 : 0 })
    const [x, y, r] = ruta(u, RECIBO)
    const plano = tramo(u, CLAVA - 0.05, CLAVA + 0.04)
    pon(q('trae'), { x, y, r: r + 3 * Math.sin(u * 9) * entre(u, 1.13, 1.3, 1.6, 1.9), sx: 1 + 0.1 * plano, sy: mezcla(1, 0.12, plano), o: u >= 1 && u < CLAVA + 0.04 ? 1 : 0 })
    return { x, y, r, sale }
  }
  /** Un punto del recibo, para la mano que lo trae. */
  const delRecibo = ({ x, y, r }, [a, b]) => ((g) => [x + a * Math.cos(g) - b * Math.sin(g), y + a * Math.sin(g) + b * Math.cos(g)])((r * Math.PI) / 180)

  function pintaMesa(q, t, u, llega) {
    const tumba = u > CLAVA ? golpe(u, CLAVA, 0.45) : 0
    const y = 1.6 * tumba * Math.cos((u - CLAVA) * 40)
    pon(q('mesa'), { y })
    pon(q('pincho'), { x: PINCHO[0], y: PINCHO[1] + y })
    const pila = Math.min(3, hechos + (u > CLAVA ? 1 : 0))
    for (const k of [0, 1, 2]) {
      const nuevo = k === pila - 1 && u > CLAVA && u < CLAVA + 1
      pon(q('pila' + k), { x: PINCHO[0], y: TAPA - 6 - 4 * k + y, r: [-4, 7, -2][k], sx: 1, sy: nuevo ? 1 + 0.9 * golpe(u, CLAVA, 0.3) : 1, o: k < pila ? 1 : 0 })
    }
    // la tableta recibe, confirma y se estira cada vez que saca papel
    const recibe = golpe(llega, 0, 0.35)
    const jala = [0, 1, 2, 3].reduce((x, k) => Math.max(x, campana(u, 0.34 + k * 0.17, 0.06)), 0)
    const suelta = campana(u, 1.06, 0.08)
    pon(q('tab'), { x: TAB[0] + 2.2 * recibe * Math.sin(llega * 40), y: TAB[1] + y, sx: 1 + 0.08 * recibe - 0.03 * jala, sy: 1 - 0.13 * recibe + 0.05 * jala + 0.05 * suelta })
    const si = tramo(u, 0.02, 0.26) * (1 - tramo(u, COLA - 0.35, COLA - 0.15))
    ve(q('tabA'), si > 0.02 ? 0 : 1)
    pon(q('tabB'), { y: -14.2, sx: u < 0.8 ? 0.8 + 0.2 * elastico(tramo(u, 0.05, 0.7)) : 1, o: si > 0.02 ? 1 : 0 })
    traza(q('sit'), si)
  }

  // ── El dueño ──
  function pintaDueno(q, t, m, s, u, R, vibra) {
    const conTel = m === 'efectivo' ? 0 : entre(s, 0.06, 0.42, CONFIRMA[m] + 0.25, CONFIRMA[m] + 0.65)
    const billetes = m === 'efectivo'
    const da = billetes ? entre(s, 0.62, 0.92, 1.04, 1.34) : 0
    const toma = entre(u, 1.16, 1.5, 1.66, 1.98)
    const lee = entre(u, 1.9, 2.1, 2.6, 2.8)
    const clava = entre(u, 2.7, 2.95, CLAVA + 0.1, CLAVA + 0.45)
    const gusto = entre(u, CLAVA + 0.02, CLAVA + 0.14, COLA - 0.7, COLA - 0.4)
    const manda = m === 'transferencia' ? entre(s, 1.12, 1.26, 1.5, 1.9) : 0
    const jala = m === 'transferencia' ? campana(s, 1.08, 0.12) : 0
    const de = dePie(
      q,
      'q',
      { x: DUENO + 3 * Math.max(da, toma) - 2 * jala + 2 * manda, piso: 8, s: 0.43, r: 4 * Math.max(da, toma, 0.7 * manda) - 2 * jala + 2.6 * clava * tramo(u, 2.95, CLAVA) + 1.1 * Math.sin(t * 1.6), sube: 2.4 * campana(u, 2.93, 0.12) },
      {
        ...vive(t, 0),
        gira: 2.5 * toma - 2 * lee,
        dy: 1.6 * lee * Math.abs(Math.sin(u * 5)) + 2.4 * campana(u, CLAVA + 0.06, 0.12) + 1.8 * gusto * Math.abs(Math.sin((u - CLAVA) * 5)),
        mira: mirada({ x: DUENO, y: -38, s: 0.43 }, ojos),
        ...cara({ g: 0.5 + 0.45 * Math.max(lee, gusto), abre: habla(t, lee * 0.8) + 0.42 * gusto * campana(u, CLAVA + 0.4, 0.4), s: 0.3 * manda }),
        feliz: gusto,
      },
    )
    // la izquierda: su teléfono
    const cuelga = suelto(de, -1)
    const tel = [mezcla(cuelga[0] + 2, TEL[0], conTel) + 1.4 * vibra * Math.sin(s * 90), mezcla(-34, TEL[1], conTel) - 1.6 * manda]
    ponCelular(q, 'tel', { x: tel[0], y: tel[1], r: mezcla(24, -4, conTel) - 7 * jala + 8 * manda, s: 0.74, cara: 1, o: tramo(conTel, 0.02, 0.2) })
    brazoA(q, 'qi', de, -1, [mezcla(cuelga[0], tel[0] - 3, conTel), mezcla(cuelga[1], tel[1] + 9, conTel)])
    // la derecha: toca, manda, paga, toma el recibo, lo clava y dice que quedó
    let [x, y] = recargado(de, 1)
    let pose = PUNO
    const va = (p, a, b) => ([x, y] = [mezcla(x, a, p), mezcla(y, b, p)])
    if (conTel > 0 && m === 'transferencia') {
      const toca = entre(s, 0.36, 0.58, 1.0, 1.12)
      va(toca, TEL[0] + 9, TEL[1] + 6 - 3.4 * (campana(s, 0.66, 0.07) + campana(s, 0.88, 0.07)))
      va(jala, TEL[0] + 1, TEL[1] - 2)
      va(manda, TEL[0] + 27, TEL[1] - 21)
      pose = manda > 0.1 ? { ...aMedias(PALMA, manda), i: 1, r: 34 * manda } : aMedias(SENALA, toca)
    }
    if (m === 'tarjeta') {
      const saca = entre(s, 1.2, 1.46, 2.2, 2.5)
      va(saca, mezcla(-26, TEL[0] + 13, entre(s, 1.56, 1.8, 1.96, 2.2)), mezcla(-70, TEL[1] - 2, entre(s, 1.56, 1.8, 1.96, 2.2)))
      pon(q('tarjeta'), { x: x - 3, y: y - 7, r: -16 + 10 * entre(s, 1.56, 1.8, 1.96, 2.2), o: entre(s, 1.26, 1.34, 2.26, 2.36) })
    } else ve(q('tarjeta'), 0)
    if (billetes) {
      va(entre(s, 0.04, 0.24, 0.26, 0.5), de.x + 15, -34)
      va(entre(s, 0.3, 0.56, 0.6, 0.9), de.x + 22, -62)
      va(da, CRUCE[0] - 10, CRUCE[1] + 4)
    }
    const agarra = delRecibo(R, [-7, mezcla(5, 0, suave(tramo(u, 2.66, 2.92)))])
    va(entre(u, 1.16, 1.5, CLAVA + 0.08, CLAVA + 0.42), agarra[0], agarra[1])
    va(gusto * suave(tramo(u, CLAVA + 0.3, CLAVA + 0.6)), de.x + 32, -72 - 2.6 * Math.abs(Math.sin((u - CLAVA) * 5)))
    if (u > CLAVA + 0.25) pose = { ...aMedias(VA, gusto), r: 24 * gusto }
    brazoA(q, 'qd', de, 1, [x, y], pose)
    return { de, mano: [x, y] }
  }

  // ── Quien cobra ──
  function pintaPrimero(q, t, m, s, u, R) {
    const invita = m === 'transferencia' ? entre(s, 0.1, 0.35, 0.8, 1.1) : 0
    const recibe = m === 'efectivo' ? entre(s, 0.6, 0.94, 1.02, 1.3) : 0
    const cuenta = m === 'efectivo' ? entre(s, 1.02, 1.3, 2.16, 2.4) : 0
    const toca = m === 'efectivo' ? entre(s, 2.36, 2.62, 2.78, 3.05) : m === 'tarjeta' ? entre(s, 0.06, 0.3, 0.44, 0.75) : 0
    const da = entre(u, 1.12, 1.46, 1.66, 1.95)
    const gusto = entre(u, CLAVA + 0.05, CLAVA + 0.22, COLA - 0.75, COLA - 0.45)
    const atrapa = m === 'transferencia' ? golpe(s, CONFIRMA.transferencia, 0.4) : 0
    const de = dePie(
      q,
      'A',
      { x: PRIMERO - 4 * Math.max(da, recibe), piso: 8, s: 0.43, lado: -1, r: -5 * Math.max(da, recibe) - 1.6 * toca + 1.1 * Math.sin(t * 1.4 + 1), sube: 1.6 * atrapa },
      {
        ...vive(t, 1),
        gira: 2.4 * cuenta - 2 * da,
        dy: 1.4 * cuenta * Math.abs(Math.sin(s * 11)) + 1.8 * (campana(u, 2.2, 0.16) + campana(u, 2.55, 0.16)) + 1.6 * gusto * Math.abs(Math.sin((u - CLAVA) * 5 + 1)),
        mira: mirada({ x: PRIMERO, y: -38, s: 0.43 }, cuenta > 0.4 ? [PRIMERO - 10, -56] : ojos, -1),
        ...cara({ g: 0.7 - 0.3 * cuenta, abre: habla(t, invita) + 0.22 * cuenta * Math.abs(Math.sin(s * 11)) + 0.3 * gusto * campana(u, CLAVA + 0.5, 0.3), s: 0.35 * atrapa + 0.35 * golpe(u, CLAVA, 0.35) }),
        feliz: gusto,
      },
    )
    // la del lado de la mesa
    let [x, y] = recargado(de, -1)
    let pose = PUNO
    const va = (p, a, b) => ([x, y] = [mezcla(x, a, p), mezcla(y, b, p)])
    if (invita > 0) (va(invita, 27, -64 + 2 * Math.sin(t * 6)), (pose = { ...aMedias(PALMA, invita), r: -58 * invita }))
    va(recibe, CRUCE[0] + 12, CRUCE[1] + 2)
    va(cuenta, 39, -53)
    if (toca > 0) (va(toca, TAB[0] + 13, TAPA - 17 + 2.4 * campana(s, m === 'tarjeta' ? 0.38 : CONFIRMA.efectivo, 0.08)), (pose = aMedias(SENALA, toca)))
    const pinza = delRecibo(R, [8, -5])
    const jala = entre(u, 0.72, 0.98, 1.64, 1.95)
    if (u < 1) va(jala, TAB[0] + 8, -84)
    else va(jala, ...pinza)
    brazoA(q, 'Ai', de, -1, [x, y], pose)
    // la otra: recibe los billetes que va contando y dice que quedó
    const o = suelto(de, 1)
    let d = [mezcla(o[0], 60, cuenta), mezcla(o[1], -52, cuenta)]
    d = [mezcla(d[0], de.x + 32, gusto), mezcla(d[1], -73 - 2.6 * Math.abs(Math.sin((u - CLAVA) * 5 + 1)), gusto)]
    brazoA(q, 'Ad', de, 1, d, { ...aMedias(VA, gusto), r: 24 * gusto })
    return { izq: [x, y], der: d }
  }

  /** Los billetes: de su mano a la de Soma, y de una mano a la otra mientras se cuentan. */
  function pintaBilletes(q, m, s, duenoTrae, soma) {
    for (const k of [0, 1, 2]) {
      const g = q('bi' + k)
      if (m !== 'efectivo' || s < 0.3 || s > 2.42 || (!soma && s > 1)) {
        ve(g, 0)
        continue
      }
      const abre = (k - 1) * 15 * (1 - 0.5 * tramo(s, 1.0, 1.2))
      let [x, y] = s < 1 ? [duenoTrae[0] + 10, duenoTrae[1] - 5] : [soma.izq[0] - mezcla(12, 2, tramo(s, 1, 1.2)), soma.izq[1] - 6]
      x += (k - 1) * 3.2
      if (s > 1) {
        const p = suave(tramo(s, 1.34 + k * 0.24, 1.56 + k * 0.24)) // brinca a la otra mano
        const b = [soma.der[0] - 1 + (k - 1) * 1.6, soma.der[1] - 7 - k * 1.2]
        ;[x, y] = [mezcla(x, b[0], p), mezcla(y, b[1], p) - 9 * salto(p)]
      }
      pon(g, { x, y, r: abre - 6, o: tramo(s, 0.3, 0.38) * (1 - tramo(s, 2.3, 2.42)) })
    }
  }

  /** El segundo: se toma su café y no se pierde nada. */
  function pintaSegundo(q, t, u) {
    const c = t % 7.3
    const toma = entre(c, 2.2, 2.7, 3.5, 4.0)
    const brinca = golpe(u, CLAVA, 0.45)
    const gusto = entre(u, CLAVA + 0.3, CLAVA + 0.5, COLA - 0.6, COLA - 0.3)
    const de = dePie(
      q,
      'B',
      { x: SEGUNDO, piso: 6, s: 0.43, lado: -1, r: 1.3 * Math.sin(t * 1.1 + 2) + 2 * toma, sube: 2.4 * brinca },
      { ...vive(t, 3, 1 - 0.55 * campana(c, 3.1, 0.4)), gira: 4 * toma, dy: 1.6 * gusto * Math.abs(Math.sin((u - CLAVA) * 5 + 2)), mira: mirada({ x: SEGUNDO, y: -40, s: 0.43 }, ojos, -1), ...cara({ g: 0.6 + 0.3 * gusto, s: 0.6 * brinca }), feliz: gusto },
    )
    const m = [mezcla(de.x - 14, de.x - 8, toma), mezcla(-55, -76, toma) - 3 * brinca]
    pon(q('suya'), { x: m[0] - 6, y: m[1] + 4, r: 26 * toma })
    humea(q, 'suya', t + 2)
    brazoA(q, 'Bi', de, -1, m)
    brazoA(q, 'Bd', de, 1, suelto(de, 1))
  }

  /** A dónde ven todos: lo que se está moviendo. Voltean, no brincan. */
  function sigue(t, m, s, u, viaja, R) {
    let a = [0, -84] // el uno al otro
    if (viaja) a = viaja
    else if (u < 0) a = m === 'efectivo' ? [s < 1 ? -14 : 40, -58] : s > 0.2 ? TEL : a
    else if (u < 1) a = [TAB[0], -66]
    else if (u < CLAVA + 0.35) a = [R.x, Math.min(R.y, -50)]
    const p = 1 - Math.exp(-Math.abs(t - visto) * 13)
    ojos = [mezcla(ojos[0], a[0], p), mezcla(ojos[1], a[1], p)]
    visto = t
  }

  /** Suena una vez, cuando la escena cruza ese segundo. */
  const alCruzar = (s, seg, id, x) => suena && !reduced && antes < seg && s >= seg && sonido.toca(id, x)

  function paso(q, s) {
    let t = reloj.t
    let k = 0
    if (reduced) [t, k] = [ENTRA + 1, QUIETO[formas[i]]]
    else if (reloj.t < ENTRA) desde = inicio = null
    else {
      desde ??= s
      inicio ??= s
      t = ENTRA + s - desde
      k = s - inicio
      if (k >= CONFIRMA[formas[i]] + COLA) {
        hechos = Math.min(2, hechos + 1)
        if (!fija) i = (i + 1) % formas.length
        if (!i) suena = false
        ;[inicio, k, antes] = [s, 0, 0]
        alCambiar?.(formas[i])
      }
    }
    const m = formas[i]
    const u = k - CONFIRMA[m]
    calle.camara(q, t, mezcla(0.8, 1, suave(tramo(t, 0.2, 1.9))), u > CLAVA ? 1.2 * golpe(u, CLAVA, 0.3) * Math.sin(u * 70) : 0)
    const moneda = pintaMoneda(q, m, k)
    const aviso = pintaAviso(q, m, k)
    const R = pintaRecibo(q, u)
    sigue(t, m, k, u, moneda || aviso.ojo, R)
    pintaMesa(q, t, u, m === 'efectivo' ? -1 : u)
    if (dos) pintaSegundo(q, t, u)
    const soma = van.length ? pintaPrimero(q, t, m, k, u, R) : null
    const el = pintaDueno(q, t, m, k, u, R, aviso.vibra)
    pintaBilletes(q, m, k, el.mano, soma)
    // al gato le interesa la moneda; el papelito, más
    const brinca = m === 'transferencia' ? salto(rebota(tramo(k, 1.3, 1.8))) : 0
    mueveGato(q, t, { n: 'gt', x: -87, y: 15 - 13 * brinca, s: 0.86, susto: Math.max(brinca, 0.9 * golpe(u, CLAVA, 0.5)), voltea: 1 })
    alCruzar(k, m === 'transferencia' ? 1.22 : m === 'tarjeta' ? 0.42 : 0.94, 'cambia', { vol: 0.5, tono: 5 })
    alCruzar(k, CONFIRMA[m], 'anota', { vol: 0.6 })
    for (const j of [0, 1, 2, 3]) alCruzar(k, CONFIRMA[m] + 0.28 + j * 0.17, 'toque', { vol: 0.4, tono: j })
    alCruzar(k, CONFIRMA[m] + CLAVA, 'sello', { vol: 0.55 })
    antes = k
  }

  const calle = creaCalle(cont, {
    negocio,
    // la mesa con todos y, arriba, su puerta
    cuadro: () => [dos ? 230 : 196, 168, 24],
    dibuja,
    paso,
    alMontar: (q) => {
      for (const n of ['q', ...(van.length ? ['A'] : []), ...(dos ? ['B'] : [])]) manco(q, n)
    },
  })
  calle.encuadra()

  return {
    encuadra: calle.encuadra,
    /** La que se está viendo. */
    get forma() {
      return formas[i]
    },
    /** Enseña esa forma desde el principio y se queda en ella. */
    elige(m) {
      if (!formas.includes(m)) return
      ;[i, fija, suena, antes, inicio] = [formas.indexOf(m), true, true, 0, null]
      alCambiar?.(m)
    },
  }
}
