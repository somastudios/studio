// El cielo de la página: un solo lienzo de principio a fin, con el planeta, su anillo de pantallas y la
// cámara que va de una a otra. Detrás del lienzo va la letra grande; enfrente, lo que se toca.
import { prende, titubea } from './foco.js'
import { contexto } from './motor/gl.js'
import { camara, norma, proyecta } from './motor/camara.js'
import { creaPlaneta } from './motor/planeta.js'
import { creaCelulares } from './motor/celulares.js'
import { ANILLO, creaPlacas, deFrente, TAM } from './motor/placas.js'
import { creaFoto } from './motor/foto.js'
import { creaVitrina } from './motor/vitrina.js'
import { creaCable } from './motor/cable.js'
import { aEscala, corrido, creaCapa } from './motor/capa.js'
import { creaRevelado } from './motor/revela.js'
import { creaSombra } from './motor/sombra.js'
import { ANCHO, CENTRO, creaLetras, escala } from './motor/letras.js'
import { MAPA } from './logo.js'

const { sin, cos, PI, max, min, abs, floor, exp, log } = Math
export const entre = (x, a = 0, b = 1) => max(a, min(b, x))
export const mezcla = (a, b, k) => a + (b - a) * k
export const suave = (x) => ((x = entre(x)), x * x * (3 - 2 * x))
export const frena = (x, n = 3) => 1 - (1 - entre(x)) ** n
export const VUELTA = PI * 2
export const N = 24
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
const K0 = 1 / MAPA.punto, ARO0 = MAPA.aro * K0, ALTO0 = MAPA.trazo * K0, PEDAZO = ((VUELTA * (ARO0 + ALTO0 / 2)) / N) * 1.01
export const AZUL_LUZ = [10, 75, 255].map((v) => (v / 255) ** 2.2 * 1.16)

