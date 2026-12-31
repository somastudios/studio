// A dónde va la cámara conforme se baja. Se entra en una pantalla y se sale en la hoja de una libreta; se tira el café, la
// tinta llena la pantalla y ya es el azul de lo que da vueltas (qué es Soma). De ahí se sale en una taquería, se pasa por
// cinco lugares, la última pantalla resulta ser un ticket, prenden tres números, se abre la vitrina de los
// trabajos, se regresa al mostrador de la libreta, ya con el celular, y al final se sube tanto que el planeta y su anillo se
// vuelven el logo.
// Cada cosa tiene su parada (G.paradas): donde se detenga el dedo, la página se acomoda en algo completo.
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

export function creaGuion(E, { cerca, trabajos, papel }) {
  const P = E.P
  const en = (r) => P.findIndex((p) => p.ruta === r)
  const azul = en('fila/pantalla'), hueco = en('comandero/solicitudes')
  const giroDe = (i, a = 0) => a - (i / N) * VUELTA
  /** El giro que se busca, por el camino que quede más cerca de donde ya se va. */
  const cercano = (g, de) => g + Math.round((de - g) / VUELTA) * VUELTA
  const G = { cae: 0, pasa: 0, s: {}, v: 1, zona: 'portada', paso: -1, u: 0, obra: -1, libre: -0.44, hueco, ult: {} }

  G.mide = (v) => {
    G.v = v
    for (const e of document.querySelectorAll('main > section')) {
      const r = e.getBoundingClientRect(), a = r.top + scrollY
      G.s[e.id] = { a, alto: r.height, b: a + max(0, r.height - v) }
    }
    G.largoObra = 0.9 * v
  }

  // ── las posturas ──
  const polo = () => {
    const { W, V, alta } = E, f = E.portada().f
    // el anillo cabe completo, visto desde arriba: es el logo. En teléfono, en el hueco que queda entre el título y los botones
    const [a, b] = E.huecos?.cierre || [0.3 * V, 0.67 * V], r = alta ? min(0.34 * W, (b - a) / 2.4) : min(0.335 * V, 0.186 * W) // que ni toque el título ni se salga por la derecha
    return { lejos: (ANILLO * f) / r, rumbo: 0, alza: 90, rueda: 0, f, cx: alta ? 0 : 0.266 * W, cy: alta ? (a + b - E.H) / 2 : E.medio + 0.04 * V, mira: [0, 0, 0] }
  }
  /**
   * Las paradas, de arriba abajo: donde se detenga el dedo, la página se acomoda en una de ellas. Cada una es una
   * idea completa. El portafolio tiene las suyas.
   */
  const lista = () => {
    const { s, v } = G
    const n = cerca.length - 1, sobra = s.pago.alto - v, curva = (0.07 * E.W) / E.d
    // el papel: si no cabe en una pantalla, se para en su principio y en su final
    const pago = sobra < 0.42 * v ? [s.pago.a + sobra / 2] : [s.pago.a + curva * 1.1, s.pago.a + sobra - curva * 1.1]
    return [
      ['portada', 0], ['libreta', s.libreta.a], ['que', s.que.a], ['que', s.que.b],
      ...cerca.map((_, i) => [`lugar${i}`, s.sistemas.a + ((s.sistemas.b - s.sistemas.a) * i) / n]),
      ['giros', s.giros.a], ['giros', s.giros.b],
      ['luego', s.luego.a], ['hechos', s.hechos.a], ...pago.map((y) => ['pago', y]), ['otra', s.otra.a], ['contacto', s.contacto.a], ['pie', s.pie.a],
    ]
  }
  G.paradas = () => (G.modo ? [...trabajos, 0].map((_, i) => i * G.largoObra) : lista().map((q) => q[1]))
  /** De qué parada a qué parada se ve cada cosa: con eso se sabe qué fotos traer y cuáles soltar. */
  G.tramos = () => {
    const t = {}
    lista().forEach(([n], i) => (t[n] = [t[n]?.[0] ?? i, i]))
    return t
  }

  /** Lee el scroll y devuelve lo que hay que pintar. */
  G.va = (y, reloj) => (G.modo ? enObras(y, reloj) : enCamino(y, reloj))

  let desde = 0
  const enCamino = (y, reloj) => {
    const antes = G.zona
    const v = G.v, s = G.s, tr = (a, b) => entre((y - a) / (b - a))
    const o = { cielo: 1, luz: 1 }
    const esq = (0.075 * E.W) / E.d // lo que miden las esquinas redondas del papel
    const parejo = (k) => ((o.vineta = 0.42 * (1 - k)), (o.brillo = 0.12 * (1 - 0.8 * k)))
    E.obras.forEach((q) => ((q.cel.alfa = 0), q.placa && (q.placa.alfa = 0)))
    G.obra = G.paso = G.idea = -1
    G.duerme = false
    if (y < s.libreta.a - 0.52 * v) {
      // ── la portada, y el clavado a una pantalla que es del color del papel ──
      G.zona = 'portada'
      o.canto = 1
      const d = tr(0.04 * v, s.libreta.a - 0.52 * v)
      G.k = d
      E.gira = mezcla(G.libre, cercano(giroDe(azul), G.libre - 0.6), vaiven(d * 1.18))
      if (d > 0) {
        o.placas = () => {
          const p = P[azul]
          p.liso = papel()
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
      o.plano = [...papel(), suave((d - 0.84) / 0.12)]
    } else if (y < s.que.a - 0.05 * v) {
      // ── la libreta: lo que parecía pantalla era la hoja. Se tira el café, y al seguir la tinta se riega hasta llenar todo ──
      G.zona = 'libreta'
      const sale = tr(s.libreta.a - 0.52 * v, s.libreta.a - 0.03 * v), r = tr(s.libreta.a + 0.04 * v, s.que.a - 0.07 * v)
      G.sale = sale
      G.riega = r
      if (r > 0.5) G.idea = 1 // las palabras se despegan de la hoja antes de que acabe de llenarse
      o.lugar = { L: E.libreta.libreta[E.alta ? 'alta' : 'ancha'], pega: 1 - vaiven(sale), liso: [...papel(), 1 - suave((sale - 0.16) / 0.34)], u: 0.3, pantalla: 0, riega: r > 0 ? 0.02 + 0.98 * r ** 1.15 : 0, tinta: AZUL }
      E.gira = G.libre
    } else if (y < s.que.b + 0.08 * v) {
      // ── qué es Soma: primero da vueltas, luego se acomoda ──
      G.zona = 'que'
      G.idea = y < mezcla(s.que.a, s.que.b, 0.5) ? 1 : 2
      o.nada = true // el azul lo pone la página: así lo que da vueltas pasa por atrás del cerebro
      E.gira = G.libre
    } else if (y < s.sistemas.b + 0.76 * v) {
      // ── los sistemas, cada uno en su lugar ──
      // Se entra en la pantalla de un celular y se sale por la de otro: en medio todo es del color de la pantalla.
      G.zona = 'sistemas'
      const n = cerca.length, x = entre(((y - s.sistemas.a) / (s.sistemas.b - s.sistemas.a)) * (n - 1), 0, n - 1), i = min(n - 1, floor(x + 1e-4)), u = max(0, x - i)
      const sale = tr(s.que.b + 0.08 * v, s.sistemas.a - 0.04 * v)
      const entra = tr(s.sistemas.b + 0.2 * v, s.sistemas.b + 0.76 * v)
      const cambio = i < n - 1 ? entre((u - 0.2) / 0.74) : 0, ya = cambio >= 0.5 ? i + 1 : i
      G.cambio = cambio
      G.sale = sale
      G.entra = entra
      G.paso = ya
      G.activo = y > s.sistemas.b + 0.05 * v ? -1 : u < 0.05 ? i : u > 0.9 ? i + 1 : -1 // de cuál se está leyendo: la frase se quita antes de que el celular se mueva
      const tono = (q) => (q.apagado ? [0.016, 0.018, 0.024] : hex(q.fondo)) // de qué color está su pantalla ahorita
      const c = cerca[ya], pasa = (a, b, k) => a.map((q, j) => mezcla(q, b[j], k))
      let pega = 0, liso = [0, 0, 0, 0]
      if (sale < 1) (pega = 1 - vaiven(sale)), (liso = [...AZUL, 1 - suave((sale - 0.52) / 0.2)])
      else if (entra > 0) (pega = vaiven(entra)), (liso = [...AMARILLO, suave((entra - 0.12) / 0.4)])
      else if (cambio > 0 && ya === i) (pega = (cambio * 2) ** 1.9), (liso = [...tono(c), suave((cambio - 0.1) / 0.26)])
      else if (cambio > 0) (pega = (2 - cambio * 2) ** 1.9), (liso = [...pasa(tono(cerca[i]), tono(c), suave((cambio - 0.5) / 0.07)), 1 - suave((cambio - 0.66) / 0.22)])
      G.pega = pega
      G.liso = liso
      o.lugar = { L: c.lugares[E.alta ? 'alta' : 'ancha'], pega, liso, viva: c.tex, u: sale < 1 ? 0.3 : 0.3 + x - ya }
      E.gira = G.libre
      o.plano = entra > 0 ? [...AMARILLO, suave((entra - 0.8) / 0.16)] : [...AZUL, 1 - suave(sale / 0.1)]
    } else if (y < s.giros.b + 0.03 * v) {
      // ── el ticket: tiene su propio lienzo, así que este descansa ──
      // La última pantalla era un muro de letras; se recorre solo, y al seguir la cámara se aleja y es un ticket.
      G.zona = 'giros'
      o.nada = true
      G.nace = tr(s.sistemas.b + 0.76 * v, s.giros.a - 0.03 * v)
      // el papel avanza solo, renglón por renglón (ticket.js)
      if (antes !== 'giros') desde = reloj
      G.hace = reloj - desde
      G.aleja = vaiven(tr(s.giros.a + 0.05 * v, s.giros.b - 0.03 * v))
      E.gira = G.libre
    } else if (y < s.pago.a + esq) {
      // ── cómo se hace: el ticket se corta y cae, la cámara baja con él y donde aterriza está el 1. Prenden uno por uno ──
      // ── y de ahí a la vitrina se pasa de lado (en teléfono, para abajo): la luz del 3 se va al primer hueco y lo prende ──
      const pasa = tr(s.luego.b + 0.2 * v, s.hechos.a - 0.02 * v)
      G.zona = pasa < 0.5 ? 'luego' : 'hechos'
      G.cae = vaiven(tr(s.giros.b + 0.03 * v, s.luego.a - 0.03 * v))
      G.pasa = vaiven(pasa)
      G.prenden = G.zona === 'luego' ? y > s.luego.a - 0.08 * v && y < s.luego.b + 0.015 * v : true
      E.gira = G.libre
    } else if (y < s.otra.a - v - esq) {
      // el papel tapa todo: la cámara descansa
      G.zona = 'pago'
      G.duerme = o.nada = o.negro = true
    } else if (y < s.contacto.a - 0.4 * v) {
      // ── otro café: el mismo mostrador, con el celular donde estaba la libreta. No pasa nada, y la cámara se mete en él ──
      G.zona = 'otra'
      const mete = tr(s.otra.a + 0.26 * v, s.contacto.a - 0.4 * v) // primero se va la frase
      G.mete = mete
      o.lugar = { L: E.libreta.cel[E.alta ? 'alta' : 'ancha'], pega: vaiven(mete) ** 1.2, liso: [...AZUL, suave((mete - 0.36) / 0.34)], u: 0.3, pantalla: 0 }
      o.plano = [...AZUL, suave((mete - 0.84) / 0.14)]
      E.gira = G.libre
    } else {
      // ── de regreso al logo ──
      G.zona = 'contacto'
      // La pantalla azul por la que se entró es la de un celular del anillo: se sale de él, y la cámara sube hasta verlos a todos
      const k = tr(s.contacto.a - 0.4 * v, s.contacto.a - 0.02 * v), q = 1 - (1 - k) ** 2.2
      G.k = k
      if (k < 0.2) o.plano = [...AZUL, 1 - suave(k / 0.12)]
      if (k < 0.5) parejo(1 - suave((k - 0.08) / 0.3))
      E.gira = mezcla(cercano(giroDe(azul), G.libre), G.libre, suave((k - 0.2) / 0.8))
      o.placas = () => {
        P.forEach((p) => (p.R = deFrente(p.a, -(PI / 2) * suave((q - 0.06) / 0.8))))
        if (k < 0.6) (P[azul].liso = AZUL), (P[azul].lisa = 1 - suave((k - 0.12) / 0.26))
      }
      // y si se sigue bajando, sube todavía más: el planeta con su anillo es la O, y aparece SOMA completo
      const w = tr(s.contacto.b + 0.05 * v, s.pie.a - 0.04 * v), m = vaiven(w)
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
        o.letras = { alfa: suave((w - 0.12) / 0.3), claro: 1, barre: mezcla(-16, 34, (reloj * 0.13) % 1) }
      }
      o.camara = (c) => (w > 0 ? E.cae(polo(), E.logo(0.88, E.medio + (E.alta ? -0.03 : -0.045) * E.V), m, 1) : entrePosturas(E.adentro(P[azul], P[azul].a, c.f), polo(), q))
    }
    return o
  }

  // ── el portafolio: color plano, el nombre gigante atrás y la placa con su video enfrente ──
  G.modo = false
  G.largoObra = 1
  /** `G.llega`: de 0 a 1, cuánto lleva de entrar el primero (al abrir, no hay scroll que lo traiga). */
  G.llega = 1
  const enObras = (y, reloj) => {
    const o = { cielo: 1, luz: 1 }, ob = trabajos.length
    // en su parada cada trabajo va en 0.45: ya acabó de llegar y todavía no se va
    // recién abierto no hay de dónde venir: el que toca entra solo, sin que se asome el de antes
    const va = min(y / G.largoObra, ob), i = G.llega < 1 ? Math.round(va) : floor(va + 0.45), u = va - i + 0.45 - (1 - G.llega) * 0.62
    G.zona = 'trabajos'
    G.paso = -1
    G.duerme = false
    G.obra = i // el último no es un trabajo: es la lista de todos
    G.u = u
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
    o.pared = E.obras[min(i, ob - 1)].pared
    E.obras.forEach(({ placa: grande, cel, caja }, j) => {
      const placa = dos ? grande : null
      if (grande && !dos) grande.alfa = 0
      // cada una entra de canto, se planta de frente meciéndose y se va cuando la otra ya viene
      const z = j - i, w = j === i ? u : j === i + 1 ? u - 1 : -1, l = j % 2 ? -1 : 1, si = z >= 0 && z < 2 && w > -0.2 ? 1 : 0
      const e = frena((w + 0.2) / 0.56, 2.6), q = entre((w - 0.72) / 0.28) ** 1.7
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
    return o
  }
  return G
}
