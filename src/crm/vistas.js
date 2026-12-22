import { store } from '../data/store.js'
import { alTocar } from '../app/vista.js'
import { dinero, esc, fecha } from '../app/util.js'
import { ETAPAS } from '../data/esquema.js'
import { NICHO } from '../content/nichos/index.js'
import { boil, P } from '../core/boil.js'
import { escena } from './escenas.js'
import { estadoMembresia, nombreModalidad } from './cobranza.js'
import { dlgRecibo } from './recibo.js'
import { avisar, dlgPago, editarCita, editarMembresia, TIPOS_CITA } from './dialogos.js'

// Las pantallas del CRM, menos el expediente y los ajustes (que tienen su propio archivo).

const etapa = (id) => ETAPAS.find((e) => e.id === id)?.nombre || 'Por visitar'
const chipEtapa = (id) => `<span class="a-chip a-chip--${id === 'cliente' ? 'ok' : id === 'perdido' || id === 'pausa' ? 'mudo' : id === 'propuesta' || id === 'demo' ? 'azul' : 'liso'}">${esc(etapa(id))}</span>`
const giro = (p) => p?.nicho_otro || NICHO[p?.nicho]?.nombre || 'Giro sin definir'
const negocio = (id) => store.uno('prospectos', id)?.negocio || 'Sin prospecto'
const tipoCita = (t) => TIPOS_CITA.find(([k]) => k === t)?.[1] || 'Cita'
const vacio = (t, d, accion = '') => `<div class="a-vacio"><p class="a-vacio-t">${t}</p><p class="a-p">${d}</p>${accion}</div>`
const cifra = (n, e, f = 'num') => `<div class="a-cifra"><p class="a-cifra-n a-num" data-n="${Number(n) || 0}" data-f="${f}">${f === 'dinero' ? dinero(n) : n}</p><p class="a-cifra-e">${e}</p></div>`

// Iconos de línea para «Hoy».
const ICO_CITA = `<svg class="hoy-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.6v5M9.5 15.1h5"/></svg>`
const ICO_IR = `<svg class="hoy-ico hoy-ico--ir" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`
const ICO_FLECHA = `<svg class="hoy-ico hoy-ico--ir" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`
const CHISPA = `<svg class="ficha-chispa" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11C1-3 3-1 11 0 3 1 1 3 0 11-1 3-3 1-11 0-3-1-1-3 0-11Z"/></svg>`
/** Encabezado de una sección de «Hoy»: icono, título, una línea y el enlace con su flecha. */
const cabHoy = (titulo, enlace, ruta) => `<div class="a-seccion-cab hoy-cab"><h2 class="a-h2">${ICO_CITA}<span>${titulo}</span></h2><i class="hoy-linea"></i><a class="a-enlace hoy-ir" href="#${ruta}">${enlace}${ICO_FLECHA}</a></div>`

/** Ficha de «Hoy»: un dato en su color, con su escena de pixel art. Lleva a su sección. */
const ficha = (color, cual, ruta, n, e, f = 'num') => {
  const txt = f === 'dinero' ? dinero(n) : String(n)
  return `<a class="ficha ficha--${color}" href="#${ruta}"><i class="ficha-brillo"></i>${CHISPA}<span class="ficha-tx"><span class="ficha-n a-num${txt.length > 5 ? ' ficha-n--largo' : ''}" data-n="${Number(n) || 0}" data-f="${f}">${txt}</span><span class="ficha-e">${e}</span></span><span class="ficha-px" aria-hidden="true">${escena(cual)}</span></a>`
}

// La regla bajo cada encabezado: un trazo a mano que se dibuja al entrar.
const REGLA = `<svg class="crm-regla" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">${boil(P.line(0, 5, 1000, 5, 22), { amp: 1.3, cls: 'draw', seed: 700 })}</svg>`

/** Encabezado de sección: rótulo, título, emblema a la derecha y acciones debajo. */
export const cab = ({ k = '', t, acc = '', emblema = '', extra = '' }) => `<header class="a-cab crm-cab">
  <div class="crm-cab-tx">${k ? `<p class="a-k">${k}</p>` : ''}<h1 class="a-h1">${t}</h1>${extra}</div>
  ${emblema ? `<div class="crm-emblema" aria-hidden="true">${emblema}</div>` : ''}
  ${acc ? `<div class="a-cab-acc">${acc}</div>` : ''}
  ${REGLA}
</header>`

const CORTO = { nuevo: 'Por visitar', visitado: 'Visitado', demo: 'Demo', propuesta: 'Propuesta', cliente: 'Cliente' }

const filaCita = (c) => `<button type="button" class="a-item" style="--cols:92px 1fr auto" data-cita="${c.id}">
  <span class="a-num a-fuerte">${c.inicio ? esc(fecha(c.inicio, 'hora')) : 'Por acordar'}</span>
  <span><span class="a-item-t">${esc(negocio(c.prospecto_id))}</span><br><span class="a-item-s">${esc(tipoCita(c.tipo))}${c.lugar ? ` · ${esc(c.lugar)}` : ''}</span></span>
  <span class="a-chip a-chip--${c.estado === 'hecha' ? 'ok' : c.estado === 'cancelada' ? 'mudo' : c.estado === 'confirmada' ? 'azul' : 'liso'}">${esc({ pendiente: 'Pendiente', confirmada: 'Confirmada', hecha: 'Hecha', cancelada: 'Cancelada' }[c.estado] || 'Pendiente')}</span>
</button>`

const filaMembresia = (m) => {
  const e = estadoMembresia(m)
  return `<div class="a-item" style="--cols:1.4fr 1fr auto auto" data-membresia="${m.id}">
    <span><a class="a-item-t a-enlace" href="#/crm/prospecto/${m.prospecto_id}">${esc(negocio(m.prospecto_id))}</a><br><span class="a-item-s">${esc(nombreModalidad(m.modalidad))} · ${dinero(m.monto || 0)}${m.vence ? ` · ${m.modalidad === 'contado' ? 'soporte hasta el' : 'vence'} ${esc(fecha(m.vence, 'corta'))}` : ''}</span></span>
    <span class="a-chip a-chip--${e.chip}">${esc(e.texto)}</span>
    <button type="button" class="a-btn a-btn--ch" data-avisar>Avisar</button>
    <button type="button" class="a-btn a-btn--ch a-btn--pri" data-pagar>Registrar pago</button>
  </div>`
}

/** Acciones comunes sobre membresías y citas, para cualquier vista que las liste. */
function acciones(main) {
  return [
    alTocar(main, '[data-cita]', (b) => editarCita(store.uno('citas', b.dataset.cita))),
    alTocar(main, '[data-avisar]', (b) => {
      const m = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
      avisar({ prospecto: store.uno('prospectos', m.prospecto_id), membresia: m })
    }),
    alTocar(main, '[data-pagar]', (b) => {
      const m = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
      dlgPago({ prospecto: store.uno('prospectos', m.prospecto_id), membresia: m })
    }),
    alTocar(main, '[data-recibo]', (b) => dlgRecibo(store.uno('pagos', b.dataset.recibo))),
    alTocar(main, '[data-editar-membresia]', (b) => {
      const m = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
      editarMembresia(m, store.uno('prospectos', m.prospecto_id))
    }),
  ]
}

export { etapa, chipEtapa, giro, negocio, cifra, filaCita, filaMembresia, acciones, vacio, tipoCita, cabHoy, ficha }
