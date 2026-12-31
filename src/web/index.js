// La web de Soma, de la pantalla que carga al WhatsApp. Aquí se juntan el cielo (escena.js), a dónde va
// la cámara (guion.js) y lo que se lee y se toca (web/index.html, textos.js).
import { creaRueda } from './rueda.js'
import { abreFoto, adelanta, atiende, quePasen, semueve, turno } from './fila.js'
import { viste } from './boton.js'
import { amago, brasa, funde, prende } from './foco.js'
import './estilo.css'
import { creaEscena, entre, frena, LOGO, mezcla, suave, TIEMPOS, VUELTA } from './escena.js'
import { creaGuion } from './guion.js'
import { BARRA, creaViva, pintaBarra, pintaSuya } from './vivas.js'
import { aMano } from './escribe.js'
import { creaTicket } from './ticket.js'
import { textura } from './motor/gl.js'
import { celular } from './motor/celulares.js'
import { forma, M as MODELOS } from './motor/formas.js'
import LUGARES from './lugares.json'
import PASOS from './pasos.json'
import VITRINA from './vitrina.json'
import FINAL from './final.json'
import LIBRETA from './libreta.json'
import CORTOS from './cortos.json'
import { deFrente, TAM } from './motor/placas.js'
import { CONTACTO, CUANTOS, DE_CERCA, MENSAJE, MURO, pon, T as TX, TRABAJOS, wa } from './textos.js'
import { abreSistema, abrePared, abrePrivacidad, demo } from './ventana.js'
import { cuenta, FUERA, mio, panel, pendiente, traePanel } from './servidor.js'
import { mini } from './minis.js'
import { creaCorto } from './cortos.js'
import { anota, anotadas, dejaWhatsApp, digitos, seLlama } from './expediente.js'
import { imprime } from './anota.js'
import { detente, echaAAndar, QUIETA } from './movimiento.js'

const $ = (s, e = document) => e.querySelector(s)
const $$ = (s, e = document) => [...e.querySelectorAll(s)]
const el = (html) => ((t) => ((t.innerHTML = html.trim()), t.content.firstElementChild))(document.createElement('template'))
const quieto = QUIETA
const dedo = matchMedia('(pointer: coarse)').matches
const chico = dedo && Math.min(innerWidth, innerHeight) < 700
const BASE = './'
const quiero = new URLSearchParams(location.search)
const prueba = import.meta.env.DEV && quiero.has('cuadros') // para grabarla cuadro por cuadro

// ── cargar ──
const carga = $('#carga'), luz = $('#luz'), gira1 = $('i', luz), punta = $('b', luz)
const visto = !!sessionStorage.getItem('soma-intro') || quieto || scrollY > innerHeight * 0.5 || !!location.hash
const lienzo = $('#cielo')
// en un teléfono, o en una compu de pantalla normal, bastan el mapa del planeta y las pantallas en chico
const sobrio = chico || innerWidth * Math.min(devicePixelRatio || 1, 2) < 1760
const escena = quieto ? Promise.resolve(null) : creaEscena(lienzo, BASE, { chico, sobrio }).catch((e) => (import.meta.env.DEV && console.error(e), null))

// ── lo que el equipo cambió desde Studio: textos, teléfono y trabajos. Lo guardado sale al instante y lo
// nuevo se trae para la próxima; la primera vez se espera tantito, que de todos modos está cargando ──
const fresco = traePanel(), cambios = panel() || (await Promise.race([fresco, new Promise((r) => setTimeout(r, 1100))])) || {}
for (const [k, v] of Object.entries(cambios.textos || {})) if (k in TX && v) TX[k] = v
for (const [k, v] of Object.entries(cambios.contacto || {})) if (k in CONTACTO && v) CONTACTO[k] = v
if (cambios.trabajos?.length) {
  const suyos = cambios.trabajos.map((o) => ({ ...(TRABAJOS.find((q) => q.id === o.id) || { color: '#15161a', tinta: '#ffffff' }), ...o })).filter((o) => o.t && /^https:/.test(o.url || '') && (o.foto || TRABAJOS.some((q) => q.id === o.id)))
  if (suyos.length) TRABAJOS.splice(0, TRABAJOS.length, ...suyos)
}
$('#trabajos').style.setProperty('--n', TRABAJOS.length)
/** Un renglón por línea, y lo que va entre asteriscos se escribe a mano. */
const enHtml = (v, renglones) => {
  const s = v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/\*([^*]+)\*/g, '<em>$1</em>')
  return renglones || s.includes('\n') ? s.split('\n').map((r) => `<span>${r}</span>`).join(' ') : s
}
for (const e of $$('[data-t]')) if (cambios.textos?.[e.dataset.t]) e.innerHTML = enHtml(cambios.textos[e.dataset.t], e.matches('.lema'))

// ── lo que se escribe solo: las secciones que salen de textos.js ──
const sistemas = DE_CERCA.map((s) => ({ ...s }))
const cerca = $('#cerca'), obras = $('#obras'), fondos = $('.fondos'), atras = $('.atras')
cerca.replaceChildren() // en el archivo venían escritas, para quien no corre el programa (vite.web.config.js)
obras.replaceChildren()
sistemas.forEach((s, i) => {
  cerca.append(
    el(`<article class="paso" data-i="${i}" data-lugar="${s.lugar}" style="--c:${s.tinta};--g:${s.acento}"><div class="tx"><h2 class="queja">«${s.queja}»</h2><p class="sube" style="--d:1">${s.d}</p><div class="sube botones" style="--d:2"><button type="button" class="boton" data-mepasa="${s.lugar}" aria-pressed="false"><i class="aro"></i><span>${TX['sistemas.mepasa']}</span></button><a class="liga" data-probar="${i}" href="${demo(s)}" target="_blank" rel="noopener">${TX['sistemas.probar']}</a></div></div></article>`),
  )
})
TRABAJOS.forEach((o, i) => {
  fondos.append(el(`<i style="background:${o.color}"></i>`))
  atras.append(el(`<p class="nombre-obra" aria-hidden="true" style="color:${o.tinta}">${o.t}</p>`))
  obras.append(
    el(`<article class="obra" data-i="${i}" style="--c:${o.tinta};--f:${o.color}"><h2 class="oculto">${o.t}</h2><div class="pie-obra"><p class="sube"><b>${o.t}. ${o.q}</b>${o.d}</p><a class="boton sube" style="--d:1" href="${o.url}" target="_blank" rel="noopener"><i class="aro"></i><span data-t="trabajos.abrir">${TX['trabajos.abrir']}</span></a></div></article>`),
  )
})

$('footer [data-pared]').textContent = pon(TX['sistemas.todos'], { n: CUANTOS })
$('.indice').innerHTML = TRABAJOS.map((o, i) => `<button type="button" data-obras="${i}">${o.t}</button>`).join('')
// y al final, la lista: un enlace por página
fondos.append(el('<i style="background:#0b0c11"></i>'), el('<i style="background:#ffc629"></i>')) // el de la lista y el del ticket
const FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5" /></svg>'
obras.append(
  el(`<article class="obra obra--todas" style="--c:#fff;--f:#0b0c11"><h2 class="sube" data-t="trabajos.todos">${TX['trabajos.todos']}</h2><ul class="sube" style="--d:1">${TRABAJOS.map((o) => `<li><a href="${o.url}" target="_blank" rel="noopener" style="--k:${o.color};--tk:${o.tinta}"><b>${o.t}</b><span>${o.q}</span>${FLECHA}</a></li>`).join('')}</ul><div class="botones sube" style="--d:2"><a class="boton" data-wa="trabajos" href="https://wa.me/${CONTACTO.whatsapp}" target="_blank" rel="noopener"><i class="aro"></i><span>${TX['fin.si']}</span></a><button type="button" class="liga" data-regresa>${TX['trabajos.regresar']}</button></div></article>`),
)

/** Parte un letrero en letras y devuelve cómo ponerlo: 0 son piezas sueltas, 1 ya está armado. */
function letrero(e) {
  const t = e.textContent.trim()
  // al partirlas se pierde el espacio fino entre pares («Ya», «ay»): se mide y se regresa
  const x = document.createElement('canvas').getContext('2d')
  x.font = '200px "Soma Orbita"'
  const ancho = (s) => x.measureText(s).width / 200
  e.setAttribute('aria-label', t)
  e.innerHTML = t
    .split(' ')
    .map((p) => `<span class="pal" aria-hidden="true">${[...p].map((l, i) => `<span class="l"${i ? ` style="margin-left:${(ancho(p[i - 1] + l) - ancho(p[i - 1]) - ancho(l)).toFixed(4)}em"` : ''}>${l}</span>`).join('')}</span>`)
    .join(' ')
  const ls = $$('.l', e)
  let antes = -1
  return {
    e,
    pon(k, sube = 1) {
      k = Math.round(entre(k) * 500) / 500
      if (k === antes) return
      antes = k
      e.style.visibility = k ? 'visible' : 'hidden'
      ls.forEach((l, i) => {
        const q = entre(k * 1.7 - (i / ls.length) * 0.7), r = 1 - frena(q, 3.2)
        l.style.opacity = suave(q * 3).toFixed(3)
        l.style.setProperty('--o', (46 * r).toFixed(1))
        l.style.transform = r < 0.001 ? 'none' : `translate3d(0,${(0.3 * r * sube).toFixed(3)}em,0)`
      })
    },
  }
}

