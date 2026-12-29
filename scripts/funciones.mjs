// Las siete funciones del servidor, las de verdad, contra un Postgres de verdad y un Stripe de mentira.
//   node scripts/funciones.mjs
// Corren en Deno, igual que en Supabase, con las migraciones del repo (scripts/lib/nube.mjs). No toca
// la base real ni la cuenta de Stripe. La primera vez npx baja Deno, después tarda unos segundos.
import { createHmac, webcrypto } from 'node:crypto'
import { spawn } from 'node:child_process'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { crearNube, jwt } from './lib/nube.mjs'

let bien = 0
const fallas = []
const cierto = (x, t) => {
  if (x) bien++
  else fallas.push(t)
  console.log(`  ${x ? '✓' : '✗'} ${t}`)
}
const t0 = Date.now()

// ── Un Stripe de mentira ──
const LLAVE = 'sk_test_buena123'
const CORTA = 'rk_test_corta123' // restringida: cobra, pero no puede ver la cuenta ni activar avisos
const FIRMA = 'whsec_prueba'
const cobros = []
const avisos = [{ id: 'we_viejo', url: '', status: 'enabled' }, { id: 'we_ajeno', url: 'https://otro.mx/avisos', status: 'enabled' }]
const stripe = http.createServer((q, r) => {
  let cuerpo = ''
  q.on('data', (d) => (cuerpo += d))
  q.on('end', () => {
    const di = (s, o) => r.writeHead(s, { 'content-type': 'application/json' }).end(JSON.stringify(o))
    const llave = (q.headers.authorization || '').replace('Bearer ', '')
    const ruta = q.url.replace('/v1/', '').split('?')[0]
    const p = Object.fromEntries(new URLSearchParams(cuerpo))
    if (![LLAVE, CORTA].includes(llave)) return di(401, { error: { message: 'Invalid API Key provided' } })
    if (ruta === 'balance') return di(200, { object: 'balance' })
    if (ruta === 'checkout/sessions') {
      if (Number(p['line_items[0][price_data][unit_amount]']) < 1000) return di(400, { error: { message: 'El monto mínimo es de $10.00 mxn' } })
      cobros.push(p)
      return di(200, { id: `cs_${cobros.length}`, url: `https://checkout.stripe.com/c/cs_${cobros.length}` })
    }
    if (llave === CORTA) return di(403, { error: { message: 'The provided key does not have the required permissions' } })
    if (ruta === 'account') return di(200, { settings: { dashboard: { display_name: 'Soma' } } })
    if (ruta === 'webhook_endpoints' && q.method === 'GET') return di(200, { data: avisos })
    if (ruta === 'webhook_endpoints') return avisos.push({ id: `we_${avisos.length}`, url: p.url, status: 'enabled' }), di(200, { ...avisos.at(-1), secret: FIRMA })
    const w = avisos.find((x) => ruta === `webhook_endpoints/${x.id}`)
    if (w && p.disabled === 'true') w.status = 'disabled'
    return di(w ? 200 : 404, w || {})
  })
})
await new Promise((ok) => stripe.listen(0, '127.0.0.1', ok))

// ── La nube y las funciones ──
const nube = await crearNube()
const BASE = await nube.sirve()
const { sql } = nube
avisos[0].url = `${BASE}/functions/v1/stripe-webhook`
const deno = spawn('npx', ['--yes', 'deno@2.9.9', 'run', '--quiet', '--no-config', '--node-modules-dir=none', '--allow-net', '--allow-env', '--allow-read', fileURLToPath(new URL('./lib/funciones.ts', import.meta.url))], {
  detached: true,
  env: { ...process.env, DENO_NO_PACKAGE_JSON: '1', DENO_NO_UPDATE_CHECK: '1', DENO_TLS_CA_STORE: 'system', NO_COLOR: '1', SUPABASE_URL: BASE, SUPABASE_SERVICE_ROLE_KEY: jwt({ role: 'service_role' }), STRIPE_FALSO: `http://127.0.0.1:${stripe.address().port}` },
})
const quejas = []
deno.stderr.on('data', (d) => quejas.push(String(d)))
const apaga = (codigo) => {
  try {
    process.kill(-deno.pid)
  } catch {}
  process.exit(codigo)
}
const F = await new Promise((ok) => {
  let todo = ''
  deno.stdout.on('data', (d) => {
    todo += d
    const m = todo.match(/LISTO (\d+)/)
    if (m) ok(`http://127.0.0.1:${m[1]}/functions/v1/`)
  })
  deno.on('exit', () => ok(''))
})
if (!F) {
  console.log(`Deno no arrancó:\n${quejas.join('').slice(-1500)}`)
  apaga(1)
}

