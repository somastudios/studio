// El cielo de la página: un solo lienzo de principio a fin, con el planeta, su anillo de pantallas y la
// cámara que va de una a otra. Detrás del lienzo va la letra grande; enfrente, lo que se toca.
import { prende, titubea } from './foco.js'
import { contexto } from './motor/gl.js'
import { camara, norma, proyecta } from './motor/camara.js'
import { creaPlaneta } from './motor/planeta.js'
import { ANILLO, creaPlacas, deFrente, TAM } from './motor/placas.js'
import { creaRevelado } from './motor/revela.js'
import { ANCHO, CENTRO, creaLetras } from './motor/letras.js'
import { MAPA } from './logo.js'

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

/**
 * El logo mientras carga: una luz le da la vuelta al aro (`vuelta`, en segundos), lo suelta, cae al centro
 * y ahí prende el punto azul. Los momentos van en negativo porque la cámara arranca en 0.
 */
export const LOGO = { vuelta: 1, suelta: -0.44, prende: -0.23 }
/** Cuándo pasa cada cosa de la intro, en segundos. */
export const TIEMPOS = { voltea: 0.4, cae: 0.1, letrero: 0.7, noche: 1.15, muere: 1.5, mano: 1.66, amanece: 2.0, prende: 2.04, pie: 2.62, listo: 3.8 }
// En el logo el planeta es el punto de la O, y el anillo es su aro: así de grande tiene que ser.
const K0 = 1 / MAPA.punto, ARO0 = MAPA.aro * K0, ALTO0 = MAPA.trazo * K0
export const AZUL_LUZ = [10, 75, 255].map((v) => (v / 255) ** 2.2 * 1.16)

