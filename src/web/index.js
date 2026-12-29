// La web de Soma, de la pantalla que carga al WhatsApp. Aquí se juntan el cielo (escena.js), a dónde va
// la cámara (guion.js) y lo que se lee y se toca (web/index.html, textos.js).
import Lenis from 'lenis'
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
import FERIA from './feria.json'
import { deFrente, TAM } from './motor/placas.js'
import { CONTACTO, CUANTOS, DE_CERCA, MENSAJE, MURO, pon, T as TX, TRABAJOS, wa } from './textos.js'
import { abreSistema, abrePared, abrePrivacidad } from './ventana.js'
import { adivinaGiro } from '../content/adivina.js'
import { cuenta, mio, panel, pendiente, traePanel } from './servidor.js'

const $ = (s, e = document) => e.querySelector(s)
const $$ = (s, e = document) => [...e.querySelectorAll(s)]
const el = (html) => ((t) => ((t.innerHTML = html.trim()), t.content.firstElementChild))(document.createElement('template'))
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || !!sessionStorage.getItem('soma-quieta')
const dedo = matchMedia('(pointer: coarse)').matches
const chico = dedo && Math.min(innerWidth, innerHeight) < 700
const BASE = './'
const quiero = new URLSearchParams(location.search)
const prueba = import.meta.env.DEV && quiero.has('cuadros') // para grabarla cuadro por cuadro

// ── cargar ──
const carga = $('#carga'), luz = $('#luz'), gira1 = $('i', luz), punta = $('b', luz)
const visto = !!sessionStorage.getItem('soma-intro') || quieto || scrollY > innerHeight * 0.5 || !!location.hash
const lienzo = $('#cielo')
const escena = quieto ? Promise.resolve(null) : creaEscena(lienzo, BASE, { chico }).catch((e) => (import.meta.env.DEV && console.error(e), null))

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
for (const e of $$('[data-t]')) if (cambios.textos?.[e.dataset.t]) e.innerHTML = enHtml(cambios.textos[e.dataset.t], e.matches('.lema, .penas'))

// ── lo que se escribe solo: las secciones que salen de textos.js ──
const sistemas = DE_CERCA.map((s) => ({ ...s }))
const cerca = $('#cerca'), obras = $('#obras'), fondos = $('.fondos'), atras = $('.atras')
cerca.replaceChildren() // en el archivo venían escritas, para quien no corre el programa (vite.web.config.js)
obras.replaceChildren()
sistemas.forEach((s, i) => {
  cerca.append(
    el(`<article class="paso" data-i="${i}" style="--c:${s.tinta};--g:${s.acento}"><div class="tx"><h2 class="queja">«${s.queja}»</h2><p class="sube" style="--d:1">${s.d}</p><div class="sube botones" style="--d:2"><button type="button" class="boton" data-probar="${i}"><i class="aro"></i><span data-t="sistemas.probar">${TX['sistemas.probar']}</span></button>${i === sistemas.length - 1 ? `<button type="button" class="liga" data-pared>${pon(TX['sistemas.todos'], { n: CUANTOS })}</button>` : ''}</div></div></article>`),
  )
})
TRABAJOS.forEach((o, i) => {
  fondos.append(el(`<i style="background:${o.color}"></i>`))
  atras.append(el(`<p class="nombre-obra" aria-hidden="true" style="color:${o.tinta}">${o.t}</p>`))
  obras.append(
    el(`<article class="obra" data-i="${i}" style="--c:${o.tinta};--f:${o.color}"><h2 class="oculto">${o.t}</h2><div class="pie-obra"><p class="sube"><b>${o.t}. ${o.q}</b>${o.d}</p><a class="boton sube" style="--d:1" href="${o.url}" target="_blank" rel="noopener"><i class="aro"></i><span data-t="trabajos.abrir">${TX['trabajos.abrir']}</span></a></div></article>`),
  )
})

fondos.append(el('<i style="background:#ffc629"></i>')) // el del ticket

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

