import Trazo from '../core/trazo-vivo.js'
import { sonido } from '../core/sonido.js'
import { VANO, capa, capas, creaCalle, deMandil, porLaPuerta, quienAyuda } from '../visita1/calle.js'
import { brazoA, habla, humea, mirada, taza } from '../visita1/calle-gente.js'
import { dueno } from '../visita1/cortos-giro.js'
import { audifonos, dona, godin } from '../visita1/local-gente.js'
import { anchoRotulo, letrero } from '../visita1/local.js'
import { L, PALMA, PUNO, SENALA, aMedias, alguien, brazo, cara, deCalle, dePie, destello, enFila, entre, gato, manco, mueveGato, parado, raya, ruta, vive } from '../visita1/local-piezas.js'

// «Su decisión»: de noche, afuera de su negocio. El rótulo está apagado y el dueño ya tiene la mano
// en la palanca. Nadie de Soma sale: la decisión es de él. Lo que elija, eso pasa:
//
//   en un solo pago  Baja la palanca de un jalón: se prende todo de golpe y llega gente.
//   con membresía    La baja de a poco. Con cada jalón se prende otro pedazo, hasta que está todo.
//   probarlo         La deja a la mitad: prende la mitad de los focos y cuelga un letrero con los días.
//   lo va a pensar   Suelta la palanca y se sienta en su silla, con su café y el gato, bajo el foco de la entrada.
//
// `u` son los segundos desde que eligió, y `v`, desde que el rótulo quedó prendido.

const { P, T, D, G, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, sacude, pon, ve, forma, duerme, capsula } = Trazo

/** Lo que entra con la línea de tiempo de la lámina; después sigue sola. */
export const ENTRA = 1.1
const JALA = { contado: [0.5], mensual: [0.5, 0.86, 1.2, 1.52], prueba: [0.56], pensar: [] } // cuándo pega la palanca
const SUBE = 0.2 // lo que tarda la chispa en llegar al rótulo
const PRENDIDO = { contado: 1.06, mensual: 1.84, prueba: 1.4, pensar: 99 }
const QUIETO = 5.2 // el instante que se enseña sin movimiento

const [DUENO, SILLA, GATO] = [62, 17, 108] // dónde está parado, dónde se sienta y dónde lo ve el gato
const EJE = [107.5, -73] // la palanca: de dónde gira y qué tan larga es
const LARGO = 15
const ALTO = 22 // lo que baja al sentarse
const PASO = 0.122 // la zancada por unidad que avanza: con esta los pies no patinan
const [vw, vh] = VANO
const m = vw / 2

// ═══════════════ Las cosas ═══════════════

/** La caja de la luz, en el muro. La palanca se dibuja en cada cuadro. */
const cajaDeLuz = () =>
  T(P.rect(EJE[0] - 8.6, EJE[1] - 21, 17.2, 41, 2.4), { cls: 'ln tapa', amp: 0.2 }) +
  T(P.rect(EJE[0] - 2.4, EJE[1] - 16.5, 4.8, 32, 2.2), { cls: 'ln fino', amp: 0.12 }) +
  T([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => P.circ(EJE[0] + a * 6, EJE[1] - 0.5 + b * 17.6, 0.7, 6)), { cls: 'lleno', amp: 0.05 })
const palanca = () => T(D([[0, 0], [1, 1], [2, 2]], false), { cls: 'ln gordo', amp: 0.1, n: 'vara' }) + G('perilla', T(P.circ(0, 0, 5, 12), { cls: 'azul', amp: 0.12 }))

/** La silla blanca de plástico que hay en todas las banquetas: el origen es el piso. */
const silla = () =>
  G(
    'silla',
    T(P.suave([[-24, -22], [-30, -42], [-25, -60], [0, -65], [25, -60], [30, -42], [24, -22]], true), { cls: 'ln tapa', amp: 0.2 }) +
      raya([-22, -16, 16, 22].map((x) => L(x, -56, x, -28, 3)), 'ln fino', 0.1) +
      T([P.poli([[-25, -28], [-20, -28], [-22, 0], [-27, 0]], true), P.poli([[25, -28], [20, -28], [22, 0], [27, 0]], true)], { cls: 'ln tapa', amp: 0.15 }) +
      T([P.rect(-32, -35, 10, 5.4, 2.6), P.rect(22, -35, 10, 5.4, 2.6)], { cls: 'ln tapa', amp: 0.12 }) +
      T(P.rect(-26, -23, 52, 6, 2.6), { cls: 'ln tapa', amp: 0.15 }),
  )