const llama = async (ruta, cuerpo, cab = {}, metodo = 'POST') => {
  const r = await fetch(F + ruta, { method: metodo, redirect: 'manual', headers: { 'content-type': 'application/json', ...cab }, body: metodo === 'POST' ? (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo ?? {})) : undefined })
  const t = await r.text()
  let j = null
  try {
    j = JSON.parse(t)
  } catch {}
  return { s: r.status, j, t, donde: r.headers.get('location') }
}
const uno = async (q, v) => (await sql(q, v))[0]
const dia = (n = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date(Date.now() + n * 864e5))
const fecha = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d)
const meses = (desde, n) => {
  const [a, m, d] = desde.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1 + n, Math.min(d, new Date(Date.UTC(a, m + n, 0)).getUTCDate()))).toISOString().slice(0, 10)
}
let dali
let negocio

/** Un navegador de mentira que recibe avisos: sus llaves, y cómo abre lo que le llega (RFC 8291). */
async function navegador() {
  const { subtle } = webcrypto, k = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const publica = Buffer.from(await subtle.exportKey('raw', k.publicKey)), secreto = Buffer.from(webcrypto.getRandomValues(new Uint8Array(16)))
  const deriva = async (sal, base, info, n) => Buffer.from(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await subtle.importKey('raw', base, 'HKDF', false, ['deriveBits']), n * 8))
  return {
    llaves: { p256dh: publica.toString('base64url'), auth: secreto.toString('base64url') },
    async abre(c) {
      const sal = c.subarray(0, 16), n = c[20], suya = c.subarray(21, 21 + n)
      const comun = Buffer.from(await subtle.deriveBits({ name: 'ECDH', public: await subtle.importKey('raw', suya, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, k.privateKey, 256))
      const base = await deriva(secreto, comun, Buffer.concat([Buffer.from('WebPush: info\0'), publica, suya]), 32)
      const llave = await subtle.importKey('raw', await deriva(sal, base, Buffer.from('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt'])
      const t = Buffer.from(await subtle.decrypt({ name: 'AES-GCM', iv: await deriva(sal, base, Buffer.from('Content-Encoding: nonce\0'), 12) }, llave, c.subarray(21 + n)))
      return JSON.parse(t.subarray(0, t.lastIndexOf(2)).toString())
    },
  }
}

const casos = {
  'Las cuentas del equipo': async () => {
    const alta = (o) => llama('unirse', { nombre: 'Dalí', correo: 'dali@soma.mx', clave: 'clave-larga', codigo: 'soma-prueba', ...o })
    cierto((await alta({ codigo: 'otro' })).j.error === 'codigo' && !(await sql('select 1 from auth.users')).length, 'con otro código no entra nadie')
    cierto((await alta({ clave: 'corta' })).j.error === 'corta', 'una contraseña de menos de ocho no pasa')
    cierto((await alta({ nombre: '' })).s === 400, 'sin nombre no pasa')
    cierto((await alta()).j.ok && (await uno('select rol from public.equipo')).rol === 'admin', 'la primera cuenta administra')
    cierto((await alta({ nombre: 'Alex', correo: 'alex@soma.mx' })).j.ok && (await uno(`select rol from public.equipo where nombre = 'Alex'`)).rol === 'miembro', 'la segunda es del equipo')
    cierto((await alta()).j.error === 'existe', 'un correo que ya está lo dice')
    const x = await uno(`select id, email from auth.users where email = 'dali@soma.mx'`)
    dali = { authorization: `Bearer ${jwt({ sub: x.id, email: x.email, role: 'authenticated' })}` }
  },

  'El timbre de la web': async () => {
    const llegaron = []
    const servicio = http.createServer((q, r) => {
      const p = []
      q.on('data', (d) => p.push(d))
      q.on('end', () => (llegaron.push({ ruta: q.url, cab: q.headers, cuerpo: Buffer.concat(p) }), r.writeHead(q.url === '/viejo' ? 410 : 201).end()))
    })
    await new Promise((ok) => servicio.listen(0, '127.0.0.1', ok))
    const S = `http://127.0.0.1:${servicio.address().port}`
    const timbre = (await uno(`select valor from privado.config where clave = 'web_timbre'`)).valor
    const toca = (o, t = timbre) => llama('aviso-web', o, { 'x-timbre': t })
    cierto((await toca({ id: 'x', negocio: 'Tacos' }, 'otro')).s === 403, 'con un timbre inventado no suena nada')
    cierto((await llama('aviso-web', { accion: 'llave' })).s === 401, 'y sin sesión no da su llave')
    const l1 = (await llama('aviso-web', { accion: 'llave' }, dali)).j.publica, l2 = (await llama('aviso-web', { accion: 'llave' }, dali)).j.publica
    cierto(Buffer.from(l1, 'base64url').length === 65 && l1 === l2, 'la llave se crea una vez y es la misma siempre')
    cierto((await toca({ id: 'x', negocio: 'Tacos' })).j.avisados === 0, 'sin teléfonos anotados no truena')
    const mio = await navegador()
    for (const e of ['/mio', '/viejo']) await sql('insert into public.web_telefonos (quien, endpoint, llaves) values ($1, $2, $3)', ['Dalí', S + e, JSON.stringify(mio.llaves)])
    const r = await toca({ id: 'abc', negocio: 'Tacos El Güero', completo: true, telefono: '3411234567' })
    const x = llegaron.find((q) => q.ruta === '/mio')
    cierto(r.j.avisados === 1 && x, 'le llega al teléfono anotado')
    const a = await mio.abre(x.cuerpo)
    cierto(a.titulo === 'Tacos El Güero terminó su diagnóstico' && a.ruta === '#/crm/web/abc', 'el aviso se abre con las llaves de ese navegador y dice de quién es')
    cierto(!JSON.stringify(a).includes('341') && !x.cuerpo.includes('Tacos'), 'va cifrado y no lleva el teléfono de nadie')
    const [, t, k] = x.cab.authorization.match(/^vapid t=([^,]+), k=(.+)$/), [h, p, s] = t.split('.')
    const jwk = await webcrypto.subtle.importKey('raw', Buffer.from(k, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    const buena = await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, jwk, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${p}`))
    cierto(buena && k === l1 && JSON.parse(Buffer.from(p, 'base64url')).aud === S, 'va firmado con la llave de Soma')
    cierto((await sql('select endpoint from public.web_telefonos')).length === 1, 'un teléfono que ya no existe se borra de la lista')
    cierto((await llama('aviso-web', { accion: 'prueba', endpoint: S + '/mio' }, dali)).j.ok && llegaron.length === 3, 'se puede mandar uno de prueba')
    servicio.close()
  },

  'Claude en el CRM': async () => {
    const quien = { role: 'authenticated', sub: (await uno(`select id from public.equipo where nombre = 'Dalí'`)).id }
    const llave = (await nube.como(quien, (tx) => tx.query('select public.generar_llave_conector() k'))).rows[0].k
    const pide = (method, params, k = llave) => llama(`mcp/${k}`, { jsonrpc: '2.0', id: 1, method, params })
    const usa = async (name, args = {}) => {
      const { j } = await pide('tools/call', { name, arguments: args })
      return { mal: !!j.result.isError, r: j.result.isError ? j.result.content[0].text : JSON.parse(j.result.content[0].text) }
    }
    cierto((await pide('tools/list', {}, 'soma_inventada')).s === 401 && (await llama(`mcp/${llave}`, null, {}, 'GET')).s === 405, 'sin una llave buena no entra')
    const ini = (await pide('initialize', { protocolVersion: '2025-06-18' })).j.result
    cierto(ini.serverInfo.name === 'soma-crm' && ini.protocolVersion === '2025-06-18', 'se presenta')
    cierto((await llama(`mcp/${llave}`, { jsonrpc: '2.0', method: 'notifications/initialized' })).s === 202, 'los avisos no esperan respuesta')
    const lista = (await pide('tools/list')).j.result.tools
    cierto(lista.length > 10 && !lista.some((t) => /borr|elimin|delete/i.test(t.name)), `ofrece ${lista.length} acciones y ninguna borra`)
    cierto((await usa('resumen')).r.agenda.citas.length === 0, 'con el CRM vacío el resumen contesta')

    const alta = await usa('agregar_prospectos', {
      prospectos: [
        { negocio: 'Tacos El Güero', giro: 'taqueria', telefono: '+52 341 555 0101', direccion: 'Av. Reforma 12, Centro', redes: '@tacosguero', mejor_hora: 'de 4 a 6', origen: 'redes' },
        { negocio: 'La Casona', giro: 'restaurante', telefono: '3411112222', contacto: 'Rosa Elizondo' },
        { negocio: 'tacos el guero' },
        { negocio: 'Otro nombre', telefono: '(341) 111-2222' },
        { negocio: 'Lavandería Sol', giro: 'lavanderia' },
        { negocio: '' },
      ],
    })
    cierto(alta.r.agregados === 3 && alta.r.saltados === 3, 'agrega los nuevos y salta los repetidos por nombre y por teléfono')
    const guero = await uno(`select * from public.prospectos where negocio = 'Tacos El Güero'`)
    cierto(guero.telefono === '3415550101' && guero.redes === '@tacosguero' && guero.origen === 'redes' && guero.etapa === 'nuevo', 'los datos quedan donde el CRM los busca')
    const sol = await uno(`select nicho, nicho_otro from public.prospectos where negocio = 'Lavandería Sol'`)
    cierto(sol.nicho === 'general' && sol.nicho_otro === 'lavanderia', 'un giro que no está en la lista entra como «Otro giro»')
    cierto((await usa('buscar_prospectos', { texto: 'Reforma 12, (Centro)' })).r.encontrados === 1, 'busca por dirección, con comas y paréntesis')
    cierto((await usa('buscar_prospectos', { texto: 'el guero' })).r.prospectos[0]?.negocio === 'Tacos El Güero' && !(await usa('buscar_prospectos', { texto: 'el guera' })).r.encontrados, 'encuentra aunque falten los acentos')
    cierto((await usa('buscar_prospectos', { etapa: 'nuevo', giro: 'restaurante' })).r.prospectos[0]?.negocio === 'La Casona', 'busca por etapa y por giro')
    negocio = (await uno(`select id from public.prospectos where negocio = 'La Casona'`)).id

    const mov = await usa('actualizar_prospecto', { id: guero.id, etapa: 'visitado', proxima_accion: 'Llamar', proxima_fecha: dia(2) })
    cierto(mov.r.etapa === 'Visitado' && (await sql(`select 1 from public.bitacora where tipo = 'etapa' and prospecto_id = $1`, [guero.id])).length === 1, 'cambia la etapa y lo deja en la bitácora')
    cierto((await usa('actualizar_prospecto', { id: guero.id, etapa: 'ganado' })).mal, 'una etapa inventada no pasa')
    cierto(/No existe/.test((await usa('actualizar_prospecto', { id: 'nadie', notas: 'x' })).r), 'un negocio que no existe lo dice claro')
    cierto((await usa('anotar', { prospecto_id: guero.id, texto: 'Le gustó la demo.' })).r.anotado, 'deja una nota')

    cierto((await usa('agendar_cita', { prospecto_id: guero.id, inicio: 'mañana' })).mal, 'una fecha mala no agenda')
    const cita = (await usa('agendar_cita', { prospecto_id: guero.id, inicio: `${dia(1)}T20:30:00-06:00` })).r
    cierto(cita.minutos === 45 && cita.lugar === 'Tacos El Güero', 'agenda con 45 minutos y en el negocio')
    cierto((await usa('ver_agenda', { desde: dia(1), hasta: dia(1) })).r.citas.length === 1 && !(await usa('ver_agenda', { desde: dia(2), hasta: dia(2) })).r.citas.length, 'una cita de noche sale en su día, no en el siguiente')
    cierto((await usa('mover_cita', { id: cita.id, estado: 'confirmada' })).r.estado === 'confirmada', 'confirma la cita')

    const tarea = (await usa('agregar_tarea', { texto: 'Mandar el menú', prospecto_id: guero.id, quien: 'Dali' })).r
    cierto(tarea.para === dia() && tarea.quien === 'dali', 'un pendiente sin fecha es para hoy')
    cierto((await usa('ver_tareas', { quien: 'dali' })).r.pendientes === 1 && (await usa('ver_tareas', { quien: 'alex' })).r.pendientes === 0, 'cada quien ve los suyos')
    cierto((await usa('terminar_tarea', { id: tarea.id })).r.hecha && (await usa('ver_tareas')).r.pendientes === 0, 'lo terminado sale de la lista')

    const mem = (modalidad, vence, estado = 'activa') => sql(`insert into public.membresias (prospecto_id, modalidad, monto, vence, estado) values ($1, $2, 1500, $3, $4) returning id`, [negocio, modalidad, vence, estado])
    await mem('mensual', dia(-3))
    await mem('mensual', dia(4))
    await mem('anual', dia(200))
    await mem('contado', null)
    await mem('prueba', dia(-10))
    const cob = (await usa('ver_cobranza')).r
    cierto(cob.vencidas.length === 1 && cob.por_vencer.length === 1 && cob.al_corriente === 1 && cob.pagos_unicos_pendientes.length === 1, 'la cobranza separa lo vencido, lo que está por vencer y los pagos únicos')
    cierto(!cob.vencidas.some((m) => m.modalidad === 'prueba') && cob.pruebas_terminadas?.length === 1, 'una prueba que terminó no se cobra como vencida')
    const res = (await usa('resumen')).r
    cierto(res.prospectos_por_etapa['Por visitar'] === 2 && res.prospectos_por_etapa.Visitado === 1, 'el resumen cuenta por etapa')
    cierto((await usa('borrar_todo')).mal, 'una acción que no existe da un error legible')
    await sql(`insert into public.prospectos (negocio, etapa) select 'Relleno ' || n, 'pausa' from generate_series(1, 1500) n`)
    cierto((await usa('resumen')).r.prospectos_por_etapa['En pausa'] === 1500 && (await usa('agregar_prospectos', { prospectos: [{ negocio: 'Relleno 7' }, { negocio: 'relleno 1500' }] })).r.saltados === 2, 'con más de mil negocios cuenta todos y no duplica')
    await sql(`delete from public.prospectos where etapa = 'pausa'`)

    await nube.como(quien, (tx) => tx.query('select public.anular_llave_conector()'))
    cierto((await pide('tools/list')).s === 401, 'al anular la llave deja de entrar')
    await sql('delete from public.membresias')
  },

  'Los sistemas entregados': async () => {
    const [s] = await sql(`insert into public.sistemas (prospecto_id, nombre, estado, llave) values ($1, 'Menú de La Casona', 'activo', 'llave-casona') returning id, actualizado`, [negocio])
    const pregunta = async (mas) => (await llama('connect', { accion: 'ping', url: 'https://lacasona.mx', version: '1.2', ...mas }, { 'x-soma-key': 'llave-casona' })).j
    cierto((await llama('connect', {})).s === 401 && (await llama('connect', {}, { 'x-soma-key': 'otra' })).s === 401, 'sin su llave no contesta')
    cierto((await pregunta()).estado === 'sin_membresia', 'sin membresía lo dice')
    const x = await uno('select * from public.sistemas where id = $1', [s.id])
    cierto(x.ultima_senal && x.version === '1.2' && x.ultima_url === 'https://lacasona.mx' && +x.actualizado === +s.actualizado, 'deja su señal sin pisar lo que se edite en el CRM')
    const [m] = await sql(`insert into public.membresias (prospecto_id, sistema_id, modalidad, monto, vence, estado) values ($1, $2, 'mensual', 1500, $3, 'activa') returning id`, [negocio, s.id, dia(20)])
    const con = async (o) => {
      for (const [k, v] of Object.entries(o)) await sql(`update public.membresias set ${k} = $1, actualizado = now() where id = $2`, [v, m.id])
      return pregunta()
    }
    const al = await pregunta()
    cierto(al.estado === 'activa' && al.dias === 20, 'al corriente, con sus días')
    cierto((await con({ vence: dia(5) })).estado === 'por_vencer', 'avisa cuando falta poco')
    cierto((await con({ vence: dia(0) })).estado === 'por_vencer', 'el día que vence todavía sirve')
    cierto((await con({ vence: dia(-1) })).estado === 'vencida', 'al día siguiente ya venció')
    cierto((await con({ modalidad: 'prueba', vence: dia(3) })).estado === 'prueba', 'una prueba se dice prueba')
    cierto((await con({ modalidad: 'contado', vence: null })).estado === 'activa', 'lo pagado de una vez no vence')
    await sql(`update public.sistemas set estado = 'suspendido', actualizado = now() where id = $1`, [s.id])
    cierto((await pregunta()).estado === 'suspendido', 'suspendido manda sobre lo demás')
    await llama('connect', { accion: 'evento', tipo: 'venta', texto: 'Primer pedido por la página' }, { 'x-soma-key': 'llave-casona' })
    cierto((await uno(`select texto from public.bitacora where tipo = 'sistema'`))?.texto === 'Primer pedido por la página', 'lo que reporta queda en la bitácora')
    await sql('delete from public.membresias')
  },

  'Los pagos con tarjeta': async () => {
    const conecta = (o, cab = dali) => llama('stripe-config', o, cab)
    cierto((await conecta({ accion: 'guardar', llave: LLAVE }, {})).s === 401, 'sin sesión no se conecta')
    const fuera = { authorization: `Bearer ${jwt({ sub: '00000000-0000-4000-8000-000000000000', role: 'authenticated' })}` }
    cierto((await conecta({ accion: 'guardar', llave: LLAVE }, fuera)).s === 403, 'alguien que no es del equipo tampoco')
    cierto((await conecta({})).j.conectado === false, 'antes de conectar lo dice')
    cierto(/no parece/.test((await conecta({ accion: 'guardar', llave: 'pk_test_1' })).j.error) && /no reconoce/.test((await conecta({ accion: 'guardar', llave: 'sk_test_mala' })).j.error), 'una llave equivocada se rechaza')
    const corta = (await conecta({ accion: 'guardar', llave: CORTA })).j
    cierto(corta.conectado && !corta.webhook && corta.nota, 'una llave restringida se conecta y avisa lo que falta')
    const c = (await conecta({ accion: 'guardar', llave: LLAVE })).j
    cierto(c.conectado && c.webhook && c.cuenta === 'Soma' && c.modo === 'prueba', 'con la llave buena se conecta y activa los avisos')
    cierto(avisos[0].status === 'disabled' && avisos[1].status === 'enabled', 'apaga el aviso viejo de Soma y no toca los demás')
    const publico = JSON.stringify(await sql('select * from public.ajustes'))
    cierto(!publico.includes(LLAVE) && !publico.includes(FIRMA) && !JSON.stringify(c).includes(LLAVE), 'la llave no se ve en ningún lado')

    const [m] = await sql(`insert into public.membresias (prospecto_id, modalidad, monto, vence, estado) values ($1, 'mensual', 1500, $2, 'activa') returning id`, [negocio, dia(10)])
    const pago = async (o = {}) => {
      const f = { prospecto_id: negocio, membresia_id: m.id, concepto: 'Membresía mensual', monto: 1500, estado: 'pendiente', actualizado: new Date(), ...o }
      return uno(`insert into public.pagos (${Object.keys(f)}) values (${Object.keys(f).map((_, i) => '$' + (i + 1))}) returning *`, Object.values(f))
    }
    const p1 = await pago()
    cierto((await llama('cobro', { pago_id: p1.id })).s === 401, 'sin sesión no se crea un cobro')
    cierto((await llama('cobro', { pago_id: '00000000-0000-4000-8000-000000000001' }, dali)).s === 404, 'un pago que no ha subido lo explica')
    cierto((await llama('cobro', { pago_id: (await pago({ monto: 0 })).id }, dali)).s === 400, 'sin monto no hay enlace')
    cierto(/monto mínimo/.test((await llama('cobro', { pago_id: (await pago({ monto: 5 })).id }, dali)).j.error), 'si Stripe no lo acepta, dice por qué')
    const e = (await llama('cobro', { pago_id: p1.id }, dali)).j
    const s1 = cobros.at(-1)
    cierto(e.url === 'https://checkout.stripe.com/c/cs_1' && s1['line_items[0][price_data][unit_amount]'] === '150000' && s1.mode === 'payment', 'el enlace cobra lo que dice el pago')
    cierto(s1.success_url.endsWith(`/recibo/#${p1.id}`), 'al pagar, el cliente cae en su recibo')
    cierto((await uno('select enlace from public.pagos where id = $1', [p1.id])).enlace === e.url, 'el enlace queda guardado en el pago')
    const p2 = await pago()
    await llama('cobro', { pago_id: p2.id, recurrente: true }, dali)
    const s2 = cobros.at(-1)
    cierto(s2.mode === 'subscription' && s2['line_items[0][price_data][recurring][interval_count]'] === '1' && s2['subscription_data[metadata][membresia_id]'] === m.id, 'la renovación automática va por mes')

    const avisa = (type, object, secreto = FIRMA, t = Math.floor(Date.now() / 1000)) => {
      const cuerpo = JSON.stringify({ type, data: { object } })
      return llama('stripe-webhook', cuerpo, { 'stripe-signature': `t=${t},v1=${createHmac('sha256', secreto).update(`${t}.${cuerpo}`).digest('hex')}` })
    }
    const lee = (id) => uno('select * from public.pagos where id = $1', [id])
    const membresia = () => uno('select * from public.membresias where id = $1', [m.id])
    const pagada = { client_reference_id: p1.id, metadata: { pago_id: p1.id }, payment_status: 'paid', payment_intent: 'pi_1', customer: 'cus_1' }
    cierto((await avisa('checkout.session.completed', pagada, 'whsec_otra')).s === 400 && (await avisa('checkout.session.completed', pagada, FIRMA, 1000)).s === 400, 'un aviso sin firma buena, o viejo, no hace nada')
    cierto((await lee(p1.id)).estado === 'pendiente', 'el pago sigue pendiente')
    await avisa('checkout.session.completed', { ...pagada, payment_status: 'unpaid' })
    cierto((await lee(p1.id)).estado === 'pendiente', 'un pago que Stripe todavía no cobra no se confirma')
    await avisa('checkout.session.completed', pagada)
    const x1 = await lee(p1.id)
    const hasta = meses(dia(10), 1)
    cierto(x1.estado === 'confirmado' && fecha(x1.cubre_hasta) === hasta && fecha((await membresia()).vence) === hasta, 'al pagar se confirma y la membresía avanza un mes')
    await avisa('checkout.session.completed', pagada)
    cierto(fecha((await membresia()).vence) === hasta && (await sql(`select 1 from public.bitacora where quien = 'Stripe'`)).length === 1, 'si Stripe avisa dos veces, solo cuenta una')

    // El teléfono que guardó este pago va una hora adelantado.
    const p3 = await pago({ actualizado: new Date(Date.now() + 36e5) })
    await sql(`update public.membresias set notas = 'Editada', actualizado = $1 where id = $2`, [new Date(Date.now() + 36e5), m.id])
    const e3 = (await llama('cobro', { pago_id: p3.id }, dali)).j
    cierto((await lee(p3.id)).enlace === e3.url, 'con un reloj adelantado el enlace también se guarda')
    await avisa('checkout.session.completed', { ...pagada, client_reference_id: p3.id, metadata: { pago_id: p3.id }, subscription: 'sub_1' })
    cierto((await lee(p3.id)).estado === 'confirmado' && fecha((await membresia()).vence) === meses(hasta, 1), 'y el pago se confirma')
    cierto((await membresia()).auto === true && (await membresia()).stripe_suscripcion === 'sub_1', 'la renovación automática queda anotada')

    const factura = { id: 'in_1', subscription: 'sub_1', billing_reason: 'subscription_cycle', amount_paid: 150000, currency: 'mxn' }
    await avisa('invoice.paid', { ...factura, id: 'in_0', billing_reason: 'subscription_create' })
    cierto(!(await sql(`select 1 from public.pagos where stripe_id = 'in_0'`)).length, 'la primera factura no se cuenta doble')
    await avisa('invoice.paid', factura)
    await avisa('invoice.paid', factura)
    const ren = await sql(`select * from public.pagos where stripe_id = 'in_1'`)
    cierto(ren.length === 1 && Number(ren[0].monto) === 1500 && fecha((await membresia()).vence) === meses(meses(hasta, 1), 1), 'cada renovación se registra una vez y avanza un mes')
    await avisa('invoice.payment_failed', { ...factura, id: 'in_2' })
    cierto((await sql(`select 1 from public.bitacora where texto like 'Stripe no pudo cobrar%'`)).length === 1, 'si la tarjeta no pasa, queda anotado')
    await avisa('customer.subscription.deleted', { id: 'sub_1' })
    cierto((await membresia()).auto === false && (await membresia()).estado === 'activa', 'si cancela, la membresía sigue hasta su fecha')

    // quien compra su sistema: el año que incluye cuenta desde que paga, y después cada año se renueva
    await sql(`insert into public.ajustes (id, valor) values ('compra', '{"meses": 12, "renovacion": 1800}') on conflict (id) do update set valor = excluded.valor`)
    const hoyEs = dia(0)
    const compra = (await sql(`insert into public.membresias (prospecto_id, modalidad, monto, estado) values ($1, 'contado', 18000, 'activa') returning *`, [m.prospecto_id]))[0]
    const suya = () => uno('select * from public.membresias where id = $1', [compra.id])
    const paga = async (id) => avisa('checkout.session.completed', { ...pagada, client_reference_id: id, metadata: { pago_id: id }, customer: null })
    const g1 = await pago({ membresia_id: compra.id, monto: 18000 })
    await paga(g1.id)
    cierto((await suya()).estado === 'liquidada' && fecha((await suya()).vence) === meses(hoyEs, 12) && !(await lee(g1.id)).cubre_hasta, 'al comprar su sistema queda suyo, con un año de dominio y hospedaje')
    const g2 = await pago({ membresia_id: compra.id, monto: 1800 })
    await paga(g2.id)
    cierto((await suya()).estado === 'liquidada' && fecha((await suya()).vence) === meses(meses(hoyEs, 12), 12) && fecha((await lee(g2.id)).cubre_hasta) === fecha((await suya()).vence), 'cada renovación le suma otro año y sigue siendo suyo')

    const de = (await llama('stripe-webhook?cancelado=1', null, {}, 'GET')).donde
    cierto(de?.endsWith('/recibo/#cancelado'), 'los enlaces viejos llegan a la página del recibo')
    await conecta({ accion: 'quitar' })
    cierto((await conecta({})).j.conectado === false && /no están conectados/.test((await llama('cobro', { pago_id: p1.id }, dali)).j.error), 'se puede desconectar')
  },
}

try {
  for (const [nombre, fn] of Object.entries(casos)) {
    console.log(nombre)
    await fn()
  }
} catch (e) {
  cierto(false, `se detuvo: ${e.stack.split('\n').slice(0, 3).join(' ')}`)
}
const rechazos = nube.errores.filter((e) => !/22P02/.test(e)) // un id que no es un id: lo prueba a propósito
if (rechazos.length) cierto(false, `el servidor rechazó: ${[...new Set(rechazos)].slice(0, 4).join(' · ')}`)
if (quejas.length) cierto(false, `las funciones se quejaron: ${quejas.join('').slice(0, 600)}`)
console.log(`\n${bien} bien, ${fallas.length} con fallas · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
apaga(fallas.length ? 1 : 0)