const cargadas = Promise.all([document.fonts.load('80px "Soma Orbita"'), document.fonts.load('600 20px "Jost"'), document.fonts.load('40px "A mano"')])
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
/** Baja y sube la foto de un lugar. En el teléfono, a la medida que se va a ver. */
function traeLugar(s) {
  const L = s.lugares[innerHeight > innerWidth ? 'alta' : 'ancha']
  return (L.va ||= (async () => {
    const r = async (n, o) => createImageBitmap(await (await fetch(`${BASE}lugares/${n}.webp`)).blob(), { colorSpaceConversion: 'none', ...o })
    const [a, b] = await Promise.all([r(L.id, chico ? { resizeWidth: 900, resizeQuality: 'high' } : {}), r(`${L.id}-p`)])
    L.ancho = a.width
    L.foto = E.foto.sube(a)
    L.prof = E.foto.sube(b, true)
    a.close()
    b.close()
  })().catch(() => void setTimeout(() => (L.va = null), 4000)))
}
const traeLugares = async () => {
  L.lugares = true
  for (const s of sistemas) await traeLugar(s)
}
// los números de focos: la foto apagada, la prendida, el orden en que prende cada foco y su profundidad
const feria = { ...FERIA, pared: [0, 0, 0], muesca: 0, mm: [0, 0, 0], esq: [[-9, -9], [-8, -9], [-8, -8], [-9, -8]], van: [0, 0, 0], fuerza: [0, 0, 0] }
const traeFeria = () => (feria.va ||= (async () => {
  const r = async (n, o) => createImageBitmap(await (await fetch(`${BASE}feria/${n}.webp`)).blob(), { colorSpaceConversion: 'none', ...o })
  const o = chico ? { resizeWidth: 2000, resizeQuality: 'high' } : {}, [no, si, orden, prof] = await Promise.all([r('apagada', o), r('prendida', o), r('orden'), r('prof')])
  feria.orden = E.foto.sube(orden, false, true)
  feria.prof = E.foto.sube(prof, true)
  feria.si = E.foto.sube(si)
  feria.ancho = no.width
  feria.foto = E.foto.sube(no)
  for (const b of [no, si, orden, prof]) b.close()
})().catch(() => void setTimeout(() => (feria.va = null), 4000)))
/** Lo que se está viendo se pide primero, aunque le tocara después. */
const pide = (z) => {
  if (z === 'sistemas') for (const s of [sistemas[G.paso], sistemas[G.paso + 1]]) s && traeLugar(s)
  if (z === 'trabajos' || z === 'giros') traeTicket()
  if (z === 'giros' || z === 'luego') traeFeria()
}
// en qué celular va cada trabajo: que contraste con su pared
const EN = { alvento: ['pixel', '#1f2125', '#292c31'], skullcat: ['ultra', '#6f6c68', '#8b8781'], fragante: ['base16', '#e4e5ea', '#f1f2f5'], intensity: ['pro17', '#d8622a', '#e26a2e'] }
if (E) {
  E.muestras = devicePixelRatio >= 1.75 ? 1 : 4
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
    const placa = alta ? null : pantalla(o, i, 'h', { ...TAM, w: 0.64, h: 0.408, g: 0.05, esq: 0.034 })
    if (placa) placa.liso = pared // la pared que se ve a través del vidrio
    return { cel, placa, pared }
  })
  // la de quien visita: apagada hasta que diga cómo se llama
  E.suya = { suya: true, ...celular('pro17', '#1f4fff', '#2a5cff'), pos: [0, 0, 0], R: deFrente(0), esc: 1, luz: 0, alfa: 0, lisa: 0, tex: textura(E.gl, { mip: true }), pix: 640 }
  pintaSuya(E.gl, E.suya.tex, ' ', ' ', ['#000', '#000'])
  E.otras = [E.suya]
  vivas = sistemas.map((s) => creaViva(E.gl, s.ruta, { chico, forma: forma(LUGARES[s.lugar].modelo) }))
  // cada sistema en su lugar: la foto llega después, mientras tanto se ve su pared
  for (const s of sistemas) {
    const { modelo, ...fotos } = LUGARES[s.lugar], m = MODELOS[modelo], pared = PARED[s.lugar].map((v) => v / 255)
    s.lugares = Object.fromEntries(Object.entries(fotos).map(([k, f]) => [k, { ...f, id: s.lugar + (k === 'alta' ? '-alta' : ''), pared, muesca: m.muesca, mm: [m.w - 2 * m.aro - 2 * m.bisel[0], m.h - 2 * m.aro - m.bisel[1] - m.bisel[2], m.rp] }]))
  }
  sistemas.forEach((s, i) => Object.assign(s, { tex: vivas[i].tex, pix: vivas[i].pix, viva: vivas[i] }))
  vivas.forEach((v) => v.pinta(0))
  G = creaGuion(E, { cerca: sistemas, trabajos: TRABAJOS })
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
const carteles = () => E.obras.forEach((q) => (cartel(q.placa), cartel(q.cel)))
/** Solo corre el video que se está viendo; los demás duermen. */
function videos(i) {
  E.obras.forEach((q, k) => {
    for (const s of [q.placa, q.cel]) {
      if (!s) continue
      const cerca = i >= 0 && Math.abs(k - i) <= 1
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
      const ve = s.alfa > 0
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
const dichos = $$('.cuenta li'), luego = letrero($('#luego .gigante')), fin = letrero($('#contacto .gigante'))
// lo que preocupa: suelto; lo que dice el dueño: llega suelto y se endereza
const penas = $$('#que .penas > span').map((e, i) => sueltas(e, 3 + i * 11)), quejas = $$('.queja').map((e, i) => sueltas(e, 40 + i * 9))
const dice = $$('.dice')
const dice2 = letrero(dice[0]), dice3 = letrero(dice[1]), hoja = $('#que .penas'), azul = $('#que .fijo')
// lo que da vueltas en la cabeza: cada cosa en su lugar de un anillo que gira alrededor de la frase
const rueda = $('.vueltas > div'), vueltas = TX['que.vueltas'].split('\n').map((t, i, l) => {
  const e = el(`<span><i></i>${t}</span>`)
  rueda.append(e)
  // van en dos órbitas cruzadas, para que nunca se encimen
  return { e, i, a: (Math.floor(i / 2) / Math.ceil(l.length / 2) + (i % 2) * 0.08) * VUELTA, de: i % 2 ? -1 : 1, r: azar(i * 2.7 + 5) * 11 }
})
/** Dónde queda cada cosa cuando ya hay sistema: en renglones, al pie de la frase. */
function renglones() {
  const alta = innerHeight > innerWidth, o = $('.vueltas').getBoundingClientRect(), W = o.width, H = o.height, orilla = parseFloat(getComputedStyle($('.dice--3')).left)
  const t = $('.dice--3'), col = alta ? 1 : 3, fil = Math.ceil(vueltas.length / col), de = alta ? Math.max(H * 0.47, t.offsetTop + t.offsetHeight + H * 0.02) : H * 0.565, alto = alta ? H * 0.955 - de : H * 0.35
  for (const s of vueltas) {
    const c = Math.floor(s.i / fil), f = s.i % fil, w = s.e.offsetWidth
    s.x = orilla + (c * (W - 2 * orilla)) / col + w / 2 + s.e.offsetHeight * 0.95 - W / 2
    s.y = de + ((f + 0.5) * alto) / fil - H / 2
  }
  return true
}
dice2.pon(0)
dice3.pon(0)
if (E) for (const pon of [...penas, ...quejas, luego.pon, fin.pon]) pon(0) // nadie se asoma antes de que le toque
/** `k`: 0 no están, 1 girando, y de 1 a 2 cada cosa se va a su renglón. `cae`: la rueda baja y deja libre arriba. */
function gira(k, cae) {
  const v = $('.vueltas'), si = k > 0
  if (v.si !== si) (v.si = si), (v.style.visibility = si ? 'visible' : 'hidden')
  if (!si) return
  if (k > 1) L.renglones ||= renglones()
  const e = frena(k, 2.6), alta = innerHeight > innerWidth
  const R = (alta ? innerWidth * 0.52 : innerWidth * 0.36) * (1.9 - 0.9 * e), g = reloj * 0.36 + (1 - e) * 1.6
  for (const s of vueltas) {
    const a = s.a + g * s.de, z = Math.cos(a), f = (z + 1) / 2
    const q = k > 1 ? entre((k - 1) * 1.8 - (s.i / vueltas.length) * 0.8) : 0, p = 1 - frena(q, 3.6)
    const x = Math.sin(a) * R, y = vh * ((alta ? 0.23 : 0.27) * (1 - 0.42 * cae) * z * s.de + 0.21 * cae)
    s.e.style.transform = `translate3d(${mezcla(s.x || 0, x, p).toFixed(1)}px,${mezcla(s.y || 0, y, p).toFixed(1)}px,${(z * R * 0.75 * p).toFixed(1)}px) rotate(${(s.r * p).toFixed(2)}deg)`
    s.e.style.opacity = (suave(k * 1.6) * mezcla(1, 0.16 + 0.84 * f * f, p)).toFixed(3)
    // al llegar a su renglón se le prende su punto
    const n = prende((q - 0.72) * 0.5)
    if (s.n !== n) s.e.style.setProperty('--n', (s.n = n).toFixed(3))
  }
}
const pasos = $$('.paso'), fichas = $$('.obra'), telones = $$('.fondos i'), pieP = $('.portada-pie'), nav = $('.nav'), etiqueta = $('#etiqueta')
const formulario = $('.falta'), yaEsta = $('.falta--ya')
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
const botonP = $('.portada-pie .boton'), botonN = $('.boton--nav'), ligaP = $('.portada-pie .liga'), bola = $('.bola'), menu = $$('.nav nav > *'), logoN = $('.marca svg')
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
  nace(botonN, p / 0.85)
  menu.forEach((e, i) => (e.style.opacity = suave((p - 0.18 - i * 0.06) / 0.35) || 0))
  // el logo de arriba sale de su O
  const l = frena((p - 0.05) / 0.9, 3.4)
  logoN.style.clipPath = l < 1 ? `inset(-10% ${(1 - l) * 56}% -10% ${(1 - l) * 25}%)` : ''
  logoN.style.opacity = suave(p / 0.25)
}
let vh = innerHeight
function mide() {
  vh = $('.fijo').offsetHeight || innerHeight // con la barra del navegador puesta: así nada brinca cuando se esconde
  if (!E) return
  const d = Math.min(devicePixelRatio || 1, chico ? 1.6 : 2) * calidad
  // la escena se acomoda en lo que se ve con la barra del navegador puesta, y en lo que dejan libre los textos
  const alto = (e) => e.getBoundingClientRect().top - e.closest('.fijo').getBoundingClientRect().top, sello = $('#contacto h2'), F = parseFloat(getComputedStyle(h1).fontSize)
  E.mide(innerWidth, lienzo.clientHeight || innerHeight, d, vh)
  E.huecos = E.alta ? { portada: [h1.offsetTop + F * 0.62, alto(pieP) - 8].map((v) => v * d), cierre: [alto(sello) + sello.offsetHeight + 4, alto($('.fin')) - 8].map((v) => v * d) } : null
  sistemas.forEach((s, i) => (s.lugares.alta.tope = E.alta ? (alto($('.tx', pasos[i])) - 12) * d : 0))
  L.paso = L.titulo = L.focos = L.renglones = 0
  K?.mide()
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
    q.caja = E.alta ? [n.offsetTop + parseFloat(getComputedStyle(n).fontSize) * 0.69, alto(pies[i]) - 9].map((v) => v * d) : null
  })
  G.mide(vh)
  // lo que dice cada número va debajo del suyo, y no más ancho que lo que hay de uno a otro
  const s = Math.max(innerWidth / feria.w, vh / feria.h) * 1.02 * feria.w, orilla = parseFloat(getComputedStyle(luego.e.parentNode).paddingLeft)
  dichos.forEach((e, i) => e.style.setProperty('--x', `${Math.max(orilla, innerWidth / 2 + (feria.numeros[i][0] - 0.5) * s).toFixed(1)}px`))
  for (const c of caen) c.y = c.e.getBoundingClientRect().top + scrollY
  dichos[0].parentNode.style.setProperty('--w', `${((feria.numeros[1][0] - feria.numeros[0][0]) * s - 30).toFixed(1)}px`)
}
let calidad = 1

// ── el ticket: todos los giros en un papel, y el último renglón para quien visita ──
const lienzoT = $('#ticket')
let K = null, turnoViva = 0, turnoT = 0
const traeTicket = () => (L.trae ||= creaTicket(lienzoT, BASE, MURO).then((k) => ((K = k), (K.quieto = quieto), (K.nombre = $('input', formulario).value.trim()), k)).catch((e) => import.meta.env.DEV && console.error(e)))
{
  // quien va con teclado o lector de pantalla también puede abrir el sistema de cada giro
  const l = $('.giros')
  l.innerHTML = MURO.flat().map(([g, t]) => `<button type="button" data-giro="${g}">${t}</button>`).join(' ')
  l.addEventListener('focusin', (e) => K && (K.senala = e.target.dataset.giro))
  l.addEventListener('focusout', () => K && (K.senala = null))
}
/** Solo se pinta mientras se ve. `r`: cuánto se ha abierto la cortina amarilla con la que entra. */
function ticket(z, r) {
  const si = !!K?.listo && (z === 'giros' || r > 0)
  if (L.ticket !== si) lienzoT.style.visibility = (L.ticket = si) ? 'visible' : 'hidden'
  if (!si) return
  const c = z === 'giros' ? '' : `circle(${(r * 76).toFixed(2)}% at 50% ${E.alta ? 45 : 53}%)`
  if (L.cortina !== c) lienzoT.style.clipPath = L.cortina = c
  // ya quieto, en el teléfono las letras se mueven un cuadro sí y uno no
  const ya = z === 'giros' && G.aleja === 1 && K.corte < 0, o = z === 'giros' ? 1 - suave(G.noche) : 1
  if (L.noche !== o) lienzoT.style.opacity = L.noche = o
  if (ya && L.ticketYa && dedo && !prueba && ++turnoT % 2) return
  L.ticketYa = ya
  K.mouse = dedo || !E.meta ? null : [((E.meta.x + 1) / 2) * innerWidth, ((E.meta.y + 1) / 2) * innerHeight]
  K.pinta({ baja: z === 'giros' ? G.baja : 0, aleja: z === 'giros' ? G.aleja : 0, reloj })
}

/** El celular de quien visita: ya que se sabe cómo se llama su negocio, va en el anillo con los demás. */
function laSuya(z) {
  const s = E.suya, p = E.P[G.hueco]
  s.alfa = L.suya !== undefined && (z === 'portada' || z === 'contacto') ? p.alfa : 0
  if (!s.alfa) return
  Object.assign(s, { pos: p.pos, R: p.R, esc: p.esc, luz: p.luz })
  p.alfa = 0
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
  const o = G.va(y, reloj), z = G.zona
  pide(z)
  // ── lo de atrás ──
  entrada(t, z === 'portada' ? G.k : 1)
  // ── qué es Soma ──
  // también al cambiar de zona, sea cual sea: de un brinco se puede llegar de cualquier parte
  if (z === 'que' || z !== z0 || (z === 'sistemas' && G.sale < 1)) {
    // tres ideas, una por pantalla: se prende, da vueltas y se acomoda
    const k = z === 'que' ? G.k : y < G.s.que.b ? 0 : 1
    penas.forEach((pon, i) => pon(entre((k - 0.02 - i * 0.085) / 0.1), 1))
    const s1 = 1 - suave((k - 0.36) / 0.06)
    hoja.style.opacity = s1.toFixed(3)
    hoja.style.visibility = s1 && k > 0 ? 'visible' : 'hidden'
    hoja.style.transform = `scale(${(0.62 + 0.38 * s1).toFixed(3)}) rotate(${((1 - s1) * -9).toFixed(2)}deg)`
    dice2.pon(Math.min((k - 0.4) / 0.1, 1 - (k - 0.65) / 0.06))
    gira(z === 'que' || y > G.s.que.b ? entre((k - 0.4) / 0.14) + entre((k - 0.72) / 0.2) : 0, suave((k - 0.665) / 0.085))
    dice3.pon(entre((k - 0.71) / 0.13))
  }
  // ── los sistemas ──
  const seVa = G.entra > 0 || (G.paso === pasos.length - 1 && G.u > 0.9) // el último se va antes de que la página lo suba
  const libre = (i) => pasos.every((e, j) => j === i || !((e.q || 0) > 0.04)) // el que sigue espera a que el de antes se haya ido
  pasos.forEach((e, i) => {
    // la queja se escribe a su paso, no de golpe
    const si = z === 'sistemas' && G.activo === i && G.sale > 0.9 && !seVa && libre(i)
    const v = entre((e.q || 0) + (dt > 0.5 ? (si ? 1 : -1) : si ? dt / 0.85 : -dt / 0.13))
    if (v !== e.q) (e.q = v), quejas[i](si ? v : v * 1.4)
  })
  pasos.forEach((e, i) => muelle(e, z === 'sistemas' && G.activo === i && G.sale > 0.93 && !seVa && libre(i) ? 1 : 0, dt, G.cambio > 0 ? 16 : 7))
  if (z === 'sistemas' && (!dedo || dt > 0.5 || ++turnoViva % 2)) vivas[G.paso].pinta(G.sale < 1 || G.cambio >= 0.5 ? 0 : entre(G.u / 0.56)) // en el teléfono, un cuadro sí y uno no
  // ── los trabajos ──
  const x = z === 'trabajos' ? G.obra + G.u : -1
  telones.forEach((e, i) => {
    const r = z === 'giros' ? +(i === telones.length - 1) : x < 0 ? 0 : i === G.obra || (i === G.obra - 1 && G.u < 0.3) ? 1 : i === G.obra + 1 ? suave((G.u - 0.84) / 0.16) : 0
    const v = (r * 76).toFixed(2)
    if (e.v !== v) (e.v = v), (e.style.clipPath = `circle(${v}% at 50% ${E.alta ? 45 : 53}%)`)
  })
  fichas.forEach((e, i) => muelle(e, z === 'trabajos' && G.obra === i && G.u > 0.2 && G.u < 0.72 ? 1 : 0, dt))
  nombres.forEach((n, i) => n.pon(z !== 'trabajos' ? 0 : i === G.obra ? entre((G.u - 0.02) / 0.3) * (1 - entre((G.u - 0.74) / 0.11)) : 0))
  if (E.obras.some((q) => q.cel.video) || z === 'trabajos' || (z === 'sistemas' && G.paso >= 3)) videos(z === 'trabajos' ? G.obra : z === 'sistemas' ? 0 : -1)
  // ── el ticket ──
  ticket(z, x > TRABAJOS.length - 1 ? suave((G.u - 0.84) / 0.16) : 0)
  const enfrente = z === 'giros' && G.aleja > 0.86 && y < G.s.giros.b + vh * (E.alta ? 0.02 : 0.1), hace = L.suya === undefined ? -1 : reloj - L.suya
  muelle(formulario, enfrente && hace < 0 ? 1 : 0, dt)
  muelle(yaEsta, enfrente && hace > 1.7 ? 1 : 0, dt)
  // ── lo demás ──
  if (y + vh > G.s.pago.a && y < G.s.pago.a + G.s.pago.alto) for (const c of caen) cae(c, dt)
  // ── ¿y después?: se prende un número y con él lo que dice ──
  if (z === 'luego' || z0 === 'luego') {
    const dl = z === 'luego' ? dt : 9 // si ya se fue, de una vez
    luego.pon(entre((y - G.s.luego.a + vh * 0.5) / (vh * 0.42)) * (1 - entre((y - G.s.luego.b + vh * 0.04) / (vh * 0.08)))) // se desarma antes de llegar al logo
    for (let i = 0; i < 3; i++) {
      const si = z === 'luego' && i < G.prendidos
      feria.van[i] = si ? (dl > 0.5 ? 9 : feria.van[i] + dl) : feria.fuerza[i] ? feria.van[i] : 0
      feria.fuerza[i] = si ? 1 : dl > 0.5 ? 0 : Math.max(0, feria.fuerza[i] - dl / 0.22)
      muelle(dichos[i], si && y < G.s.luego.b + vh * 0.03 && (!E.alta || Math.abs(G.van - i) < 0.12) ? 1 : 0, dl, 5) // al irse la sección se van primero: si no, pasarían encima de los números
    }
    if (z === 'luego') o.feria = { L: feria, x: mezcla(feria.numeros[0][0] + feria.numeros[0][1], feria.numeros[2][0] + feria.numeros[2][1], G.van / 2) / 2, van: feria.van, fuerza: feria.fuerza, luz: G.luz }
  }
  if (z === 'contacto' || z0 === 'contacto') fin.pon(entre((y - G.s.contacto.a + vh * 0.5) / (vh * 0.6)) * (1 - entre((y - G.s.contacto.b + vh * 0.03) / (vh * 0.08))))
  // ── de qué color va lo de arriba ──
  const curva = innerWidth * 0.022, enPago = y + 40 > G.s.pago.a + curva && y + 40 < G.s.pago.a + G.s.pago.alto - curva // las esquinas del papel son redondas
  // en los lugares manda la pared; de cerca, el color de la pantalla
  const enLugar = z === 'sistemas' && (G.pega > 0.68 ? clara(G.liso) : sistemas[G.paso].tinta !== '#ffffff')
  const claro = enPago || enLugar || (z === 'giros' && G.aleja < 0.16) || (z === 'trabajos' && G.obra >= 0 && TRABAJOS[G.u > 0.88 && G.obra < TRABAJOS.length - 1 ? G.obra + 1 : G.obra].tinta !== '#ffffff' && TRABAJOS[G.obra].tinta !== '#fff4ea')
  document.body.classList.toggle('claro', claro)
  document.body.classList.toggle('en-papel', enPago && y > G.s.pago.a + 40 && y + 120 < G.s.pago.a + G.s.pago.alto - curva)
  document.body.classList.toggle('sobre-azul', z === 'que' || (z === 'giros' && G.aleja > 0.5 && G.noche < 0.5) || (z === 'portada' && G.k > 0.93))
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
  } else if (L.leia !== como) (azul.style.transform = ''), (azul.style.opacity = como)
  L.leia = como
  marca(z)
}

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
    E.meta = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }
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
    if (e.target !== lienzo || d > 8 || t < TIEMPOS.listo) return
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
  const b = e.target.closest('[data-probar],[data-giro],[data-pared],[data-privacidad],[data-abrir-suyo],[data-otro],[data-diagnostico]')
  if (!b) return
  if (b.dataset.probar) abreCerca(+b.dataset.probar)
  else if (b.dataset.giro) abreGiro(b.dataset.giro, b.textContent)
  else if ('pared' in b.dataset) abrePared()
  else if ('privacidad' in b.dataset) abrePrivacidad()
  else if ('abrirSuyo' in b.dataset) abreSuyo()
  else if ('otro' in b.dataset) otroNombre()
  else if ('diagnostico' in b.dataset) diagnostico({ negocio: L.nombre })
})
const alCerrar = () => {
  if (location.hash.length > 1) history.replaceState(null, '', location.pathname + location.search)
  comoVa()
}
const diagnostico = (o) => import('./diagnostico.js').then((m) => m.abreDiagnostico({ ...o, alCerrar })).catch(() => (location.href = wa(MENSAJE.problema)))
/** A quien ya lo empezó o ya lo mandó, los botones le dicen por dónde va. */
function comoVa() {
  const m = mio(), k = m?.completo ? 'ya' : m?.tel || m?.paso > 2 ? 'sigue' : ''
  if (!k) return
  for (const b of $$('button[data-diagnostico]')) ($('span', b) || b).textContent = TX[`diagnostico.${k}${b.closest('.nav') ? '' : '.largo'}`]
}
if (mio()) queueMicrotask(comoVa)
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href^="https://wa.me"]')) cuenta('whatsapp')
  if (e.target.closest('.obra a')) cuenta('trabajo')
})

