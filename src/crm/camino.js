import gsap from 'gsap'
import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { esc, fecha } from '../app/util.js'
import { ETAPAS, MOTIVOS } from '../data/esquema.js'
import { conVuelta } from './hacer.js'
import { ico } from './iconos.js'
import { pideMotivo } from './motivo.js'
import { activa, propuestaDe } from './propuesta.js'

// En qué va un negocio: cinco pasos sobre una línea y el punto azul en el que está. Tocar otro
// paso lo mueve, y se puede deshacer.

const PASOS = ETAPAS.slice(0, 5)
export const CORTO = { nuevo: 'Por visitar', visitado: 'Visitado', demo: 'Demo', propuesta: 'Propuesta', cliente: 'Cliente' }
const lugar = (p) => PASOS.findIndex((e) => e.id === (p.etapa || 'nuevo'))

export function camino(p) {
  const n = lugar(p)
  if (n < 0) {
    const porque = MOTIVOS.find((m) => m.id === p.motivo)?.nombre
    const pausa = p.etapa === 'pausa'
    return `<div class="camino-alto"><span class="pend-ico pend-ico--${pausa ? 'amarillo' : 'tinta'}">${ico(pausa ? 'reloj' : 'cerrar')}</span>
      <p><b>${pausa ? 'Está en pausa' : 'No avanzó'}</b><span>${esc([porque, pausa && p.proxima_fecha ? `vuelve a salir en «Para hoy» el ${fecha(p.proxima_fecha, 'media')}` : ''].filter(Boolean).join(', ') || (pausa ? 'Sin fecha para volver a buscarlo.' : 'Sin motivo anotado.'))}</span></p>
      <button type="button" class="a-btn" data-retomar>Retomarlo</button></div>`
  }
  return `<div class="camino" style="--n:${n}" role="group" aria-label="En qué va">
    <i class="camino-linea" aria-hidden="true"><i></i></i>
    ${PASOS.map((e, i) => `<button type="button" class="camino-paso ${i < n ? 'es-hecho' : ''}" data-etapa="${e.id}" ${i === n ? 'aria-current="step"' : `title="Pasarlo a «${CORTO[e.id]}»"`}><span class="camino-nodo">${i < n ? ico('listo') : ''}</span><span>${CORTO[e.id]}</span></button>`).join('')}
    <i class="camino-punto" aria-hidden="true"></i>
  </div>`
}

/** Al repintar, el punto viaja del paso en que estaba al nuevo. `antes` es el valor de `--n`. */
export function mueveCamino(main, antes) {
  const c = main.querySelector('.camino')
  const n = c ? Number(getComputedStyle(c).getPropertyValue('--n')) : null
  if (c && antes != null && antes !== n && !matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(c, { '--n': antes }, { '--n': n, duration: 0.7, ease: 'expo.inOut' })
  return n
}

/** La etapa que le toca según lo que ya se hizo con él: para retomar uno en pausa. */
const porHechos = (p) => {
  const q = propuestaDe(p.id)
  if (store.lista('membresias', (m) => m.prospecto_id === p.id && m.estado !== 'cancelada').length) return 'cliente'
  if (q?.enviada || q?.estado === 'presentada') return 'propuesta'
  if (q) return 'demo'
  return store.lista('visitas', { prospecto_id: p.id }).length ? 'visitado' : 'nuevo'
}

export async function cambiaEtapa(p, etapa) {
  if (etapa === (p.etapa || 'nuevo')) return
  if (etapa === 'pausa' || etapa === 'perdido') return pideMotivo(p, etapa)
  const q = propuestaDe(p.id)
  // pasar a cliente a quien ya dijo que sí también arranca su cobro y su entrega
  if (etapa === 'cliente' && q?.modalidad && q.modalidad !== 'pensar' && !store.lista('membresias', (m) => m.prospecto_id === p.id && m.estado !== 'cancelada').length) return activa(p, q)
  const nombre = ETAPAS.find((e) => e.id === etapa).nombre
  store.anotar(p.id, 'etapa', `Pasó a «${nombre}».`, null, sesion.nombre)
  conVuelta('prospectos', p, { etapa, motivo: null, ...(lugar(p) < 0 ? { proxima_accion: null, proxima_fecha: null } : {}) }, `Ahora está en «${nombre}».`)
}
export const retoma = (p) => cambiaEtapa(p, porHechos(p))
