import { sb, sesion } from '../app/sesion.js'
import { FUNCIONES, SUPABASE_KEY } from '../config.js'

// Que este teléfono suene cuando alguien escribe en la web, aunque el CRM esté cerrado. El aviso lo manda
// el servidor (supabase/functions/aviso-web) y lo recibe public/sw.js.

const puedeSonar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
/** En el iPhone los avisos solo existen para la app ya puesta en la pantalla de inicio. */
const faltaInstalar = () => /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone

const suscrito = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null

/** 'si', 'no', 'negado', 'instala' o 'nunca'. */
export async function comoSuena() {
  if (faltaInstalar()) return 'instala'
  if (!puedeSonar()) return 'nunca'
  if (Notification.permission === 'denied') return 'negado'
  return (await suscrito().catch(() => null)) ? 'si' : 'no'
}

async function pide(cuerpo) {
  const { data } = await sb.auth.getSession()
  const r = await fetch(`${FUNCIONES}/aviso-web`, { method: 'POST', headers: { apikey: SUPABASE_KEY, authorization: `Bearer ${data.session?.access_token || ''}`, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) })
  if (!r.ok) throw new Error(`aviso-web ${r.status}`)
  return r.json()
}

/** Lo da de alta y manda uno de prueba. Truena con un mensaje que se le puede enseñar a la gente. */
export async function prendeTimbre() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Este navegador no dio permiso, se cambia en los ajustes del sitio.')
  const reg = await navigator.serviceWorker.ready
  const { publica } = await pide({ accion: 'llave' })
  const s = (await suscrito()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publica }))
  const j = s.toJSON()
  const { error } = await sb.from('web_telefonos').upsert({ endpoint: j.endpoint, llaves: j.keys, quien: sesion.nombre || null }, { onConflict: 'endpoint' })
  if (error) throw new Error('No se pudo guardar, inténtalo de nuevo.')
  await pide({ accion: 'prueba', endpoint: j.endpoint })
}

export async function apagaTimbre() {
  const s = await suscrito()
  if (!s) return
  await sb.from('web_telefonos').delete().eq('endpoint', s.endpoint)
  await s.unsubscribe()
}