/** El foco de la entrada: el origen es el marco de la puerta. */
const foquito = () =>
  G(
    'foquito',
    T(P.poli([[-5, 24], [5, 24], [50, vh + 8], [-50, vh + 8]], true), { cls: 'cl-haz', amp: 0, n: 'conito' }) +
      raya([L(0, 0, 0, 13, 3)], 'ln fino', 0.15) +
      T(P.rect(-2.4, 12, 4.8, 4.4, 1), { cls: 'ln tapa', amp: 0.1 }) +
      G('bombilla', T(P.circ(0, 21, 5, 12), { cls: 'lleno', amp: 0.12 }) + raya([200, 235, 305, 340, 0, 180].map((g) => ((c, i) => L(c * 8.5, 21 - i * 8.5, c * 12.5, 21 - i * 12.5, 2))(Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180))), 'ln fino', 0.15)),
  )

/** El letrero de los días de prueba: el origen es de donde cuelga. */
const PLACA = [-37, 9, 74, 45]
const placa = (dias) =>
  raya([L(-26, 0, -28, 10, 2), L(26, 0, 28, 10, 2)], 'ln', 0.12) +
  T(P.rect(PLACA[0] + 3, PLACA[1] + 4, PLACA[2], PLACA[3], 6), { cls: 'cl-sombra', amp: 0.2 }) +
  T(P.rect(...PLACA, 6), { cls: 'cl-azul', amp: 0.25 }) +
  T(P.rect(PLACA[0] + 3.4, PLACA[1] + 3.4, PLACA[2] - 6.8, PLACA[3] - 6.8, 4), { cls: 'cl-orilla', amp: 0.2 }) +
  `<text class="cl-chico" x="0" y="${PLACA[1] + 13.8}" font-size="8.6">A prueba</text>` +
  `<text class="cl-letra" x="0" y="${PLACA[1] + 37.4}" font-size="${dias > 99 ? 20 : 23}">${dias} ${dias === 1 ? 'DÍA' : 'DÍAS'}</text>`

/** Un punto a lo largo de una línea quebrada, de 0 a 1. */
function enLinea(pts, p) {
  const tramos = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]))
  let d = p * tramos.reduce((a, b) => a + b, 0)
  let i = 0
  while (i < tramos.length - 1 && d > tramos[i]) d -= tramos[i++]
  return [0, 1].map((j) => mezcla(pts[i][j], pts[i + 1][j], d / tramos[i]))
}
/** Un foco que apenas prende: parpadea dos veces y se queda. */
const titila = (k) => (k < 0 ? 0 : k < 0.05 ? 1 : k < 0.11 ? 0.25 : k < 0.17 ? 0.9 : k < 0.21 ? 0.5 : 1)
/** Una capa entera: lo que no se ve no se dibuja. */
const luce = (el, o) => {
  const v = Math.round(o * 20) / 20
  if (el._luce === v) return
  el._luce = v
  el.style.display = v ? '' : 'none'
  el.style.opacity = v
}
const nivel = (el, o) => {
  const v = (Math.round(o * 20) / 20).toFixed(2)
  if (el._o !== v) el.setAttribute('fill-opacity', (el._o = v))
}

/**
 * Monta la escena en un <div> vacío.
 *  · `elegida` es lo que ya había dicho, si había dicho algo: la escena abre con eso resuelto.
 *  · `dias` son los de prueba, para el letrero.
 *  · `reloj.t` son los segundos que lleva: lo mueve la línea de tiempo hasta ENTRA y luego sigue solo.
 */
