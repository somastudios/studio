import gsap from 'gsap'
import Trazo from '../core/trazo-vivo.js'
import { esc, nombreLetrero } from '../app/util.js'
import { sonido } from '../core/sonido.js'
import { LOCALES } from './local-registro.js'
import { TABLETA, destello, gato, mueveGato, recuerdaPoses, sala } from './local-piezas.js'

// «Por dentro»: el negocio de quien nos recibe, en corte, como una casa de muñecas. Va detrás de
// las cartas de la primera visita. El punto toca la puerta, la fachada se abre, todos voltean a
// ver quién llegó y cada pregunta es la cámara entrando a un cuarto donde a alguien le está
// pasando justo eso.
//
// - Contesta «sí»: un hilo rojo sale del cruce de los muros, amarra la escena y se queda.
// - «A veces»: el hilo llega, pero cuelga flojo.
// - «No»: se apaga la luz del cuarto.
// - «¿Cuál le pesa más?»: la cámara se abre y se ve todo el local, con sus hilos.
// - Al elegir, la cámara entra a ese problema y el punto se para ahí.
// - En la propuesta (diagnostico.js), el punto suelta el hilo: la luz parpadea y es la misma gente
//   en el mismo cuarto, ya sin el problema. Al final alguien enseña el celular y la cámara se mete.
// - En la segunda visita (visita2/sistema.js) es al revés: el sistema sale de la mano de quien lo
//   enseña y la cámara se recorre para que los dos quepan.
//
// Aquí viven la cámara, las luces, los hilos y la fachada, iguales para todos. Lo que hay adentro
// (los cuartos, la gente y lo que le pasa) es de cada giro y está en `local-giros.js`. Un giro nuevo,
// mientras no tenga el suyo, usa el general.

const { P, D, T, G, lento, madeja, tramo, mezcla, salto, suave, frena, rebota, golpe, sacude, monta, pon, traza, ve, forma, duerme } = Trazo

const CRUCE = [323, 190] // donde se cruzan los muros: ahí se junta todo
const EDIFICIO = { x: 300, y: 152, w: 656, h: 500 }
const PARPADEO = 0.3 // del golpe del punto a que se ve la escena resuelta
const L = (x1, y1, x2, y2, n) => P.linea(x1, y1, x2, y2, n)
/** Arranca con ganas y llega suave. */
const viaje = (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2)

// Cada local montado recorta con sus propios nombres: la lámina de las cartas ya escondida no
// recorta nada, y si dos comparten nombre el navegador usa el de la primera.
let montados = 0

const medidas = (negocio) => {
  const n = nombreLetrero(negocio || 'Su negocio').toUpperCase()
  const cuerpo = Math.min(42, 380 / (n.length * 0.46))
  return { n, cuerpo, w: Math.max(150, n.length * cuerpo * 0.46 + 52) }
}
/** Lo que mide de ancho el rótulo de ese negocio. */
export const anchoRotulo = (negocio) => medidas(negocio).w
/** El rótulo de focos del negocio, centrado en x = 300 y de y = −80 a −26. También sale en la despedida.
 *  Con `porPieza`, cada foco y cada letra se prende aparte: llevan `data-foco` (de 0 a 1, de izquierda a derecha) y `data-letra`. */
export function letrero(negocio, postes = true, porPieza = false) {
  const { n, cuerpo, w } = medidas(negocio)
  const x = 300 - w / 2
  const suelto = () => {
    const k = Math.round(w / 15)
    return Array.from({ length: (k + 1) * 2 }, (_, i) => `<circle class="lleno" data-foco="${((i >> 1) / k).toFixed(3)}" cx="${(x + (w * (i >> 1)) / k).toFixed(1)}" cy="${i % 2 ? -26 : -80}" r="2.1"/>`).join('')
  }
  const focos = (par) => {
    const k = Math.round(w / 15)
    const fila = Array.from({ length: k + 1 }, (_, i) => i).filter((i) => (i % 2 === 0) === par)
    return T([...fila.map((i) => P.circ(x + (w * i) / k, -80, 2.1, 6)), ...fila.map((i) => P.circ(x + (w * (k - i)) / k, -26, 2.1, 6))], { cls: 'lleno', amp: 0.1 })
  }
  return (
    (postes ? T([L(300 - w * 0.32, -26, 300 - w * 0.32, -8), L(300 + w * 0.32, -26, 300 + w * 0.32, -8)], { cls: 'ln', amp: 0.2 }) : '') +
    T(P.rect(x, -80, w, 54, 5), { cls: 'ln tapa gordo', amp: 0.3 }) +
    (porPieza ? suelto() : G('focosA', focos(true)) + G('focosB', focos(false))) +
    `<text class="lo-nombre" x="300" y="${(-53 + cuerpo * 0.345).toFixed(1)}" font-size="${cuerpo.toFixed(1)}">${porPieza ? [...n].map((c) => `<tspan data-letra>${esc(c)}</tspan>`).join('') : esc(n)}</text>`
  )
}