// al azar, pero siempre igual: de -1 a 1
const azar = (n) => (((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1 * 2 - 1
/** Palabras sueltas: flotan chuecas, como sin gravedad, hasta que algo las pone derechas. */
function sueltas(e, semilla = 1) {
  const t = e.textContent.trim()
  e.setAttribute('aria-label', t)
  e.innerHTML = t.split(' ').map((p) => `<span class="w" aria-hidden="true">${p.replace(/[«»]/g, '<i>$&</i>')}</span>`).join(' ')
  const ws = $$('.w', e).map((w, i) => ({ w, x: azar(semilla + i), y: azar(semilla + i * 3.1 + 7), r: azar(semilla + i * 5.7 + 13) }))
  /** `k`: 0 no están, 1 ya entraron. `flota`: 1 se quedan sueltas, 0 terminan derechas. */
  return (k, flota = 0) => {
    k = Math.round(entre(k) * 1000) / 1000
    const v = `${k}|${flota && k ? reloj.toFixed(2) : ''}`
    if (e.v === v) return
    e.v = v
    e.style.visibility = k > 0 ? 'visible' : 'hidden'
    if (k > 0) ws.forEach(({ w, x, y, r }, i) => {
      const q = entre(k * 1.7 - (i / ws.length) * 0.7), s = 1 - frena(q, 3.4)
      const gx = x * (0.05 * flota + 0.5 * s), gy = (y * 0.09 + Math.sin(reloj * 0.6 + i * 2.3 + semilla) * 0.035) * flota + 0.62 * s, gr = (r * 5 + Math.sin(reloj * 0.45 + i * 1.7 + semilla) * 1.3) * flota + r * 26 * s
      w.style.opacity = suave(q * 2.6).toFixed(3)
      w.style.transform = q === 1 && !flota ? 'none' : `translate3d(${gx.toFixed(3)}em,${gy.toFixed(3)}em,0) rotate(${gr.toFixed(2)}deg)`
    })
  }
}

const oscura = (h) => [1, 3, 5].reduce((q, i) => q + parseInt(h.slice(i, i + 2), 16), 0) < 384

const cargadas = Promise.all([document.fonts.load('80px "Soma Orbita"'), document.fonts.load('600 20px "Jost"'), document.fonts.load('40px "A mano"', ($('.lema em')?.textContent || '') + $('.plumon').textContent)])
await Promise.race([cargadas, new Promise((r) => setTimeout(r, 2500))])
const E = await escena

// ── la escena ──
let G, L = {}, vivas = [], reloj = 0, t = visto ? 30 : -1e6, y = scrollY, prisa = 1, giraVel = 0, arrastra = null, listo = false
const muelles = new Map() // lo que entra y sale con peso: cada quien su valor de 0 a 1
const muelle = (e, meta, dt, r = 7) => {
  const v = muelles.get(e) ?? 0, n = dt > 0.5 ? meta : v + (meta - v) * (1 - Math.exp(-dt * (meta < v ? 30 : r)))
  const f = Math.abs(meta - n) < 0.002 ? meta : n
  if (f !== v || !muelles.has(e)) muelles.set(e, f), pinta1(e, f, meta)
  return f
}
const pinta1 = (e, k) => {
  e.style.visibility = k > 0.004 ? 'visible' : 'hidden'
  for (const s of (e.subes ||= $$('.sube', e))) {
    const d = +(s.style.getPropertyValue('--d') || 0), q = entre(k * 1.35 - d * 0.12)
    s.style.opacity = suave(q * 1.4 - 0.2).toFixed(3)
    // ya en su lugar se le quita todo: así el navegador vuelve a dibujar la letra, nítida
    s.style.transform = q >= 1 ? '' : `translate3d(0,${((1 - frena(q, 2)) * 44).toFixed(1)}px,0)`
    s.style.willChange = q > 0 && q < 1 ? 'transform, opacity' : ''
  }
}

// de qué color es la pared de cada lugar, mientras llega su foto
const PARED = { taqueria: [186, 24, 0], barberia: [214, 134, 22], abarrotes: [214, 122, 138], caja: [0, 92, 48], buro: [14, 14, 40] }
/** Las paradas donde se usa cada cosa. Si se está ahí o a un paso, ya no espera su turno. */
const yaToca = (cual) => () => {
  const [a, b] = L.tramos?.[cual] || [0, 0], e = L.enParada ?? 0
  return e >= a - 1 && e <= b + 1
}
/** Baja una foto, la abre a la medida a la que se va a ver y, cuando le toca, la sube. */
const traeFoto = async (url, w, cual, ...como) => {
  const im = await abreFoto(BASE + url, w ? { resizeWidth: Math.round(w), resizeQuality: 'high' } : {})
  await turno(yaToca(cual))
  const t = E.foto.sube(im, ...como)
  t.ancho = im.width
  im.close()
  return t
}
/** A qué ancho se ve una foto que llena la pantalla. */
const alLlenar = (Q) => Math.min(Q.w, Q.w * Math.max(E.W / Q.w, E.V / Q.h) * 1.03)
const conCalma = (Q, fn) => (Q.va ||= fn().catch(() => void setTimeout(() => (Q.va = null), 4000)))
const suelta = (Q, ks) => {
  if (!Q.va || ks.some((k) => !Q[k])) return // todavía viene en camino
  for (const k of ks) E.gl.deleteTexture(Q[k]), (Q[k] = null)
  Q.va = null
}
/** La foto de un lugar y su profundidad. */
function traeLugar(s) {
  const Q = s.lugares[innerHeight > innerWidth ? 'alta' : 'ancha'], i = sistemas.indexOf(s)
  return conCalma(Q, async () => {
    const [a, b] = await Promise.all([traeFoto(`lugares/${Q.id}.webp`, alLlenar(Q), `lugar${i}`, false, true), traeFoto(`lugares/${Q.id}-p.webp`, 0, `lugar${i}`, true)])
    Q.ancho = a.ancho
    Q.prof = b
    Q.foto = a
  })
}
// la libreta y, al final, el mismo mostrador con el celular. La hoja (o el celular) hace de pantalla: así la cámara sabe
// entrar y salir. La tinta trae su mapa: en qué momento llega a cada punto
const PAPEL = LIBRETA.libreta.alta.papel, NARANJA = [0.93, 0.34, 0.08]
const libretas = Object.fromEntries(Object.entries(LIBRETA).map(([n, q]) => [n, Object.fromEntries(Object.entries(q).map(([k, f]) => [k, { ...f, id: `libreta/${n}${k === 'alta' ? '-alta' : ''}`, tinta: `libreta/riega${k === 'alta' ? '-alta' : ''}`, pared: NARANJA, muesca: 0, mm: n === 'cel' ? [67.1, 145.2, 10.6] : [98, 140, 0.4] }]))]))
const traeLibreta = (n) => {
  const Q = libretas[n][innerHeight > innerWidth ? 'alta' : 'ancha'], toca = n === 'cel' ? 'otra' : 'libreta'
  return conCalma(Q, async () => {
    const [a, b, c] = await Promise.all([traeFoto(`${Q.id}.webp`, alLlenar(Q), toca, false, true), traeFoto(`${Q.id}-p.webp`, 0, toca, true), n === 'libreta' ? traeFoto(`${Q.tinta}.webp`, 0, toca, true) : null])
    Object.assign(Q, { ancho: a.ancho, prof: b, riega: c, foto: a })
  })
}
/** Lo que pasa en cada lugar, en video (cortos.js). Quien ahorra datos ve las puras fotos. */
const cortos = {}
const corto = (id) => {
  const k = E.alta ? 'alta' : 'ancha', d = CORTOS[id]?.[k]
  if (!d || navigator.connection?.saveData) return null
  return (cortos[id + k] ||= creaCorto(E.gl, { ...d, id, src: `${BASE}cortos/${id}${k === 'alta' ? '-alta' : ''}.mp4` }, { descansa: libretas[id] ? 0 : 8 }))
}
// cómo se hace, los números de focos: la foto apagada, la prendida, el orden en que prende cada foco y su profundidad
const cuentas = Object.fromEntries(Object.entries(PASOS).map(([k, q]) => [k, { ...q, fin: k === 'alta' ? '-alta' : '', pared: [0, 0, 0], muesca: 0, mm: [0, 0, 0], esq: [[-9, -9], [-8, -9], [-8, -8], [-9, -8]] }])), prendidos = { van: [0, 0, 0], fuerza: [0, 0, 0] }
const traeCuenta = () => {
  const Q = cuentas[innerHeight > innerWidth ? 'alta' : 'ancha']
  return conCalma(Q, async () => {
    const w = alLlenar(Q), [orden, prof, si, no] = await Promise.all([traeFoto(`pasos/orden${Q.fin}.webp`, 0, 'luego', false, true), traeFoto(`pasos/prof${Q.fin}.webp`, 0, 'luego', true), traeFoto(`pasos/prendida${Q.fin}.webp`, w, 'luego', false, true), traeFoto(`pasos/apagada${Q.fin}.webp`, w, 'luego', false, true)])
    Object.assign(Q, { orden, prof, si, ancho: no.ancho, foto: no })
  })
}
// la vitrina de los trabajos: la foto apagada, la prendida y su profundidad. Cada hueco tiene dueño: si en el panel se
// esconde un trabajo, su hueco se queda a oscuras
const vitrinas = Object.fromEntries(Object.entries(VITRINA).map(([k, q]) => [k, { ...q, fin: k === 'alta' ? '-alta' : '' }]))
const HUECO = ['alvento', 'skullcat', 'fragante', 'intensity'].map((id) => TRABAJOS.findIndex((o) => o.id === id))
const traeVitrina = () => {
  const Q = vitrinas[innerHeight > innerWidth ? 'alta' : 'ancha']
  return conCalma(Q, async () => {
    const w = Math.min(Q.w, L.vitrina ? E.camaraVitrina(L.vitrina).s * Q.w * 1.04 : Q.w), [prof, no, si] = await Promise.all([traeFoto(`vitrina/prof${Q.fin}.webp`, 0, 'hechos', true), traeFoto(`vitrina/apagada${Q.fin}.webp`, w, 'hechos', false, true), traeFoto(`vitrina/prendida${Q.fin}.webp`, w, 'hechos', false, true)])
    Object.assign(Q, { prof, no, ancho: si.ancho, si })
  })
}
const traeCable = () => {
  const q = L.cabeza, d = E.d
  return E.cable.trae(BASE, { cerebro: q.w * d * 1.02, aro: (q.d / 0.88) * d * 1.02, punto: ((q.d * 0.353) / 0.46) * d * 1.1 }, yaToca('que'), chico ? '-t' : '')
}
// el letrero del final: la planta y la guirnalda que van sobre las letras
const finales = { ancha: { ...FINAL.ancha }, alta: { ...FINAL.alta } }
const traeFinal = () => {
  const Q = finales[E.alta ? 'alta' : 'ancha'], [a, , b] = Q.caja
  return E.cable.traeFinal(Q, BASE, E.alta ? '-alta' : '', (E.W * 0.88 * (b - a)) / 634, yaToca('pie'))
}
// la sombra de «Cómo se paga»
const traePago = () => document.body.classList.add('trae-pago')
/** Todas, en el orden en que se van a ver: [en qué tramo se usan, cómo se traen, qué se suelta cuando ya quedaron lejos]. */
const FOTOS = () => [
  ['libreta', () => traeLibreta('libreta'), () => suelta(libretas.libreta[E.alta ? 'alta' : 'ancha'], ['foto', 'prof', 'riega'])],
  ['que', traeCable],
  ...sistemas.map((s, i) => [`lugar${i}`, () => traeLugar(s), () => suelta(s.lugares[E.alta ? 'alta' : 'ancha'], ['foto', 'prof'])]),
  ['giros', () => Promise.all([traeTicket(), traeAdivina()])],
  ['luego', traeCuenta, () => suelta(cuentas[E.alta ? 'alta' : 'ancha'], ['foto', 'si', 'orden', 'prof'])],
  ['hechos', () => (carteles(), traeVitrina()), () => suelta(vitrinas[E.alta ? 'alta' : 'ancha'], ['no', 'si', 'prof'])],
  ['pago', traePago],
  ['otra', () => traeLibreta('cel'), () => suelta(libretas.cel[E.alta ? 'alta' : 'ancha'], ['foto', 'prof'])],
  ['pie', traeFinal, () => suelta(finales[E.alta ? 'alta' : 'ancha'], ['planta', 'lumbre', 'mapa'])],
]
const traeTodas = () => Promise.all([...FOTOS().map(([, trae]) => trae()), carteles(true)])
/** Al llegar a una parada: se traen las que siguen, y en el teléfono se sueltan las que ya quedaron lejos. */
function ordena() {
  if (!L.tramos || G.modo || !L.fotos) return
  const e = L.enParada ?? 0
  for (const [cual, trae, deja] of FOTOS()) {
    const [a, b] = L.tramos[cual], lejos = Math.max(a - e, e - b, 0)
    if (lejos <= (chico ? 3 : 99)) trae()
    else if (chico && lejos > 4) deja?.()
  }
}
/** Si se gira el teléfono son otras fotos: las de antes se sueltan. */
function sueltaGiradas() {
  const q = E.alta ? 'ancha' : 'alta'
  for (const s of sistemas) suelta(s.lugares[q], ['foto', 'prof'])
  suelta(cuentas[q], ['foto', 'si', 'orden', 'prof'])
  suelta(vitrinas[q], ['no', 'si', 'prof'])
  suelta(finales[q], ['planta', 'lumbre', 'mapa'])
  suelta(libretas.libreta[q], ['foto', 'prof', 'riega'])
  suelta(libretas.cel[q], ['foto', 'prof'])
  for (const [k, c] of Object.entries(cortos)) if (k.endsWith(q)) c.suelta(), delete cortos[k]
}
/** Lo que se está viendo se pide primero, aunque le tocara después. */
const pide = (z) => {
  if (z === 'portada' || z === 'libreta') traeLibreta('libreta')
  if (z === 'que' || z === 'libreta') traeCable()
  if (z === 'sistemas') for (const s of [sistemas[G.paso], sistemas[G.paso + 1]]) s && traeLugar(s)
  if (z === 'giros' || (z === 'sistemas' && G.paso > 2)) traeTicket()
  if (z === 'giros' || z === 'luego') traeCuenta()
  if (z === 'luego' || z === 'hechos') traeVitrina(), carteles()
  if (z === 'hechos' || z === 'pago') traePago()
  if (z === 'pago' || z === 'otra' || z === 'hechos') traeLibreta('cel')
  if (z === 'pago' || z === 'contacto' || z === 'otra') traeFinal()
  // los videos, nada más el que sigue: tenerlos abiertos ocupa memoria
  if (prueba || t < TIEMPOS.listo) return
  const van = z === 'portada' || z === 'libreta' ? ['libreta', sistemas[0].lugar] : z === 'que' ? [sistemas[0].lugar] : z === 'sistemas' ? [sistemas[G.paso].lugar, sistemas[G.paso + 1]?.lugar] : z === 'hechos' || z === 'pago' || z === 'otra' ? ['cel'] : []
  for (const id of van) id && L.fotos && corto(id)?.pide()
  for (const [k, c] of Object.entries(cortos)) if (chico && !van.includes(c.id)) c.suelta(), delete cortos[k]
}
/** Los archivos se bajan todos desde el principio, en el orden en que se van a ver: abrirlos es lo que ocupa memoria, tenerlos no. */
async function adelantaTodo() {
  const o = E.alta ? '-alta' : '', m = E.alta ? 'mostrador-c' : 'mostrador', t = chico ? '-t' : '', l = [`libreta/libreta${o}`, `libreta/riega${o}`, `libreta/libreta${o}-p`, ...[`frente${t}`, 'frente-d', `fondo${t}`, 'fondo-d', 'cerca', `aro${t}`, 'aro-d', `punto${t}`].map((n) => `cerebro/${n}`), ...sistemas.flatMap((s) => [s.lugares[E.alta ? 'alta' : 'ancha'].id].flatMap((n) => [`lugares/${n}`, `lugares/${n}-p`])), m, `${m}-sin`, ...['apagada', 'prendida', 'orden', 'prof'].map((n) => `pasos/${n}${o}`), ...['apagada', 'prendida', 'prof'].map((n) => `vitrina/${n}${o}`), `libreta/cel${o}`, `libreta/cel${o}-p`, ...['planta', 'lumbre', 'mapa'].map((n) => `final/${n}${o}`)]
  // de tres en tres, sin esperar a que acabe la más lenta. Lo primero, la libreta con su video: es lo que sigue de la portada
  const video = CORTOS.libreta?.[E.alta ? 'alta' : 'ancha'] ? [`cortos/libreta${o}.mp4`] : []
  const van = [...l.slice(0, 3).map((n) => `${n}.webp`), ...video, ...l.slice(3, 11).map((n) => `${n}.webp`), 'letras.json', ...l.slice(11).map((n) => `${n}.webp`)]
  await Promise.all([0, 1, 2].map(async () => { while (van.length) await adelanta(BASE + van.shift()) }))
}
// en qué celular va cada trabajo: que contraste con su pared
const EN = { alvento: ['pixel', '#1f2125', '#292c31'], skullcat: ['ultra', '#6f6c68', '#8b8781'], fragante: ['base16', '#e4e5ea', '#f1f2f5'], intensity: ['pro17', '#d8622a', '#e26a2e'] }
if (E) {
  E.fina = devicePixelRatio < 1.75 // en pantallas de puntos grandes, las orillas llevan cuatro muestras
  E.muestras = E.fina ? 4 : 1
  const alta = innerHeight > innerWidth
  // los trabajos: en compu, una placa con la página completa y un celular enfrente; en el teléfono, el puro celular
  const pantalla = (o, i, x, s) => {
    Object.assign(s, { obra: i, pos: [0, -4, 0], R: deFrente(0), esc: 1, luz: 1, alfa: 0, lisa: 0, pix: x === 'v' ? 432 : 832, tex: textura(E.gl, { mip: true }) }) // con su versión borrosa: es la que se refleja en el canto
    // mientras llega su foto, la pantalla es de su color: en negro parecería descompuesta
    E.gl.texImage2D(E.gl.TEXTURE_2D, 0, E.gl.RGBA, 1, 1, 0, E.gl.RGBA, E.gl.UNSIGNED_BYTE, new Uint8Array([...[1, 3, 5].map((k) => parseInt(o.color.slice(k, k + 2), 16)), 255]))
    E.gl.generateMipmap(E.gl.TEXTURE_2D)
    // las que se agregan desde el panel traen su foto; las de casa, su video
    s.src = o.foto ? '' : `${BASE}obras/${o.id}-${x}.mp4`
    s.cartel = o.foto || `${BASE}obras/${o.id}-${x}.webp`
    s.recorta = o.foto ? (x === 'v' ? 1.695 : 0.6375) : 0
    return s
  }
  E.obras = TRABAJOS.map((o, i) => {
    const pared = [1, 3, 5].map((k) => (parseInt(o.color.slice(k, k + 2), 16) / 255) ** 2.2), [m, marco, espalda] = EN[o.id] || ['base16', '#e4e5ea', '#f1f2f5']
    const cel = pantalla(o, i, 'v', celular(m, marco, espalda))
    cel.hay = o.foto && !alta ? 0 : 1
    cel.barra = pintaBarra(E.gl, o.t, forma(m), i)
    cel.rect = [0, BARRA.arriba / forma(m), 1, (BARRA.arriba + 1.695) / forma(m)]
    const q = MODELOS[m]
    Object.assign(cel, { mm: [q.w - 2 * q.aro - 2 * q.bisel[0], q.h - 2 * q.aro - q.bisel[1] - q.bisel[2], q.rp], muesca: q.muesca })
    const placa = alta ? null : pantalla(o, i, 'h', { ...TAM, w: 0.64, h: 0.408, g: 0.05, esq: 0.034 })
    if (placa) placa.liso = pared // la pared que se ve a través del vidrio
    return { cel, placa, pared }
  })
  // la de quien visita: apagada hasta que diga cómo se llama
  E.suya = { suya: true, ...celular('pro17', '#1f4fff', '#2a5cff'), pos: [0, 0, 0], R: deFrente(0), esc: 1, luz: 0, alfa: 0, lisa: 0, tex: textura(E.gl, { mip: true }), pix: 640 }
  pintaSuya(E.gl, E.suya.tex, ' ', ' ', ['#000', '#000'])
  E.otras = [E.suya]
  vivas = sistemas.map((s) => creaViva(E.gl, s.ruta, { forma: forma(LUGARES[s.lugar].modelo) }))
  // cada sistema en su lugar: la foto llega después, mientras tanto se ve su pared
  for (const s of sistemas) {
    const { modelo, ...fotos } = LUGARES[s.lugar], m = MODELOS[modelo], pared = PARED[s.lugar].map((v) => v / 255)
    s.lugares = Object.fromEntries(Object.entries(fotos).map(([k, f]) => [k, { ...f, id: s.lugar + (k === 'alta' ? '-alta' : ''), pared, muesca: m.muesca, mm: [m.w - 2 * m.aro - 2 * m.bisel[0], m.h - 2 * m.aro - m.bisel[1] - m.bisel[2], m.rp] }]))
  }
  sistemas.forEach((s, i) => Object.assign(s, { tex: vivas[i].tex, viva: vivas[i] }))
  // y mientras llegan las fotos, sus miniaturas: con mala señal se ve una foto enfocándose, nunca un hueco
  const chica = (Q, id) => mini(id).then((c) => c && (Q.mini = E.foto.sube(c, false, true)))
  for (const s of sistemas) for (const Q of Object.values(s.lugares)) chica(Q, `lugares/${Q.id}`)
  for (const Q of Object.values(cuentas)) chica(Q, `pasos/prendida${Q.fin}`)
  for (const Q of Object.values(vitrinas)) chica(Q, `vitrina/prendida${Q.fin}`)
  Promise.all([mini('cerebro/frente'), mini('cerebro/aro')]).then((l) => E.cable.minis(...l))
  E.libreta = libretas
  for (const l of Object.values(libretas)) for (const Q of Object.values(l)) chica(Q, Q.id)
  G = creaGuion(E, { cerca: sistemas, trabajos: TRABAJOS, papel: () => PAPEL })
}

const sube = (s, img) => {
  const gl = E.gl
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, s.tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
  E.gl.generateMipmap(E.gl.TEXTURE_2D)
}
/** La foto de un trabajo, mientras llega su video (o en su lugar, si no tiene). */
function cartel(s) {
  if (!s || s.pedida) return
  s.pedida = true
  const im = new Image()
  im.onload = () => {
    if (s.video?.readyState >= 2) return
    if (!s.recorta) return sube(s, im)
    // una foto cualquiera se recorta a la forma de su pantalla
    const c = Object.assign(document.createElement('canvas'), { width: s.pix, height: Math.round(s.pix * s.recorta) }), k = Math.max(c.width / im.width, c.height / im.height)
    c.getContext('2d').drawImage(im, (c.width - im.width * k) / 2, 0, im.width * k, im.height * k)
    sube(s, c)
  }
  im.src = s.cartel
}
/** Las fotos de los trabajos: para la vitrina bastan las de los celulares; en el portafolio van todas. */
const carteles = (todas) => E.obras.forEach((q) => (cartel(q.cel), todas && cartel(q.placa)))
/** Solo corre el video que se está viendo; los demás duermen. `solo`: en la vitrina, nada más el celular de un hueco. */
function videos(i, solo = false) {
  E.obras.forEach((q, k) => {
    for (const s of [q.placa, q.cel]) {
      if (!s) continue
      const cerca = i >= 0 && (solo ? k === i && s === q.cel : Math.abs(k - i) <= 1)
      if (cerca) cartel(s)
      if (cerca && s.src && !s.video) {
        const v = (s.video = document.createElement('video'))
        Object.assign(v, { muted: true, playsInline: true, loop: true, preload: 'auto', src: s.src })
        v.setAttribute('playsinline', '')
        // se sube a la tarjeta de video cuando de verdad hay cuadro nuevo, no cada vez que se pinta la página
        s.fresco = true
        const otro = () => ((s.fresco = true), v.requestVideoFrameCallback(otro))
        if (v.requestVideoFrameCallback && !prueba) v.requestVideoFrameCallback(otro)
        else s.siempre = true
      }
      if (!s.video) continue
      const ve = solo ? cerca : s.alfa > 0
      if (ve && s.video.paused && !prueba) s.video.play().catch(() => {}) // con ahorro de batería se queda su foto
      if (!ve && !s.video.paused) s.video.pause()
      if (ve && (s.fresco || s.siempre) && s.video.readyState >= 2 && !s.video.seeking) sube(s, s.video), (s.fresco = false)
    }
  })
}

// ── cada quien en su lugar ──
const nombres = $$('.nombre-obra').map(letrero)
// los recibos y la llave: caen en el papel de «Cómo se paga», giran tantito de más y se acomodan
const caen = $$('.modo').map((e, i) => ({ e, foto: $('img', e), de: i ? [-5, -19] : [7, 13], t: -1, y: 0 }))
const cae = (c, dt) => {
  if (y + vh * 0.78 - (c.de[0] < 0 && !E.alta ? vh * 0.05 : 0) > c.y) c.t = dt > 0.5 ? 9 : Math.max(0, c.t) + dt
  else if (y + vh < c.y) c.t = -1 // ya que salió de la pantalla, puede volver a caer
  const k = c.t < 0 ? 0 : c.t > 1.4 ? 1 : 1 - Math.exp(-c.t * 7.5) * Math.cos(c.t * 10)
  if (c.k === k) return
  c.k = k
  c.foto.style.opacity = c.t < 0 ? 0 : Math.min(1, c.t * 9)
  c.foto.style.transform = k === 1 ? '' : `translate(${(c.de[0] * (1 - k)).toFixed(2)}%,${(-16 * (1 - k)).toFixed(2)}%) rotate(${(c.de[1] * (1 - k)).toFixed(2)}deg) scale(${(1 + 0.12 * (1 - k)).toFixed(4)})`
}
// y lo que se lee en ese papel: al subir se desvanece antes de llegar al menú, para no cruzarse con él
const enPapel = $$('#pago h2, #pago h3, #pago p, #pago .modo img').map((e) => ({ e: e.matches('img') ? e.parentNode.insertBefore(Object.assign(document.createElement('div'), { className: 'foto-modo' }), e) : e, img: e.matches('img') && e, y: 0, o: 1 }))
for (const q of enPapel) if (q.img) q.e.append(q.img)
const dichos = $$('.cuenta li'), luego = letrero($('#luego .gigante')), fin = letrero($('#contacto .gigante')), hechos = letrero($('#hechos .gigante')), otra = letrero($('#otra .gigante'))
// lo que dice el dueño: llega suelto y se endereza
const quejas = $$('.queja').map((e, i) => sueltas(e, 40 + i * 9))
const dice = $$('.dice')
const dice2 = letrero(dice[0]), dice3 = letrero(dice[1]), azul = $('#que .fijo')
// lo que da vueltas en la cabeza: cada cosa en su órbita alrededor del cerebro. Va dos veces: la de `detras` queda atrás
// del lienzo, así que el cerebro la tapa cuando pasa por allá
const enVueltas = $('.vueltas'), detras = el('<div class="cabeza" aria-hidden="true"><div></div></div>')
$('.atras').append(detras)
const ORDEN = TX['que.orden'].split('\n')
const vueltas = TX['que.vueltas'].split('\n').map((t, i, l) => {
  const e = el(`<span><i></i><b>${t}</b><b class="en-orden">${ORDEN[i] || t}</b></span>`), b = el(`<span>${t}</span>`)
  enVueltas.firstElementChild.append(e)
  detras.firstElementChild.append(b)
  // van en dos órbitas cruzadas, para que nunca se encimen
  return { e, b, i, t, caras: e.querySelectorAll('b'), esc: 1, a: (Math.floor(i / 2) / Math.ceil(l.length / 2) + (i % 2) * 0.08) * VUELTA, de: i % 2 ? -1 : 1, r: azar(i * 2.7 + 5) * 11 }
})
/** Dónde va el cerebro, dónde el aro y en qué renglón queda cada cosa. Todo en el hueco que dejan las frases. */
function acomodaCabeza() {
  const alta = innerHeight > innerWidth, W = innerWidth, H = vh, orilla = parseFloat(getComputedStyle(dice3.e).left), n = vueltas.length, fil = Math.ceil(n / 2)
  const pie = (e) => e.offsetTop + e.offsetHeight, q = {}
  const em = parseFloat(getComputedStyle(vueltas[0].e).fontSize), an = [0, 1].map((c) => Math.max(1, ...vueltas.filter((s) => Math.floor(s.i / fil) === c).map((s) => Math.max(s.e.offsetWidth, s.caras[1].offsetWidth))))
  if (alta) {
    const a = pie(dice2.e) + H * 0.02
    q.w = Math.min(W * 0.84, (H - a) * 0.86)
    q.x = W / 2
    q.y = a + (H - a) * 0.41
  } else {
    q.w = Math.min(W * 0.43, H * 0.82)
    q.x = W * 0.712
    q.y = H * 0.475
  }
  // los renglones: en dos columnas, con su punto
  const libre = alta ? W - 2 * orilla : W * 0.49, esc = Math.min(1, libre / (an[0] + an[1] + 4 * em)), de = alta ? 0 : pie(dice3.e) + H * 0.075
  const paso = Math.min(em * esc * 1.86, alta ? 99 : (H * 0.945 - de) / fil), arriba = alta ? H * 0.955 - fil * paso : de
  for (const s of vueltas) {
    const c = Math.floor(s.i / fil)
    s.esc = esc
    s.x = orilla + (c ? libre - (an[1] + 1.3 * em) * esc : 0) + (1.3 * em + s.e.offsetWidth / 2) * esc - q.x
    s.y = arriba + ((s.i % fil) + 0.5) * paso - q.y
  }
  // el aro: en el teléfono, entre la frase y los renglones; en compu, donde estaba el cerebro
  if (alta) {
    const a = pie(dice3.e), b = arriba
    q.d = Math.min(W * 0.72, (b - a) * 0.86)
    q.ax = W / 2
    q.ay = (a + b) / 2
  } else (q.d = Math.min(W * 0.385, H * 0.7)), (q.ax = q.x), (q.ay = H * 0.52)
  if (E) {
    const Q = libretas.libreta[E.alta ? 'alta' : 'ancha'], c = E.foto.camara(Q, E.W, E.H, 0, E.V, 0, L.techo), d = E.d
    for (const s of vueltas) {
      const l = Q.lineas[Q.palabras.findIndex((p) => p === s.t)]
      if (!l) continue
      const P = [0, 2, 4, 6].map((i) => [(l[i] * Q.w * c.s + c.ox) / d, (l[i + 1] * Q.h * c.s + c.oy) / d])
      s.hoja = { turno: Q.palabras.length - 1 - Q.palabras.indexOf(s.t), x: (P[0][0] + P[2][0]) / 2 - q.x, y: (P[0][1] + P[2][1]) / 2 - q.y, r: (Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]) * 180) / Math.PI, esc: (Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) * 0.94) / Math.max(1, s.e.offsetWidth) }
    }
  }
  for (const e of [enVueltas, detras]) e.style.setProperty('--cx', `${q.x.toFixed(1)}px`), e.style.setProperty('--cy', `${q.y.toFixed(1)}px`)
  L.cabeza = q
  enVueltas.k = 0
}
dice2.pon(0)
dice3.pon(0)
if (E) for (const pon of [...quejas, luego.pon, hechos.pon, otra.pon, fin.pon]) pon(0) // nadie se asoma antes de que le toque
/** `k`: 0 no están, 1 girando, y de 1 a 2 cada cosa se va a su renglón. */
const TURNOS = (vueltas.length / 2 - 1) * 0.62 + 1.31
function gira(k) {
  const si = k > 0
  if (enVueltas.si !== si) (enVueltas.si = si), (enVueltas.style.visibility = si ? 'visible' : 'hidden')
  if (!si || (k === 2 && enVueltas.k === 2)) return // ya en su renglón no se mueve nadie
  enVueltas.k = k
  const e = frena(k, 2.6), { w } = L.cabeza, R = w * (E?.alta ? 0.55 : 0.46) * (1.7 - 0.7 * e), g = reloj * 0.36 + (1 - e) * 1.6
  for (const s of vueltas) {
    const a = s.a + g * s.de, z = Math.cos(a), f = (z + 1) / 2
    // por turnos, uno de cada columna: el que sigue sale cuando el de antes ya casi llegó
    const q = k > 1 ? entre((k - 1) * TURNOS - (s.i % (vueltas.length / 2)) * 0.62 - (s.i < vueltas.length / 2 ? 0 : 0.31)) : 0, p = 1 - frena(q, 4.4)
    let X = mezcla(s.x, Math.sin(a) * R, p), Y = mezcla(s.y, z * s.de * w * 0.27, p), Z = z * R * 0.75 * p, giro = s.r * p, tam = mezcla(s.esc, 1, p)
    const deHoja = s.hoja && k < 1 ? 1 - suave((k - s.hoja.turno * 0.15) / 0.46) : 0 // las tres de la libreta se despegan de su renglón, una por una
    if (deHoja) (X = mezcla(X, s.hoja.x, deHoja)), (Y = mezcla(Y, s.hoja.y, deHoja)), (Z *= 1 - deHoja), (giro = mezcla(giro, s.hoja.r, deHoja)), (tam = mezcla(tam, s.hoja.esc, deHoja))
    const T = `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,${Z.toFixed(1)}px) rotate(${giro.toFixed(2)}deg) scale(${tam.toFixed(4)})`
    const atras = z < 0 && p === 1 && deHoja < 0.4, o = (suave(k * (s.hoja ? 5 : 1.6) - (s.hoja ? 0 : 0.35)) * mezcla(1, 0.34 + 0.66 * f, p) * (k > 1 && q < 0.45 ? mezcla(1, 0.16, suave((k - 1) * 6)) : 1)).toFixed(3) // la que espera su turno, y la que va en el aire, casi ni se ven
    ;(atras ? s.b : s.e).style.transform = T
    s.e.style.opacity = atras ? 0 : o
    s.b.style.opacity = atras ? o : 0
    // al llegar a su renglón se le prende su punto
    const n = prende((q - 0.72) * 0.5)
    if (s.n !== n) s.e.style.setProperty('--n', (s.n = n).toFixed(3))
    // y se voltea, como letrero de terminal: lo que era pendiente ya trae su respuesta
    const v = entre((q - 0.62) / 0.3)
    if (s.v !== v) (s.v = v), s.caras.forEach((c, j) => ((c.style.transform = `scaleY(${Math.max(0, Math.cos(v * Math.PI) * (j ? -1 : 1)).toFixed(3)})`), (c.style.visibility = v < 0.5 === !j ? 'inherit' : 'hidden')))
  }
}
/**
 * El cable: en la cabeza de alguien es un enredo; Soma lo saca de ahí y lo deja enrollado. Se dibuja y se retira a su
 * propio paso. Le corre luz por dentro: en el cerebro, a ratos y por todos lados; en el aro, pareja y sin parar.
 */
