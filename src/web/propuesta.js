// Lo que contesta el diagnóstico: con qué se quita cada cosa que le pasa. La regla es la misma de la visita en persona y del
// CRM (solucionDe, en src/crm/web.js): la primera solución que no choque con lo que se contestó.
import { txt, vocab } from '../content/base.js'
import { SOL } from '../content/soluciones.js'

// El resultado se lee de corrido, como la portada: «ya hay agenda en línea.» Casi todas quedan bien con su nombre de siempre;
// estas no, porque su nombre dice el problema («clientes que no han vuelto») o ya empieza con su propia frase.
const YA_HAY = {
  'acceso-vigencia': 'control de quién entra',
  'inventario-escaner': 'inventario desde el celular',
  'inventario-alertas': 'inventario que avisa',
  'turnos-virtuales': 'turnos sin hacer fila',
  'base-clientes': 'ficha de cada cliente',
  'agotados-en-vivo': 'aviso de lo que se agotó',
  'turno-en-cola': 'turno para cada {pedido}',
  'repetir-sin-cobrar': 'cuenta de lo que se repite',
  'cuenta-con-terminal': 'aviso a quien trae la terminal',
  'propinas-al-corte': 'reparto de propinas',
  'llamado-mesa': 'botón para llamar al personal',
  fiado: 'cuenta de lo fiado',
  reactivacion: 'aviso de quién no ha vuelto',
  'seguimiento-prospectos': 'seguimiento de quien preguntó',
  'promos-segmentadas': 'promociones para cada quien',
  'sitio-web': 'página para eso',
  'perfil-google': 'ficha en Google',
  multisucursal: 'tablero de todas las sucursales',
  costeo: 'costo real de cada cosa',
  'proceso-claro': 'forma de ordenarlo',
}
export const yaHay = (s) => YA_HAY[s.id] || s.nombre[0].toLowerCase() + s.nombre.slice(1)

const cabe = (r, m) => SOL[r.sol] && Object.entries(r.pide || {}).every(([k, v]) => m[k] === undefined || m[k] === v)

/** Para un problema del banco y lo que se contestó de él: la solución, ya con las palabras de su giro (`n`, el nicho). */
export function propuesta(p, matices = {}, n) {
  const r = p?.rutas?.find((q) => cabe(q, matices)) || p?.rutas?.find((q) => SOL[q.sol])
  if (!r) return null
  const s = SOL[r.sol], v = vocab(n), t = (x) => txt(x, v).replace(/"([^"]+)"/g, '«$1»')
  return { id: s.id, ya: t(yaHay(s)), nombre: s.nombre, para: t(r.para || s.resumen), pasos: s.pasos.map((q) => t(q.t)), ruta: `${s.demo.modulo}/${s.demo.vista}` }
}

/**
 * Lo que pesa más y lo demás. Si la misma pieza quita dos cosas, sale una sola vez con las dos: `tambien` son las que se van
 * con la primera, `mas` las otras soluciones con lo que quita cada una y `aparte`, lo que dijo con sus palabras y no está en
 * el banco. `marcados`: `{ id, t, p }`, con lo que pesa más hasta adelante; `matices`, lo que se contestó de cada uno.
 */
export function receta(marcados, matices, n) {
  const [uno, ...otros] = marcados, s = propuesta(uno?.p, matices?.[uno?.id], n), tambien = [], mas = [], aparte = []
  for (const m of otros) {
    const q = propuesta(m.p, matices?.[m.id], n), ya = q && mas.find((x) => x.id === q.id)
    if (!q) aparte.push(m.t)
    else if (q.id === s?.id) tambien.push(m.t)
    else if (ya) ya.quita.push(m.t)
    else mas.push({ ...q, quita: [m.t] })
  }
  return { uno, s, tambien, mas, aparte }
}
