// El cielo de la página: un solo lienzo de principio a fin. Aquí vive el trueno del principio, la
// órbita, los trabajos que cruzan frente a la cámara y a dónde va la cámara conforme se baja.
import { contexto, textura } from './motor/gl.js'
import { creaPlaneta, radioPx } from './motor/planeta.js'
import { creaOrbita } from './motor/orbita.js'
import { creaChispas } from './motor/chispas.js'

const { sin, cos, PI, exp, max, min, abs, floor } = Math
export const entre = (x, a = 0, b = 1) => max(a, min(b, x))
export const mezcla = (a, b, k) => a + (b - a) * k
export const suave = (x) => ((x = entre(x)), x * x * (3 - 2 * x))
export const frena = (x, n = 3) => 1 - (1 - entre(x)) ** n
const pasa = (x) => ((x = entre(x) - 1), 1 + 2.4 * x ** 3 + 1.4 * x * x) // se pasa tantito y se asienta

// tres carriles: entre más lejos, más caben
const CARRILES = [
  { R: 1.56, n: 14, v: 0.078, k: 0.17 },
  { R: 2.02, n: 19, v: 0.062, k: 0.165 },
  { R: 2.56, n: 26, v: 0.05, k: 0.165 },
]
/** Cuánto dura cada parte, en segundos desde el trueno. */
export const TIEMPOS = { titulo: 1.75, listo: 3.4, obras: 5.6, cada: 6.4 }

