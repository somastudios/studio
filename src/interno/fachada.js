import Trazo from '../core/trazo-vivo.js'
import { alguien, aMedias, brazo, cara, deCalle, dePie, entre, gato, L, manco, mueveGato, parado, raya, VA, vive } from '../visita1/local-piezas.js'
import { brazoA, brazosDe, deSoma, losDeSoma, suelto } from '../visita1/calle-gente.js'
import { MURO, capas, creaCalle, deMandil, porLaPuerta, quienAyuda } from '../visita1/calle.js'
import { anchoRotulo } from '../visita1/local.js'

// La fachada del negocio al que van, antes de tocar la puerta: es la misma calle que verá el
// dueño en la presentación. El rótulo se pinta con lo que se va escribiendo, el toldo y quien
// atiende adentro cambian con el giro, y en la banqueta esperan los que van.
// También es el dibujo de la pantalla de entrar, con el rótulo de Soma.

const { P, T, G, tramo, mezcla, suave, golpe, campana, pon } = Trazo
const PASO = 150 // qué tan rápido caminan, en unidades por segundo

/** De noche la calle es de tinta: a esa hora también se prende el local. */
export const deNoche = (h = new Date().getHours()) => h >= 19 || h < 6

/** La caja donde va la fachada; adentro, lo que se le pasa a `montaFachada`. */
export const cajaFachada = () => `<div class="ps-vista" data-theme="${deNoche() ? 'ink' : 'paper'}" aria-hidden="true"><div class="lamina"><div class="tv cine s0-intro cl-escena ${deNoche() ? 'de-noche' : ''}"></div></div></div>`

/**
 * Monta la fachada en un <div> vacío. `gente` son todos los que podrían ir: [{ id }].
 * Devuelve `pon({ giro, familia, icono, negocio })`, `van(ids)`, `listo(si)`, `voltea(si)` y `quita()`.
 */
