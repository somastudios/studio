import { ESQUEMA, TABLAS, AJUSTES_BASE, SIN_TEXTO } from './esquema.js'
import { uid, ahora } from '../app/util.js'

// Almacén local primero.
// Todo se lee y se escribe en este dispositivo al instante (memoria + localStorage), así una visita
// funciona aunque el negocio no tenga señal. Cada cambio se anota en una cola y, cuando hay sesión
// y conexión, la cola sube a Supabase y lo nuevo del servidor baja.
//
// Las reglas para que a nadie se le pierda nada (scripts/sincroniza.mjs las prueba con dos
// dispositivos y un Postgres de verdad):
//  - Una fila nueva sube completa; de una que ya existía suben solo las columnas que cambiaron. Si
//    Dalí mueve la etapa y Alex las notas del mismo negocio, se quedan las dos cosas. Si los dos
//    cambian la misma, gana la edición más nueva, aunque la otra haya tardado en subir.
//  - Un cambio sale de la cola cuando el servidor lo guardó y nadie lo tocó mientras subía.
//  - Una fila que el servidor no acepta se queda en la cola sin detener a las demás.
//  - Dos pestañas comparten lo guardado: antes de escribir, cada una toma lo que escribió la otra. Si
//    las dos escriben en el mismo instante, la que quedó encimada vuelve a poner lo suyo.

const LS = 'soma.db.'
const mem = {}
const escrito = {} // lo último que esta pestaña leyó o escribió de cada tabla, tal cual
let cola = [] // [{ tabla, id, v, campos, antes }]: `v` cambia con cada edición; sin `campos`, sube la fila completa
let marcas = {} // hasta dónde se ha bajado de cada tabla, en hora del servidor
const oyentes = new Set()
let nube = null // { sb, activo: () => bool, quien: () => uuid, vivo: () => Promise<bool> }
let reintentos = 0 // sincronizaciones seguidas que fallaron con el servidor dormido
let enCurso = null
let siguiente = null // la vuelta que sigue a la que va en curso
let vueltas = 0 // vueltas seguidas que dejaron algo por subir
let temporizador = 0
const estado = { ultima: null, error: null, sincronizando: false, despertando: false, atorados: 0, lleno: false }
const PAGINA = 1000 // lo más que el servidor entrega de una vez
const TANDA = 500 // lo más que se le manda de una vez
const TRASLAPE = 30000
const sinCaber = new Set() // lo que este navegador ya no pudo guardar
let turno = 0 // cambia al cerrar sesión: lo que venía en camino ya no se guarda

const leer = (k, def) => {
  try {
    const v = localStorage.getItem(k)
    return v ? JSON.parse(v) : def
  } catch {
    return def
  }
}

/** ¿Este navegador deja guardar? En vistas previas y en modo privado a veces no. */
let persistente = true
try {
  localStorage.setItem('soma.prueba', '1')
  localStorage.removeItem('soma.prueba')
} catch {
  persistente = false
}

const escribir = (k, v, crudo = false) => {
  if (!persistente) return false
  try {
    localStorage.setItem(k, crudo ? v : JSON.stringify(v))
    sinCaber.delete(k)
  } catch {
    sinCaber.add(k)
  }
  estado.lleno = sinCaber.size > 0
  return !sinCaber.has(k)
}

/** Lo que hay guardado, tal cual. */
const crudo = (k) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}

/** Toma lo que otra pestaña (o la app instalada) haya guardado en esta tabla. Devuelve si había algo. */
function alcanza(t) {
  const s = crudo(LS + t)
  if (mem[t] && s === escrito[t]) return false
  escrito[t] = s
  mem[t] = new Map()
  try {
    for (const f of JSON.parse(s || '[]')) pon(t, f)
  } catch {}
  if (s) repone(t)
  return true
}

function alcanzaCola() {
  const s = crudo('soma.cola')
  if (s === escrito.cola) return
  escrito.cola = s
  cola = leer('soma.cola', [])
  if (s) reponeCola()
}

