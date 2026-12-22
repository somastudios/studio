import Trazo from '../core/trazo-vivo.js'
import { sonido } from '../core/sonido.js'
import { esc } from '../app/util.js'
import { dueno } from './cortos-giro.js'
import { JUSTO, L, PALMA, PUNO, SENALA, VA, aMedias, alguien, brazo, cara, deCalle, dePie, entre, gato, hombro, joven, mano, manco, mueveGato, parado, raya, ruta, verBrazo, vive } from './local-piezas.js'
import { alex, dali } from './local-gente.js'
import { VANO, capa, capas, creaCalle, deMandil, porLaPuerta, quienAyuda } from './calle.js'

// «La llegada»: el dibujo de «Hoy no vendemos nada». Es de día en la calle de su negocio y pasa
// justo lo que está pasando: llegan los de Soma, lo saludan, el dueño voltea su letrero a «Regreso
// en 10 minutos» y se quedan a oírlo. Adentro el negocio sigue atendiendo. Es la pareja de la
// despedida (cortina.js), que acaba con otro letrero: cuándo volvemos.
//
//   0.00  llegan    Vienen por la banqueta. El dueño los ve y se le abren los ojos.
//   0.95  saludan   Uno levanta la mano; el dueño contesta.
//   2.05  mano      Se dan la mano, tres sacudidas. El otro saluda desde atrás.
//   3.12  letrero   Brinca, le pega al letrero y este gira: de «Abierto» a «Regreso en 10 minutos».
//   3.95  encarga   Le señala adentro a quien le ayuda, que contesta con el pulgar.
//   4.60  platican  Desde aquí sigue sola: el dueño cuenta, uno apunta y el otro pone atención.

const { P, T, G, tramo, mezcla, suave, frena, salto, golpe, campana, pon, ve, duerme } = Trazo

/** Hasta aquí corre con la línea de tiempo de la lámina; después sigue sola. */
export const DURA = 4.6
const LLEGA = 1.95
const PEGA = 3.31 // le da al letrero
const VUELTA = 10 // lo que dura la plática antes de repetirse
const TABLA = [-48, 2.5, 96, 29] // el letrero, medido desde el gancho
const GANCHO = [0, -VANO[1]]

/** Cómo es cada quien de Soma: su cuerpo, la tela de su camisa y la de sus mangas. */
const DE_SOMA = {
  dali: { cuerpo: dali, tela: 'ln cabello', brazos: { manga: 'ln cabello' } },
  alex: { cuerpo: alex, tela: 'ln tela', brazos: { tela: 'ln tela' } },
}
const otro = { cuerpo: joven, tela: 'ln tapa', brazos: {} }

/**
 * Monta la llegada en un <div> vacío.
 *  · `quienes` son los que presentan, uno o dos: [{ id, nombre }].
 *  · `letreros` es lo que dice cada lado: [['Abierto'], ['Regreso en', '10 minutos']].
 *  · `reloj.t` son los segundos que lleva: lo mueve la línea de tiempo hasta DURA y luego sigue solo.
 */
