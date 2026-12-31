// Lo que la web le pregunta y le manda al servidor. No hay cuentas: el diagnóstico entra por un buzón
// que deja meter y no deja ver, y cada quien solo puede leer el suyo, con el enlace que se le da.
import { SUPABASE_KEY, SUPABASE_URL } from '../config.js'

/**
 * Una copia de la página fuera de su dirección, como la vista previa de Claude: ahí no se puede hablar con el servidor y
 * un piso arriba no está Studio. Si algún día Soma tiene su propio dominio, se agrega aquí.
 */
export const FUERA = !/^(somastudios\.github\.io|localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || new URLSearchParams(location.search).has('fuera')

async function llama(cual, cuerpo, espera = 15000) {
  if (FUERA) throw Object.assign(new Error('vista previa'), { codigo: 403 })
  const corta = new AbortController(), reloj = setTimeout(() => corta.abort(), espera)
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${cual}`, { method: 'POST', headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), signal: corta.signal, keepalive: JSON.stringify(cuerpo).length < 60000 })
    if (!r.ok) throw Object.assign(new Error(`servidor ${r.status}`), { codigo: r.status })
    const t = await r.text()
    return t ? JSON.parse(t) : null
  } finally {
    clearTimeout(reloj)
  }
}

const lee = (k, d = null) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d
  } catch {
    return d
  }
}
const guarda = (k, v) => {
  try {
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}

// ── el diagnóstico ──
const MIO = 'soma-diagnostico'
export const mio = () => lee(MIO)
export const guardaMio = (d) => guarda(MIO, d)

let enviando = null
/**
 * Manda el diagnóstico como va. Si el servidor está dormido (tarda hasta 40 segundos) o no hay señal,
 * insiste solo, cada vez más espaciado, y se queda guardado para la próxima visita.
 * Resuelve en `true` nada más cuando el servidor dijo que sí lo tiene.
 */
export function manda(d, { alTardar, veces = 7 } = {}) {
  const v = (d.v = (d.v || 0) + 1)
  guardaMio(d)
  const intenta = async () => {
    for (let i = 0; i < veces; i++) {
      if (d.v !== v) return enviando // ya va una versión más nueva
      try {
        await llama('web_guarda', { p_id: d.id, p_datos: limpio(d) }, 14000 + i * 6000)
        d.subido = v
        if (mio()?.id === d.id) guardaMio(d) // si ya se está haciendo el de otro negocio, ese no se toca
        return true
      } catch (e) {
        if (e.codigo >= 400 && e.codigo < 500 && e.codigo !== 408 && e.codigo !== 429) return false // no lo quiso: insistir no sirve
        alTardar?.(i)
        await new Promise((r) => setTimeout(r, Math.min(20000, 1200 * 2 ** i)))
      }
    }
    return false
  }
  return (enviando = intenta())
}
/** Va a empezar el de otro negocio en este mismo aparato: si el de antes no ha llegado, se aparta y sale después. */
const APARTE = 'soma-apartados', falta = (d) => !!d?.tel && (d.subido || 0) < (d.v || 0)
export const aparta = (d) => falta(d) && guarda(APARTE, [...lee(APARTE, []).filter((q) => q.id !== d.id), d].slice(-6))
/** Lo que se quedó sin mandar la vez pasada sale solo en cuanto se abre la página. */
export async function pendiente() {
  const d = mio()
  if (falta(d)) manda(d, { veces: 4 })
  for (const q of lee(APARTE, [])) {
    const ok = await llama('web_guarda', { p_id: q.id, p_datos: limpio(q) }).then(() => true, (e) => e.codigo === 400)
    if (ok) guarda(APARTE, lee(APARTE, []).filter((x) => x.id !== q.id))
  }
}
addEventListener('online', pendiente)

const corto = (s, n) => String(s ?? '').trim().slice(0, n)
const limpio = (d) => ({
  negocio: corto(d.negocio, 80),
  giro: corto(d.giro, 40),
  giro_otro: corto(d.giroOtro, 80),
  contacto: corto(d.contacto, 80),
  telefono: corto(d.tel, 20),
  completo: !!d.completo,
  avance: Math.round(d.avance || 0),
  respuestas: d.respuestas || {},
  matices: d.matices || {},
  propias: (d.propias || []).slice(0, 5).map((t) => corto(t, 300)),
  marcados: (d.marcados || []).slice(0, 24).map((t) => corto(t, 140)),
  pesa: corto(d.pesa, 60),
  frecuencia: corto(d.frecuencia, 20),
  extras: Object.fromEntries(Object.entries(d.extras || {}).slice(0, 8).map(([k, v]) => [corto(k, 30), corto(v, 200)])),
  de: corto(d.de, 120),
})

export const ver = (id) => llama('web_ver', { p_id: id }, 30000)

// ── cuántos vienen, cuántos escriben ──
const contado = new Set()
/** Suma uno a la cuenta del día. No guarda quién fue. */
export function cuenta(que) {
  if (contado.has(que) || location.hostname === 'localhost') return
  contado.add(que)
  llama('web_cuenta', { p_que: que }, 20000).catch(() => {})
}

// ── lo que el equipo cambió desde Studio: textos y trabajos ──
const PANEL = 'soma-panel'
export const panel = () => lee(PANEL)
/** Trae lo del panel para la próxima vez, y lo entrega si llega a tiempo para esta. */
export const traePanel = () => llama('web_lee', {}, 9000).then((p) => (p && guarda(PANEL, p), p)).catch(() => null)
