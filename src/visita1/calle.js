import Trazo from '../core/trazo-vivo.js'
import { icoNicho } from '../icons/render.js'
import { barista, cantinero, coletas, taquero } from './local-gente.js'
import { QUIEN } from './local-negocio-gente.js'
import { L, mesero, raya } from './local-piezas.js'
import { P_CERRO, cerro, cuadra, empedrado } from './pueblo.js'
import { anchoRotulo, letrero } from './local.js'

// La calle de su negocio: la fachada con su rótulo, los vecinos, el cerro, el cielo y la cámara.
// Es el mismo lugar de día y de noche: lo decide el tema de la lámina (visita.css). Ahí pasan:
//   · la llegada (llegada.js): «Hoy no vendemos nada», Soma llega a su puerta
//   · la cortina (cortina.js): la despedida, cuando cierra
//
// Va por capas, como la intro: cada una es un dibujo quieto que se desliza entero. La gente y lo
// que se mueva lo pone cada escena en sus propias capas, con clase `s0i-viva`.

const { P, T, G, monta, pon, ve } = Trazo

// ── Medidas, con el piso en y = 0 y la puerta al centro ──
export const VANO = [190, 146]
export const MURO = 118 // de la mitad a la orilla
export const TECHO = -298
const [vw, vh] = VANO
const m = vw / 2

/** Quién ayuda en cada giro: la misma persona que atiende adentro. En los demás atiende el dueño, y le ayuda ella. */
const AYUDA = { ...QUIEN, restaurante: mesero, bar: cantinero, cafeteria: barista, taqueria: taquero, general: coletas }
export const quienAyuda = (giro) => AYUDA[giro] || coletas
/** En comida y en tiendas el dueño y quien le ayuda traen mandil. */
export const deMandil = (familia) => familia === 'comida' || familia === 'tiendas'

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

/** Una capa: un dibujo con su nombre. Las que llevan `data-fija` se mueven con la calle. */
export const capa = (n, dentro, cls = '', fija = true) => `<svg class="s0i-capa ${cls}" data-n="${n}"${fija ? ' data-fija' : ''}><g data-z>${dentro}</g></svg>`
/** Una ventanita: lo de adentro no se sale de ese rectángulo. */
export const recorte = ([x, y, w, h], dentro) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" style="overflow:hidden">${dentro}</svg>`
/** Lo que se ve por la puerta. */
export const porLaPuerta = (dentro) => recorte([-m, -vh, vw, vh], dentro)

/** El cielo: las estrellas y la luna; de día, el sol. */
export function cieloDe() {
  const estrellas = Array.from({ length: 16 }, (_, i) => `<circle class="lleno s0i-estrella" cx="${((i * 37 + 11) % 100).toFixed(1)}%" cy="${(3 + ((i * 53) % 34)).toFixed(1)}%" r="${(0.8 + ((i * 7) % 5) * 0.22).toFixed(2)}" opacity="${(0.25 + ((i * 3) % 5) * 0.1).toFixed(2)}"/>`).join('')
  return `<svg class="s0i-todo" data-n="cielo">${estrellas}${G('luna', '<circle class="s0i-halo" r="46"/>' + T(P.circ(0, 0, 24, 18), { cls: 'ln s0i-luna', amp: 0.4 }) + raya([P.arco(-7, -6, 5, 20, 300, 7), P.arco(8, 5, 3.4, 0, 280, 6)], 'ln fino tenue s0i-crater', 0.2) + G('rayos', raya(Array.from({ length: 12 }, (_, i) => ((g, l) => L(Math.cos(g) * 32, Math.sin(g) * 32, Math.cos(g) * l, Math.sin(g) * l, 2))((i / 12) * Math.PI * 2, i % 2 ? 39 : 45)), 'ln fino s0i-rayo', 0.2)))}</svg>`
}
export const nubeDe = () => capa('nube', raya([P.suave([[-44, 0], [-30, -7], [-14, -4], [2, -11], [20, -5], [44, 0]]), L(-26, 6, 30, 6, 4)], 'ln fino', 0.6), 's0i-lejos', false)

