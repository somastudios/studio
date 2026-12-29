import { esc } from '../app/util.js'
import { ico } from './iconos.js'

// Un pendiente en pantalla: su icono, qué pasa y el botón que lo resuelve. Lo usan «Para hoy» y
// el expediente, con los mismos colores para que cada cosa se reconozca sin leer.

export const ASPECTO = {
  visita: ['agenda', 'azul'],
  cobro: ['dinero', 'rojo'],
  prueba: ['reloj', 'azul'],
  propuesta: ['propuesta', 'amarillo'],
  recibo: ['recibo', 'verde'],
  confirmar: ['mensaje', 'azul'],
  pagina: ['pagina', 'azul'],
  sistema: ['sistema', 'rojo'],
  renovar: ['dominio', 'amarillo'],
  tarea: ['tarea', 'tinta'],
  sigue: ['sigue', 'amarillo'],
  web: ['mensaje', 'verde'],
  ruta: ['ruta', 'verde'],
  bien: ['listo', 'verde'],
}

const boton = (a, clase, k) => (a.url ? `<a class="a-btn ${clase}" href="${esc(a.url)}" ${a.url.startsWith('tel:') ? '' : 'target="_blank" rel="noopener"'}>${esc(a.t)}</a>` : `<button type="button" class="a-btn ${clase}" data-haz="${k}">${esc(a.t)}</button>`)
const botones = (x, pri) => `${x.acc ? boton(x.acc, pri ? 'a-btn--pri' : '', 'acc') : ''}${x.otra ? boton(x.otra, 'a-btn--fantasma', 'otra') : ''}`

/** El renglón de «Para hoy». El primero va en grande. */
export const filaPendiente = (x, primera = false) => {
  const [i, color] = ASPECTO[x.que]
  const tx = `<b>${esc(x.t)}</b><span class="${x.nivel === 0 ? 'es-tarde' : ''}">${esc(x.d)}</span>`
  return `<li class="pend ${primera ? 'pend--uno' : ''}" data-pend="${esc(x.id)}">
    <span class="pend-ico pend-ico--${color}">${ico(i)}</span>
    ${x.p ? `<a class="pend-tx" href="#/crm/prospecto/${x.p.id}">${tx}</a>` : `<p class="pend-tx">${tx}</p>`}
    <div class="pend-acc">${botones(x, primera)}</div>
    <button type="button" class="pend-luego" data-luego title="Dejar para mañana" aria-label="Dejar para mañana: ${esc(x.t)}">${ico('reloj')}</button>
  </li>`
}

/** Lo que sigue con un negocio, dentro de su expediente: aquí ya se sabe de quién es. */
export const filaSigue = (x, primera = true) => {
  const [i, color] = ASPECTO[x.que]
  return `<li class="pend ${primera ? 'pend--uno' : ''} pend--exp" data-pend="${esc(x.id)}">
    <span class="pend-ico pend-ico--${color}">${ico(i)}</span>
    <p class="pend-tx"><b>${esc(x.que === 'tarea' ? x.t : x.d)}</b>${x.s ? `<span>${esc(x.s)}</span>` : ''}</p>
    ${x.acc || x.otra ? `<div class="pend-acc">${botones(x, primera)}</div>` : ''}
  </li>`
}