function guardaCola() {
  const s = JSON.stringify(cola)
  if (escribir('soma.cola', s, true)) escrito.cola = s
}

function cargar() {
  TABLAS.forEach(alcanza)
  alcanzaCola()
  marcas = leer('soma.marcas', {})
}

function persistir(t) {
  const s = JSON.stringify([...mem[t].values()])
  if (escribir(LS + t, s, true)) escrito[t] = s
}
const emitir = (tabla) => oyentes.forEach((fn) => fn(tabla))

// Lo que guarda una pestaña tarda unos milisegundos en verse en la otra. Si la otra escribe en ese
// instante, encima lo que no alcanzó a ver. Por eso cada una recuerda un momento lo que acaba de
// escribir: si en lo guardado ya no está, lo vuelve a poner.
// Lo editado aquí y lo que bajó del servidor van por separado. Varias ediciones seguidas de una fila son
// una: `era` es la tabla antes de la primera, `fila` cómo quedó con la última y `v` la versión en la cola.
const recientes = new Map()
const claveDe = (r, mia) => [r.tabla, r.id, mia ? 'editada' : 'bajada'].join(' ')

function recuerda(filas) {
  const t = performance.now()
  for (const [k, r] of recientes) if (r.hasta < t) recientes.delete(k)
  for (const r of filas) {
    const k = claveDe(r, r.v)
    const x = recientes.get(k)
    recientes.delete(k) // para que quede al final: van en el orden en que se escribieron
    recientes.set(k, { ...r, campos: x ? x.campos && [...new Set([...x.campos, ...(r.campos || [])])] : r.campos, era: x ? x.era : escrito[r.tabla], hasta: t + 3000 })
  }
}

const deAntes = (r) => JSON.parse(r.era || '[]').find((f) => f.id === r.id) || {}

function repone(t) {
  let falto = false
  for (const r of recientes.values()) {
    if (r.tabla !== t || r.hasta < performance.now()) continue
    const hay = mem[t].get(r.id)
    if (!hay || (!r.campos && Date.parse(hay.actualizado) < Date.parse(r.fila.actualizado))) pon(t, r.fila)
    else {
      // de una columna que quedó como estaba antes, la otra no vio el cambio; si trae algo distinto, lo cambió ella
      const era = r.campos ? deAntes(r) : {}
      const perdidas = (r.campos || []).filter((k) => igual(hay[k], era[k]) && !igual(hay[k], r.fila[k]))
      if (!perdidas.length) continue
      pon(t, { ...hay, ...solo(r.fila, perdidas), actualizado: Date.parse(hay.actualizado) > Date.parse(r.fila.actualizado) ? horaDe(hay) : r.fila.actualizado })
    }
    falto = true
  }
  if (falto) persistir(t)
}

function reponeCola() {
  let falto = false
  for (const r of recientes.values()) {
    if (!r.v || r.hasta < performance.now()) continue
    const c = cola.find((x) => x.tabla === r.tabla && x.id === r.id)
    const nuevas = r.campos && c?.campos ? r.campos.filter((k) => !c.campos.includes(k)) : r.campos
    if (c && (!c.campos || (r.campos && !nuevas.length))) continue
    falto = true
    if (!r.campos) {
      cola = cola.filter((x) => x !== c)
      cola.push({ tabla: r.tabla, id: r.id, v: r.v })
      continue
    }
    const x = c || { tabla: r.tabla, id: r.id, campos: [], antes: {} }
    if (!c) cola.push(x)
    x.v = Math.max(x.v || 0, r.v)
    x.campos.push(...nuevas)
    x.antes = { ...solo(deAntes(r), nuevas), ...x.antes }
  }
  if (falto) guardaCola()
}

function programa(ms) {
  clearTimeout(temporizador)
  temporizador = setTimeout(() => store.sincronizar(), ms)
}

const esObjeto = (v) => !!v && typeof v === 'object'

/** La fila como quedó guardada la última vez. De una lista o un objeto es lo único confiable: quien lo
 *  editó en su lugar cambió también el que está en memoria. */
