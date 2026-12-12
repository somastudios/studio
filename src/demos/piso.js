// Datos de muestra para las demos de piso (cocina, salón, cuentas, propinas, cierre). Salen
// de la operación del negocio (ctx.op): sus mesas, su gente y su carta. Así, lo que se
// configura en el CRM es lo que se ve; sin configurar, se ve la plantilla del giro.

import { conRol, norm } from '../operacion/plantilla.js'

/** Cómo se le dice a una mesa en este giro: «Mesa 4» en comida, «Lugar 4» en lo demás. */
export const mesaDe = (nicho, m) => `${nicho?.familia === 'comida' ? 'Mesa' : 'Lugar'} ${m.nombre}`

/** Las personas del equipo que atienden, y quién es «yo» en la demo (la primera). */
export const meseros = (op) => {
  const ms = conRol(op, 'mesero')
  return ms.length ? ms : op.equipo.map((p) => p.nombre).slice(0, 2)
}

/** Lo de la carta que se prepara en una estación. */
export const deEstacion = (op, id) => op.carta.filter((c) => c.estacion === id)

/**
 * Órdenes en curso, repartidas entre las mesas ocupadas. Cada una mezcla lo de todas las
 * estaciones, para que la cola de cada estación tenga qué enseñar.
 * Devuelve [{ id, folio, mesa (id), de (texto), mesero, min, enviada, nota, items }]
 */
export function ordenesDeMuestra(op, nicho, cuantas = 5) {
  const mesas = op.mesas.length ? op.mesas : [{ id: 'm1', nombre: '1', mesero: meseros(op)[0] }]
  const ests = op.estaciones.map((e) => deEstacion(op, e.id)).filter((l) => l.length)
  if (!ests.length) return []
  const ms = meseros(op)
  const esperas = [14, 9, 6, 3, 1, 0]
  const saltos = [3, 6, 0, 5, 1, 7, 2, 4]
  return Array.from({ length: cuantas }, (_, i) => {
    const mesa = mesas[saltos[i % saltos.length] % mesas.length]
    const items = []
    ests.forEach((lista, k) => {
      // la primera estación siempre lleva algo; las demás, casi siempre
      if (k > 0 && i % 4 === 3) return
      const a = lista[(i * 3 + k) % lista.length]
      items.push({ nombre: a.nombre, cant: 1 + ((i + k) % 2) })
      if (i % 2 === 0 && lista.length > 1) {
        const b = lista[(i * 5 + 2 + k) % lista.length]
        if (b.nombre !== a.nombre) items.push({ nombre: b.nombre, cant: 1 })
      }
    })
    return {
      id: `o${i + 1}`,
      folio: 214 + i,
      mesa: mesa.id,
      de: mesaDe(nicho, mesa),
      mesero: mesa.mesero || ms[i % ms.length],
      min: esperas[i % esperas.length],
      enviada: true,
      nota: nicho?.familia === 'comida' && i % 3 === 1 ? 'Sin cebolla' : '',
      items,
    }
  })
}

/**
 * Los insumos que se pueden acabar: los que algún platillo lleva o usa de adorno, más los del
 * inventario. Devuelve [{ nombre, lleva: [platillos], adorno: [platillos] }], primero los que
 * afectan a más platillos.
 */
export function insumosDe(op) {
  const por = new Map()
  const pon = (nombre, clave, plato) => {
    const k = norm(nombre)
    if (!k) return
    if (!por.has(k)) por.set(k, { nombre, lleva: [], adorno: [] })
    if (plato) por.get(k)[clave].push(plato)
  }
  for (const c of op.carta) {
    for (const i of c.lleva || []) pon(i, 'lleva', c.nombre)
    for (const i of c.adorno || []) pon(i, 'adorno', c.nombre)
  }
  return [...por.values()].sort((a, b) => b.lleva.length + b.adorno.length - (a.lleva.length + a.adorno.length))
}

/**
 * Cómo está el salón en este momento, para el mapa: qué mesas están ocupadas, con cuánta
 * gente, hace cuánto se abrieron y hace cuánto nadie pasa.
 * Devuelve { [idMesa]: { estado, personas, min, quieto, total } }
 */
export function salonDeMuestra(op) {
  const patron = [
    { estado: 'ocupada', personas: 2, min: 38, quieto: 4, total: 749 },
    { estado: 'libre' },
    { estado: 'cuenta', personas: 4, min: 71, quieto: 6, total: 1260 },
    { estado: 'ocupada', personas: 3, min: 12, quieto: 2, total: 425 },
    { estado: 'ocupada', personas: 2, min: 24, quieto: Math.max(3, (op.reglas.alertaMesa || 10) - 2), total: 493 },
    { estado: 'libre' },
    { estado: 'ocupada', personas: 6, min: 49, quieto: 1, total: 2062 },
    { estado: 'libre' },
  ]
  return Object.fromEntries(op.mesas.map((m, i) => [m.id, { personas: 0, min: 0, quieto: 0, total: 0, ...patron[i % patron.length] }]))
}

/**
 * Las cuentas cerradas de un turno, para el corte de propinas. Casi todas dejan propina; unas
 * cuantas no, con su motivo.
 */
export function cuentasDeMuestra(op, nicho) {
  const ms = meseros(op)
  const motivos = op.reglas.propina.motivos || []
  const mesas = op.mesas.length ? op.mesas : [{ id: 'm1', nombre: '1' }]
  const totales = [749, 1260, 425, 493, 2062, 880, 356, 1540, 612, 970, 1320, 445]
  return totales.map((total, i) => {
    const mesero = ms[i % ms.length]
    // al segundo mesero le pasa más seguido, para que el corte tenga algo que señalar
    const sin = ms.length > 1 ? i % ms.length === 1 && [1, 3, 7].includes(i) : i === 5
    return {
      id: `c${i + 1}`,
      mesero,
      mesa: mesaDe(nicho, mesas[i % mesas.length]),
      total,
      propina: sin ? 0 : Math.round((total * [10, 12, 15, 10, 8][i % 5]) / 100),
      motivo: sin ? motivos[i % Math.max(1, motivos.length - 1)] || 'Otro' : '',
      rechazada: false,
    }
  })
}
