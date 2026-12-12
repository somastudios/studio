// Las reglas de la operación, sin pantalla, para poder probarlas (scripts/operacion.mjs).
// Todas reciben la operación del negocio (src/operacion/plantilla.js) y el estado del momento,
// y devuelven qué hay que mostrar. Ninguna guarda nada.

import { norm, conRol } from './plantilla.js'

const en = (lista, x) => (lista instanceof Set ? [...lista] : lista || []).some((y) => norm(y) === norm(x))

// ───────────────────────── Agotados ─────────────────────────

/**
 * Cómo está cada platillo de la carta ahora mismo.
 * `agotados`: { productos: [nombres], insumos: [nombres], cambios: { insumo: 'por qué se cambia' } }
 * Devuelve Map nombre → { estado: 'ok' | 'agotado' | 'cambia', motivo, aviso }
 *   agotado: no se puede ofrecer (se acabó él, o un insumo que lleva).
 *   cambia:  sí se ofrece, pero falta un adorno: hay que decírselo a la mesa antes de servir.
 */
export function estadoCarta(op, agotados = {}) {
  const r = new Map()
  for (const p of op.carta) {
    if (en(agotados.productos, p.nombre)) {
      r.set(p.nombre, { estado: 'agotado', motivo: 'Se acabó', aviso: '' })
      continue
    }
    const falta = (p.lleva || []).find((i) => en(agotados.insumos, i))
    if (falta) {
      r.set(p.nombre, { estado: 'agotado', motivo: `Falta ${falta.toLowerCase()}`, aviso: '' })
      continue
    }
    const sin = (p.adorno || []).find((i) => en(agotados.insumos, i))
    if (sin) {
      const por = agotados.cambios?.[sin]
      r.set(p.nombre, { estado: 'cambia', motivo: '', aviso: por ? `Hoy va con ${por.toLowerCase()} en vez de ${sin.toLowerCase()}` : `Hoy va sin ${sin.toLowerCase()}` })
      continue
    }
    r.set(p.nombre, { estado: 'ok', motivo: '', aviso: '' })
  }
  return r
}

/**
 * A quién hay que avisarle cuando algo se acaba: las órdenes que traen ese platillo.
 * `ordenes`: [{ id, mesa, mesero, enviada, items: [{ nombre, cant, hecho }] }]
 * Una orden sin enviar le avisa a su mesero; una ya enviada (y sin preparar) avisa a preparación.
 */
export function afectados(op, agotados, ordenes) {
  const carta = estadoCarta(op, agotados)
  const r = []
  for (const o of ordenes || [])
    for (const it of o.items || []) {
      const e = carta.get(it.nombre)
      if (!e || e.estado === 'ok' || it.hecho) continue
      r.push({ orden: o.id, mesa: o.mesa, mesero: o.mesero, producto: it.nombre, estado: e.estado, texto: e.motivo || e.aviso, avisar: o.enviada ? 'preparacion' : 'mesero' })
    }
  return r
}

// ───────────────────────── El turno en la cola ─────────────────────────

const deCarta = (op, nombre) => op.carta.find((c) => norm(c.nombre) === norm(nombre))

/** Lo que una orden pide en una estación y todavía no sale. */
const pendientes = (op, orden, estacion) => (orden.items || []).filter((it) => !it.hecho && (deCarta(op, it.nombre)?.estacion || 'cocina') === estacion)

/**
 * Cuánto trabajo es una orden para una estación: manda lo que más tarda (lo demás se prepara
 * a la par) y cada pieza extra suma un minuto.
 */
export function trabajo(op, orden, estacion) {
  const its = pendientes(op, orden, estacion)
  if (!its.length) return 0
  const mas = Math.max(...its.map((it) => deCarta(op, it.nombre)?.minutos || 10))
  const piezas = its.reduce((s, it) => s + (it.cant || 1), 0)
  return mas + Math.max(0, piezas - 1)
}

/**
 * La cola de una estación, por orden de llegada.
 * `ordenes`: [{ id, mesa, min (hace cuántos minutos entró), items }]
 * Devuelve [{ orden, antes, falta, enCurso }]: cuántas van antes y en cuántos minutos sale.
 * La estación prepara `aLaVez` órdenes a la par; las primeras ya van avanzadas.
 */
