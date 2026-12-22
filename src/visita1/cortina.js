import Trazo from '../core/trazo-vivo.js'
import { diasPara, esc, fecha } from '../app/util.js'
import { icoNicho } from '../icons/render.js'
import { sonido } from '../core/sonido.js'
import { actua } from './reparto-trazo.js'
import { barbero, doctora, dueno, recepcionista, tendera } from './cortos-giro.js'
import { barista, cantinero, coletas, taquero } from './local-gente.js'
import { L, PALMA, PUNO, TALLE, aMedias, alguien, aparato, bola, brazo, busto, cara, cocinero, deCalle, deCuerpo, dePie, destello, ensena, entre, gato, mano, manco, mesero, mueveGato, parado, pierna, raya, ruta, tubo, verBrazo, vive } from './local-piezas.js'
import { P_CERRO, cerro, cuadra, empedrado } from './pueblo.js'
import { anchoRotulo, letrero } from './local.js'

// «La cortina»: la despedida. El negocio de quien nos recibió, de noche, a punto de cerrar.
//
//   0.00  abierto   La luz prendida. El dueño (el mismo de la intro) y su gente dicen adiós.
//   1.20  baja      El punto jala la cortina y les tapa la cara. El dueño se agacha y se asoma.
//   2.10            Otro tirón, otra vez tapado: se acuesta en el piso con tal de seguir saludando.
//   3.07  cierra    El último: la cortina pega en el piso, polvo, se acaba la luz y el gato brinca.
//   3.47  clavo     El punto rebota y se clava al centro. El aro se cierra alrededor: es el logo.
//   3.60  letrero   Del clavo cae un letrero azul y se queda meciendo: cuándo volvemos.
//   4.30  descansa  Arriba se prende una ventana. El dueño ya está en su casa, con su café.
//
// Después se queda viva sin pesar: el letrero se mece, el gato le pega de vez en cuando, el dueño
// da un trago. Si tocan el letrero, se mece más.
//
// Va por capas, como la intro: lo quieto se dibuja una vez. Mientras está abierto se redibujan los
// dos que saludan; cerrada la cortina, solo el gato y la ventana.

const { P, D, T, G, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, sacude, monta, pon, ve, forma, traza, duerme, grados } = Trazo

// ── Medidas, con el piso en y = 0 y la puerta al centro ──
const VANO = [190, 146]
const MURO = 118 // de la mitad a la orilla
const TECHO = -298
const CUADRO = [268, 322] // lo que siempre tiene que caber
const CLAVO = [0, -122]
const ARO = 13 // el radio del aro alrededor del clavo
const TABLA = [-78, 17, 156, 88] // el letrero, medido desde el clavo
const VENTANA = [31, -284, 50, 62]

// ── Los tiempos ──
const TIRONES = [[1.2, 1.38, -124, -90], [2.1, 2.27, -90, -50], [2.95, 3.07, -50, 0]]
const CIERRA = 3.07
const CLAVA = 3.47
const CAE = 3.6
const PRENDE = 4.3
const CANTA = PRENDE - 0.556 // la última de sus tres notas cae cuando se prende la ventana
/** Hasta aquí corre con la línea de tiempo de la lámina; después sigue sola. */
export const DURA = 6.4

/** Quién ayuda en cada giro (o en cada familia de giros). */
const AYUDA = { restaurante: mesero, bar: cantinero, cafeteria: barista, taqueria: taquero, comida: cocinero, tiendas: tendera, cuidado: barbero, salud: doctora, estancia: recepcionista, otro: coletas }

/** «a las 10 am», «a la 1 pm», «a las 4:30 pm» */
export const aLas = (d) => {
  const [h, m] = [d.getHours(), d.getMinutes()]
  const doce = h % 12 || 12
  return `a la${doce === 1 ? '' : 's'} ${doce}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`
}

/** Lo que dice el letrero sobre la próxima cita, en dos o tres renglones: «Volvemos / el jueves 24 / a las 10 am». */
export function letreroDe(cita, L) {
  if (cita?.inicio && !cita.por_mensaje) {
    const faltan = diasPara(cita.inicio)
    const [semana, num] = fecha(cita.inicio, 'larga').replace(',', '').split(' ')
    const cuando = faltan === 0 ? 'hoy' : faltan === 1 ? 'mañana' : faltan > 0 && faltan < 7 ? `el ${semana} ${num}` : `el ${fecha(cita.inicio, 'corta')}`
    return [L.vuelve, cuando, aLas(new Date(cita.inicio))]
  }
  return cita?.por_mensaje ? [L.vuelve, L.pronto] : [L.hasta, L.pronto]
}

/** Las letras del letrero: la primera línea en chico, las demás tan grandes como quepan (ver `ajustaLetras`). */
const rotula = (lineas) => `<text class="cl-chico" x="0" font-size="13">${esc(lineas[0])}</text>` + lineas.slice(1).map((t) => `<text class="cl-letra" x="0" font-size="20">${esc(t.toUpperCase())}</text>`).join('')

/** Mide cada renglón y lo deja lo más grande que quepa en la tabla, con el bloque al centro. */
function ajustaLetras(tabla) {
  const [chico, ...letras] = tabla.querySelectorAll('text')
  const topes = letras.length > 1 ? [38, 25] : [54]
  const cuerpos = letras.map((t, i) => {
    t.setAttribute('font-size', 100)
    return Math.min(topes[i], (100 * (TABLA[2] - 24)) / (t.getComputedTextLength() || 400))
  })
  const alto = 13 * 0.72 + cuerpos.reduce((a, c) => a + 7.5 + c * 0.72, 0)
  let y = TABLA[1] + (TABLA[3] - alto) / 2 + 13 * 0.72
  chico.setAttribute('y', y.toFixed(1))
  letras.forEach((t, i) => {
    y += 7.5 + cuerpos[i] * 0.72
    t.setAttribute('font-size', cuerpos[i].toFixed(1))
    t.setAttribute('y', y.toFixed(1))
  })
}

