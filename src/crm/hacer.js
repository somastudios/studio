import { store } from '../data/store.js'
import { ir } from '../app/router.js'
import { aviso } from '../app/capas.js'
import { mensaje, requiereAtencion } from './cobranza.js'
import { avisar, dlgPago, editarCita } from './dialogos.js'
import { activa, dlgQueda, dlgRespuesta, editarPropuesta, enlacePropuesta, propuestaDe } from './propuesta.js'
import { dlgRecibo } from './recibo.js'
import { mandarPagina } from './pagina.js'
import { cambiaTarea } from './tareas.js'

// Lo que pasa al tocar el botón de un pendiente. Lo que se resuelve de un toque se puede deshacer.

/** Guarda un cambio y ofrece regresarlo a como estaba. */
export function conVuelta(tabla, fila, cambio, texto) {
  const antes = Object.fromEntries(Object.keys(cambio).map((k) => [k, fila[k] ?? null]))
  store.guardar(tabla, { id: fila.id, ...cambio })
  aviso(texto, { tipo: 'ok', boton: { texto: 'Deshacer', hace: () => store.guardar(tabla, { id: fila.id, ...antes }) } })
}

const HACE = {
  avisar: (x) => avisar({ prospecto: x.p, membresia: x.membresia }),
  confirmar: (x) => avisar({ prospecto: x.p, cita: x.cita }),
  escribir: (x) => avisar({ prospecto: x.p, tipo: 'seguimiento' }),
  preguntar: (x) => {
    const enlace = x.propuesta?.enviada ? enlacePropuesta(x.propuesta) : ''
    return avisar({ prospecto: x.p, tipo: 'sin_respuesta', texto: mensaje('sin_respuesta', { prospecto: x.p, enlace }) })
  },
  respuesta: (x) => dlgRespuesta(x.p, x.propuesta),
  activar: (x) => activa(x.p, x.propuesta),
  queda: (x) => dlgQueda(x.p, x.membresia),
  preparar: (x) => editarPropuesta(x.propuesta || propuestaDe(x.p.id), x.p),
  recibo: (x) => dlgRecibo(x.pago),
  pagina: (x) => mandarPagina(x.p),
  cita: (x) => editarCita(x.cita),
  agendar: (x) => editarCita(null, x.p.id),
  pagar: (x) => {
    const suyas = store.lista('membresias', { prospecto_id: x.p.id })
    return dlgPago({ prospecto: x.p, membresia: x.membresia || suyas.find(requiereAtencion) || suyas.find((m) => m.estado === 'activa') || null })
  },
  'cita-hecha': (x) => conVuelta('citas', x.cita, { estado: 'hecha' }, 'La cita quedó como hecha.'),
  'cita-confirmada': (x) => conVuelta('citas', x.cita, { estado: 'confirmada' }, 'La cita quedó confirmada.'),
  tarea: (x) => {
    const t = x.tarea
    cambiaTarea(t)
    aviso('Hecho.', { tipo: 'ok', boton: { texto: 'Deshacer', hace: () => store.guardar('tareas', { id: t.id, hecha: null, hecha_por: null }) } })
  },
  renovado: (x) => import('./gastos.js').then((m) => m.renovado(x.servicio)),
  ruta: () => import('./ruta.js').then((m) => m.dlgRuta()),
  anotar: () => import('./captura.js').then((m) => m.anotarNegocio()),
}

/** Hace lo que dice un botón de pendiente: `x.acc` o `x.otra`. */
export function haz(x, cual = x.acc) {
  if (!cual) return
  if (cual.ir) return ir(cual.ir)
  if (cual.url) return void (cual.url.startsWith('tel:') ? (location.href = cual.url) : window.open(cual.url, '_blank', 'noopener'))
  return HACE[cual.hace]?.(x)
}
