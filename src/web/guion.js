// A dónde va la cámara conforme se baja. La página es un viaje por el anillo: se entra en una pantalla
// azul (qué es Soma), se sale por otra, se pasa por cinco sistemas, por los trabajos, por el lugar que
// falta, y al final se sube tanto que el planeta y su anillo se vuelven el logo.
import { prende } from './foco.js'
import { norma } from './motor/camara.js'
import { ANILLO, deFrente } from './motor/placas.js'
import { entre, entrePosturas, frena, mezcla, N, suave, VUELTA } from './escena.js'

export const AZUL = [10 / 255, 75 / 255, 1]
export const AMARILLO = [1, 198 / 255, 41 / 255]
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const { sin, cos, PI, max, min, floor } = Math
const SOL_ESTUDIO = norma([0.62, -0.62, 0.55])
const vaiven = (x) => ((x = entre(x)), x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)

/** Una pantalla no se aclara: se prende, y a la primera. */
const prendeSe = (k) => prende((k - 0.06) * 0.42)

export function creaGuion(E, { cerca, trabajos }) {
  const P = E.P
  const en = (r) => P.findIndex((p) => p.ruta === r)
  const azul = en('fila/pantalla'), paradas = cerca.map((c) => en(c.ruta)), hueco = en('comandero/solicitudes')
  const giroDe = (i, a = 0) => a - (i / N) * VUELTA
  /** El giro que se busca, por el camino que quede más cerca de donde ya se va. */
  const cercano = (g, de) => g + Math.round((de - g) / VUELTA) * VUELTA
  const G = { puerta: paradas[0], s: {}, v: 1, zona: 'portada', paso: -1, u: 0, obra: -1, libre: -0.44, hueco, ult: {} }

  G.mide = (v) => {
    G.v = v
    for (const e of document.querySelectorAll('main > section')) {
      const r = e.getBoundingClientRect(), a = r.top + scrollY
      G.s[e.id] = { a, alto: r.height, b: a + max(0, r.height - v) }
    }
  }

  // ── las posturas ──
  /** De cerca: una placa sale del anillo y la cámara se planta frente a ella. La cámara siempre ve al mismo
   *  lugar: es el anillo el que gira y le trae la siguiente. */
  const cercaDe = (i, u, lado) => {
    const { W, H, alta } = E, f = E.portada().f
    const s = P[i], sube = alta ? 0.5 : 0.8
    return { lejos: (s.h * s.esc * f) / (sube * H), rumbo: (alta ? 13 : 19) * lado - (u - 0.4) * 9 * lado, alza: 5 + (u - 0.4) * 3, rueda: (alta ? 3 : 4) * lado, f, cx: alta ? 0 : 0.2 * W, cy: alta ? -0.175 * H : 0.01 * H, mira: [0, -ANILLO - 0.42, 0.02] }
  }
  const saca = (i, k, extra = 0.42) => {
    const s = P[i]
    s.pos = [(ANILLO + extra * k) * sin(s.a), -(ANILLO + extra * k) * cos(s.a), 0.02 * k]
    s.esc = 1 + 0.04 * k
  }
  const polo = () => {
    const { W, H, alta } = E, f = E.portada().f
    // el anillo cabe completo, visto desde arriba: es el logo
    const r = alta ? min(0.34 * W, 0.155 * H) : 0.335 * H
    return { lejos: (ANILLO * f) / r, rumbo: 0, alza: 90, rueda: 0, f, cx: alta ? 0 : 0.262 * W, cy: alta ? 0.012 * H : 0.04 * H, mira: [0, 0, 0] }
  }
  /** Lee el scroll y devuelve lo que hay que pintar. */
  G.va = (y, reloj) => {
    const v = G.v, s = G.s, tr = (a, b) => entre((y - a) / (b - a))
    const o = { cielo: 1, luz: 1 }
    const ob = trabajos.length
    const parejo = (k) => ((o.vineta = 0.42 * (1 - k)), (o.brillo = 0.12 * (1 - 0.8 * k)))
    if (y < s.sistemas.b || y > s.trabajos.b + 0.2 * v) E.obras.forEach((q) => ((q.cel.alfa = 0), q.placa && (q.placa.alfa = 0)))
    G.obra = -1
    G.paso = -1
    if (y < s.portada.b + 0.45 * v) {
      // ── la portada, y el clavado a la pantalla azul ──
      G.zona = 'portada'
      o.canto = 1
      const d = tr(0.1 * v, s.portada.b + 0.36 * v)
      G.k = d
      E.gira = mezcla(G.libre, cercano(giroDe(azul), G.libre - 0.6), vaiven(d * 1.18))
      if (d > 0) {
        o.placas = () => {
          const p = P[azul]
          p.liso = AZUL
          p.lisa = suave((d - 0.55) / 0.25)
        }
        o.camara = (c) => {
          const fin = E.adentro(P[azul], P[azul].a, c.f)
          // primero baja al anillo y luego se va de frente
          const q = entrePosturas(c, { ...fin, lejos: max(fin.lejos, 0.9), rumbo: fin.rumbo - 24, alza: 7, rueda: -6 }, vaiven(d / 0.72))
          return entrePosturas(q, fin, suave((d - 0.46) / 0.52))
        }
      }
      parejo(suave((d - 0.42) / 0.3))
      o.plano = [...AZUL, suave((d - 0.84) / 0.12)]
    } else if (y < s.que.b + 0.08 * v) {
      G.zona = 'que'
      G.k = tr(s.que.a - 0.4 * v, s.que.b)
      o.plano = [...AZUL, 1]
      E.gira = giroDe(paradas[0])
    } else if (y < s.sistemas.b + v * 0.98) {
      // ── los sistemas, uno por uno ──
      G.zona = 'sistemas'
      const n = paradas.length, largo = (s.sistemas.b - s.sistemas.a) / n, x = entre((y - s.sistemas.a) / largo, 0, n - 0.0001), i = floor(x), u = x - i
      const sale = tr(s.que.b + 0.08 * v, s.sistemas.a - 0.04 * v)
      const entra = tr(s.sistemas.b + 0.12 * v, s.sistemas.b + 0.9 * v)
      const cambio = i < n - 1 ? vaiven((u - 0.7) / 0.3) : 0
      G.paso = i
      G.u = u
      G.cambio = cambio
      G.activo = cambio < 0.03 ? i : cambio > 0.9 ? i + 1 : -1 // de cuál se está leyendo
      G.sale = sale
      G.entra = entra
      const gA = giroDe(paradas[i]), gB = i < n - 1 ? cercano(giroDe(paradas[i + 1]), gA) : gA
      E.gira = mezcla(gA, gB, cambio)
      const la = 1
      // de noche: nada más se alcanza a ver la orilla de los demás
      o.cielo = mezcla(1, 0.1, suave((sale - 0.3) / 0.45) * (1 - suave(entra / 0.5)))
      o.placas = () => {
        // apagadas todas menos la que se está viendo: así no le estorban a lo que se lee
        const noche = mezcla(1, 0.004, suave((sale - 0.35) / 0.4)) + entra * 0
        // mientras gira, cada una se prende al pasar por enfrente
        const gira = i < n - 1 ? sin(PI * cambio) ** 0.7 : 0
        P.forEach((p, j) => {
          if (j === paradas[i]) return
          const de = ((((p.a + 0.1) % VUELTA) + VUELTA * 1.5) % VUELTA) - PI
          p.luz *= max(noche, gira * Math.exp(-((de / 0.5) ** 2)))
        })
        const p = P[paradas[i]]
        const fuera = 1 - suave(cambio / 0.45)
        saca(paradas[i], fuera * suave(sale / 0.9))
        p.luz = mezcla(noche, 1, prendeSe(fuera))
        p.propia = cerca[i].tex
        p.pix = cerca[i].pix
        p.mez = fuera * suave((sale - 0.42) / 0.06)
        if (sale < 1) (p.liso = AZUL), (p.lisa = 1 - suave((sale - 0.5) / 0.2))
        if (entra > 0) (p.liso = hex(trabajos[0].color)), (p.lisa = suave((entra - 0.1) / 0.45))
        if (i < n - 1) {
          const q = P[paradas[i + 1]], d = suave((cambio - 0.5) / 0.5)
          saca(paradas[i + 1], d)
          q.luz = mezcla(noche, 1, prendeSe(d))
          q.propia = cerca[i + 1].tex
          q.pix = cerca[i + 1].pix
          q.mez = d
        }
      }
      o.camara = (c) => {
        const uu = u < 0.7 ? u : 0.7
        let k = cercaDe(paradas[i], uu, la)
        if (cambio > 0) k = entrePosturas(k, cercaDe(paradas[i + 1], 0, la), cambio)
        // en medio del cambio se echa para atrás, para que se vea pasar el anillo
        k.lejos *= 1 + 0.55 * sin(PI * cambio)
        if (sale < 1) k = entrePosturas(E.adentro(P[paradas[0]], P[paradas[0]].a, k.f), k, vaiven(sale))
        if (entra > 0) k = entrePosturas(k, E.adentro(P[paradas[n - 1]], P[paradas[n - 1]].a, k.f), vaiven(entra))
        return k
      }
      parejo(max(1 - suave((sale - 0.2) / 0.4), suave((entra - 0.3) / 0.35)))
      o.plano = entra > 0 ? [...hex(trabajos[0].color), suave((entra - 0.86) / 0.13)] : [...AZUL, 1 - suave(sale / 0.1)]
    } else if (y < s.trabajos.b + 0.02 * v) {
      // ── los trabajos: color plano, el nombre gigante atrás y la placa con su video enfrente ──
      G.zona = 'trabajos'
      const largo = (s.trabajos.b - s.trabajos.a) / ob, x = entre((y - s.trabajos.a) / largo, 0, ob - 0.0001), i = floor(x), u = x - i
      const antes = tr(s.sistemas.b + v * 0.9, s.trabajos.a)
      G.obra = i
      G.u = i === 0 && y < s.trabajos.a ? antes * 0.16 : i === 0 ? 0.16 + u * 0.84 : u
      o.sinCielo = o.sinAnillo = true
      o.vineta = 0
      o.brillo = 0.03 // contra una pared clara el resplandor se vuelve neblina
      // una luz de estudio, de arriba a la derecha y de frente
      o.sol = SOL_ESTUDIO
      const { W, H, alta } = E, f = E.portada().f, m = E.obras[0]
      const d = alta ? (m.cel.h * f) / (0.56 * H) : max((m.placa.w * f) / (0.5 * W), (m.placa.h * f) / (0.51 * H))
      o.camara = () => ({ lejos: d, rumbo: E.mira.x * 3, alza: E.mira.y * 2, rueda: 0, f, cx: 0, cy: (alta ? -0.005 : 0.075) * H, mira: [0, -4, 0] })
      o.pared = E.obras[i].pared
      E.obras.forEach(({ placa, cel }, j) => {
        // cada una entra de canto, se planta de frente meciéndose y se va cuando la otra ya viene
        const z = j - i, w = j === i ? G.u : j === i + 1 ? G.u - 1 : -1, l = j % 2 ? -1 : 1, si = z >= 0 && z < 2 && w > -0.2 ? 1 : 0
        const e = frena((w + 0.2) / 0.56, 2.6), q = entre((w - 0.8) / 0.2) ** 1.7
        if (placa) {
          placa.alfa = si
          placa.pos = [l * (mezcla(1.5, 0, e) - q * 1.5 * 1.25), -4 - 0.5 * (1 - e) - 0.4 * q, mezcla(-0.12, 0, e) + q * 0.06]
          placa.R = deFrente(l * (mezcla(-1.75, -0.2, e) + (w - 0.4) * 0.34 + q * 1.15), mezcla(0.25, 0.05, e) + sin(reloj * 0.7) * 0.012, l * (mezcla(0.3, -0.035, e) + q * 0.2))
          placa.luz = 1
        }
        // el celular llega tantito después, dando la vuelta: primero se le ve la espalda
        const c = frena((w + (placa ? 0.06 : 0.2)) / 0.5, 2.8), x0 = placa ? 0.315 : 0
        cel.alfa = si && w > (placa ? -0.06 : -0.2) ? cel.hay : 0
        cel.esc = placa ? 0.56 : 1
        cel.pos = [x0 + l * (placa ? -1.35 * (1 - c) - q * 1.2 : mezcla(0.62, 0, c) - q * 0.78), -4 - (placa ? 0.17 : 0) - 0.4 * (1 - c) - 0.3 * q, (placa ? -0.045 : 0) + mezcla(0.1, 0, c)]
        cel.R = deFrente(mezcla(l * 3.6, placa ? 0.2 : -0.24 * l, c) + (w - 0.4) * (placa ? -0.2 : 0.3 * l) - l * q * 1.1, 0.04 + sin(reloj * 0.8 + 1) * 0.014, mezcla(-0.4 * l, placa ? 0.05 : -0.035 * l, c) - l * q * 0.2)
        cel.luz = 1
      })
    } else if (y < s.luego.a + 0.02 * v) {
      // ── el ticket: tiene su propio lienzo, así que este descansa ──
      G.zona = 'giros'
      o.nada = true
      // primero se recorre el papel, luego la cámara se aleja, y al final se queda quieta para escribir
      G.baja = tr(s.trabajos.b - 0.05 * v, s.giros.a + 0.12 * v)
      G.aleja = vaiven(tr(s.giros.a + 0.02 * v, s.giros.a + 1.02 * v))
      E.gira = G.libre
    } else if (y < s.contacto.a - 1.02 * v) {
      G.zona = 'luego'
      G.duerme = true
    } else {
      // ── de regreso al logo ──
      G.zona = 'contacto'
      const k = tr(s.contacto.a - 0.55 * v, s.contacto.b)
      G.k = k
      const q = vaiven(k)
      E.gira = G.libre
      o.placas = () => {
        P.forEach((p) => (p.R = deFrente(p.a, -(PI / 2) * suave((k - 0.12) / 0.7))))
      }
      // y si se sigue bajando, sube todavía más: el planeta con su anillo es la O, y aparece SOMA completo
      const w = tr(s.contacto.b + 0.06 * v, s.pie.b - 0.1 * v), m = vaiven(w)
      G.final = w
      if (w > 0) {
        const antes = o.placas, forma = 1 - suave((w - 0.05) / 0.75)
        o.placas = () => {
          antes()
          P.forEach((p, i) => {
            const lejos = Math.abs(((((p.a - PI) % VUELTA) + VUELTA * 1.5) % VUELTA) - PI) / PI
            E.voltea(p, 1 - entre((w - 0.2 - lejos * 0.22) / 0.34), forma, 0)
          })
        }
        o.polvo = 1 - suave(w / 0.55)
        o.letras = { alfa: suave((w - 0.05) / 0.3), claro: 1, barre: mezcla(-16, 34, (reloj * 0.13) % 1) }
      }
      o.camara = (c) => (w > 0 ? E.cae(polo(), E.logo(0.88, (E.alta ? -0.03 : -0.045) * E.H), m, 1) : entrePosturas({ ...c, cx: c.cx + (E.alta ? 0 : 0.2 * E.W), cy: 0.06 * E.H, alza: 18 }, polo(), q))
    }
    if (G.zona !== 'luego') G.duerme = false
    return o
  }
  return G
}