/** Las capas quietas de esa calle, por nombre: cada escena las acomoda entre las suyas. */
export function capas({ giro, familia, icono, negocio }) {
  const ventana = (x) => T(P.rect(x, -284, 50, 62, 2), { cls: 'ln tapa', amp: 0.25 })
  return {
    cielo: cieloDe(),
    nube: nubeDe(),
    lejos: capa('lejos', [0, 1].map((i) => G('ce' + i, cerro())).join(''), 's0i-lejos', false),
    vecinos: capa('vecinos', G('v0', cuadra(0, 'v0')) + G('v1', cuadra(0, 'v1')), 's0i-casas'),
    // el cuarto con la luz prendida
    dentro: capa(
      'dentro',
      T(P.rect(-m - 2, -vh - 2, vw + 4, vh + 4, 0), { cls: 'cl-cuarto', amp: 0 }) +
        raya([L(-m, -112, m, -112), L(-m, -78, m, -78)], 'ln fino') +
        T([-84, -70, -52, -38, 30, 46, 62, 80].map((x, i) => (i % 3 ? P.rect(x - 5, -112 - 13 - (i % 2) * 5, 10, 13 + (i % 2) * 5, 2) : P.circ(x, -119, 6, 9))), { cls: 'ln fino tapa', amp: 0.2 }) +
        T([-80, -62, -46, 26, 42, 60, 76].map((x, i) => (i % 2 ? P.rect(x - 6, -78 - 16, 12, 16, 1.5) : P.poli([[x - 5, -78], [x - 6, -90], [x, -97], [x + 6, -90], [x + 5, -78]], true))), { cls: 'ln fino tapa', amp: 0.2 }) +
        T(P.poli([[-9, -146], [9, -146], [60, 0], [-60, 0]], true), { cls: 'cl-cono', amp: 0 }),
    ),
    // con el hueco de la puerta
    fachada: capa(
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
    ),
    rotulo: capa('rotulo', `<g data-n="rot">${letrero(negocio, false)}</g>`, 'cl-fachada'),
    // la banqueta y la calle
    calle: capa(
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
    ),
    // el rótulo que sobresale, con lo del giro
    bandera: capa('bandera', raya([L(MURO, -196, MURO + 30, -196), L(MURO + 9, -196, MURO + 9, -190, 2), L(MURO + 27, -196, MURO + 27, -190, 2)], 'ln', 0.15) + T(P.circ(MURO + 18, -174, 16, 16), { cls: 'ln tapa', amp: 0.25 }) + (icono ? icoNicho(icono).replace('<svg', `<svg x="${MURO + 7}" y="-185" width="22" height="22"`) : ''), 'cl-fachada'),
  }
}

const quieta = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
/** Lo que se repite en la calle: las casas de los lados, los cerros, las piedras; y el rótulo, del ancho que quepa. */
function enLaCalle(q, negocio) {
  pon(q('v0'), { x: -MURO - 4 - 330 })
  pon(q('v1'), { x: MURO + 62 })
  pon(q('ce0'), { x: -P_CERRO + 120 })
  pon(q('ce1'), { x: 120 })
  for (let i = 0; i < 6; i++) pon(q('pi' + i), { x: (i - 3) * 132, y: 20 })
  const k = Math.min(0.84, (MURO * 2 - 16) / anchoRotulo(negocio))
  pon(q('rot'), { x: -300 * k, y: -186 + 53 * k, sx: k })
}

/**
 * La cámara de esa calle. `dibuja()` devuelve las capas de la escena y `paso(q, s)` la mueve; se
 * monta en el primer `encuadra`. `cuadro(vertical)` es lo que siempre tiene que caber: ancho, alto y
 * cuánto se ve por debajo del piso. `coloca(q)` acomoda lo que se repite (las casas, los cerros, las
 * piedras): si la escena es en otro lugar, trae el suyo. `donde(W, H)`, si se da, es el hueco donde cabe
 * el cuadro: { x, y0, y1, w }; sin él, el de las láminas, que dejan el otro lado para el texto.
 */