const C = { cer: 0, aro: 0, dobla: 0, va: 0, golpe: -9, fin: 0, ve: 0, aire: 0.0022, borra: 0, orden: 0 }
function cables(z, idea, dt) {
  if (!L.cabeza) return null
  const brinca = dt > 0.5, h = Math.min(dt, 0.05), listo = E.cable.listo
  // con mala señal, mientras baja el cable se ve borroso: lo que da vueltas nunca le da vueltas a nada
  C.borra = brinca ? +(!!idea && !listo) : entre(C.borra + (idea && !listo ? dt : -dt) / 0.5)
  C.orden = brinca ? +(idea === 2) : entre(C.orden + (idea === 2 ? dt : -dt) / 0.6)
  if (!listo && !C.borra) return null
  C.cer = !listo || (z === 'libreta' && G.riega < 0.94) ? 0 : brinca ? +(idea === 1) : entre(C.cer + (idea === 1 ? (C.aro < 0.2 ? dt / 1.35 : 0) : -dt / 0.52))
  C.aro = !listo ? 0 : brinca ? +(idea === 2) : entre(C.aro + (idea === 2 ? (C.cer < 0.08 ? dt / 1.55 : 0) : -dt / 0.36))
  // el tallo es un resorte: se cimbra al tocarlo y al pasar la página
  C.va += (-C.dobla * 70 - C.va * 5) * h + ((L.y1 ?? y) - y) * 0.0016
  L.y1 = y
  C.dobla = brinca ? 0 : C.dobla + C.va * h
  // ya con SOMA completo prenden los focos, uno tras otro, y la planta crece hasta abrazar las letras
  const letrero = finales[E.alta ? 'alta' : 'ancha'], fin = z === 'contacto' && G.final > 0.985 && !!letrero.mapa
  C.fin = brinca ? (fin ? 9 : 0) : fin ? C.fin + dt : 0
  C.ve = brinca ? +fin : entre(C.ve + (fin ? dt / 0.4 : -dt / 0.22))
  C.aire += (0.0022 + Math.min(0.012, Math.abs(E.mira.x - (C.mx ?? E.mira.x)) * 0.5) - C.aire) * Math.min(1, dt * 1.6)
  C.mx = E.mira.x
  if (!C.cer && !C.aro && !C.borra && !(z === 'contacto' && C.ve)) return null
  return () => {
    const { d } = E, q = L.cabeza, sale = []
    // si la cámara ya se está alejando, el cable está pegado a la pantalla de ese celular
    let k = 1, dx = 0, dy = 0, alfa = z === 'portada' ? suave((G.k - 0.84) / 0.12) : 1
    if (z === 'sistemas' && E.lugar) {
      const a = E.foto.camara(sistemas[0].lugares[E.alta ? 'alta' : 'ancha'], E.W, E.H, 1)
      k = E.lugar.s / a.s
      dx = E.lugar.ox - a.ox * k
      dy = E.lugar.oy - a.oy * k
      alfa = 1 - suave((G.sale - 0.4) / 0.14)
    }
    const pon = (que, x, y, w, h, mas) => sale.push({ que, x: x * d * k + dx, y: y * d * k + dy, w: w * d * k, h: h * d * k, alfa, ...mas })
    if (C.borra) {
      const k = suave(C.borra), o = suave(C.orden), w = q.d / 0.88
      if (o < 1) pon('cerebrito', q.x - q.w / 2, q.y - q.w * 0.465, q.w, q.w * 1.2, { u: 1, alfa: alfa * k * (1 - o) })
      if (o > 0) pon('arito', q.ax - w / 2, q.ay - w / 2, w, w, { u: 1, alfa: alfa * k * o })
    }
    if (C.cer) {
      const alto = q.w * 1.2, golpe = reloj - C.golpe, r = golpe < 1.2 ? golpe / 1.05 : ((reloj + 0.6) % 3.1) / 1.7
      pon('cerebro', q.x - q.w / 2, q.y - alto * 0.3875, q.w, alto, { u: 1 - (1 - C.cer) ** 2.1, luz: C.cer === 1 ? 0.46 + r * 0.9 : -9, cola: 15, cimbra: C.dobla + Math.sin(reloj * 0.9) * 0.010 + Math.sin(reloj * 1.7 + 1) * 0.004, mira: [E.mira.x * 0.05 + Math.sin(reloj * 0.5) * 0.012, E.mira.y * 0.04 + Math.sin(reloj * 0.37) * 0.008] })
    }
    if (C.aro) {
      const w = q.d / 0.88, u = frena(entre((C.aro - 0.12) / 0.88), 2.2)
      pon('aro', q.ax - w / 2, q.ay - w / 2, w, w, { u, luz: C.aro === 1 ? ((reloj * 0.42) % 1) * 1.5 : -9, cola: 5 })
      // el punto cae en medio y el cable se le enrolla alrededor
      const s = C.aro / 0.2, c = s < 1 ? 1 + 0.9 * (1 - s) ** 2 : 1 + 0.1 * Math.exp(-6 * (s - 1)) * Math.sin((s - 1) * 9), wp = (q.d * 0.353 * c) / 0.46
      pon('punto', q.ax - wp / 2, q.ay - wp / 2, wp, wp, { u: 1, alfa: alfa * suave(s * 2.4) })
    }
    if (z === 'contacto' && C.ve && letrero.mapa) {
      const [a, b, c2, d2] = letrero.caja, p = E.delLogo(a, b), q2 = E.delLogo(c2, d2)
      sale.push({ que: 'final', L: letrero, x: p[0], y: p[1], w: q2[0] - p[0], h: q2[1] - p[1], alfa: suave(C.ve), u: 0.001 + frena(entre((C.fin - 0.5) / 3.4), 1.7), luz: Math.max(0.001, (C.fin - 0.25) / 0.62), hora: reloj, viento: C.aire })
    }
    return sale
  }
}
/** Un letrero que entra y sale a su paso, no al del dedo: donde se detenga, acaba de armarse. */
const entraLetrero = (l, si, dt, entra = 0.75, sale = 0.2) => {
  const k = entre((l.k || 0) + (dt > 0.5 ? (si ? 1 : -1) : si ? dt / entra : -dt / sale))
  if (k !== l.k) l.pon((l.k = k))
}
const pasos = $$('.paso'), fichas = $$('.obra'), telones = $$('.fondos i'), pieP = $('.portada-pie'), nav = $('.nav'), etiqueta = $('#etiqueta')
const formulario = $('form.falta'), yaEsta = $('.falta--ya')
// ── la portada: «No hay sistema.», hasta que alguien lo arregla ──
const impreso = $('.impreso'), nohay = $('.nohay'), lema = $$('.lema > span')
const escribeYa = aMano($('.plumon'), { junta: -40 }), escribeMemoria = $('.lema em') ? aMano($('.lema em'), { junta: -30 }) : () => {}
const NOCHE = 'rgb(70 76 94)', h1 = $('#titulo'), luna = $('.luna')
/** Parte un texto en letras sin que pierdan su espaciado. */
function enLetras(e) {
  const n = e.firstChild, r = document.createRange(), em = parseFloat(getComputedStyle(e).fontSize)
  const x = () => [...e.childNodes].flatMap((h) => [...(h.data ?? h.firstChild.data)].map((_, i) => (r.setStart(h.data ? h : h.firstChild, i), r.setEnd(h.data ? h : h.firstChild, i + 1), r.getBoundingClientRect().left)))
  const antes = x(), t = n.data
  e.replaceChildren(...[...t].map((l) => (l === ' ' ? document.createTextNode(l) : Object.assign(document.createElement('i'), { textContent: l }))))
  let van = 0
  x().forEach((ahora, i) => {
    const l = e.childNodes[i], falta = antes[i] - ahora - van
    if (l.style) (l.style.marginLeft = `${(falta / em).toFixed(4)}em`), (l.dataset.l = l.textContent), (van += falta)
  })
  return [...e.children]
}
const focos = enLetras(nohay), lumbre = $('.lumbre')
const enMedio = () => (L.focos ||= focos.map((e) => (e.offsetLeft + nohay.offsetLeft + e.offsetWidth / 2) / parseFloat(getComputedStyle(h1).fontSize)))
/** El gris azulado de una letra sin sol, con `x` de corriente. */
const deNoche = (x) => `rgb(${[70, 76, 94].map((v, i) => Math.round(x <= 1 ? v * x : v + ([176, 188, 224][i] - v) * Math.min(1, (x - 1) * 1.1))).join(' ')})`
const pinta = (e, c) => e.c !== c && (e.style.color = e.c = c)

