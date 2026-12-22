import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { dialogo, aviso } from '../app/capas.js'
import { ahora, dia, esc, relativo, sumaDias } from '../app/util.js'
import { SOL } from '../content/soluciones.js'
import { activarMembresia, base, mensaje, nombreModalidad } from './cobranza.js'
import { avisar } from './dialogos.js'
import { creaEntrega } from './tareas.js'

// La propuesta después de escribirla: mandarla por enlace (propuesta/index.html), anotar qué
// contestó y, si dijo que sí, dejar andando su cobro y su lista de entrega.

export const enlacePropuesta = (q) => `${base()}propuesta/#${q.id}`

/** La propuesta vigente de un negocio: la última que se le hizo. */
export const propuestaDe = (prospecto_id) => store.lista('propuestas', { prospecto_id }).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0] || null

/** Las soluciones que eligió o le interesaron en la visita: son las que podrá probar en su propuesta. */
export function modulosDe(prospecto_id) {
  const dijo = store.lista('hallazgos', { prospecto_id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  const elegidas = dijo.map((h) => h.elegida)
  const interesaron = dijo.flatMap((h) => (h.rutas || []).filter((r) => r.reaccion === 'interesa').map((r) => r.sol))
  return [...new Set([...elegidas, ...interesaron])].filter((s) => SOL[s]?.demo).slice(0, 3)
}

/** Lo que falta para que se pueda mandar, o null si ya está. */
export const faltaEnPropuesta = (q) => (!q ? 'Todavía no hay propuesta.' : !q.incluye?.length && !q.resumen ? 'Falta escribir qué incluye.' : !(Number(q.precio_contado) > 0) && !(Number(q.precio_mensual) > 0) ? 'Faltan los precios.' : null)

export async function mandarPropuesta(p, q) {
  const falta = faltaEnPropuesta(q)
  if (falta) return aviso(falta), false
  if (!sesion.usuario) {
    await dialogo({
      titulo: 'Falta tu cuenta',
      html: '<p class="dlg-texto">La propuesta se abre desde el servidor, por eso necesitas iniciar sesión con la cuenta del equipo antes de mandarla. Mientras, puedes presentarla en persona.</p>',
      acciones: [{ id: 'no', texto: 'Cerrar' }, { id: 'ok', texto: 'Iniciar sesión', pri: true }],
    }).then((id) => id === 'ok' && (location.hash = '#/entrar'))
    return false
  }
  // el enlace abre hasta que está marcada como enviada: se marca y se sube antes de que él lo toque
  const antes = { enviada: q.enviada || null, estado: q.estado }
  store.guardar('propuestas', { id: q.id, enviada: ahora(), estado: ['aceptada', 'rechazada'].includes(q.estado) ? q.estado : 'presentada', modulos: q.modulos?.length ? q.modulos : modulosDe(p.id) })
  store.sincronizar()
  const enlace = enlacePropuesta(q)
  const texto = mensaje('propuesta', { prospecto: p, enlace })
  const salio = await avisar({ prospecto: p, tipo: 'propuesta', texto: texto.includes(enlace) ? texto : `${texto}\n\n${enlace}` })
  if (!salio) return store.guardar('propuestas', { id: q.id, ...antes }), false
  if (['nuevo', 'visitado', 'demo'].includes(p.etapa || 'nuevo')) store.guardar('prospectos', { id: p.id, etapa: 'propuesta' })
  return true
}

const RESPUESTAS = [
  ['mensual', 'Sí, mes a mes'],
  ['semestral', 'Sí, 6 meses'],
  ['anual', 'Sí, 12 meses'],
  ['contado', 'Sí, en un solo pago'],
  ['prueba', 'Quiere probarlo'],
  ['pensar', 'Lo va a pensar'],
  ['no', 'Dijo que no'],
]

/** «¿Qué contestó?»: un toque y queda anotado. Si dijo que sí, se activa y arranca su entrega. */
export async function dlgRespuesta(p, q) {
  const puede = { mensual: q.precio_mensual, semestral: q.precio_mensual, anual: q.precio_mensual, contado: q.precio_contado }
  const que = await dialogo({
    titulo: '¿Qué contestó?',
    ancho: 420,
    html: `<div class="crm-opciones">${RESPUESTAS.filter(([k]) => !(k in puede) || Number(puede[k]) > 0)
      .map(([k, t]) => `<button type="button" class="a-btn a-btn--g" data-r="${k}">${t}</button>`)
      .join('')}</div>`,
    alAbrir: (dlg, cerrar) => dlg.addEventListener('click', (e) => e.target.closest('[data-r]') && cerrar(e.target.closest('[data-r]').dataset.r)),
  })
  const r = RESPUESTAS.find(([k]) => k === que)
  if (!r) return null
  store.anotar(p.id, 'propuesta', `Contestó la propuesta: ${r[1].toLowerCase()}.`, { propuesta_id: q.id }, sesion.nombre)
  if (que === 'no') {
    store.guardar('propuestas', { id: q.id, estado: 'rechazada', respondida: ahora() })
    const { pideMotivo } = await import('./motivo.js')
    return pideMotivo(p, 'perdido')
  }
  if (que === 'pensar') {
    store.guardar('propuestas', { id: q.id, modalidad: 'pensar', respondida: ahora() })
    store.guardar('prospectos', { id: p.id, etapa: 'propuesta', proxima_accion: 'Preguntarle qué pensó de la propuesta', proxima_fecha: dia(sumaDias(dia(), 3)) })
    aviso('En tres días aparecerá en «Para hoy».', { tipo: 'ok' })
    return 'pensar'
  }
  store.guardar('propuestas', { id: q.id, modalidad: que, respondida: ahora() })
  return activa(p, { ...q, modalidad: que })
}

/** Dijo que sí: se crea su membresía, su lista de entrega y pasa a cliente. */
export function activa(p, q) {
  const sistema = store.lista('sistemas', { prospecto_id: p.id })[0]
  activarMembresia({ prospecto: p, propuesta: q, modalidad: q.modalidad, sistema_id: sistema?.id || null })
  store.guardar('propuestas', { id: q.id, estado: 'aceptada', respondida: q.respondida || ahora() })
  const n = creaEntrega(p, sistema?.id)
  aviso(n ? `Ya es cliente, su entrega tiene ${n} pasos.` : 'Ya es cliente, su cobro aparece en Cobranza.', { tipo: 'ok' })
  return 'activada'
}

/** En qué va: para la pestaña y para «Para hoy». */
export const estadoPropuesta = (q) =>
  q.estado === 'aceptada'
    ? { chip: 'ok', t: 'Aceptada' }
    : q.estado === 'rechazada'
      ? { chip: 'mudo', t: 'No avanzó' }
      : q.enviada
        ? { chip: 'azul', t: `Enviada ${relativo(q.enviada)}` }
        : q.estado === 'presentada'
          ? { chip: 'azul', t: 'Presentada' }
          : faltaEnPropuesta(q)
            ? { chip: 'liso', t: 'Borrador' }
            : { chip: 'liso', t: 'Lista para presentar' }

export { nombreModalidad, esc }
