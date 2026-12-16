import { store } from '../data/store.js'

// Qué preguntar en «Antes de cerrar». Aprende de las visitas ya hechas: en cada una quedó qué
// problemas tenía ese negocio (los que marcó y los que confirmó en esta misma ronda), así que
// se puede saber cuáles suelen ir juntos en cada giro.
//
// La cuenta, para un problema `c` que todavía no ha salido:
//   base(c)      qué tan seguido aparece en ese giro, suavizado: (veces + 1) / (visitas + 2)
//   junto(m, c)  de las visitas que tenían `m`, en cuántas estaba también `c`, jalado hacia la
//                base cuando hay pocas: (juntas + 2 · base) / (con_m + 2)
//   puntaje(c)   el promedio de junto(m, c) sobre lo que este cliente ya marcó; si no ha marcado
//                nada, la base
//
// Con menos de MIN_APRENDER visitas del giro no se aprende nada: sigue la regla de siempre
// (primero las áreas que no se han tocado, luego lo frecuente). Y al cliente no se le enseña
// ninguna cifra hasta tener MIN_CIFRA visitas.

export const MIN_APRENDER = 5
export const MIN_CIFRA = 10

/** Lo que tenía cada negocio de las visitas pasadas de un giro: una lista de conjuntos de ids. */
export function historial(nichoId, menosVisita = null) {
  const out = []
  for (const v of store.lista('visitas', (x) => (x.tipo ?? 1) === 1 && x.id !== menosVisita)) {
    if (store.uno('prospectos', v.prospecto_id)?.nicho !== nichoId) continue
    const d = v.datos || {}
    const tenia = new Set([...(d.marcados || []), ...Object.keys(d.ronda || {}).filter((k) => d.ronda[k] === true)])
    if (tenia.size) out.push(tenia)
  }
  return out
}

/**
 * Ordena los candidatos. `problemas` son los del giro, `marcados` los ids que este cliente ya
 * marcó y `pasadas` el historial. Devuelve [{ p, puntaje, de10, aprendido }], del más probable
 * al menos. `de10` (cuántos de cada diez negocios lo tienen) solo viene con datos suficientes.
 */
export function ordenar({ problemas, marcados = [], pasadas = [] }) {
  const N = pasadas.length
  const aprendido = N >= MIN_APRENDER
  const areas = new Set(problemas.filter((p) => marcados.includes(p.id)).map((p) => p.area))
  const veces = (id) => pasadas.filter((s) => s.has(id)).length
  const base = (id) => (veces(id) + 1) / (N + 2)
  const conDatos = marcados.filter((m) => veces(m) > 0)
  const puntaje = (id) => {
    if (!aprendido) return 0
    if (!conDatos.length) return base(id)
    return conDatos.reduce((s, m) => s + (pasadas.filter((x) => x.has(m) && x.has(id)).length + 2 * base(id)) / (veces(m) + 2), 0) / conDatos.length
  }
  return problemas
    .filter((p) => !marcados.includes(p.id))
    .map((p) => ({ p, puntaje: puntaje(p.id), de10: N >= MIN_CIFRA ? Math.round((veces(p.id) / N) * 10) : null, aprendido }))
    .sort((a, b) => b.puntaje - a.puntaje || areas.has(a.p.area) - areas.has(b.p.area) || !!b.p.frecuente - !!a.p.frecuente)
}

/** Las `n` preguntas de «Antes de cerrar» para la visita en curso. */
export const sugerir = (E, n = 3) => ordenar({ problemas: E.nicho.problemas, marcados: E.datos.marcados, pasadas: historial(E.nicho.id, E.visita.id) }).slice(0, n)

/**
 * Las cartas de la visita («¿le pasa?»), de lo que más sale en ese giro a lo que menos. Con
 * menos de MIN_APRENDER visitas, el orden del catálogo: primero lo marcado como frecuente.
 * El orden no cambia a media visita: la visita en curso no cuenta.
 */
export function ordenCartas(E, tope = 7) {
  const todos = E.nicho.problemas
  const frecuentes = todos.filter((p) => p.frecuente)
  const pasadas = historial(E.nicho.id, E.visita.id)
  if (pasadas.length < MIN_APRENDER) return (frecuentes.length >= 3 ? frecuentes : todos).slice(0, tope)
  const veces = (id) => pasadas.filter((s) => s.has(id)).length
  return todos
    .map((p, i) => ({ p, i, v: veces(p.id) }))
    .sort((a, b) => b.v - a.v || !!b.p.frecuente - !!a.p.frecuente || a.i - b.i)
    .slice(0, tope)
    .map((x) => x.p)
}