const armazon = () =>
  // la banqueta y los postes de la calle
  T([L(-700, 389, -8, 389), L(608, 389, 1300, 389)], { cls: 'ln', amp: 0.4 }) +
  T([L(664, 389, 664, 262), P.suave([[664, 262], [664, 250], [652, 248]])], { cls: 'ln', amp: 0.3 }) +
  T(P.poli([[644, 248], [660, 248], [656, 258], [648, 258]], true), { cls: 'ln tapa', amp: 0.2 }) +
  T(P.poli([[646, 259], [658, 259], [688, 388], [616, 388]], true), { cls: 'cono', amp: 0.2 }) +
  gato() +
  // el entrepiso, los muros y el marco
  T(P.rect(-8, 186, 616, 8, 1), { cls: 'ln tapa', amp: 0.2 }) +
  G('muroA', T(P.rect(319, -8, 8, 194, 0.5), { cls: 'ln tapa', amp: 0.15 })) +
  G('muroB', T(P.rect(319, 194, 8, 188, 0.5), { cls: 'ln tapa', amp: 0.15 })) +
  T(P.poli([[-8, -8], [608, -8], [608, 388], [-8, 388]], true), { cls: 'ln gordo', amp: 0.3 }) +
  T(L(-8, 380.5, 608, 380.5), { cls: 'ln', amp: 0.2 })

/**
 * Monta en `cont` el local de ese giro. `respuestas` es { id: 'si' | 'aveces' | 'no' }; `cerrado` lo deja con
 * la fachada puesta, listo para `abre`. Con `solo` (una lista de problemas) monta nada más esas
 * escenas; con `conDia` se le suma lo que se ve en cada cuarto un día cualquiera, para que ninguno
 * salga vacío (y con `lleno`, se ve junto a lo que marcó). Con `resueltas` monta también cómo quedan sin el problema. `principal` es la que
 * siempre se ve en su cuarto cuando todo el local está a la vista, aunque ahí pasen varias cosas.
 */