export async function creaEscena(lienzo, base, { chico = false, obras = [], alTocar } = {}) {
  const gl = contexto(lienzo, { antialias: true, depth: true })
  if (!gl) return null
  const planeta = creaPlaneta(gl)
  const chispas = creaChispas(gl, chico ? 900 : 1700)
  const [, O] = await Promise.all([planeta.carga(`${base}nubes.webp`), creaOrbita(gl, base, { chico })])

  // cada satélite con su lugar en la órbita y su manera de salir volando
  let x = 91
  const az = () => (x = (x * 16807) % 2147483647) / 2147483647
  const N = O.sats.length
  let i = 0
  CARRILES.forEach((c, j) => {
    for (let a = 0; a < c.n; a++, i++) {
      const s = O.sats[(i * 23) % N]
      Object.assign(s, { R: c.R, v: c.v, k: c.k, a0: (a / c.n) * PI * 2 + j * 0.22, f1: i * 1.7, dy: (az() * 2 - 1) * 1.7, dr: 0.25 + az() * 0.9, da: (az() * 2 - 1) * 2.1, vuelta: (az() * 2 - 1) * 2.2, ret: az() * 0.1, prende: az() })
    }
  })
  // estos salen derecho hacia la cámara y casi le pegan
  const cerca = [[-1, 0.5, 0.02], [1, -0.55, 0.1], [-0.75, -0.8, 0.2], [0.95, 0.75, 0.3], [0.15, 1.05, 0.42], [-1.1, -0.1, 0.55]]
  cerca.forEach((c, k) => (O.sats[(k * 11 + 4) % N].cerca = c))

  // los trabajos: un video cada uno. Se prende el que va a cruzar, los demás duermen
  obras.forEach((o, k) => {
    const s = { ...o, obra: true, k, alta: !!o.alta, alfa: 0, luz: 1, abre: 1, r: [0, 0, 1, 1] }
    s.tex = textura(gl, {})
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...(o.rgb || [10, 14, 26]), 255]))
    O.obras.push(s)
  })
  const sube = (s, img) => (gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, s.tex), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img))
  const video = (s, si) => {
    if (si && !s.video) {
      const v = (s.video = document.createElement('video'))
      Object.assign(v, { muted: true, playsInline: true, loop: true, preload: 'auto', crossOrigin: 'anonymous', src: s.src })
      v.setAttribute('playsinline', '')
      const im = new Image()
      im.crossOrigin = 'anonymous'
      im.onload = () => s.video?.readyState >= 2 || sube(s, im)
      im.src = s.cartel
    }
    if (!s.video) return
    if (si && s.video.paused) s.video.play().catch(() => {}) // con ahorro de batería se queda su foto
    if (!si && !s.video.paused) s.video.pause()
  }

  const E = {
    gl,
    orbita: O,
    /** Lo que mueve la mano: cuánto se ha girado la órbita y hacia dónde mira el cursor. */
    giro: 0,
    mira: { x: 0, y: 0 },
    /** Hacia dónde se va la cámara con el scroll. Lo llena la página. */
    guion: null,
    encima: null,
    obraAhora: null,
    W: 0,
    H: 0,
    mide(w, h, d) {
      lienzo.width = E.W = Math.round(w * d)
      lienzo.height = E.H = Math.round(h * d)
      E.d = d
    },
    /** Pinta el momento `t` (segundos desde el trueno; antes de 0, todavía carga). */
    pinta(t, reloj = t) {
      const { W, H } = E
      const alta = H > W
      const p = alta ? { lejos: 5.3, alza: 0.24, rueda: -0.19, f: 0.84, cx: 0, cy: 0.095 } : { lejos: 5.2, alza: 0.22, rueda: -0.17, f: 1.42, cx: 0.19, cy: 0.075 }
      const cam = { ...p }
      const va = max(0, t)
      // ── la cámara: el trueno la empuja para atrás y se le pasa la mano ──
      const at = frena(va / 2.5, 3.4)
      cam.lejos = mezcla(p.lejos * 0.66, p.lejos, at)
      cam.alza = mezcla(-0.16, p.alza, frena(va / 3.0, 2.6)) + E.mira.y * 0.05
      cam.rueda = mezcla(0.42, p.rueda, frena(va / 3.2, 2.8)) + E.mira.x * 0.03
      const lugar = suave((va - 0.55) / 2.1)
      cam.cx = p.cx * lugar
      cam.cy = p.cy * lugar
      if (va > 0 && va < 1.6) {
        const f = exp(-va * 3.4) * 0.022
        cam.cx += sin(va * 71) * f
        cam.cy += sin(va * 89 + 1) * f
      }
      E.guion?.(cam, t, alta)
      E.cam = cam

      // ── el planeta: primero es el punto ──
      const lleno = radioPx(cam, H)
      const punto = min(W, H) * 0.021 * (1 - 0.45 * suave((t + 0.32) / 0.3) * (t < 0 ? 1 : 0)) * (1 + 0.05 * sin(reloj * 3.2) * (t < -0.4 ? 1 : 0))
      const crece = t < 0 ? 0 : pasa(va / 1.5)
      gl.viewport(0, 0, W, H)
      planeta.pinta(
        {
          x: (0.5 + cam.cx) * W,
          y: (0.5 + cam.cy) * H,
          radio: max(1, mezcla(punto, lleno, crece)),
          giro: 0.42 - reloj * 0.006 + E.giro * 0.12,
          ladeo: cam.alza + 0.1,
          rueda: cam.rueda,
          foto: (cam.foto ?? 1) * suave((va - 0.1) / 0.55),
          fondo: cam.fondo,
          trueno: t >= 0 ? [exp(-va * 2.5) * (va < 0.05 ? va / 0.05 : 1), va * 1.15, exp(-va * 1.9) * suave(va / 0.08), exp(-va * 1.7)] : [0.05 * suave((t + 0.32) / 0.3), 0, 0, 0],
        },
        W,
        H,
        reloj,
      )
      if (t < 0) return
      chispas.pinta(cam, W, H, va)

      // ── los que cruzan ──
      const n = O.obras.length
      const q = n ? (t - TIEMPOS.obras) / TIEMPOS.cada : -1
      const turno = q >= 0 && !cam.sinObras ? floor(q) % n : -1
      const u = q - floor(q)
      E.obraAhora = null
      O.obras.forEach((s, k) => {
        s.alfa = 0
        const mio = k === turno
        video(s, mio || (q >= -0.35 && k === (floor(q) + 1 + n) % n && u > 0.7))
        if (!mio) return
        const l = k % 2 ? 1 : -1
        const a = frena(u / 0.32, 2.6), b = entre((u - 0.77) / 0.23) ** 2.4, h = u - 0.5
        const D = alta ? { x: l * 0.03, y: -0.235, z: -2.35, k: s.alta ? 0.74 : 0.6 } : { x: 0.36 + l * 0.04, y: -0.125, z: -2.5, k: s.alta ? 0.64 : 0.7 }
        s.vista = 1
        s.vx = mezcla(l * 3.4, D.x + h * l * -0.14, a) + b * l * -2.6
        s.vy = mezcla(1.15, D.y + sin(u * 9) * 0.012, a) - b * 0.5
        s.vz = mezcla(-9.5, D.z + h * 0.16, a) + b * 1.9
        s.gy = mezcla(l * -3.6, l * -0.15 + h * l * 0.34, a) + b * l * 1.1
        s.gx = mezcla(0.5, 0.03 + sin(u * 7) * 0.02, a) - b * 0.3
        s.gz = mezcla(l * 0.7, l * -0.035, a) + b * l * -0.35
        s.tam = D.k
        s.x = s.y = s.z = 0
        s.alfa = suave(u / 0.05)
        s.luz = 1
        E.obraAhora = { s, u }
        if (s.video?.readyState >= 2) sube(s, s.video)
      })

      // ── la órbita ──
      O.pinta(cam, W, H, (s) => {
        if (s.obra) return
        const o = va - s.ret
        const cae = suave((o - 0.5) / 2.1)
        const libre = 1 - cae
        const sale = 1 - exp(-max(0, o) * 3.1)
        const g = s.a0 - reloj * s.v + E.giro + s.da * libre * libre
        const r = s.R * sale * (1 + s.dr * libre)
        s.x = sin(g) * r
        s.z = cos(g) * r
        s.y = s.dy * sale * libre ** 1.4 + sin(reloj * 0.4 + s.f1) * 0.012 * cae
        s.gy = g + s.vuelta * PI * libre ** 1.5
        s.gx = sin(reloj * 0.5 + s.f1 * 2) * 0.05 + s.vuelta * 1.7 * libre ** 1.5
        s.gz = sin(reloj * 0.37 + s.f1) * 0.06 + s.da * 1.2 * libre ** 1.5
        s.encima = mezcla(s.encima || 0, E.encima === s ? 1 : 0, 0.18)
        s.tam = s.k * suave(o / 0.22) * (1 + 0.16 * s.encima) * (cam.tam ?? 1)
        s.abre = suave((o - 1.7 - s.prende * 0.35) / 0.75)
        // la pantalla titubea y se queda prendida
        const e = o - 1.55 - s.prende * 1.1
        s.luz = e < 0 ? 0 : e > 0.34 ? 1 : [0.85, 0.05, 0.6, 0, 0.9, 0.35, 1][floor((e / 0.34) * 7)]
        s.vista = 0
        s.alfa = cam.alfa ?? 1
        if (s.cerca && o < 1.75) {
          const [cx, cy, ret] = s.cerca
          const c = (o - ret * 0.8) / 1.02
          if (c < 0.98) {
            const k = max(0, c)
            s.vista = 1
            s.vx = cx * (0.16 * k + 1.15 * k * k) * (alta ? 0.62 : 1)
            s.vy = cy * (0.12 * k + 0.75 * k * k)
            s.vz = mezcla(-cam.lejos, 0.25, k ** 0.9)
            s.gy = s.vuelta * 2.4 * (k + 0.2)
            s.gx = s.da * (k + 0.2)
            s.gz = s.vuelta * 1.3 * k
            s.tam = 0.3 * suave(k / 0.12)
            s.abre = 0.25
            s.luz = abs(sin(k * 31)) > 0.35 ? 1 : 0.1
          } else s.alfa = 0
        }
      }, reloj)
    },
    /** Para grabar la página cuadro por cuadro: pone cada video en el momento que toca. */
    async alMomento(t) {
      const s = E.obraAhora?.s
      if (!s?.video) return
      const v = s.video
      if (v.readyState < 1) await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }))
      v.pause()
      const en = (E.obraAhora.u * TIEMPOS.cada) % (v.duration || 9)
      await new Promise((r) => (v.addEventListener('seeked', r, { once: true }), (v.currentTime = en + 0.001)))
      sube(s, v)
    },
    toca: (px, py) => O.toca(px * E.d, py * E.d),
    alTocar,
  }
  return E
}
