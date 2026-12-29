// Una nube de mentira con un Postgres de verdad (PGlite, corre dentro de Node): las migraciones del
// repo, sus permisos y sus reglas. Contesta lo que la app le pide a Supabase, con el mismo SQL que usa
// PostgREST. Sirve para probar cuentas, sincronización y enlaces públicos sin tocar la base real.
//
//   const nube = await crearNube()
//   await nube.engancha(contextoDePlaywright)   // lo que le pida a Supabase llega aquí
//   await nube.sql('select …')                  // y aquí se mira qué quedó
//   const url = await nube.sirve()              // la misma nube por HTTP, para lo que corre en el servidor
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import http from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { SUPABASE_URL } from '../../src/config.js'

const MIGRACIONES = new URL('../../supabase/migrations/', import.meta.url)

// Lo que Supabase ya trae puesto y las migraciones dan por hecho.
const BASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema extensions;
  create schema auth;
  create schema storage;
  create schema vault;
  grant usage on schema public, extensions, auth, storage to anon, authenticated, service_role;

  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, clave text);
  create function auth.uid() returns uuid language sql stable
    as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;

  create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid, mime text, bytes bytea, unique (bucket_id, name));
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated, service_role;

  create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, description text, secret text);
  create view vault.decrypted_secrets as select id, name, description, secret as decrypted_secret from vault.secrets;
  create function vault.create_secret(new_secret text, new_name text default null, new_description text default '') returns uuid language sql
    as $$ insert into vault.secrets (secret, name, description) values (new_secret, new_name, new_description) returning id $$;
  create function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null) returns void language sql
    as $$ update vault.secrets set secret = coalesce(new_secret, secret) where id = secret_id $$;

  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
const resp = (status, o, mas) => ({ status, headers: { 'content-type': 'application/json', ...CORS, ...mas }, body: o === undefined ? '' : JSON.stringify(o) })