function titulo(t, fuera, reloj = 0) {
  const T = TIEMPOS, baja = suave(fuera / 0.34), s = E.sube(t), hay = prende(t - T.letrero)
  const luz = suave((t - T.amanece - 0.12) / 1.05), z = 0.93 + 0.07 * frena((t - T.letrero) / 0.9, 2.6)
  // a «No hay» se le acaba la corriente como a una mecha, de derecha a izquierda: cada letra da un último
  // golpe y se queda en brasa. Donde llega la brasa empieza la tinta de «ya hay»
  const vive = hay > 0 && t < T.muere + 0.75 && baja < 1
  if (vive !== L.nohay) nohay.style.display = lumbre.style.display = (L.nohay = vive) ? '' : 'none' // lo que no se ve no se calcula
  if (vive) {
    const junto = hay * amago(t - T.muere + 0.27)
    let suma = 0, donde = 0
    focos.forEach((e, k) => {
      const d = t - T.muere - (focos.length - 1 - k) * 0.045, q = d > 0 ? funde(d) : 0
      // apagado, a la hache le queda un falso contacto
      pinta(e, d > 0 ? brasa(q) : deNoche(junto * (k === 2 && L.apagado ? amago((reloj % 3.7) - 0.6) : 1)))
      const h = Math.min(0.9, q * 0.5).toFixed(2)
      if (e.h !== h) e.style.setProperty('--h', (e.h = h))
      suma += q
      donde += q * enMedio()[k]
    })
    lumbre.style.opacity = Math.min(1, suma * 0.125).toFixed(3)
    if (suma > 0.01) lumbre.style.transform = `translate3d(${(donde / suma).toFixed(3)}em,0,0)`
  }
  const seVe = !!hay && baja < 1 // aparte del número: redondeado, un cuadro en el último pixel la dejaba puesta para siempre
  const v = `${seVe}|${z.toFixed(4)}|${s.toFixed(4)}|${baja.toFixed(4)}|${hay.toFixed(3)}|${luz.toFixed(3)}|${t < T.amanece + 1.6 ? t.toFixed(3) : ''}`
  if (L.titulo === v) return
  L.titulo = v
  const paso = L.paso ||= parseFloat(getComputedStyle(h1).fontSize) * 0.86
  h1.style.visibility = seVe ? 'visible' : 'hidden'
  h1.style.transform = `translate3d(0,${(paso * (1 - s) + baja * vh * 0.58).toFixed(2)}px,0) scale(${z.toFixed(5)})`
  const x = mezcla(114, -44, luz)
  // la luz le entra de lado, por donde sale el sol
  impreso.style.backgroundImage = luz > 0 && luz < 1 ? `linear-gradient(98deg,${NOCHE} ${x.toFixed(1)}%,#a9b8dc ${(x + 22).toFixed(1)}%,#f4f6fb ${(x + 42).toFixed(1)}%)` : 'none'
  impreso.style.webkitTextFillColor = luz > 0 && luz < 1 ? 'transparent' : luz ? '' : deNoche(hay)
  // la luna crece conforme le sale el sol
  luna.style.backgroundPositionX = `${((Math.round(suave((t - T.amanece) / 1.5) * 23) / 23) * 100).toFixed(2)}%`
  // el punto final va pegado a la palabra: es un botón, así que vive en la capa de enfrente
  const F = paso / 0.86, dy = paso * (1 - s) + baja * vh * 0.58
  bola.style.visibility = seVe ? 'visible' : 'hidden'
  bola.style.opacity = 1 - suave(fuera / 0.1)
  // el sol le llega primero a ella
  const az = prende(t - T.amanece - 0.2)
  bola.style.setProperty('--c', az <= 0 ? deNoche(hay) : az === 1 || t > T.listo ? 'var(--azul)' : `rgb(${[[70, 10, 120], [76, 75, 158], [94, 255, 255]].map(([n, a, b]) => Math.round(az < 1 ? n + (a - n) * az : a + (b - a) * Math.min(1, (az - 1) * 2))).join(' ')})`)
  bola.style.transform = `translate3d(${(1.879 * F * (z - 1)).toFixed(2)}px,${(0.257 * F * (z - 1) + dy).toFixed(2)}px,0) scale(${z.toFixed(4)})`
}
// un botón nace siendo su puro aro, y de ahí se desenrolla
const nace = (b, q) => {
  const k = frena(q, 3.4), v = k < 1 ? Math.min(0.9999, k).toFixed(4) : 'ya'
  if (b.v === v) return
  b.v = v
  if (k >= 1) return (b.style.clipPath = b.style.opacity = b.style.scale = '')
  const w = b.offsetWidth, h = b.offsetHeight
  b.style.clipPath = `inset(-6px ${((1 - suave((k - 0.24) / 0.76)) * (w - h)).toFixed(1)}px -10px -6px round 99px)`
  b.style.opacity = suave(k / 0.12)
  b.style.scale = suave(k / 0.24) * 0.4 + 0.6
}
const botonP = $('.portada-pie .boton'), botonN = $('.boton--nav'), ligaP = $('.portada-pie .liga'), bola = $('.bola'), indice = $$('.indice button'), menu = $$('.nav nav:not(.indice) > *'), logoN = $('.marca svg')
function entrada(t, fuera, reloj) {
  titulo(t, fuera, reloj)
  escribeYa(Math.min((t - TIEMPOS.mano) / 0.52, (0.1 - fuera) / 0.05))
  if (t >= TIEMPOS.listo) L.salio = true
  const p = (L.salio ? 9 : t) - TIEMPOS.pie, s = 1 - suave((fuera - 0.03) / 0.12), w = `${Math.min(p, 3).toFixed(3)}|${s && fuera.toFixed(4)}`
  if (L.pie === w) return
  L.pie = w
  pieP.style.opacity = s
  pieP.style.visibility = s > 0 && p > 0 ? 'visible' : 'hidden'
  lema.forEach((e, i) => {
    const q = frena((p - i * 0.09) / 0.85, 3.6)
    e.style.clipPath = q < 1 ? 'inset(-10% -20% 0 -5%)' : ''
    e.style.transform = q < 1 ? `translate3d(0,${((1 - q) * 105).toFixed(1)}%,0)` : ''
    e.style.opacity = suave(q * 3)
  })
  escribeMemoria((p - 0.38) / 0.6)
  nace(botonP, (p - 0.24) / 0.85)
  ligaP.style.opacity = suave((p - 0.6) / 0.35)
  menu.forEach((e, i) => (e.style.opacity = suave((p - 0.18 - i * 0.06) / 0.35) || 0))
  // el logo de arriba sale de su O
  const l = frena((p - 0.05) / 0.9, 3.4)
  logoN.style.clipPath = l < 1 ? `inset(-10% ${(1 - l) * 56}% -10% ${(1 - l) * 25}%)` : ''
  logoN.style.opacity = suave(p / 0.25)
}
/** El botón de arriba no sale donde ya hay uno grande que hace lo mismo: dos iguales en una pantalla estorban más de lo que ayudan. */
function deArriba(z, dt) {
  const yaHay = z === 'portada' ? G.k < 0.6 : z === 'contacto' ? y > G.s.contacto.a - vh * 0.4 && G.final < 0.5 : z === 'trabajos' && G.obra === TRABAJOS.length
  const k = dt > 0.5 ? +!yaHay : entre((L.arriba ?? 0) + (yaHay ? -dt / 0.3 : dt / 0.7))
  if (k === L.arriba) return
  botonN.style.visibility = (L.arriba = k) ? '' : 'hidden'
  nace(botonN, k)
}
let vh = innerHeight
// los botones de la vitrina: transparentes, encima de cada hueco, con el nombre en la cenefa
const huecosV = HUECO.map((i, k) => {
  const e = el(`<button type="button"${i < 0 ? ' hidden' : ''} data-obras="${i}" data-hueco="${k}" aria-label="${i < 0 ? '' : `Ver ${TRABAJOS[i].t}`}"><span>${i < 0 ? '' : TRABAJOS[i].t}${FLECHA}</span></button>`)
  $('.vitrina').append(e)
  return e
})
/** Las paradas: donde se queda la página al soltarla (rueda.js). */
const ponParadas = () => ((L.paradas = G.paradas().map(Math.round)), G.modo || (L.tramos = G.tramos()))
function mide() {
  $('.papelito')?.replaceChildren() // el ticket que cae se recorta otra vez, a la medida nueva
  vh = $('.fijo').offsetHeight || innerHeight // con la barra del navegador puesta: así nada brinca cuando se esconde
  if (!E) return
  const h0 = lienzo.clientHeight || innerHeight, d = densidad(innerWidth, h0)
  // la escena se acomoda en lo que se ve con la barra del navegador puesta, y en lo que dejan libre los textos
  const alto = (e) => e.getBoundingClientRect().top - e.closest('.fijo').getBoundingClientRect().top, sello = $('.fin-t'), F = parseFloat(getComputedStyle(h1).fontSize)
  E.mide(innerWidth, h0, d, vh)
  E.reparte()
  L.techo = (botonN.offsetTop + botonN.offsetHeight + 3) * d
  const quedan = !G.modo // en el portafolio lo demás está escondido: no hay qué medir
  if (quedan) E.huecos = E.alta ? { portada: [h1.offsetTop + F * 0.62, alto(pieP) - 8].map((v) => v * d), cierre: [alto(sello) + sello.offsetHeight + 12, alto($('.fin')) - 8].map((v) => v * d) } : null
  if (quedan) sistemas.forEach((s, i) => {
    s.lugares.alta.tope = E.alta ? (alto($('.tx', pasos[i])) - 12) * d : 0
    s.lugares.alta.techo = s.lugares.ancha.techo = L.techo
    const Q = s.lugares[E.alta ? 'alta' : 'ancha'], [a, b] = Q.esq
    const c = E.foto.camara(Q, E.W, E.H, 0, E.V, Q.tope, Q.techo), letras = $$('.queja, .sube', pasos[i])
    vivas[i].mide(Math.hypot(b[0] - a[0], b[1] - a[1]) * c.s)
    // en compu, si en la mesa hay algo a la altura de un renglón (`estorbo`), el renglón se corta antes de llegar
    for (const e of letras) e.style.maxWidth = ''
    if (Q.estorbo && !E.alta) for (const e of letras) {
      const [x, y0, y1] = Q.estorbo, y = alto(e) * d
      if (y < y1 * c.s + c.oy + 8 * d && y + e.offsetHeight * d > y0 * c.s + c.oy - 8 * d) e.style.maxWidth = `${Math.round((x * c.s + c.ox) / d - e.getBoundingClientRect().left - innerWidth * 0.018)}px`
    }
  })
  for (const l of Object.values(libretas)) l.alta.techo = l.ancha.techo = L.techo
  if (quedan) libretas.cel.alta.tope = E.alta ? (alto(otra.e) - 10) * d : 0
  L.paso = L.titulo = L.focos = 0
  if (quedan) acomodaCabeza()
  if (K) (K.tope = E.fuerza > 30 ? 1.5 : 2), K.mide()
  // el nombre de cada trabajo cabe completo, tenga las letras que tenga
  for (const { e } of nombres) {
    e.style.fontSize = ''
    const w = [...e.children].reduce((q, c) => q + c.offsetWidth, 0), cabe = innerWidth * 0.93
    if (w > cabe) e.style.fontSize = `${((parseFloat(getComputedStyle(e).fontSize) * cabe) / w).toFixed(1)}px`
  }
  // en teléfono, cada celular cabe entre el nombre (lo pisa tantito) y lo que se lee (nunca), sea del modelo que sea
  const pies = $$('.pie-obra', obras)
  E.obras.forEach((q, i) => {
    const n = nombres[i].e
    q.caja = E.alta && !quedan ? [n.offsetTop + parseFloat(getComputedStyle(n).fontSize) * 0.69, alto(pies[i]) - 9].map((v) => v * d) : null
  })
  G.mide(vh)
  ponParadas()
  if (!quedan) return
  // la vitrina: el mueble, entre su título y su botón. Y encima de cada hueco, un botón de verdad con su nombre
  {
    const Q = vitrinas[E.alta ? 'alta' : 'ancha'], t = hechos.e, b = $('.hechos-pie')
    L.vitrina = { L: Q, a: (alto(t) + t.offsetHeight + (E.alta ? 12 : 18)) * d, b: (alto(b) - (E.alta ? 12 : 20)) * d }
    const c = E.camaraVitrina(L.vitrina), px = (v, o, m) => `${((v * m * c.s + o) / d).toFixed(1)}px`
    huecosV.forEach((e, i) => {
      const [x0, y0, x1, y1] = Q.huecos[i]
      for (const [k, v] of [['--x', px(x0, c.ox, Q.w)], ['--y', px(y0, c.oy, Q.h)], ['--an', px(x1 - x0, 0, Q.w)], ['--al', px(y1 - y0 + Q.cenefa * 1.2, 0, Q.h)], ['--ce', px(Q.cenefa, 0, Q.h)]]) e.style.setProperty(k, v)
    })
  }
  // lo que dice cada número: en compu, debajo del suyo y no más ancho que lo que hay de uno a otro; en teléfono, a su derecha
  {
    const Q = L.pasos = cuentas[E.alta ? 'alta' : 'ancha'], orilla = L.orilla = parseFloat(getComputedStyle(luego.e.parentNode).paddingLeft), bajo = L.bajo = alto(luego.e) + luego.e.offsetHeight + Math.max(6, vh * 0.018), c = E.foto.camaraFocos(Q, innerWidth, vh, orilla, bajo), px = (v) => v * Q.w * c.s + c.ox, py = (v) => v * Q.h * c.s + c.oy
    dichos.forEach((e, i) => {
      const [x0, , y0, y1] = Q.numeros[i]
      e.style.setProperty('--x', `${px(E.alta ? Q.texto : x0).toFixed(1)}px`)
      e.style.setProperty('--y', `${(E.alta ? py((y0 + y1) / 2) : py(y1) + vh * 0.036).toFixed(1)}px`)
    })
    dichos[0].parentNode.style.setProperty('--w', `${((Q.numeros[1][0] - Q.numeros[0][0]) * Q.w * c.s - 34).toFixed(1)}px`)
  }
  for (const q of enPapel) (q.y = q.e.getBoundingClientRect().top + scrollY), (q.libre = 0)
  for (const c of caen) c.y = c.e.getBoundingClientRect().top + scrollY
}
/**
 * A cuántos puntos se pinta por cada uno de la pantalla. Se decide midiendo lo que tarda la tarjeta de video de este
 * aparato (E.mideFuerza): uno de gama alta va a todo detalle, y uno modesto con menos puntos, pero igual de fluido.
 */