export function creaCalle(cont, { negocio, cuadro = () => [268, 322, 18], dibuja, paso, coloca = enLaCalle, donde, alMontar, alEncuadrar }) {
  let [W, H] = [1440, 810]
  let suelo = 0 // en vertical, dónde empieza el texto
  let techo = 0 // y dónde termina el encabezado
  let z1 = 1
  let cam = [0, 0, 1, 0, 0]
  let l = null
  let fijas = []
  let ultimo = 0 // el último segundo que dio el motor
  const vertical = () => W < H
  const lugar = () => donde ? donde(W, H) : (vertical() ? { x: W / 2, y0: techo || H * 0.08, y1: Math.max(H * 0.3, (suelo || H * 0.5) - 8), w: W } : { x: W * 0.745, y0: techo || H * 0.09, y1: H * 0.915, w: W * 0.47 })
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
  /** Coloca la cámara y con ella la calle entera. `acerca` es 1 cuando el cuadro cabe justo; el piso no se mueve. */
  function camara(q, t, acerca = 1, tiembla = 0) {
    const v = lugar()
    const [, alto, debajo] = cuadro(vertical())
    const z = z1 * acerca
    cam = [0, 0, z, v.x, (v.y0 + v.y1) / 2 + (alto / 2 - debajo) * z1 + tiembla * z]
    for (const el of fijas) desliza(el, 0, 0)
    // en vertical la torre de la iglesia caía justo sobre la luna: se queda detrás del edificio
    desliza(q('lejos'), vertical() ? Math.max(0, Math.min(64, 302 - W / 2 / z1)) : 0, -118, 0.4)
    q('mundo')?.setAttribute('transform', `translate(${cam[3].toFixed(2)} ${cam[4].toFixed(2)}) scale(${z.toFixed(4)})`)
    // el cielo: en vertical, en el hueco que deja el edificio a la izquierda
    if (vertical()) pon(q('luna'), { x: Math.max(26 * z1, (W / 2 - (MURO + 6) * z1) / 2), y: v.y0 + 26 * z1, sx: z1 * 0.8 })
    else pon(q('luna'), { x: W * 0.945, y: H * 0.17, sx: z1 * 0.95 })
    pon(q('rayos'), { r: t * 5 })
    const largo = W + 160 * z1
    q('nube').style.transform = `translate3d(${((t * 6 * z1 + largo * 0.72) % largo) - 80 * z1}px,${(H * 0.12).toFixed(1)}px,0)`
    // los focos del rótulo corren
    if (!q('focosA')) return
    const par = Math.floor(t * 2.4) % 2
    ve(q('focosA'), par ? 1 : 0.25)
    ve(q('focosB'), par ? 0.25 : 1)
  }

  function encuadra(y, arriba) {
    if (y !== undefined) [suelo, techo] = [y, arriba || 0]
    const caja = cont.getBoundingClientRect()
    ;[W, H] = [Math.max(1, caja.width || innerWidth), Math.max(1, caja.height || innerHeight)]
    const v = lugar()
    const [ancho, alto] = cuadro(vertical())
    z1 = Math.min((v.y1 - v.y0) / alto, v.w / ancho)
    if (!l) {
      l = monta(cont, { dur: 1e9, svg: dibuja, paso: (q, s) => ((ultimo = s), l && paso(q, s)) })
      l.cada = 4
      for (const x of l.vivos) if (x.el.closest('.s0i-capa:not(.s0i-viva), [data-n="cielo"]')) x.duerme = x.nunca = true
      fijas = [...cont.querySelectorAll('[data-fija]')]
      const q = l.q
      coloca(q, negocio)
      alMontar?.(q)
    }
    alEncuadrar?.(l.q)
    for (const g of cont.querySelectorAll('[data-z]')) g.setAttribute('transform', `scale(${z1.toFixed(4)})`)
    for (const e of cont.querySelectorAll('.s0i-todo')) e.setAttribute('viewBox', `0 0 ${W} ${H}`)
    paso(l.q, ultimo)
    // sin movimiento el motor pinta una sola vez: lo que acaba de cambiar de forma se dibuja otra vez
    if (quieta) Trazo.modo('suave')
  }

  return {
    encuadra,
    camara,
    desliza,
    planta,
    aPantalla,
    vertical,
    lugar,
    /** El acercamiento de ahora y el del cuadro, en pixeles por unidad. */
    get z() {
      return cam[2]
    },
    get z1() {
      return z1
    },
    get q() {
      return l?.q
    },
    get ancho() {
      return W
    },
  }
}