function guardada(tabla, id) {
  try {
    return JSON.parse(escrito[tabla]).find((f) => f.id === id)
  } catch {
    return null
  }
}

/** Anota un cambio por subir, antes de guardar la fila. `campos`: las columnas que cambiaron, o nada si
 *  la fila es nueva. `previa`: cómo estaba, para saber después si alguien más cambió lo mismo. */
function encolar(tabla, id, campos, previa) {
  alcanzaCola()
  let c = cola.find((x) => x.tabla === tabla && x.id === id)
  if (!c) cola.push((c = campos ? { tabla, id, campos: [], antes: {} } : { tabla, id }))
  c.v = (c.v || 0) + 1
  if (!campos) delete c.campos
  else if (c.campos) {
    const nuevas = campos.filter((k) => !c.campos.includes(k))
    const antes = nuevas.some((k) => esObjeto(previa[k])) ? guardada(tabla, id) : previa
    c.campos.push(...nuevas)
    if (antes) nuevas.forEach((k) => (c.antes[k] = antes[k] ?? null))
  }
  guardaCola()
  programa(1500)
  return c.v
}

/** Saca de la cola lo que ya subió. Si alguien lo volvió a tocar mientras subía, se queda con lo que
 *  cambió después; `subio` es lo que el servidor ya tiene. */
function saca(c, subio) {
  alcanzaCola()
  const r = recientes.get(claveDe(c, true))
  if (r?.v <= c.v) r.v = 0 // ya subió: no hay que volver a formarlo
  const x = cola.find((y) => y.tabla === c.tabla && y.id === c.id)
  if (!x) return
  if (x.v === c.v) cola = cola.filter((y) => y !== x)
  else if (subio) {
    const fila = mem[c.tabla].get(c.id)
    const { cols, servidor = [] } = ESQUEMA[c.tabla]
    x.campos = (x.campos || cols).filter((k) => k !== 'id' && k !== 'actualizado' && !servidor.includes(k) && fila[k] !== undefined && !(k in subio && igual(fila[k], subio[k])))
    x.antes = { ...x.antes, ...solo(subio, x.campos.filter((k) => k in subio)) }
    if (!x.campos.length) cola = cola.filter((y) => y !== x)
  }
  guardaCola()
}

const espera = (c) => !c.mal && !c.falta

let desfase = leer('soma.desfase', 0) // cuánto va adelantado este reloj contra el del servidor, en ms

/** El servidor dice a qué hora recibió cada fila: con eso se corrige el reloj de aquí. Si no, lo que
 *  hace uno con el reloj adelantado parecería más nuevo que todo lo demás, hasta que un pago con
 *  tarjeta, que el servidor anota con su propia hora. */
function mideReloj(antes, filas) {
  const s = Date.parse(filas.at(-1)?.sincronizado)
  if (!s) return
  const d = Math.round((antes + Date.now()) / 2 - s)
  desfase = Math.abs(d) > 2000 ? d : 0
  escribir('soma.desfase', desfase)
}

/** La hora de un cambio. Nunca anterior a la que ya traía la fila: el servidor ignora lo que parezca
 *  más viejo que lo suyo. */
function horaDe(previa) {
  const t = new Date(Date.now() - desfase).toISOString()
  const p = Date.parse(previa?.actualizado || '') || 0
  return p >= Date.parse(t) ? new Date(p + 1).toISOString() : t
}

/** Una fecha o un número que quedó vacío en un formulario es «nada», no un texto vacío. */
const sinVacios = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v === undefined || (v === '' && SIN_TEXTO.has(k)) ? null : v]))

/** Las filas no se editan en su lugar: se manda el cambio con `guardar`, que así sabe qué subir. En
 *  desarrollo van congeladas para que quien lo olvide truene en las pruebas. */
const pon = (t, fila) => mem[t].set(fila.id, import.meta.env?.DEV ? Object.freeze(fila) : fila)

const solo = (fila, campos) => Object.fromEntries(campos.map((k) => [k, fila[k]]))