const densidad = (w, h) => {
  const tope = Math.min(devicePixelRatio || 1, prueba && chico ? 1.6 : 2)
  return E.fuerza ? Math.max(Math.min(tope, 0.7), Math.min(tope, E.conviene(w, h))) : tope
}

// ── el ticket: todos los giros en un papel, y el último renglón para quien visita ──
const lienzoT = $('#ticket')
let K = null, turnoViva = 0, turnoT = 0
const traeTicket = () => (L.trae ||= creaTicket(lienzoT, BASE, MURO, TX['falta.sigue'], TX['muro.t']).then((k) => ((K = k), (K.quieto = quieto), (K.nombre = $('input', formulario).value.trim()), k)).catch((e) => (import.meta.env.DEV && console.error(e), void setTimeout(() => (L.trae = null), 3000))))
{
  // quien va con teclado o lector de pantalla también puede abrir el sistema de cada giro
  const l = $('.giros')
  l.innerHTML = MURO.flat().map(([g, t]) => `<button type="button" data-giro="${g}">${t}</button>`).join(' ')
  l.addEventListener('focusin', (e) => K && (K.senala = e.target.dataset.giro))
  l.addEventListener('focusout', () => K && (K.senala = null))
}
/** El muro de letras y su ticket: solo se pinta mientras se ve. */
function ticket(z) {
  const cae = z === 'luego' && G.cae < 1, si = !!K?.listo && (z === 'giros' || cae)
  if (L.ticket !== si) lienzoT.style.visibility = (L.ticket = si) ? 'visible' : 'hidden'
  // al seguir, el ticket se corta y la cámara baja con él: el mostrador se va para arriba y de abajo viene la pared del 1
  const p = cae ? G.cae : 0, v = p ? `translate3d(0,${(-p * vh).toFixed(1)}px,0)` : ''
  if (L.sube !== v) (lienzoT.style.transform = L.sube = v), (lienzoT.style.clipPath = p ? `inset(0 0 ${Math.max(0, lienzoT.clientHeight - vh)}px 0)` : ''), (lienzo.style.transform = p ? `translate3d(0,${((1 - p) * vh).toFixed(1)}px,0)` : ''), (cantoM.style.transform = `translate3d(0,${((1 - p) * vh).toFixed(1)}px,0)`), (cantoM.style.visibility = p ? 'visible' : 'hidden')
  suelto(z)
  if (!si) return
  if (cae) return K.pinta({ reloj, sinTicket: true })
  // las letras salen de la pantalla amarilla en la que se acaba de entrar
  const o = +suave(G.nace).toFixed(3)
  if (L.noche !== o) lienzoT.style.opacity = L.noche = o
  // ya quieto, en el teléfono las letras se mueven un cuadro sí y uno no
  const ya = K.corte < 0 && (G.aleja === 1 || (G.aleja === 0 && E.fuerza > 30))
  if (ya && L.ticketYa && dedo && !prueba && ++turnoT % 2) return
  L.ticketYa = ya
  K.mouse = dedo || !E.meta ? null : [((E.meta.x + 1) / 2) * innerWidth, ((E.meta.y + 1) / 2) * innerHeight]
  K.pinta({ aleja: G.aleja, reloj, hace: G.hace })
}

/** El ticket suelto: se corta de la impresora, cae dando vueltas y aterriza junto al 1. De ahí se va con los números. */
const cantoM = el('<div class="canto-m" aria-hidden="true"></div>'), papelito = el('<div class="papelito" aria-hidden="true"></div>')
lienzoT.after(cantoM, papelito)
function suelto(z) {
  const si = !!K?.listo && z !== 'giros' && (z === 'luego' || (z === 'hechos' && G.pasa < 1)) && L.pasos
  if (!si) {
    if (papelito.firstChild) papelito.replaceChildren(), (papelito.style.visibility = 'hidden')
    return
  }
  const de = (L.sueltoDe = papelito.firstChild ? L.sueltoDe : K.donde1())
  if (!papelito.firstChild) papelito.append(Object.assign(K.recorta(de.an), { style: `width:${de.an}px` })), (papelito.style.visibility = 'visible')
  // dónde aterriza: recargado en el pie del 1
  const Q = L.pasos, c = E.foto.camaraFocos(Q, innerWidth, vh, L.orilla, L.bajo), [, x1, y0, y1] = Q.numeros[0], largo = papelito.firstChild.largo, al = (y1 - y0) * Q.h * c.s * (E.alta ? 0.56 : 0.5), an = Math.min(al / largo, (E.alta ? 0.09 : 0.08) * innerWidth)
  const a = { x: x1 * Q.w * c.s + c.ox + an * (E.alta ? 0.02 : 0.34), y: y1 * Q.h * c.s + c.oy - (an * largo) / 2 + 1, an, g: 0.075 }
  const k = G.cae, e = suave((k - 0.08) / 0.92), vuela = Math.sin(Math.PI * Math.min(1, k * 1.04)), w = Math.exp(mezcla(Math.log(de.an), Math.log(a.an), suave((k - 0.2) / 0.78)))
  const [dx, dy] = E.alta ? [0, -G.pasa * vh] : [-G.pasa * innerWidth, 0]
  const x = mezcla(de.x, a.x, e) + Math.sin(k * 9) * innerWidth * 0.05 * vuela + dx, yy = mezcla(de.y, a.y, e) + vuela * vh * 0.03 + dy, g = mezcla(de.g, a.g, e) + Math.sin(k * 7.4) * 0.5 * vuela, cara = 1 - 0.34 * vuela * (0.5 - 0.5 * Math.cos(k * 14))
  papelito.style.transform = `translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0) rotate(${g.toFixed(4)}rad) scale(${((w / de.an) * cara).toFixed(4)},${(w / de.an).toFixed(4)}) translate(-50%,-50%)`
  papelito.classList.toggle('cayendo', k < 0.985)
}

/** El celular de quien visita: ya que se sabe cómo se llama su negocio, va en el anillo con los demás. */
function laSuya(z) {
  const s = E.suya, p = E.P[G.hueco]
  s.alfa = L.suya !== undefined && (z === 'portada' || z === 'contacto') ? p.alfa : 0
  if (!s.alfa) return
  Object.assign(s, { pos: p.pos, R: p.R, esc: p.esc, luz: p.luz })
  p.alfa = 0
}

/**
 * La vitrina: los huecos prenden uno por uno y luego se van presentando por turnos, cada quien con su página
 * andando. Al tocar uno, la cámara se mete a su pantalla: adentro ya es el portafolio (L.mete).
 */
const enHex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255), pieV = $('.hechos-pie')
const hayV = HUECO.map((i) => i >= 0), luzV = [0, 0, 0, 0]
if (E) muelle(pieV, 0, 9)
function vitrina(z, dt, o) {
  const aqui = z === 'hechos' || (z === 'luego' && G.pasa > 0)
  o.pasa = G.pasa
  if (!aqui && !L.enVitrina) return
  L.enVitrina = aqui
  const m = L.mete, quieta = aqui && !m && Math.abs(y - G.s.hechos.a) < vh * 0.03
  const hayFoto = !!L.vitrina.L.si, tarde = !!L.vitrina.L.tarde
  L.tv = z === 'hechos' && G.prenden ? (dt > 0.5 ? 1.5 : (L.tv || 0) + dt) : 0
  const vivos = [0, 1, 2, 3].filter((k) => hayV[k]), turno = L.tv > 2 && vivos.length ? vivos[Math.floor((L.tv - 2) / 3.6) % vivos.length] : -1
  const presenta = m ? m.k : L.sobre ?? turno
  for (let k = 0; k < 4; k++) {
    const van = L.tv - 0.16 - (E.alta ? [0, 1, 3, 2][k] : k) * 0.27, meta = hayFoto && hayV[k] && van > 0 ? (tarde ? 1 : prende(van)) * (L.sobre >= 0 && L.sobre !== k ? 0.42 : 1) : 0
    luzV[k] = dt > 0.5 || van < 0.6 ? meta : luzV[k] + (meta - luzV[k]) * (1 - Math.exp(-dt * 9))
    const v = quieta ? luzV[k].toFixed(2) : 0
    if (huecosV[k].v !== v) huecosV[k].style.setProperty('--v', (huecosV[k].v = v)), (huecosV[k].style.pointerEvents = quieta && v > 0.3 ? '' : 'none')
  }
  muelle(pieV, quieta && L.tv > 0.9 ? 1 : 0, dt)
  if (!aqui) return
  videos(presenta >= 0 ? HUECO[presenta] : -1, true)
  const liso = [0, 1, 2, 3].map(() => [0, 0, 0, 0])
  if (m) {
    m.v = entre(m.v + (m.va * (dt > 5 ? 9 : Math.min(dt, 0.05))) / 0.78) // al regresar hay un brinco, y aun así la cámara sale despacio
    liso[m.k] = [...enHex(TRABAJOS[HUECO[m.k]].color), suave((m.v - 0.34) / 0.4)]
    if (m.v === 1 && m.va > 0) return void (m.listo ||= (queueMicrotask(m.alFin), true)), (o.plano = [...enHex(TRABAJOS[HUECO[m.k]].color), 1])
    if (m.v === 0 && m.va < 0) L.mete = null
  }
  const q = m ? m.v : 0
  o.vitrina = { ...L.vitrina, cel: HUECO.map((i) => E.obras[Math.max(0, i)].cel), luces: luzV, liso, asoma: 1, cual: m?.k, mete: q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2 }
}

/** La luz del 3 se pasa al primer hueco de la vitrina: ella casi no se mueve, lo que se recorre es lo demás. Entre una pared y la otra, la esquina. */
const luzP = el('<div class="luz-que-pasa" aria-hidden="true"></div>'), esquina = el('<div class="esquina" aria-hidden="true"></div>')
lienzoT.after(esquina, luzP)
function pasaLaLuz(z) {
  const p = z === 'luego' || z === 'hechos' ? G.pasa : 0, si = p > 0 && p < 1, o = si ? suave(p / 0.2) * (1 - suave((p - 0.74) / 0.25)) : 0
  if (si || L.luzP !== undefined) (luzP.style.opacity = +o.toFixed(3)), (esquina.style.visibility = si ? 'visible' : 'hidden'), (L.luzP = si ? o : undefined)
  if (!si) return
  esquina.style.transform = E.alta ? `translate3d(0,${(vh * (1 - p)).toFixed(1)}px,0)` : `translate3d(${(innerWidth * (1 - p)).toFixed(1)}px,0,0)`
  const Q = L.pasos, c = E.foto.camaraFocos(Q, innerWidth, vh, L.orilla, L.bajo), [x0, x1, y0, y1] = Q.numeros[2], h = huecosV[0], q = suave((p - 0.26) / 0.5), [cx, cy] = E.alta ? [0, vh] : [innerWidth, 0]
  const de = [((x0 + x1) / 2) * Q.w * c.s + c.ox - p * cx, ((y0 + y1) / 2) * Q.h * c.s + c.oy - p * cy], a = [h.offsetLeft + h.offsetWidth / 2 + (1 - p) * cx, h.offsetTop + h.offsetHeight / 2 + (1 - p) * cy]
  luzP.style.transform = `translate3d(${mezcla(de[0], a[0], q).toFixed(1)}px,${mezcla(de[1], a[1], q).toFixed(1)}px,0) scale(${(1 + 0.35 * Math.sin(Math.PI * q)).toFixed(3)})`
}

// ── «Sigue abajo» ──
const sigueB = $('.sigue')
/** ¿Hay algo que leer o que picar donde saldría la flecha (o sus letras)? Depende del teléfono y de lo que diga el texto, así que se mide. */
function ocupado(que) {
  const c = $(que, sigueB).getBoundingClientRect(), r = document.createRange(), toca = (q) => q.right > c.left - 3 && q.left < c.right + 3 && q.bottom > c.top - 2 && q.top < c.bottom + 2
  const seVe = (e) => {
    for (; e; e = e.parentElement) if (((s) => s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.1)(getComputedStyle(e))) return false
    return true
  }
  return $$(`main :is(a, button, p, h2, h3)${L.rueda === 2 ? ', main .vueltas span' : ''}`).some((e) => toca(e.getBoundingClientRect()) && (e.matches('a, button') || (r.selectNodeContents(e), [...r.getClientRects()].some(toca))) && seVe(e))
}
/** La flecha de abajo: sale cuando la página ya se detuvo y falta por ver. Las letras, la primera vez o si alguien se queda mucho rato. */
function sigueAbajo(z, dt) {
  L.espera = Math.abs(y - (L.yAntes ?? y)) > 0.6 || arrastra || L.mete ? 0 : (L.espera || 0) + dt
  L.yAntes = y
  if (y > vh * 0.5) L.yaBajo = true
  // en el muro ya lo dice el papel, y en el último lugar ahí va un enlace
  const estorba = (z === 'giros' && (G.aleja < 0.5 || (L.suya === undefined ? K?.nombre || document.activeElement?.form === formulario : reloj - L.suya < 3.4 || yaEsta.classList.contains('pide')))) || (E.alta && z === 'sistemas' && G.paso === sistemas.length - 1) || y > L.paradas.at(-1) - 9
  const quiere = !estorba && !L.apagado && t > TIEMPOS.listo + 0.5 && L.espera > (L.yaBajo ? 1.1 : 0.4)
  L.cabeF = quiere ? L.cabeF ?? !ocupado('svg') : null
  const si = !!L.cabeF, quisiera = si && E.alta && !G.modo && z !== 'giros' && (!L.yaBajo || (L.espera > 7 && dt < 0.5))
  L.cabeL = quisiera ? L.cabeL ?? !ocupado('span') : null
  const dice = !!L.cabeL
  if (L.sigue !== si) sigueB.classList.toggle('si', (L.sigue = si))
  if (L.dice !== dice) sigueB.classList.toggle('letras', (L.dice = dice))
}
sigueB.addEventListener('click', () => rueda1?.salta(1))

// ── lo que se lee no se va volando con la página: se queda en su lugar mientras entra o se desvanece ──
// Si se fuera con ella, pasaría por encima del logo y de lo que está en el lienzo. Al papel de «Cómo se paga» sí se le ve
// moverse, que es papel; y lo que va abajo de él, llega con él.
const clavos = [['portada', 0], ['sistemas', 1], ['giros', 0], ['luego', 1], ['hechos', 1], ['otra', 0], ['contacto', 0]].map(([id, entra]) => ({ id, entra, e: $(`#${id} .fijo`), v: '' })), finP = $('.fin'), finD = $('.fin-d')
function clava() {
  for (const c of clavos) {
    const s = G.s[c.id], d = G.modo ? 0 : y > s.b ? y - s.b : c.entra && y < s.a ? y - s.a : 0, v = d && d < vh * 1.1 && d > -vh * 0.5 ? `translate3d(0,${d.toFixed(2)}px,0)` : ''
    if (c.v !== v) c.e.style.transform = c.v = v
  }
  const o = 1 - suave((y - G.s.contacto.b) / (vh * 0.1))
  if (L.finO !== o) (L.finO = o), (finP.style.opacity = o === 1 ? '' : o), (finP.style.visibility = o ? '' : 'hidden')
}