/** Lo que distingue a cada fachada: su toldo y lo que lleva pintado arriba. Los giros con local llevan lo mismo que el suyo. */
function propio(giro, familia) {
  const N = 9
  const x = (i, w) => -w + (2 * w * i) / N
  const rayas = (formas) => formas.map((f, i) => T(f, { cls: 'ln tapa', amp: 0.25 }) + (i % 2 ? '' : T(f, { cls: 'blq', amp: 0.25 }))).join('')
  const de = Array.from({ length: N }, (_, i) => i)
  const ondas = () =>
    rayas(de.map((i) => P.suave([[x(i, 101), -162], [x(i, 101), -162], [x(i + 1, 101), -162], [x(i + 1, 101), -162], [x(i + 1, 106), -139], [x(i + 1, 106), -139], [(x(i, 106) + x(i + 1, 106)) / 2, -131], [x(i, 106), -139], [x(i, 106), -139]], true)))
  const recto = () => rayas(de.map((i) => P.poli([[x(i, 100), -162], [x(i + 1, 100), -162], [x(i + 1, 108), -135], [x(i, 108), -135]], true)))
  const marquesina = () => raya([L(-100, -160, -112, -178, 3), L(100, -160, 112, -178, 3)], 'ln', 0.2) + T(P.poli([[-110, -161], [110, -161], [103, -146], [-103, -146]], true), { cls: 'ln tapa', amp: 0.2 }) + raya([L(-107, -155, 107, -155)], 'ln fino')
  // de una mitad, entera: puntos de la fachada del local a este muro
  const a = (k, ox, oy, y0) => (pts) => pts.map(([px, py]) => [(px - ox) * k, (py - oy) * k + y0])
  const espejo = (pts) => [...pts, ...pts.slice(0, -1).reverse().map(([px, py]) => [600 - px, py])]
  if (giro === 'taqueria') {
    const m = a(0.235, 300, 14, -290)
    const cuerpo = m(espejo([[300, 118], [262, 116], [222, 120], [214, 134], [224, 146], [212, 158], [226, 172], [222, 186], [236, 200], [234, 214], [248, 228], [248, 242], [262, 256], [264, 268], [280, 276], [300, 277]].reverse()))
    const hojas = m(espejo([[284, 64], [266, 34], [280, 46], [288, 20], [294, 42], [300, 14]]))
    return (
      ondas() +
      T(P.poli(hojas, true), { cls: 'ln fino tapa', amp: 0.15 }) +
      T(P.suave(m([[300, 60], [280, 63], [268, 78], [266, 96], [272, 112], [300, 118], [328, 112], [334, 96], [332, 78], [320, 63]]), true), { cls: 'ln tapa', amp: 0.15 }) +
      raya([P.poli(m([[272, 74], [312, 116]])), P.poli(m([[288, 62], [330, 106]])), P.poli(m([[328, 74], [288, 116]])), P.poli(m([[312, 62], [270, 106]]))], 'ln fino tenue', 0.1) +
      T(P.suave(cuerpo, true), { cls: 'ln tapa', amp: 0.2 }) + T(P.suave(cuerpo, true), { cls: 'blq', amp: 0.2 }) +
      T([277, 323].map((px) => P.elipse(...m([[px, 164]])[0], 1.5, 2.2, 8)), { cls: 'lleno', amp: 0.1 }) +
      T(P.suave(m([[300, 188], [286, 181], [270, 188], [258, 180], [268, 200], [286, 200], [300, 193], [314, 200], [332, 200], [342, 180], [330, 188], [314, 181]]), true), { cls: 'lleno', amp: 0.1 }) +
      raya([L(0, -228, 0, -221, 2)], 'ln', 0.1)
    )
  }
  if (giro === 'bar') {
    const m = a(0.56, 106, 224, -282)
    const ladrillos = [[-112, -276], [-106, -262], [-114, -236], [-101, -228], [98, -270], [105, -246], [97, -232], [-24, -230], [12, -224], [-113, -120], [-108, -92], [-114, -61], [-109, -34], [99, -128], [103, -101], [98, -66], [104, -40]]
    return (
      raya(ladrillos.map(([bx, by]) => L(bx, by, bx + 9, by, 2)), 'ln fino tenue', 0.15) +
      marquesina() +
      raya([P.poli(m([[74, 236], [142, 236], [108, 280]]), true), P.poli(m([[108, 280], [108, 320]])), P.poli(m([[88, 321], [128, 321]])), P.poli(m([[134, 221], [106, 260]]))], 'ln gordo', 0.25) +
      T(P.circ(...m([[107, 255]])[0], 3.4, 8), { cls: 'ln tapa', amp: 0.15 })
    )
  }
  if (giro === 'cafeteria') {
    const m = a(0.92, 254, 222, -254)
    return (
      recto() +
      T(P.circ(0, -254, 21, 16), { cls: 'ln tapa', amp: 0.25 }) +
      raya([P.suave(m([[243, 216], [243, 216], [244, 228], [249, 234], [258, 234], [263, 228], [264, 216], [264, 216]]), true), P.suave(m([[264, 219], [270, 220], [269, 227], [263, 228]])), P.suave(m([[250, 212], [247, 208], [251, 204]])), P.suave(m([[257, 212], [254, 208], [258, 204]]))], 'ln', 0.15)
    )
  }
  if (giro === 'barberia') {
    // el poste de la barbería, junto a la puerta
    return recto() + T(P.rect(-111, -96, 9, 40, 1), { cls: 'ln tapa', amp: 0.15 }) + raya([0, 1, 2, 3].map((i) => L(-111, -62 - i * 9, -102, -70 - i * 9, 2)), 'ln', 0.15) + T([P.rect(-112.5, -101, 12, 5, 1.5), P.rect(-112.5, -56, 12, 5, 1.5)], { cls: 'ln tapa', amp: 0.15 }) + T(P.circ(-106.5, -104, 3, 8), { cls: 'ln tapa', amp: 0.1 })
  }
  if (familia === 'comida' || familia === 'tiendas') return ondas()
  return familia === 'cuidado' ? recto() : marquesina()
}

/** Una vuelta de hilo: un óvalo que se abre y se cae. */
const vuelta = (x, y, rx, ry) => Array.from({ length: 18 }, (_, j) => [x + Math.sin((j / 18) * Math.PI * 2) * rx, y - Math.cos((j / 18) * Math.PI * 2) * ry])

const vaso = (n) => G(n, T(P.poli([[-5, -10], [5, -10], [4.2, 1], [-4.2, 1]], true), { cls: 'ln papel', amp: 0.1 }) + raya([P.arco(6, -5, 3.2, -100, 100, 6)], 'ln fino', 0.1))

/**
 * Monta la despedida en un <div> vacío.
 *  · `reloj.t` son los segundos que lleva: lo mueve la línea de tiempo hasta DURA y luego sigue solo.
 *  · `lineas` es lo que dice el letrero.
 *  · `mueve(estado)` coloca el punto de la presentación; `ancla` es el elemento donde descansa.
 *
 * La página del dueño (src/para) la usa también al revés, para abrir: con `reloj.abre` el letrero se
 * mece solo y `reloj.t` puede correr para atrás sin fin (abierto, saludan igual en los dos sentidos).
 * Con `hilo`, al dueño lo puede amarrar su problema (`amarra`) y el punto lo suelta (`suelta`).
 */
