import gsap from 'gsap'
import { $, pad, fade } from '../core/fx.js'
import { flujo, animaFlujo } from '../core/flujo.js'
import { V1 } from '../content/visita.js'
import { AREA, txt } from '../content/base.js'
import { abrirDemo, montarDemo } from '../demos/host.js'
import { hayDemo } from '../demos/index.js'
import { esc, plantilla } from '../app/util.js'
import { escena, tx, linea } from './base.js'

// El diagnóstico, una cosa a la vez. A la izquierda queda fijo el problema; a la derecha solo
// hay una cosa que contestar:
//   1. «Para entenderlo»: una pregunta de sí o no. Al contestar entra la siguiente.
//   2. «Esto haríamos»: una sola propuesta, la que mejor encaja con lo que respondió. Se puede
//      probar en una demo, y se contesta «Me interesa» o «Ver otra opción».
//   3. Anotado: queda marcada y se pasa al siguiente problema.
// Lo que ya eligió para otro problema no se le vuelve a ofrecer: se le dice que esa misma pieza
// también resuelve este. Todo queda en su expediente al momento.

export const diagnostico = (E) =>
  escena({
    id: 'diagnostico',
    theme: 'paper',
    title: V1.diag.nav,
    pinta(el, { dot, deck, dir, on, alEscribir }) {
      const T = V1.diag
      // Solo se diagnostica lo que más le pesa. Lo demás queda anotado para la demostración; si
      // hay tiempo y ganas, «Ver otro de los que marcó» abre los que siguen.
      const todos = E.marcados()
      const urg = todos.find((x) => x.id === E.datos.urgente) || todos[0]
      let cola = urg ? [urg] : []
      let i = 0
      let momento = 'q' // 'q' pregunta · 'p' propuesta
      let qi = 0 // pregunta a la vista
      let foco = 0 // opción a la vista
      let animacion = null
      let vista = null // el sistema de verdad, en chico, junto a la propuesta

      if (!cola.length) {
        el.innerHTML = `<div class="scene-inner vd vd--vacio"><div><h2 class="t-display vd-h">${esc(T.vacioT)}</h2><p class="t-body vd-senal">${esc(T.vacioD)}</p><i class="vd-a0" data-dot></i></div></div>`
        return { anchor: () => $(el, '.vd-a0') }
      }

      const p = () => cola[i]
      const h = () => E.hallazgo(p().id) || E.ponHallazgo(p().id)
      const respuestas = () => h().matices || {}
      const preguntas = () => p().matices || []
      // las opciones que sí encajan con lo que respondió; si ninguna encaja, todas
      const rutas = () => {
        const R = E.rutas(p(), respuestas())
        const caben = R.filter((r) => !r.choca)
        return caben.length ? caben : R
      }
      const reaccion = (sol) => (h().rutas || []).find((r) => r.sol === sol)?.reaccion || null
      const todasNo = () => {
        const R = rutas()
        return R.length > 0 && R.every((r) => reaccion(r.sol) === 'no')
      }
      const aceptada = () => rutas().findIndex((r) => reaccion(r.sol) === 'interesa')
      const ultimo = () => i === cola.length - 1

      function ponReaccion(sol, valor) {
        const lista = (h().rutas || []).filter((r) => r.sol !== sol)
        if (valor) lista.push({ sol, reaccion: valor })
        const interesa = lista.filter((r) => r.reaccion === 'interesa').map((r) => r.sol)
        const previa = h().elegida
        E.ponHallazgo(p().id, { rutas: lista, elegida: interesa.includes(previa) ? previa : interesa[0] || null, estado: 'explorado' })
      }

      /** Al llegar a un problema: a su primera pregunta sin contestar, o directo a la propuesta. */
      function situar() {
        const r = respuestas()
        const falta = preguntas().findIndex((m) => !(m.id in r))
        momento = falta >= 0 ? 'q' : 'p'
        qi = Math.max(0, falta)
        const a = aceptada()
        const R = rutas()
        foco = a >= 0 ? a : Math.max(0, R.findIndex((x) => !reaccion(x.sol)))
      }

      // ── Izquierda: el problema, siempre a la vista ──
      function izquierda() {
        const x = p()
        const r = respuestas()
        const dichas = preguntas().filter((m) => m.id in r)
        $(el, '.vd-izq').innerHTML = `
          <p class="t-ceja vd-k">${cola.length > 1 ? `${pad(i + 1)} / ${pad(cola.length)}${x.area ? ` · ${esc(AREA[x.area]?.nombre || '')}` : ''}` : esc(T.urgeK)}</p>
          <h2 class="t-display vd-h">${esc(x.titulo)}</h2>
          ${x.senal ? `<p class="t-body vd-senal">${esc(x.senal)}</p>` : ''}
          ${
            dichas.length
              ? `<div class="vd-dichas"><p class="t-label vd-k">${esc(T.registrado)}</p>${dichas
                  .map((m) => `<button type="button" class="v-chip vd-dicha" data-repregunta="${esc(m.id)}" aria-pressed="false">${esc(r[m.id] ? m.si : m.no)}</button>`)
                  .join('')}</div>`
              : ''
          }
          <input class="v-in vd-nota" name="nota" autocomplete="off" placeholder="${esc(T.notaPh)}" value="${esc(h().nota || '')}" aria-label="${esc(T.notaPh)}" />
          ${todos.length > cola.length ? `<button type="button" class="vd-otro" data-otro>${esc(T.otro)}</button>` : ''}`
      }

      // ── Derecha: lo único que hay que contestar ahora ──
      function derecha({ animar = true } = {}) {
        const zona = $(el, '.vd-der')
        animacion?.kill()
        vista?.destruir()
        vista = null
        const Q = preguntas()
        if (momento === 'q' && Q[qi]) {
          const m = Q[qi]
          const r = respuestas()
          zona.innerHTML = `
            <div class="vd-panel vd-pq">
              <p class="t-label vd-k"><i class="vd-pa"></i>${esc(T.preguntaK)}${Q.length > 1 ? ` · ${qi + 1} de ${Q.length}` : ''}</p>
              <h3 class="vd-pregunta">${esc(m.pregunta)}</h3>
              <div class="vd-sn" role="radiogroup" aria-label="${esc(m.pregunta)}">
                <button type="button" class="vd-v vd-v--g" role="radio" data-m="${esc(m.id)}" data-v="1" aria-pressed="${r[m.id] === true}" aria-checked="${r[m.id] === true}">Sí<kbd>S</kbd></button>
                <button type="button" class="vd-v vd-v--g" role="radio" data-m="${esc(m.id)}" data-v="0" aria-pressed="${r[m.id] === false}" aria-checked="${r[m.id] === false}">No<kbd>N</kbd></button>
              </div>
              <button type="button" class="t-label vd-salta" data-salta>${esc(T.saltar)}</button>
            </div>`
          if (animar) gsap.fromTo($(el, '.vd-panel').children, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.07 })
          return
        }
        momento = 'p'
        const R = rutas()
        const sigue = `<button type="button" class="vd-v vd-v--pri" data-sigue>${esc(ultimo() ? T.continuar : T.siguiente)}<kbd>→</kbd></button>`
        if (!R.length || todasNo()) {
          zona.innerHTML = `
            <div class="vd-panel vd-medida">
              <p class="t-label vd-k"><i class="vd-pa"></i>${esc(T.propuestaK)}</p>
              <h3 class="t-display vd-sol">${esc(T.medidaT)}</h3>
              <p class="vd-para">${tx(R.length ? T.medidaD : T.propioD, { negocio: E.negocio })}</p>
              <div class="vd-acc">${R.length ? `<button type="button" class="t-label vd-cambia" data-reabrir>${esc(T.reabrir)}</button>` : ''}<div class="vd-voto">${sigue}</div></div>
            </div>`
          if (R.length === 0 || h().a_medida !== true) E.ponHallazgo(p().id, { a_medida: true, estado: 'explorado' })
          if (animar) gsap.fromTo($(el, '.vd-panel').children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06 })
          return
        }
        if (h().a_medida && !p().propio) E.ponHallazgo(p().id, { a_medida: false })
        foco = Math.max(0, Math.min(R.length - 1, foco))
        const r = R[foco]
        const s = r.solucion
        const re = reaccion(r.sol)
        const lista = re === 'interesa'
        // ya la eligió para otro problema: no se vuelve a ofrecer, se le dice que es la misma pieza
        const ya = !lista && r.ya
        const conDemo = hayDemo(s.demo.modulo, s.demo.vista)
        zona.innerHTML = `
          <div class="vd-panel ${conDemo ? 'con-vista' : ''} ${lista ? 'es-lista' : ''} ${ya ? 'es-ya' : ''}">
            <div class="vd-pt">
            <p class="t-label vd-k"><i class="vd-pa"></i>${esc(lista ? T.anotado : ya ? T.yaK : T.propuestaK)}${R.length > 1 && !lista ? ` · ${esc(plantilla(T.opcion, { k: foco + 1, n: R.length }))}` : ''}</p>
            <h3 class="t-display vd-sol">${esc(s.nombre)}</h3>
            ${ya ? `<p class="vd-ya">${tx(T.ya, { problema: r.ya })}</p>` : ''}
            <p class="vd-para">${esc(r.para)}</p>
            <div class="vd-flujo">${flujo(s.pasos.map((x) => ({ ico: x.ico, t: txt(x.t, E.v) })))}</div>
            <div class="vd-acc">
              ${conDemo ? `<button type="button" class="vd-v vd-demo ${lista ? '' : 'vd-v--pri'}" data-demo>${esc(T.demo)}<kbd>D</kbd></button>` : ''}
              <div class="vd-voto">
                ${
                  lista
                    ? `<button type="button" class="t-label vd-cambia" data-voto="interesa">${esc(T.cambiar)}</button>${sigue}`
                    : `<button type="button" class="vd-v" data-voto="interesa" aria-pressed="false">${esc(ya ? T.yaSi : T.interesa)}<kbd>I</kbd></button>
                       <button type="button" class="vd-v" data-voto="no" aria-pressed="false">${esc(T.no)}<kbd>O</kbd></button>`
                }
              </div>
            </div>
            </div>
            ${conDemo ? `<button type="button" class="vd-vista" data-demo aria-label="${esc(T.demo)}"><span class="vd-vista-d"></span></button>` : ''}
          </div>`
        // la pantalla de verdad, con el nombre del negocio: se toca y se abre para probarla
        if (conDemo) vista = montarDemo($(el, '.vd-vista-d'), { modulo: s.demo.modulo, vista: s.demo.vista, negocio: E.negocio, nicho: E.nicho, operacion: E.prospecto?.operacion })
        if (animar) {
          animacion = gsap.timeline()
          animacion.fromTo([$(el, '.vd-pt > .vd-k'), $(el, '.vd-sol'), $(el, '.vd-ya'), $(el, '.vd-para')].filter(Boolean), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.06 }, 0)
          if (conDemo) animacion.fromTo($(el, '.vd-vista'), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' }, 0.12)
          animacion.add(animaFlujo($(el, '.vd-flujo')), 0.15)
          animacion.fromTo($(el, '.vd-acc'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.5)
        }
      }

      const ancla = () => $(el, '.vd-pa') || $(el, '.vd-a0')
      const posar = (dur = 0.6) => !deck.busy && dot.to(ancla(), { duration: dur, ease: 'expo.out' })
      const pinta = (o) => {
        izquierda()
        derecha(o)
        posar()
      }

      function irProblema(k, alFinal = false) {
        if (deck.busy || k < 0 || k >= cola.length) return false
        i = k
        situar()
        if (alFinal) momento = 'p'
        izquierda()
        derecha()
        gsap.fromTo($(el, '.vd-izq').children, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.04 })
        posar(0.8)
        return true
      }

      /** → : de la pregunta a la propuesta, de la propuesta al siguiente problema. */
      function avanza() {
        if (deck.busy) return true
        if (momento === 'q') {
          momento = 'p'
          return pinta(), true
        }
        return irProblema(i + 1)
      }
      /** ← : de la propuesta a sus preguntas, de las preguntas al problema anterior. */
      function regresa() {
        if (deck.busy) return true
        if (momento === 'p' && preguntas().length) {
          momento = 'q'
          qi = preguntas().length - 1
          return pinta(), true
        }
        return irProblema(i - 1, true)
      }

      function irOpcion(k) {
        const R = rutas()
        if (deck.busy || momento !== 'p' || !R.length) return
        foco = (k + R.length) % R.length
        derecha()
        posar()
      }

      function demo() {
        const r = momento === 'p' ? rutas()[foco] : null
        if (!r || todasNo()) return
        const s = r.solucion
        if (!hayDemo(s.demo.modulo, s.demo.vista)) return
        abrirDemo({
          titulo: s.nombre,
          sub: r.para,
          modulo: s.demo.modulo,
          vista: s.demo.vista,
          negocio: E.negocio,
          nicho: E.nicho,
          operacion: E.prospecto?.operacion,
          pie: `<button type="button" class="cd-x t-label" data-cerrar-demo="interesa">${esc(T.interesa)}</button><button type="button" class="cd-x t-label" data-cerrar-demo="no">${esc(T.no)}</button>`,
          alCerrar: (v) => v && votar(v, true),
        })
      }

      function votar(valor, fijo = false) {
        if (momento !== 'p') return
        const r = rutas()[foco]
        if (!r || todasNo()) return
        // desde la demo no se alterna: lo que diga, queda
        const nuevo = !fijo && reaccion(r.sol) === valor ? null : valor
        ponReaccion(r.sol, nuevo)
        E.hilo?.actualiza()
        if (nuevo === 'no') E.hilo?.latigazo()
        if (nuevo === 'interesa') dot.pulse(1.3)
        // pidió otra opción: la siguiente que aún no ha visto
        if (nuevo === 'no' && !todasNo()) {
          const R = rutas()
          const sig = R.findIndex((x, k) => k > foco && !reaccion(x.sol))
          foco = sig >= 0 ? sig : Math.max(0, R.findIndex((x) => !reaccion(x.sol)))
        }
        derecha({ animar: nuevo !== 'interesa' })
        if (nuevo === 'interesa') gsap.fromTo($(el, '.vd-acc'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out' })
        posar()
      }

      el.innerHTML = `<div class="scene-inner vd"><section class="vd-izq"></section><section class="vd-der"></section><i class="vd-a0"></i></div>`
      situar()
      if (dir < 0) momento = 'p'
      izquierda()
      derecha({ animar: false })

      on('[data-m]', (b) => {
        const x = p()
        const r = { ...respuestas(), [b.dataset.m]: b.dataset.v === '1' }
        E.ponHallazgo(x.id, { matices: r, etiquetas: E.etiquetas(x.id, r) })
        E.hilo?.jalon()
        // entra la siguiente pregunta; si era la última, la propuesta
        const falta = preguntas().findIndex((m, k) => k > qi && !(m.id in r))
        if (falta >= 0) qi = falta
        else {
          momento = 'p'
          foco = Math.max(0, rutas().findIndex((y) => !reaccion(y.sol)))
        }
        pinta()
      })
      on('[data-repregunta]', (b) => {
        momento = 'q'
        qi = Math.max(0, preguntas().findIndex((m) => m.id === b.dataset.repregunta))
        pinta()
      })
      on('[data-salta]', () => avanza())
      on('[data-sigue]', () => !irProblema(i + 1) && deck.next())
      on('[data-otro]', () => {
        cola = [urg, ...todos.filter((x) => x !== urg)]
        irProblema(1)
      })
      on('[data-reabrir]', () => {
        // volver a ver las opciones: se les quita el «no»
        E.ponHallazgo(p().id, { rutas: (h().rutas || []).filter((r) => r.reaccion !== 'no') })
        foco = 0
        pinta()
      })
      on('[data-demo]', demo)
      on('[data-voto]', (b) => votar(b.dataset.voto))
      alEscribir('.vd-nota', (c) => E.ponHallazgo(p().id, { nota: c.value }))

      const tl = linea()
      fade(tl, [...$(el, '.vd-izq').children], 0, { stagger: 0.06 })
      tl.fromTo($(el, '.vd-panel'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' }, 0.3)
      tl.add(() => {
        const f = $(el, '.vd-flujo')
        if (f) animacion = animaFlujo(f)
      }, 0.45)

      return {
        tl,
        anchor: ancla,
        next: avanza,
        prev: regresa,
        key(e) {
          if (e.target?.matches?.('input, textarea')) return false
          if (e.key === 'ArrowDown') return irOpcion(foco + 1), true
          if (e.key === 'ArrowUp') return irOpcion(foco - 1), true
          const k = e.key.toLowerCase()
          if (k === 'd') return demo(), true
          // S y N contestan la pregunta a la vista; I y O responden a la propuesta
          if (k === 's' || k === 'n') {
            const b = momento === 'q' && $(el, `[data-m][data-v="${k === 's' ? 1 : 0}"]`)
            return b ? (b.click(), true) : false
          }
          if (k === 'i') return votar('interesa'), true
          if (k === 'o' || k === 'x') return votar('no'), true
          return false
        },
        leave() {
          animacion?.kill()
          vista?.destruir()
          vista = null
        },
      }
    },
  })
