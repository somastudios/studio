import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { ahora, dia, dinero, esc, fecha, relativo, sumaDias } from '../app/util.js'
import { SOL } from '../content/soluciones.js'
import { activarMembresia, base, mensaje, montoModalidad, precioPlazo, quedarse, reglasCompra } from './cobranza.js'
import { area, avisar, campo, dlgPago, editarMembresia, GUARDAR } from './dialogos.js'
import { creaEntrega } from './tareas.js'
import { menu } from './menu.js'
import { cuestaMantener } from './servicios.js'

// La propuesta después de escribirla: mandarla por enlace (propuesta/index.html), anotar qué
// contestó y, si dijo que sí, dejar andando su cobro y su lista de entrega.

export const enlacePropuesta = (q) => `${base()}propuesta/#${q.id}`

/** La propuesta vigente de un negocio: la última que se le hizo. */
export const propuestaDe = (prospecto_id) => store.lista('propuestas', { prospecto_id }).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0] || null

/** Las soluciones que eligió en la visita y, después, las que le interesaron. */
function interesDe(prospecto_id) {
  const dijo = store.lista('hallazgos', { prospecto_id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  return [...new Set([...dijo.map((h) => h.elegida), ...dijo.flatMap((h) => (h.rutas || []).filter((r) => r.reaccion === 'interesa').map((r) => r.sol))])].filter((s) => SOL[s]?.demo)
}
/** Las que podrá probar en su propuesta: tres cuando mucho. */
export const modulosDe = (prospecto_id) => interesDe(prospecto_id).slice(0, 3)

// ───────────────────────── Escribirla ─────────────────────────

export async function editarPropuesta(p, prospecto) {
  const dichas = [...new Set([...(p?.modulos || []), ...interesDe(prospecto.id)])].filter((s) => SOL[s]?.demo)
  const prueba = p?.modulos?.length ? p.modulos : modulosDe(prospecto.id)
  // desde aquí queda dicho qué se paga después de comprarlo: enterarse al año es perder al cliente
  const { meses, renovacion } = reglasCompra()
  const despues = meses ? `Incluye ${meses} meses de dominio, hospedaje y soporte.${renovacion ? ` Después son ${dinero(renovacion)} al año.` : ''}` : ''
  const r = await dialogo({
    titulo: 'Propuesta para la segunda visita',
    ancho: 640,
    html: `<div class="a-campos a-campos--2 a-campos--par">
      <div class="a-ancho">${campo('Título', 'titulo', p?.titulo || `Sistema para ${prospecto.negocio}`)}</div>
      ${area('Qué construimos', 'resumen', p?.resumen, 2, 'Una o dos frases que el cliente va a leer.')}
      <div class="a-ancho">${campo('Enlace de la demo', 'demo_url', p?.demo_url, 'type="url" placeholder="https://…  (si se deja vacío, se muestran las demos del catálogo)"')}</div>
      ${area('Qué incluye', 'incluye', (p?.incluye || prueba.map((s) => SOL[s].nombre)).join('\n'), 4, 'Una línea por punto.')}
      ${dichas.length ? `<div class="a-ancho a-campo"><span>Qué puede probar en su propuesta, hasta tres</span><div class="prop-mod">${dichas.map((s) => `<label class="crm-opcion prop-op"><input type="checkbox" value="${s}" data-modulo ${prueba.includes(s) ? 'checked' : ''} /><span>${esc(SOL[s].nombre)}</span></label>`).join('')}</div></div>` : ''}
      ${campo('Pago único', 'precio_contado', p?.precio_contado ?? '', 'type="number" min="0" step="1"')}
      ${campo('Membresía mensual', 'precio_mensual', p?.precio_mensual ?? '', 'type="number" min="0" step="1"')}
      ${campo('Descuento a 6 meses (%)', 'desc_6', p?.desc_6 ?? '', 'type="number" min="0" max="90" step="1"')}
      ${campo('Descuento a 12 meses (%)', 'desc_12', p?.desc_12 ?? '', 'type="number" min="0" max="90" step="1"')}
      ${campo('Días de prueba', 'prueba_dias', p?.prueba_dias ?? '', 'type="number" min="0" step="1" placeholder="0 = no ofrecer prueba"')}
      ${campo('Precio vigente hasta', 'vigencia', p ? p.vigencia || '' : dia(sumaDias(dia(), 15)), 'type="date"')}
      <div class="a-ancho">${campo('Soporte y mantenimiento', 'mantenimiento', p ? p.mantenimiento : despues, 'placeholder="Qué pasa después del pago único"')}</div>
      ${area('Notas internas', 'notas', p?.notas, 2, 'No se muestran al cliente.')}
    </div>
    <p class="a-ayuda" data-calculo style="margin-top:12px"></p><p class="a-ayuda" data-queda style="margin-top:6px"></p>`,
    acciones: GUARDAR,
    alAbrir(dlg) {
      const cuesta = Math.round(cuestaMantener(prospecto.id).total)
      const calc = () => {
        const f = leerCampos(dlg)
        const queda = Math.round((f.precio_mensual || 0) - cuesta)
        dlg.querySelector('[data-queda]').textContent = !f.precio_mensual ? `A ustedes les cuesta unos ${dinero(cuesta)} al mes mantenerlo, con dominio, hospedaje y base de datos.` : `A ustedes les cuesta unos ${dinero(cuesta)} al mes mantenerlo, ${queda > 0 ? `así que les quedan ${dinero(queda)}` : 'con ese precio pierden dinero'}.`
        if (!f.precio_mensual) return (dlg.querySelector('[data-calculo]').textContent = 'Aquí se calcula lo que verá el cliente con los precios que pongas.')
        const a = precioPlazo(f, 6)
        const b = precioPlazo(f, 12)
        dlg.querySelector('[data-calculo]').textContent = `El cliente verá: ${dinero(f.precio_mensual)} al mes · 6 meses por ${dinero(a.total)}${a.ahorro ? ` (ahorra ${dinero(a.ahorro)})` : ''} · 12 meses por ${dinero(b.total)}${b.ahorro ? ` (ahorra ${dinero(b.ahorro)})` : ''}${f.precio_contado && f.precio_mensual ? ` · el pago único equivale a ${Math.round(f.precio_contado / f.precio_mensual)} mensualidades` : ''}.`
      }
      dlg.addEventListener('input', calc)
      calc()
      dlg.addEventListener('change', (e) => {
        if (!e.target.matches('[data-modulo]') || dlg.querySelectorAll('[data-modulo]:checked').length <= 3) return
        e.target.checked = false
        aviso('Con tres basta, quita una para agregar otra.')
      })
    },
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      f.vigencia ||= null
      f.modulos = [...dlg.querySelectorAll('[data-modulo]:checked')].map((x) => x.value).slice(0, 3)
      return store.guardar('propuestas', { ...(p ? { id: p.id } : { prospecto_id: prospecto.id, estado: 'borrador' }), ...f, demo_url: f.demo_url || null, incluye: f.incluye.split('\n').map((x) => x.trim()).filter(Boolean), estado: p?.estado && p.estado !== 'borrador' ? p.estado : f.precio_contado || f.precio_mensual ? 'lista' : 'borrador' })
    },
  })
  if (r && r !== 'no' && ['visitado', 'nuevo'].includes(prospecto.etapa)) store.guardar('prospectos', { id: prospecto.id, etapa: 'demo' })
  return r && r !== 'no' ? r : null
}

// ───────────────────────── Mandarla y anotar qué contestó ─────────────────────────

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
  const nota = store.sincronizar().then(() => (store.porSubir('propuestas', q.id) ? 'La propuesta todavía no sube, el enlace abrirá cuando vuelva la conexión.' : ''))
  const enlace = enlacePropuesta(q)
  const texto = mensaje('propuesta', { prospecto: p, enlace })
  const salio = await avisar({ prospecto: p, tipo: 'propuesta', texto: texto.includes(enlace) ? texto : `${texto}\n\n${enlace}`, nota })
  if (!salio) return store.guardar('propuestas', { id: q.id, ...antes }), false
  if (['nuevo', 'visitado', 'demo'].includes(p.etapa || 'nuevo')) store.guardar('prospectos', { id: p.id, etapa: 'propuesta' })
  return true
}