export function montaCortina(cont, { giro = 'otro', familia = 'otro', icono = '', negocio = '', lineas = ['Hasta', 'pronto'], reloj = { t: 0 }, mueve, ancla, reduced = false, hilo = false } = {}) {
  let [W, H] = [1440, 810]
  let suelo = 0 // en vertical, dónde empieza el texto
  let techo = 0 // y dónde termina el encabezado
  let z1 = 1
  let cam = [0, 0, 1, 0, 0]
  let desde = null // el segundo del motor en que se acabó la línea de tiempo
  let ultimo = 0 // el último segundo que dio el motor
  let t = 0
  let empujon = -99
  let armado = false
  let ahora_ = 0 // el reloj del motor: ese siempre va para adelante
  const nudo = { en: -99, libre: null, pena: 0 } // cuándo lo amarró el hilo y cuándo lo soltó el punto
  const vertical = () => W < H
  const ayuda = AYUDA[giro] || AYUDA[familia] || AYUDA.otro
  const conMandil = familia === 'comida' || familia === 'tiendas'
  const suena = new Set()
  /** Un sonido en su segundo, una sola vez, y solo si la escena va corriendo. */
  const alLlegar = (en, que, como) => {
    if (suena.has(en) || t < en || t > en + 0.25 || reduced) return
    suena.add(en)
    sonido.toca(que, como)
  }

  const capa = (n, dentro, cls = '') => `<svg class="s0i-capa ${cls}" data-n="${n}"><g data-z>${dentro}</g></svg>`
  const recorte = ([x, y, w, h], dentro) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" style="overflow:hidden">${dentro}</svg>`
  const [vw, vh] = VANO
  const m = vw / 2

  function dibuja() {
    const estrellas = Array.from({ length: 16 }, (_, i) => `<circle class="lleno" cx="${((i * 37 + 11) % 100).toFixed(1)}%" cy="${(3 + ((i * 53) % 34)).toFixed(1)}%" r="${(0.8 + ((i * 7) % 5) * 0.22).toFixed(2)}" opacity="${(0.25 + ((i * 3) % 5) * 0.1).toFixed(2)}"/>`).join('')
    const ventana = (x) => T(P.rect(x, -284, 50, 62, 2), { cls: 'ln tapa', amp: 0.25 })
    return (
      `<svg class="s0i-todo" data-n="cielo">${estrellas}${G('luna', '<circle class="s0i-halo" r="46"/>' + T(P.circ(0, 0, 24, 18), { cls: 'ln s0i-luna', amp: 0.4 }) + raya([P.arco(-7, -6, 5, 20, 300, 7), P.arco(8, 5, 3.4, 0, 280, 6)], 'ln fino tenue', 0.2))}</svg>` +
      capa('nube', raya([P.suave([[-44, 0], [-30, -7], [-14, -4], [2, -11], [20, -5], [44, 0]]), L(-26, 6, 30, 6, 4)], 'ln fino', 0.6), 's0i-lejos') +
      capa('lejos', [0, 1].map((i) => G('ce' + i, cerro())).join(''), 's0i-lejos') +
      capa('vecinos', G('v0', cuadra(0, 'v0')) + G('v1', cuadra(0, 'v1')), 's0i-casas') +
      // el cuarto con la luz prendida
      capa(
        'dentro',
        T(P.rect(-m - 2, -vh - 2, vw + 4, vh + 4, 0), { cls: 'cl-cuarto', amp: 0 }) +
          raya([L(-m, -112, m, -112), L(-m, -78, m, -78)], 'ln fino') +
          T([-84, -70, -52, -38, 30, 46, 62, 80].map((x, i) => (i % 3 ? P.rect(x - 5, -112 - 13 - (i % 2) * 5, 10, 13 + (i % 2) * 5, 2) : P.circ(x, -119, 6, 9))), { cls: 'ln fino tapa', amp: 0.2 }) +
          T([-80, -62, -46, 26, 42, 60, 76].map((x, i) => (i % 2 ? P.rect(x - 6, -78 - 16, 12, 16, 1.5) : P.poli([[x - 5, -78], [x - 6, -90], [x, -97], [x + 6, -90], [x + 5, -78]], true))), { cls: 'ln fino tapa', amp: 0.2 }) +
          T(P.poli([[-9, -146], [9, -146], [60, 0], [-60, 0]], true), { cls: 'cl-cono', amp: 0 }),
      ) +
      // quienes dicen adiós
      `<svg class="s0i-capa s0i-viva" data-n="gente"><g data-z>${recorte([-m, -vh, vw, vh], alguien('h', conMandil ? parado(ayuda) : deCalle(ayuda)) + brazo('hb') + brazo('hc') + deCuerpo('q', dueno, conMandil) + brazo('bi') + brazo('bd') + (hilo ? aparato('ap') : ''))}</g></svg>` +
      // la cortina: el origen es su orilla de abajo
      capa(
        'cortina',
        T(P.rect(-m - 3, -vh - 6, vw + 6, vh + 6, 0), { cls: 'ln tapa', amp: 0.2 }) +
          raya(Array.from({ length: 14 }, (_, i) => L(-m, -18 - i * 9.4, m, -18 - i * 9.4, 6)), 'ln fino tenue', 0.25) +
          T(P.rect(-m - 3, -11, vw + 6, 11, 1), { cls: 'ln tapa', amp: 0.2 }) +
          T([P.suave([[-52, -8], [-50, -3.4], [-42, -3.4], [-40, -8]]), P.suave([[40, -8], [42, -3.4], [50, -3.4], [52, -8]])], { cls: 'ln', amp: 0.15 }),
        'cl-cortina',
      ) +
      // la fachada, con el hueco de la puerta
      capa(
        'fachada',
        T([P.poli([[-MURO, TECHO], [MURO, TECHO], [MURO, -vh], [-MURO, -vh]], true), P.poli([[-MURO, -vh - 1], [-m, -vh - 1], [-m, 0], [-MURO, 0]], true), P.poli([[MURO, -vh - 1], [m, -vh - 1], [m, 0], [MURO, 0]], true)], { cls: 'cl-muro', amp: 0 }) +
          raya([P.poli([[-MURO, 0], [-MURO, TECHO], [MURO, TECHO], [MURO, 0]])], 'ln gordo', 0.35) +
          T(P.rect(-MURO - 6, TECHO - 8, MURO * 2 + 12, 9, 1.5), { cls: 'ln tapa', amp: 0.25 }) +
          raya([L(-MURO, -214, MURO, -214)], 'ln', 0.3) +
          // el cajón donde se enrolla la cortina y sus rieles
          T(P.rect(-m - 7, -vh - 13, vw + 14, 14, 2), { cls: 'ln tapa', amp: 0.2 }) +
          T([P.rect(-m - 5, -vh, 6, vh, 0.5), P.rect(m - 1, -vh, 6, vh, 0.5)], { cls: 'ln tapa', amp: 0.15 }) +
          // arriba, donde vive: una ventana con su maceta y la otra, que se va a prender
          ventana(-81) + ventana(31) +
          raya([L(-56, -284, -56, -222), L(-81, -254, -31, -254), P.suave([[-79, -282], [-70, -262], [-78, -240]]), P.suave([[-33, -282], [-42, -262], [-34, -240]])], 'ln fino') +
          T([P.rect(-87, -222, 62, 6, 1), P.rect(25, -222, 62, 6, 1)], { cls: 'ln tapa', amp: 0.2 }) +
          T([[-7, -9], [6, -10], [-3, -14], [2, -13]].map(([dx, dy]) => P.suave([[-44, -229], [-44 + dx * 0.5 - 1, -229 + dy * 0.6], [-44 + dx, -229 + dy], [-44 + dx * 0.6 + 1, -229 + dy * 0.5]], true)), { cls: 'ln fino tapa', amp: 0.25 }) +
          T(P.poli([[-49.5, -230], [-38.5, -230], [-40.5, -222], [-47.5, -222]], true), { cls: 'ln tapa', amp: 0.15 }) +
          propio(giro, familia),
        'cl-fachada',
      ) +
      // la ventana prendida, con el dueño adentro
      `<svg class="s0i-capa s0i-viva" data-n="casa"><g data-z>${recorte([VENTANA[0] + 1.5, VENTANA[1] + 1.5, VENTANA[2] - 3, VENTANA[3] - 2], T(P.rect(...VENTANA, 0), { cls: 'cl-cuarto', amp: 0 }) + raya([P.suave([[34, -284], [41, -268], [34, -246]])], 'ln fino') + G('vW0', alguien('v', dueno) + vaso('va') + brazo('vb')))}${raya([P.suave([[0, 0], [2, -4], [0, -8], [2, -12]]), P.suave([[5, 1], [7, -3], [5, -7]])].map((f) => f), 'ln fino', 0.3).replace('<path', '<path data-n="vapor"')}</g></svg>` +
      capa('rotulo', `<g data-n="rot">${letrero(negocio, false)}</g>`, 'cl-fachada') +
      // el hilo que lo amarra: baja del rótulo, porque lo que lo detiene es su propio negocio
      (hilo ? `<svg class="s0i-capa s0i-viva cl-hilo" data-n="hilo" style="display:none"><g data-z>${T(D([[0, 0], [1, 1], [2, 2]], false), { cls: 'cuerda tz', amp: 0.35, n: 'hiC' })}${[0, 1, 2].map((i) => T(D(vuelta(0, 0, 1, 1)), { cls: 'cuerda', amp: 0.35, n: 'hiV' + i })).join('')}${G('hiP', destello('hiD', 9, 17, 11, 'ln ln-azul'))}</g></svg>` : '') +
      // la banqueta y la calle
      capa(
        'calle',
        T(P.rect(-620, 0, 1240, 400, 0), { cls: 's0i-suelo', amp: 0 }) +
          T([L(-620, 0, 620, 0, 60)], { cls: 'ln', amp: 0.4 }) +
          raya([L(-620, 15, 620, 15, 60), L(-620, 20, 620, 20, 60), ...[-190, -116, -42, 32, 106, 180].map((x) => L(x, 0, x * 1.05, 15, 3))], 'ln fino') +
          `<g class="s0i-piedras">${[-3, -2, -1, 0, 1, 2].map((i) => G('pi' + (i + 3), empedrado())).join('')}</g>` +
          // el farol y el rótulo que sobresale, con lo del giro
          T(P.poli([[146, -146], [158, -146], [190, 2], [114, 2]], true), { cls: 'cono', amp: 0 }) +
          raya([L(166, 2, 166, -140), P.suave([[166, -140], [166, -152], [154, -154]])], 'ln', 0.25) +
          T(P.poli([[144, -154], [160, -154], [157, -145], [147, -145]], true), { cls: 'ln tapa', amp: 0.2 }),
        'cl-calle',
      ) +
      // la luz que sale por la puerta: aparte, porque se encoge con la cortina
      capa('luz', G('haz', T(P.poli([[-m, 0], [m, 0], [m + 26, 15], [-m - 26, 15]], true), { cls: 'cl-haz', amp: 0 })), 'cl-calle') +
      capa('bandera', raya([L(MURO, -196, MURO + 30, -196), L(MURO + 9, -196, MURO + 9, -190, 2), L(MURO + 27, -196, MURO + 27, -190, 2)], 'ln', 0.15) + T(P.circ(MURO + 18, -174, 16, 16), { cls: 'ln tapa', amp: 0.25 }) + (icono ? icoNicho(icono).replace('<svg', `<svg x="${MURO + 7}" y="-185" width="22" height="22"`) : ''), 'cl-fachada') +
      `<svg class="s0i-todo" data-n="polvo"><g data-n="mundo">${Array.from({ length: 8 }, (_, i) => bola('po' + i, 5)).join('')}</g></svg>` +
      // el letrero: el origen es el clavo
      capa(
        'cartel',
        G('tabla',
          raya([L(-3, 11, -56, 20, 4), L(3, 11, 56, 20, 4)], 'ln', 0.25) +
            T(P.rect(TABLA[0] + 4, TABLA[1] + 5, TABLA[2], TABLA[3], 9), { cls: 'cl-sombra', amp: 0.3 }) +
            T(P.rect(...TABLA, 9), { cls: 'cl-azul', amp: 0.35 }) +
            T(P.rect(TABLA[0] + 4.5, TABLA[1] + 4.5, TABLA[2] - 9, TABLA[3] - 9, 6), { cls: 'cl-orilla', amp: 0.3 }) +
            rotula(lineas)),
        'cl-cartel',
      ) +
      capa('aro', G('aroG', '<circle class="cl-fondo" r="13"/>' + T(P.circ(0, 0, ARO, 18), { cls: 'cl-aro', amp: 0.25 })), 'cl-cartel') +
      `<svg class="s0i-capa s0i-viva cl-frente" data-n="gatos"><g data-z>${gato('gt')}${T(D(Array.from({ length: 10 }, (_, j) => [j, j % 2])), { cls: 'ln tapa', amp: 0.2, n: 'pata' })}</g></svg>`
    )
  }

  // ── La cámara ──
  const lugar = () => (vertical() ? { x: W / 2, y0: techo || H * 0.08, y1: Math.max(H * 0.3, (suelo || H * 0.5) - 8), w: W } : { x: W * 0.745, y0: techo || H * 0.09, y1: H * 0.915, w: W * 0.47 })
  const aPantalla = ([x, y]) => [cam[3] + (x - cam[0]) * cam[2], cam[4] + (y - cam[1]) * cam[2]]
  /** Acomoda una capa. Se dibujan al tamaño en que acaban (z1): de cerca siempre se ven nítidas. */
  function desliza(el, x, y, hondo = 1) {
    const e = z1 * (cam[2] / z1) ** hondo
    const tr = `translate3d(${(cam[3] + (x - cam[0]) * e).toFixed(2)}px,${(cam[4] + (y - cam[1]) * e).toFixed(2)}px,0) scale(${(e / z1).toFixed(4)})`
    if (tr !== el._t) el.style.transform = el._t = tr
  }
  /** Una capa que gira y se encoge alrededor de su propio origen. */
  function planta(el, [x, y], { s = 1, r = 0 } = {}) {
    const [X, Y] = aPantalla([x, y])
    const tr = `translate3d(${X.toFixed(2)}px,${Y.toFixed(2)}px,0) scale(${((cam[2] / z1) * s).toFixed(4)}) rotate(${r.toFixed(2)}deg)`
    if (tr !== el._t) el.style.transform = el._t = tr
  }

  /** La orilla de abajo de la cortina: baja de tirón en tirón y rebota un poco. */
  function orilla(t) {
    let y = TIRONES[0][2]
    for (const [a, b, de, a_] of TIRONES) if (t > a) y = mezcla(de, a_, acelera(tramo(t, a, b))) - (a_ ? 5 : 3) * Math.exp(-(t - b) * 14) * Math.abs(Math.sin((t - b) * 22)) * (t > b ? 1 : 0)
    return t < TIRONES[0][0] ? y - 5 * salto(tramo(t, 1.0, TIRONES[0][0])) : y
  }

  // ── El dueño: se agacha y se acuesta con tal de seguir diciendo adiós ──
  function pintaDueno(q, t) {
    if (!armado) {
      armado = true
      forma(q('qtorso'), TALLE)
      forma(q('qtinte'), TALLE)
      forma(q('qtblq'), TALLE.map(([x, y]) => [x + 6, y + 6]))
      manco(q, 'q')
      manco(q, 'v')
    }
    // cada tirón le tapa la cara; se queda un momento a oscuras y se asoma por abajo
    const plop = t > 2.56 ? 3 * Math.exp(-(t - 2.56) * 12) * Math.cos((t - 2.56) * 34) : 0
    const c = {
      x: ruta(t, [[0, -26], [1.5, -26], [1.7, -15], [2.34, -15], [2.56, 10], [9, 10]]),
      alto: ruta(t, [[0, 44], [1.42, 44], [1.5, 45.5], [1.68, 25.5], [1.78, 27.5], [2.26, 27.5], [2.35, 29], [2.56, 16], [2.86, 16], [3.0, 12], [9, 12]]) + plop + (t < 1.42 ? 0.7 * Math.sin(t * 5) : 0),
      r: ruta(t, [[0, -3], [1.5, -2], [1.7, -35], [1.8, -31], [2.35, -28], [2.56, -72], [2.86, -72], [3.0, -84], [9, -84]]) + (t < 1.42 ? 2.4 * Math.sin(t * 5.4) : 0) - plop,
    }
    // amarrado: tres veces intenta soltarse, el hilo lo regresa
    const pena = hilo && t < 1 ? nudo.pena : 0
    const u = ahora_ - nudo.en
    const esfuerzo = pena * (nudo.libre === null ? entre(u % 3.1, 0.7, 1.0, 1.35, 1.5) : 0)
    const k = nudo.libre === null ? -1 : ahora_ - nudo.libre
    const brinco = k < 0 ? 0 : salto(tramo(k, 0.3, 0.72)) + 0.6 * salto(tramo(k, 0.78, 1.12))
    if (pena) {
      c.x += 5 * esfuerzo + 0.7 * esfuerzo * Math.sin(u * 47)
      c.r = mezcla(c.r, 5 + 9 * esfuerzo, pena)
    }
    c.alto += 7 * brinco
    const de = { x: c.x, y: -c.alto, s: 0.42, r: c.r, o: 1 }
    const g = grados(c.r)
    const cu = (x, y) => [de.x + x * Math.cos(g) - y * Math.sin(g), de.y + x * Math.sin(g) + y * Math.cos(g)]
    const pies = [
      [ruta(t, [[0, -36], [2.32, -36], [2.56, 58], [9, 58]]), ruta(t, [[0, 0], [2.32, 0], [2.45, -14], [2.56, -4], [9, -4]])],
      [ruta(t, [[0, -15], [2.3, -10], [2.56, 66], [9, 66]]), ruta(t, [[0, 0], [2.32, 0], [2.44, -10], [2.56, 0], [9, 0]])],
    ]
    pies.forEach(([x, y], i) => pierna(q, 'ql' + i, cu(i ? 4.6 : -4.6, -1), [x, y - 3.6 - 7 * brinco], t > 2.48 ? 62 : 0))
    pon(q('qW'), { x: de.x, y: de.y, r: de.r })
    if (conMandil) pon(q('qmd'), { ox: 150, oy: 204, r: t > 2.4 ? 0 : -0.62 * c.r })
    const w = Math.sin(t * 13)
    // la mano que saluda, siempre por abajo de la cortina
    const d = ruta(t, [[0, [2, -112]], [1.5, [2, -112]], [1.7, [19, -71]], [2.34, [19, -71]], [2.56, [18, -37]], [2.9, [18, -37]], [3.02, [16, -17]], [9, [16, -17]]])
    d[0] += (t > 2.5 ? 4 : 6) * w * (t < 2.92 ? 1 : 0)
    const i = ruta(t, [[0, cu(-17, -2)], [1.5, cu(-17, -2)], [1.7, [-34, -25]], [2.34, [-34, -25]], [2.56, [-45, -9]], [9, [-45, -9]]])
    if (hilo && t < 1) {
      // con el hilo encima no puede ni saludar: los brazos van pegados al cuerpo
      const festeja = k < 0 ? 0 : entre(k, 0.2, 0.36, 1.5, 1.8)
      ;[i, d].forEach((m, j) => {
        const lado = j ? 1 : -1
        const pegado = cu(lado * (15 - 1.5 * esfuerzo), 1 - 3 * esfuerzo)
        const arriba = [de.x + lado * (27 + 3 * Math.sin(k * 15 + j)), de.y - 62]
        for (const e of [0, 1]) m[e] = mezcla(mezcla(m[e], pegado[e], pena), arriba[e], festeja)
      })
    }
    mano(q, 'bi', de, -1, i, PUNO, -1)
    mano(q, 'bd', de, 1, d, { ...aMedias(PALMA, 1 - pena), r: 12 * w * (1 - pena) - 34 * tramo(t, 2.4, 2.56) }, 1)
    if (hilo) {
      // ya suelto, enseña el celular; donde no hay hilo, ni sale
      const tiene = t < 1 && k > 1.7
      if (!tiene) ve(q('apph'), 0), verBrazo(q, 'appm', 0)
      else ensena(q, 'ap', de, -1, k, 1.95, [de.x - 15, de.y + 1, 0.42], [de.x - 21, de.y - 44, 0.9], { desde: 1.75, suple: 'bi', codo: -1 })
      pintaHilo(q, de, cu, u, k, esfuerzo)
    }
    const cayendo = entre(t, 1.5, 1.56, 1.66, 1.8) + entre(t, 2.36, 2.42, 2.54, 2.66)
    actua(q, 'q', {
      ...vive(t, 0),
      gira: ruta(t, [[0, 2], [1.5, 2], [1.7, 21], [2.34, 18], [2.56, 40], [9, 40]]) + 2 * Math.sin(t * 5.4),
      mira: [0.5 * esfuerzo, -0.9 * entre(t, 1.2, 1.26, 1.4, 1.5) + pena * (0.7 - 1.3 * esfuerzo)],
      ...cara({ g: 1 - pena, p: 0.75 * pena, e: 0.5 * esfuerzo, s: 0.7 * cayendo + (k < 0 ? 0 : 0.9 * golpe(k, 0, 0.4)), abre: 0.34 * (1 - pena) + 0.2 * esfuerzo }),
      feliz: pena > 0.4 ? 0 : t < 1.2 ? Math.max(entre(t, 0.55, 0.65, 1.05, 1.15), k < 0 ? 0 : entre(k, 0.35, 0.45, 1.6, 1.8)) : Math.max(entre(t, 1.86, 1.92, 2.08, 2.12), entre(t, 2.66, 2.74, 9, 10)),
      rubor: 0.6,
    })
  }

  /** El hilo rojo que lo amarra: baja del rótulo, le da tres vueltas y se tensa cuando jala. */
  function pintaHilo(q, de, cu, u, k, esfuerzo) {
    const hay = u < 90 && u >= 0 && k < 0.6
    if (q('hilo')._hay !== hay) {
      q('hilo')._hay = hay
      q('hilo').style.display = hay ? '' : 'none'
      duerme(q('hilo'), !hay)
    }
    if (!hay) return
    const llega = frena(tramo(u, 0, 0.24))
    const aprieta = rebota(tramo(u, 0.2, 0.5))
    const suelto = suave(tramo(k, 0, 0.3))
    const cae = 34 * tramo(k, 0.04, 0.42) ** 2
    const nervio = 6 * Math.exp(-6 * Math.max(0, u - 0.24)) * Math.sin(u * 70) + 1.4 * esfuerzo * Math.sin(u * 60) + 15 * suelto * Math.sin(k * 28)
    const de0 = [34, -190]
    const a = cu(9, -21)
    const panza = mezcla(18, 3, Math.max(esfuerzo, 1 - aprieta))
    forma(q('hiC'), Array.from({ length: 13 }, (_, j) => {
      const p = j / 12
      const arco = Math.sin(p * Math.PI)
      return [mezcla(de0[0], a[0], p) + nervio * Math.sin(p * 9.4) + panza * 0.5 * arco, mezcla(de0[1], a[1], p) + panza * arco * 0.4]
    }))
    traza(q('hiC'), llega * (1 - suave(tramo(k, 0.1, 0.44))))
    for (const i of [0, 1, 2]) {
      const [x, y] = cu(0, -6 - i * 7.5)
      const g = mezcla(1.5, 1 - 0.06 * esfuerzo, aprieta) * (1 + 0.5 * suelto)
      forma(q('hiV' + i), vuelta(x, y + cae * (1 + 0.3 * i) + 1.2 * i * suelto, (18.6 - 0.6 * i) * g, 3.6 * g).map(([a_, b]) => [a_, b + 0.9 * Math.sin(a_ * 0.4 + i * 2)]))
      ve(q('hiV' + i), tramo(u, 0.14 + 0.07 * i, 0.22 + 0.07 * i) * (1 - tramo(k, 0.16, 0.4)))
    }
    const pega = k < 0 ? 0 : golpe(k, 0, 0.32)
    const [nx, ny] = cu(0, -14)
    pon(q('hiP'), { x: nx, y: ny, sx: 0.7 + 0.9 * frena(tramo(k, 0, 0.24)), o: pega })
  }

  /** Quien le ayuda: con el primer tirón ya nomás se le ve la mano. Con el segundo se va a su casa. */
  function pintaAyuda(q, t) {
    const va = tramo(t, 2.0, 2.66)
    const x = 46 + 78 * va
    const pena = hilo && t < 1 ? nudo.pena : 0
    const k = nudo.libre === null ? -1 : ahora_ - nudo.libre
    const festeja = t < 1 && k > 0 ? entre(k, 0.3, 0.45, 1.5, 1.8) : 0
    const de = dePie(q, 'h', { x, piso: -1, r: ruta(t, [[0, 2], [1.9, 2], [2.1, 6], [9, 6]]), sube: festeja * 5 * Math.abs(Math.sin(k * 8)), f: va * 7.4, a: va > 0 ? 1 : 0 }, { ...vive(t, 1), ...cara({ g: 0.9 * (1 - pena), p: 0.9 * pena, abre: 0.2 * (1 - pena) }), mira: [-0.4 - 0.9 * pena, -0.9 * entre(t, 1.2, 1.26, 1.4, 1.5) + 0.3 * pena], feliz: Math.max(festeja, entre(t, 0.8, 0.9, 1.1, 1.18)) })
    const w = Math.sin(t * 11 + 1)
    const baja = tramo(t, 1.84, 1.98)
    const h = ruta(t, [[0, [x + 25 + 5 * w, -104]], [1.5, [x + 25 + 5 * w, -104]], [1.68, [x + 27 + 5 * w, -76]], [1.84, [x + 27 + 5 * w, -76]], [1.98, [x + 20, -46]], [9, [x + 20, -46]]])
    const apena = [x + 13, -71 + 0.8 * Math.sin(ahora_ * 9)] // se lleva la mano a la cara
    mano(q, 'hb', de, 1, [0, 1].map((e) => mezcla(h[e], apena[e], pena)), { ...aMedias(PALMA, (1 - baja) * (1 - pena)), r: 10 * w * (1 - baja) * (1 - pena) }, 1)
    mano(q, 'hc', de, -1, [x - 18 + 8 * Math.sin(va * 7.4) * (va > 0 ? 1 : 0), -45], PUNO, -1)
  }

  /** El dueño, ya en su casa: se asoma con su café, da un trago y mira la noche. */
  function pintaCasa(q, t, vuelta) {
    const prende = t > PRENDE && !(t > PRENDE + 0.06 && t < PRENDE + 0.13)
    if (q('casa')._prende !== prende) {
      q('casa')._prende = prende
      q('casa').style.display = prende ? '' : 'none'
      duerme(q('casa'), !prende)
    }
    if (!prende) return
    const llega = frena(tramo(t, PRENDE + 0.22, PRENDE + 0.85))
    const trago = entre(vuelta, 2.0, 2.5, 3.3, 3.8)
    const saca = entre(t, PRENDE + 0.9, PRENDE + 1.05, PRENDE + 2, PRENDE + 2.2) // al llegar nos mira; luego, a la calle
    const x = mezcla(98, 58, llega)
    const de = busto(q, 'v', { x, y: -210 + 0.6 * Math.sin(t * 2), r: 2 * Math.sin(t * 0.8) - 3 * trago }, {
      ...vive(t, 2),
      gira: -4 - 8 * trago,
      mira: [mezcla(-1.6, 0, saca), mezcla(-0.8, 0.6, saca)],
      ...cara({ g: 0.85 }),
      feliz: Math.max(entre(vuelta, 3.2, 3.5, 4.6, 5), entre(t, PRENDE + 1.1, PRENDE + 1.2, PRENDE + 1.8, PRENDE + 1.9)),
      rubor: 0.5,
    }, true)
    const taza = [mezcla(x + 14, x + 5, trago), mezcla(-229, -247, trago)]
    mano(q, 'vb', de, 1, [taza[0] + 3, taza[1] - 2], PUNO, 1)
    pon(q('va'), { x: taza[0] - 2, y: taza[1] - 1, r: -26 * trago })
    const [vx, vy] = [taza[0] - 3, taza[1] - 14]
    pon(q('vapor'), { x: vx + 1.2 * Math.sin(t * 2.1), y: vy - 2 * ((t * 0.7) % 1), o: tramo(t, PRENDE + 0.85, PRENDE + 1.2) * (1 - trago) * 0.7 * Math.sin(((t * 0.7) % 1) * Math.PI) })
  }

  /** Cuánto se mece el letrero: cae chueco y se va quedando quieto; lo mueven el aire, el gato y quien lo toque. */
  function meneo(t, vuelta) {
    const k = t - CAE
    const pega = (d) => (d > 0 ? Math.exp(-d * 1.15) * Math.sin(d * 5.9) : 0)
    return 21 * Math.exp(-k * 1.05) * Math.cos(k * 5.9) + 0.9 * Math.sin(t * 1.25) - 8 * pega(vuelta - 6.16) - 8 * pega(vuelta + 9 - 6.16) * (t > DURA + 9 ? 1 : 0) + 13 * pega(t - empujon)
  }

  function paso(q, s) {
    const pasa = Math.min(0.1, Math.max(0, s - ahora_))
    ultimo = ahora_ = s
    nudo.pena += ((nudo.libre === null && s - nudo.en < 90 ? 1 : 0) - nudo.pena) * (reduced ? 1 : 1 - Math.exp(-pasa * 11))
    if (reduced) t = reloj.abierto ? 0.5 : DURA + 4.4
    else if (reloj.t < DURA) {
      t = reloj.t
      desde = null
    } else t = DURA + (s - (desde ??= s))
    const vuelta = t < DURA ? -9 : (t - DURA) % 9 // el bucle de cuando ya quedó cerrado
    const cerrada = t >= CIERRA
    const y = orilla(t)

    // ── la cámara: se va acercando despacio y se sacude con cada golpe ──
    const v = lugar()
    const z = z1 * mezcla(0.87, 1, suave(tramo(t, 1.2, PRENDE + 0.9)))
    const piso = (v.y0 + v.y1) / 2 + (CUADRO[1] / 2 - 18) * z1
    const tiembla = sacude(t, CIERRA, 3.4, 0.36) + sacude(t, TIRONES[0][1], 1, 0.16) + sacude(t, TIRONES[1][1], 1, 0.16) + sacude(t, CLAVA, 1.1, 0.2)
    cam = [0, 0, z, v.x, piso + tiembla * z]

    for (const n of ['vecinos', 'dentro', 'gente', 'fachada', 'casa', 'rotulo', 'calle', 'luz', 'bandera', 'gatos']) desliza(q(n), 0, 0)
    if (hilo) desliza(q('hilo'), 0, 0)
    desliza(q('lejos'), 0, -118, 0.4)
    desliza(q('cortina'), 0, y)
    q('mundo').setAttribute('transform', `translate(${cam[3].toFixed(2)} ${cam[4].toFixed(2)}) scale(${z.toFixed(4)})`)

    // ── el cielo ──
    // en vertical, en el hueco que deja el edificio a la izquierda
    if (vertical()) pon(q('luna'), { x: Math.max(26 * z1, (W / 2 - (MURO + 6) * z1) / 2), y: v.y0 + 26 * z1, sx: z1 * 0.8 })
    else pon(q('luna'), { x: W * 0.945, y: H * 0.17, sx: z1 * 0.95 })
    const largo = W + 160 * z1
    q('nube').style.transform = `translate3d(${((t * 6 * z1 + largo * 0.72) % largo) - 80 * z1}px,${(H * 0.12).toFixed(1)}px,0)`

    // ── quienes dicen adiós, mientras haya luz ──
    if (q('gente')._cerrada !== cerrada) {
      q('gente')._cerrada = cerrada
      duerme(q('gente'), cerrada)
      duerme(q('dentro'), cerrada)
    }
    if (!cerrada) {
      pintaDueno(q, t)
      pintaAyuda(q, t)
    }
    pon(q('haz'), { sx: 1, sy: Math.max(0.001, -y / VANO[1]), o: cerrada ? 0 : 1 })

    // ── el golpe ──
    const p = tramo(t, CIERRA, CIERRA + 0.6)
    for (let i = 0; i < 8; i++) {
      const l = i % 2 ? 1 : -1
      const k = i >> 1
      pon(q('po' + i), { x: l * (70 + k * 11 + (26 + 15 * k) * frena(p)), y: 4 - (3 + 7 * (k % 3)) * frena(p), sx: 0.5 + 0.9 * p, o: p <= 0 || p >= 1 ? 0 : 0.9 * (1 - p) })
    }

    // ── los focos del rótulo corren ──
    const par = Math.floor(t * 2.4) % 2
    ve(q('focosA'), par ? 1 : 0.25)
    ve(q('focosB'), par ? 0.25 : 1)

    // ── el clavo, su aro y el letrero ──
    const abre = rebota(tramo(t, CLAVA, CLAVA + 0.26))
    ve(q('aro'), t >= CLAVA ? 1 : 0)
    planta(q('aro'), CLAVO, { s: Math.max(0.01, abre) })
    ve(q('cartel'), t >= CAE ? 1 : 0)
    if (t >= CAE) planta(q('cartel'), CLAVO, { s: mezcla(0.35, 1, rebota(tramo(t, CAE, CAE + 0.24))), r: reloj.abre ? 5 * Math.exp(-s * 1.1) * Math.cos(s * 4.6) + 1.5 * Math.sin(s * 1.35) : meneo(t, vuelta) })

    pintaCasa(q, t, vuelta)

    // ── el gato: brinca con el golpe y luego se pone a jugar con el letrero ──
    const brinca = salto(tramo(t, CIERRA + 0.02, CIERRA + 0.42))
    const gx = 100
    const gy = 6 - 17 * brinca
    mueveGato(q, t, { n: 'gt', x: gx, y: gy, susto: golpe(t, CIERRA, 1.1), voltea: t > CAE && t < DURA ? 1 : 0.4 })
    const manotazo = entre(vuelta, 5.7, 6.05, 6.16, 6.5)
    ve(q('pata'), manotazo > 0.02 ? 1 : 0)
    if (manotazo > 0.02) {
      const a = [gx - 8, gy - 11]
      const b = [mezcla(gx - 11, 80, manotazo), mezcla(gy - 5, -30, manotazo)]
      forma(q('pata'), tubo([0, 0.25, 0.5, 0.75, 1].map((p) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p) + 3 * salto(p)]), (p) => 5.6 - p))
    }

    // ── el punto: jala la cortina, rebota y se queda de clavo ──
    pintaPunto(t, y, z)

    // ── lo que suena ──
    alLlegar(TIRONES[0][0], 'cortina')
    alLlegar(TIRONES[1][0], 'cortina', { tono: -2 })
    alLlegar(TIRONES[2][0], 'cortina', { tono: -4 })
    alLlegar(CIERRA, 'golpe')
    alLlegar(CLAVA, 'aro')
    alLlegar(CANTA, 'gracias')
    alLlegar(PRENDE, 'luz', { vol: 0.5 })
  }

  const D0 = 14 // el punto cuando es jaladera
  const D1 = ARO * 0.8 // y cuando es el centro del aro
  function dondePunto(t, y) {
    if (t < CIERRA) return [0, y + 0.5, D0]
    const p = tramo(t, CIERRA, CLAVA)
    return [0, mezcla(0, CLAVO[1], p) - 74 * salto(p), mezcla(D0, D1, suave(p))]
  }
  function pintaPunto(t, y, z) {
    const [px, py, d] = dondePunto(reduced || t >= CLAVA ? 99 : t, y)
    const [X, Y] = aPantalla([px, py])
    if (ancla) {
      const lado = d * z
      ancla.style.width = lado.toFixed(2) + 'px'
      ancla.style.transform = `translate(${(X - lado / 2).toFixed(2)}px,${(Y - lado / 2).toFixed(2)}px)`
    }
    if (reduced || t < 0.96 || t >= DURA) return
    // se estira cuando jala y cuando sube; se aplasta cuando pega
    const jala = TIRONES.reduce((a, [i, f]) => Math.max(a, campana(t, (i + f) / 2, 0.1)), 0)
    const aplasta = 0.42 * golpe(t, CIERRA, 0.09) + 0.3 * salto(tramo(t, 1.0, 1.18)) + 0.4 * golpe(t, CLAVA, 0.12)
    const vuela = t > CIERRA + 0.05 && t < CLAVA ? 0.34 * Math.abs(1 - 2 * tramo(t, CIERRA, CLAVA)) : 0
    const estira = 0.3 * jala + vuela
    const late = t > CLAVA ? 1 + 0.35 * Math.exp(-(t - CLAVA) * 8) * Math.cos((t - CLAVA) * 26) : 1
    mueve?.({ x: X, y: Y, d: d * z * late, r: 0, sx: (1 + aplasta) / (1 + estira), sy: (1 + estira) * (1 - aplasta * 0.7) })
  }

  let l = null
  function encuadra(y, arriba) {
    if (y !== undefined) [suelo, techo] = [y, arriba || 0]
    const caja = cont.getBoundingClientRect()
    ;[W, H] = [Math.max(1, caja.width || innerWidth), Math.max(1, caja.height || innerHeight)]
    const v = lugar()
    z1 = Math.min((v.y1 - v.y0) / CUADRO[1], v.w / CUADRO[0])
    if (!l) {
      l = monta(cont, { dur: 1e9, svg: dibuja, paso })
      l.cada = 4
      for (const x of l.vivos) if (x.el.closest('.s0i-capa:not(.s0i-viva), [data-n="cielo"]')) x.duerme = x.nunca = true
      const q = l.q
      pon(q('v0'), { x: -MURO - 4 - 330 })
      pon(q('v1'), { x: MURO + 62 })
      pon(q('ce0'), { x: -P_CERRO + 120 })
      pon(q('ce1'), { x: 120 })
      for (let i = 0; i < 6; i++) pon(q('pi' + i), { x: (i - 3) * 132, y: 20 })
      // el rótulo del negocio, del ancho que quepa
      const k = Math.min(0.84, (MURO * 2 - 16) / anchoRotulo(negocio))
      pon(q('rot'), { x: -300 * k, y: -186 + 53 * k, sx: k })
      q('vapor').style.opacity = 0
    }
    ajustaLetras(l.q('tabla'))
    for (const g of cont.querySelectorAll('[data-z]')) g.setAttribute('transform', `scale(${z1.toFixed(4)})`)
    for (const e of cont.querySelectorAll('.s0i-todo')) e.setAttribute('viewBox', `0 0 ${W} ${H}`)
    paso(l.q, ultimo)
  }
  encuadra()

  return {
    encuadra,
    /** Cambia lo que dice el letrero, mientras no se ve. */
    letrero(nuevas) {
      lineas = nuevas
      const tabla = l.q('tabla')
      tabla.querySelectorAll('text').forEach((x) => x.remove())
      tabla.insertAdjacentHTML('beforeend', rotula(lineas))
      ajustaLetras(tabla)
    },
    /** La puerta en la pantalla: su centro, por donde se entra, o a la altura que se pida (0, el piso). */
    puerta: (y = -VANO[1] / 2) => aPantalla([0, y]),
    /** Lo amarra el hilo; `seco`, sin verlo llegar. */
    amarra({ seco = false } = {}) {
      Object.assign(nudo, { en: ahora_ - (seco || reduced ? 2 : 0), libre: null })
      if (reduced) encuadra()
    },
    /** El punto lo suelta. Devuelve a los cuántos segundos ya enseña el celular. */
    suelta({ seco = false } = {}) {
      nudo.libre = ahora_ - (seco || reduced ? 9 : 0)
      if (reduced) encuadra()
      return 2.5
    },
    /** Como si nada: ni hilo ni celular. */
    libre() {
      Object.assign(nudo, { en: -99, libre: null })
      if (reduced) encuadra()
    },
    /** Dónde está el nudo en la pantalla. */
    nudo: () => aPantalla([-26, -58]),
    /** Le dieron un golpecito al letrero. */
    empuja() {
      if (t < CAE + 0.3) return
      empujon = t
      sonido.toca('toc', { vol: 0.5, tono: 5 })
    },
    destruir() {
      cont.innerHTML = ''
    },
  }
}