export async function creaEscena(lienzo, base, { chico = false, alCargar } = {}) {
  const gl = contexto(lienzo)
  if (!gl) return null
  const revela = creaRevelado(gl)
  let van = 0
  const cuenta = (p) => p.then((x) => (alCargar?.(++van / 2), x))
  const [placas, letras] = await cuenta(Promise.all([creaPlacas(gl, base, { chico }), creaLetras(gl, base)]))
  const col = new Float32Array(N * 4)
  const planeta = creaPlaneta(gl, { pasos: chico ? 11 : 16, colores: col })
  await cuenta(planeta.carga(`${base}${chico ? 'nubes-c' : 'nubes'}.webp`))
  const P = placas.placas

  /** Antes de ser planeta es el punto de la O: apagado hasta que le cae la luz. */
  const puntoDelLogo = (t, o) => {
    if (o.plana) return o.plana
    const k = prende(t - LOGO.prende)
    return [...AZUL_LUZ.map((v, i) => mezcla([0.007, 0.008, 0.011][i], v, k)), 1 - suave((t - TIEMPOS.cae - 0.24) / 0.36)]
  }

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
      if (E.alta) return { lejos: 4.9, rumbo: 0, alza: 13, rueda: 13, f: 1.94 * min(W, H * 0.56), cx: 0.02 * W, cy: -0.062 * H, mira: [0, 0, 0] }
      const w = min(W, H * 1.85)
      return { lejos: 6.55, rumbo: 0, alza: 8, rueda: 17.5, f: 1.292 * w, cx: 0.098 * w, cy: 0.098 * w, mira: [0, 0, 0] }
    },
    /** El logo completo, visto desde arriba: tan lejos que se ve plano. `cabe` es qué parte del ancho ocupa. */
    logo(cabe, cy = 0) {
      const f = E.portada().f, l = (f * ANCHO * K0) / (cabe * E.W)
      return { lejos: l, rumbo: 0, alza: 90, rueda: 0, f, cx: 0, cy, mira: [CENTRO * K0, 0, 0] }
    },
    /**
     * De una postura desde arriba a otra: el acercamiento va en proporciones y el planeta se desliza
     * derecho en la pantalla, así la cámara parece caer por la O. `k` es la caída y `q` la inclinación.
     */
    cae(a, b, k, q) {
      const l = exp(mezcla(log(a.lejos), log(b.lejos), k)), v = suave(k)
      const sx = mezcla(a.cx - (a.mira[0] * a.f) / a.lejos, b.cx - (b.mira[0] * b.f) / b.lejos, v)
      return { lejos: l, rumbo: mezcla(a.rumbo, b.rumbo, q), alza: mezcla(a.alza, b.alza, q), rueda: mezcla(a.rueda, b.rueda, q), f: mezcla(a.f, b.f, k), cx: sx, cy: mezcla(a.cy, b.cy, v), mira: [0, 0, 0] }
    },
    /** En qué vuelta empieza la luz: así sigue desde donde la dejó la pantalla que carga. */
    fase: 0,
    /** Desde cuándo está prendida (para grabar, aparece; de verdad ya venía prendida). */
    nace: LOGO.suelta - LOGO.vuelta,
    /** La luz que da la vuelta: `v` son vueltas (0 es arriba, hacia la derecha), `c` cuánto cayó al centro. */
    luz(t) {
      const c = entre((t - LOGO.suelta) / (LOGO.prende - LOGO.suelta)), v = E.fase + (t - LOGO.suelta) / LOGO.vuelta
      return { v, c, r: 1 - c ** 2.4 }
    },
    /** Todo lo que alumbra al metal del logo en el momento `t`. */
    luces(t) {
      const { v, r, c } = E.luz(t), a = v * VUELTA, q = t - LOGO.prende
      const nace = suave((t - E.nace) / 0.3)
      return {
        claro: 0.055 * nace,
        lampara: [r * ARO0 * sin(a), r * ARO0 * cos(a), mezcla(2.1, 1.5, c), q > 0 ? 0 : 1.4 * nace],
        centro: [prende(q) * 1.15 * (1 - suave((q - 0.3) / 0.5)), 1.9, max(0, q) * 62, titubea(q - 0.13)],
      }
    },
    /** Cuánto lleva la cámara de caer por la O (de 0 a 1), y cuánto ha subido todo al amanecer. */
    cayo(t) {
      const x = entre((t - TIEMPOS.cae) / (TIEMPOS.noche - TIEMPOS.cae))
      return (suave(x) + (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)) / 2
    },
    sube(t) {
      const x = entre((t - TIEMPOS.amanece) / 1.3)
      return x < 0.3 ? 0.2 * (x / 0.3) ** 2.4 : 0.2 + 0.8 * frena((x - 0.3) / 0.7, 3.2)
    },
    /** La forma de una placa: 0 es un pedazo del aro del logo, 1 una pantalla del anillo. */
    forma(s, k, a) {
      const r = mezcla(ARO0, ANILLO, k)
      s.radio = r
      s.w = mezcla(0.302, TAM.w, k)
      s.h = mezcla(ALTO0, TAM.h, k)
      s.esq = mezcla(0.004, TAM.esq, k)
      s.bis = mezcla(0.0035, TAM.bis, k)
      s.pos = [r * sin(a), -r * cos(a), 0]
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
      if (o.nada || o.plano?.[3] >= 1) {
        // puro color: no hay nada que calcular
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.clearColor(...(o.nada ? [0, 0, 0, 0] : o.plano))
        gl.clear(gl.COLOR_BUFFER_BIT)
        E.ven = []
        return
      }
      const T = TIEMPOS, port = E.portada()
      port.rumbo += E.mira.x * 3.4
      port.alza += E.mira.y * 2.2 + sin(reloj * 0.31) * 0.35
      port.rueda += sin(reloj * 0.23) * 0.3

      // ── el anillo ──
      const g = E.gira, intro = t < T.listo + 0.6, lz = E.luz(t)
      const toma = suave((t - T.cae - 0.2) / 0.72) // cuánto lleva de ser pantallas y no un aro
      const para = suave((t - T.cae - 0.34) / 0.74) // cuánto se han parado
      P.forEach((s, i) => {
        const a = g + (i / N) * VUELTA
        s.a = a
        s.esc = 1
        s.g = TAM.g
        s.alfa = 1
        s.lisa = 0
        s.mez = 0
        s.metal = 0
        s.luz = 1
        s.w = TAM.w
        s.h = TAM.h
        s.esq = TAM.esq
        s.bis = TAM.bis
        s.radio = ANILLO
        s.pos = [ANILLO * sin(a), -ANILLO * cos(a), 0]
        if (!intro) return (s.R = deFrente(a))
        // el aro de metal se parte: cada pedazo se voltea y del otro lado hay una pantalla. Empieza
        // arriba y baja por los dos lados hasta juntarse
        E.forma(s, toma, a)
        const lejos = abs(((((a - PI) % VUELTA) + VUELTA * 1.5) % VUELTA) - PI) / PI
        const v = entre((t - T.voltea - lejos * 0.2) / 0.36), vu = v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2
        s.metal = v < 0.5 ? 1 : 0
        const hace = lz.v - (0.5 - a / VUELTA) // hace cuántas vueltas le pasó la luz por encima
        s.R = deFrente(a, -(PI / 2) * (1 - para) - PI * (1 - vu) * (v < 1 ? 1 : 0))
        // y se quedan apagadas: se prenden al amanecer, de las de enfrente a las de atrás
        const fr = abs(((((a % VUELTA) + VUELTA * 1.5) % VUELTA) - PI)) / PI, e = t - T.prende - fr * 0.92
        s.luz = s.metal ? 0.62 * exp(-2.6 * (hace - floor(hace))) * lz.r * suave((t - E.nace) / 0.16) : prende(e) // lo de Soma prende a la primera
      })
      o.placas?.(P, reloj)

      // ── la cámara ──
      // de noche el planeta va más abajo, y sube con el sol
      const noche = intro ? { ...port, cy: port.cy + 0.32 * H * (1 - E.sube(t)) } : port
      let c = intro ? E.cae(E.logo(E.alta ? 0.8 : 0.5, -0.02 * H), noche, E.cayo(t), para) : port
      if (o.camara) c = o.camara(c, port)
      const k = camara({ ...c, f: c.f }, W, H)
      E.cam = k

      // ── la luz: el sol sale por la orilla del planeta ──
      // de noche está justo atrás: se ve el puro aro de aire, como en un eclipse
      const am = t - T.amanece, sube = frena(am / 1.8, 2.5)
      const p0 = camara(port, W, H)
      const an = mezcla(171, 112, sube) * rad, al = mezcla(9, 26, sube) * rad
      const v = [sin(an) * cos(al), sin(al), cos(an) * cos(al)]
      const mundo = (q) => norma([0, 1, 2].map((i) => p0.der[i] * q[0] + p0.arr[i] * q[1] + p0.atras[i] * q[2]))
      const sol = o.sol || mundo(v), rell = mundo([-0.75, 0.25, 0.62])
      const cielo = max(0.5 * suave((t - T.cae - 0.36) / 0.5), suave(am / 0.6)) * (o.cielo ?? 1), luz = 1.25 * (o.luz ?? 1), I = o.sol ? 9 : 24
      revela.empieza()
      if (!o.sinCielo) {
        P.forEach((s, i) => col.set([s.lin[0] * s.luz * s.alfa, s.lin[1] * s.luz * s.alfa, s.lin[2] * s.luz * s.alfa, 1], i * 4))
        planeta.colores(col)
        planeta.pinta(k, { sol, rell, E: I, giro: 2.0 - reloj * 0.004, luz, gira: g, radio: P[0].radio, cuanto: 0.34 * (o.polvo ?? 1) * suave((t - T.cae - 0.46) / 0.5), cielo, prende: o.prende ?? 1, noche: I * 0.012 * suave(am / 1.5), plana: puntoDelLogo(t, o), canto: t > T.amanece ? o.canto || 0 : 0 })
      }
      const los = o.sinAnillo ? [] : P
      // ── las letras del logo: al empezar y al terminar ──
      const barre = o.letras ? o.letras.barre : mezcla(-13, 30, entre((t + 0.1) / 0.85)), claro = o.letras ? o.letras.claro : mezcla(1.45, 1, suave(t / 0.4))
      const ven = o.letras ? o.letras.alfa : intro ? 1 - suave((t - T.cae - 0.5) / 0.2) : 0
      const lam = o.luces || (intro && !o.letras ? E.luces(t) : {})
      if (ven > 0) letras.pinta(k, { aro: P[0].radio, barre, claro: lam.claro ?? claro, alfa: ven, ...lam })
      E.ven = placas.pinta(k, [...los, ...E.otras.filter((s) => s.alfa > 0)], { sol, E: I, luz, cielo: o.sinCielo ? 1 : cielo, estudio: o.sinCielo, muestras: ven > 0 ? 4 : E.muestras, barre, claro: lam.claro ?? claro, lampara: lam.lampara, centro: lam.centro })
      revela.fin({ hora: reloj, grano: 0.02, brillo: o.brillo ?? 0.12, velo: o.velo || 0, vineta: o.vineta ?? 0.42, plano: o.plano || [0, 0, 0, 0] })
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