export function montaFachada(cont, { gente = [], reducido = false } = {}) {
  let d = { giro: 'general', familia: 'otro', icono: '', negocio: '' }
  let calle = null
  let q = null
  let conMandil = false
  let deEspaldas = false
  let cambio = -9 // cuándo cambió el rótulo
  let aviso = -9 // cuándo quedó todo listo
  let antes = 0
  let ahora = 0
  const todos = gente.slice(0, 2).map((x, k) => ({ id: x.id, k: 'AB'[k], como: losDeSoma([x])[0], va: false, x: null, f: 0, anda: 0, lado: -1 }))

  function dibuja() {
    const C = capas(d)
    const ayuda = quienAyuda(d.giro)
    return (
      C.cielo + C.nube + C.lejos + C.vecinos + C.dentro +
      `<svg class="s0i-capa s0i-viva" data-n="dentro2" data-fija><g data-z>${porLaPuerta(
        alguien('h', conMandil ? parado(ayuda) : deCalle(ayuda), 0.42) + brazo('hi') +
          G('cosa', conMandil ? T(P.circ(0, 0, 7.4, 12), { cls: 'ln papel', amp: 0.2 }) + T(P.circ(0, 0, 4.4, 9), { cls: 'ln fino tintero', amp: 0.15 }) : T(P.rect(-6.5, -9, 13, 18, 1.6), { cls: 'ln papel', amp: 0.2 }) + raya([L(-3.4, -4.6, 3.4, -4.6, 2), L(-3.4, 0, 3.4, 0, 2)], 'ln fino tintero')) +
          brazo('hd'),
      )}</g></svg>` +
      C.fachada + C.rotulo + C.calle + C.bandera +
      `<svg class="s0i-capa s0i-viva" data-n="visitas" data-fija><g data-z>${[...todos]
        .reverse()
        .map(
          (p) =>
            deSoma(p.k, p.como) +
            (p.k === 'B' ? G('tableta', T(P.rect(-10, -13.5, 20, 27, 2.6), { cls: 'ln papel', amp: 0.2 }) + T(P.circ(0, 0, 3.1, 10), { cls: 'azul', amp: 0.12 })) : '') +
            brazosDe(p.k + 'd', p.como) + brazosDe(p.k + 'i', p.como),
        )
        .join('')}</g></svg>` +
      `<svg class="s0i-capa s0i-viva cl-frente" data-n="gatos" data-fija><g data-z>${gato('gt')}</g></svg>`
    )
  }

  /** Quien atiende sigue en lo suyo, y cuando ve que ya están listos, contesta. */
  function pintaAdentro(t) {
    const ve = Math.max(entre(t, cambio + 0.2, cambio + 0.45, cambio + 1.5, cambio + 1.8), entre(t % 9, 4, 4.3, 5.6, 6))
    const de = dePie(q, 'h', { x: -62, piso: -1, s: 0.42, r: 1.4 * Math.sin(t * 1.3) }, { ...vive(t, 2), gira: mezcla(4, -2, ve), mira: [mezcla(0.4, 3.2, ve), mezcla(2.6, 0, ve)], ...cara({ g: 0.3 + 0.55 * ve }) })
    const cosa = [de.x - 3, -57]
    pon(q('cosa'), { x: cosa[0], y: cosa[1], r: -8 + 4 * Math.sin(t * 2) })
    brazoA(q, 'hi', de, -1, [cosa[0] - 7, cosa[1] + 3])
    brazoA(q, 'hd', de, 1, [cosa[0] + 3 + 3.2 * Math.cos(t * 7), cosa[1] + 3.2 * Math.sin(t * 7)])
  }

  /** Cada quien camina a su lugar, se para a ver el rótulo y espera. */
  function pintaQuien(p, t, dt) {
    const fuera = calle.ancho / 2 / calle.z1 + 46
    const van = todos.filter((x) => x.va)
    const meta = p.va ? (van.length > 1 ? [36, 82] : [48])[van.indexOf(p)] : fuera
    if (p.x === null) p.x = reducido ? meta : fuera
    const falta = meta - p.x
    const v = Math.sign(falta) * Math.min(PASO, 4.4 * Math.abs(falta) + 8)
    const avanza = reducido || Math.abs(falta) < 0.4 ? falta : v * dt
    p.x += avanza
    p.f += Math.abs(avanza) / 9.6
    p.anda = suave(tramo(Math.abs(falta), 1, 22))
    p.lado = falta > 3 || (deEspaldas && p.anda < 0.1) ? 1 : -1
    const i = p.k === 'A' ? 0 : 1
    const arriba = deEspaldas ? 0 : entre(t, cambio + 0.08 + 0.1 * i, cambio + 0.3 + 0.1 * i, cambio + 1.5, cambio + 1.8)
    const si = entre(t, aviso + 0.15, aviso + 0.4, aviso + 1.9, aviso + 2.2)
    const alOtro = van.length > 1 ? entre((t + i * 0.4) % 8, 3, 3.3, 5, 5.4) : 0
    const de = dePie(
      q,
      p.k,
      { x: p.x, piso: 8 - i, s: 0.43, lado: p.lado, r: -3 * p.anda + 1.2 * Math.sin(t * 1.1 + i * 2), sube: 2.2 * Math.abs(Math.sin(p.f)) * p.anda + 5 * campana(t, aviso + 0.3, 0.16), f: p.f, a: p.anda, o: p.va || p.x < fuera - 2 ? 1 : 0 },
      {
        ...vive(t, i + 1),
        gira: 2 * Math.sin(p.f) * p.anda - 4 * arriba,
        mira: [mezcla(mezcla(0.6, 2.6, arriba), i ? 3.2 : -3.2, alOtro * (1 - arriba)), -3.5 * arriba],
        ...cara({ g: 0.55 + 0.35 * Math.max(arriba, si), abre: 0.22 * arriba }),
        feliz: si,
      },
    )
    const b = 7 * Math.sin(p.f) * p.anda
    const arribaVa = [de.x - 17, -72]
    // uno trae la tableta contra el pecho; el que tiene la mano libre dice que ya
    if (i) {
      const tab = [de.x + 5, -61 + 0.7 * Math.sin(t * 2.2)]
      pon(q('tableta'), { x: tab[0], y: tab[1], r: 7 + de.r * 0.5, o: de.o })
      brazoA(q, p.k + 'd', de, 1, [tab[0] + 5, tab[1] + 11])
    } else brazoA(q, p.k + 'd', de, 1, [suelto(de, 1)[0] - b, suelto(de, 1)[1]])
    const s = suelto(de, -1)
    brazoA(q, p.k + 'i', de, -1, [mezcla(s[0] + b, arribaVa[0], si), mezcla(s[1], arribaVa[1], si)], { ...aMedias(VA, si), r: -8 * si })
  }

  function paso(_q, s) {
    if (!calle?.q) return
    q = calle.q
    ahora = s
    const dt = Math.min(0.05, Math.max(0, s - antes))
    antes = s
    calle.camara(q, s, 1)
    // recién pintado, el rótulo rebota en su lugar
    const k = Math.min(0.84, (MURO * 2 - 16) / anchoRotulo(d.negocio)) * (1 + (reducido ? 0 : 0.07 * Math.exp(-6 * (s - cambio)) * Math.cos((s - cambio) * 24)))
    pon(q('rot'), { x: -300 * k, y: -186 + 53 * k, sx: k })
    pintaAdentro(s)
    for (const p of todos) pintaQuien(p, s, dt)
    mueveGato(q, s, { n: 'gt', x: -106, y: 11, s: 0.92, susto: 0.8 * golpe(s, cambio, 0.6), voltea: suave(tramo(s, 0.8, 1.6)) })
  }

  function monta() {
    conMandil = deMandil(d.familia)
    cont.innerHTML = ''
    calle = creaCalle(cont, {
      negocio: d.negocio,
      cuadro: (vertical) => (vertical ? [262, 318, 20] : [252, 240, 24]),
      donde: (W, H) => ({ x: W / 2, y0: 6, y1: H, w: W }),
      dibuja,
      paso,
      alMontar: (qq) => ['h', ...todos.map((p) => p.k)].forEach((n) => manco(qq, n)),
    })
    calle.encuadra()
  }

  const mide = new ResizeObserver(() => calle?.encuadra())
  mide.observe(cont)

  return {
    pon(x) {
      if (calle && Object.keys(x).every((k) => x[k] === d[k])) return
      d = { ...d, ...x }
      // cada calle nueva empieza su reloj en cero: lo que pasó antes se cuenta desde ahí
      cambio = calle ? 0 : -9
      aviso -= ahora
      antes = ahora = 0
      monta()
    },
    van(ids) {
      todos.forEach((p) => (p.va = ids.includes(p.id)))
    },
    listo(si) {
      aviso = si ? ahora : -9
    },
    voltea: (si) => (deEspaldas = si),
    quita: () => mide.disconnect(),
  }
}