export async function creaEscena(lienzo, base, { chico = false, sobrio = chico, alCargar } = {}) {
  const gl = contexto(lienzo)
  if (!gl) return null
  const revela = creaRevelado(gl)
  let van = 0
  const cuenta = (p) => p.then((x) => (alCargar?.(++van / 2), x))
  const [celulares, letras] = await cuenta(Promise.all([creaCelulares(gl, base, { chico: sobrio }), creaLetras(gl, base)]))
  const placas = creaPlacas(gl), sombra = creaSombra(gl), foto = creaFoto(gl)
  const vitrina = creaVitrina(gl), cable = creaCable(gl)
  const col = new Float32Array(N * 4)
  const planeta = creaPlaneta(gl, { pasos: chico ? 11 : 16, colores: col, cuadro: revela.cuadro }), capa = creaCapa(gl, revela, planeta)
  await cuenta(planeta.carga(`${base}${chico ? 'nubes-t' : sobrio ? 'nubes-c' : 'nubes'}.webp`))
  const P = celulares.celulares, M = placas.metal(N)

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
    /**
     * Cuánto tarda esta tarjeta en pintar el planeta: en nanosegundos por punto, con la misma toma de la portada pero en
     * chiquito. Se mide mientras la pantalla que carga sigue puesta, y con eso se decide a cuántos puntos pintar.
     */
    mideFuerza() {
      const k = aEscala(camara(E.portada(), E.W, E.H), 256 / max(E.W, E.H)), c = revela.cuadro(k.W, k.H), px = new Float32Array(4), b = new Uint8Array(4)
      const o = { sol: [0.4, -0.7, 0.6], rell: [0, 0, 1], E: 24, giro: 2, luz: 1.25, gira: 0, radio: ANILLO, cuanto: 0.34, cielo: 1, prende: 1, noche: 0.2, canto: 1 }
      const corre = (n) => {
        const t = performance.now()
        gl.bindFramebuffer(gl.FRAMEBUFFER, c.f)
        gl.viewport(0, 0, k.W, k.H)
        gl.enable(gl.BLEND) // sumando: si no, muchos teléfonos se saltan lo que va a quedar tapado y la medida sale de mentira
        gl.blendFunc(gl.ONE, gl.ONE)
        for (let i = 0; i < n; i++) planeta.pinta(k, o)
        gl.disable(gl.BLEND)
        revela.flota ? gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px) : gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b)
        return performance.now() - t
      }
      planeta.colores(col, ANILLO)
      corre(1) // la primera compila: no cuenta
      let n = 2, ms = corre(n)
      while (ms < 7 && n < 128) (n *= ms < 2.5 ? 4 : 2), (ms = corre(n))
      ms = min(ms, corre(n)) // la tarjeta tarda en despertar: se queda la mejor
      gl.deleteTexture(c.t)
      gl.deleteFramebuffer(c.f)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      return (E.fuerza = max(0.3, (ms * 1e6) / (n * k.W * k.H)))
    },
    /** A cuántos puntos conviene pintar un lienzo de `w` por `h`: que un cuadro quieto quepa en 12 ms. */
    conviene: (w, h) => Math.sqrt(12e6 / (E.fuerza * 0.9 * w * h)),
    /** Y ya con el lienzo a esa medida, a cuántos cuando la cámara corre. */
    reparte() {
      if (!E.fuerza) return
      const R = 12e6 / (E.fuerza * E.W * E.H), s = Math.sqrt(max(0.2, (R - 0.35) / 1.4))
      E.sMov = entre(s, 0.6, 1)
      E.sPlaneta = entre(s, 0.42, 1)
      E.muestras = E.fina && R > 1.6 ? 4 : 1
    },
    /** Avisa cuando la tarjeta de video ya acabó todo lo que se le pidió, sin detener la página mientras. */
    acaba: () => new Promise((ya) => {
      const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), hasta = performance.now() + 6000
      gl.flush()
      const mira = () => (gl.isContextLost() || performance.now() > hasta || gl.clientWaitSync(s, 0, 0) !== gl.TIMEOUT_EXPIRED ? (gl.deleteSync(s), ya()) : setTimeout(mira, 6))
      mira()
    }),
    /**
     * La primera vez que se usa un programa, la tarjeta de video se detiene a prepararlo. Aquí se estrenan todos, detrás
     * de la pantalla que carga, para que ninguno lo haga a la vista.
     */
    async calienta() {
      const hasta = performance.now() + 2500
      while (!gl.programas.every((q) => q.lista()) && performance.now() < hasta) await new Promise((r) => setTimeout(r, 12))
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindVertexArray(null)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, 0, 1, 1)
      for (const q of gl.programas) if (!q.usado()) {
        gl.useProgram(q.p)
        q.u.nada // con esto se buscan sus uniformes
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.disable(gl.SCISSOR_TEST)
      // tres momentos de la entrada: el logo de metal, los pedazos volteándose y la portada
      for (const t of [-1.2, 0.62, 4.6]) E.escena(t, 0, { cielo: 1, luz: 1, canto: 1 })
      await E.acaba()
    },
    /** `exacto`: todo a detalle completo, para revisar. Si no, a cuántos puntos va cuando la cámara se mueve: la escena y el planeta. */
    exacto: false,
    sMov: chico ? 0.72 : 1,
    sPlaneta: chico ? 0.5 : 0.75,
    s: 1,
    quieta: 9,
    /** A cuántos puntos se pinta este cuadro: menos mientras la cámara corre, todos en cuanto se asienta. */
    aCuanto(k) {
      const m = E.kAntes && E.kAntes.W === k.W ? corrido(E.kAntes, k) : 0
      E.kAntes = k
      if (E.exacto) return 1
      if (m > 1.6) (E.s = E.sMov), (E.quieta = 0)
      else if (++E.quieta > 4) E.s = min(1, E.s + (1 - E.sMov) / 3 + 1e-3)
      return E.s
    },
    /** Lo que no es del anillo: los trabajos (cada uno con su `placa` y su `cel`) y otros celulares. */
    obras: [],
    otras: [],
    /** `v` es el alto que de verdad se ve: en un teléfono el lienzo es más largo y lo de abajo lo tapa la barra del navegador. */
    mide(w, h, d, v = h) {
      lienzo.width = E.W = Math.round(w * d)
      lienzo.height = E.H = Math.round(h * d)
      E.V = min(E.H, Math.round(v * d))
      E.medio = (E.V - E.H) / 2 // de la mitad del lienzo a la mitad de lo que se ve
      E.d = d
      E.alta = v > w
      revela.mide(E.W, E.H)
      capa.mide(E.W, E.H)
    },
    /** La portada, acomodada para cada forma de pantalla. `f` va en anchos. */
    portada() {
      const { W, V } = E
      if (E.alta) {
        // en el hueco que hay: el planeta asoma detrás del letrero y el celular más bajo queda arriba del texto
        const [a, b] = E.huecos?.portada || [0.224 * V, 0.71 * V], f = min(1.94 * min(W, V * 0.56), (b - a) / 0.51)
        return { lejos: 4.9, rumbo: 0, alza: 13, rueda: 13, f, cx: 0.02 * W, cy: a + 0.209 * f - E.H / 2, mira: [0, 0, 0] }
      }
      const w = min(W, V * 1.85)
      // en una ventana ancha y bajita sobra a los lados: el anillo se recorre para que el texto quede libre. En una tableta
      // acostada falta: ahí también, porque sus letras ocupan más
      const cx = 0.112 * w + 0.34 * (W - w) + 0.018 * w * entre((1.56 - W / V) / 0.1)
      return { lejos: 6.55, rumbo: 0, alza: 8, rueda: 17.5, f: 1.292 * w, cx, cy: 0.095 * w, mira: [0, 0, 0] }
    },
    /** Dónde cae en la pantalla un punto del dibujo del logo (x, y), con la cámara de este cuadro. */
    delLogo(x, y) {
      const k = escala(P[0].radio), p = proyecta(E.cam, [(x - MAPA.o[0] + MAPA.caja[0]) * k, (MAPA.o[1] - MAPA.caja[1] - y) * k, 0])
      return [p.x, p.y]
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
    /**
     * Cada pedazo del aro tiene dos caras: el metal del logo y, del otro lado, un celular. `v` es cuánto
     * lleva de voltearse, `k` cuánto lleva el aro de ser el anillo, y `para` cuánto se han levantado.
     */
    voltea(s, v, k, para) {
      const m = M[s.i], a = s.a, r = mezcla(ARO0, ANILLO, k), w = mezcla(PEDAZO, s.w, k)
      const vu = v < 0.5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2
      s.radio = m.radio = r
      s.pos = m.pos = [r * sin(a), -r * cos(a), 0]
      s.R = m.R = deFrente(a, -(PI / 2) * (1 - para) - PI * (1 - vu))
      if (v >= 0.5) return (s.esc = w / s.w)
      s.alfa = 0
      m.alfa = 1
      m.w = w
      m.h = mezcla(ALTO0, s.h, k)
      m.g = TAM.g
      m.esq = mezcla(0.004, 0.05, k)
      m.bis = mezcla(0.0035, TAM.bis, k)
    },
    foto,
    cable,
    camaraVitrina: ({ L, a, b }) => vitrina.camara(L, E.W, a, b, E.alta ? 0.88 : 0.86),
    /** Pegada a un celular, hasta que su pantalla tapa todo. `a` es su ángulo en el anillo. */
    adentro(s, a, f) {
      // de alto, nada más lo que queda libre entre la muesca de arriba y la orilla de abajo
      const w = (s.w - 2.6 * s.m1[2] - 2 * s.m0[0]) * s.esc, h = (s.h * 0.985 - 0.09) * s.esc
      const d = min((w * f) / E.W, (h * f) / E.H) * 0.97 + (s.g * s.esc) / 2
      return { lejos: max(0.03, d), rumbo: a / rad, alza: 0, rueda: 0, f, cx: 0, cy: 0, mira: [s.pos[0], s.pos[1], s.pos[2] - 0.022 * s.esc] }
    },
    /**
     * Pinta el momento `t`: segundos desde que terminó de cargar.
     * `o` (lo llena la página con el scroll): camara (función que recibe la postura y devuelve otra),
     * sinCielo, plano…
     */
    /** Un cuadro: la escena, y encima el cable (que se acomoda ya que se sabe dónde quedó la cámara). */
    pinta(t, reloj, o = {}) {
      E.escena(t, reloj, o)
      if (o.cables) cable.pinta(E.W, E.H, o.cables())
    },
    escena(t, reloj, o) {
      const { W, H } = E
      E.lugar = null
      if (o.lugar && !(o.plano?.[3] >= 1)) {
        // un lugar de Blender: ahí no hay planeta ni anillo que calcular
        const { L, pega } = o.lugar, m = (1 - pega) * (o.lugar.corto?.ve > 0 ? 0.55 : 1) // mientras corre el corto se asoma menos: la profundidad es la de la foto
        E.ven = []
        E.cam = null
        E.lugar = foto.camara(L, W, H, pega, E.V, L.tope, L.techo)
        // lo de cerca se recorre más que lo de atrás: con el cursor, con el scroll y tantito solo, que nunca está quieta
        const corre = [(E.mira.x * 0.011 + sin(reloj * 0.41) * 0.0026) * m, (E.mira.y * 0.007 + sin(reloj * 0.33 + 1) * 0.0018 + (o.lugar.u - 0.3) * 0.016) * m]
        foto.pinta(L, W, H, { ...o.lugar, cam: E.lugar, plano: o.plano || [0, 0, 0, 0], corre, reloj })
        return
      }
      // de los números a la vitrina: mientras pasa, se ven las dos. `pasa` es cuánto lleva; `lado`, qué pedazo le toca a cada una
      const pasa = o.focos && o.vitrina ? o.pasa : 0, lado = (x, y, w, h) => (gl.enable(gl.SCISSOR_TEST), gl.scissor(Math.round(x), Math.round(H - y - h), Math.ceil(w), Math.ceil(h)))
      const corrida = (k) => (E.alta ? [0, k * E.V] : [k * W, 0])
      if (o.focos) {
        E.ven = []
        E.cam = null
        if (pasa) E.alta ? lado(0, 0, W, E.V * (1 - pasa)) : lado(0, 0, W * (1 - pasa), H)
        foto.focos(o.focos.L, W, H, { ...o.focos, corrida: corrida(-pasa), V: E.V, reloj, corre: [E.mira.x * 0.0055 + sin(reloj * 0.41) * 0.0014, E.mira.y * 0.0035 + sin(reloj * 0.33 + 1) * 0.001] })
        if (!pasa) return
      }
      if (o.vitrina) {
        E.ven = []
        E.cam = null
        const { L, a, b, mete = 0, cual = 0 } = o.vitrina, m = 1 - mete
        const c = E.camaraVitrina({ L, a, b })
        if (pasa) {
          const [dx, dy] = corrida(1 - pasa)
          c.ox += dx
          c.oy += dy
          E.alta ? lado(0, E.V * (1 - pasa), W, H) : lado(W * (1 - pasa), 0, W, H)
        }
        E.vitrina = mete > 0 ? vitrina.mete(c, L, cual, W, H, mete) : c
        vitrina.pinta(L, W, H, { ...o.vitrina, reloj, cam: E.vitrina, corre: [(E.mira.x * 0.006 + sin(reloj * 0.41) * 0.0016) * m, (E.mira.y * 0.004 + sin(reloj * 0.33 + 1) * 0.0011) * m] })
        gl.disable(gl.SCISSOR_TEST)
        return
      }
      if (o.nada || o.plano?.[3] >= 1) {
        // puro color: no hay nada que calcular
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.clearColor(...(o.nada ? [0, 0, 0, o.negro ? 1 : 0] : o.plano))
        gl.clear(gl.COLOR_BUFFER_BIT)
        E.ven = []
        E.cam = null // no se pintó nada: no hay desde dónde ver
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
        s.esc = s.alfa = s.luz = 1
        s.lisa = s.mez = M[i].alfa = M[i].luz = 0
        s.radio = ANILLO
        s.pos = [ANILLO * sin(a), -ANILLO * cos(a), 0]
        if (!intro) return (s.R = deFrente(a))
        // el aro de metal se parte: cada pedazo se voltea y del otro lado hay un celular. Empieza
        // arriba y baja por los dos lados hasta juntarse
        const lejos = abs(((((a - PI) % VUELTA) + VUELTA * 1.5) % VUELTA) - PI) / PI
        E.voltea(s, entre((t - T.voltea - lejos * 0.2) / 0.36), toma, para)
        const hace = lz.v - (0.5 - a / VUELTA) // hace cuántas vueltas le pasó la luz por encima
        M[i].luz = 0.62 * exp(-2.6 * (hace - floor(hace))) * lz.r * suave((t - E.nace) / 0.16)
        // y se quedan apagados: se prenden al amanecer, de los de enfrente a los de atrás
        const fr = abs(((((a % VUELTA) + VUELTA * 1.5) % VUELTA) - PI)) / PI
        s.luz = prende(t - T.prende - fr * 0.92) // lo de Soma prende a la primera
      })
      o.placas?.(P, reloj)

      // ── la cámara ──
      // de noche el planeta va más abajo, y sube con el sol
      const noche = intro ? { ...port, cy: port.cy + 0.32 * H * (1 - E.sube(t)) } : port
      let c = intro ? E.cae(E.logo(E.alta ? 0.8 : 0.5, E.medio - 0.02 * E.V), noche, E.cayo(t), para) : port
      if (o.camara) c = o.camara(c, port)
      const k1 = camara({ ...c, f: c.f }, W, H), S = E.aCuanto(k1), k = aEscala(k1, S)
      E.cam = k1

      // ── la luz: el sol sale por la orilla del planeta ──
      // de noche está justo atrás: se ve el puro aro de aire, como en un eclipse
      const am = t - T.amanece, sube = frena(am / 1.8, 2.5)
      const p0 = camara(port, W, H)
      const an = mezcla(171, 112, sube) * rad, al = mezcla(9, 26, sube) * rad
      const v = [sin(an) * cos(al), sin(al), cos(an) * cos(al)]
      const mundo = (q) => norma([0, 1, 2].map((i) => p0.der[i] * q[0] + p0.arr[i] * q[1] + p0.atras[i] * q[2]))
      const sol = o.sol || mundo(v), rell = mundo([-0.75, 0.25, 0.62])
      const cielo = max(0.5 * suave((t - T.cae - 0.36) / 0.5), suave(am / 0.6)) * (o.cielo ?? 1), luz = 1.25 * (o.luz ?? 1), I = o.sol ? 9 : 24
      const hueco = o.sinAnillo || intro ? null : celulares.hueco(k1, P)
      if (!o.sinCielo) {
        P.forEach((s, i) => col.set([s.lin[0] * s.luz * s.alfa, s.lin[1] * s.luz * s.alfa, s.lin[2] * s.luz * s.alfa, 1], i * 4))
        const v = planeta.colores(col, P[0].radio)
        capa.prepara(k1, { v, sol, rell, E: I, giro: 2.0 - reloj * 0.004, luz, gira: g, radio: P[0].radio, cuanto: 0.34 * (o.polvo ?? 1) * suave((t - T.cae - 0.46) / 0.5), cielo, prende: o.prende ?? 1, noche: I * 0.012 * suave(am / 1.5), plana: puntoDelLogo(t, o), canto: t > T.amanece ? o.canto || 0 : 0 }, { exacto: E.exacto, escala: E.sPlaneta, hueco })
      }
      revela.empieza(S)
      if (!o.sinCielo) capa.copia()
      const los = o.sinAnillo ? [] : P
      // ── las letras del logo: al empezar y al terminar ──
      const barre = o.letras ? o.letras.barre : mezcla(-13, 30, entre((t + 0.1) / 0.85)), claro = o.letras ? o.letras.claro : mezcla(1.45, 1, suave(t / 0.4))
      const ven = o.letras ? o.letras.alfa : intro ? 1 - suave((t - T.cae - 0.5) / 0.2) : 0
      const lam = o.luces || (intro && !o.letras ? E.luces(t) : {})
      if (ven > 0) letras.pinta(k, { aro: P[0].radio, barre, claro: lam.claro ?? claro, alfa: ven, ...lam })
      const luces = { sol, E: I, luz, cielo: o.sinCielo ? 1 : cielo, estudio: o.sinCielo, pared: o.pared, muestras: ven > 0 ? 4 : E.muestras, barre, claro: lam.claro ?? claro, lampara: lam.lampara, centro: lam.centro }
      const metal = o.sinAnillo ? [] : M.filter((m) => m.alfa > 0)
      const grandes = E.obras.map((q) => q.placa).filter((s) => s?.alfa > 0), chicos = E.obras.map((q) => q.cel).filter((s) => s.alfa > 0)
      if (metal.length || grandes.length) placas.pinta(k, [...metal, ...grandes], luces)
      // la sombra de cada celular en la pared, antes que él
      for (const s of chicos) {
        const p = proyecta(k, s.pos), esc = (k.f * s.esc) / p.z, w = (s.w / 2) * esc, h = (s.h / 2) * esc
        if (p.z > 0.05) sombra(k.W, k.H, { x: p.x - h * 0.17, y: p.y + h * 0.13, w: w * max(0.3, abs(s.R[1][1])), h: h * 0.97, borra: h * 0.17, giro: -Math.atan2(s.R[2][0], s.R[2][2]), r: s.esq * esc, a: 0.46 * s.alfa })
      }
      luces.fino = S === 1
      if (hueco) luces.hueco = Object.assign(hueco.map((v) => v * (k.W / W)), { de: hueco.de })
      E.ven = celulares.pinta(k, [...los, ...E.otras, ...chicos], luces)
      E.ven.push(...grandes.filter((s) => s.caja))
      // de regreso a la medida del lienzo: con eso se sabe dónde se tocó
      if (S < 1) for (const s of E.ven) (s.caja = s.caja.map((v) => (v * W) / k.W)), (s.x *= W / k.W), (s.y *= W / k.W)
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
