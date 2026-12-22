import { store } from '../data/store.js'
import { PUBLICO } from '../config.js'
import { dia, relativo } from '../app/util.js'
import { NICHO } from '../content/nichos/index.js'
import { SOL } from '../content/soluciones.js'
import { MODS } from '../demos/index.js'
import { arma } from '../para/enlace.js'
import { mensaje } from './cobranza.js'
import { avisar } from './dialogos.js'

// «Su página»: la que se le manda al dueño después de la primera visita (para/index.html). Aquí se
// arma su enlace con lo que quedó en el expediente. No se guarda en ningún lado: si cambia la cita
// o la solución, el siguiente enlace ya sale con lo nuevo.

const base = () => (store.ajuste('url_publica') || PUBLICO).replace(/\/*$/, '/')

/** El enlace a su página. Devuelve null mientras no haya un problema marcado: no tendría qué contar. */
export function enlacePagina(p) {
  const visitas = store.lista('visitas', { prospecto_id: p.id }).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''))
  // los que solo mencionó van al final: su `orden` empieza en 100
  const dijo = store.lista('hallazgos', { prospecto_id: p.id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  const urgente = visitas.map((v) => v.datos?.urgente).find(Boolean)
  const suyo = dijo.find((h) => h.problema_id === urgente) || dijo.find((h) => h.elegida) || dijo[0]
  if (!suyo) return null

  const nicho = NICHO[p.nicho] || NICHO.general
  const delGiro = (h) => nicho.problemas.find((x) => x.id === h.problema_id)
  const problema = delGiro(suyo)
  // la que eligió; si no, la que le interesó o le sugerimos; y si tampoco, la primera que no descartó
  const reaccion = (sol) => (suyo.rutas || []).find((r) => r.sol === sol)?.reaccion
  const rutas = (problema?.rutas || []).map((r) => r.sol)
  const solucion = suyo.a_medida ? null : rutas.find((s) => s === suyo.elegida) || rutas.find((s) => reaccion(s) === 'interesa') || rutas.find((s) => reaccion(s) === 'sugerida') || rutas.find((s) => reaccion(s) !== 'no') || null
  const demo = SOL[solucion]?.demo
  const quienes = (visitas.find((v) => v.tipo === 1) || visitas[0])?.presentadores || []
  const cita = store
    .lista('citas', (c) => c.prospecto_id === p.id && !['cancelada', 'hecha'].includes(c.estado) && (c.por_mensaje || (c.inicio && dia(c.inicio) >= dia())))
    .sort((a, b) => (a.inicio || '9').localeCompare(b.inicio || '9'))[0]

  return (
    base() +
    'para/#' +
    arma({
      negocio: p.negocio,
      contacto: p.contacto,
      quienes: (store.ajuste('presentadores') || []).filter((x) => quienes.includes(x.id)).map((x) => x.nombre).join(' y '),
      giro: nicho.id,
      problema: problema?.id || null,
      titulo: suyo.titulo,
      solucion,
      tableta: !!demo && (MODS[demo.modulo]?.vistas?.[demo.vista]?.dispositivo || 'telefono') !== 'telefono',
      otros: dijo.filter((h) => h !== suyo && delGiro(h)).map((h) => h.problema_id),
      cita,
    })
  )
}

/** Cuándo se le mandó por última vez: «hoy», «hace 3 días»… */
export function mandada(p) {
  const ultima = store.lista('avisos', { prospecto_id: p.id }).filter((a) => a.tipo === 'pagina').sort((a, b) => (b.enviado || '').localeCompare(a.enviado || ''))[0]
  return ultima ? relativo(ultima.enviado) : null
}

/** Abre el mensaje listo, con su enlace, para mandarlo por WhatsApp. */
export function mandarPagina(p) {
  const enlace = enlacePagina(p)
  const texto = mensaje('pagina', { prospecto: p, enlace })
  // aunque alguien le quite {enlace} a la plantilla, el mensaje no puede salir sin él
  return avisar({ prospecto: p, tipo: 'pagina', texto: texto.includes(enlace) ? texto : `${texto}\n\n${enlace}` })
}