/**
 * Cada lugar cuenta lo suyo: primero cómo es hoy y luego cómo queda. Corre nada más el que se está viendo, y empieza otra
 * vez cada que se llega. Devuelve el que va corriendo.
 */
let contando = null
function historia(z, dt) {
  const id = prueba ? L.enseña : z === 'sistemas' && G.entra < 0.5 ? sistemas[G.paso].lugar : z === 'libreta' && G.sale > 0.02 ? 'libreta' : z === 'otra' && G.mete < 0.5 && y > G.s.otra.a - vh * 0.45 ? 'cel' : null
  const c = id && (L.fotos || prueba) ? corto(id) : null
  if (contando !== c) {
    contando?.para()
    contando = c
    if (!prueba) c?.empieza()
  }
  if (!prueba) c?.cuadro(dt)
  return c
}

const clara = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b > 0.62
function cuadro(dt) {
  reloj += dt
  // apagado: la entrada corre para atrás hasta que otra vez no hay sistema
  if (L.apagado) t = Math.max(TIEMPOS.noche + 0.07, Math.min(t, TIEMPOS.listo) - dt * 2.7)
  else t += dt * prisa
  if (t > TIEMPOS.listo) prisa = 1
  const z0 = G?.zona
  // el dedo: se arrastra y sigue girando solo
  G.libre -= dt * 0.03
  if (!arrastra) (G.libre += giraVel * dt), (giraVel *= Math.exp(-dt * 1.9))
  if (G.modo) (L.llega = dt > 0.5 ? 1 : Math.min(1, (L.llega || 0) + dt / 1.05)), (G.llega = frena(L.llega, 2.6))
  // al que sigue ya se llega con su celular apagado, si su historia está lista para empezar
  if (G.zona === 'sistemas' && G.cambio > 0 && sistemas[G.paso + 1]) sistemas[G.paso + 1].apagado = !!cortos[sistemas[G.paso + 1].lugar + (E.alta ? 'alta' : 'ancha')]?.lista
  const o = G.va(y, reloj), z = G.zona
  pide(z)
  const cuento = historia(z, dt)
  if (o.lugar) {
    o.lugar.corto = cuento
    if (z === 'sistemas') {
      const s = sistemas[G.paso], Q = o.lugar.L
      s.apagado = !!cuento?.antes // mientras se cuenta cómo es hoy, su pantalla todavía no prende
      o.lugar.pantalla = s.apagado ? 0 : 1
      // el poste del barbero se va deteniendo, y vuelve a girar cuando prende el celular
      if (Q.vivo?.que === 'poste') Q.vivo.reloj = (Q.vivo.reloj ?? 0) + dt * (!cuento?.hay ? 1 : cuento.t < cuento.enciende ? Math.max(0, 1 - cuento.t / 1.8) : Math.min(1, (cuento.t - cuento.enciende) / 0.7))
    }
  }
  // El dedo decide a dónde se va; cómo entra y sale cada cosa va a su propio paso, y siempre acaba. Así, donde se
  // detenga la página nunca queda una frase a medio armar.
  // ── lo de atrás ──
  entrada(t, z === 'portada' ? G.k : 1)
  // ── qué es Soma: todo da vueltas alrededor de una frase, y luego cada cosa se va a su renglón ──
  const idea = z === 'que' || z === 'libreta' ? Math.max(0, G.idea) : z === 'sistemas' && G.sale < 1 ? 2 : 0
  if (L.enQue !== (z === 'que')) detras.style.display = (L.enQue = z === 'que') ? 'block' : 'none'
  if (idea || L.rueda || dice2.k || dice3.k) {
    const de = L.rueda || 0
    L.rueda = dt > 0.5 || !idea ? idea : de < idea ? Math.min(idea, de + dt / (de < 1 ? 1.1 : 1.7)) : Math.max(idea, de - dt / 0.7)
    gira(L.rueda < 1 ? L.rueda : 1 + entre((L.rueda - 1 - 0.1) / 0.9))
    // en teléfono las tres frases salen justo de donde va el título: primero se van
    entraLetrero(dice2, idea === 1 && (z === 'que' || G.riega > 0.86) && (!E.alta || L.rueda > 0.58 || dt > 0.5), dt)
    entraLetrero(dice3, idea === 2 && (L.rueda > 1.12 || dt > 0.5), dt)
  }
  o.cables = cables(z, idea, dt)
  // ── los sistemas ──
  const seVa = G.entra > 0
  const libre = (i) => pasos.every((e, j) => j === i || !((e.q || 0) > 0.04)) // el que sigue espera a que el de antes se haya ido
  pasos.forEach((e, i) => {
    // la queja se escribe a su paso, no de golpe
    const si = z === 'sistemas' && G.activo === i && G.sale > 0.9 && !seVa && libre(i)
    const v = entre((e.q || 0) + (dt > 0.5 ? (si ? 1 : -1) : si ? dt / 0.85 : -dt / 0.13))
    if (v !== e.q) (e.q = v), quejas[i](si ? v : v * 1.4)
  })
  pasos.forEach((e, i) => muelle(e, z === 'sistemas' && G.activo === i && G.sale > 0.93 && !seVa && libre(i) ? 1 : 0, dt, G.cambio > 0 ? 16 : 7))
  if (z === 'sistemas') {
    // la pantalla de cada lugar cuenta lo suyo sola, desde que se llega
    if (L.cual !== G.paso || cuento?.antes) (L.cual = G.paso), (L.va = 0)
    if (cuento?.hay ? !cuento.antes : G.activo === G.paso && G.sale > 0.9) L.va = dt > 0.5 ? 1 : Math.min(1, L.va + dt / 3.6)
    if (!dedo || dt > 0.5 || ++turnoViva % 2) vivas[G.paso].pinta(L.va) // en el teléfono, un cuadro sí y uno no
  } else L.cual = -1
  // ── el portafolio ──
  const x = z === 'trabajos' ? G.obra : -1
  telones.forEach((e, i) => {
    const r = z === 'giros' ? +(i === telones.length - 1) : x < 0 ? 0 : i === x || (i === x - 1 && G.u < 0.3) ? 1 : i === x + 1 && x < TRABAJOS.length ? suave((G.u - 0.84) / 0.16) : 0
    const v = (r * 76).toFixed(2)
    if (e.v !== v) (e.v = v), (e.style.clipPath = `circle(${v}% at 50% ${E.alta ? 45 : 53}%)`)
  })
  fichas.forEach((e, i) => muelle(e, z === 'trabajos' && G.obra === i && G.u > 0.2 && G.u < 0.7 ? 1 : 0, dt))
  nombres.forEach((n, i) => n.pon(z !== 'trabajos' ? 0 : i === G.obra ? entre((G.u - 0.02) / 0.3) * (1 - entre((G.u - 0.68) / 0.12)) : 0))
  if (z === 'trabajos' || (z !== 'hechos' && E.obras.some((q) => q.cel.video || q.placa?.video))) videos(z === 'trabajos' ? G.obra : -1)
  // ── el ticket ──
  ticket(z)
  const enfrente = z === 'giros' && G.aleja > 0.86 && y < G.s.giros.b + vh * 0.02, hace = L.suya === undefined ? -1 : reloj - L.suya
  muelle(formulario, enfrente && hace < 0 ? 1 : 0, dt)
  muelle(yaEsta, enfrente && hace > 1.7 ? 1 : 0, dt)
  // ── lo demás ──
  if (!G.modo && y + vh > G.s.pago.a && y < G.s.pago.a + G.s.pago.alto) for (const c of caen) cae(c, dt)
  if (!G.modo && y + vh > G.s.pago.a && y < G.s.pago.a + G.s.pago.alto) {
    const tope = L.techo / E.d - 8, [a, b] = L.tramos.pago, van = L.paradas.slice(a, b + 1)
    for (const q of enPapel) {
      // cuánto aire le queda contra el menú en su parada: ahí se lee completo, y se va en ese tramo
      q.libre ||= Math.max(8, Math.min(vh * 0.075, ...van.map((v) => q.y - v - tope).filter((v) => v > 0)))
      const o = Math.round(suave((q.y - y - tope) / q.libre) * 50) / 50
      if (q.o !== o) q.e.style.opacity = q.o = o
    }
  }
  if (L.enPago !== (z === 'pago')) document.body.classList.toggle('en-pago', (L.enPago = z === 'pago')) // la sombra se mece nada más si se ve
  // ── cómo se hace: se prende un número y con él lo que dice ──
  entraLetrero(luego, z === 'luego' && G.prenden, dt)
  const siguen = z === 'luego' || (z === 'hechos' && G.pasa < 1) // mientras pasa a la vitrina todavía se ven
  if (siguen || z0 === 'luego') {
    const dl = siguen ? dt : 9, { van, fuerza } = prendidos // si ya se fue, de una vez
    const pasando = G.pasa > 0 || (z === 'luego' && y > G.s.luego.b) // al irse a la vitrina se van prendidos, y si se regresa ya están
    L.cuenta = pasando ? 9 : z === 'luego' && G.prenden ? (dl > 0.5 ? 9 : (L.cuenta || 0) + dl) : 0
    const Q = cuentas[E.alta ? 'alta' : 'ancha']
    for (let i = 0; i < 3; i++) {
      const si = L.cuenta > 0.1 + i * 0.95 && !(i === 2 && G.pasa > 0.42) // uno tras otro; al irse, el 3 le pasa su luz a la vitrina
      van[i] = si ? (dl > 0.5 ? 9 : van[i] + dl) : fuerza[i] ? van[i] : 0
      fuerza[i] = si ? 1 : dl > 0.5 ? 0 : Math.max(0, fuerza[i] - dl / 0.22)
      muelle(dichos[i], si && !(G.pasa > 0) && z === 'luego' && G.prenden ? 1 : 0, dl, 5)
      if (!Q.foto && L.cuenta) (van[i] = 9), (fuerza[i] = 1) // si la foto viene tarde, cuando llegue ya va prendida
    }
    if (siguen) o.focos = { L: Q, iz: L.orilla * E.d, bajo: L.bajo * E.d, van, fuerza, luz: 1 }
  }
  // ── la vitrina y el final ──
  entraLetrero(hechos, z === 'hechos' && !L.mete && y > G.s.hechos.a - vh * 0.1 && y < G.s.hechos.a + vh * 0.96, dt)
  vitrina(z, dt, o)
  pasaLaLuz(z)
  entraLetrero(otra, z === 'otra' && y > G.s.otra.a - vh * 0.12 && y < G.s.otra.a + vh * 0.04, dt, 1.1, 0.13)
  const cierra = z === 'contacto' && G.k > 0.66 && y < G.s.contacto.b + vh * 0.012
  entraLetrero(fin, cierra, dt)
  muelle(finD, cierra && fin.k > 0.8 ? 1 : 0, dt) // ya que se leyó el título: si no, cruza por encima del anillo
  // ── de qué color va lo de arriba ──
  const curva = innerWidth * 0.022, enPago = !G.modo && y + 40 > G.s.pago.a + curva && y + 40 < G.s.pago.a + G.s.pago.alto - curva // las esquinas del papel son redondas
  // en los lugares manda la pared; de cerca, el color de la pantalla
  const enLugar = z === 'sistemas' && (G.pega > 0.68 ? clara(G.liso) : sistemas[G.paso].tinta !== '#ffffff')
  const claro = enPago || enLugar || (z === 'libreta' && G.riega < 0.42) || (z === 'otra' && G.mete < 0.5) || (z === 'giros' && G.aleja < 0.16) || (z === 'trabajos' && oscura(TRABAJOS[G.u > 0.9 ? G.obra + 1 : G.obra]?.tinta || '#ffffff'))
  document.body.classList.toggle('claro', claro)
  document.body.classList.toggle('boton-negro', enPago) // el de arriba es blanco siempre: nada más se cambia sobre el papel blanco
  document.body.classList.toggle('en-papel', enPago && y > G.s.pago.a + 40 && y + 120 < G.s.pago.a + G.s.pago.alto - curva)
  if (z === 'trabajos') indice.forEach((e, i) => e.classList.toggle('es', i === (G.u > 0.86 ? G.obra + 1 : G.obra)))
  document.body.classList.toggle('sobre-azul', z === 'que' || (z === 'libreta' && G.riega >= 0.42) || (z === 'giros' && G.aleja > 0.5) || (z === 'luego' && G.cae < 0.5))
  deArriba(z, dt)
  sigueAbajo(z, dt)
  clava()
  // la cámara descansa mientras el papel tapa todo; lo que se lee, nunca
  if (G.duerme && L.duerme) return
  L.duerme = G.duerme
  const ponP = o.placas
  o.placas = (P, r) => (ponP?.(P, r), laSuya(z))
  if (t < 1 || prueba) punto(t)
  if (L.luces) o.luces = L.luces
  E.pinta(t, reloj, o)
  // lo que se leía estaba en la pantalla de un celular: la cámara se aleja y se ve que ahí estaba
  // cómo queda lo dice el lugar donde va la página: si dependiera de lo que pasó antes, al subir de un brinco se quedaba vacía
  const leia = z === 'sistemas' && G.sale < 1, como = leia ? 'sale' : z === 'sistemas' ? '0' : ''
  if (leia) {
    let m = ''
    if (E.lugar) {
      const S = sistemas[0].lugares[E.alta ? 'alta' : 'ancha'], a = E.foto.camara(S, E.W, E.H, 1), q = E.lugar.s / a.s
      m = `translate3d(${((E.lugar.ox - a.ox * q) / E.d).toFixed(2)}px,${((E.lugar.oy - a.oy * q) / E.d).toFixed(2)}px,0) scale(${q.toFixed(5)})`
    }
    azul.style.transform = `translate3d(0,${(y - G.s.que.b).toFixed(2)}px,0) ${m}`
    azul.style.opacity = 1 - suave((G.sale - 0.4) / 0.14)
  } else {
    const d = z !== 'que' && z !== 'libreta' ? 0 : y > G.s.que.b ? y - G.s.que.b : Math.min(0, y - G.s.que.a), v = d ? `translate3d(0,${d.toFixed(2)}px,0)` : ''
    if (L.leia !== como || L.azul !== v) (azul.style.transform = L.azul = v), (azul.style.opacity = como)
  }
  L.leia = como
  marca(z)
  if (import.meta.env.DEV && z === 'sistemas') L.tarde0 = !!sistemas[0].lugares[E.alta ? 'alta' : 'ancha'].tarde // para revisar que se enfoque
}

// ── la inclinación: en el teléfono no hay cursor, pero la mano se mueve ──
// Lo que se ve se asoma hacia donde se incline. No importa cómo se agarre: el centro es la postura en la que se queda.
// Y el pulso no cuenta, o la escena nunca estaría quieta. (En iPhone el sistema obliga a preguntar primero: ahí no se usa.)
if (E && dedo && !quieto && !prueba && window.DeviceOrientationEvent && !window.DeviceOrientationEvent.requestPermission) {
  const I = { c: null, a: [0, 0], t: 0 }
  addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null || arrastra || E.fuerza > 24) return // un teléfono modesto mejor lo gasta en ir parejo
    const g = screen.orientation?.angle || 0, v = g === 90 ? [e.beta, -e.gamma] : g === 270 || g === -90 ? [-e.beta, e.gamma] : [e.gamma, e.beta]
    if (!I.c || Math.abs(v[0] - I.c[0]) > 60 || Math.abs(v[1] - I.c[1]) > 60) I.c = [...v] // la primera vez, o si se volteó el aparato
    const dt = Math.min(0.1, (e.timeStamp - I.t) / 1000)
    I.t = e.timeStamp
    for (let i = 0; i < 2; i++) {
      I.c[i] += (v[i] - I.c[i]) * dt * 0.35
      const q = Math.max(-1, Math.min(1, (v[i] - I.c[i]) / 16))
      if (Math.abs(q - I.a[i]) > 0.045) I.a[i] = q
    }
    E.meta = { x: I.a[0], y: I.a[1] }
    L.inclina = true
  })
}
/** Un golpecito en la mano, donde el aparato lo da: nada más cuando algo de verdad hace clic. */
const pulso = (ms) => dedo && !prueba && navigator.vibrate?.(ms)