const FECHA = /^\d{4}-\d\d-\d\dT/
/** ¿Dicen lo mismo? El servidor escribe las horas de otra forma y ordena a su modo lo que va en JSON. */
function igual(a, b) {
  a ??= null
  b ??= null
  if (a === b) return true
  if (typeof a === 'string' && typeof b === 'string') return FECHA.test(a) && FECHA.test(b) && Date.parse(a) === Date.parse(b)
  if (!esObjeto(a) || !esObjeto(b)) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => igual(a[x], b[x]))
}

const coincide = (fila, filtro) => {
  if (!filtro) return true
  if (typeof filtro === 'function') return filtro(fila)
  for (const k in filtro) if (fila[k] !== filtro[k]) return false
  return true
}

/** Solo las columnas que el servidor acepta, sin las que le pertenecen a él. Con `campos`, solo esas. */
function paraSubir(tabla, fila, campos) {
  const { cols, servidor = [] } = ESQUEMA[tabla]
  const o = {}
  for (const c of cols) {
    if (servidor.includes(c) || fila[c] === undefined) continue
    if (!campos || c === 'id' || c === 'actualizado' || campos.includes(c)) o[c] = fila[c]
  }
  return sinVacios(o)
}

// ── Subir ──

/** ¿Al servidor le falta esa tabla completa? Pasa cuando la app ya la trae y la migración sigue sin
 *  aplicarse: lo de esa tabla espera en la cola y todo lo demás sube y baja como siempre. */
const sinTabla = (error) => error?.code === 'PGRST205' || error?.code === '42P01'

/** Manda una tanda de filas de la misma tabla. Dice cuáles guardó el servidor, a cuáles les falta una
 *  columna allá y cuáles no aceptó, con el motivo. */
async function manda(t, filas) {
  const r = { guardadas: new Set(), faltan: new Set(), mal: new Map() }
  let van = filas
  for (;;) {
    const antes = Date.now()
    const { data, error } = await nube.sb.from(t).upsert(van).select('id, sincronizado')
    if (!error) {
      mideReloj(antes, data)
      data.forEach((x) => r.guardadas.add(x.id))
      return r
    }
    if (sinTabla(error)) {
      van.forEach((f) => r.faltan.add(f.id))
      return r
    }
    // Al servidor le falta una columna nueva (una migración sin aplicar): lo demás de la fila sube
    // sin ella y esas filas se quedan en la cola para cuando la columna exista.
    const falta = error.code === 'PGRST204' && /'([a-z_]+)' column/.exec(error.message || '')?.[1]
    if (falta && van.some((f) => falta in f)) {
      van.forEach((f) => f[falta] !== undefined && r.faltan.add(f.id))
      van = van.map(({ [falta]: _, ...f }) => f)
      continue
    }
    // Un dato que no cabe en su columna: se parte la tanda hasta dar con él, para que lo demás sí suba.
    if (!/^2[23]/.test(error.code || '')) throw error
    if (van.length === 1) {
      r.mal.set(van[0].id, error.message)
      return r
    }
    const mitad = van.length >> 1
    for (const parte of [van.slice(0, mitad), van.slice(mitad)]) {
      const x = await manda(t, parte)
      x.guardadas.forEach((id) => r.guardadas.add(id))
      x.faltan.forEach((id) => r.faltan.add(id))
      x.mal.forEach((m, id) => r.mal.set(id, m))
    }
    return r
  }
}

/** El servidor ya tenía algo más nuevo de estas filas: se trae y encima se pone lo que cambió aquí. */
async function rehaz(t, viejas) {
  const mio = turno
  for (let i = 0; i < viejas.length; i += 100) {
    const van = viejas.slice(i, i + 100)
    const { data, error } = await nube.sb.from(t).select('*').in('id', van.map((c) => c.id))
    if (error) throw error
    if (mio !== turno) return
    aplica(t, data, van.filter((c) => !c.campos))
  }
}

