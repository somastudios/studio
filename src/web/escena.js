// El cielo de la página: un solo lienzo de principio a fin, con el planeta, su anillo de pantallas y la
// cámara que va de una a otra. Detrás del lienzo va la letra grande; enfrente, lo que se toca.
import { contexto } from './motor/gl.js'
import { camara, norma, proyecta } from './motor/camara.js'
import { creaPlaneta } from './motor/planeta.js'
import { ANILLO, creaPlacas, deFrente, TAM } from './motor/placas.js'
import { creaRevelado } from './motor/revela.js'

const { sin, cos, PI, max, min, abs, floor, exp, log } = Math
export const entre = (x, a = 0, b = 1) => max(a, min(b, x))
export const mezcla = (a, b, k) => a + (b - a) * k
export const suave = (x) => ((x = entre(x)), x * x * (3 - 2 * x))
export const frena = (x, n = 3) => 1 - (1 - entre(x)) ** n
export const VUELTA = PI * 2
export const N = 59
const rad = PI / 180

/** De una postura de cámara a otra. La distancia va en proporciones, para que no se sienta que frena. */
export function entrePosturas(a, b, k) {
  if (k <= 0) return { ...a }
  if (k >= 1) return { ...b }
  const o = {}
  for (const q of ['rumbo', 'alza', 'rueda', 'f', 'cx', 'cy']) o[q] = mezcla(a[q], b[q], k)
  o.lejos = exp(mezcla(log(a.lejos), log(b.lejos), k))
  o.mira = [0, 1, 2].map((i) => mezcla(a.mira?.[i] || 0, b.mira?.[i] || 0, k))
  return o
}

/** Cuándo pasa cada cosa de la intro, en segundos. */
export const TIEMPOS = { sale: 0.3, llega: 3.0, prenden: 0.62, ultima: 2.35, amanece: 1.5, titulo: 2.15, pie: 2.9, listo: 3.4 }