export function montaLlegada(cont, { giro = 'otro', familia = 'otro', icono = '', negocio = '', quienes = [], letreros = [['Abierto'], ['Regreso en', '10 minutos']], reloj = { t: 0 }, reduced = false } = {}) {
  let desde = null // el segundo del motor en que se acabó la línea de tiempo
  let t = 0
  let sono = false
  const conMandil = deMandil(familia)
  const ayuda = quienAyuda(giro, familia)
  const van = quienes.slice(0, 2).map((x) => DE_SOMA[x.id] || otro)
  const dos = van.length > 1
  const X = dos ? [23, 70] : [34]
  const M = [(-39 + X[0]) / 2, -53] // donde se dan la mano

  const pinta = (k, x) => alguien(k, deCalle(x.cuerpo, x.tela), 0.43)
  const cuerpo = (f) => (conMandil ? parado(f) : deCalle(f))

  function dibuja() {
    const C = capas({ giro, familia, icono, negocio })
    const lado = (n, lineas) =>
      G(
        n,
        lineas.length > 1
          ? `<text class="cl-chico" x="0" y="${TABLA[1] + 9.4}" font-size="7.4">${esc(lineas[0])}</text><text class="cl-letra" x="0" y="${TABLA[1] + 24.6}" font-size="18.5" data-cabe>${esc(lineas[1].toUpperCase())}</text>`
          : `<text class="cl-letra" x="0" y="${TABLA[1] + 22}" font-size="21.5" data-cabe>${esc(lineas[0].toUpperCase())}</text>`,
      )
    return (
      C.cielo + C.nube + C.lejos + C.vecinos + C.dentro +
      // el dueño y quien le ayuda, adentro
      `<svg class="s0i-capa s0i-viva" data-n="gente" data-fija><g data-z>${porLaPuerta(
        alguien('h', cuerpo(ayuda), 0.4) +
          brazo('hi') +
          G('cosa', conMandil ? T(P.circ(0, 0, 7.4, 12), { cls: 'ln papel', amp: 0.2 }) + T(P.circ(0, 0, 4.4, 9), { cls: 'ln fino tintero', amp: 0.15 }) : T(P.rect(-6.5, -9, 13, 18, 1.6), { cls: 'ln papel', amp: 0.2 }) + raya([L(-3.6, -4, 3.6, -4, 2), L(-3.6, 0, 3.6, 0, 2), L(-3.6, 4, 1.6, 4, 2)], 'ln fino tintero')) +
          brazo('hd') +
          alguien('q', cuerpo(dueno)) + brazo('qi') + brazo('qd'),
      )}</g></svg>` +
      C.fachada + C.rotulo + C.calle + C.bandera +
      // el letrero: el origen es el gancho
      capa(
        'letrero',
        G(
          'tabla',
          raya([L(0, 0, TABLA[0] + 12, TABLA[1] + 1, 3), L(0, 0, -TABLA[0] - 12, TABLA[1] + 1, 3)], 'ln', 0.2) +
            T(P.rect(...TABLA, 5), { cls: 'ln papel', amp: 0.3 }) +
            lado('ladoA', letreros[0]) + lado('ladoB', letreros[1]),
        ),
        'cl-aviso',
        false,
      ) +
      // los de Soma, en la banqueta: el segundo va detrás
      `<svg class="s0i-capa s0i-viva" data-n="visitas" data-fija><g data-z>${
        (dos
          ? pinta('B', van[1]) +
            G('tableta', T(P.rect(-10, -13.5, 20, 27, 2.6), { cls: 'ln papel', amp: 0.2 }) + T(P.circ(0, 0, 3.1, 10), { cls: 'azul', amp: 0.12 })) +
            brazo('Bd', 0.4, van[1].brazos) + brazo('Bi', 0.4, van[1].brazos)
          : '') +
        (van.length
          ? pinta('A', van[0]) +
            G('libreta', T(P.rect(-8.5, -11, 17, 21, 1.8), { cls: 'ln papel', amp: 0.2 }) + raya([L(-5.4, -6.6, 5, -6.6, 2), L(-5.4, -3, 5, -3, 2), L(-5.4, 0.6, 2, 0.6, 2)], 'ln fino tintero')) +
            brazo('Ai', 0.4, van[0].brazos) +
            G('pluma', raya([L(0, 0, 4.6, -10.5, 2)], 'ln', 0.1)) +
            brazo('Ad', 0.4, van[0].brazos)
          : '')
      }</g></svg>` +
      `<svg class="s0i-capa s0i-viva cl-frente" data-n="gatos" data-fija><g data-z>${gato('gt')}</g></svg>`
    )
  }

  /** Un brazo que se dobla como se dobla: con la mano abajo el codo sale hacia afuera, y al levantarla
   *  da la vuelta. Con la mano cerca del pecho se acorta, porque viene hacia la cámara. */
  function brazoA(q, n, de, lado, a, pose = PUNO, largo) {
    const h = hombro(de.x, de.y, de.s, de.r, lado)
    const cabe = Math.min(47 * de.s, Math.hypot(a[0] - h[0], a[1] - h[1]) * 0.6 + 4.4)
    return mano(q, n, de, lado, a, pose, lado * mezcla(-1, 1, tramo(h[1] - a[1], -3, 13)), largo || cabe)
  }
  /** Los brazos sueltos: a los lados, con el codo apenas doblado. */
  const suelto = (de, lado) => [de.x + 20 * lado, -30]

  /** En la plática, algo que pasa entre `a` y `b` de cada vuelta. */
  const enPlatica = (c, a, b, sube = 0.3) => (c < 0 ? 0 : entre(c, a, a + sube, b - sube, b))
  /** Una boca hablando: 0 cuando se calla. */
  const habla = (t, si) => si * (0.12 + 0.34 * Math.abs(Math.sin(t * 8.3)) * (0.6 + 0.4 * Math.sin(t * 3.1)))

  // ── El dueño ──
  function pintaDueno(q, t, c) {
    const ve_ = suave(tramo(t, 0.5, 0.75)) // ya los vio
    const saluda = entre(t, 1.2, 1.4, 1.85, 2.02)
    const da = entre(t, 2.02, 2.26, 2.86, 3.02)
    const toma = campana(t, 3.1, 0.1)
    const vuela = salto(tramo(t, 3.14, 3.5))
    const mira = entre(t, 3.2, 3.34, 3.86, 3.98)
    const encarga = entre(t, 3.96, 4.14, 4.5, 4.62)
    const cuenta = enPlatica(c, 0.15, 3.7) + enPlatica(c, 6.0, 9.7)
    const adentro = enPlatica(c, 2.1, 3.2)
    const oye = enPlatica(c, 3.9, 5.8)
    const rie = enPlatica(c, 5.3, 6.4)
    const de = dePie(
      q,
      'q',
      { x: -39 + 4 * da - 1.5 * encarga, piso: -1, r: 4.5 * da - 2 * encarga + 1.6 * Math.sin(t * 1.7) * tramo(t, 4.6, 5.4) + 2.4 * rie * Math.sin(t * 13), sube: 11 * vuela - 3.4 * toma },
      {
        ...vive(t, 0, 1 + 0.3 * campana(t, 0.72, 0.3)),
        gira: 3 * da + 2 * cuenta * Math.sin(t * 2.7) - 5 * mira,
        dy: 1.6 * Math.abs(campana(c, 4.5, 0.22) + campana(c, 5.05, 0.22)) + 1.4 * cuenta * Math.sin(t * 4.1),
        mira: [mezcla(0.4, 3.3, ve_) - 6.2 * encarga - 6 * adentro - 1.6 * mira, -3.2 * mira - 0.6 * vuela],
        ...cara({ g: 0.35 + 0.55 * ve_, s: 0.55 * campana(t, 0.75, 0.32) + 0.3 * vuela, abre: habla(t, cuenta) + 0.3 * saluda + 0.25 * encarga + 0.4 * rie }),
        feliz: Math.max(entre(t, 2.1, 2.2, 2.9, 3.0), entre(t, 3.55, 3.64, 3.86, 3.94), rie),
      },
    )
    const w = Math.sin(t * 14)
    // la derecha: saluda, da la mano, le pega al letrero y luego platica
    const cuelga = suelto(de, 1)
    let d = [mezcla(cuelga[0], de.x + 25 + 5 * w, saluda), mezcla(cuelga[1], -98, saluda)]
    d = [mezcla(d[0], M[0], da), mezcla(d[1], M[1] + 4 * Math.sin((t - 2.3) * 19) * entre(t, 2.26, 2.32, 2.78, 2.86), da)]
    const alza = entre(t, 3.12, 3.28, 3.36, 3.6)
    d = [mezcla(d[0], -12, alza), mezcla(d[1], GANCHO[1] + TABLA[1] + TABLA[3] + 1, alza)] // por fuera de la cara
    const plat = [de.x + 24 + 5 * Math.sin(t * 2.1), -66 - 9 * Math.sin(t * 2.9)]
    d = [0, 1].map((e) => mezcla(d[e], plat[e], cuenta * (1 - 0.5 * adentro)))
    brazoA(q, 'qd', de, 1, d, { ...aMedias(PALMA, Math.max(saluda, 0.75 * cuenta)), i: Math.max(saluda, alza, 0.75 * cuenta), r: 12 * w * saluda + 18 * cuenta }, alza > 0.05 ? JUSTO : undefined)
    // la izquierda: le señala adentro a quien le ayuda
    const s = Math.max(encarga, adentro)
    const q0 = suelto(de, -1)
    const i = [mezcla(mezcla(q0[0], de.x - 13, oye), de.x - 25, s), mezcla(mezcla(q0[1], -44, oye), -68 - 2 * Math.sin(t * 9), s)]
    brazoA(q, 'qi', de, -1, i, { ...aMedias(SENALA, s), r: -26 * s })
  }

  // ── Quien le ayuda: sigue en lo suyo, y contesta que sí ──
  function pintaAyuda(q, t, c) {
    const voltea = Math.max(entre(t, 1.1, 1.35, 2.5, 2.8), entre(t, 3.3, 3.5, 4.55, 4.75), enPlatica(c, 2.3, 3.4))
    const va = Math.max(entre(t, 4.12, 4.3, 4.62, 4.84), enPlatica(c, 2.55, 3.3, 0.18))
    const de = dePie(
      q,
      'h',
      { x: -77, piso: -1, s: 0.4, r: 1.4 * Math.sin(t * 1.3) },
      { ...vive(t, 2), gira: mezcla(4, -2, voltea), dy: 2.4 * va * salto(tramo((t * 1.6) % 1, 0, 0.8)), mira: [mezcla(0.4, 3.2, voltea), mezcla(2.6, 0, voltea)], ...cara({ g: 0.25 + 0.6 * voltea }), feliz: va },
    )
    const talla = t * 7
    const cosa = [de.x - 3, -55]
    pon(q('cosa'), { x: cosa[0], y: cosa[1], r: -8 + 4 * Math.sin(t * 2) })
    brazoA(q, 'hi', de, -1, [cosa[0] - 7, cosa[1] + 3])
    const d = [mezcla(cosa[0] + 3 + 3.2 * Math.cos(talla), de.x + 15, va), mezcla(cosa[1] + 3.2 * Math.sin(talla), -76, va)]
    brazoA(q, 'hd', de, 1, d, { ...aMedias(VA, va), r: -8 * va })
  }

  // ── Los de Soma ──
  /** Por dónde va cada quien: llegan caminando y frenan. */
  function camino(k, t) {
    const [sale, llega] = k ? [0.1, 2.16] : [0, LLEGA]
    const p = tramo(t, sale, llega)
    const lejos = X[k] + 172 + 30 * k
    const x = mezcla(lejos, X[k], p < 0.72 ? p * 1.14 : mezcla(0.8208, 1, frena((p - 0.72) / 0.28)))
    const anda = 1 - suave(tramo(p, 0.84, 1))
    return { x, f: (lejos - x) / 9.6, anda }
  }
  function pintaPrimero(q, t, c) {
    const { x, f, anda } = camino(0, t)
    const saluda = entre(t, 0.92, 1.1, 1.7, 1.9)
    const da = entre(t, 1.98, 2.22, 2.86, 3.04)
    const mira = entre(t, 3.3, 3.44, 3.98, 4.12)
    const saca = suave(tramo(t, 3.98, 4.3)) // ya con la libreta
    const escribe = enPlatica(c, 0.7, 3.9) + enPlatica(c, 6.5, 9.9)
    const pregunta = enPlatica(c, 4.0, 5.5)
    const rie = enPlatica(c, 5.35, 6.4)
    const de = dePie(
      q,
      'A',
      { x, piso: 9, s: 0.43, lado: -1, r: -3 * anda - 3.4 * da + 2.2 * rie * Math.sin(t * 12 + 1), sube: 2.2 * Math.abs(Math.sin(f)) * anda, f, a: anda },
      {
        ...vive(t, 1),
        gira: 2 * Math.sin(f) * anda - 3 * escribe + 3 * pregunta,
        dy: 1.8 * (campana(c, 1.9, 0.2) + campana(c, 3.95, 0.24) + campana(c, 8.4, 0.2)),
        // va volteado (lado −1): para él, la derecha es hacia el dueño
        mira: [3.2 - 1.8 * mira - 1.4 * escribe, -3.4 * mira + 2.7 * escribe * (0.55 + 0.45 * Math.sin(t * 0.9 + 1))],
        ...cara({ g: 0.85 - 0.45 * escribe, s: 0.45 * golpe(t, PEGA, 0.5), abre: 0.32 * saluda + habla(t, pregunta) + 0.4 * rie }),
        feliz: Math.max(entre(t, 2.12, 2.22, 2.9, 3.0), rie),
      },
    )
    const b = 7.5 * Math.sin(f) * anda
    const w = Math.sin(t * 13)
    // la que da: la del lado del dueño; luego sostiene la libreta
    const lib = [de.x - 8, -57]
    let i = [mezcla(de.x - 20 + b, M[0], da), mezcla(-23 - 0.3 * Math.abs(b), M[1] + 4 * Math.sin((t - 2.3) * 19) * entre(t, 2.26, 2.32, 2.78, 2.86), da)]
    i = [mezcla(i[0], lib[0] - 5, saca), mezcla(i[1], lib[1] + 9, saca)]
    // la que saluda; luego apunta
    const punta = [de.x + 5 + 3 * Math.sin(t * 10) * escribe, -53 + 1.3 * Math.sin(t * 21) * escribe + 2 * Math.sin(t * 1.7) * escribe]
    let d = [mezcla(de.x + 20 - b, de.x + 25 + 4 * w, saluda), mezcla(-23 - 0.3 * Math.abs(b), -99, saluda)]
    d = [mezcla(d[0], punta[0], saca), mezcla(d[1], punta[1], saca)]
    d = [mezcla(d[0], de.x + 25 + 2 * Math.sin(t * 4.2), pregunta), mezcla(d[1], -60 - 4 * Math.sin(t * 5), pregunta)]
    pon(q('libreta'), { x: lib[0], y: mezcla(-44, lib[1], saca), r: -9 + 16 * (1 - saca), o: tramo(t, 4.02, 4.12) })
    brazoA(q, 'Ai', de, -1, i)
    const m = brazoA(q, 'Ad', de, 1, d, { ...aMedias(PALMA, saluda), r: 11 * w * saluda })
    pon(q('pluma'), { x: m[0] - 4.4, y: m[1] - 3.4, r: 14 - 20 * pregunta, o: tramo(t, 4.12, 4.2) })
  }
  function pintaSegundo(q, t, c) {
    const { x, f, anda } = camino(1, t)
    const saluda = entre(t, 2.12, 2.32, 3.0, 3.2)
    const mira = entre(t, 3.34, 3.5, 4.1, 4.24)
    const oye = enPlatica(c, 4.1, 5.5)
    const lentes = enPlatica(c, 6.7, 7.7) // se acomoda los lentes
    const rie = enPlatica(c, 5.45, 6.4)
    const alCliente = enPlatica(c, 8.1, 9.5) // voltea a ver a quien mira
    const de = dePie(
      q,
      'B',
      { x, piso: 7, s: 0.43, lado: -1, r: -3 * anda + 1.4 * Math.sin(t * 1.1 + 2) + 2.2 * rie * Math.sin(t * 12 + 3), sube: 2.2 * Math.abs(Math.sin(f)) * anda, f: f + 0.7, a: anda },
      {
        ...vive(t, 3),
        gira: 2 * Math.sin(f) * anda + 2 * oye - 3 * alCliente,
        dy: 1.8 * (campana(c, 1.3, 0.2) + campana(c, 1.75, 0.2) + campana(c, 7.9, 0.2) + campana(c, 8.7, 0.2)),
        mira: [mezcla(3.1, 0, alCliente) - 1.6 * mira, -3.3 * mira + 0.3 * oye],
        ...cara({ g: 0.6 + 0.35 * alCliente, s: 0.5 * golpe(t, PEGA, 0.5), abre: 0.34 * saluda + 0.4 * rie }),
        feliz: Math.max(entre(t, 2.4, 2.5, 2.9, 3.0), rie, 0.0),
        lentes: [-1.6 * campana(c, 7.2, 0.2), 0],
      },
    )
    const w = Math.sin(t * 13 + 1)
    const b = 5 * Math.sin(f + 0.7) * anda
    // la tableta va contra el pecho
    const tab = [de.x + 5, -61 + 0.7 * Math.sin(t * 2.2) - 1.6 * Math.abs(Math.sin(f)) * anda]
    pon(q('tableta'), { x: tab[0], y: tab[1], r: 7 + de.r * 0.5 })
    brazoA(q, 'Bd', de, 1, [tab[0] + 5, tab[1] + 11])
    let i = [mezcla(de.x - 20 + b, de.x - 26 + 4 * w, saluda), mezcla(-23 - 0.3 * Math.abs(b), -97, saluda)]
    i = [mezcla(i[0], de.x - 9, lentes), mezcla(i[1], -90, lentes)]
    brazoA(q, 'Bi', de, -1, i, { ...aMedias(PALMA, saluda), i: Math.max(saluda, lentes), r: 11 * w * saluda + 30 * lentes })
  }

  // ── El letrero: gira sobre su cadena y se queda del otro lado ──
  function pintaLetrero(q, t) {
    const k = t - PEGA
    const gira = k <= 0 ? 0 : 5 * (1 - Math.exp(-k * 2.7)) // en medias vueltas
    const ya = k > 1.75
    const p = ya ? 1 : gira >= 4.94 ? 1 : gira
    const cos = ya ? 1 : Math.cos(p * Math.PI)
    const lado = ya ? 1 : Math.round(p) % 2
    pon(q('tabla'), { sx: Math.max(0.03, Math.abs(cos)), sy: 1 })
    ve(q('ladoA'), lado ? 0 : 1)
    ve(q('ladoB'), lado ? 1 : 0)
    const mece = 1.1 * Math.sin(t * 1.5) + (k > 0 ? 7 * Math.exp(-k * 1.5) * Math.sin(k * 7.4) : 0)
    calle.planta(q('letrero'), GANCHO, { r: mece })
  }

  function paso(q, s) {
    if (reduced) t = DURA + 1.4
    else if (reloj.t < DURA) {
      t = reloj.t
      desde = null
    } else t = DURA + (s - (desde ??= s))
    const c = t < DURA ? -1 : (t - DURA) % VUELTA
    // la cámara llega con ellos: empieza en la fachada entera y termina en la puerta
    calle.camara(q, t, mezcla(0.74, 1, suave(tramo(t, 0.35, 2.3))))
    pintaLetrero(q, t)
    pintaAyuda(q, t, c)
    pintaDueno(q, t, c)
    if (dos) pintaSegundo(q, t, c)
    if (van.length) pintaPrimero(q, t, c)
    mueveGato(q, t, { n: 'gt', x: -105, y: 11, s: 0.92, susto: 0.8 * golpe(t, PEGA, 0.6), voltea: suave(tramo(t, 0.8, 1.6)) })
    if (!sono && t >= PEGA && t < PEGA + 0.3 && !reduced) {
      sono = true
      sonido.toca('toc', { vol: 0.5, tono: 7 })
    }
  }

  const calle = creaCalle(cont, {
    negocio,
    // al final se ve la puerta con su rótulo
    cuadro: () => [248, 240, 24],
    dibuja,
    paso,
    alMontar: (q) => {
      for (const n of ['q', 'h', ...(van.length ? ['A'] : []), ...(dos ? ['B'] : [])]) manco(q, n)
      // el texto que no quepa en la tabla se encoge
      for (const x of cont.querySelectorAll('[data-cabe]')) {
        const ancho = x.getComputedTextLength() || 1
        const cabe = TABLA[2] - 12
        if (ancho > cabe) x.setAttribute('font-size', ((+x.getAttribute('font-size') * cabe) / ancho).toFixed(2))
      }
    },
  })
  calle.encuadra()

  return {
    encuadra: calle.encuadra,
    destruir() {
      cont.innerHTML = ''
    },
  }
}