async function subir() {
  alcanzaCola()
  const tandas = new Map()
  for (const c of cola) {
    delete c.mal
    delete c.falta
    const fila = mem[c.tabla]?.get(c.id)
    if (!fila) continue
    // cada tanda lleva las mismas columnas: así, las que nadie tocó ni se mandan
    const clave = [c.tabla, ...(c.campos ? [...c.campos].sort() : ['todo'])].join(' ')
    if (!tandas.has(clave)) tandas.set(clave, { t: c.tabla, de: [] })
    // una copia: mientras sube, alguien puede seguir editando la de aquí
    tandas.get(clave).de.push({ c: { ...c }, fila: structuredClone(paraSubir(c.tabla, fila, c.campos)) })
  }
  cola.filter((c) => !mem[c.tabla]?.has(c.id)).forEach((c) => saca(c))
  // Los prospectos primero: lo demás apunta a ellos.
  for (const { t, de } of [...tandas.values()].sort((a, b) => TABLAS.indexOf(a.t) - TABLAS.indexOf(b.t))) {
    for (let i = 0; i < de.length; i += TANDA) {
      const van = de.slice(i, i + TANDA)
      const r = await manda(t, van.map((x) => x.fila))
      const viejas = []
      for (const { c, fila } of van) {
        const sigue = (x) => Object.assign(cola.find((y) => y.tabla === t && y.id === c.id) || {}, x)
        if (r.mal.has(c.id)) sigue({ mal: r.mal.get(c.id) })
        else if (r.faltan.has(c.id)) sigue({ falta: true })
        else if (r.guardadas.has(c.id)) saca(c, fila)
        else viejas.push(c)
      }
      if (viejas.length) await rehaz(t, viejas)
    }
  }
}

// ── Bajar ──

const vista = {} // por tabla: la última marca, desde cuándo es la última y si ya se repasó

/** Lo que cambió en el servidor desde la última vez, de mil en mil. Se empieza medio minuto antes: si
 *  dos dispositivos escriben a la vez, una fila puede aparecer con una hora anterior a la última que
 *  ya se había bajado. Pasado ese rato ya no puede, y se deja de repasar para no gastar datos. */
async function trae(t) {
  const todas = []
  const m = marcas[t]
  const v = vista[t]?.m === m && vista[t] ? vista[t] : (vista[t] = { m, t: Date.now() })
  const repasa = Date.now() - v.t > TRASLAPE
  let desde = m && (v.firme ? m : new Date(Date.parse(m) - TRASLAPE).toISOString())
  for (;;) {
    let q = nube.sb.from(t).select('*').order('sincronizado', { ascending: true }).limit(PAGINA)
    if (desde) q = q.gte('sincronizado', desde)
    const { data, error } = await q
    if (sinTabla(error)) return todas
    if (error) throw error
    todas.push(...data)
    const fin = data.at(-1)?.sincronizado
    if (data.length < PAGINA || fin === desde) {
      v.firme ||= repasa
      return todas
    }
    desde = fin
  }
}

/** Lo de aquí encima de lo del servidor, columna por columna. Cambia `c.campos` a lo que sigue por subir. */
function junta(aqui, f, c) {
  const masNueva = Date.parse(f.actualizado) > Date.parse(aqui.actualizado)
  if (masNueva) c.campos = c.campos.filter((k) => !(k in (c.antes || {})) || igual(f[k], c.antes[k]))
  return { ...f, ...solo(aqui, c.campos), actualizado: masNueva ? horaDe(f) : aqui.actualizado }
}

/** Pone aquí las filas del servidor sin pisar lo que falta por subir. `suyas`: las de la cola que se
 *  dan por perdidas porque la versión del servidor es más nueva. */