export function montaDecision(cont, { giro = 'otro', familia = 'otro', icono = '', negocio = '', dias = 7, elegida = '', reloj = { t: 0 }, reduced = false } = {}) {
  let est = elegida
  let en = -60 // en qué segundo eligió
  let espera = null // lo que acaba de elegir, mientras se va la luz
  let corte = -9 // cuándo se fue la luz
  let desde = null
  let t = 0
  let antes = 99
  let ojos = [0, -186]
  let visto = 0
  let letras = []
  let focos = []
  const ayuda = quienAyuda(giro)
  const conMandil = deMandil(familia)
  const [una, otro] = [dona, audifonos].map((x) => (x === ayuda ? godin : x))
  const k0 = Math.min(0.84, (118 * 2 - 16) / anchoRotulo(negocio))
  // el cable: de la caja al rótulo
  const CABLE = [[EJE[0] + 3, EJE[1] - 21], [EJE[0] + 5.6, EJE[1] - 29], [EJE[0] + 5.6, -181], [EJE[0] + 1, -186], [(anchoRotulo(negocio) * k0) / 2, -186]]

  function dibuja() {
    const C = capas({ giro, familia, icono, negocio })
    return (
      '<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="de-halo"><stop offset="0" stop-color="rgb(239 236 228)" stop-opacity=".5"/><stop offset=".45" stop-color="rgb(239 236 228)" stop-opacity=".16"/><stop offset="1" stop-color="rgb(239 236 228)" stop-opacity="0"/></radialGradient></defs></svg>' +
      C.cielo + C.nube + C.lejos + C.vecinos + C.dentro +
      // quien le ayuda, adentro; y encima, lo oscuro
      `<svg class="s0i-capa s0i-viva" data-n="adentro" data-fija><g data-z>${porLaPuerta(alguien('h', conMandil ? parado(ayuda) : deCalle(ayuda)) + brazo('hb') + brazo('hc'))}</g></svg>` +
      capa('penumbra', T(P.rect(-m, -vh, vw, vh, 0), { cls: 'de-penumbra', amp: 0 })) +
      C.fachada +
      capa('brillo', '<ellipse cx="0" cy="-170" rx="215" ry="128" fill="url(#de-halo)"/>') +
      capa('rotulo', `<g data-n="rot">${G('focosA', '') + G('focosB', '') + letrero(negocio, false, true)}</g>`, 'cl-fachada') +
      C.calle +
      capa('haz', T(P.poli([[-m, 0], [m, 0], [m + 26, 15], [-m - 26, 15]], true), { cls: 'cl-haz', amp: 0 }), 'cl-calle') +
      C.bandera +
      `<svg class="s0i-capa s0i-viva" data-n="gente" data-fija><g data-z>${
        raya([P.poli(CABLE)], 'ln', 0.12) +
        cajaDeLuz() +
        palanca() +
        G('chis', destello('chi', 7, 17, 8)) +
        G('pulso', T(P.circ(0, 0, 4.4, 10), { cls: 'azul', amp: 0.2 })) +
        alguien('w', deCalle(otro), 0.43) + brazo('wi') + brazo('wd') +
        alguien('u', enFila(una), 0.43) +
        foquito() +
        silla() +
        alguien('q', (conMandil ? parado : deCalle)(dueno), 0.43) +
        gato('gt') +
        taza('caf') +
        brazo('qi') + brazo('qd')
      }</g></svg>` +
      capa('placa', placa(dias), 'cl-cartel', false) +
      '<svg class="s0i-todo" data-n="apagon"><rect class="de-penumbra" width="100%" height="100%"/></svg>'
    )
  }

  // ── La luz ──

  /** En qué segundo le toca prender a lo que está a esa distancia del cable: 0 junto, 1 del otro lado. */
  function leToca(d) {
    if (est === 'mensual') return ((k) => JALA.mensual[k] + SUBE + 0.1 * (d * 4 - k))(Math.min(3, Math.floor(d * 4)))
    return JALA[est][0] + SUBE + (est === 'prueba' ? 0.5 : 0.3) * d
  }
  const hay = () => !!est && est !== 'pensar'
  function pintaLuz(q, t, u, v) {
    const vuelta = Math.floor(t * 2.4)
    focos.forEach(({ el, d, i }) => {
      let o = 0.16
      if (hay()) {
        const k = titila(u - leToca(d))
        // con todo prendido corren; a prueba, solo la mitad
        if (est === 'prueba') o = i % 2 ? 0.16 : Math.max(0.16, k)
        else o = Math.max(0.16, k * (v > 0.25 && (i + vuelta) % 2 ? 0.3 : 1))
      }
      nivel(el, o)
    })
    // apagado, de vez en cuando una letra quiere prender
    const turno = Math.floor(t / 3.4)
    const intento = t % 3.4
    letras.forEach(({ el, d }, i) => {
      let o = 0.07
      if (hay()) o = Math.max(o, titila(u - leToca(d)) * (est === 'prueba' ? 0.8 : 1))
      else if (!est && i === (turno * 5 + 1) % letras.length && intento > 2 && intento < 2.42) o = Math.sin(intento * 70) > 0.1 ? 0.62 : 0.12
      nivel(el, o)
    })
    const fuerza = hay() ? titila(v + 0.12) * (est === 'prueba' ? 0.5 : 1) : 0
    luce(q('penumbra'), 1 - fuerza * (est === 'prueba' ? 1.3 : 1))
    luce(q('haz'), fuerza)
    luce(q('brillo'), hay() ? (est === 'mensual' ? JALA.mensual.filter((s) => u > s + SUBE).length / 4 : fuerza) : 0)
  }
  /** La palanca: cuánto ha girado, y dónde queda la perilla. De frente no gira: viene hacia la cámara. */
  function giroPalanca(u) {
    if (!hay()) return 0
    const veces = JALA[est]
    const llega = est === 'prueba' ? Math.PI / 2 : Math.PI
    const toma = -0.24 * entre(u, 0.06, veces[0] - 0.2, veces[0] - 0.14, veces[0] - 0.08)
    return toma + veces.reduce((a, s) => a + (llega / veces.length) * (acelera(tramo(u, s - 0.14, s)) - 0.07 * golpe(u, s, 0.24) * Math.cos((u - s) * 46)), 0)
  }
  function pintaPalanca(q, u) {
    const g = giroPalanca(u)
    const y = EJE[1] - LARGO * Math.cos(g)
    const cerca = 1 + 0.34 * Math.max(0, Math.sin(g))
    forma(q('vara'), [[EJE[0], EJE[1]], [EJE[0], (EJE[1] + y) / 2], [EJE[0], y]])
    pon(q('perilla'), { x: EJE[0], y, sx: cerca })
    // chispa donde pega, y el pulso azul que sube por el cable
    const s = hay() ? [...JALA[est]].reverse().find((x) => u >= x) : undefined
    const k = s === undefined ? 9 : u - s
    pon(q('chis'), { x: EJE[0], y: EJE[1] + 15, sx: 0.7 + 0.5 * frena(tramo(k, 0, 0.24)), o: k < 0.26 ? 1 - k / 0.26 : 0 })
    const p = tramo(k, 0.02, SUBE)
    const [x, py] = enLinea(CABLE, p)
    pon(q('pulso'), { x, y: py, sx: 1 + 0.3 * salto(p), o: p > 0 && p < 1 ? 1 : 0 })
    return [EJE[0] - 2, y + 13 * Math.cos(g)] // de donde se toma: la vara, para que la perilla se vea
  }

  // ── El dueño ──
  const suelto = (de, lado) => [de.x + 19.5 * lado, de.y + 17]
  function pintaDueno(q, t, u, v, perilla) {
    const c = t % 6.8
    const nada = est ? 1 - tramo(u, 0, 0.22) : 1 // todavía no dice nada
    const piensa = nada * entre(c, 1.2, 1.6, 3.9, 4.4)
    const veces = JALA[est] || []
    const jala = veces.reduce((a, s) => Math.max(a, entre(u, s - 0.14, s, s + 0.08, s + 0.3)), 0)
    const toma = veces.reduce((a, s) => Math.max(a, entre(u, s - 0.4, s - 0.2, s - 0.14, s - 0.06)), 0)
    const suelta = est ? suave(est === 'pensar' ? tramo(u, 0.08, 0.32) : tramo(u, veces.at(-1) + 0.16, veces.at(-1) + 0.4)) : 0
    const arriba = est === 'contado' || est === 'mensual' ? entre(v, -0.02, 0.2, 1.7, 2.1) : 0
    const saluda = est === 'prueba' ? 0 : hay() ? entre(v, 2.5, 2.8, 4.1, 4.5) : 0
    const aVer = est === 'prueba' ? entre(v, 0.1, 0.45, 2.3, 2.7) : 0
    // «lo voy a pensar»: camina a la silla y se sienta
    const va = est === 'pensar' ? suave(tramo(u, 0.42, 1.12)) : 0
    const sienta = est === 'pensar' ? suave(tramo(u, 1.14, 1.32)) : 0
    const plop = est === 'pensar' && u > 1.32 ? 1.8 * Math.exp(-(u - 1.32) * 9) * Math.cos((u - 1.32) * 30) : 0
    const x = mezcla(DUENO, SILLA, va) + 1.5 * jala - 1.5 * toma
    const w = est === 'pensar' ? (u - 3.4) % 7 : 0
    const trago = u > 3.4 ? entre(w, 1.2, 1.7, 2.5, 3) : 0
    const gusto = Math.max(arriba, saluda, est === 'prueba' ? entre(v, 2.4, 2.6, 4, 4.3) : 0, est === 'pensar' ? entre(w, 2.7, 2.9, 3.9, 4.2) * (u > 3.4 ? 1 : 0) : 0)
    const de = dePie(
      q,
      'q',
      {
        x,
        piso: 8,
        s: 0.43,
        r: 5.5 * jala - 3.5 * toma + 2.2 * Math.sin(v * 9) * arriba - 2.5 * aVer + 1.1 * Math.sin(t * 1.5) * (1 - 0.6 * sienta) + 2 * trago,
        sube: 1.6 * toma - 2.4 * jala + 5 * arriba * Math.abs(Math.sin(v * 7.5)) - ALTO * sienta - plop,
        f: x * PASO,
        a: est === 'pensar' ? 0.8 * entre(u, 0.4, 0.5, 1.02, 1.12) : 0,
      },
      {
        ...vive(t, 0),
        gira: 3 * piensa - 4 * aVer + 3 * trago - 2 * jala,
        dy: 2 * entre(c, 4.9, 5.05, 5.1, 5.3) * nada + 1.6 * gusto * Math.abs(Math.sin(t * 5)),
        mira: mirada({ x, y: -38 + ALTO * sienta, s: 0.43 }, ojos),
        ...cara({ g: mezcla(0.35, 0.95, Math.max(gusto, tramo(v, 0, 0.2))), s: 0.5 * golpe(v, -0.02, 0.4), e: 0.25 * jala, abre: 0.4 * arriba + habla(t, saluda * 0.7) }),
        feliz: Math.max(gusto * (v > 0.5 || est === 'pensar' ? 1 : 0), 0.9 * jala * (est === 'contado' ? 1 : 0)),
      },
    )
    if (sienta > 0.01) {
      // sentado, las piernas vienen hacia la cámara: se ven cortas y un poco abiertas
      const baja = (ALTO * sienta + plop) / 0.43
      for (const i of [0, 1]) {
        const pie = [134 + 32 * i + (i ? 9 : -9) * sienta, 314 - baja]
        forma(q('ql' + i), capsula([134 + 32 * i, 208], pie, 21))
        pon(q('qz' + i), { x: pie[0] + (i ? 4 : -4) * sienta + 5 * (1 - sienta), y: pie[1] + 8 })
      }
    }

    // la derecha, en la palanca; luego celebra, o acaricia al gato
    let d = [mezcla(perilla[0], suelto(de, 1)[0], suelta), mezcla(perilla[1], suelto(de, 1)[1], suelta)]
    d[1] -= 1.2 * nada * Math.abs(Math.sin(t * 9)) * entre(c, 5.4, 5.5, 6.1, 6.3) // tamborilea: ¿le damos?
    const hacia = (de0, p, a, b) => [mezcla(de0[0], a, p), mezcla(de0[1], b, p)]
    d = hacia(d, arriba, de.x + 27 + 2 * Math.sin(v * 17), -113 - 3 * Math.cos(v * 15))
    if (sienta) d = hacia(d, sienta, SILLA + 27, -27)
    const mima = u > 3.4 && est === 'pensar' ? entre(w, 4.2, 4.6, 6.4, 6.8) : est === 'pensar' ? entre(u, 2.6, 2.8, 3.1, 3.4) : 0
    if (mima) d = hacia(d, mima, SILLA + 13 + 1.5 * Math.sin(t * 3.4), -33 - 2.6 * Math.sin(t * 3.4))
    brazoA(q, 'qd', de, 1, d, arriba > 0.05 ? aMedias(PALMA, arriba) : mima ? { ...aMedias(PALMA, 0.6 * mima), r: 24 * mima } : PUNO)

    // la izquierda: en la barba mientras lo piensa; luego celebra, saluda o trae el café
    let i = suelto(de, -1)
    const barba = Math.max(piensa, aVer)
    i = hacia(i, barba, de.x - 9, -68 + 0.6 * Math.sin(t * 6))
    i = hacia(i, arriba, de.x - 27 - 2 * Math.sin(v * 17 + 1), -113 - 3 * Math.cos(v * 15 + 1))
    i = hacia(i, saluda, de.x - 27 + 4.5 * Math.sin(t * 13), -101)
    const cafe = est === 'pensar' ? suave(tramo(u, 1.5, 1.8)) : 0
    if (cafe) i = hacia(i, cafe, mezcla(de.x - 27, de.x - 9, trago), mezcla(-33, -51, trago))
    brazoA(q, 'qi', de, -1, i, arriba + saluda > 0.05 ? { ...aMedias(PALMA, Math.max(arriba, saluda)), r: 14 * saluda * Math.sin(t * 13) } : PUNO)
    pon(q('caf'), { x: i[0] - 6, y: i[1] + 4, r: 26 * trago, sx: rebota(tramo(u, 1.5, 1.74)), o: cafe > 0.02 ? 1 : 0 })
    if (cafe) humea(q, 'caf', t)
    return de
  }

  // ── La gente que llega ──
  function pintaAyuda(q, t, v) {
    const si = v > 0.25
    duerme(q('adentro'), !si)
    if (!si) return
    const llega = frena(tramo(v, 0.3, 1.1))
    const c = v > 5 ? (v - 5) % 6 : 9
    const saluda = Math.max(entre(v, 1, 1.25, 3.4, 3.8), entre(c, 1, 1.3, 2.6, 3))
    const x = mezcla(-124, est === 'prueba' ? 12 : -14, llega)
    const de = dePie(q, 'h', { x, piso: -1, s: 0.42, r: 1.6 * Math.sin(t * 1.7 + 1), f: llega * 14, a: 0.9 * (1 - tramo(v, 0.9, 1.1)) }, { ...vive(t, 1), mira: mirada({ x, y: -46, s: 0.42 }, v > 1.6 && v < 5 ? [-90, -80] : [30, -84]), ...cara({ g: 0.9, abre: habla(t, saluda) }), feliz: saluda * (v > 2 ? 1 : 0) })
    brazoA(q, 'hb', de, -1, [mezcla(suelto(de, -1)[0], x - 27 + 5 * Math.sin(t * 11), saluda), mezcla(suelto(de, -1)[1], -104, saluda)], { ...aMedias(PALMA, saluda), r: 12 * saluda * Math.sin(t * 11) })
    brazoA(q, 'hc', de, 1, suelto(de, 1))
  }
  /** Van pasando, ven el rótulo prendido y se acercan. */
  function pintaGente(q, t, v) {
    const vienen = est === 'prueba' ? 1 : 2
    for (const [i, k, sale, hasta] of [[0, 'u', 0.5, est === 'prueba' ? -109 : -66], [1, 'w', 0.95, -106]]) {
      const s = v - sale - (est === 'prueba' ? 0.7 : 0)
      const si = i < vienen && s > 0
      if (q(k + 'W')._si !== si) {
        q(k + 'W')._si = si
        duerme(q(k + 'W'), !si)
        if (i) for (const b of ['wia', 'wim', 'wda', 'wdm']) duerme(q(b), !si)
      }
      if (!si) continue
      const anda = 2.1
      const p = 1 - (1 - tramo(s, 0, anda)) ** 1.5
      const x = mezcla(-250, hasta, p)
      const mirando = entre(s, anda - 0.7, anda - 0.4, anda + 1.3, anda + 1.7) // al rótulo
      const platica = s > anda + 1.6 ? 0.5 + 0.5 * Math.sin(t * 0.9 + i * 3.1) : 0
      const paso = 1 - tramo(s, anda - 0.35, anda)
      const de = dePie(q, k, { x, piso: 9 - i, s: 0.43, r: 2.5 * (1 - p) + 1.2 * Math.sin(t * 1.3 + i * 2), f: x * PASO, a: paso }, { ...vive(t, 2 + i), gira: -5 * mirando, mira: mirando > 0.3 ? [mezcla(1.5, 2.6, i), -3] : mirada({ x, y: -38, s: 0.43 }, i ? [-60, -84] : s > anda + 1.6 && Math.sin(t * 0.7) > 0 ? [-106, -84] : [0, -84]), ...cara({ g: 0.75, s: 0.55 * mirando, abre: habla(t + i * 2, platica > 0.55 ? 0.8 : 0) }), feliz: entre(s, anda + 1.4, anda + 1.6, anda + 2.6, anda + 3) })
      if (i) {
        const senala = entre(s, anda - 0.4, anda - 0.1, anda + 1.1, anda + 1.4)
        brazoA(q, 'wd', de, 1, [mezcla(suelto(de, 1)[0], x + 33, senala), mezcla(suelto(de, 1)[1], -92, senala)], aMedias(SENALA, senala))
        brazoA(q, 'wi', de, -1, [suelto(de, -1)[0] + 6 * Math.sin(x * PASO) * paso, suelto(de, -1)[1]])
      }
    }
  }

  function pintaGato(q, t, u, v) {
    const susto = hay() ? golpe(v, 0, 0.9) : 0
    let [x, y] = [GATO, 11 - 20 * (hay() ? salto(tramo(v, 0.02, 0.44)) : 0)]
    if (est === 'pensar') {
      // de dos brincos, a sus piernas
      const [a, b] = [tramo(u, 1.75, 2.12), tramo(u, 2.24, 2.62)]
      x = mezcla(mezcla(GATO, 58, a), SILLA - 1, b)
      y = mezcla(11, -15, frena(b)) - 20 * salto(a) - 18 * salto(b)
    }
    mueveGato(q, t, { n: 'gt', x, y, s: 0.86, susto, voltea: est === 'pensar' && u > 2.7 ? 0.2 : 1 })
  }
  function pintaSilla(q, t, u) {
    const si = est === 'pensar' && u > 0.3
    ve(q('silla'), si ? 1 : 0)
    ve(q('foquito'), si ? 1 : 0)
    if (!si) return
    // el foco baja de su cable, rebota y prende encima de él
    const baja = u - 0.3
    pon(q('foquito'), { x: SILLA, y: -vh, sy: mezcla(0.1, 1, rebota(tramo(baja, 0, 0.3))), r: 5 * Math.exp(-baja * 1.3) * Math.sin(baja * 5) + 0.7 * Math.sin(t * 1.1) })
    ve(q('conito'), titila(baja - 0.42) * 0.8)
    pon(q('bombilla'), { ox: 0, oy: 21, sx: 0.94 + 0.06 * Math.sin(t * 2.4), o: mezcla(0.3, 1, titila(baja - 0.42)) })
    const cae = tramo(u, 0.3, 0.52)
    const bote = u > 0.52 ? 9 * Math.exp(-(u - 0.52) * 9) * Math.abs(Math.sin((u - 0.52) * 13)) : 0
    const peso = u > 1.32 ? 0.05 * Math.exp(-(u - 1.32) * 8) * Math.cos((u - 1.32) * 30) : 0
    pon(q('silla'), { x: SILLA, y: 9 - 190 * (1 - acelera(cae)) - bote, r: 5 * bote * 0.1 * Math.sin(u * 20), sx: 1 + peso, sy: 1 - 2 * peso - 0.1 * golpe(u, 0.52, 0.16) })
  }

  /** A dónde ve el dueño. Voltea, no brinca. */
  function sigue(t, u, v) {
    const c = t % 6.8
    let a = c < 4.5 ? [0, -200] : calle.vertical() ? [20, 40] : [-190, -80] // el rótulo, y luego lo que va a elegir
    if (est === 'pensar') a = u < 1.1 ? [SILLA, -30] : u < 3 ? [60, -20] : (u - 3.4) % 14 < 7 ? [170, -260] : [SILLA + 6, -20]
    else if (est) a = u < JALA[est].at(-1) ? [EJE[0], -80] : v < 2.1 ? [0, -200] : v < 5 ? [-86, -84] : Math.sin(t * 0.6) > 0 ? [-60, -84] : [0, -200]
    const p = reduced ? 1 : 1 - Math.exp(-Math.abs(t - visto) * 12)
    ojos = [mezcla(ojos[0], a[0], p), mezcla(ojos[1], a[1], p)]
    visto = t
  }

  /** Suena una vez, cuando la escena cruza ese segundo. */
  const alCruzar = (u, seg, id, x) => !reduced && antes < seg && u >= seg && sonido.toca(id, x)
  function suena(u) {
    if (!est) return
    const suben = JALA[est]
    suben.forEach((s, i) => alCruzar(u, s, 'golpe', { vol: est === 'contado' ? 0.7 : 0.4, tono: i * 2 }))
    if (hay()) {
      alCruzar(u, suben.at(-1) + SUBE, 'luz')
      if (est !== 'prueba') alCruzar(u, PRENDIDO[est] + 0.1, 'logo', { vol: 0.8 })
      else alCruzar(u, PRENDIDO.prueba + 0.5, 'anota', { vol: 0.7 })
    } else {
      alCruzar(u, 0.52, 'golpe', { vol: 0.35, tono: 5 })
      alCruzar(u, 1.32, 'toque', { vol: 0.6 })
    }
    antes = u
  }

  function paso(q, s) {
    if (reduced) t = 1.9
    else if (reloj.t < ENTRA) {
      t = reloj.t
      desde = null
    } else t = ENTRA + s - (desde ??= s)
    // cambió de opinión: se va la luz un momento y, al volver, empieza lo nuevo
    if (espera && (reduced || t > corte + 0.16)) {
      est = espera
      en = t + 0.14
      antes = -1
      espera = null
    }
    const u = !est ? -1 : reduced ? QUIETO : t - en
    const v = est ? u - PRENDIDO[est] : -1
    const pega = est ? JALA[est].reduce((a, x) => a + sacude(u, x, est === 'contado' ? 2.6 : 1, 0.24), 0) : 0
    calle.camara(q, t, mezcla(1.16, 1, suave(tramo(t, 0.1, 1.7))), pega)
    luce(q('apagon'), entre(t, corte, corte + 0.13, corte + 0.2, corte + 0.4))
    pintaLuz(q, t, u, v)
    const perilla = pintaPalanca(q, u)
    sigue(t, u, v)
    pintaSilla(q, t, u)
    pintaDueno(q, t, u, v, perilla)
    pintaAyuda(q, t, v)
    pintaGente(q, t, v)
    pintaGato(q, t, u, v)
    // el letrero de los días cae y se queda meciendo
    const k = est === 'prueba' ? v - 0.5 : -1
    luce(q('placa'), k >= 0 ? 1 : 0)
    if (k >= 0) calle.planta(q('placa'), [-49, -133], { s: mezcla(0.3, 1, rebota(tramo(k, 0, 0.24))), r: 19 * Math.exp(-k * 1.1) * Math.cos(k * 6.2) + 1.1 * Math.sin(t * 1.3) })
    suena(u)
  }

  const calle = creaCalle(cont, {
    negocio,
    // del piso al rótulo, con la gente que llega
    cuadro: () => [296, 250, 20],
    dibuja,
    paso,
    alMontar: (q) => {
      for (const n of ['q', 'h', 'u', 'w']) manco(q, n)
      const mide = anchoRotulo(negocio)
      focos = [...cont.querySelectorAll('[data-foco]')].map((el, i) => ({ el, i: (i >> 1) + (i % 2), d: 1 - Number(el.dataset.foco) }))
      letras = [...cont.querySelectorAll('[data-letra]')].map((el, i, todas) => ({ el, d: 1 - (i + 0.5) / todas.length, mide }))
    },
  })
  calle.encuadra()

  return {
    encuadra: calle.encuadra,
    get elegida() {
      return espera || est
    },
    elige(id) {
      if (id === (espera || est)) return
      if (est) [espera, corte] = [id, espera ? corte : t]
      else [est, en, antes] = [id, t, -1]
      if (reduced) calle.encuadra()
    },
  }
}
