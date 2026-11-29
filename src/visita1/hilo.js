import Trazo from '../core/trazo-vivo.js'

// El hilo que viaja con la visita. La madeja de «Lo que suele pasar» no se queda en su lámina:
// al avanzar se queda acompañando en el pie, del tamaño de lo que el cliente marcó, y se va
// desenredando con cada solución que le interesa. A su lado se apilan los renglones ya
// resueltos, que son los que al final llegan a la ficha.
//
// Reacciona a lo que pasa en el diagnóstico:
//   jalon()      contestó una pregunta: el punto le da un jalón y la madeja se aprieta
//   latigazo()   la ruta no le convenció: la madeja se sacude y se esponja
//   actualiza()  vuelve a contar; si hay una solución más, un hilo sale derecho a la pila
//
// Es un <svg class="tv"> fijo dentro del pie de la presentación (viewBox 0 0 104 44). El pie se
// mezcla con el fondo por diferencia (blanco sobre negro, negro sobre papel), así que la línea
// va en blanco y el rojo cambia según el tema de la lámina: `tema('paper' | 'ink')`.

const { D, T, G, monta, madeja, tramo, mezcla, suave, frena, rebota, salto, golpe, pon, traza, ve, forma, agita } = Trazo

const ahora = () => performance.now() / 1000
const C = [24, 22]
const PILA = 6
const tramito = (x0, x1, y, n = 6) => Array.from({ length: n }, (_, i) => [mezcla(x0, x1, i / (n - 1)), y])
const radio = (p) => (p <= 0 ? 5 : 7.5 + 2 * Math.min(p, 6))

/** Monta el acompañante en el pie. Devuelve { muestra(si), jalon(), latigazo(), actualiza(), destruir() }. */
export function montarHilo(E) {
  const pie = document.querySelector('.hud-bottom .hud-count')
  if (!pie) return null
  const caja = document.createElement('div')
  caja.className = 'hilo-c'
  caja.innerHTML = '<svg class="tv" viewBox="0 0 104 44" aria-hidden="true"></svg><span class="t-label hilo-n" aria-live="polite"></span>'
  pie.after(caja)
  const svg = caja.querySelector('svg')
  const rotulo = caja.querySelector('.hilo-n')

  const cuenta = () => {
    const total = E.datos.marcados.length
    const res = E.hallazgos().filter((h) => E.datos.marcados.includes(h.problema_id) && (h.rutas || []).some((r) => r.reaccion === 'interesa')).length
    return { total, res: Math.min(res, total) }
  }
  let { total, res } = cuenta()
  let pendDe = total - res // de cuántos pendientes viene, para encogerse con calma
  let tk = -9 // cuándo pasó lo último
  let que = '' // 'jalon' | 'latigazo' | 'resuelve' | 'crece'
  let visible = false
  let tv = -9

  const pinta = () => {
    const piezas = E.piezas?.() || 0
    // cuando una misma pieza resuelve varios problemas, se dice: contar más no es comprar más
    rotulo.textContent = !total ? '' : piezas > 0 && piezas < res ? `${res} de ${total} con solución, con ${piezas} ${piezas === 1 ? 'pieza' : 'piezas'}` : `${res} de ${total} con solución`
    caja.classList.toggle('es-vacio', !total)
  }
  pinta()

  monta(svg, {
    dur: Infinity,
    cartel: 1,
    svg: () =>
      T(D(madeja(C[0], C[1], 12, 1, 0, 70)), { cls: 'ln fino', n: 'lio' }) +
      T(D(madeja(C[0], C[1], 12, 1, 0, 70)), { cls: 'ln fino tz', n: 'rojo' }) +
      Array.from({ length: PILA }, (_, i) => T(D(tramito(56, 96 - (i % 3) * 8, 8 + i * 5.6), false), { cls: 'ln fino tz', amp: 0.3, n: 'r' + i })).join('') +
      T(D(tramito(40, 60, 22, 8), false), { cls: 'ln fino', amp: 0.6, n: 'vuela' }),
    paso(q, t) {
      const k = t - tk
      const pend = total - res
      const nv = mezcla(pendDe, pend, rebota(tramo(k, 0.2, 0.8)))
      const jal = que === 'jalon' ? salto(tramo(k, 0, 0.45)) : 0
      const lat = que === 'latigazo' ? golpe(k, 0, 0.6) : 0
      const sale = que === 'resuelve' ? tramo(k, 0, 0.6) : 1
      const entra = rebota(tramo(t - tv, 0, 0.5)) // aparece con un rebote cuando entra a escena
      const R = radio(nv) * (1 - 0.18 * jal + 0.22 * lat) * (visible ? Math.max(0, entra) : 0)
      const pts = madeja(C[0] + 1.6 * lat * Math.sin(k * 60), C[1], Math.max(0.4, R), Math.min(1, 0.35 + 0.16 * nv) * (pend > 0 ? 1 : 0), t * (0.7 + 2.4 * jal + 3 * lat), 70)
      forma(q('lio'), pts)
      agita(q('lio'), 1 + 1.6 * jal + 2 * lat)
      // el hilo del problema que se está viendo, en rojo
      forma(q('rojo'), pts)
      traza(q('rojo'), 0.24)
      ve(q('rojo'), pend > 0 && visible ? 0.9 : 0)
      // los renglones resueltos; el último llega volando desde la madeja
      for (let i = 0; i < PILA; i++) traza(q('r' + i), i < res - 1 || (i === res - 1 && sale >= 1) ? 1 : 0)
      const destino = res - 1
      if (que === 'resuelve' && sale < 1 && destino >= 0 && destino < PILA) {
        const y1 = 8 + destino * 5.6
        const x1 = 96 - (destino % 3) * 8
        const p = frena(sale)
        forma(q('vuela'), Array.from({ length: 8 }, (_, i) => {
          const f = i / 7
          return [mezcla(C[0] + 6 + 50 * p * 0.6, mezcla(56, x1, f), p) + (1 - p) * 20 * f, mezcla(C[1] + 5 * Math.sin(f * 9 + k * 30) * (1 - p), y1, p)]
        }))
        ve(q('vuela'), 1)
      } else ve(q('vuela'), 0)
    },
  })

  const evento = (tipo) => {
    que = tipo
    tk = ahora()
  }
  return {
    /** Sale o se guarda, según la lámina. */
    muestra(si) {
      if (si === visible) return
      visible = si
      tv = ahora()
      caja.classList.toggle('es-visible', si)
    },
    /** El pie se pinta por diferencia con el fondo: el rojo se ajusta al tema de la lámina. */
    tema(t) {
      caja.dataset.tema = t || 'paper'
    },
    jalon: () => evento('jalon'),
    latigazo: () => evento('latigazo'),
    /** Vuelve a contar. Si hay una solución más, el hilo sale derecho a la pila. */
    actualiza() {
      const antes = { total, res }
      pendDe = total - res
      ;({ total, res } = cuenta())
      if (res > antes.res) evento('resuelve')
      else if (total !== antes.total || res !== antes.res) evento('crece')
      pinta()
    },
    destruir() {
      caja.remove()
    },
  }
}
