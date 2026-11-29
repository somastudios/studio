// Prueba el conector «Soma CRM» con una base simulada: protocolo, llave, no duplicar y validaciones.
//   node --experimental-strip-types --no-warnings scripts/conector.mjs
import fs from 'node:fs'

const fuente = fs.readFileSync(new URL('../supabase/functions/mcp/index.ts', import.meta.url), 'utf8').replace("import { createClient } from 'jsr:@supabase/supabase-js@2'", 'const createClient = globalThis.__cliente')
fs.writeFileSync(new URL('./_mcp-copia.ts', import.meta.url), fuente)

// ── una base de mentira, suficiente para lo que usa el conector ──
const T = { prospectos: [{ id: 'p0', negocio: 'La Casona', telefono: '3411112222', nicho: 'restaurante', etapa: 'visitado', eliminado: null, actualizado: '1' }], citas: [], bitacora: [], membresias: [{ id: 'm0', prospecto_id: 'p0', modalidad: 'mensual', monto: 1800, vence: '2020-01-01', estado: 'activa', eliminado: null }] }
let serie = 1
const consulta = (tabla) => {
  let filas = T[tabla]
  let modo = 'select'
  let cambios = null
  const q = {
    select: () => q,
    is: (c, v) => ((filas = filas.filter((f) => (f[c] ?? null) === v)), q),
    eq: (c, v) => ((filas = filas.filter((f) => f[c] === v)), q),
    in: (c, v) => ((filas = filas.filter((f) => v.includes(f[c]))), q),
    gte: () => q,
    lte: () => q,
    or: () => q,
    order: () => q,
    limit: () => q,
    insert: (o) => ((modo = 'insert'), (cambios = { id: `n${serie++}`, eliminado: null, ...o }), T[tabla].push(cambios), (filas = [cambios]), q),
    update: (o) => ((modo = 'update'), (cambios = o), q),
    single: async () => (modo === 'update' && filas.forEach((f) => Object.assign(f, cambios)), { data: filas[0], error: null }),
    maybeSingle: async () => (modo === 'update' && filas.forEach((f) => Object.assign(f, cambios)), { data: filas[0] || null, error: null }),
    then: (ok) => ok({ data: filas, error: null }),
  }
  return q
}
globalThis.__cliente = () => ({ from: consulta, rpc: async (_n, { p_llave }) => ({ data: p_llave === 'soma_buena' }) })
let servidor
globalThis.Deno = { env: { get: () => 'x' }, serve: (fn) => (servidor = fn) }
await import('./_mcp-copia.ts')

const pide = async (llave, cuerpo, metodo = 'POST') => {
  const r = await servidor(new Request(`https://x.supabase.co/functions/v1/mcp/${llave}`, { method: metodo, body: metodo === 'POST' ? JSON.stringify(cuerpo) : undefined }))
  return { status: r.status, j: r.status === 202 ? null : await r.json() }
}
const herramienta = async (name, args) => {
  const { j } = await pide('soma_buena', { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
  return { error: !!j.result.isError, r: j.result.isError ? j.result.content[0].text : JSON.parse(j.result.content[0].text) }
}
const ok = (que, cond) => console.log(cond ? 'bien ' : 'MAL  ', que)

ok('sin llave no entra', (await pide('nada', { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status === 401)
ok('GET no se acepta', (await pide('soma_buena', null, 'GET')).status === 405)
const ini = await pide('soma_buena', { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })
ok('initialize contesta con su nombre', ini.j.result.serverInfo.name === 'soma-crm' && ini.j.result.protocolVersion === '2025-06-18')
ok('las notificaciones no esperan respuesta', (await pide('soma_buena', { jsonrpc: '2.0', method: 'notifications/initialized' })).status === 202)
const lista = (await pide('soma_buena', { jsonrpc: '2.0', id: 2, method: 'tools/list' })).j.result.tools
ok(`ofrece ${lista.length} acciones y ninguna borra`, lista.length === 9 && !lista.some((t) => /borr|elimin|delete/i.test(t.name)))
const alta = await herramienta('agregar_prospectos', { prospectos: [{ negocio: 'Tacos El Güero', giro: 'taqueria', telefono: '341 555 0101', direccion: 'Av. Reforma 12' }, { negocio: 'la casona' }, { negocio: 'Otro nombre', telefono: '(341) 111-2222' }, { negocio: 'Lavandería Sol', giro: 'lavanderia' }] })
ok('agrega los nuevos y salta los repetidos por nombre y por teléfono', alta.r.agregados === 2 && alta.r.saltados === 2 && alta.r.etapa === 'Por visitar')
ok('un giro que no existe entra como «Otro giro» con su nombre', T.prospectos.find((p) => p.negocio === 'Lavandería Sol').nicho === 'general' && T.prospectos.find((p) => p.negocio === 'Lavandería Sol').nicho_otro === 'lavanderia')
ok('el teléfono queda en diez dígitos', T.prospectos.find((p) => p.negocio === 'Tacos El Güero').telefono === '3415550101')
const nuevo = T.prospectos.find((p) => p.negocio === 'Tacos El Güero').id
ok('una etapa inventada se rechaza', (await herramienta('actualizar_prospecto', { id: nuevo, etapa: 'ganado' })).error)
const mov = await herramienta('actualizar_prospecto', { id: nuevo, etapa: 'visitado', proxima_accion: 'Llamar' })
ok('cambia de etapa y lo deja en la bitácora', mov.r.etapa === 'Visitado' && T.bitacora.some((b) => b.tipo === 'etapa' && b.prospecto_id === nuevo))
ok('una fecha mala no agenda', (await herramienta('agendar_cita', { prospecto_id: nuevo, inicio: 'mañana' })).error)
const cita = await herramienta('agendar_cita', { prospecto_id: nuevo, inicio: '2026-12-02T17:00:00-06:00' })
ok('agenda con 45 minutos y el negocio de lugar', cita.r.minutos === 45 && cita.r.lugar === 'Tacos El Güero')
ok('anotar exige un prospecto que exista', (await herramienta('anotar', { prospecto_id: 'nadie', texto: 'hola' })).error)
const cob = await herramienta('ver_cobranza', {})
ok('la cobranza marca la membresía vencida', cob.r.vencidas.length === 1 && cob.r.vencidas[0].negocio === 'La Casona')
const res = await herramienta('resumen', {})
ok('el resumen cuenta por etapa', res.r.prospectos_por_etapa['Por visitar'] === 1 && res.r.prospectos_por_etapa['Visitado'] === 2)
ok('una acción que no existe da error legible', (await herramienta('borrar_todo', {})).error)

fs.rmSync(new URL('./_mcp-copia.ts', import.meta.url), { force: true })
