import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { aviso, dialogo } from '../app/capas.js'
import { ir } from '../app/router.js'
import { dia, sumaMeses } from '../app/util.js'
import { ETAPAS, MOTIVOS } from '../data/esquema.js'

// Cuando un negocio no avanza, saber por qué es lo que mejora la siguiente visita. Se pregunta en
// el momento, con un toque, y si solo es pausa se deja puesto cuándo volver.

/** Quien ya no sigue deja de salir en Cobranza. Su sistema no se apaga solo: se dice que sigue prendido. */
function cierraCuenta(p) {
  const vivas = store.lista('membresias', (m) => m.prospecto_id === p.id && !['cancelada', 'liquidada'].includes(m.estado))
  if (!vivas.length) return
  vivas.forEach((m) => store.guardar('membresias', { id: m.id, estado: 'cancelada' }))
  const prendido = store.lista('sistemas', (s) => s.prospecto_id === p.id && !['suspendido', 'baja'].includes(s.estado)).length
  aviso(prendido ? 'Ya no se le cobrará, pero su sistema sigue prendido.' : 'Ya no se le cobrará, su membresía quedó cancelada.', prendido ? { boton: { texto: 'Suspenderlo', hace: () => ir('/crm/sistemas') } } : { tipo: 'ok' })
}

/** Pasa el negocio a «No avanzó» o «En pausa» con su motivo. Devuelve null si se arrepiente. */
export async function pideMotivo(p, etapa) {
  const pausa = etapa === 'pausa'
  const r = await dialogo({
    titulo: pausa ? '¿Por qué queda en pausa?' : '¿Por qué no avanzó?',
    ancho: 460,
    html: `
      <div class="crm-opciones">${MOTIVOS.map((m) => `<label class="crm-opcion"><input type="radio" name="motivo" value="${m.id}" ${p.motivo === m.id ? 'checked' : ''} /><span>${m.nombre}</span></label>`).join('')}</div>
      ${pausa ? `<label class="a-campo" style="margin-top:16px"><span>Volver a buscarlo el</span><input class="a-in" type="date" name="vuelve" value="${dia(sumaMeses(dia(), 1))}" /></label>` : ''}`,
    acciones: [{ id: 'no', texto: 'Cancelar' }, { id: 'ok', texto: 'Guardar', pri: true }],
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      return { motivo: dlg.querySelector('[name="motivo"]:checked')?.value || null, vuelve: dlg.querySelector('[name="vuelve"]')?.value || null }
    },
  })
  if (!r || r === 'no' || typeof r !== 'object') return null
  const porque = MOTIVOS.find((m) => m.id === r.motivo)?.nombre
  store.guardar('prospectos', { id: p.id, etapa, motivo: r.motivo, proxima_accion: r.vuelve ? 'Volver a buscarlo' : null, proxima_fecha: r.vuelve })
  if (!pausa) cierraCuenta(p)
  store.anotar(p.id, 'etapa', `Pasó a «${ETAPAS.find((e) => e.id === etapa).nombre}»${porque ? `: ${porque.toLowerCase()}` : ''}.`, { motivo: r.motivo }, sesion.nombre)
  return etapa
}
