import Trazo from '../core/trazo-vivo.js'

// El hilo que viaja con la visita. La madeja de «Lo que suele pasar» no se queda en su lámina:
// al avanzar se queda acompañando en el pie, del tamaño de lo que el cliente marcó, y se va
// desenredando con cada solución que le interesa.
//
// A su lado se van formando las piezas. Cada solución que acepta es un aro, y debajo cuelga
// un renglón por cada problema que resuelve. Si acepta la misma pieza para otro problema no
// nace otro aro: el hilo nuevo se amarra al que ya estaba. Así se ve, sin leer nada, que
// contar más problemas no es comprar más cosas.
//
// Reacciona a lo que pasa en el diagnóstico:
//   jalon()      contestó una pregunta: el punto le da un jalón y la madeja se aprieta
//   latigazo()   pidió otra opción: la madeja se sacude y se esponja
//   actualiza()  vuelve a contar; si hay una solución más, un hilo sale y se vuelve pieza
//
// Es un <svg class="tv"> fijo dentro del pie de la presentación (viewBox 0 0 104 44). El pie se
// mezcla con el fondo por diferencia (blanco sobre negro, negro sobre papel), así que la línea
// va en blanco.

const { D, T, G, monta, madeja, circulo, tramo, mezcla, suave, frena, rebota, salto, golpe, pon, traza, ve, forma, agita } = Trazo