function aplica(t, filas, suyas = []) {
  if (!filas.length) return
  let toca = alcanza(t)
  alcanzaCola()
  const pendientes = new Map(cola.filter((c) => c.tabla === t).map((c) => [c.id, c]))
  for (const c of suyas) {
    if (pendientes.get(c.id)?.v !== c.v) continue
    pendientes.delete(c.id)
    saca(c)
  }
  const puestas = []
  for (const { sincronizado: _, ...f } of filas) {
    const aqui = mem[t].get(f.id)
    const c = aqui && pendientes.get(f.id)
    const fila = !c ? f : c.campos ? junta(aqui, f, c) : aqui
    if (c?.campos && !c.campos.length) saca(c)
    if (aqui && ESQUEMA[t].cols.every((k) => igual(aqui[k], fila[k]))) continue
    pon(t, fila)
    puestas.push({ tabla: t, id: f.id, fila })
    toca = true
  }
  if (pendientes.size) guardaCola()
  if (!toca) return
  recuerda(puestas)
  persistir(t)
  emitir(t)
}

export const store = {
  /** Filas vigentes de una tabla. `filtro` es un objeto de igualdades o una función. */
  lista(tabla, filtro) {
    const out = []
    for (const f of mem[tabla].values()) if (!f.eliminado && coincide(f, filtro)) out.push(f)
    return out
  },

  uno(tabla, id) {
    const f = id ? mem[tabla].get(id) : null
    return f && !f.eliminado ? f : null
  },

  /** Crea o actualiza. Devuelve la fila completa. Lo que no mandes se conserva. */
  guardar(tabla, datos) {
    alcanza(tabla)
    const id = datos.id || uid()
    const previa = mem[tabla].get(id)
    const x = sinVacios(datos)
    // lo que cambió: un texto o un número se compara; una lista o un objeto cuenta siempre, porque
    // quien lo manda pudo editarlo en su lugar y ya no se nota la diferencia
    const campos = previa && datos !== previa && Object.keys(x).filter((k) => k !== 'id' && k !== 'actualizado' && (esObjeto(x[k]) || x[k] !== (previa[k] ?? null)))
    if (campos && !campos.length) return previa
    const t = horaDe(previa)
    const fila = { ...(previa || { creado: t, creado_por: nube?.quien?.() || null }), ...x, id, actualizado: t }
    if (tabla === 'ajustes') delete fila.creado_por
    recuerda([{ tabla, id, fila, campos, v: encolar(tabla, id, campos, previa) }])
    pon(tabla, fila)
    persistir(tabla)
    emitir(tabla)
    return fila
  },

  /** Borrado suave: la fila deja de aparecer aquí y en los demás dispositivos. */
  borrar(tabla, id) {
    alcanza(tabla)
    const previa = mem[tabla].get(id)
    if (!previa) return
    const t = horaDe(previa)
    const fila = { ...previa, eliminado: t, actualizado: t }
    const campos = ['eliminado']
    recuerda([{ tabla, id, fila, campos, v: encolar(tabla, id, campos, previa) }])
    pon(tabla, fila)
    persistir(tabla)
    emitir(tabla)
  },

  /** Avísame cuando cambie algo. Devuelve la función para dejar de escuchar. */
  alCambiar(fn) {
    oyentes.add(fn)
    return () => oyentes.delete(fn)
  },

  /** Un ajuste, con su valor de fábrica si nadie lo ha tocado. */
  ajuste(clave) {
    const f = mem.ajustes.get(clave)
    const base = AJUSTES_BASE[clave]
    if (!f || f.eliminado) return structuredClone(base)
    if (base && typeof base === 'object' && !Array.isArray(base)) return { ...structuredClone(base), ...f.valor }
    return f.valor
  },

  ponAjuste(clave, valor) {
    return store.guardar('ajustes', { id: clave, valor })
  },

  /** Línea en la bitácora de un prospecto. */
  anotar(prospecto_id, tipo, texto, datos = null, quien = null) {
    return store.guardar('bitacora', { prospecto_id, tipo, texto, datos, quien })
  },

  conectar(n) {
    nube = n
  },

  get estado() {
    return { ...estado, pendientes: cola.length, conNube: !!nube?.activo?.(), persistente }
  },

  /** ¿Esta fila tiene algo que todavía no llega al servidor? */
  porSubir(tabla, id) {
    return cola.some((c) => c.tabla === tabla && c.id === id)
  },

  /** Sube lo pendiente y baja lo nuevo. No hace nada sin sesión o sin conexión. */
  async sincronizar() {
    if (!nube?.activo?.() || !navigator.onLine) return false
    // Lo que se guardó cuando ya iba una vuelta no alcanzó a subir en ella: quien espera, espera a
    // la que sí lo lleva.
    if (enCurso) {
      siguiente ||= enCurso.then((ok) => {
        siguiente = null
        return ok && cola.some(espera) ? store.sincronizar() : ok
      })
      return siguiente
    }
    estado.sincronizando = true
    emitir('_sync')
    const mio = turno
    enCurso = (async () => {
      try {
        await subir()
        if (mio !== turno) return false
        marcas = leer('soma.marcas', marcas)
        const llega = await Promise.all(TABLAS.map(trae))
        if (mio !== turno) return false
        TABLAS.forEach((t, i) => {
          aplica(t, llega[i])
          const fin = llega[i].at(-1)?.sincronizado
          if (fin && !(marcas[t] >= fin)) marcas[t] = fin
        })
        // si algo no cupo aquí, la marca no se anota: al volver a abrir se baja otra vez
        if (!estado.lleno) escribir('soma.marcas', marcas)
        estado.ultima = ahora()
        estado.error = null
        estado.despertando = false
        estado.atorados = cola.filter((c) => c.mal).length
        reintentos = 0
        // lo que se tocó mientras tanto sube enseguida; si algo no avanza, espera al siguiente minuto
        vueltas = cola.some(espera) ? vueltas + 1 : 0
        if (vueltas && vueltas < 5) programa(300)
        return true
      } catch (e) {
        if (mio !== turno) return false
        estado.error = e?.message || 'No se pudo sincronizar.'
        // Supabase duerme los proyectos sin uso: la petición que falló ya lo está despertando.
        // Se reintenta pronto (hasta seis veces) en lugar de esperar al siguiente minuto.
        const dormido = navigator.onLine && nube?.vivo && !(await nube.vivo())
        estado.despertando = !!dormido && reintentos < 6
        if (estado.despertando) {
          reintentos++
          setTimeout(() => store.sincronizar(), 12000)
        }
        return false
      } finally {
        estado.sincronizando = false
        enCurso = null
        emitir('_sync')
      }
    })()
    return enCurso
  },

  /** La sincronización que va corriendo, si hay una. */
  get vuelta() {
    return enCurso
  },

  /** Borra la copia de este dispositivo (al cerrar sesión). Lo ya sincronizado sigue en la nube. */
  vaciar() {
    turno++
    clearTimeout(temporizador)
    for (const t of TABLAS) {
      mem[t] = new Map()
      escrito[t] = null
      try {
        localStorage.removeItem(LS + t)
      } catch {}
    }
    cola = []
    recientes.clear()
    escrito.cola = null
    marcas = {}
    sinCaber.clear()
    Object.assign(estado, { ultima: null, error: null, atorados: 0, lleno: false })
    try {
      localStorage.removeItem('soma.cola')
      localStorage.removeItem('soma.marcas')
    } catch {}
    emitir('_todo')
  },
}

cargar()

if (typeof window !== 'undefined') {
  /** Lo que guardó otra pestaña se ve aquí sin recargar. */
  const mira = () => {
    if (!persistente) return
    alcanzaCola()
    marcas = leer('soma.marcas', {})
    TABLAS.filter(alcanza).forEach(emitir)
  }
  let avisado = 0
  addEventListener('storage', (e) => {
    if (e.key && !/^soma\.(db\.|cola|marcas)/.test(e.key)) return
    clearTimeout(avisado)
    if (recientes.size) mira()
    else avisado = setTimeout(mira, 30)
  })
  addEventListener('online', () => store.sincronizar())
  document.addEventListener('visibilitychange', () => {
    // al irse a WhatsApp el teléfono congela la página: lo pendiente sube antes, sin esperar su turno
    if (document.hidden) return void (cola.some(espera) && store.sincronizar())
    mira()
    store.sincronizar()
  })
  setInterval(() => !document.hidden && store.sincronizar(), 60000)
}