export function cola(op, ordenes, estacion) {
  const est = op.estaciones.find((e) => e.id === estacion) || op.estaciones[0]
  const lugares = Array.from({ length: Math.max(1, est?.aLaVez || 1) }, () => 0)
  const fila = (ordenes || []).filter((o) => pendientes(op, o, estacion).length).sort((a, b) => (b.min || 0) - (a.min || 0))
  return fila.map((o, i) => {
    const total = trabajo(op, o, estacion)
    const k = lugares.indexOf(Math.min(...lugares))
    const enCurso = lugares[k] === 0
    // la que ya se está preparando lleva avanzado lo que tiene esperando; nunca menos de un minuto
    const resta = enCurso ? Math.max(1, total - (o.min || 0)) : total
    lugares[k] += resta
    return { orden: o, antes: i, falta: Math.round(lugares[k]), enCurso }
  })
}

/**
 * El turno de una orden: en cada estación, cuántas van antes y cuánto falta.
 * `falta` es lo que tarda en salir completa (la estación más lenta manda).
 */
export function turno(op, ordenes, id) {
  const por = []
  for (const e of op.estaciones) {
    const c = cola(op, ordenes, e.id)
    const yo = c.find((x) => x.orden.id === id)
    if (yo) por.push({ estacion: e.id, nombre: e.nombre, antes: yo.antes, falta: yo.falta })
  }
  return { por, falta: por.length ? Math.max(...por.map((x) => x.falta)) : 0 }
}

/** Cómo se le dice el tiempo a quien atiende: redondeado, sin prometer el minuto exacto. */
export function diceFalta(min) {
  if (min <= 2) return 'ya casi sale'
  if (min <= 10) return `unos ${Math.round(min)} min`
  return `unos ${Math.round(min / 5) * 5} min`
}

/** «van 4 antes, unos 12 min» */
export const diceTurno = (antes, falta) => (antes === 0 ? `sigue la suya, ${diceFalta(falta)}` : `${antes === 1 ? 'va 1' : `van ${antes}`} antes, ${diceFalta(falta)}`)

// ───────────────────────── Mesas con dueño ─────────────────────────

/** El grupo al que pertenece una mesa, si está junta con otras. */
export const grupoDe = (grupos, id) => (grupos || []).find((g) => g.ids.includes(id)) || null

/** Cómo se llama un grupo de mesas juntas: conserva los nombres, «4 + 5». */
export function nombreGrupo(op, ids) {
  return ids
    .map((id) => op.mesas.find((m) => m.id === id))
    .filter(Boolean)
    .map((m) => m.nombre)
    .join(' + ')
}

/**
 * Junta mesas en una sola cuenta. Si alguna ya estaba junta, su grupo entero se une.
 * El dueño es el de la primera mesa, salvo que se diga otro. Devuelve la lista de grupos nueva.
 */
export function juntar(op, grupos, ids, mesero) {
  const todos = new Set(ids)
  const quedan = []
  for (const g of grupos || []) {
    if (g.ids.some((id) => todos.has(id))) g.ids.forEach((id) => todos.add(id))
    else quedan.push(g)
  }
  const orden = op.mesas.filter((m) => todos.has(m.id)).map((m) => m.id)
  if (orden.length < 2) return grupos || []
  const dueno = mesero ?? op.mesas.find((m) => m.id === ids[0])?.mesero ?? ''
  return [...quedan, { id: `g-${orden.join('-')}`, ids: orden, mesero: dueno }]
}

/** Separa un grupo: cada mesa vuelve a ser la de siempre, con su nombre y su mesero. */
export const separar = (grupos, id) => (grupos || []).filter((g) => g.id !== id)

/** De quién es una mesa en este momento: del grupo si está junta, o la suya. */
export function duenoDe(op, grupos, id) {
  const g = grupoDe(grupos, id)
  if (g) return g.mesero
  return op.mesas.find((m) => m.id === id)?.mesero || ''
}

/** ¿Hay que confirmar antes de enviar? Solo si la mesa no es de quien envía. */
export const hayQueConfirmar = (op, grupos, id, quien) => {
  const d = duenoDe(op, grupos, id)
  return !!d && norm(d) !== norm(quien)
}

