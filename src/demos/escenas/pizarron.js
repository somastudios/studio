import { esc, dinero } from '../kit.js'
import { sonido } from '../../core/sonido.js'
import { insumosDe, meseros } from '../piso.js'
import { tablado, telefono, vibra } from './escena.js'

// Lo que se acabó: el pizarrón con su carta y tres frascos con lo que se puede acabar. Se toca uno,
// se vacía, y lo que lo lleva se tacha solo en la carta y en el celular de quien atiende.

const COLOR = [
  [/aguacate|cilantro|lechuga|nopal|lim[oó]n|pepino|chile|espinaca|menta|hierba|albahaca|verde/i, [0.5, 0.66, 0.2]],
  [/jitomate|tomate|salsa|fresa|jamaica|sand[ií]a|granada|roja/i, [0.92, 0.22, 0.12]],
  [/arrachera|res\b|carne|bistec|chorizo|cerdo|puerco|pastor|jam[oó]n|tocino|costilla|at[uú]n/i, [0.78, 0.29, 0.2]],
  [/camar[oó]n|salm[oó]n|marisco|pulpo|pescado/i, [1, 0.6, 0.42]],
  [/caf[eé]|chocolate|mole|frijol|cacao|ron\b/i, [0.36, 0.19, 0.1]],
  [/cerveza|tequila|whisk|mezcal|miel|aceite|naranja|mango/i, [1, 0.62, 0.14]],
  [/vodka|ginebra|agua|hielo|refresco/i, [0.86, 0.95, 1]],
  [/tortilla|pan\b|papa|totopo|harina|ma[ií]z|masa/i, [1, 0.8, 0.45]],
  [/queso|crema|leche|arroz|huevo|pollo|pechuga/i, [1, 0.92, 0.7]],
]
const colorDe = (n) => COLOR.find(([re]) => re.test(n))?.[1] || [1, 0.78, 0.46]
const min = (t) => t.charAt(0).toLowerCase() + t.slice(1)
const junta = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} ni ${l.at(-1)}`)

/** Tres insumos y los platillos que se ven: los que los llevan y uno que no lleva ninguno. */
function deHoy(op) {
  const quita = new Set()
  const insumos = []
  for (const x of insumosDe(op).filter((x) => x.lleva.length && x.lleva.length <= 3)) {
    if (insumos.length === 3) break
    // que no tachen todos lo mismo
    if (x.lleva.every((p) => quita.has(p))) continue
    insumos.push(x)
    x.lleva.forEach((p) => quita.add(p))
  }
  const platos = op.carta.filter((c) => quita.has(c.nombre)).slice(0, 5)
  const libre = op.carta.find((c) => !quita.has(c.nombre) && !(c.lleva || []).length)
  return { insumos, platos: libre && platos.length < 6 ? [...platos, libre] : platos }
}

const GIS = '<svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 14C40 8 86 15 132 11S226 8 297 13"/><path pathLength="1" d="M8 17C70 12 150 17 291 9"/></svg>'

export default {
  set: 'pizarron',
  sirve: (op) => deHoy(op).insumos.length >= 2,
  montar(raiz, { op, negocio, muestra = false }) {
    const { insumos, platos } = deHoy(op)
    const gente = meseros(op).slice(0, 2)
    const sin = new Set()
    const falta = (p) => insumos.find((x) => sin.has(x.nombre) && x.lleva.includes(p.nombre))
    const orden = [1, 0, 2].filter((k) => insumos[[1, 0, 2].indexOf(k)])

    const T = tablado(raiz, {
      set: 'pizarron',
      clase: 'es--pizarron',
      encuadres: {
        todo: (f) => (f > 1.15 && !muestra ? [0, 0, 1, 1] : [0.31, 0.02, 0.83, 0.86]),
        carta: (f) => (f > 1.15 ? [0.2, 0.02, 0.9, 0.8] : [0.33, 0.02, 0.81, 0.8]),
      },
      frente: muestra
        ? ''
        : telefono(`<div class="pz-tel"><p class="pz-de">El celular de ${esc(gente[0] || 'quien atiende')}</p><ul class="pz-lista">${platos
            .map((p, i) => `<li data-fila="${i}"><span><b>${esc(p.nombre)}</b><small></small></span><i>${dinero(p.precio)}</i></li>`)
            .join('')}</ul></div>`),
    })
    const { set } = T

    const carta = document.createElement('div')
    carta.className = `pz-carta ${platos.length > 5 ? 'es-larga' : ''}`
    carta.innerHTML = `<p class="pz-neg">${esc(negocio)}</p><ul>${platos.map((p, i) => `<li data-plato="${i}"><span>${esc(p.nombre)}</span><i>${esc(String(p.precio))}</i>${GIS}</li>`).join('')}</ul>`
    set.escribe(carta, null, 'carta')
    insumos.forEach((x, j) => {
      const k = orden[j]
      const e = document.createElement('p')
      e.className = 'pz-cinta'
      e.innerHTML = `<span>${esc(x.nombre)}</span>`
      set.escribe(e, null, `etiqueta${k}`)
      const s = e.firstElementChild
      requestAnimationFrame(() => (s.style.fontSize = `${Math.min(58, (58 * 300) / Math.max(1, s.scrollWidth))}px`))
      set.tine(`frasco${k}`, colorDe(x.nombre))
      if (!muestra) set.zona(`frasco${k}`, { nombre: `Se acabó: ${x.nombre}`, alTocar: () => toca(j) })
    })

    function pinta() {
      platos.forEach((p, i) => {
        const x = falta(p)
        carta.querySelector(`[data-plato="${i}"]`).toggleAttribute('data-sin', !!x)
        const f = T.$(`[data-fila="${i}"]`)
        if (!f) return
        f.toggleAttribute('data-sin', !!x)
        if (x) f.querySelector('small').textContent = `Sin ${min(x.nombre)}`
      })
    }

    let veces = 0
    let fin = null
    const PIDE = 'Toque el frasco de lo que se acabó'
    function reinicia() {
      T.olvida()
      insumos.forEach((x, j) => sin.has(x.nombre) && set.mueve(`frasco${orden[j]}`, 0, 0.8, { suave: true }))
      sin.clear()
      veces = 0
      pinta()
      T.dice(PIDE)
    }
    function toca(j) {
      const x = insumos[j]
      const vacia = !sin.has(x.nombre)
      vacia ? sin.add(x.nombre) : sin.delete(x.nombre)
      veces++
      set.mueve(`frasco${orden[j]}`, vacia ? 1 : 0, vacia ? 0.95 : 0.8, { suave: true, ease: vacia ? 'power2.in' : 'power2.out' })
      vibra(12)
      sonido.toca(vacia ? 'vacia' : 'llena')
      T.despues(vacia ? 0.62 : 0.3, () => {
        pinta()
        if (vacia) sonido.toca('gis', { vol: 0.8 })
      })
      if (muestra) return
      T.despues(vacia ? 0.75 : 0.35, () => {
        const de = x.lleva.filter((p) => platos.some((q) => q.nombre === p)).map(min)
        if (!vacia) T.dice(`Ya hay ${min(x.nombre)}, regresó a la carta de todos`)
        else if (veces === 1) T.dice(`Sin ${min(x.nombre)}, nadie va a ofrecer ${junta(de.slice(0, 2))}`)
        else T.dice(gente.length > 1 ? `A ${gente[0]} y a ${gente[1]} les llegó en el mismo momento` : 'A quien atiende le llegó en el mismo momento')
      })
      if (veces === 1) T.despues(5.4, () => veces === 1 && T.dice('Cuando llegue más, toque el frasco otra vez'))
      fin?.kill()
      if (veces > 1) fin = T.despues(5.6, () => T.acaba('Nadie regresa a la mesa a decir que ya no hay', reinicia))
    }

    if (muestra) {
      const vuelta = () => {
        T.despues(1.4, () => toca(0))
        T.despues(5, () => toca(0))
        T.despues(7.4, () => toca(1 % insumos.length))
        T.despues(11, () => toca(1 % insumos.length))
        T.despues(13, vuelta)
      }
      set.listo.then(() => !T.cerrado && vuelta()).catch(() => {})
    } else T.dice(PIDE)
    return T
  },
}