// ── el que falta ──
/** Qué sistema se le enseña a cada giro y qué dice el botón de su pantalla. */
const SUYO = { restaurante: ['pedidos/cliente', 'Ver el menú'], bar: ['comandero/mesas', 'Pedir otra ronda'], cafeteria: ['pedidos/cliente', 'Pedir para llevar'], taqueria: ['pedidos/cliente', 'Pedir aquí'], barberia: ['agenda/reservar', 'Apartar mi hora'], salon: ['agenda/reservar', 'Apartar mi cita'], spa: ['agenda/reservar', 'Apartar mi cita'], dentista: ['agenda/reservar', 'Agendar mi cita'], consultorio: ['agenda/reservar', 'Agendar mi cita'], veterinaria: ['agenda/reservar', 'Agendar su cita'], optica: ['agenda/reservar', 'Agendar mi examen'], gimnasio: ['mensualidades/acceso', 'Entrar'], escuela: ['mensualidades/control', 'Ver mi grupo'], hotel: ['agenda/anticipo', 'Reservar'], eventos: ['cotizador/cotizar', 'Cotizar mi evento'], ropa: ['catalogo/tienda', 'Ver la tienda'], abarrotes: ['caja/venta', 'Ver lo que hay'], ferreteria: ['cotizador/cotizar', 'Cotizar material'], papeleria: ['catalogo/whatsapp', 'Ver el catálogo'], farmacia: ['inventario/caducidades', 'Ver lo que hay'], carniceria: ['pedidos/mostrador', 'Pedir para recoger'] }
function lanza(nombre) {
  const giro = adivinaGiro(nombre) || 'general', [ruta, que] = SUYO[giro] || ['tablero/hoy', 'Entrar']
  L.nombre = nombre
  L.su = { ruta, giro }
  L.suya = reloj
  sessionStorage.setItem('soma-negocio', nombre)
  cuenta('suyo')
  if (E) pintaSuya(E.gl, E.suya.tex, nombre, que)
  // en teléfono, nada más la primera frase
  const [una, ...mas] = pon(TX['falta.ya.d'], { negocio: nombre }).match(/[^.!?]+[.!?]*\s*/g)
  $('p', yaEsta).replaceChildren(una, Object.assign(document.createElement('span'), { className: 'mas', textContent: mas.join('') }))
  if (K) (K.nombre = nombre), (K.corte = reloj)
  if (!E) return alTerminar()
  setTimeout(() => L.suya !== undefined && G.zona === 'giros' && $('.boton', yaEsta).focus({ preventScroll: true }), 2600)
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

// ── WhatsApp: el mensaje ya va escrito, según lo que se esté viendo ──
const mensaje = (de) => {
  if (de === 'idea') return MENSAJE.idea
  if (L.nombre && G && ['giros', 'luego', 'pago', 'contacto'].includes(G.zona)) return pon(MENSAJE.negocio, { negocio: L.nombre })
  if (de === 'nav' && G?.zona === 'sistemas') return pon(MENSAJE.sistema, { sistema: E.P.find((p) => p.ruta === sistemas[G.paso].ruta).t })
  return MENSAJE.problema
}
// de qué tono es el botón de cada trabajo: del de su tinta
const oscura = (h) => [1, 3, 5].reduce((q, i) => q + parseInt(h.slice(i, i + 2), 16), 0) < 384
for (const a of $$('.boton')) viste(a, a.closest('.obra') ? (oscura(TRABAJOS[a.closest('.obra').dataset.i].tinta) ? 'negro' : 'blanco') : undefined)
for (const a of $$('[data-wa]')) for (const ev of ['pointerdown', 'focus', 'click']) a.addEventListener(ev, () => (a.href = wa(mensaje(a.dataset.wa))))

// ── el scroll ──
// En compu la rueda mueve la página poco a poco, y la escena va exactamente donde va la página: nunca se
// despegan. En el teléfono la página la mueve el dedo, y la escena también va justo ahí.
const rueda1 = E && !dedo && !quieto && !prueba ? new Lenis({ lerp: 0.12, wheelMultiplier: 0.95, prevent: (n) => !!n.closest?.('dialog') }) : null
const corte = $('#corte')
/** Va a un lugar: si está cerca, rodando; si está lejos, con un corte, para no pasar volando por todo. */
function ve(top) {
  const lejos = Math.abs(top - scrollY) > vh * 2.5
  if (!lejos) return rueda1 ? rueda1.scrollTo(top, { duration: 0.9 }) : scrollTo({ top, behavior: 'smooth' })
  corte.classList.add('si')
  setTimeout(() => {
    rueda1 ? rueda1.scrollTo(top, { immediate: true, force: true }) : scrollTo({ top, behavior: 'instant' })
    L.brinco = true
    setTimeout(() => corte.classList.remove('si'), 90)
  }, 190)
}

// ── ir a una sección, sin perderse el viaje ──
for (const a of $$('a[href^="#"]'))
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1), s = G?.s[id]
    if (!s) return
    e.preventDefault()
    ve(id === 'portada' ? 0 : s.a + (id === 'trabajos' ? s.alto * 0.09 : 0))
  })

