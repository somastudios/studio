import { store } from '../data/store.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { vocab } from '../content/base.js'
import { SOL } from '../content/soluciones.js'
import { sesion } from '../app/sesion.js'
import { hayDemo } from '../demos/index.js'
import { V1 } from '../content/visita.js'

// El estado de una visita en curso. Todo lo que el cliente dice o elige se guarda al momento:
// si se cierra la pestaña a media visita, al volver a abrirla sigue donde iba.

export function crearEstado(visitaId) {
  const visita = store.uno('visitas', visitaId)
  if (!visita) return null
  const prospecto = store.uno('prospectos', visita.prospecto_id)
  if (!prospecto) return null
  const nicho = nichoPorId(prospecto.nicho)

  const E = {
    visita,
    prospecto,
    nicho,
    v: vocab(nicho),
    datos: { marcados: [], propios: [], ronda: {}, escena: 0, ...(visita.datos || {}) },
    get negocio() {
      return E.prospecto.negocio || 'su negocio'
    },
    get plural() {
      return prospecto.nicho_otro && nicho.id === 'general' ? 'negocios' : nicho.plural
    },
    presentadores: () => {
      const todos = store.ajuste('presentadores') || []
      const ids = visita.presentadores || []
      const van = todos.filter((p) => ids.includes(p.id))
      return van.length ? van : todos.slice(0, 1)
    },

    /** Un problema por su id: del giro, o uno propio que el cliente dijo con sus palabras. */
    problema(id) {
      return nicho.problemas.find((p) => p.id === id) || E.datos.propios.find((p) => p.id === id) || null
    },
    marcados: () => E.datos.marcados.map((id) => E.problema(id)).filter(Boolean),

    guardaDatos() {
      E.visita = store.guardar('visitas', { id: visita.id, datos: E.datos })
    },
    ponVisita(c) {
      E.visita = store.guardar('visitas', { id: visita.id, ...c })
    },
    ponProspecto(c) {
      E.prospecto = store.guardar('prospectos', { id: prospecto.id, ...c })
    },

    hallazgo(pid) {
      return store.lista('hallazgos', (h) => h.visita_id === visita.id && h.problema_id === pid)[0] || null
    },
    hallazgos: () => store.lista('hallazgos', { visita_id: visita.id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)),
    ponHallazgo(pid, cambios = {}) {
      const p = E.problema(pid)
      const previo = E.hallazgo(pid)
      return store.guardar('hallazgos', {
        ...(previo ? { id: previo.id } : { prospecto_id: prospecto.id, visita_id: visita.id, problema_id: pid, area: p?.area || null, titulo: p?.titulo || '', matices: {}, etiquetas: [], rutas: [], estado: 'detectado', a_medida: !!p?.propio, orden: E.datos.marcados.indexOf(pid) }),
        ...cambios,
      })
    },
    quitaHallazgo(pid) {
      const h = E.hallazgo(pid)
      if (h) store.borrar('hallazgos', h.id)
    },

    /** La etiqueta de cada cuánto le pasa un problema, si ya lo dijo. */
    etiquetaFrecuencia(pid) {
      return V1.cartas.frecs.find((x) => x.id === E.datos.frecuencia?.[pid])?.e || null
    },
    /** Las etiquetas de un problema: lo que respondió en el diagnóstico y cada cuánto le pasa. */
    etiquetas(pid, respuestas = E.hallazgo(pid)?.matices || {}) {
      const p = E.problema(pid)
      const dichas = (p?.matices || []).filter((m) => m.id in respuestas).map((m) => (respuestas[m.id] ? m.si : m.no))
      return [E.etiquetaFrecuencia(pid), ...dichas].filter(Boolean)
    },
    ponFrecuencia(pid, cual) {
      E.datos.frecuencia = { ...(E.datos.frecuencia || {}), [pid]: cual }
      E.guardaDatos()
      E.ponHallazgo(pid, { etiquetas: E.etiquetas(pid) })
    },

    /** Marca o desmarca un problema. Devuelve si quedó marcado. */
    alterna(pid) {
      const i = E.datos.marcados.indexOf(pid)
      if (i >= 0) {
        E.datos.marcados.splice(i, 1)
        E.quitaHallazgo(pid)
        if (E.datos.urgente === pid) E.datos.urgente = null
      } else {
        E.datos.marcados.push(pid)
        E.ponHallazgo(pid)
      }
      E.guardaDatos()
      return i < 0
    },
    agregaPropio(titulo) {
      const id = `propio-${Date.now().toString(36)}`
      E.datos.propios.push({ id, titulo, area: null, propio: true, senal: '', matices: [], rutas: [] })
      E.datos.marcados.push(id)
      E.ponHallazgo(id, { a_medida: true, titulo })
      E.guardaDatos()
      return id
    },

    /** Lo que ya dijo de cada solución en los demás problemas: { sol: { interesa: 'título', no: true } }. */
    dichoEnOtros(pid) {
      const o = {}
      for (const h of E.hallazgos()) {
        if (h.problema_id === pid) continue
        for (const r of h.rutas || []) {
          const x = (o[r.sol] ||= {})
          if (r.reaccion === 'interesa') x.interesa = h.titulo || E.problema(h.problema_id)?.titulo || ''
          else if (r.reaccion === 'no') x.no = true
        }
      }
      return o
    },

    /**
     * Rutas de un problema, en el orden en que conviene ofrecerlas:
     *  1. las que encajan con lo que respondió (las que no, llevan `choca`)
     *  2. la que ya eligió para otro problema (`ya`: el título de ese problema): es la misma
     *     pieza, no se le vuelve a vender
     *  3. las que no ha descartado en otro problema (`descartada`)
     *  4. las que tienen demo, y luego el orden del catálogo
     */
    rutas(p, respuestas = {}) {
      const otros = E.dichoEnOtros(p.id)
      return (p.rutas || [])
        .map((r, i) => {
          let choca = null
          for (const [k, quiere] of Object.entries(r.pide || {})) {
            if (k in respuestas && respuestas[k] !== quiere) {
              const m = p.matices.find((x) => x.id === k)
              choca = m ? (respuestas[k] ? m.si : m.no) : 'su forma de operar'
            }
          }
          const solucion = SOL[r.sol]
          const d = otros[r.sol] || {}
          return { ...r, i, solucion, choca, ya: d.interesa || null, descartada: !!d.no && !d.interesa, conDemo: !!solucion && hayDemo(solucion.demo.modulo, solucion.demo.vista) }
        })
        .filter((r) => r.solucion)
        .sort((a, b) => !!a.choca - !!b.choca || !a.ya - !b.ya || a.descartada - b.descartada || b.conDemo - a.conDemo || a.i - b.i)
    },

    /** Cuántas piezas distintas resuelven lo que ya tiene solución. */
    piezas() {
      return new Set(E.hallazgos().flatMap((h) => (h.rutas || []).filter((r) => r.reaccion === 'interesa').map((r) => r.sol))).size
    },

    quien: () => sesion.nombre || E.presentadores()[0]?.nombre || '',
  }
  return E
}