const ahora = () => performance.now() / 1000
const C = [22, 22]
const MAXP = 5 // piezas que caben
const MAXR = 3 // renglones por pieza
const radio = (p) => (p <= 0 ? 5 : 7.5 + 2 * Math.min(p, 6))
const aroEn = (i) => [50 + i * 12.4, 12]
const renglon = (i, j) => {
  const [x] = aroEn(i)
  const y = 23 + j * 6
  return Array.from({ length: 5 }, (_, k) => [x - 4.4 + k * 2.2, y])
}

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

  /** Las piezas, en el orden en que se eligieron: [{ sol, n }] con cuántos problemas resuelve cada una. */
  const cuenta = () => {
    const total = E.datos.marcados.length
    const P = []
    let res = 0
    for (const h of E.hallazgos()) {
      if (!E.datos.marcados.includes(h.problema_id)) continue
      const sol = h.elegida || (h.rutas || []).find((r) => r.reaccion === 'interesa')?.sol
      if (!sol) continue
      res++
      const p = P.find((x) => x.sol === sol)
      p ? p.n++ : P.push({ sol, n: 1 })
    }
    return { total, res: Math.min(res, total), P }
  }
  let { total, res, P } = cuenta()
  let pendDe = total - res // de cuántos pendientes viene, para encogerse con calma
  let tk = -9 // cuándo pasó lo último
  let que = '' // 'jalon' | 'latigazo' | 'pieza' | 'amarra' | 'crece'
  let cual = [0, 0] // a qué pieza y a qué renglón va el hilo que acaba de salir
  let visible = false
  let tv = -9

  const pinta = () => {
    // cuando una misma pieza resuelve varios problemas, se dice: contar más no es comprar más
    rotulo.textContent = !total ? '' : P.length > 0 && P.length < res ? `${res} de ${total} con solución, con ${P.length} ${P.length === 1 ? 'pieza' : 'piezas'}` : `${res} de ${total} con solución`
    caja.classList.toggle('es-vacio', !total)
  }
  pinta()

  monta(svg, {
    dur: Infinity,
    cartel: 1,
    svg: () =>
      T(D(madeja(C[0], C[1], 12, 1, 0, 70)), { cls: 'ln fino', n: 'lio' }) +
      Array.from(
        { length: MAXP },
        (_, i) =>
          G('p' + i, T(D(circulo(0, 0, 4.2, 10)), { cls: 'ln fino tz', amp: 0.25, n: 'a' + i })) +
          Array.from({ length: MAXR }, (_, j) => T(D(renglon(i, j), false), { cls: 'ln fino tz', amp: 0.2, n: `r${i}${j}` })).join(''),
      ).join('') +
      T(D(renglon(0, 0), false), { cls: 'ln fino', amp: 0.6, n: 'vuela' }),
    paso(q, t) {
      const k = t - tk
      const pend = total - res
      const nv = mezcla(pendDe, pend, rebota(tramo(k, 0.2, 0.8)))
      const jal = que === 'jalon' ? salto(tramo(k, 0, 0.45)) : 0
      const lat = que === 'latigazo' ? golpe(k, 0, 0.6) : 0
      const nace = que === 'pieza' || que === 'amarra'
      const entra = rebota(tramo(t - tv, 0, 0.5)) // aparece con un rebote cuando entra a escena
      const R = radio(nv) * (1 - 0.18 * jal + 0.22 * lat) * (visible ? Math.max(0, entra) : 0)
      forma(q('lio'), madeja(C[0] + 1.6 * lat * Math.sin(k * 60), C[1], Math.max(0.4, R), Math.min(1, 0.35 + 0.16 * nv) * (pend > 0 ? 1 : 0), t * (0.7 + 2.4 * jal + 3 * lat), 70))
      agita(q('lio'), 1 + 1.6 * jal + 2 * lat)

      // las piezas y sus renglones; lo último que llegó se dibuja al llegar el hilo
      for (let i = 0; i < MAXP; i++) {
        const [x, y] = aroEn(i)
        const hay = i < P.length
        const nueva = que === 'pieza' && i === cual[0]
        const toca = nace && i === cual[0]
        // el aro se cierra cuando el hilo llega; si ya estaba, late al amarrarse el nuevo
        const s = 1 + (toca ? 0.4 * golpe(k, 0.5, 0.35) : 0)
        pon(q('p' + i), { x, y, sx: s })
        traza(q('a' + i), !hay ? 0 : nueva ? suave(tramo(k, 0.42, 0.8)) : 1)
        for (let j = 0; j < MAXR; j++) {
          const esta = hay && j < Math.min(MAXR, P[i].n)
          const recien = toca && j === cual[1]
          traza(q(`r${i}${j}`), !esta ? 0 : recien ? suave(tramo(k, 0.55, 0.85)) : 1)
        }
      }
      // el hilo que sale de la madeja: ondea, se endereza y llega a su pieza
      if (nace && k < 0.6 && cual[0] < MAXP) {
        const fin = renglon(cual[0], Math.min(cual[1], MAXR - 1))
        const p = frena(tramo(k, 0, 0.6))
        forma(
          q('vuela'),
          fin.map(([x, y], i) => {
            const f = i / (fin.length - 1)
            return [mezcla(C[0] + 6 + 14 * f, x, p), mezcla(C[1] + 5 * Math.sin(f * 9 + k * 30), y, p) - 7 * salto(p) * (1 - f * 0.4)]
          }),
        )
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
    /** El pie se pinta por diferencia con el fondo; se guarda el tema por si un estilo lo necesita. */
    tema(t) {
      caja.dataset.tema = t || 'paper'
    },
    jalon: () => evento('jalon'),
    latigazo: () => evento('latigazo'),
    /** Vuelve a contar. Si hay una solución más, el hilo sale y se vuelve pieza o se amarra a una. */
    actualiza() {
      const antes = { total, res, P }
      pendDe = total - res
      ;({ total, res, P } = cuenta())
      if (res > antes.res) {
        // ¿nació una pieza, o el problema nuevo se resolvió con una que ya estaba?
        const i = P.findIndex((p) => (antes.P.find((x) => x.sol === p.sol)?.n || 0) < p.n)
        const nueva = i >= 0 && !antes.P.some((x) => x.sol === P[i].sol)
        cual = [Math.max(0, i), i >= 0 ? P[i].n - 1 : 0]
        evento(nueva ? 'pieza' : 'amarra')
      } else if (total !== antes.total || res !== antes.res) evento('crece')
      pinta()
    },
    destruir() {
      caja.remove()
    },
  }
}