// ── andando ──
if (E) {
  mide()
  let ancho0 = innerWidth, alto0 = innerHeight
  addEventListener('resize', () => {
    // en el teléfono la barra de arriba se esconde al bajar: eso no es cambiar de tamaño
    if (dedo && innerWidth === ancho0 && Math.abs(innerHeight - alto0) < 170) return
    ancho0 = innerWidth
    alto0 = innerHeight
    mide()
    L.duerme = false
    if (L.lugares) traeLugares() // si se giró, son otras fotos
  })
  document.body.classList.add('viva')
}
// Un teléfono le puede quitar la memoria de video a la página que se queda atrás (al irse a WhatsApp, por ejemplo).
// Al volver se carga otra vez donde iba, sin la intro; y si vuelve a pasar, sale la versión quieta.
const revive = () => {
  if (!L.perdida || document.hidden || document.documentElement.classList.contains('con-ventana')) return
  L.perdida = false
  const van = +sessionStorage.getItem('soma-revive') || 0
  sessionStorage.setItem('soma-revive', van + 1)
  sessionStorage.setItem('soma-intro', '1')
  if (van > 1) sessionStorage.setItem('soma-quieta', '1')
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
}
const irAlExpediente = () => {
  const id = location.hash.match(/^#expediente\/([\w-]{36})$/)?.[1]
  if (id) diagnostico({ expediente: id })
  else if (location.hash === '#diagnostico') diagnostico({ negocio: L.nombre })
}
addEventListener('hashchange', irAlExpediente)
irAlExpediente()
if (E && !prueba) {
  arranca()
  // quien tenga prisa, que baje: la intro se apura sola
  const apura = () => t < TIEMPOS.listo && (prisa = 3.2)
  for (const ev of ['wheel', 'touchmove', 'keydown']) addEventListener(ev, apura, { passive: true })
  let antes = performance.now(), lentos = 0, van = 0, van0 = 0
  const da = (ahora) => {
    requestAnimationFrame(da)
    const ms = ahora - antes
    antes = ahora
    if (L.perdida) return revive()
    if (!listo || document.documentElement.classList.contains('con-ventana')) return
    // se destapa cuando la escena ya va corriendo pareja
    if (!L.destapada && ((++van0 > 3 && ms < 40) || t > LOGO.suelta - 0.06)) (L.destapada = true), destapa()
    const dt = Math.min(0.05, ms / 1000)
    rueda1?.raf(ahora)
    y = scrollY
    // quien baja con todo apagado, lo prende
    if (L.apagado && y > vh * 0.05) apagador(false), (prisa = 3.2)
    // ya con todo quieto, se bajan las fotos de los trabajos: así ninguno aparece apagado
    if (!L.aviso && t > TIEMPOS.listo) (L.aviso = true), bola.classList.add('avisa'), navigator.connection?.saveData || (carteles(), traeLugares().then(traeTicket).then(traeFeria)) // quien ahorra datos baja cada foto cuando va a verla
    const m = E.meta || { x: 0, y: 0 }
    E.mira.x += (m.x - E.mira.x) * (1 - Math.exp(-dt * 3.4))
    E.mira.y += (m.y - E.mira.y) * (1 - Math.exp(-dt * 3.4))
    // si el aparato no da, se pinta con menos puntos antes que ir a tirones (y se cambia antes de pintar: si
    // no, ese cuadro se queda en negro)
    if (ms < 200 && !G.duerme) {
      lentos += ms > 24 ? 1 : 0
      if (++van === 50) {
        if (lentos > 22 && calidad > 0.5) (E.muestras > 1 && devicePixelRatio >= 1.25 ? (E.muestras = 1) : (calidad *= 0.8)), mide()
        van = lentos = 0
      }
    }
    cuadro(L.brinco ? 1 : dt)
    L.brinco = false
  }
  requestAnimationFrame(da)
} else if (E) {
  // para grabar y revisar: la página se pinta en el momento y el lugar que se le pida
  listo = true
  document.body.classList.remove('cargando')
  carga.remove()
  window.G = G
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
  window.desfasa = (dt, s, yy) => (scrollTo(0, s), (y = yy), cuadro(dt)) // la página ya llegó y la escena la alcanza
  window.L = L
  window.reloj = (tt) => ((t = tt), (reloj = tt))
  // cada video en el momento que le toca
  window.antes = () => Promise.all(E.obras.flatMap((q) => [q.placa, q.cel]).filter((s) => s?.alfa > 0 && s.video?.readyState >= 1).map((s) => new Promise((r) => (s.video.addEventListener('seeked', r, { once: true }), setTimeout(r, 400), (s.video.currentTime = (reloj % (s.video.duration || 8)) + 0.001)))))
  await Promise.all([traeTicket(), traeLugares(), traeFeria()])
  document.title = 'listo'
}
if (!E) {
  // sin gráficos 3D, o para quien pidió menos movimiento: la misma página, quieta
  const { quieta } = await import('./quieta.js')
  luna.style.backgroundPositionX = '100%'
  for (const pon of penas) pon(1, 0.8)
  for (const pon of [escribeYa, escribeMemoria, ...quejas, dice2.pon, dice3.pon, luego.pon, fin.pon]) pon(1)
  quieta({ base: BASE, trabajos: TRABAJOS, feria: FERIA })
  arranca()
  await traeTicket()
  L.repinta = () => K?.pinta({ reloj: 3, tiempo: 99 })
  addEventListener('resize', () => (K?.mide(), L.repinta()))
  alTerminar()
}