// ── la etiqueta que sigue a la placa que se señala ──
let senala = null
/** La pantalla que le queda más cerca a quien mira. */
const deEnfrente = () => (E.ven || []).filter((s) => s.ruta && s.t.length < 17 && s.luz > 0.9 && s.x > E.W * 0.34 && s.x < E.W * 0.7).sort((a, b) => a.d - b.d)[0]
function marca(z) {
  if (senala || arrastra) L.toco = true
  // si nadie ha tocado nada, una se presenta sola: así se sabe que se pueden abrir
  const solita = !L.toco && !L.apagado && z === 'portada' && t > TIEMPOS.listo + 1.6 && t < TIEMPOS.listo + 5.2 ? (L.solita ||= deEnfrente()) : null
  const s = ((senala || solita) && (z === 'portada' || z === 'contacto') && t > TIEMPOS.listo && G.k < 0.12 | (z === 'contacto') && (senala || solita)) || null
  etiqueta.classList.toggle('si', !!s)
  lienzo.style.cursor = s || (z === 'sistemas' && L.enCel) ? 'pointer' : arrastra ? 'grabbing' : z === 'portada' ? 'grab' : ''
  if (!s?.caja) return
  if (etiqueta.de !== s) (etiqueta.de = s), (etiqueta.innerHTML = `<b>${s.suya ? L.nombre : s.t}</b><i>${TX['sistemas.probar']}</i>`)
  const w = etiqueta.offsetWidth, d = E.d
  const x = entre(s.x / d - w / 2, 12, innerWidth - w - 12), yy = Math.max(74, s.caja[1] / d - 62)
  etiqueta.style.translate = `${x.toFixed(1)}px ${yy.toFixed(1)}px`
}

// ── el apagador ──
function apagador(si = !L.apagado) {
  if (t < TIEMPOS.listo && !L.apagado) return
  if (L.apagado !== si) pulso(si ? 14 : [9, 34, 14])
  L.apagado = si
  bola.classList.remove('avisa')
  bola.setAttribute('aria-pressed', String(!si))
  bola.setAttribute('aria-label', `${TX[si ? 'bola.prender' : 'bola.apagar']} el sistema`)
  $('span', bola).textContent = TX[si ? 'bola.prender' : 'bola.apagar']
}
bola.addEventListener('click', () => apagador())

// ── tocar ──
const abre = (s) => (s.suya ? abreSuyo() : abreSistema({ ruta: s.ruta, titulo: s.t }))
if (E) {
  addEventListener('pointermove', (e) => {
    if (!L.inclina || e.pointerType === 'mouse') E.meta = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }
    if (arrastra && rueda1?.eje === 'y') arrastra = null // el dedo va para abajo: eso mueve la página, no el anillo
    if (arrastra) {
      const dx = e.clientX - arrastra.x
      arrastra.x = e.clientX
      arrastra.d += Math.abs(dx)
      const k = 2.2 / innerWidth
      G.libre += dx * k
      giraVel = mezcla(giraVel, (dx * k) / Math.max(0.008, (e.timeStamp - arrastra.t) / 1000), 0.4)
      arrastra.t = e.timeStamp
    } else if (e.pointerType === 'mouse') senala = e.target === lienzo ? E.toca(e.clientX, e.clientY) : null, (L.enCel = G.zona === 'sistemas' && e.target === lienzo && enCelular(e))
  })
  lienzo.addEventListener('pointerdown', (e) => (G.zona === 'portada' || G.zona === 'contacto') && ((arrastra = { x: e.clientX, d: 0, t: e.timeStamp }), (giraVel = 0)))
  const suelta = () => (arrastra = null)
  addEventListener('pointerup', (e) => {
    const d = arrastra?.d ?? 0
    suelta()
    if (e.target !== lienzo || d > 8 || rueda1?.eje || t < TIEMPOS.listo) return // si el dedo venía moviendo la página, no es un toque
    const s = E.toca(e.clientX, e.clientY)
    if (G.zona === 'sistemas') return enCelular(e) && abreCerca(G.paso)
    if (G.zona === 'trabajos') return s && (cuenta('trabajo'), open(TRABAJOS[s.obra].url, '_blank', 'noopener'))
    if (s && (G.zona === 'portada' || G.zona === 'contacto')) abre(s)
  })
  addEventListener('pointercancel', suelta)
}
lienzoT.addEventListener('pointermove', (e) => {
  if (!K || e.pointerType !== 'mouse') return
  K.senala = K.giro(e.clientX, e.clientY)?.giro || null
  lienzoT.style.cursor = K.senala ? 'pointer' : ''
})
lienzoT.addEventListener('pointerleave', () => K && (K.senala = null))
lienzoT.addEventListener('click', (e) => {
  const g = K?.giro(e.clientX, e.clientY)
  if (g) abreGiro(g.giro, g.t)
})
function abreGiro(giro, t) {
  const [ruta] = SUYO[giro] || ['tablero/hoy']
  abreSistema({ ruta, giro, titulo: E?.P.find((p) => p.ruta === ruta)?.t || t })
}
/** ¿El cursor está sobre el celular del lugar que se ve? */
const enCelular = (e) => !!E.lugar && G.pega < 0.3 && E.foto.toca(sistemas[G.paso].lugares[E.alta ? 'alta' : 'ancha'], E.lugar, e.clientX * E.d, e.clientY * E.d)
const abreCerca = (i) => abreSistema({ ruta: sistemas[i].ruta, giro: sistemas[i].giro, titulo: E?.P.find((p) => p.ruta === sistemas[i].ruta)?.t || '' })
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mepasa],[data-probar],[data-giro],[data-pared],[data-privacidad],[data-abrir-suyo],[data-otro],[data-deja],[data-diagnostico],[data-obras],[data-regresa]')
  if (!b) return
  if (b.dataset.mepasa) mePasa(b)
  else if (b.dataset.probar) FUERA || e.ctrlKey || e.metaKey || (e.preventDefault(), abreCerca(+b.dataset.probar))
  else if (b.dataset.giro) abreGiro(b.dataset.giro, b.textContent)
  else if ('pared' in b.dataset) abrePared()
  else if ('privacidad' in b.dataset) abrePrivacidad()
  else if ('abrirSuyo' in b.dataset) abreSuyo()
  else if ('otro' in b.dataset) otroNombre()
  else if ('deja' in b.dataset) pregunta('deja'), $('input', yaEsta).focus({ preventScroll: true })
  else if ('diagnostico' in b.dataset) diagnostico({ negocio: L.nombre })
  else if ('obras' in b.dataset) e.preventDefault(), abreObras(+b.dataset.obras || 0, b.dataset.hueco ? +b.dataset.hueco : -1)
  else if ('regresa' in b.dataset) regresa()
})
/**
 * «Me pasa»: esa queja se imprime y queda anotada. Ya es el diagnóstico, nada más que sin preguntar: en «Falta uno.» se
 * juntan con el nombre y el WhatsApp, y quien quiera contestar lo demás sigue desde ahí.
 */
function mePasa(b) {
  const si = b.getAttribute('aria-pressed') !== 'true', q = sistemas.find((s) => s.lugar === b.dataset.mepasa)
  anota(q.lugar, si)
  if (si) {
    cuenta('diagnostico')
    pulso([7, 60, 7, 60, 7, 60, 7])
    imprime(q.queja, $('.queja', b.closest('.paso')), BASE)
  }
  marcaQuejas()
  comoVa()
}
/** Cada botón dice si ya se anotó, y en el ticket, cuántas van. */
function marcaQuejas() {
  const van = anotadas(), orden = mio()?.pasa || []
  for (const b of $$('[data-mepasa]')) {
    const si = van.some((q) => q.lugar === b.dataset.mepasa)
    b.setAttribute('aria-pressed', String(si))
    b.classList.toggle('mandado', si)
    ;($('span', b) || b).textContent = TX[si ? 'sistemas.anotado' : 'sistemas.mepasa']
    if (!$('.cual', b)) b.append(el('<b class="cual" aria-hidden="true"></b>'))
    if (si) $('.cual', b).textContent = orden.indexOf(b.dataset.mepasa) + 1
  }
  const talon = $('.van')
  talon.classList.toggle('si', !!van.length)
  if (van.length) talon.textContent = van.length
  const p = $('p', formulario)
  p.textContent = van.length ? pon(TX[van.length > 1 ? 'falta.van' : 'falta.va'], { n: van.length }) : TX['falta.d']
  p.classList.toggle('van', !!van.length)
}
const alCerrar = () => {
  if (/^#(expediente|diagnostico)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search)
  marcaQuejas()
  comoVa()
  // si el nombre se puso allá, su ticket ya sale en «Falta uno.» y su celular, en el anillo
  const d = mio()
  if (d?.negocio && (L.suya === undefined || L.nombre !== d.negocio)) lanza(d.negocio, true)
  else if (L.suya !== undefined) pregunta(d?.tel ? 'tel' : '')
}
const diagnostico = (o) => import('./diagnostico.js').then((m) => m.abreDiagnostico({ ...o, alCerrar })).catch(() => (location.href = wa(MENSAJE.problema)))
/** A quien ya lo empezó o ya lo mandó, los botones le dicen por dónde va. */
function comoVa() {
  const m = mio(), k = m?.completo ? 'ya' : m?.tel || m?.paso >= 2 || m?.pasa?.length ? 'sigue' : ''
  for (const b of $$('button[data-diagnostico]')) {
    if (b.closest('.falta')) continue
    const e = $('span', b) || b
    b.dataset.dice ||= e.textContent
    e.textContent = k ? TX[`diagnostico.${k}${b.closest('.nav') ? '' : '.largo'}`] : b.dataset.dice
  }
}
if (mio()) queueMicrotask(comoVa)
queueMicrotask(marcaQuejas)
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href^="https://wa.me"]')) cuenta('whatsapp')
  if (e.target.closest('.obra a:not([data-wa])')) cuenta('trabajo')
})

// ── el que falta ──
// adivinar el giro por el nombre pesa lo suyo: llega cuando ya se está cerca de ponerlo
const traeAdivina = () => import('../content/adivina.js')
/** Qué sistema se le enseña a cada giro y qué dice el botón de su pantalla. */
const SUYO = { restaurante: ['pedidos/cliente', 'Ver el menú'], bar: ['comandero/mesas', 'Pedir otra ronda'], cafeteria: ['pedidos/cliente', 'Pedir para llevar'], taqueria: ['pedidos/cliente', 'Pedir aquí'], barberia: ['agenda/reservar', 'Apartar mi hora'], salon: ['agenda/reservar', 'Apartar mi cita'], spa: ['agenda/reservar', 'Apartar mi cita'], dentista: ['agenda/reservar', 'Agendar mi cita'], consultorio: ['agenda/reservar', 'Agendar mi cita'], veterinaria: ['agenda/reservar', 'Agendar su cita'], optica: ['agenda/reservar', 'Agendar mi examen'], gimnasio: ['mensualidades/acceso', 'Entrar'], escuela: ['mensualidades/control', 'Ver mi grupo'], hotel: ['agenda/anticipo', 'Reservar'], eventos: ['cotizador/cotizar', 'Cotizar mi evento'], ropa: ['catalogo/tienda', 'Ver la tienda'], abarrotes: ['caja/venta', 'Ver lo que hay'], ferreteria: ['cotizador/cotizar', 'Cotizar material'], papeleria: ['catalogo/whatsapp', 'Ver el catálogo'], farmacia: ['inventario/caducidades', 'Ver lo que hay'], carniceria: ['pedidos/mostrador', 'Pedir para recoger'] }
/** `callado`: el nombre se puso en el diagnóstico, aquí nada más se acomoda. */
async function lanza(nombre, callado) {
  const giro = (callado && mio()?.giro) || (await traeAdivina().catch(() => null))?.adivinaGiro(nombre) || 'general', [ruta, que] = SUYO[giro] || ['tablero/hoy', 'Entrar']
  L.nombre = nombre
  L.su = { ruta, giro }
  L.suya = reloj
  const d = callado ? mio() : seLlama(nombre, giro), van = d.completo && d.marcados?.length ? d.marcados.slice(0, 5) : anotadas().map((q) => q.queja)
  pregunta(d.tel ? 'tel' : '')
  sessionStorage.setItem('soma-negocio', nombre)
  if (!callado) cuenta('suyo')
  if (E) pintaSuya(E.gl, E.suya.tex, nombre, que)
  // si dijo que le pasa algo, el ticket sale con eso; si no, con la lista de giros y su nombre al final
  if (K) K.abajo = yaEsta.offsetTop
  if (K) K.mio = van.length ? [{ t: nombre, c: '#0a4bff', tope: 0.3 }, ...van.map((q) => ({ t: q })), { t: `folio ${d.id.slice(0, 4).toUpperCase()}`, tope: 0.15, peso: 0 }] : null
  if (K) (K.nombre = nombre), (K.corte = reloj)
  if (!callado) pulso([7, 153, 7, 153, 7, 153, 7, 153, 7, 293, 24]) // los jalones de la impresora, y el corte
  if (!E) return alTerminar()
  if (!dedo && !callado) setTimeout(() => L.suya !== undefined && G.zona === 'giros' && $('.boton[data-diagnostico]', yaEsta).focus({ preventScroll: true }), 2600)
}
/**
 * Lo que sigue después del nombre: '' el diagnóstico, 'deja' se pide el WhatsApp, 'va' se está mandando, 'tel' ya llegó,
 * 'no' no hay señal. Siempre una sola cosa que hacer.
 */
function pregunta(como) {
  const van = anotadas().length, listo = !!mio()?.completo
  const [t, d] = { deja: ['falta.deja.t', 'falta.deja.d'], va: ['falta.va.t', ''], tel: ['falta.llego', listo ? 'falta.listo.d' : 'falta.llego.d'], no: ['falta.luego', 'falta.luego.d'], copia: ['falta.copia', 'falta.copia.d'] }[como] || ['falta.ya', listo ? 'falta.listo' : van ? 'falta.tel' : 'falta.ya.d']
  yaEsta.classList.toggle('pide', como === 'deja')
  yaEsta.classList.toggle('con-tel', ['tel', 'no', 'copia'].includes(como))
  yaEsta.classList.toggle('mandando', como === 'va')
  $('h2', yaEsta).textContent = TX[t]
  $('p', yaEsta).textContent = d ? pon(TX[d], { negocio: L.nombre || '' }) : ''
  for (const b of $$('[data-diagnostico]', yaEsta)) ($('span', b) || b).textContent = TX[listo ? 'diagnostico.ya.largo' : 'falta.preguntas']
}
const abreSuyo = () => L.su && abreSistema({ ...L.su, titulo: L.nombre, negocio: L.nombre })
function otroNombre() {
  L.suya = undefined
  const i = $('input', formulario)
  i.value = ''
  if (K) (K.nombre = ''), (K.corte = -1)
  if (!E) alTerminar()
  setTimeout(() => i.focus({ preventScroll: true }), 420)
}
/** En la página quieta no hay animación: se cambia una cosa por la otra. */
const alTerminar = () => ((formulario.hidden = L.suya !== undefined), (yaEsta.hidden = L.suya === undefined), L.repinta?.())
$('input', formulario).addEventListener('input', (e) => {
  if (K && K.corte < 0) K.nombre = e.target.value.replace(/\s+/g, ' ').replace(/^ /, '')
  L.repinta?.()
})
formulario.addEventListener('submit', (e) => {
  e.preventDefault()
  const v = $('input', formulario).value.trim().replace(/\s+/g, ' ')
  if (v.length < 2) {
    formulario.classList.remove('no')
    void formulario.offsetWidth
    formulario.classList.add('no')
    return $('input', formulario).focus({ preventScroll: true })
  }
  $('input', formulario).blur()
  lanza(v)
})

// a dónde se contesta: con esto ya hay expediente, y las demás preguntas son para quien quiera
$('form', yaEsta).addEventListener('submit', async (e) => {
  e.preventDefault()
  const i = $('input', yaEsta), n = digitos(i.value)
  if (n.length !== 10) {
    yaEsta.classList.remove('no')
    void yaEsta.offsetWidth
    yaEsta.classList.add('no')
    $('.mal', yaEsta).textContent = TX['falta.mal']
    return i.focus({ preventScroll: true })
  }
  $('.mal', yaEsta).textContent = ''
  i.blur()
  if (FUERA) return pregunta('copia')
  pregunta('va')
  cuenta('contacto')
  const llego = await dejaWhatsApp(n, () => pregunta('no')) // si tarda se avisa que ya quedó guardado; se sigue intentando
  if (llego) cuenta('ticket')
  pregunta(llego ? 'tel' : 'no')
  comoVa()
})