export function montaLocal(cont, { giro = 'restaurante', negocio = '', respuestas = {}, reduced = false, cerrado = false, solo = null, conDia = false, lleno = false, resueltas = false, principal = null } = {}) {
  const { CUARTOS, DIA, ESCENAS, RESUELTAS, CABEZAS, DOBLE, CORTINA, fachada } = LOCALES[giro] || LOCALES.general
  // si nada de lo que marcó tiene escena, el local sigue vivo con un día cualquiera
  const dia = Object.values(DIA)
  const pedidas = Object.keys(ESCENAS).filter((id) => !solo || solo.includes(id) || (conDia && dia.includes(id)))
  const IDS = pedidas.length ? pedidas : Object.keys(ESCENAS)
  const recorte = `lo${++montados}-`
  const final = (id) => (resueltas && RESUELTAS[id]) || null
  cont.innerHTML = `<svg class="tv cine lo" aria-hidden="true"></svg><div class="lo-velo"></div>${cerrado ? '<div class="lo-fachada'+(CORTINA ? ' lo-fachada--cortina' : '')+'"><div class="lo-hoja"><svg class="tv cine lo" viewBox="-8 -8 308 396"></svg></div><div class="lo-hoja"><svg class="tv cine lo" viewBox="300 -8 308 396"></svg></div></div>' : ''}<i class="lo-ancla"></i>`
  const svg = cont.querySelector('.lo')
  const hojas = [...cont.querySelectorAll('.lo-hoja')]
  const ancla = cont.querySelector('.lo-ancla')
  const velo = cont.querySelector('.lo-velo')
  const pre = Object.fromEntries(IDS.map((id, i) => [id, `${recorte}s${i}_`]))
  const resp = {}
  for (const id of IDS) if (respuestas[id]) resp[id] = { r: respuestas[id], t: -99 }

  let W = 1440
  let H = 810
  let suelo = 0
  let ya = 0 // el segundo del último cuadro
  let primero = true
  let modo = 'frente' // frente: todo al centro · general: todo, a un lado · carta: una escena
  let activa = null
  let elegida = null
  let dormido = cerrado // nadie se mueve hasta que se abre
  let volteo = -99 // cuándo voltearon todos
  let tocan = -99 // el último toc
  let deja = null // lo que estaba prendido antes de viajar
  let antesDe = new Set()
  const desde = {}
  const op = {}
  const luz = {}
  const hilo = {}
  const sueltas = {} // a cuáles ya les soltó el hilo el punto, y cuándo
  let quieto = false // nadie lo ve: no se calcula
  let dentro = false // la cámara se está metiendo al celular
  let fuera = 0 // desde cuándo está afuera el aparato de verdad, junto a quien lo enseña
  const gente = {} // el hombro de quien enseña el aparato en cada escena
  const junto = (id) => final(id).junto || gente[id] // quien se queda a la vista cuando sale el de verdad
  let ultima = null // con todo a la vista: la última que soltó el punto
  let Q = null
  let abierto = 1 // 0 en una escena, 1 con todo el local a la vista
  const cam = { de: [300, 152, 1, 720, 405], a: [300, 152, 1, 720, 405], t: -99, dur: 0.01, vivo: null, meta: null }

  // ── Encuadres: [x, y del mundo, acercamiento, x, y de la pantalla] ──
  const vertical = () => W < H
  // en vertical el dibujo va de la barra de arriba a donde empieza el texto (`suelo`)
  const arriba = () => {
    const [y0, y1] = [H * 0.062, Math.max(H * 0.2, suelo || H * 0.46)]
    return { x: W * 0.5, y: (y0 + y1) / 2, w: W, h: y1 - y0 }
  }
  const ventana = () => (vertical() ? arriba() : { x: W * 0.755, y: H * 0.5, w: W * 0.48, h: H * 0.86 })
  const enEscena = (id) => {
    let [x, y, ancho] = (sueltas[id] && final(id)?.foco) || ESCENAS[id].foco
    const v = ventana()
    const z = Math.min(v.w / ancho, v.h / (ancho * 0.78))
    if (sueltas[id]) {
      // el aparato que van a enseñar cabe completo: si no, la cámara se corre lo que falte
      const [cx, , cw] = celu(id)
      const [izq, der] = [x + ((vertical() ? 0 : W * 0.5) - v.x) / z, x + (W - v.x) / z]
      x += Math.max(0, cx + cw / 2 + 8 - der) - Math.max(0, izq - (cx - cw / 2 - 8))
    }
    return [x, y, z, v.x, v.y]
  }
  const enGeneral = () => {
    const v = ventana()
    return [EDIFICIO.x, EDIFICIO.y, Math.min((v.w * 0.97) / EDIFICIO.w, v.h / EDIFICIO.h), v.x, v.y]
  }
  const deFrente = () => [EDIFICIO.x, EDIFICIO.y, Math.min((W * 0.88) / EDIFICIO.w, (H * 0.8) / EDIFICIO.h), W / 2, H * 0.52]

  /** ¿Se asoma ese cuarto en el cuadro de la cámara? (El lado del texto no cuenta: ahí todo está a oscuras.) */
  function alcanzaAVer(c) {
    const [x, y, z, px, py] = cam.vivo
    const [rx, ry, rw, rh] = CUARTOS[c].caja
    const [x0, x1] = [px + (rx - x) * z, px + (rx + rw - x) * z]
    const [y0, y1] = [py + (ry - y) * z, py + (ry + rh - y) * z]
    return x1 > (vertical() ? 0 : W * 0.46) && x0 < W && y1 > H * 0.06 && y0 < (vertical() ? suelo || H * 0.47 : H * 0.94)
  }

  const marcadas = () => IDS.filter((id) => resp[id] && resp[id].r !== 'no')

  const enCamino = (t) => !!deja && t < cam.t + cam.dur * 0.55
  /** Qué escenas se ven: la de la carta, o una por cuarto si se ve todo. */
  function visibles(t) {
    if (modo === 'carta' && activa) {
      const s = new Set([activa])
      // de donde viene se queda prendido hasta que la cámara ya va a medio camino
      if (enCamino(t)) for (const id of deja) if (!ESCENAS[id].cuartos.some((c) => ESCENAS[activa].cuartos.includes(c))) s.add(id)
      return s
    }
    const s = new Set()
    const ocupados = new Set()
    const mete = (id) => {
      const c = ESCENAS[id].cuartos
      if (c.some((x) => ocupados.has(x))) return
      c.forEach((x) => ocupados.add(x))
      s.add(id)
    }
    if (elegida) mete(elegida)
    if (principal && resp[principal]) mete(principal)
    marcadas().sort((a, b) => resp[b].t - resp[a].t).forEach(mete)
    if (!s.size || lleno) dia.filter((id) => IDS.includes(id)).forEach(mete)
    return s
  }

  function segundo(id, t) {
    const e = ESCENAS[id]
    // quieto (movimiento reducido o una foto de prueba): el instante que mejor cuenta la escena
    if (reduced || (globalThis.__fijo && t === 100)) return e.cartel
    if (dormido || desde[id] === undefined) desde[id] = t
    return Math.max(0, t - desde[id]) % e.dur
  }

  /** Los segundos que lleva la escena ya resuelta; negativo mientras sigue el problema. */
  /** Dónde queda el aparato que enseñan al final, según corra en un celular o en una tableta. */
  const celu = (id) => {
    const c = final(id).celu
    const s = (c[2] / 19) * 0.9
    return sueltas[id]?.tableta ? [c[0], c[1], TABLETA[0] * s, TABLETA[1] * s] : c
  }
  const feliz = (id, t) => (sueltas[id] ? (reduced ? final(id).fin : t - sueltas[id].t - PARPADEO) : -1)

  let salta = false
  function paso(q, t) {
    Q = q
    if (quieto) return
    const seco = primero || reduced || Math.abs(t - ya) > 1
    // con todo el local a la vista la gente es chiquita: se mueve un cuadro sí y uno no
    if (!seco && modo === 'general' && t > cam.t + cam.dur + 0.2 && (salta = !salta)) return
    const dt = seco ? 1 : Math.max(0, t - ya)
    ya = t
    primero = false
    const sigue = (v, a, rapido) => (seco ? a : v + (a - v) * (1 - Math.exp(-dt * rapido)))

    // la sorpresa: al abrirse la fachada todos voltean; al amarrarse un hilo, da el tirón
    const quien = activa && resp[activa]
    const tiron = quien && quien.r === 'si' ? t - quien.t : 99
    const libre = activa && sueltas[activa] ? t - sueltas[activa].t : -1 // desde que se soltó el hilo
    const suelto = activa ? libre : ultima && sueltas[ultima] ? t - sueltas[ultima].t : -1 // lo mismo, también de lejos
    sala.susto = reduced ? 0 : Math.max(suave(tramo(t, volteo, volteo + 0.09)) * (1 - suave(tramo(t, volteo + 0.62, volteo + 0.8))), 0.85 * golpe(tiron, 0.17, 0.5), 0.85 * golpe(suelto, 0, 0.5))

    // de lejos no se les ven los ojos: por eso, además, un «!» encima de cada uno
    const alto = reduced ? 0 : rebota(tramo(t, volteo, volteo + 0.16)) * (1 - tramo(t, volteo + 0.66, volteo + 0.76))
    duerme(q('sustos'), alto < 0.01)
    if (alto >= 0.01) CABEZAS.forEach(([x, y], i) => pon(q('su' + i), { x, y: y - 5 * alto + 1.2 * Math.sin(t * 30 + i), sx: 0.6 + 0.75 * alto, r: i % 2 ? 7 : -7, o: Math.min(1, alto * 2) }))

    // ── la cámara ──
    const u = seco ? 1 : viaje(tramo(t, cam.t, cam.t + cam.dur))
    const [a, b] = [cam.de, cam.a]
    const z = a[2] * Math.pow(b[2] / a[2], u)
    const s = Math.abs(b[2] - a[2]) < 0.02 ? u : (1 / z - 1 / a[2]) / (1 / b[2] - 1 / a[2])
    // entre dos escenas se echa tantito para atrás a medio camino
    const lejos = Math.hypot(b[0] - a[0], b[1] - a[1]) / 300
    const respira = 1 - Math.min(0.3, 0.26 * lejos) * Math.sin(Math.PI * u) * (modo === 'carta' ? 1 : 0)
    const empuja = modo === 'carta' && !seco && !dentro ? 1 + 0.045 * suave(tramo(t, cam.t + cam.dur, cam.t + cam.dur + 9)) : 1
    cam.vivo = [mezcla(a[0], b[0], s), mezcla(a[1], b[1], s), z * respira * empuja, mezcla(a[3], b[3], u), mezcla(a[4], b[4], u)]
    const [cx, cy, cz, px, py] = cam.vivo
    // en una escena la cámara va en la mano (flota tantito) y el tirón del hilo la sacude
    const flota = reduced || modo !== 'carta' || dentro ? 0 : fuera ? suave(tramo(t, fuera, fuera + 2.5)) : libre < 0 ? 1 : 1 - suave(tramo(libre, 0.3, final(activa).fin))
    const golpeX = reduced ? 0 : sacude(tiron, 0.19, 9, 0.34) + sacude(libre, 0, 8, 0.3)
    const golpeY = reduced ? 0 : sacude(tiron, 0.21, 6, 0.3) + sacude(libre, 0.02, 6, 0.26)
    q('mundo').setAttribute('transform', `translate(${(px + golpeX).toFixed(2)} ${(py + golpeY).toFixed(2)}) scale(${cz.toFixed(4)}) translate(${(-cx - 0.9 * Math.sin(t * 0.55) * flota).toFixed(2)} ${(-cy - 0.7 * Math.cos(t * 0.43) * flota).toFixed(2)})`)
    abierto = sigue(abierto, modo === 'carta' ? 0 : 1, 8)

    // ── las luces y la gente ──
    const ven = visibles(t)
    // con la cámara ya parada en una escena, los cuartos que no se ven ni se calculan
    const quieta = modo === 'carta' && !seco && t > cam.t + cam.dur + 0.1
    const M = marcadas()
    const prendidos = new Set([...ven].flatMap((id) => ESCENAS[id].cuartos))
    // la escena que pasa en dos cuartos trae sus propios muebles y un muro con ventanita
    const doble = !!DOBLE && (op[DOBLE.id] ?? 0) > 0.5
    for (const c in CUARTOS) {
      const apagada = modo === 'carta' && activa && resp[activa]?.r === 'no' && t - resp[activa].t < 1.2
      luz[c] = sigue(luz[c] ?? 0, prendidos.has(c) && !apagada ? 1 : 0, apagada ? 26 : 9)
      ve(q('cu_' + c), mezcla(modo === 'carta' ? 0.2 : 0.34, 1, luz[c]))
      ve(q('luz_' + c), luz[c])
      const lejosDeAqui = quieta && !prendidos.has(c) && !alcanzaAVer(c)
      duerme(q('cu_' + c), lejosDeAqui)
      duerme(q('fr_' + c), lejosDeAqui || (doble && DOBLE.tapa.includes(c)))
      if (!lejosDeAqui && (luz[c] > 0.02 || seco)) CUARTOS[c].paso?.(q, t)
      // profundidad: lo del fondo se mueve menos que la gente cuando la cámara viaja
      const [rx, , rw] = CUARTOS[c].caja
      pon(q('cu_' + c), { x: Math.max(-14, Math.min(14, (cx - rx - rw / 2) * 0.06)) * (modo === 'carta' ? 1 : 0) })
    }
    for (const id of IDS) {
      const seApaga = id === activa && modo === 'carta' && resp[id]?.r === 'no' && t - resp[id].t < 1.2
      op[id] = sigue(op[id] ?? 0, ven.has(id) ? (seApaga ? 0.28 : 1) : 0, 13)
      const g = q('es_' + id)
      const enc = q('en_' + id)
      const duerme_ = op[id] < 0.03
      duerme(g, duerme_)
      if (enc) duerme(enc, duerme_)
      if (duerme_) continue
      const e = ESCENAS[id]
      const k = resp[id]?.r === 'si' ? t - resp[id].t : 99
      const jala = reduced ? 0 : golpe(k, 0.19, 0.32)
      // al soltarse el hilo la luz parpadea: a oscuras se cambia el problema por cómo queda
      const luego = feliz(id, t)
      const parpadea = reduced || luego < -PARPADEO ? 0 : salto(tramo(luego, -PARPADEO + 0.08, PARPADEO - 0.08))
      for (const x of enc ? [g, enc] : [g]) {
        pon(x, { ox: e.nudo[0], oy: e.nudo[1], sx: 1 - 0.05 * jala, sy: 1 + 0.03 * jala, y: -2.4 * jala })
        ve(x, op[id] * (1 - 0.94 * parpadea))
      }
      const otra = sueltas[id]?.otra
      if (final(id)) duerme(q('re_' + id), luego < 0 && !otra)
      if (luego < 0 && otra) {
        // otra vuelta: se queda como estaba hasta que la luz se va
        sala.tableta = sueltas[id].tableta
        final(id).paso(q, final(id).fin + 1 + t - sueltas[id].t, pre[id])
        continue
      }
      if (luego < 0) {
        e.paso(q, segundo(id, t), pre[id])
        continue
      }
      if (!sueltas[id].ya) {
        sueltas[id].ya = true
        recuerdaPoses()
        // El hilo se suelta en cualquier momento del bucle, y ahí puede haber alguien fuera de
        // cuadro o algo escondido. Se vuelve al primer instante: la resuelta siempre arranca igual.
        e.paso(q, 0, pre[id])
      }
      final(id).quita.forEach((n) => ve(q(pre[id] + n), 0))
      sala.funde = seco ? 1 : tramo(luego, 0, 0.24)
      sala.tableta = sueltas[id].tableta
      sala.celu = final(id).celu
      sala.quien = null
      final(id).paso(q, luego, pre[id])
      if (sala.quien) gente[id] = sala.quien
      sala.celu = null
      sala.funde = 1
    }
    ve(q('muroB'), doble ? 0 : 1)
    duerme(q('letrero'), quieta)
    duerme(q('gato'), quieta)
    if (!quieta) mueveGato(q, t, { x: 636, y: 388, susto: reduced ? 0 : Math.max(sala.susto, golpe(t, tocan, 0.5)) })
    ve(q('focosA'), 0.35 + 0.65 * (Math.sin(t * 5) > 0 ? 1 : 0))
    ve(q('focosB'), 0.35 + 0.65 * (Math.sin(t * 5) > 0 ? 0 : 1))

    // ── los hilos ──
    // en una escena se ve solo el suyo; con todo el local a la vista, todos (o se enciende uno)
    q('hilos').style.setProperty('--cuerda', mezcla(1.7, 2.3, abierto).toFixed(2))
    IDS.forEach((id, i) => {
      const r = resp[id]
      const hay = r && r.r !== 'no'
      // soltado: las vueltas se abren y se caen, y la cuerda regresa de un latigazo
      const ks = sueltas[id] ? (seco ? 99 : t - sueltas[id].t) : -1
      if (ks > 0.5 || sueltas[id]?.sinHilo) return hilo[id] !== 0 && ((hilo[id] = 0), duerme(q('hi' + i), true))
      const afloja = suave(tramo(ks, 0, 0.3))
      hilo[id] = sigue(hilo[id] ?? 0, !hay ? 0 : modo === 'carta' ? (id === activa || (enCamino(t) && deja.includes(id)) ? 1 : 0) : elegida && elegida !== id ? 0.25 : 1, 14)
      if (hay && id === activa && t - r.t < 0.3) hilo[id] = 1
      duerme(q('hi' + i), hilo[id] < 0.02)
      if (hilo[id] < 0.02 || !hay) return
      const e = ESCENAS[id]
      const k = seco ? 99 : t - r.t
      const flojo = r.r === 'aveces'
      const punta = [mezcla(e.amarre[0], e.ata[0], abierto), mezcla(e.amarre[1], e.ata[1], abierto)]
      const centro = [mezcla(e.nudo[0], e.ata[0], abierto), mezcla(e.nudo[1], e.ata[1], abierto)]
      const llega = frena(tramo(k, 0, 0.2))
      const aprieta = flojo ? 0.35 : rebota(tramo(k, 0.16, 0.42))
      const nervio = (flojo ? 0 : 5 * Math.exp(-7 * Math.max(0, k - 0.19)) * Math.sin((k - 0.19) * 75) * (k > 0.19 ? 1 : 0)) + 17 * afloja * Math.sin(ks * 26) + (elegida === id && !reduced ? 1.5 * Math.sin(t * 46) : 0)
      const d = Math.hypot(punta[0] - CRUCE[0], punta[1] - CRUCE[1]) || 1
      const n = [-(punta[1] - CRUCE[1]) / d, (punta[0] - CRUCE[0]) / d]
      const cuelga = mezcla(30, flojo ? 24 : 3, aprieta) * Math.min(1, d / 120)
      forma(
        q('cu' + i),
        Array.from({ length: 15 }, (_, j) => {
          const p = j / 14
          const onda = nervio * Math.sin(p * Math.PI * 3) + (flojo ? 2.2 : 0.7) * Math.sin(p * 5 + t * 1.8 + i) * Math.sin(p * Math.PI)
          return [mezcla(CRUCE[0], punta[0], p) + n[0] * onda, mezcla(CRUCE[1], punta[1], p) + n[1] * onda + cuelga * Math.sin(p * Math.PI)]
        }),
      )
      traza(q('cu' + i), llega * (1 - suave(tramo(ks, 0.1, 0.48))))
      const g = mezcla(1.45, flojo ? 1.12 : 1, aprieta) * (1 + 0.42 * afloja)
      const [rx, ry] = [mezcla(e.lazo[0], 11, abierto) * g, mezcla(e.lazo[1], 6, abierto) * g]
      const cae = (flojo ? mezcla(17, 2, abierto) * rebota(tramo(k, 0.2, 0.62)) : 0) + 26 * tramo(ks, 0.04, 0.4) ** 2
      const vuelta = (dy) => Array.from({ length: 18 }, (_, j) => [centro[0] + Math.sin((j / 18) * Math.PI * 2) * rx, centro[1] + dy + cae * (1 + 0.35 * Math.sin((j / 18) * Math.PI * 2 + i)) - Math.cos((j / 18) * Math.PI * 2) * ry])
      if (q('hi' + i)._floja !== flojo) q('hi' + i).style.setProperty('--floja', (q('hi' + i)._floja = flojo) ? 0.62 : 1)
      ve(q('lb' + i), flojo ? 0 : 1)
      forma(q('la' + i), vuelta(0))
      forma(q('lb' + i), vuelta(mezcla(ry * 0.9, 5, abierto)))
      ve(q('lz' + i), tramo(k, 0.12, 0.2) * (1 - tramo(ks, 0.14, 0.36)))
      ve(q('hi' + i), hilo[id])
    })
    // las rayitas del golpe con que el punto suelta el nudo
    const pega = suelto >= 0 && !reduced ? golpe(suelto, 0, 0.32) : 0
    duerme(q('chispa'), pega < 0.02)
    if (pega >= 0.02) {
      const [x, y] = activa ? ESCENAS[activa].nudo : ESCENAS[ultima].ata
      pon(q('chispa'), { x, y, sx: (0.7 + 0.9 * frena(tramo(suelto, 0, 0.24))) * (activa ? 1 : 1.5), o: pega })
    }
    // el nudo de en medio crece con cada sí
    const nudos = M.reduce((x, id) => x + (sueltas[id] ? 0 : resp[id].r === 'si' ? 1 : 0.55), 0)
    paso.n = sigue(paso.n ?? 0, nudos, 8)
    duerme(q('nudo'), paso.n < 0.05)
    if (paso.n >= 0.05) forma(q('lio'), madeja(CRUCE[0], CRUCE[1], 7 + 5.2 * Math.pow(paso.n, 0.8), Math.min(1, 0.5 + 0.18 * paso.n), t * 0.7 + 3 * paso.n, 64))
  }

  const ya_ = (id) => (final(id) ? G('re_' + id, final(id).svg(pre[id])) : '')
  const deCuarto = (c) => IDS.filter((id) => ESCENAS[id].cuartos.length === 1 && ESCENAS[id].cuartos[0] === c)
  const lienzo = monta(svg, {
    dur: Infinity,
    cartel: 2,
    svg: () =>
      `<defs>${Object.entries(CUARTOS).map(([c, { caja: [x, y, w, h] }]) => `<clipPath id="${recorte}${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`).join('')}</defs>` +
      G(
        'mundo',
        Object.entries(CUARTOS)
          .map(([c, { caja: [x, y, w, h], fondo, frente }]) => {
            const suyas = deCuarto(c)
            return (
              `<g clip-path="url(#${recorte}${c})"><rect class="lo-luz" data-n="luz_${c}" x="${x}" y="${y}" width="${w}" height="${h}"/>` +
              G('cu_' + c, lento(fondo())) +
              suyas.map((id) => G('es_' + id, ESCENAS[id].svg(pre[id]))).join('') +
              G('fr_' + c, lento(frente())) +
              suyas.map((id) => (ESCENAS[id].encima || final(id) ? G('en_' + id, (ESCENAS[id].encima?.(pre[id]) || '') + ya_(id)) : '')).join('') +
              '</g>'
            )
          })
          .join('') +
          lento(armazon()) +
          (DOBLE && IDS.includes(DOBLE.id) ? G('es_' + DOBLE.id, ESCENAS[DOBLE.id].svg(pre[DOBLE.id]) + ya_(DOBLE.id)) : '') +
          G('letrero', lento(letrero(negocio))) +
          G('sustos', CABEZAS.map((_, i) => G('su' + i, T(L(0, -13, 0, -2, 3), { cls: 'ln gordo', amp: 0.2 }) + '<circle class="lleno" cx="0" cy="4" r="2.1"/>')).join('')) +
          '<g data-n="hilos">' +
          IDS.map((_, i) => G('hi' + i, T(D([[0, 0], [1, 1], [2, 2]], false), { cls: 'cuerda tz', amp: 0.35, n: 'cu' + i }) + G('lz' + i, T(P.elipse(0, 0, 9, 5, 12), { cls: 'cuerda', amp: 0.35, n: 'la' + i }) + T(P.elipse(0, 0, 9, 5, 12), { cls: 'cuerda', amp: 0.35, n: 'lb' + i })))).join('') +
          G('chispa', destello('chis', 9, 17, 11, 'ln ln-azul')) +
          G('nudo', T(D(madeja(CRUCE[0], CRUCE[1], 8, 1, 0, 64)), { cls: 'cuerda', amp: 0.4, n: 'lio' })) +
          '</g>',
      ),
    paso,
  })
  hojas.forEach((h, i) => monta(h.firstElementChild, { dur: Infinity, cartel: 0, svg: () => fachada(i ? 1 : -1), paso() {} }))

  /** Con movimiento reducido no hay cuadros: se vuelve a pintar a mano. */
  const refresca = () => reduced && Trazo.modo('suave')

  function mira(a, dur, nuevo) {
    // a lo que contestó que no, se le apagó la luz: así se queda
    deja = nuevo === 'carta' && dur > 0.1 ? [...antesDe].filter((id) => resp[id]?.r !== 'no') : null
    cam.de = cam.vivo || a
    cam.a = a
    cam.t = ya
    cam.dur = dur
    modo = nuevo
    cont.dataset.modo = nuevo
    lienzo.cada = nuevo === 'carta' ? 3 : 5
    refresca()
  }

  const api = {
    /** Las escenas que se montaron. */
    ids: IDS,
    /** La cámara entra a la escena de ese problema. Devuelve falso si no tiene. */
    ve(id, { seco = false } = {}) {
      if (!IDS.includes(id)) return api.general({ seco }), false
      const misma = activa === id && modo === 'carta'
      const era = activa
      antesDe = visibles(1e9)
      activa = id
      elegida = null
      cam.meta = () => enEscena(id)
      if (!misma || fuera) {
        dentro = false
        fuera = 0
        // la escena empieza cuando la cámara va llegando
        if (!dormido) desde[id] = ya + (seco ? 0 : 0.3)
        // en el mismo cuarto no hay viaje: se apaga la luz y se prende con otra gente
        const cuarto = ESCENAS[id].cuartos[0]
        if (era && ESCENAS[era]?.cuartos.includes(cuarto) && !seco) luz[cuarto] = 0
        mira(enEscena(id), seco ? 0.01 : 0.86, 'carta')
      }
      return true
    },
    /** Todo el local a la vista, a un lado del texto. */
    general({ seco = false } = {}) {
      activa = null
      elegida = null
      fuera = 0
      cam.meta = enGeneral
      mira(enGeneral(), seco ? 0.01 : 0.95, 'general')
    },
    /** Lo que contestó en esa carta: 'si', 'aveces', 'no' o null. */
    contesta(id, r) {
      if (!IDS.includes(id)) return
      if (r) resp[id] = { r, t: ya }
      else delete resp[id]
      refresca()
    },
    /** La que más le pesa: las demás se apagan y la cámara entra a esa. */
    elige(id) {
      if (!IDS.includes(id)) return false
      api.ve(id)
      elegida = id
      refresca()
      return true
    },
    /** Con el local a la vista: se enciende el hilo de esa, sin entrar. */
    senala(id) {
      if (modo !== 'general') return
      elegida = id && IDS.includes(id) && resp[id] ? id : null
      refresca()
    },
    /** ¿Ese problema tiene escena y se puede ver resuelto? */
    tiene: (id) => IDS.includes(id) && !!final(id),
    /** El punto suelta el hilo. Devuelve a los cuántos segundos ya están enseñando el aparato
     *  (`tableta`: si la solución corre en una, eso es lo que enseñan). Con `desde` no hay hilo ni
     *  parpadeo: la escena resuelta empieza en ese segundo. */
    suelta(id, { seco = false, tableta = false, desde = null } = {}) {
      if (!api.tiene(id)) return 0
      sueltas[id] = { t: seco ? ya - 99 : desde === null ? ya : ya - PARPADEO - desde, ya: seco, tableta, sinHilo: desde !== null }
      ultima = id
      if (!seco && modo === 'carta' && (final(id).foco || Math.abs(enEscena(id)[0] - ESCENAS[id].foco[0]) > 1)) {
        cam.meta = () => enEscena(id)
        mira(enEscena(id), 1.1, 'carta')
      }
      refresca()
      return desde === null ? PARPADEO + final(id).fin : final(id).fin - desde
    },
    /** Vuelve a contar cómo queda, sin hilo: con todo a la vista, los cuartos se turnan. */
    repite(id) {
      if (!sueltas[id]) return
      sueltas[id] = { t: ya, ya: false, otra: true, sinHilo: true, tableta: sueltas[id].tableta }
      ultima = null // nadie tocó nada: ni chispa ni susto
    },
    /** Las escenas que se están viendo. */
    aLaVista: () => [...visibles(1e9)],
    /** Cuánto tarda, desde que se suelta el hilo, en que alguien enseña el celular. */
    dura: (id) => PARPADEO + final(id).fin,
    /** Cambió el hueco del dibujo: la cámara se acomoda sin brincar. */
    reencuadra() {
      if (cam.meta) mira(cam.meta(), 0.42, modo)
    },
    /** Nadie lo está viendo: deja de calcular. */
    descansa(si) {
      if (quieto === si) return
      quieto = si
      if (Q) duerme(Q('mundo'), si)
      if (!si) primero = true
    },
    /** Otra vez el problema, para volver a contarlo. */
    amarra(id) {
      if (!sueltas[id]) return
      dentro = false
      final(id).quita.forEach((n) => ve(Q(pre[id] + n), 1))
      delete sueltas[id]
      resp[id] = { ...resp[id], t: ya + 0.25 } // el hilo se vuelve a amarrar a la vista
      desde[id] = ya
      if (activa === id) {
        cam.meta = () => enEscena(id)
        mira(enEscena(id), 0.01, 'carta')
      }
      refresca()
    },
    /** La cámara se mete al celular hasta que mide lo mismo que `r` ({ x, y } es su centro). */
    entra(r, dur = 0.8) {
      if (!final(activa)) return
      const [x, y, , alto] = celu(activa)
      dentro = true
      cam.meta = () => [x, y, r.h / alto, r.x, r.y]
      mira(cam.meta(), dur, 'carta')
    },
    /** Dónde está ahora ese celular en la pantalla: su centro y su tamaño. */
    celular() {
      if (!final(activa) || !cam.vivo) return null
      const [x, y, z, px, py] = cam.vivo
      const c = celu(activa)
      return { x: px + (c[0] - x) * z, y: py + (c[1] - y) * z, w: c[2] * z, h: c[3] * z }
    },
    /** De qué lado del aparato está quien lo enseña: -1 a la izquierda, 1 a la derecha. */
    lado(id) {
      if (!junto(id) && Q) {
        // todavía no se ha dibujado esa parte: se posa una vez para saberlo
        sala.celu = final(id).celu
        sala.quien = null
        final(id).paso(Q, final(id).fin, pre[id])
        if (sala.quien) gente[id] = sala.quien
        sala.celu = null
      }
      return junto(id) && junto(id)[0] < final(id).celu[0] ? -1 : 1
    },
    /** El botón azul de ese aparato, para que el punto lo toque. */
    boton() {
      const c = api.celular()
      if (!c) return null
      const tableta = c.w > c.h
      Object.assign(ancla.style, { left: `${c.x + (tableta ? 0.32 * c.w : 0)}px`, top: `${c.y + (tableta ? 0.24 : 0.31) * c.h}px`, width: `${Math.max(12, (tableta ? 0.16 : 0.13) * c.h)}px` })
      return ancla
    },
    /** El aparato de verdad ya salió: la cámara se recorre para que quien lo enseña quede en el hueco
     *  que deja. `x, y` es a dónde van sus hombros en la pantalla (sin `y`, el piso no se mueve de
     *  lugar); `alto`, lo que cabe de ahí para arriba; con `juntos` se centran él y su aparato. */
    acompana({ x, y = null, alto = 0, juntos = false }, dur = 0.8) {
      if (!activa || !final(activa)) return
      const [cx, cy, , ch] = celu(activa)
      const [sx, sy] = junto(activa) || [cx + 30, cy + 30]
      const bx = sx + 13 * Math.sign(sx - cx || 1) // del hombro al pecho
      const [, fy, fz, , py] = enEscena(activa)
      const z = Math.min(fz, alto ? alto / Math.max(24, sy - cy + ch / 2 + 6) : Infinity)
      antesDe = new Set()
      cam.meta = () => [juntos ? (cx + bx) / 2 : bx, y === null ? fy : sy, z, x, y === null ? py : y]
      mira(cam.meta(), dur, 'carta')
      fuera = ya || 0.001
    },
    /** El lugar del punto dentro de la escena, cuando la cámara haya llegado. Con `lejos`, donde
     *  queda amarrado su hilo con todo el local a la vista. */
    sitio(id, { lejos = false } = {}) {
      const e = IDS.includes(id) && ESCENAS[id]
      if (!e) return null
      const [x, y, z, px, py] = lejos ? enGeneral() : enEscena(id)
      const [nx, ny] = lejos ? e.ata : e.nudo
      const d = Math.max(20, Math.min(W, H) * (lejos ? 0.03 : 0.036))
      Object.assign(ancla.style, { left: `${px + (nx - x) * z}px`, top: `${py + (ny - y) * z}px`, width: `${d}px` })
      return ancla
    },
    /** La puerta: ahí llega el punto antes de tocar. */
    puerta() {
      const [x, y, z, px, py] = deFrente()
      Object.assign(ancla.style, { left: `${px + (300 - x) * z}px`, top: `${py + (330 - y) * z}px`, width: `${Math.max(18, 21 * z)}px` })
      return ancla
    },
    /** Arma en `tl` la entrada y devuelve en qué segundo ya se puede entrar a una escena. */
    abre(tl, { dot, toca = 0.62 }) {
      const [izq, der] = hojas
      const toc = (en) => {
        tl.call(() => (dot.pulse(1.34), (tocan = ya)), null, en)
        if (CORTINA) return tl.fromTo(hojas, { x: 0 }, { keyframes: { x: [0, -3, 3, -2, 0] }, duration: 0.14, ease: 'none' }, en)
        tl.fromTo(izq, { rotateY: 0 }, { rotateY: 1.6, duration: 0.05, ease: 'power2.out', yoyo: true, repeat: 1 }, en)
        tl.fromTo(der, { rotateY: 0 }, { rotateY: -1.6, duration: 0.05, ease: 'power2.out', yoyo: true, repeat: 1 }, en)
      }
      toc(toca)
      toc(toca + 0.18)
      const abre = toca + 0.4
      sonido.al(tl, toca, 'toc')
      sonido.al(tl, abre, 'fachada')
      sonido.al(tl, abre + 0.5, 'voltean')
      if (CORTINA) tl.to(hojas, { yPercent: -101, duration: 0.95, ease: 'power3.inOut' }, abre)
      else {
        tl.to(izq, { rotateY: -128, duration: 0.92, ease: 'power3.inOut' }, abre)
        tl.to(der, { rotateY: 128, duration: 0.92, ease: 'power3.inOut' }, abre + 0.05)
      }
      tl.call(() => (volteo = ya), null, abre + 0.5)
      tl.to(hojas, { autoAlpha: 0, duration: 0.26, ease: 'power1.in' }, abre + 0.92)
      tl.call(() => (dormido = false), null, abre + 1.16)
      return abre + 1.2
    },
    /** Se brinca la entrada: la fachada se va y todos trabajan. */
    yaAbierto() {
      dormido = false
      gsap.set(hojas, { autoAlpha: 0 })
    },
    /** En vertical, a qué altura empieza el texto: de ahí para abajo no se dibuja. */
    piso(y) {
      suelo = y
      velo.style.setProperty('--suelo', `${Math.round(y)}px`) // solo a él: en `cont` la heredarían todas las piezas del dibujo
    },
    encuadra() {
      W = cont.clientWidth || innerWidth
      H = cont.clientHeight || innerHeight
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
      cam.a = cam.meta ? cam.meta() : deFrente()
      cam.de = cam.a
      cam.t = -99
      const [x, y, z, px, py] = deFrente()
      const caja = cont.querySelector('.lo-fachada')
      if (caja) Object.assign(caja.style, { left: `${px + (-8 - x) * z}px`, top: `${py + (-8 - y) * z}px`, width: `${616 * z}px`, height: `${396 * z}px` })
      refresca()
    },
    destruir: () => cont.replaceChildren(),
  }
  cont.dataset.modo = modo
  api.encuadra()
  return api
}
