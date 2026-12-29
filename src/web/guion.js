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
  const azul = en('fila/pantalla'), hueco = en('comandero/solicitudes')
  const giroDe = (i, a = 0) => a - (i / N) * VUELTA
  /** El giro que se busca, por el camino que quede más cerca de donde ya se va. */
  const cercano = (g, de) => g + Math.round((de - g) / VUELTA) * VUELTA
  const G = { s: {}, v: 1, zona: 'portada', paso: -1, u: 0, obra: -1, libre: -0.44, hueco, ult: {} }

  G.mide = (v) => {
    G.v = v
    for (const e of document.querySelectorAll('main > section')) {
      const r = e.getBoundingClientRect(), a = r.top + scrollY
      G.s[e.id] = { a, alto: r.height, b: a + max(0, r.height - v) }
    }
  }

  // ── las posturas ──
  const polo = () => {
    const { W, V, alta } = E, f = E.portada().f
    // el anillo cabe completo, visto desde arriba: es el logo. En teléfono, en el hueco que queda entre el título y los botones
    const [a, b] = E.huecos?.cierre || [0.3 * V, 0.67 * V], r = alta ? min(0.34 * W, (b - a) / 2.4) : 0.335 * V
    return { lejos: (ANILLO * f) / r, rumbo: 0, alza: 90, rueda: 0, f, cx: alta ? 0 : 0.262 * W, cy: alta ? (a + b - E.H) / 2 : E.medio + 0.04 * V, mira: [0, 0, 0] }
  }
  /** Lee el scroll y devuelve lo que hay que pintar. */
  G.va = (y, reloj) => {
    const v = G.v, s = G.s, tr = (a, b) => entre((y - a) / (b - a))
    const o = { cielo: 1, luz: 1 }
    const ob = trabajos.length, esq = (0.075 * E.W) / E.d // lo que miden las esquinas redondas del papel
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
      E.gira = G.libre
    } else if (y < s.sistemas.b + v * 0.63) {
      // ── los sistemas, cada uno en su lugar ──
      // Se entra en la pantalla de un celular y se sale por la de otro: en medio todo es del color de la pantalla.
      G.zona = 'sistemas'
      const n = cerca.length, largo = (s.sistemas.b - s.sistemas.a) / n, x = entre((y - s.sistemas.a) / largo, 0, n - 0.0001), i = floor(x), u = x - i
      const sale = tr(s.que.b + 0.08 * v, s.sistemas.a - 0.04 * v)
      const entra = tr(s.sistemas.b + 0.04 * v, s.sistemas.b + 0.7 * v)
      const cambio = i < n - 1 ? entre((u - 0.62) / 0.38) : 0, ya = cambio >= 0.5 ? i + 1 : i
      G.u = u
      G.cambio = cambio
      G.sale = sale
      G.entra = entra
      G.paso = ya
      G.activo = entra > 0.04 ? -1 : cambio < 0.05 ? i : cambio > 0.86 ? i + 1 : -1 // de cuál se está leyendo
      const c = cerca[ya], pasa = (a, b, k) => a.map((q, j) => mezcla(q, b[j], k))
      let pega = 0, liso = [0, 0, 0, 0]
      if (sale < 1) (pega = 1 - vaiven(sale)), (liso = [...AZUL, 1 - suave((sale - 0.52) / 0.2)])
      else if (entra > 0) (pega = vaiven(entra)), (liso = [...hex(trabajos[0].color), suave((entra - 0.12) / 0.4)])
      else if (cambio > 0 && ya === i) (pega = (cambio * 2) ** 1.9), (liso = [...hex(c.fondo), suave((cambio - 0.1) / 0.26)])
      else if (cambio > 0) (pega = (2 - cambio * 2) ** 1.9), (liso = [...pasa(hex(cerca[i].fondo), hex(c.fondo), suave((cambio - 0.5) / 0.07)), 1 - suave((cambio - 0.66) / 0.22)])
      G.pega = pega
      G.liso = liso
      o.lugar = { L: c.lugares[E.alta ? 'alta' : 'ancha'], pega, liso, viva: c.tex, u: sale < 1 ? 0 : cambio >= 0.5 ? u - 1 : u }
      E.gira = G.libre
      o.plano = entra > 0 ? [...hex(trabajos[0].color), suave((entra - 0.74) / 0.13)] : [...AZUL, 1 - suave(sale / 0.1)]
    } else if (y < s.trabajos.b + 0.02 * v) {
      // ── los trabajos: color plano, el nombre gigante atrás y la placa con su video enfrente ──
      G.zona = 'trabajos'
      const largo = (s.trabajos.b - s.trabajos.a) / ob, x = entre((y - s.trabajos.a) / largo, 0, ob - 0.0001), i = floor(x), u = x - i
      const antes = tr(s.sistemas.b + v * 0.58, s.trabajos.a)
      G.obra = i
      G.u = i === 0 && y < s.trabajos.a ? antes * 0.16 : i === 0 ? 0.16 + u * 0.84 : u
      o.sinCielo = o.sinAnillo = true
      o.vineta = 0
      o.brillo = 0.03 // contra una pared clara el resplandor se vuelve neblina
      // una luz de estudio, de arriba a la derecha y de frente
      o.sol = SOL_ESTUDIO
      const { W, H, V, alta } = E, f = E.portada().f, m = E.obras[0]
      const dos = !alta && !!m.placa // la página en grande y su celular; si no, el puro celular
      const d = dos ? max((m.placa.w * f) / (0.5 * W), (m.placa.h * f) / (0.51 * V)) : (m.cel.h * f) / ((alta ? 0.56 : 0.66) * V)
      const cy = E.medio + (alta ? -0.005 : 0.075) * V, px = f / d // px: lo que mide en pantalla una unidad
      o.camara = () => ({ lejos: d, rumbo: E.mira.x * 3, alza: E.mira.y * 2, rueda: 0, f, cx: 0, cy, mira: [0, -4, 0] })
      o.pared = E.obras[i].pared
      E.obras.forEach(({ placa: grande, cel, caja }, j) => {
        const placa = dos ? grande : null
        if (grande && !dos) grande.alfa = 0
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
        // solo, ocupa justo el lugar que hay entre el nombre y el texto
        const solo = !placa && caja
        cel.esc = placa ? 0.56 : solo ? min(1.15, (caja[1] - caja[0]) / (cel.h * px * 1.04)) : 1
        cel.pos = [x0 + l * (placa ? -1.35 * (1 - c) - q * 1.2 : mezcla(0.62, 0, c) - q * 0.78), -4 - (placa ? 0.17 : 0) - 0.4 * (1 - c) - 0.3 * q, (placa ? -0.045 : solo ? (0.5 * H + cy - (caja[0] + caja[1]) / 2) / px : 0) + mezcla(0.1, 0, c)]
        cel.R = deFrente(mezcla(l * 3.6, placa ? 0.2 : -0.24 * l, c) + (w - 0.4) * (placa ? -0.2 : 0.3 * l) - l * q * 1.1, 0.04 + sin(reloj * 0.8 + 1) * 0.014, mezcla(-0.4 * l, placa ? 0.05 : -0.035 * l, c) - l * q * 0.2)
        cel.luz = 1
      })
    } else if (y < s.giros.b + 0.42 * v) {
      // ── el ticket: tiene su propio lienzo, así que este descansa ──
      G.zona = 'giros'
      o.nada = true
      // primero se recorre el papel, luego la cámara se aleja, y al final se queda quieta para escribir
      G.baja = tr(s.trabajos.b - 0.05 * v, s.giros.a + 0.12 * v)
      G.aleja = vaiven(tr(s.giros.a + 0.02 * v, s.giros.a + 1.02 * v))
      // al irse, se apaga la luz del mostrador
      G.noche = tr(s.giros.b + 0.04 * v, s.giros.b + 0.42 * v)
      o.negro = G.noche > 0
      E.gira = G.libre
    } else if (y < s.pago.a + esq) {
      // ── ¿y después?: tres números de focos que se prenden uno por uno ──
      G.zona = 'luego'
      const u = tr(s.luego.a, s.luego.b)
      G.u = u
      // en compu salen los tres; en el teléfono la cámara va de uno al otro
      const a = vaiven((u - 0.20) / 0.20), b = vaiven((u - 0.60) / 0.20)
      G.van = E.alta ? a + b : 1
      G.prendidos = y < s.luego.a - 0.10 * v ? 0 : E.alta ? 1 + (u > 0.36) + (u > 0.76) : 1 + (u > 0.26) + (u > 0.54)
      G.luz = suave(tr(s.giros.b + 0.40 * v, s.luego.a - 0.12 * v))
      E.gira = G.libre
    } else if (y < s.contacto.a - 1.02 * v - esq) {
      // el papel tapa todo: la cámara descansa
      G.zona = 'pago'
      G.duerme = o.nada = o.negro = true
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
      o.camara = (c) => (w > 0 ? E.cae(polo(), E.logo(0.88, E.medio + (E.alta ? -0.03 : -0.045) * E.V), m, 1) : entrePosturas({ ...c, cx: c.cx + (E.alta ? 0 : 0.2 * E.W), cy: E.medio + 0.06 * E.V, alza: 18 }, polo(), q))
    }
    if (G.zona !== 'pago') G.duerme = false
    return o
  }
  return G
}