const b64 = (x) => Buffer.from(x).toString('base64url')
export const jwt = (o) => [b64('{"alg":"HS256","typ":"JWT"}'), b64(JSON.stringify(o)), b64('firma')].join('.')
const deJwt = (t) => {
  try {
    return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString())
  } catch {
    return null
  }
}
function sesionDe({ id, email }) {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const quien = { id, aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }
  return { access_token: jwt({ sub: id, role: 'authenticated', aud: 'authenticated', email, exp }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r_' + id, user: quien }
}

/** `codigo`: el código de equipo. `tardanza`: milisegundos que tarda en contestar cada petición. */
export async function crearNube({ codigo = 'soma-prueba', tardanza = 0 } = {}) {
  const db = await PGlite.create({ extensions: { pgcrypto } })
  await db.exec(BASE)
  for (const f of readdirSync(MIGRACIONES).sort()) await db.exec(readFileSync(new URL(f, MIGRACIONES), 'utf8'))
  await db.query(`insert into privado.config (clave, valor) values ('codigo_equipo', encode(extensions.digest($1, 'sha256'), 'hex')) on conflict (clave) do update set valor = excluded.valor`, [codigo])

  /** De qué tipo es cada columna: tipos.tabla.columna */
  const tipos = {}
  const columnas = await db.query(`
    select c.relname t, a.attname c, format_type(a.atttypid, a.atttypmod) k
    from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped`)
  for (const r of columnas.rows) (tipos[r.t] ||= {})[r.c] = r.k

  const errores = []
  const ocultas = new Set() // tablas que el servidor «todavía no tiene»: una migración sin aplicar
  const sql = async (q, v) => (await db.query(q, v)).rows

  /** Corre algo con el rol y la identidad de quien pide, como PostgREST. */
  const como = (quien, fn) =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(quien || {})])
      await tx.exec('set local role ' + (quien?.role || 'anon'))
      return fn(tx)
    })
  const comoServidor = (fn) => como({ role: 'service_role' }, fn)

  // ── Cuentas ──
  async function cuentas(ruta, u, cuerpo, quien) {
    if (ruta === '/auth/v1/health') return resp(200, { name: 'GoTrue' })
    if (ruta === '/auth/v1/user') return quien?.sub ? resp(200, sesionDe({ id: quien.sub, email: quien.email }).user) : resp(401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' })
    if (ruta === '/auth/v1/logout') return resp(204)
    const b = JSON.parse(cuerpo || '{}')
    if (ruta === '/auth/v1/token') {
      const [x] =
        u.searchParams.get('grant_type') === 'password'
          ? await sql('select * from auth.users where email = $1 and clave = $2', [b.email, b.password])
          : await sql('select * from auth.users where id::text = $1', [String(b.refresh_token || '').slice(2)])
      return x ? resp(200, sesionDe(x)) : resp(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
    }
    if (ruta === '/auth/v1/admin/users') {
      if (quien?.role !== 'service_role') return resp(403, { code: 403, error_code: 'not_admin', msg: 'User not allowed' })
      if ((await sql('select 1 from auth.users where email = $1', [b.email])).length) return resp(422, { code: 422, error_code: 'email_exists', msg: 'A user with this email address has already been registered' })
      const [n] = await sql('insert into auth.users (email, clave) values ($1, $2) returning id, email', [b.email, b.password])
      return resp(200, sesionDe(n).user)
    }
    // Lo mismo que hace supabase/functions/unirse. La de verdad la prueba scripts/funciones.mjs.
    const ok = await comoServidor((tx) => tx.query('select public.codigo_equipo_valido($1) ok', [b.codigo]))
    if (!ok.rows[0].ok) return resp(403, { error: 'codigo' })
    if ((await sql('select 1 from auth.users where email = $1', [b.correo])).length) return resp(400, { error: 'existe' })
    const [n] = await sql('insert into auth.users (email, clave) values ($1, $2) returning id', [b.correo, b.clave])
    await comoServidor(async (tx) => {
      const { rows } = await tx.query('select count(*)::int c from public.equipo')
      await tx.query('insert into public.equipo (id, nombre, rol) values ($1, $2, $3)', [n.id, b.nombre, rows[0].c ? 'miembro' : 'admin'])
    })
    return resp(200, { ok: true })
  }

  // ── Tablas y funciones ──
  const OPERADOR = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', ilike: 'ilike' }
  const comillas = (c) => '"' + c.trim() + '"'
  /** Los filtros de la dirección, como condiciones de SQL. */
  function filtros(t, u) {
    const val = []
    const uno = (k, op, x) => {
      const col = `${comillas(t)}.${comillas(k)}`
      if (op === 'is') return `${col} is ${{ null: 'null', true: 'true', false: 'false' }[x]}`
      if (op === 'in') return val.push(x.slice(1, -1).split(',').map((y) => y.split('"').join(''))), `${col}::text = any($${val.length}::text[])`
      val.push(op === 'ilike' ? x.replaceAll('*', '%') : x)
      return `${col} ${OPERADOR[op]} $${val.length}::${op === 'ilike' ? 'text' : tipos[t][k]}`
    }
    const parte = (v) => [v.slice(0, v.indexOf('.')), v.slice(v.indexOf('.') + 1)]
    const cond = []
    let orden = ''
    let tope = 1000 // lo más que entrega el servidor de una vez
    let desde = 0
    for (const [k, v] of u.searchParams) {
      if (k === 'select' || k === 'columns' || k === 'on_conflict') continue
      if (k === 'order') orden = ' order by ' + v.split(',').map((x) => `${comillas(x.split('.')[0])}${x.includes('.desc') ? ' desc' : ' asc'}${x.includes('nullslast') ? ' nulls last' : ''}`).join(', ')
      else if (k === 'limit') tope = Math.min(tope, Number(v))
      else if (k === 'offset') desde = Number(v)
      else if (k === 'or') cond.push('(' + v.slice(1, -1).split(',').map((x) => { const [c, r] = parte(x); return uno(c, ...parte(r)) }).join(' or ') + ')')
      else cond.push(uno(k, ...parte(v)))
    }
    return { val, orden, tope: ` limit ${tope} offset ${desde}`, donde: cond.length ? ' where ' + cond.join(' and ') : '' }
  }
  const pedidas = (u) => (u.searchParams.get('select') || '*').split(',').map((c) => (c.trim() === '*' ? '*' : comillas(c))).join(', ')
  /** Como `.single()`: una fila, o el error de que no era una. */
  const entrega = (filas, cab, status = 200) => {
    if (!(cab.accept || '').includes('vnd.pgrst.object')) return resp(status, filas, { 'content-range': `0-${filas.length - 1}/${filas.length}` })
    return filas.length === 1 ? resp(status, filas[0]) : resp(406, { code: 'PGRST116', details: `The result contains ${filas.length} rows`, hint: null, message: 'JSON object requested, multiple (or no) rows returned' })
  }
  const enJson = (q) => `with hecho as (${q}) select coalesce(json_agg(hecho), '[]'::json) j from hecho`

  async function lee(t, u, cab, quien) {
    const { val, orden, tope, donde } = filtros(t, u)
    const r = await como(quien, (tx) => tx.query(enJson(`select ${pedidas(u)} from public."${t}"${donde}${orden}${tope}`), val))
    return entrega(r.rows[0].j, cab)
  }
  async function escribe(t, u, cuerpo, cab, quien, metodo) {
    const filas = [JSON.parse(cuerpo)].flat()
    const usa = (u.searchParams.get('columns') || Object.keys(filas[0]).join(',')).split('"').join('').split(',')
    const falta = usa.find((c) => !tipos[t][c])
    if (falta) return resp(400, { code: 'PGRST204', details: null, hint: null, message: `Could not find the '${falta}' column of '${t}' in the schema cache` })
    const lista = usa.map(comillas).join(', ')
    const { val, donde } = filtros(t, u)
    val.push(JSON.stringify(filas))
    const datos = `json_to_recordset($${val.length}::json) as _(${usa.map((c) => `${comillas(c)} ${tipos[t][c]}`).join(', ')})`
    const devuelve = (cab.prefer || '').includes('return=representation')
    const pisa = (de) => usa.filter((c) => c !== 'id').map((c) => `${comillas(c)} = ${de}.${comillas(c)}`).join(', ')
    const junta = (cab.prefer || '').includes('resolution=merge-duplicates') ? ` on conflict (id) do update set ${pisa('excluded')}` : ''
    const q = metodo === 'PATCH' ? `update public."${t}" set ${pisa('_')} from ${datos}${donde}` : `insert into public."${t}" (${lista}) select ${lista} from ${datos}${junta}`
    // al actualizar, la tabla se junta con los datos: lo que se devuelve es solo de la tabla
    const vuelve = pedidas(u).split(', ').map((c) => `${comillas(t)}.${c}`).join(', ')
    const r = await como(quien, (tx) => tx.query(devuelve ? enJson(`${q} returning ${vuelve}`) : q, val))
    return devuelve ? entrega(r.rows[0].j, cab, metodo === 'PATCH' ? 200 : 201) : resp(metodo === 'PATCH' ? 204 : 201)
  }
  async function quita(t, u, quien) {
    const { val, donde } = filtros(t, u)
    if (!donde) return resp(400, { code: '21000', message: 'DELETE requires a WHERE clause' })
    await como(quien, (tx) => tx.query(`delete from public."${t}"${donde}`, val))
    return resp(204)
  }
  async function llama(fn, cuerpo, quien) {
    const args = Object.entries(JSON.parse(cuerpo || '{}'))
    const r = await como(quien, (tx) => tx.query(`select public.${fn}(${args.map(([k], i) => `${k} := $${i + 1}`).join(', ')}) r`, args.map((x) => x[1])))
    return resp(200, r.rows[0]?.r ?? null)
  }

  // ── Archivos ──
  async function archivos(metodo, ruta, crudo, quien) {
    const firma = ruta.startsWith('/storage/v1/object/sign/')
    const [cubeta, ...n] = ruta.slice((firma ? '/storage/v1/object/sign/' : '/storage/v1/object/').length).split('/')
    const nombre = decodeURIComponent(n.join('/'))
    if (firma && metodo === 'GET') {
      const [x] = await sql('select mime, bytes from storage.objects where bucket_id = $1 and name = $2', [cubeta, nombre])
      return x ? { status: 200, headers: { 'content-type': x.mime, ...CORS }, body: Buffer.from(x.bytes) } : resp(400, { statusCode: '404', error: 'not_found', message: 'Object not found' })
    }
    if (firma) {
      const r = await como(quien, (tx) => tx.query('select 1 from storage.objects where bucket_id = $1 and name = $2', [cubeta, nombre]))
      return r.rows.length ? resp(200, { signedURL: `/object/sign/${cubeta}/${n.join('/')}?token=prueba` }) : resp(400, { statusCode: '404', error: 'not_found', message: 'Object not found' })
    }
    // el archivo es la última parte del formulario
    const desde = crudo.lastIndexOf('Content-Type:')
    const mime = crudo.subarray(desde + 13, crudo.indexOf('\r\n', desde)).toString().trim()
    const bytes = crudo.subarray(crudo.indexOf('\r\n\r\n', desde) + 4, crudo.lastIndexOf('\r\n--'))
    const [c] = await sql('select * from storage.buckets where id = $1', [cubeta])
    if (!c) return resp(400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' })
    if (c.allowed_mime_types && !c.allowed_mime_types.includes(mime)) return resp(400, { statusCode: '415', error: 'invalid_mime_type', message: `mime type ${mime} is not supported` })
    if (c.file_size_limit && bytes.length > Number(c.file_size_limit)) return resp(400, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' })
    const r = await como(quien, (tx) =>
      tx.query('insert into storage.objects (bucket_id, name, owner, mime, bytes) values ($1, $2, auth.uid(), $3, $4) on conflict (bucket_id, name) do update set bytes = excluded.bytes returning id', [cubeta, nombre, mime, bytes]),
    )
    return resp(200, { Id: r.rows[0].id, Key: `${cubeta}/${nombre}` })
  }

  async function atiende({ metodo, url, cabeceras = {}, cuerpo = null, crudo = null }) {
    if (metodo === 'OPTIONS') return resp(200)
    if (tardanza) await new Promise((r) => setTimeout(r, tardanza))
    const u = new URL(url)
    const ruta = u.pathname
    const quien = deJwt((cabeceras.authorization || '').replace('Bearer ', ''))
    try {
      if (ruta.startsWith('/auth/') || ruta === '/functions/v1/unirse') return await cuentas(ruta, u, cuerpo, quien)
      if (ruta.startsWith('/rest/v1/rpc/')) return await llama(ruta.slice(13), cuerpo, quien)
      if (ruta.startsWith('/storage/')) return await archivos(metodo, ruta, crudo, quien)
      const t = ruta.startsWith('/rest/v1/') && ruta.slice(9)
      if (t && (!tipos[t] || ocultas.has(t))) return resp(404, { code: 'PGRST205', message: `Could not find the table 'public.${t}' in the schema cache` })
      if (t && metodo === 'DELETE') return await quita(t, u, quien)
      if (t) return await (metodo === 'GET' || metodo === 'HEAD' ? lee(t, u, cabeceras, quien) : escribe(t, u, cuerpo, cabeceras, quien, metodo))
      errores.push(`sin atender: ${metodo} ${ruta}`)
      return resp(404, { message: 'la nube de mentira no sabe hacer eso' })
    } catch (e) {
      errores.push(`${metodo} ${ruta}: ${e.code || ''} ${e.message}`)
      // como PostgREST: un error PT429 sale como 429
      const pt = /^PT(\d{3})$/.exec(e.code || '')
      return resp(pt ? +pt[1] : e.code === '42501' ? 403 : 400, { code: e.code || 'XX000', message: e.message, details: e.detail || null, hint: null })
    }
  }

  /** Engancha un contexto de Playwright: lo que le pida a Supabase llega aquí. */
  const engancha = (contexto) =>
    contexto.route(SUPABASE_URL + '/**', async (r) => {
      const q = r.request()
      const x = await atiende({ metodo: q.method(), url: q.url(), cabeceras: q.headers(), cuerpo: q.postData(), crudo: q.postDataBuffer() })
      await r.fulfill(x).catch(() => {})
    })

  /** La misma nube por HTTP. Devuelve su dirección. */
  const sirve = () =>
    new Promise((ok) => {
      const srv = http.createServer((q, r) => {
        const partes = []
        q.on('data', (d) => partes.push(d))
        q.on('end', async () => {
          const crudo = Buffer.concat(partes)
          const x = await atiende({ metodo: q.method, url: `http://${q.headers.host}${q.url}`, cabeceras: q.headers, cuerpo: crudo.toString(), crudo })
          r.writeHead(x.status, x.headers)
          r.end(q.method === 'HEAD' || x.status === 204 ? undefined : x.body)
        })
      })
      srv.unref()
      srv.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${srv.address().port}`))
    })

  return { db, sql, como, atiende, engancha, sirve, errores, tipos, ocultas }
}
