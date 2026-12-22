import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY, FUNCIONES } from '../config.js'
import { store } from '../data/store.js'
import { archivos } from '../data/archivos.js'

// Quién está usando el sistema.
// Hay dos maneras de trabajar: con cuenta (todo se sincroniza entre Dalí, Alex y sus dispositivos)
// o solo en este dispositivo (nada sale de aquí hasta que alguien inicie sesión).

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'soma.sesion' },
})

const oyentes = new Set()

// El almacenamiento del navegador puede no estar disponible (vistas previas, modo privado).
// En ese caso todo sigue funcionando en memoria: se puede entrar y probar, pero nada se conserva
// al cerrar la pestaña.
const memoria = new Map()
const ls = {
  lee: (k) => {
    try {
      const v = localStorage.getItem(k)
      return v ?? memoria.get(k) ?? null
    } catch {
      return memoria.get(k) ?? null
    }
  },
  pon: (k, v) => {
    memoria.set(k, v)
    try {
      localStorage.setItem(k, v)
    } catch {}
  },
  quita: (k) => {
    memoria.delete(k)
    try {
      localStorage.removeItem(k)
    } catch {}
  },
}

export const sesion = {
  usuario: null,
  /** Nombre con el que firma lo que registra. */
  get nombre() {
    return ls.lee('soma.nombre') || ''
  },
  /** Sin cuenta, firma quien diga en Ajustes que usa este dispositivo; con cuenta, manda la cuenta. */
  set nombre(n) {
    if (!sesion.usuario && n) ls.pon('soma.nombre', n)
  },
  /** De quién es este dispositivo: el id de quien presenta, «ambos» si lo comparten, o '' si no se ha dicho. */
  get soy() {
    return ls.lee('soma.soy') || ''
  },
  set soy(id) {
    id ? ls.pon('soma.soy', id) : ls.quita('soma.soy')
  },
  get local() {
    return ls.lee('soma.local') === '1'
  },
  get dentro() {
    return !!sesion.usuario || sesion.local
  },
  alCambiar(fn) {
    oyentes.add(fn)
    return () => oyentes.delete(fn)
  },
}

// Supabase duerme los proyectos que llevan días sin uso. La primera petición los despierta,
// pero durante unos 40 segundos contestan con un error del servidor (o no contestan). En lugar
// de decir «no hay conexión», se espera a que despierte y se reintenta una vez.

/** ¿El servidor ya contesta? */
async function vivo() {
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_KEY } })
    return r.ok
  } catch {
    return false
  }
}

/** Espera hasta minuto y medio a que el servidor despierte. Devuelve si ya contesta. */
async function despertar(avisa) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
  if (await vivo()) return true
  avisa?.('El servidor estaba dormido y está despertando, tarda menos de un minuto.')
  for (let i = 0; i < 22; i++) {
    await new Promise((r) => setTimeout(r, 4000))
    if (await vivo()) return true
  }
  return false
}

/** Un error que parece de servidor dormido o caído, no de datos equivocados. */
// (Cuando duerme, la respuesta es una página de error y no JSON: la librería lo reporta como
// error desconocido o de lectura, sin código.)
const pareceDormido = (e) => !!e && (e.status >= 500 || ['AuthRetryableFetchError', 'AuthUnknownError'].includes(e.name) || /fetch|network|load failed|not valid json|unexpected token/i.test(e.message || ''))

const nube = { sb, activo: () => !!sesion.usuario, quien: () => sesion.usuario?.id || null, vivo }
store.conectar(nube)
archivos.conectar(nube)
// después de cada sincronización, las fotos y grabaciones que se hayan quedado sin señal
store.alCambiar((que) => que === '_sync' && !store.estado.sincronizando && !store.estado.error && archivos.subirPendientes())

function fijar(s) {
  sesion.usuario = s?.user || null
  oyentes.forEach((fn) => fn())
}

const conLimite = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))])

/** Recupera la sesión guardada. Nunca bloquea el arranque más de un par de segundos. */
export async function iniciarSesion() {
  try {
    const r = await conLimite(sb.auth.getSession(), 2500)
    fijar(r?.data?.session || null)
  } catch {
    fijar(null)
  }
  sb.auth.onAuthStateChange((_e, s) => {
    const antes = sesion.usuario?.id
    fijar(s)
    if (s?.user && s.user.id !== antes) despuesDeEntrar()
  })
  if (sesion.usuario) despuesDeEntrar()
}