const RESPUESTAS = [
  ['mensual', 'Sí, mes a mes', 'listo'],
  ['semestral', 'Sí, 6 meses', 'listo'],
  ['anual', 'Sí, 12 meses', 'listo'],
  ['contado', 'Sí, en un solo pago', 'dinero'],
  ['prueba', 'Quiere probarlo', 'sistema'],
  ['pensar', 'Lo va a pensar', 'reloj'],
  ['no', 'Dijo que no', 'cerrar'],
]

const PLANES = ['mensual', 'semestral', 'anual', 'contado']

/** «¿Qué contestó?»: un toque y queda anotado. Si dijo que sí, se activa y arranca su entrega. */
export async function dlgRespuesta(p, q) {
  const puede = { mensual: q.precio_mensual, semestral: q.precio_mensual, anual: q.precio_mensual, contado: q.precio_contado }
  const que = await menu('¿Qué contestó?', RESPUESTAS.filter(([k]) => !(k in puede) || Number(puede[k]) > 0).map(([k, t, i]) => ({ id: k, t, ico: i, hace: () => k })))
  const r = RESPUESTAS.find(([k]) => k === que)
  if (!r) return null
  store.anotar(p.id, 'propuesta', `Contestó la propuesta: ${r[1].toLowerCase()}.`, { propuesta_id: q.id }, sesion.nombre)
  if (que === 'no') return dijoNo(p, q)
  if (que === 'pensar') {
    store.guardar('propuestas', { id: q.id, modalidad: 'pensar', respondida: ahora() })
    store.guardar('prospectos', { id: p.id, etapa: 'propuesta', proxima_accion: 'Preguntarle qué pensó de la propuesta', proxima_fecha: dia(sumaDias(dia(), 3)) })
    aviso('En tres días aparecerá en «Para hoy».', { tipo: 'ok' })
    return 'pensar'
  }
  store.guardar('propuestas', { id: q.id, modalidad: que, respondida: ahora() })
  return activa(p, { ...q, modalidad: que })
}

