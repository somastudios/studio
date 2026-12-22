import { haySet } from './set.js'
import cocina from './cocina.js'
import pizarron from './pizarron.js'
import salon from './salon.js'

// Qué pantalla abre con una escena en 3D. Lo que no está aquí abre directo con su pantalla.
// { escena, y lo que cambia para esa vista }

const ESCENAS = { cocina, pizarron, salon }

const VISTAS = {
  'comandero/mesas': { de: 'cocina' },
  'cocina/cola': { de: 'cocina' },
  'cocina/avisos': { de: 'cocina' },
  'pedidos/cliente': { de: 'cocina', quien: 'cliente' },
  'cocina/agotados': { de: 'pizarron' },
  'salon/mapa': { de: 'salon', modo: 'mapa' },
  'salon/apoyo': { de: 'salon', modo: 'apoyo' },
  'comandero/solicitudes': { de: 'salon', modo: 'solicitudes' },
  'tareas/cierre': { de: 'salon', modo: 'cierre' },
}

/** La escena de una pantalla, o nada si no tiene o si a ese negocio le faltan datos para contarla. */
export function escenaDe(modulo, vista, nicho, op) {
  const v = VISTAS[`${modulo}/${vista}`]
  const escena = v && ESCENAS[v.de]
  if (!escena || !haySet(escena.set)) return null
  if (nicho?.familia !== 'comida' && v.de in { cocina, pizarron, salon }) return null
  if (op && escena.sirve && !escena.sirve(op)) return null
  return { ...v, escena }
}
