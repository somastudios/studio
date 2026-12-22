import { dialogo } from '../app/capas.js'
import { esc } from '../app/util.js'
import { ico } from './iconos.js'

/**
 * Una hoja con opciones de un toque: lo que no cabe, o no conviene, tener siempre a la vista.
 *   menu('La Casona', [{ t: 'Editar', ico: 'lapiz', hace() {} }, { t: 'Cómo llegar', ico: 'pin', url }, cond && {…}])
 * Lo que lleva `peligro` va al final, aparte y en rojo. Con `id`, la opción se busca por su nombre
 * (`data-op="pausa"`); sin él, por su lugar. Regresa lo que regrese `hace`, o null si se cierra.
 */
export async function menu(titulo, opciones) {
  const L = opciones.filter(Boolean)
  const nombre = (o, k) => String(o.id ?? k)
  const que = await dialogo({
    titulo,
    ancho: 400,
    html: `<div class="crm-opciones">${L.map((o, k) => {
      const dentro = `${ico(o.ico || 'ir')}<span>${esc(o.t)}</span>`
      const clase = `a-btn a-btn--g ${o.peligro ? 'es-peligro' : ''}`
      return o.url ? `<a class="${clase}" target="_blank" rel="noopener" href="${esc(o.url)}" data-op="${nombre(o, k)}">${dentro}</a>` : `<button type="button" class="${clase}" data-op="${nombre(o, k)}">${dentro}</button>`
    }).join('')}</div>`,
    alAbrir: (dlg, cerrar) => dlg.addEventListener('click', (e) => e.target.closest('[data-op]') && cerrar(e.target.closest('[data-op]').dataset.op)),
  })
  const o = L.find((x, k) => nombre(x, k) === que)
  return o ? o.hace?.() : null
}
export const botonMas = (de) => `<button type="button" class="pend-luego" data-mas-op title="Más opciones" aria-label="Más opciones de ${esc(de)}" aria-haspopup="dialog">${ico('puntos')}</button>`