async function dijoNo(p, q) {
  store.guardar('propuestas', { id: q.id, estado: 'rechazada', respondida: ahora() })
  const { pideMotivo } = await import('./motivo.js')
  return pideMotivo(p, 'perdido')
}

/** Dijo que sí: se crea su membresía, su lista de entrega y pasa a cliente. */
export function activa(p, q) {
  const sistema = store.lista('sistemas', { prospecto_id: p.id })[0]
  // si estaba a prueba, su misma membresía pasa al plan que eligió
  const prueba = q.modalidad === 'prueba' ? null : store.lista('membresias', (m) => m.prospecto_id === p.id && m.modalidad === 'prueba' && m.estado !== 'cancelada')[0]
  const m = prueba ? quedarse(prueba, q, q.modalidad) : activarMembresia({ prospecto: p, propuesta: q, modalidad: q.modalidad, sistema_id: sistema?.id || null })
  store.guardar('propuestas', { id: q.id, estado: 'aceptada', respondida: q.respondida || ahora() })
  const n = creaEntrega(p, sistema?.id)
  if (prueba) aviso('Se queda con el sistema, falta su primer pago.', { tipo: 'ok', boton: { texto: 'Registrarlo', hace: () => dlgPago({ prospecto: p, membresia: m }) } })
  else aviso(n ? `Ya es cliente, su entrega tiene ${n} pasos.` : 'Ya es cliente, su cobro aparece en Cobranza.', { tipo: 'ok' })
  return 'activada'
}

/** Se acaba su prueba y ya contestó: se queda con un plan, necesita más días o no sigue. */
export function dlgQueda(p, m) {
  const q = (m.propuesta_id && store.uno('propuestas', m.propuesta_id)) || propuestaDe(p.id)
  const planes = q ? RESPUESTAS.filter(([k]) => PLANES.includes(k) && montoModalidad(q, k) > 0) : []
  const elige = (modalidad) => {
    store.guardar('propuestas', { id: q.id, modalidad, respondida: ahora() })
    return activa(p, { ...q, modalidad, respondida: ahora() })
  }
  const masDias = () => {
    const vence = dia(sumaDias(m.vence > dia() ? m.vence : dia(), 7))
    const hasta = fecha(vence, 'larga')
    store.guardar('membresias', { id: m.id, vence })
    store.anotar(p.id, 'membresia', `Pidió más días de prueba, hasta el ${hasta}.`, { membresia_id: m.id }, sesion.nombre)
    aviso(`Su prueba dura hasta el ${hasta}.`, { tipo: 'ok', boton: { texto: 'Deshacer', hace: () => store.guardar('membresias', { id: m.id, vence: m.vence }) } })
    return 'dias'
  }
  return menu('¿Se queda con el sistema?', [
    ...planes.map(([id, t, i]) => ({ id, t: `${t}, ${dinero(montoModalidad(q, id))}`, ico: i, hace: () => elige(id) })),
    !planes.length && { id: 'si', t: 'Sí, falta ponerle precio', ico: 'listo', hace: () => editarMembresia({ ...m, modalidad: 'mensual', monto: '', inicio: dia(), vence: dia(), estado: 'activa' }, p) },
    { id: 'dias', t: 'Necesita 7 días más', ico: 'reloj', hace: masDias },
    { id: 'no', t: 'No se queda', ico: 'cerrar', hace: () => (q ? dijoNo(p, q) : import('./motivo.js').then((x) => x.pideMotivo(p, 'perdido'))) },
  ])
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

