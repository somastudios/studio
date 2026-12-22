import { store } from '../data/store.js'
import { TABLAS, ETAPAS, ORIGENES, METODOS } from '../data/esquema.js'
import { NICHO } from '../content/nichos/index.js'
import { aviso } from '../app/capas.js'
import { dia, telBonito } from '../app/util.js'
import { menu } from './menu.js'

// Una copia de todo, en un archivo que se queda en el dispositivo. Sirve para guardarla aparte o
// para abrir los negocios y los pagos en Excel. Las contraseñas no van: viven en el servidor.

function baja(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  try {
    localStorage.setItem('soma.respaldo', dia())
  } catch {}
  aviso('Listo, el archivo quedó en tus descargas.', { tipo: 'ok' })
}

/** Cuándo se descargó la última copia en este dispositivo, o null. */
export const ultimoRespaldo = () => {
  try {
    return localStorage.getItem('soma.respaldo')
  } catch {
    return null
  }
}

// Una celda que empiece con = + - @ la hoja de cálculo la correría como fórmula: se le antepone
// un apóstrofo. Los datos los escribe gente de fuera.
const celda = (v) => {
  let t = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t)) t = `'${t}`
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
/** El texto de una hoja, con la marca que Excel necesita para leer bien los acentos. */
export const hoja = (columnas, filas) => '\ufeff' + [columnas.map(([t]) => celda(t)).join(','), ...filas.map((f) => columnas.map(([, de]) => celda(de(f))).join(','))].join('\r\n')

const nombre = (L, id) => L.find((x) => x.id === id)?.nombre || ''
const negocio = (id) => store.uno('prospectos', id)?.negocio || ''
export const hojas = {
  negocios: () =>
    hoja(
      [
        ['Negocio', (p) => p.negocio],
        ['Giro', (p) => p.nicho_otro || NICHO[p.nicho]?.nombre],
        ['Etapa', (p) => nombre(ETAPAS, p.etapa || 'nuevo')],
        ['Contacto', (p) => p.contacto],
        ['Puesto', (p) => p.puesto],
        ['WhatsApp', (p) => telBonito(p.telefono || '')],
        ['Correo', (p) => p.correo],
        ['Dirección', (p) => p.direccion],
        ['Cómo llegó', (p) => nombre(ORIGENES, p.origen)],
        ['Quién lo recomendó', (p) => p.recomendado_por],
        ['Lo atiende', (p) => store.ajuste('presentadores')?.find((x) => x.id === p.responsable)?.nombre],
        ['Qué sigue', (p) => p.proxima_accion],
        ['Cuándo', (p) => p.proxima_fecha],
        ['Se anotó', (p) => (p.creado || '').slice(0, 10)],
      ],
      store.lista('prospectos').sort((a, b) => a.negocio.localeCompare(b.negocio, 'es')),
    ),
  pagos: () =>
    hoja(
      [
        ['Fecha', (g) => g.fecha || (g.creado || '').slice(0, 10)],
        ['Negocio', (g) => negocio(g.prospecto_id)],
        ['Concepto', (g) => g.concepto],
        ['Monto', (g) => Number(g.monto) || 0],
        ['Moneda', (g) => g.moneda || 'MXN'],
        ['Cómo pagó', (g) => nombre(METODOS, g.metodo)],
        ['Estado', (g) => ({ confirmado: 'Pagado', pendiente: 'Pendiente', fallido: 'Falló' })[g.estado] || g.estado],
        ['Referencia', (g) => g.referencia],
        ['Cubre hasta', (g) => g.cubre_hasta],
        ['Lo registró', (g) => g.registrado_por],
      ],
      store.lista('pagos').sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')),
    ),
}

export function copiaCompleta() {
  return { app: 'soma-crm', version: 1, hecho: new Date().toISOString(), tablas: Object.fromEntries(TABLAS.map((t) => [t, store.lista(t)])) }
}

export const dlgRespaldo = () =>
  menu('Descargar una copia', [
    { t: 'Todo, en un archivo', ico: 'descarga', hace: () => baja(`soma-crm-${dia()}.json`, JSON.stringify(copiaCompleta(), null, 1), 'application/json') },
    { t: 'Tus negocios, para Excel', ico: 'local', hace: () => baja(`soma-negocios-${dia()}.csv`, hojas.negocios(), 'text/csv;charset=utf-8') },
    { t: 'Tus pagos, para Excel', ico: 'dinero', hace: () => baja(`soma-pagos-${dia()}.csv`, hojas.pagos(), 'text/csv;charset=utf-8') },
  ])