/**
 * Las mesas que llevan demasiado sin que nadie pase.
 * `vivas`: { [idMesa]: { estado: 'libre' | 'ocupada' | 'cuenta', quieto: minutos sin movimiento } }
 * Devuelve [{ id, quieto, nivel }]: 'mesero' al pasar el límite; 'encargado' si sigue igual
 * la mitad del límite después. Una mesa junta cuenta una sola vez, por la primera del grupo.
 */
export function alertas(op, vivas, grupos) {
  const lim = op.reglas.alertaMesa || 10
  const r = []
  for (const m of op.mesas) {
    const g = grupoDe(grupos, m.id)
    if (g && g.ids[0] !== m.id) continue
    const v = vivas?.[m.id]
    if (!v || v.estado === 'libre' || (v.quieto || 0) < lim) continue
    r.push({ id: m.id, quieto: v.quieto, nivel: v.quieto >= lim * 1.5 ? 'encargado' : 'mesero', mesero: duenoDe(op, grupos, m.id) })
  }
  return r.sort((a, b) => b.quieto - a.quieto)
}

// ───────────────────────── Propinas ─────────────────────────

/**
 * El corte de propinas de un turno.
 * `cuentas`: [{ mesero, mesa, total, propina, motivo, rechazada }]
 *   propina 0 con motivo = «sin propina» explicada: esa mesa no cuenta para lo que el mesero
 *   aporta al fondo. Si el encargado la rechaza (`rechazada`), sí cuenta.
 * Devuelve { meseros: [...], fondo, reparto: [...], porRevisar: [nombres] }
 */
export function cortePropinas(op, cuentas) {
  const pr = op.reglas.propina
  const por = new Map()
  for (const c of cuentas || []) {
    if (!por.has(c.mesero)) por.set(c.mesero, { mesero: c.mesero, mesas: 0, venta: 0, propinas: 0, sin: [], base: 0 })
    const m = por.get(c.mesero)
    m.mesas++
    m.venta += c.total || 0
    m.propinas += c.propina || 0
    const sin = !(c.propina > 0)
    const perdonada = sin && !!c.motivo && !c.rechazada
    if (sin) m.sin.push({ mesa: c.mesa, total: c.total || 0, motivo: c.motivo || '', perdonada })
    if (!perdonada) m.base += c.total || 0
  }
  const meseros = [...por.values()].map((m) => {
    const aporte = Math.round((m.base * (pr.aporta || 0)) / 100)
    return { ...m, aporte, neto: m.propinas - aporte, parteSin: m.mesas ? m.sin.length / m.mesas : 0 }
  })
  const fondo = meseros.reduce((s, m) => s + m.aporte, 0)

  // El fondo se reparte por rol. El rol que hoy no tiene a nadie le deja su parte a los demás.
  const roles = Object.entries(pr.fondo || {})
    .map(([rol, parte]) => ({ rol, parte, gente: conRol(op, rol) }))
    .filter((r) => r.gente.length && r.parte > 0)
  const suma = roles.reduce((s, r) => s + r.parte, 0)
  const reparto = []
  for (const r of roles) {
    const bolsa = suma ? (fondo * r.parte) / suma : 0
    for (const quien of r.gente) reparto.push({ quien, rol: r.rol, toca: Math.floor(bolsa / r.gente.length) })
  }

  // Conviene revisar a quien le pasa mucho más que a los demás: al menos dos mesas sin
  // propina, y el doble de la proporción de sus compañeros (o una de cada cuatro, lo que sea
  // más alto). Se compara contra los demás, no contra el total, para que con pocos meseros
  // sus propias mesas no le suban la vara.
  const mesasTodas = meseros.reduce((s, m) => s + m.mesas, 0)
  const sinTodas = meseros.reduce((s, m) => s + m.sin.length, 0)
  const porRevisar = meseros
    .filter((m) => {
      const otras = mesasTodas - m.mesas
      const delResto = otras ? (sinTodas - m.sin.length) / otras : 0
      return m.sin.length >= 2 && m.parteSin > Math.max(delResto * 2, 0.25)
    })
    .map((m) => m.mesero)

  return { meseros, fondo, reparto, repartido: reparto.reduce((s, r) => s + r.toca, 0), porRevisar }
}

