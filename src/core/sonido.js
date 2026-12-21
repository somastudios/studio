import { hace, SONIDOS, MELODIAS } from './sonido-recetas.js'
import { ELECCION } from '../content/sonidos.js'

// El sonido de la presentación. Está apagado hasta que alguien toca la bocina de la esquina (o la
// tecla V), y se acuerda. Los sonidos se sintetizan aquí mismo, en los ratos libres.
//
//   sonido.toca('toc')                          ya
//   sonido.toca('golpe', { en: 0.4, vol: 0.5, tono: 3 })   en 0.4 s, más quedito y 3 semitonos arriba
//   sonido.toca('logo', { cae: 0.81 })          para que su nota fuerte caiga en ese segundo
//   sonido.al(tl, 1.02, 'fachada')              dentro de una línea de tiempo de GSAP
//   sonido.calla()                              corta lo que falte por sonar (si se brincan algo)

const CLAVE = 'soma-sonido'
const leido = () => {
  try {
    return localStorage.getItem(CLAVE)
  } catch {
    return null
  }
}
let on = leido() == null ? ELECCION.prendido : leido() === '1'
let ctx = null
let salida = null
const hechos = new Map()
const vivos = new Set()

const partitura = (id) => (id === 'logo' ? MELODIAS[ELECCION.melodia] : SONIDOS[id].partitura)
/** En qué segundo de un sonido cae su nota fuerte. */
const acento = (id) => partitura(id).find((n) => n[3] === 1)?.[2] || 0

function buffer(id) {
  if (!hechos.has(id)) {
    const { izq, der, sr } = hace(id, ELECCION.aparte[id] || ELECCION.juego, { partitura: partitura(id) })
    const b = ctx.createBuffer(2, izq.length, sr)
    b.copyToChannel(izq, 0)
    b.copyToChannel(der, 1)
    hechos.set(id, b)
  }
  return hechos.get(id)
}

const libre = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 60))
let preparando = false
/** Los va haciendo de uno en uno cuando el navegador no tiene otra cosa que hacer. */
function prepara() {
  if (preparando || !ctx) return
  preparando = true
  const faltan = Object.keys(SONIDOS).filter((id) => !hechos.has(id))
  const uno = () => {
    const id = on && faltan.shift()
    if (!id) return (preparando = false)
    buffer(id)
    libre(uno)
  }
  libre(uno)
}

export const sonido = {
  get on() {
    return on
  },
  /** El navegador solo deja sonar después de un toque: se llama en cada uno. */
  despierta() {
    if (!on) return
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      ctx = new AC({ latencyHint: 'interactive' })
      salida = ctx.createGain()
      salida.connect(ctx.destination)
      prepara()
    }
    if (ctx.state !== 'running') ctx.resume?.()
  },
  toca(id, { en = 0, cae, vol = 1, tono = 0 } = {}) {
    if (!on || !SONIDOS[id]) return
    const cuando = Math.max(0, cae == null ? en : cae - acento(id))
    if (import.meta.env.DEV) (window.__sonido ||= []).push({ id, t: performance.now() / 1000 + cuando, vol, tono }) // scripts/video.cjs
    if (!ctx) return
    const s = ctx.createBufferSource()
    s.buffer = buffer(id)
    s.playbackRate.value = 2 ** (tono / 12)
    const g = ctx.createGain()
    g.gain.value = vol
    s.connect(g).connect(salida)
    s.start(ctx.currentTime + cuando)
    const x = { s, g }
    vivos.add(x)
    s.onended = () => vivos.delete(x)
  },
  /** Dentro de una línea de tiempo. Si la adelantan de golpe hasta el final, no suena todo junto. */
  al(tl, segundo, id, x) {
    tl.call(() => Math.abs(tl.time() - segundo) < 0.15 && sonido.toca(id, x), null, segundo)
  },
  calla() {
    if (import.meta.env.DEV && window.__sonido) window.__sonido = window.__sonido.filter((x) => x.t <= performance.now() / 1000)
    if (!ctx) return
    const t = ctx.currentTime
    for (const { s, g } of vivos) {
      g.gain.setTargetAtTime(0, t, 0.02)
      s.stop(t + 0.12)
    }
    vivos.clear()
  },
  /** Prende o apaga, y se acuerda para la próxima. */
  cambia(v = !on) {
    on = v
    try {
      localStorage.setItem(CLAVE, on ? '1' : '0')
    } catch {
      /* sin almacenamiento solo dura esta vez */
    }
    if (on) {
      sonido.despierta()
      sonido.toca('aro')
    } else sonido.calla()
    return on
  },
}

document.addEventListener('visibilitychange', () => document.hidden && sonido.calla())
