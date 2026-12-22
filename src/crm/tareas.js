import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { ahora, dia, esc, diasPara, fecha, relativo, sumaDias } from '../app/util.js'

// Lo que alguien tiene que hacer: los pendientes que se anotan a mano y la lista de entrega, que
// sale sola al vender un sistema (se edita en Ajustes, en «Entrega»).

/** «Cargar sus productos (2)» → { texto, dias }. Sin número, hay una semana. */
export function lineaEntrega(l) {
  const m = String(l).match(/^(.*?)\s*\((\d+)\)\s*$/)
  return { texto: (m ? m[1] : String(l)).trim(), dias: m ? Number(m[2]) : 7 }
}

/** Crea la lista de entrega de un cliente, una sola vez. Devuelve cuántos pasos quedaron. */
export function creaEntrega(p, sistema_id = null) {
  if (store.lista('tareas', (t) => t.prospecto_id === p.id && t.tipo === 'entrega').length) return 0
  const pasos = (store.ajuste('entrega') || []).map(lineaEntrega).filter((x) => x.texto)
  pasos.forEach((x, orden) => store.guardar('tareas', { prospecto_id: p.id, sistema_id, texto: x.texto, tipo: 'entrega', quien: p.responsable || null, para: dia(sumaDias(dia(), x.dias)), orden }))
  return pasos.length
}

export const porHacer = (t) => !t.hecha
const orden = (a, b) => (a.hecha ? 1 : 0) - (b.hecha ? 1 : 0) || (a.tipo === 'entrega' && b.tipo === 'entrega' ? (a.orden ?? 0) - (b.orden ?? 0) : (a.para || '9').localeCompare(b.para || '9'))
export const tareasDe = (prospecto_id, tipo) => store.lista('tareas', (t) => t.prospecto_id === prospecto_id && (!tipo || (t.tipo || 'manual') === tipo)).sort(orden)

/** Marca o desmarca. Lo de un cliente queda en su bitácora. */
export function cambiaTarea(t) {
  const va = !t.hecha
  store.guardar('tareas', { id: t.id, hecha: va ? ahora() : null, hecha_por: va ? sesion.nombre || null : null })
  if (va && t.prospecto_id) store.anotar(t.prospecto_id, 'tarea', `Hecho: ${t.texto.replace(/\.$/, '')}.`, { tarea_id: t.id }, sesion.nombre)
  return va
}

const quienes = () => store.ajuste('presentadores') || []
export const nombreDe = (id) => quienes().find((x) => x.id === id)?.nombre || ''
const cuando = (t) => {
  if (!t.para) return ''
  const d = diasPara(t.para)
  return d < 0 ? `<span class="crm-tarde">${esc(relativo(t.para))}</span>` : esc(d === 0 ? 'hoy' : d === 1 ? 'mañana' : fecha(t.para, 'corta'))
}

/** Un renglón con su casilla. `de` agrega de qué negocio es. */
export const filaTarea = (t, { de = '' } = {}) => `<div class="crm-tarea ${t.hecha ? 'es-hecha' : ''}" data-tarea="${t.id}">
  <button type="button" class="crm-casilla" data-hecha role="checkbox" aria-checked="${!!t.hecha}" aria-label="${esc(t.hecha ? 'Volver a abrir' : 'Marcar como hecho')}: ${esc(t.texto)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.6l4.3 4.2L18.6 7.6"/></svg></button>
  <button type="button" class="crm-tarea-tx" data-editar-tarea><span>${esc(t.texto)}</span><small>${[de && esc(de), t.hecha ? `Hecho${t.hecha_por ? ` por ${esc(t.hecha_por)}` : ''}` : cuando(t), !t.hecha && t.quien ? esc(nombreDe(t.quien)) : ''].filter(Boolean).join(' · ')}</small></button>
</div>`

/** Anotar un pendiente nuevo o cambiar uno. */
export async function dlgTarea(t = null, prospecto_id = null) {
  const p = store.uno('prospectos', t?.prospecto_id || prospecto_id)
  const r = await dialogo({
    titulo: t ? 'Cambiar pendiente' : 'Nuevo pendiente',
    ancho: 460,
    html: `<div class="a-campos">
      ${p ? `<p class="dlg-texto">Es de ${esc(p.negocio)}.</p>` : ''}
      <label class="a-campo"><span>Qué hay que hacer</span><input class="a-in" name="texto" value="${esc(t?.texto || '')}" autofocus autocomplete="off" /></label>
      <div class="a-campos a-campos--2">
        <label class="a-campo"><span>Para cuándo</span><input class="a-in" name="para" type="date" value="${esc(t ? t.para || '' : dia(sumaDias(dia(), 1)))}" /></label>
        <label class="a-campo"><span>Quién</span><select class="a-in" name="quien"><option value="">Quien pueda</option>${quienes().map((x) => `<option value="${x.id}" ${(t ? t.quien : p?.responsable) === x.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
      </div>
    </div>`,
    acciones: [...(t ? [{ id: 'borrar', texto: 'Borrar', peligro: true }] : []), { id: 'no', texto: 'Cancelar' }, { id: 'ok', texto: 'Guardar', pri: true }],
    antesDeCerrar(id, dlg) {
      if (id === 'borrar') return store.borrar('tareas', t.id), aviso('Pendiente borrado.'), 'borrado'
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      if (!f.texto?.trim()) return aviso('Falta escribir qué hay que hacer.'), false
      return store.guardar('tareas', { ...(t ? { id: t.id } : { prospecto_id: prospecto_id || null, tipo: 'manual' }), texto: f.texto.trim(), para: f.para || null, quien: f.quien || null })
    },
  })
  return r && r !== 'no' ? r : null
}