export async function creaEscena(lienzo, base, { chico = false, alCargar } = {}) {
  const gl = contexto(lienzo)
  if (!gl) return null
  const revela = creaRevelado(gl)
  let van = 0
  const cuenta = (p) => p.then((x) => (alCargar?.(++van / 2), x))
  const placas = await cuenta(creaPlacas(gl, base, { chico }))
  const col = new Float32Array(N * 4)
  const planeta = creaPlaneta(gl, { pasos: chico ? 11 : 16, colores: col })
  await cuenta(planeta.carga(`${base}${chico ? 'nubes-c' : 'nubes'}.webp`))
  const P = placas.placas

  const E = {
    gl,
    P,
    W: 0,
    H: 0,
    d: 1,
    /** Cuánto se ha girado el anillo: lo que avanza solo, lo del dedo y lo del scroll. */
    gira: -0.44,
    mira: { x: 0, y: 0 },
    muestras: 1,
    /** Placas que no son del anillo: los trabajos y la de quien visita. */
    otras: [],
    mide(w, h, d) {
      lienzo.width = E.W = Math.round(w * d)
      lienzo.height = E.H = Math.round(h * d)
      E.d = d
      E.alta = h > w
      revela.mide(E.W, E.H)
    },
    /** La portada, acomodada para cada forma de pantalla. `f` va en anchos. */
    portada() {
      const { W, H } = E
      if (E.alta) return { lejos: 4.9, rumbo: 0, alza: 13, rueda: 13, f: 1.94 * min(W, H * 0.56), cx: 0.02 * W, cy: -0.035 * H, mira: [0, 0, 0] }
      const w = min(W, H * 1.85)
      return { lejos: 6.55, rumbo: 0, alza: 9.5, rueda: 13, f: 1.389 * w, cx: 0.05 * w, cy: 0.042 * w, mira: [0, 0, 0] }
    },
    /** Pegada a una placa, hasta que su pantalla tapa todo. `a` es su ángulo en el anillo. */
    adentro(s, a, f) {
      const w = (s.w - 2.1 * s.bis) * s.esc, h = (s.h - 2.1 * s.bis) * s.esc
      const d = min((w * f) / E.W, (h * f) / E.H) * 0.985 - (s.g * s.esc) / 2 / 1.49 + (s.g * s.esc) / 2
      return { lejos: max(0.03, d), rumbo: a / rad, alza: 0, rueda: 0, f, cx: 0, cy: 0, mira: [...s.pos] }
    },
    /**
     * Pinta el momento `t`: segundos desde que terminó de cargar.
     * `o` (lo llena la página con el scroll): camara (función que recibe la postura y devuelve otra),
     * sinCielo, plano…
     */
    pinta(t, reloj, o = {}) {
      const { W, H } = E
      if (o.plano?.[3] >= 1) {
        // puro color: no hay nada que calcular
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.clearColor(...o.plano)
        gl.clear(gl.COLOR_BUFFER_BIT)
        E.ven = []
        return
      }
      const T = TIEMPOS, port = E.portada()
      port.rumbo += E.mira.x * 3.4
      port.alza += E.mira.y * 2.2 + sin(reloj * 0.31) * 0.35
      port.rueda += sin(reloj * 0.23) * 0.3

      // ── el anillo ──
      const g = E.gira
      const casa = E.casa ?? (E.casa = ((Math.round((-g / VUELTA) * N) % N) + N) % N) // la que queda de frente al empezar
      const sale = entre((t - T.sale) / (T.llega - T.sale))
      const ida = 1 - (1 - suave(min(1, sale * 1.25))) ** 2.1 * (1 - sale * 0.2)
      P.forEach((s, i) => {
        const a = g + (i / N) * VUELTA
        s.a = a
        s.pos = [ANILLO * sin(a), -ANILLO * cos(a), 0]
        s.R = deFrente(a)
        s.esc = 1
        s.w = TAM.w
        s.h = TAM.h
        s.alfa = 1
        s.lisa = 0
        s.mez = 0
        // se prenden en ola, desde la primera hacia los dos lados
        const lejos = min((i - casa + N) % N, (casa - i + N) % N)
        const e = t - T.prenden - lejos * 0.034 - 0.1
        s.luz = i === casa ? 1 : e < 0 ? 0 : e > 0.3 ? 1 : [0.9, 0.08, 0.7, 0, 1, 0.45, 1][floor((e / 0.3) * 7)]
      })
      const h = P[casa]
      if (sale < 1) {
        // al empezar, la de casa tiene la forma de esta misma pantalla
        const k = suave((sale - 0.12) / 0.5)
        h.w = mezcla((TAM.h - 0.02) * (W / H) * 1.012 + 0.02, TAM.w, k)
        h.tex = E.hogar && k < 0.8 ? E.hogar : null
        h.pix = E.hogarPix
        // se queda negra mientras las demás se prenden, y ella es la última
        h.liso = [0.012, 0.012, 0.016]
        h.lisa = suave((k - 0.45) / 0.3)
      } else h.tex = null
      const ul = (t - T.ultima) / 0.34
      if (ul < 1) h.luz = ul < 0 ? (sale < 1 ? 1 : 0) : [0.9, 0.05, 0.75, 0, 1, 0.4, 1][floor(ul * 7)]
      if (ul >= 0) h.lisa = 0
      o.placas?.(P, reloj)

      // ── la cámara ──
      const f0 = port.f
      let c = entrePosturas(E.adentro(h, h.a, f0), port, t <= 0 ? 0 : ida)
      if (o.camara) c = o.camara(c, port)
      const k = camara({ ...c, f: c.f }, W, H)
      E.cam = k

      // ── la luz: el sol sale por la orilla del planeta ──
      const am = t - T.amanece, sube = frena(am / 1.9, 2.6)
      const p0 = camara(port, W, H)
      const an = mezcla(176, 112, sube) * rad, al = mezcla(9, 26, sube) * rad
      const v = [sin(an) * cos(al), sin(al), cos(an) * cos(al)]
      const mundo = (q) => norma([0, 1, 2].map((i) => p0.der[i] * q[0] + p0.arr[i] * q[1] + p0.atras[i] * q[2]))
      const sol = o.sol || mundo(v), rell = mundo([-0.75, 0.25, 0.62])
      const cielo = suave(am / 0.5) * (o.cielo ?? 1), luz = 1.25 * (o.luz ?? 1), I = o.sol ? 9 : 24
      revela.empieza()
      if (!o.sinCielo) {
        P.forEach((s, i) => col.set([s.lin[0] * s.luz * s.alfa, s.lin[1] * s.luz * s.alfa, s.lin[2] * s.luz * s.alfa, 1], i * 4))
        planeta.colores(col)
        planeta.pinta(k, { sol, rell, E: I, giro: 2.0 - reloj * 0.004, luz, gira: g, radio: ANILLO, cuanto: 0.34, cielo, prende: o.prende ?? 1, noche: I * 0.012 * suave(am / 1.5) })
      }
      const los = o.sinAnillo ? [] : P
      E.ven = placas.pinta(k, [...los, ...E.otras.filter((s) => s.alfa > 0)], { sol, E: I, luz, cielo: o.sinCielo ? 1 : cielo, estudio: o.sinCielo, muestras: E.muestras })
      revela.fin({ hora: reloj, grano: 0.02, velo: o.velo || 0, vineta: o.vineta ?? 0.42, plano: o.plano || [0, 0, 0, 0] })
    },
    /** La placa que está bajo el dedo, o null. */
    toca(px, py) {
      const x = px * E.d, y = py * E.d, k = E.cam
      let mejor = null
      for (const s of E.ven || []) {
        if (s.luz < 0.5 || s.alfa < 0.5) continue
        // ¿la tapa el planeta?
        const v = [0, 1, 2].map((i) => s.pos[i] - k.ojo[i]), l = Math.hypot(...v), d = v.map((q) => q / l), b = k.ojo.reduce((q, w, i) => q + w * d[i], 0), c = k.ojo.map((w, i) => w - d[i] * b)
        if (-b < l && Math.hypot(...c) < 1) continue
        const p = [0, 1, 2].map((i) => proyecta(k, s.pos.map((q, j) => q + ((i === 1 ? s.R[0][j] * s.w : i === 2 ? s.R[2][j] * s.h : 0) * s.esc) / 2)))
        const ux = p[1].x - p[0].x, uy = p[1].y - p[0].y, wx = p[2].x - p[0].x, wy = p[2].y - p[0].y, D = ux * wy - uy * wx || 1e-6
        const dx = x - p[0].x, dy = y - p[0].y, m = (dx * wy - dy * wx) / D, n = (ux * dy - uy * dx) / D
        if (abs(m) < 1.12 && abs(n) < 1.1 && (!mejor || s.d < mejor.d)) mejor = s
      }
      return mejor
    },
  }
  return E
}
