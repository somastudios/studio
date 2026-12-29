// Le avisa a los teléfonos del equipo que alguien dejó su expediente en la web.
//
// La llaman dos: la base, cuando entra un expediente (trae su timbre), y el CRM, para dar de alta un
// teléfono o mandarle un aviso de prueba (trae la sesión de alguien del equipo). El aviso va cifrado de
// punta a punta con las llaves del navegador de cada quien, como pide el estándar (RFC 8291 y 8292), y
// no lleva el teléfono de quien escribió: nada más el nombre del negocio.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

const texto = (s: string) => new TextEncoder().encode(s)
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const de64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const junta = (...p: Uint8Array[]) => {
  const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0))
  let i = 0
  for (const x of p) o.set(x, i), (i += x.length)
  return o
}

type Llaves = { privada: JsonWebKey; publica: string }
// deno-lint-ignore no-explicit-any
type Nube = any

/** Las llaves con las que Soma firma sus avisos. Se crean la primera vez y viven en la base. */
async function llaves(sb: Nube): Promise<Llaves> {
  const { data } = await sb.rpc('web_llaves')
  if (data) return data
  const k = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const nueva = { privada: await crypto.subtle.exportKey('jwk', k.privateKey), publica: b64(await crypto.subtle.exportKey('raw', k.publicKey)) }
  const { data: guardada, error } = await sb.rpc('web_llaves', { p_guarda: nueva })
  if (error) throw error
  return guardada
}

/** La firma que le dice al servicio de avisos quién manda. */
async function firma(l: Llaves, endpoint: string) {
  const datos = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://somastudios.github.io/studio/' }
  const t = `${b64(texto('{"typ":"JWT","alg":"ES256"}'))}.${b64(texto(JSON.stringify(datos)))}`
  const k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: l.privada.x, y: l.privada.y, d: l.privada.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  return `vapid t=${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, texto(t)))}, k=${l.publica}`
}

async function deriva(sal: Uint8Array, base: Uint8Array, info: Uint8Array, largo: number) {
  const k = await crypto.subtle.importKey('raw', base, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, largo * 8))
}

/** Cifra el mensaje para que solo lo abra ese navegador. */
async function cifra(mensaje: string, suyas: { p256dh: string; auth: string }) {
  const ellos = de64(suyas.p256dh), secreto = de64(suyas.auth)
  const mio = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
  const mia = new Uint8Array(await crypto.subtle.exportKey('raw', mio.publicKey))
  const suya = await crypto.subtle.importKey('raw', ellos, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: suya }, mio.privateKey, 256))
  const base = await deriva(secreto, comun, junta(texto('WebPush: info\0'), ellos, mia), 32)
  const sal = crypto.getRandomValues(new Uint8Array(16))
  const llave = await crypto.subtle.importKey('raw', await deriva(sal, base, texto('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const iv = await deriva(sal, base, texto('Content-Encoding: nonce\0'), 12)
  const cuerpo = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, junta(texto(mensaje), new Uint8Array([2]))))
  const cabeza = new Uint8Array(21)
  cabeza.set(sal)
  new DataView(cabeza.buffer).setUint32(16, 4096)
  cabeza[20] = mia.length
  return junta(cabeza, mia, cuerpo)
}

type Telefono = { id: string; endpoint: string; llaves: { p256dh: string; auth: string } }

/** Manda el aviso a cada teléfono. El que ya no existe se borra de la lista. */
async function manda(sb: Nube, telefonos: Telefono[], aviso: Record<string, unknown>) {
  const l = await llaves(sb)
  const r = await Promise.all(
    telefonos.map(async (t) => {
      try {
        const x = await fetch(t.endpoint, {
          method: 'POST',
          headers: { Authorization: await firma(l, t.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
          body: await cifra(JSON.stringify(aviso), t.llaves),
        })
        await x.body?.cancel()
        if (x.status === 404 || x.status === 410) await sb.from('web_telefonos').delete().eq('id', t.id)
        return x.ok
      } catch (_e) {
        return false
      }
    }),
  )
  return r.filter(Boolean).length
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const d = await req.json().catch(() => ({}))

    // ── la base toca el timbre ──
    const timbre = req.headers.get('x-timbre')
    if (timbre) {
      const { data: ok } = await sb.rpc('web_timbre_valido', { p_timbre: timbre })
      if (!ok) return json({ error: 'timbre' }, 403)
      const negocio = String(d.negocio || 'Alguien').slice(0, 80)
      const { data: ts } = await sb.from('web_telefonos').select('id, endpoint, llaves')
      const n = await manda(sb, ts || [], {
        titulo: d.completo ? `${negocio} terminó su diagnóstico` : `${negocio} dejó su WhatsApp`,
        texto: d.completo ? 'Ya está completo en el CRM, deberían contestarle hoy.' : 'Entró por la web, ya se le puede escribir.',
        ruta: `#/crm/web/${encodeURIComponent(String(d.id || ''))}`,
        marca: String(d.id || 'web'),
      })
      return json({ ok: true, avisados: n })
    }

    // ── alguien del equipo, desde el CRM ──
    const sesion = (req.headers.get('authorization') || '').replace('Bearer ', '')
    const { data: u } = await sb.auth.getUser(sesion)
    if (!u?.user) return json({ error: 'sesion' }, 401)
    const { data: es } = await sb.from('equipo').select('id').eq('id', u.user.id).maybeSingle()
    if (!es) return json({ error: 'equipo' }, 403)
    if (d.accion === 'llave') return json({ publica: (await llaves(sb)).publica })
    if (d.accion === 'prueba') {
      const { data: t } = await sb.from('web_telefonos').select('id, endpoint, llaves').eq('endpoint', String(d.endpoint || ''))
      const n = await manda(sb, t || [], { titulo: 'Este teléfono ya avisa', texto: 'Así va a sonar cuando alguien escriba en la web.', ruta: '#/crm/web', marca: 'prueba' })
      return json({ ok: n > 0 })
    }
    return json({ error: 'accion' }, 400)
  } catch (_e) {
    return json({ error: 'No se pudo avisar.' }, 500)
  }
})
