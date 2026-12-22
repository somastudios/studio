import { esc } from '../app/util.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'

/**
 * Lo que conviene llevar en la cabeza al cruzar la puerta: cómo empezar la plática y en qué fijarse,
 * según el giro. Sale en «Nueva visita» y en el expediente de quien falta por visitar.
 */
export function antesDeEntrar(giro) {
  const n = giro ? nichoPorId(giro) : null
  if (!n) return ''
  return `<h2 class="ps-t">Antes de entrar</h2><p>Puedes empezar la plática así:</p><blockquote>«${esc(n.apertura)}»</blockquote><p>Y al pasar, fíjate:</p><ul>${n.observa.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>`
}
