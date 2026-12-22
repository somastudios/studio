import { SUPABASE_URL, SUPABASE_KEY } from '../config.js'

// Lo que el cliente abre con su enlace y sí vive en el servidor: su recibo y su propuesta. Sin la
// librería de Supabase, que pesa más que la página entera: son dos preguntas y no hay sesión.

/**
 * Pide un documento por su id. `cual` es 'recibo_ver' o 'propuesta_ver'. Devuelve null si no existe
 * y truena si no hubo respuesta (sin señal, o el servidor dormido).
 */
export async function pide(cual, id) {
  const corta = new AbortController()
  const reloj = setTimeout(() => corta.abort(), 12000)
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${cual}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ p_id: id }),
      signal: corta.signal,
    })
    if (!r.ok) throw new Error(`servidor ${r.status}`)
    return await r.json()
  } finally {
    clearTimeout(reloj)
  }
}

export const esId = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)

// ── Vista previa ──
// El CRM y estas páginas viven en la misma dirección. En el dispositivo de quien la preparó, la
// página se puede ver antes de mandarla (o antes de que suba) leyendo la copia de ahí mismo.

const filas = (tabla) => {
  try {
    return JSON.parse(localStorage.getItem('soma.db.' + tabla)) || []
  } catch {
    return []
  }
}
export const deAqui = {
  uno: (tabla, id) => filas(tabla).find((f) => f.id === id && !f.eliminado) || null,
  contacto: () => filas('ajustes').find((f) => f.id === 'contacto')?.valor || null,
}