async function despuesDeEntrar() {
  ls.quita('soma.local')
  try {
    const { data } = await sb.from('equipo').select('nombre').eq('id', sesion.usuario.id).maybeSingle()
    if (data?.nombre) ls.pon('soma.nombre', data.nombre)
  } catch {}
  await store.sincronizar()
  archivos.subirPendientes()
  oyentes.forEach((fn) => fn())
}

const MENSAJES = {
  'Invalid login credentials': 'El correo o la contraseña no coinciden.',
  'Email not confirmed': 'Falta confirmar ese correo.',
  codigo: 'Ese no es el código de equipo.',
  existe: 'Ya hay una cuenta con ese correo, deberías entrar con ella.',
  corta: 'La contraseña necesita al menos 8 caracteres.',
  red: 'No hay conexión con el servidor, revisa tu internet e inténtalo de nuevo.',
  dormido: 'El servidor no despertó a tiempo, espera un minuto e inténtalo de nuevo.',
}

const traducir = (m) => MENSAJES[m] || m || 'No se pudo completar, inténtalo de nuevo.'

/** `avisa(texto)` (opcional) recibe un aviso si hay que esperar a que el servidor despierte. */
export async function entrar(correo, clave, { avisa } = {}) {
  const intenta = async () => {
    try {
      const { error } = await sb.auth.signInWithPassword({ email: correo.trim(), password: clave })
      return error || null
    } catch (e) {
      return e || { message: 'Failed to fetch' }
    }
  }
  let error = await intenta()
  if (pareceDormido(error)) {
    if (!(await despertar(avisa))) return { error: navigator.onLine === false ? MENSAJES.red : MENSAJES.dormido }
    error = await intenta()
  }
  if (!error) return {}
  return { error: pareceDormido(error) ? MENSAJES.red : traducir(error.message) }
}

/** Crea la cuenta de un integrante. Solo funciona con el código de equipo. */
export async function crearCuenta({ nombre, correo, clave, codigo }, { avisa } = {}) {
  if ((clave || '').length < 8) return { error: MENSAJES.corta }
  const pide = () =>
    fetch(`${FUNCIONES}/unirse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
      body: JSON.stringify({ nombre: nombre.trim(), correo: correo.trim(), clave, codigo: codigo.trim() }),
    }).catch(() => null)
  let r = await pide()
  if (!r || r.status >= 500) {
    if (!(await despertar(avisa))) return { error: navigator.onLine === false ? MENSAJES.red : MENSAJES.dormido }
    r = await pide()
  }
  if (!r) return { error: MENSAJES.red }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) return { error: traducir(j.error) }
  ls.pon('soma.nombre', nombre.trim())
  return entrar(correo, clave, { avisa })
}

export async function salir({ borrarLocal = true } = {}) {
  // lo que está subiendo o bajando termina con la cuenta puesta; sin ella el servidor lo rechaza
  if (store.vuelta) await conLimite(store.vuelta, 2500)
  try {
    await sb.auth.signOut()
  } catch {}
  ls.quita('soma.local')
  ls.quita('soma.soy')
  if (borrarLocal) {
    store.vaciar()
    await archivos.vaciar()
  }
  fijar(null)
}

export function usarSinCuenta(nombre) {
  ls.pon('soma.local', '1')
  if (nombre) ls.pon('soma.nombre', nombre)
  oyentes.forEach((fn) => fn())
}

/** Llama a una función edge con la sesión actual. */
export async function funcion(nombre, cuerpo) {
  try {
    const { data } = await sb.auth.getSession()
    const token = data?.session?.access_token
    if (!token) return { error: 'Necesitas iniciar sesión para esto.' }
    const pide = () =>
      fetch(`${FUNCIONES}/${nombre}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
        body: JSON.stringify(cuerpo || {}),
      }).catch(() => null)
    let r = await pide()
    // dormido: se espera a que despierte y se pide otra vez
    if ((!r || r.status >= 520) && (await despertar())) r = await pide()
    if (!r) return { error: MENSAJES.red }
    const j = await r.json().catch(() => ({}))
    return r.ok ? j : { error: j.error || 'El servidor no pudo completar la operación.' }
  } catch {
    return { error: MENSAJES.red }
  }
}
