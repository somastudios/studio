// Una nube de mentira con un Postgres de verdad (PGlite, corre dentro de Node): las migraciones del
// repo, sus permisos y sus reglas. Contesta lo que la app le pide a Supabase, con el mismo SQL que usa
// PostgREST. Sirve para probar cuentas, sincronización y enlaces públicos sin tocar la base real.
//
//   const nube = await crearNube()
//   await nube.engancha(contextoDePlaywright)   // lo que le pida a Supabase llega aquí
//   await nube.sql('select …')                  // y aquí se mira qué quedó
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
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
const resp = (status, o) => ({ status, headers: { 'content-type': 'application/json', ...CORS }, body: o === undefined ? '' : JSON.stringify(o) })

const b64 = (x) => Buffer.from(x).toString('base64url')
const jwt = (o) => [b64('{"alg":"HS256","typ":"JWT"}'), b64(JSON.stringify(o)), b64('firma')].join('.')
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
    if (ruta === '/auth/v1/user') return resp(200, sesionDe({ id: quien?.sub, email: quien?.email }).user)
    if (ruta === '/auth/v1/logout') return resp(204)
    const b = JSON.parse(cuerpo || '{}')
    if (ruta === '/auth/v1/token') {
      const [x] =
        u.searchParams.get('grant_type') === 'password'
          ? await sql('select * from auth.users where email = $1 and clave = $2', [b.email, b.password])
          : await sql('select * from auth.users where id::text = $1', [String(b.refresh_token || '').slice(2)])
      return x ? resp(200, sesionDe(x)) : resp(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
    }
    // la función «unirse»: supabase/functions/unirse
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
  const OPERADOR = { eq: '=', gt: '>', gte: '>=', lt: '<', lte: '<=' }
  const comillas = (c) => '"' + c.trim() + '"'
  async function lee(t, u, quien) {
    const cond = []
    const val = []
    let orden = ''
    let tope = ''
    for (const [k, v] of u.searchParams) {
      const [op, ...resto] = v.split('.')
      if (k === 'select') continue
      if (k === 'order') orden = ' order by ' + v.split(',').map((x) => comillas(x.split('.')[0]) + (x.endsWith('.desc') ? ' desc' : ' asc')).join(', ')
      else if (k === 'limit') tope = ' limit ' + Number(v)
      else if (op === 'in') {
        val.push(resto.join('.').slice(1, -1).split(',').map((x) => x.split('"').join('')))
        cond.push(`${comillas(k)}::text = any($${val.length}::text[])`)
      } else {
        val.push(resto.join('.'))
        cond.push(`${comillas(k)} ${OPERADOR[op]} $${val.length}::${tipos[t][k]}`)
      }
    }
    const sel = u.searchParams.get('select') || '*'
    const cols = sel === '*' ? '*' : sel.split(',').map(comillas).join(', ')
    const donde = cond.length ? ' where ' + cond.join(' and ') : ''
    const r = await como(quien, (tx) => tx.query(`select coalesce(json_agg(x), '[]'::json) j from (select ${cols} from public."${t}"${donde}${orden}${tope}) x`, val))
    return resp(200, r.rows[0].j)
  }
  async function escribe(t, u, cuerpo, prefiere, quien) {
    const filas = [JSON.parse(cuerpo)].flat()
    const usa = (u.searchParams.get('columns') || Object.keys(filas[0]).join(',')).split('"').join('').split(',')
    const falta = usa.find((c) => !tipos[t][c])
    if (falta) return resp(400, { code: 'PGRST204', details: null, hint: null, message: `Could not find the '${falta}' column of '${t}' in the schema cache` })
    const lista = usa.map(comillas).join(', ')
    const forma = usa.map((c) => `${comillas(c)} ${tipos[t][c]}`).join(', ')
    const pisa = usa.filter((c) => c !== 'id').map((c) => `${comillas(c)} = excluded.${comillas(c)}`).join(', ')
    const sel = u.searchParams.get('select')
    const vuelve = prefiere.includes('return=representation') ? ' returning ' + (sel ? sel.split(',').map(comillas).join(', ') : '*') : ''
    const r = await como(quien, (tx) =>
      tx.query(`with p as (select $1::json j) insert into public."${t}" (${lista}) select ${lista} from json_to_recordset((select j from p)) as _(${forma}) on conflict (id) do update set ${pisa}${vuelve}`, [JSON.stringify(filas)]),
    )
    return resp(201, vuelve ? r.rows : undefined)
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
      if (t && !tipos[t]) return resp(404, { code: 'PGRST205', message: `Could not find the table 'public.${t}' in the schema cache` })
      if (t) return await (metodo === 'GET' ? lee(t, u, quien) : escribe(t, u, cuerpo, cabeceras.prefer || '', quien))
      errores.push(`sin atender: ${metodo} ${ruta}`)
      return resp(404, { message: 'la nube de mentira no sabe hacer eso' })
    } catch (e) {
      errores.push(`${metodo} ${ruta}: ${e.code || ''} ${e.message}`)
      return resp(e.code === '42501' ? 403 : 400, { code: e.code || 'XX000', message: e.message, details: e.detail || null, hint: null })
    }
  }

  /** Engancha un contexto de Playwright: lo que le pida a Supabase llega aquí. */
  const engancha = (contexto) =>
    contexto.route(SUPABASE_URL + '/**', async (r) => {
      const q = r.request()
      const x = await atiende({ metodo: q.method(), url: q.url(), cabeceras: q.headers(), cuerpo: q.postData(), crudo: q.postDataBuffer() })
      await r.fulfill(x).catch(() => {})
    })

  return { db, sql, como, atiende, engancha, errores, tipos }
}