// ───────────────────────── El cierre ─────────────────────────

/**
 * A quién le toca cada tarea de cierre hoy. Rota por día entre quienes están en turno y
 * tienen ese rol, así se sabe desde antes y nadie lo discute.
 * `presentes`: nombres de quienes trabajan hoy. `dia`: un número que cambia cada día.
 * Si hoy no vino nadie de un rol, su tarea le toca a alguien de los presentes y se marca.
 */
export function repartoCierre(op, presentes, dia) {
  const aqui = op.equipo.filter((p) => !presentes || presentes.includes(p.nombre))
  const cuenta = new Map()
  return (op.reglas.cierre || []).map((t) => {
    const delRol = aqui.filter((p) => p.rol === t.rol)
    const suplen = aqui.filter((p) => p.rol !== 'encargado')
    const gente = delRol.length ? delRol : suplen
    const i = cuenta.get(t.rol) || 0
    cuenta.set(t.rol, i + 1)
    const quien = gente.length ? gente[(dia + i) % gente.length].nombre : ''
    return { tarea: t.tarea, rol: t.rol, quien, suple: !delRol.length && !!quien }
  })
}

/**
 * Cuando hay poca gente es buen momento para la limpieza a fondo. Con una de cada cuatro
 * mesas ocupadas o menos, sugiere la tarea que toca (rota por día).
 */
export function horaFloja(op, ocupadas, dia) {
  const fondo = op.reglas.fondo || []
  if (!fondo.length || !op.mesas.length) return null
  if (ocupadas / op.mesas.length > 0.25) return null
  return fondo[dia % fondo.length]
}

// ───────────────────────── Reconocimientos ─────────────────────────

/**
 * Quién va ganando cada reconocimiento del mes, solo de los que el negocio tiene activos.
 * `datos`: { entradas: [{ quien, tarde }], apoyos: [{ quien }], ventas: [{ quien, total }] }
 *   tarde: minutos de retraso de esa entrada (0 = a tiempo).
 * Devuelve [{ id, nombre, gana, tabla: [{ quien, valor, texto }] }]
 */
export function reconocimientos(op, datos = {}) {
  const act = op.reglas.reconocimientos || {}
  const r = []
  const tabla = (m, texto, mayor = true) => [...m.entries()].map(([quien, valor]) => ({ quien, valor, texto: texto(valor) })).sort((a, b) => (mayor ? b.valor - a.valor : a.valor - b.valor))
  if (act.puntualidad) {
    const dias = new Map()
    const aTiempo = new Map()
    for (const e of datos.entradas || []) {
      dias.set(e.quien, (dias.get(e.quien) || 0) + 1)
      if (!(e.tarde > 0)) aTiempo.set(e.quien, (aTiempo.get(e.quien) || 0) + 1)
    }
    const pct = new Map([...dias].map(([q, d]) => [q, Math.round(((aTiempo.get(q) || 0) / d) * 100)]))
    const t = tabla(pct, (v) => `${v} % de sus días a tiempo`)
    r.push({ id: 'puntualidad', nombre: 'Puntualidad', gana: t[0]?.quien || '', tabla: t })
  }
  if (act.apoyo) {
    const n = new Map()
    for (const a of datos.apoyos || []) n.set(a.quien, (n.get(a.quien) || 0) + 1)
    const t = tabla(n, (v) => `${v} ${v === 1 ? 'vez apoyó' : 'veces apoyó'} a otra mesa`)
    r.push({ id: 'apoyo', nombre: 'Quien más apoya', gana: t[0]?.quien || '', tabla: t })
  }
  if (act.venta) {
    const n = new Map()
    for (const v of datos.ventas || []) n.set(v.quien, (n.get(v.quien) || 0) + (v.total || 0))
    const t = tabla(n, (v) => `$${Math.round(v).toLocaleString('es-MX')} vendidos`)
    r.push({ id: 'venta', nombre: 'Quien más vende', gana: t[0]?.quien || '', tabla: t })
  }
  return r
}