// ── WhatsApp: el mensaje ya va escrito, según lo que se esté viendo ──
const mensaje = (de) => {
  if (de === 'idea') return MENSAJE.idea
  // si ya dijo qué le pasa, eso va en el mensaje
  const van = anotadas().map((q) => q.queja[0].toLowerCase() + q.queja.slice(1))
  if (van.length && !(de === 'nav' && G?.zona === 'sistemas')) return pon(MENSAJE[L.nombre ? 'quejasDe' : 'quejas'], { negocio: L.nombre, quejas: van.length > 1 ? `${van.slice(0, -1).join(', ')} y ${van.at(-1)}` : van[0] })
  if (L.nombre && G && ['giros', 'luego', 'hechos', 'pago', 'otra', 'contacto'].includes(G.zona)) return pon(MENSAJE.negocio, { negocio: L.nombre })
  if (de === 'nav' && G?.zona === 'sistemas') return pon(MENSAJE.sistema, { sistema: E.P.find((p) => p.ruta === sistemas[G.paso].ruta).t })
  return MENSAJE.problema
}
// de qué tono es el botón de cada trabajo: del de su tinta
for (const a of $$('.boton')) viste(a, a.closest('.obra[data-i]') ? (oscura(TRABAJOS[a.closest('.obra').dataset.i].tinta) ? 'negro' : 'blanco') : undefined)
for (const a of $$('[data-wa]')) for (const ev of ['pointerdown', 'focus', 'click']) a.addEventListener(ev, () => (a.href = wa(mensaje(a.dataset.wa))))

// ── el scroll ──
// A la página la mueve un resorte (rueda.js), con la rueda, el dedo o el teclado, y la escena va justo donde va ella.
const rueda1 = E && !quieto && !prueba ? creaRueda({ paradas: () => L.paradas, alMover: (ahora) => (L.seMueve = ahora) }) : null
const corte = $('#corte'), raiz = document.documentElement
/** Pone la página en un punto, sin rodar. */
const pone = (top) => (rueda1 ? rueda1.pone(top) : scrollTo({ top, behavior: 'instant' }))
/** Va a un lugar: si está cerca, rodando; si está lejos, con un corte, para no pasar volando por todo. */
function ve(top) {
  const lejos = Math.abs(top - scrollY) > vh * 2.5
  if (!lejos) return rueda1 ? rueda1.ve(top) : scrollTo({ top, behavior: 'smooth' })
  conCorte('#000', () => (pone(top), (L.brinco = true)))
}
/** Un corte: se tapa todo de un color, pasa lo que tenga que pasar y se destapa. */
function conCorte(color, fn) {
  corte.style.background = color
  corte.classList.add('si')
  setTimeout(() => (fn(), setTimeout(() => corte.classList.remove('si'), 90)), 190)
}

if (rueda1) rueda1.alla = ve

// ── el portafolio: su propio lugar, con su propia dirección (#trabajos) ──
// Se entra desde el menú, desde la vitrina o con el enlace; se sale con «Regresar», con Escape o con el botón de atrás.
const enObras = () => raiz.classList.contains('en-obras')
/** Entra en el trabajo `i`. Si se tocó un hueco de la vitrina, la cámara se mete por su pantalla. */
function abreObras(i = 0, hueco = -1, empuja = true) {
  i = Math.min(TRABAJOS.length - 1, Math.max(0, i))
  if (enObras()) return ve(i * (G?.largoObra || 0))
  if (L.mete) return
  if (empuja) history.pushState({ obras: 1 }, '', '#trabajos')
  const cambia = () => {
    L.regreso = scrollY
    raiz.classList.add('en-obras')
    L.mete = null
    if (E) (G.modo = true), (G.llega = L.llega = 0), mide()
    pone(E ? i * G.largoObra : $$('.obra')[i].getBoundingClientRect().top + scrollY)
    if (E) carteles(true)
  }
  if (E && hueco >= 0 && G.zona === 'hechos') L.mete = { k: hueco, v: 0, va: 1, alFin: cambia }
  else if (E) conCorte(TRABAJOS[i].color, cambia)
  else cambia()
}
function cierraObras() {
  if (!enObras()) return
  const i = Math.min(TRABAJOS.length - 1, G?.obra ?? 0), k = HUECO.indexOf(i), cambia = () => {
    raiz.classList.remove('en-obras')
    if (E) (G.modo = false), mide()
    pone(L.regreso ?? (E ? G.s.hechos.a : $('#hechos').getBoundingClientRect().top + scrollY))
    if (!E) return
    // de vuelta en la vitrina, la cámara sale de la pantalla del último que se vio
    if (k >= 0 && Math.abs(scrollY - G.s.hechos.a) < 4) L.mete = { k, v: 1, va: -1 }
    L.brinco = true
  }
  E ? conCorte(TRABAJOS[i].color, cambia) : cambia()
}
const regresa = () => (history.state?.obras ? history.back() : (history.replaceState(null, '', location.pathname + location.search), cierraObras()))
addEventListener('popstate', () => (location.hash === '#trabajos' ? enObras() || abreObras(0, -1, false) : cierraObras()))
addEventListener('keydown', (e) => e.key === 'Escape' && enObras() && !raiz.classList.contains('con-ventana') && regresa())

// ── ir a una sección, sin perderse el viaje ──
for (const a of $$('a[href^="#"]'))
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1), s = G?.s[id]
    if (!s || 'obras' in a.dataset) return
    e.preventDefault()
    ve(id === 'portada' ? 0 : s.a)
  })

// ── andando ──
if (E) {
  if (!prueba) {
    E.mide(innerWidth, innerHeight, Math.min(1, devicePixelRatio))
    await E.calienta()
    L.fuerza0 = E.mideFuerza()
  }
  mide()
  let ancho0 = innerWidth, alto0 = innerHeight
  addEventListener('resize', () => {
    // en el teléfono la barra de arriba se esconde al bajar: eso no es cambiar de tamaño
    if (dedo && innerWidth === ancho0 && Math.abs(innerHeight - alto0) < 170) return
    ancho0 = innerWidth
    alto0 = innerHeight
    const en = L.enParada || 0
    mide()
    L.duerme = false
    if (!L.muda) pone(L.paradas[en] ?? scrollY) // se queda en la misma idea
    sueltaGiradas() // y si se giró, son otras fotos
    prueba ? traeTodas() : ordena()
  })
  document.body.classList.add('viva')
  if (rueda1) raiz.classList.add('con-rueda')
}
// Un teléfono le puede quitar la memoria de video a la página que se queda atrás (al irse a WhatsApp, por ejemplo).
// Al volver se carga otra vez donde iba, sin la intro; y si vuelve a pasar, sale la versión quieta.
const revive = () => {
  if (!L.perdida || document.hidden || document.documentElement.classList.contains('con-ventana')) return
  L.perdida = false
  const van = +sessionStorage.getItem('soma-revive') || 0
  sessionStorage.setItem('soma-revive', van + 1)
  sessionStorage.setItem('soma-intro', '1')
  if (van > 1) detente()
  location.reload()
}
if (E) {
  lienzo.addEventListener('webglcontextlost', (e) => (e.preventDefault(), (L.perdida = true), revive()))
  document.addEventListener('visibilitychange', revive)
}
/** Quita la pantalla que carga: abajo ya está la escena, en el mismo punto. */
const destapa = () => carga.isConnected && !carga.classList.contains('fuera') && (carga.classList.add('fuera'), setTimeout(() => carga.remove(), 160))
/** Cuántas vueltas lleva la luz de la pantalla que carga. */
const vueltas0 = () => (gira1.getAnimations()[0]?.currentTime ?? 1000) / 1000 / LOGO.vuelta
/** La punta de la luz del logo. Mientras carga la mueve el CSS; en cuanto hay escena, el mismo reloj que a todo. */
function punto(t) {
  if (L.sinPunto) return
  // mientras sigue tapada, la escena se acomoda a donde vaya la luz del CSS: así, al destaparla, es la misma
  if (!L.destapada && !prueba) return (E.fase = vueltas0() - (t - LOGO.suelta) / LOGO.vuelta)
  const { v, r } = E.luz(t), q = t - LOGO.prende
  if (q > 0.12 && !prueba) return (L.sinPunto = true), luz.remove()
  gira1.style.animation = 'none'
  gira1.style.transform = `rotate(${(v * 360).toFixed(2)}deg)`
  punta.style.transform = `translateY(${((1 - r) * 578.7).toFixed(1)}%) scale(${mezcla(1, 2.6, (1 - r) ** 3).toFixed(3)})`
  punta.style.opacity = (suave((t - E.nace) / 0.16) * (1 - suave(q / 0.1))).toFixed(3)
}
const arranca = () => {
  if (listo) return
  listo = true
  sessionStorage.setItem('soma-intro', '1')
  if (visto || !E) t = Math.max(t, 0), luz.remove(), carga.remove()
  else {
    // la luz acaba la vuelta que llevaba, ya dentro de la escena, y de ahí se suelta
    t = LOGO.suelta - Math.max(0.36, 1 - vueltas0()) * LOGO.vuelta
    E.nace = -1e9
  }
  document.body.classList.remove('cargando')
  cuenta('visita')
  pendiente()
  // mientras corre la intro se van bajando las fotos (bajar no estorba; abrirlas y subirlas espera a que acabe)
  if (E && !navigator.connection?.saveData) adelantaTodo()
}
/** Ya que acabó la intro: se afina el tamaño del lienzo y se van trayendo las fotos. */
async function traeTodo() {
  // la primera medida fue con la tarjeta de video dormida; ahora ya lleva rato trabajando
  await turno()
  const f = E.fuerza
  L.fuerza0 = E.mideFuerza()
  if (Math.abs(Math.log(L.fuerza0 / f)) > 0.3) mide()
  L.fotos = true
  if (navigator.connection?.saveData) return // quien ahorra datos baja cada foto cuando le toca
  ordena()
}
const irAlExpediente = () => {
  const id = location.hash.match(/^#expediente\/([\w-]{36})$/)?.[1]
  if (id) diagnostico({ expediente: id })
  else if (location.hash === '#diagnostico') diagnostico({ negocio: L.nombre })
  else if (location.hash === '#trabajos') enObras() || abreObras(0, -1, false)
}
addEventListener('hashchange', irAlExpediente)
irAlExpediente()
if (import.meta.env.DEV) Object.assign(window, { E, G, L, rueda1 }) // para revisarla
if (E && !prueba) {
  arranca()
  // quien tenga prisa, que baje: la intro se apura sola
  const apura = () => t < TIEMPOS.listo && (prisa = 3.2)
  for (const ev of ['wheel', 'touchmove', 'keydown']) addEventListener(ev, apura, { passive: true })
  let antes = performance.now(), van0 = 0, junta = 0, cuento = 0, lentos = 0, periodo = 16.7
  const ritmos = []
  const da = (ahora) => {
    requestAnimationFrame(da)
    const ms = ahora - antes
    antes = ahora
    if (L.perdida) return revive()
    if (!listo || raiz.classList.contains('con-ventana')) return
    // se destapa cuando la escena ya va corriendo pareja
    if (!L.destapada && ((++van0 > 3 && ms < 40) || t > LOGO.suelta - 0.06)) (L.destapada = true), destapa()
    // cada cuánto se repinta esta pantalla: hay de 60, de 120, y las que con ahorro de batería se quedan en 30
    if (ritmos.length < 40 && ms > 3) ritmos.push(ms), ritmos.length === 40 && (periodo = Math.min(34, Math.max(6, [...ritmos].sort((a, b) => a - b)[8])))
    const dt = Math.min(0.05, ms / 1000)
    rueda1.cuadro(dt, ahora)
    y = rueda1.x
    // quien baja con todo apagado, lo prende
    if (L.apagado && y > vh * 0.05) apagador(false), (prisa = 3.2)
    const quieta = ahora - (L.seMueve || 0)
    if (t < TIEMPOS.listo || arrastra || L.mete || quieta < 60) semueve(ahora)
    if (!L.aviso && t > TIEMPOS.listo) (L.aviso = true), bola.classList.add('avisa'), traeTodo()
    atiende(ahora)
    const m = E.meta || { x: 0, y: 0 }
    E.mira.x += (m.x - E.mira.x) * (1 - Math.exp(-dt * 3.4))
    E.mira.y += (m.y - E.mira.y) * (1 - Math.exp(-dt * 3.4))
    // Si el aparato no da, se pinta con menos puntos antes que ir a tirones. En movimiento se nota poco y es al instante;
    // el lienzo nada más se cambia de tamaño cuando ya está quieto (y antes de pintar: si no, ese cuadro sale en negro)
    if (ms < 200 && !G.duerme) {
      lentos += ms > Math.max(20, periodo * 1.45)
      if (++cuento === 24) {
        if (lentos > 6 && E.fuerza < L.fuerza0 * 5) (E.fuerza *= 1 + Math.min(0.5, lentos / 40)), E.reparte(), (L.ajusta = true)
        cuento = lentos = 0
      }
      if (L.ajusta && quieta > 500 && t > TIEMPOS.listo && E.d - densidad(innerWidth, lienzo.clientHeight || innerHeight) > 0.12) (L.ajusta = false), mide()
    }
    // en un teléfono muy modesto, si ya nadie toca nada, lo que se mueve solo va un cuadro sí y uno no: así no se calienta
    junta += dt
    if (E.fuerza > 32 && t > TIEMPOS.listo + 1 && Math.min(quieta, ahora - (L.toque || 0)) > 4500 && (L.par = !L.par)) return
    cuadro(L.brinco ? 1 : junta)
    junta = 0
    L.brinco = false
    // en qué parada va: si se gira el teléfono, ahí se queda
    const e = L.paradas.reduce((a, p, i, P) => (Math.abs(p - y) < Math.abs(P[a] - y) ? i : a), 0)
    if (L.enParada !== e) (L.enParada = e), ordena()
  }
  addEventListener('pointerdown', () => (L.toque = performance.now()), { passive: true })
  requestAnimationFrame(da)
} else if (E) {
  // para grabar y revisar: la página se pinta en el momento y el lugar que se le pida
  listo = true
  document.body.classList.remove('cargando')
  carga.remove()
  window.G = G
  E.exacto = !/ligero/.test(location.search)
  window.sistemas = sistemas
  window.E = E
  window.lanza = lanza
  window.pon = (tt, yy, dt = 9, rr = 5 + tt) => {
    scrollTo(0, yy)
    y = yy
    t = tt - dt
    reloj = rr - dt
    cuadro(dt)
  }
  window.paso = (dt, yy) => (scrollTo(0, yy), (y = yy), cuadro(dt))
  window.L = L
  window.reloj = (tt) => ((t = tt), (reloj = tt))
  // cada video en el momento que le toca
  window.antes = () => Promise.all(E.obras.flatMap((q) => [q.placa, q.cel]).filter((s) => (s?.alfa > 0 || G.zona === 'hechos') && s?.video?.readyState >= 1).map((s) => new Promise((r) => (s.video.addEventListener('seeked', r, { once: true }), setTimeout(r, 400), (s.video.currentTime = (reloj % (s.video.duration || 8)) + 0.001)))))
  Object.assign(window, { abreObras, cierraObras, vitrinas })
  window.corto = async (id, s) => ((L.enseña = id), await corto(id)?.pon(s)) // lo que pasa en un lugar, en ese segundo
  Object.defineProperty(window, 'K', { get: () => K })
  quePasen()
  await traeTodas()
  document.title = 'listo'
}
if (!E) {
  traePago()
  // sin gráficos 3D, o para quien pidió menos movimiento: la misma página, quieta
  const { quieta } = await import('./quieta.js')
  luna.style.backgroundPositionX = '100%'
  for (const pon of [escribeYa, escribeMemoria, ...quejas, dice2.pon, dice3.pon, luego.pon, hechos.pon, otra.pon, fin.pon]) pon(1)
  quieta({ base: BASE, trabajos: TRABAJOS, pasos: PASOS, mueve: QUIETA && !!document.createElement('canvas').getContext('webgl2') && echaAAndar, dice: TX['quieta.mueve'] })
  arranca()
  await traeTicket()
  L.repinta = () => K?.pinta({ reloj: 3, tiempo: 99 })
  if (K) K.alLlegar = L.repinta
  addEventListener('resize', () => (K?.mide(), L.repinta()))
  alTerminar()
}
