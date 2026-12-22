import gsap from 'gsap'
import { $, fade } from '../core/fx.js'
import { flujo, animaFlujo } from '../core/flujo.js'
import { V1 } from '../content/visita.js'
import { txt } from '../content/base.js'
import { abrirDemo, montarDemo, preparaDemo } from '../demos/host.js'
import { hayDemo } from '../demos/index.js'
import { esc, plantilla } from '../app/util.js'
import { escena, tx, linea } from './base.js'
import { montaLocal } from './local.js'
import { sonido } from '../core/sonido.js'

// El diagnóstico, una cosa a la vez. A la izquierda queda fijo el problema; a la derecha solo
// hay una cosa que contestar:
//   1. «Para entenderlo»: una pregunta de sí o no. Al contestar entra la siguiente.
//   2. «Esto haríamos»: una sola propuesta, la que mejor encaja con lo que respondió. Se puede
//      probar en una demo, y se contesta «Me interesa» o «Ver otra opción».
//   3. Anotado: queda marcada y se pasa al siguiente problema.
// Lo que ya eligió para otro problema no se le vuelve a ofrecer: se le dice que esa misma pieza
// también resuelve este. Todo queda en su expediente al momento.
//
// En los giros con local («Por dentro») la lámina es de dos mitades: el texto a la izquierda y, a
// la derecha, la escena de su problema, amarrada. Al pasar a la propuesta corre «El problema, ya
// resuelto»: el punto suelta el hilo, la misma escena se ve sin el problema, alguien enseña su
// celular, la cámara se mete y ese celular es el sistema de verdad, listo para tocarse.

export const diagnostico = (E) =>
  escena({
    id: 'diagnostico',
    theme: 'paper',
    title: V1.diag.nav,
    pinta(el, { dot, deck, dir, on, alEscribir, reduced }) {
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
      let local = null
      let pelicula = null // «El problema, ya resuelto», mientras corre
      const vistas = new Set() // de cuáles ya se vio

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

      // ── Abajo: su nota y, si marcó más cosas, la liga para ver otra ──
      const verOtro = (texto = T.otro) => (todos.length > cola.length ? `<button type="button" class="vd-otro" data-otro>${esc(texto)}</button>` : '')
      function izquierda() {
        const izq = $(el, '.vd-izq')
        izq.innerHTML = `<input class="v-in vd-nota" name="nota" autocomplete="off" placeholder="${esc(T.notaPh)}" value="${esc(h().nota || '')}" aria-label="${esc(T.notaPh)}" />` + verOtro()
        izq.hidden = momento === 'p'
      }

      // ── Derecha: lo único que hay que contestar ahora ──
      function derecha({ animar = true } = {}) {
        const zona = $(el, '.vd-der')
        animacion?.kill()
        vista?.destruir()
        vista = null
        const lado = $(el, '.vd-lado') // el sistema va en su propia mitad
        lado.innerHTML = ''
        const Q = preguntas()
        if (momento === 'q' && Q[qi]) {
          // mientras contesta, va bajando lo que se le va a enseñar
          const { demo } = rutas()[0]?.solucion || {}
          if (demo) preparaDemo(demo.modulo, demo.vista, E.nicho)
          const m = Q[qi]
          const r = respuestas()
          const op = (v, t, tecla) => `<button type="button" class="vd-v vd-v--g" role="radio" data-m="${esc(m.id)}" data-v="${v ? 1 : 0}" aria-pressed="${r[m.id] === v}" aria-checked="${r[m.id] === v}">${t}<kbd>${tecla}</kbd></button>`
          zona.innerHTML = `
            <div class="vd-panel vd-pq">
              ${Q.length > 1 ? `<ol class="vk-puntos" aria-hidden="true">${Q.map((x) => `<li data-r="${x.id in r ? 'si' : ''}"></li>`).join('')}</ol>` : ''}
              <p class="t-ceja vk-k"><i class="vk-a vd-pa"></i><span>${esc(p().titulo)}</span></p>
              <h3 class="vk-t vd-pregunta">${esc(m.pregunta)}</h3>
              <div class="vk-sn vd-sn" role="radiogroup" aria-label="${esc(m.pregunta)}">${op(true, 'Sí', 'S')}${op(false, 'No', 'N')}</div>
              <button type="button" class="vk-liga vd-salta" data-salta>${esc(T.saltar)}</button>
            </div>`
          if (animar) entran([...$(el, '.vd-panel').children].filter((x) => !x.matches('.vk-puntos')))
          return amarrada()
        }
        momento = 'p'
        if (!pelicula) guarda()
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
          <div class="vd-panel ${lista ? 'es-lista' : ''} ${ya ? 'es-ya' : ''}">
            <div class="vd-pt">
            <p class="t-label vd-k"><i class="vd-pa"></i>${esc(lista ? T.anotado : ya ? T.yaK : T.propuestaK)}${R.length > 1 && !lista ? ` · ${esc(plantilla(T.opcion, { k: foco + 1, n: R.length }))}` : ''}</p>
            <h3 class="t-display vd-sol">${esc(s.nombre)}</h3>
            ${ya ? `<p class="vd-ya">${tx(T.ya, { problema: r.ya })}</p>` : ''}
            <p class="vd-para">${esc(r.para)}</p>
            ${conDemo ? '' : `<div class="vd-flujo">${flujo(s.pasos.map((x) => ({ ico: x.ico, t: txt(x.t, E.v) })))}</div>`}
            <div class="vd-acc">
              ${conDemo ? `<button type="button" class="vd-v vd-demo ${lista ? '' : 'vd-v--pri'}" data-demo>${esc(T.demo)}<kbd>D</kbd></button>` : ''}
              <div class="vd-voto">
                ${
                  lista
                    ? `<button type="button" class="t-label vd-cambia" data-voto="interesa">${esc(T.cambiar)}</button>${sigue}${verOtro(T.otroCorto)}`
                    : `<button type="button" class="vd-v" data-voto="interesa" aria-pressed="false">${esc(ya ? T.yaSi : T.interesa)}<kbd>I</kbd></button>
                       <button type="button" class="vd-v" data-voto="no" aria-pressed="false">${esc(T.no)}<kbd>O</kbd></button>`
                }
              </div>
            </div>
            </div>
          </div>`
        if (conDemo) lado.innerHTML = `<button type="button" class="vd-vista" data-demo aria-label="${esc(T.demo)}"><span class="vd-vista-d"></span></button>`
        mide() // en vertical, el aparato ocupa lo que deje el texto
        // la pantalla de verdad, con el nombre del negocio: se toca y se abre para probarla
        if (conDemo) vista = montarDemo($(el, '.vd-vista-d'), { modulo: s.demo.modulo, vista: s.demo.vista, negocio: E.negocio, nicho: E.nicho, operacion: E.prospecto?.operacion, muestra: true })
        if (animar) {
          animacion = gsap.timeline()
          animacion.add(entran([$(el, '.vd-pt > .vd-k'), $(el, '.vd-sol'), $(el, '.vd-ya'), $(el, '.vd-para')].filter(Boolean)), 0)
          if (conDemo) animacion.fromTo($(el, '.vd-vista'), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' }, 0.12)
          if ($(el, '.vd-flujo')) animacion.add(animaFlujo($(el, '.vd-flujo')), 0.15)
          animacion.fromTo($(el, '.vd-acc'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.5)
        }
      }

      /** Los renglones suben uno tras otro. El del punto solo aparece: el punto vuela a donde está
       *  en ese instante, y si el renglón se mueve, le queda abajo. */
      const entran = (xs) =>
        gsap
          .timeline()
          .fromTo(xs[0], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0)
          .fromTo(xs.slice(1), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.055 }, 0.05)

      // ── «El problema, ya resuelto» ──
      /** En vertical el dibujo va arriba del texto: hay que decirle a qué altura empieza. */
      function mide() {
        const y = $(el, '.vd-der').getBoundingClientRect().top - el.getBoundingClientRect().top
        local.piso(y)
        $(el, '.vd-lado')?.style.setProperty('--suelo', `${Math.round(y)}px`)
      }
      /** La escena del problema, con su hilo puesto. */
      function amarrada() {
        mide()
        local.descansa(false)
        local.amarra(p().id)
        local.ve(p().id)
        gsap.to($(el, '.vk-local'), { autoAlpha: 1, duration: 0.3, overwrite: true })
      }
      /** Sin escena que ver: queda el sistema solo. */
      function guarda() {
        mide()
        gsap.to($(el, '.vk-local'), { autoAlpha: 0, duration: 0.25, overwrite: true, onComplete: () => local.descansa(true) })
      }
      /** El punto suelta el hilo, la escena se ve resuelta y la cámara se mete al celular. */
      function estrena() {
        const id = p().id
        vistas.add(id)
        pelicula = gsap.timeline()
        izquierda()
        derecha({ animar: false })
        mide()
        local.reencuadra()
        const v = $(el, '.vd-vista')
        const [k, sol, para, pasos, acc] = ['.vd-pt > .vd-k', '.vd-sol', '.vd-para', '.vd-flujo', '.vd-acc'].map((x) => $(el, x))
        const ya = $(el, '.vd-ya')
        const todo = [k, sol, ya, para, pasos, acc, v].filter(Boolean)
        gsap.set(todo, { autoAlpha: 0 })
        const golpe = 0.46
        const enseña = golpe + local.dura(id)
        let R = null // dónde va a quedar el sistema
        const tl = pelicula
        tl.call(() => dot.to(local.sitio(id), { duration: 0.42, ease: 'power3.in' }), null, 0.02)
        const marco = v && ($(v, '.dv-marco') || $(v, '.dv-esc')) // un aparato, o su escena en 3D
        const tableta = !!marco && marco.offsetWidth > marco.offsetHeight
        tl.call(() => (dot.pulse(1.6), local.suelta(id, { tableta })), null, golpe)
        sonido.al(tl, golpe, 'golpe', { vol: 0.8 })
        sonido.al(tl, golpe + 0.04, 'suelta', { vol: 0.8 })
        sonido.al(tl, golpe + 0.02, 'luz')
        tl.call(() => dot.to(ancla(), { duration: 0.6, ease: 'expo.out' }), null, golpe + 0.26)
        tl.to(k, { autoAlpha: 1, duration: 0.4 }, golpe + 0.4) // sin moverse: ahí aterriza el punto
        tl.fromTo([sol, ya].filter(Boolean), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.08 }, golpe + 0.48)
        tl.fromTo(para, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' }, golpe + 1.15)
        if (v) {
          // el sistema de verdad nace encima del celular dibujado y crece con la cámara
          tl.call(
            () => {
              gsap.set(v, { x: 0, y: 0, scale: 1 })
              const [a, b] = [marco.getBoundingClientRect(), el.getBoundingClientRect()]
              R = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, h: a.height }
              local.entra(R, 0.85)
            },
            null,
            enseña,
          )
          sonido.al(tl, enseña, 'entra')
          const va = { p: 0 }
          tl.to(
            va,
            {
              p: 1,
              duration: 0.88,
              ease: 'none',
              onUpdate() {
                const c = R && local.celular()
                if (c) gsap.set(v, { x: c.x - R.x, y: c.y - R.y, scale: c.h / R.h, autoAlpha: Math.min(1, va.p / 0.3) })
              },
            },
            enseña + 0.02,
          )
          tl.to($(el, '.vk-local'), { autoAlpha: 0, duration: 0.24 }, enseña + 0.6)
        }
        if (pasos) tl.set(pasos, { autoAlpha: 1 }, enseña + 0.45).add(animaFlujo(pasos), enseña + 0.45)
        tl.fromTo(acc, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out' }, enseña + 0.62)
        tl.call(salta, null, '>0.02')
        // con un toque o con → se va al final
        el.addEventListener('pointerdown', salta, { once: true })
      }
      /** Deja la propuesta como queda al terminar la película (o si no la quieren ver completa). */
      function salta() {
        if (!pelicula) return
        const corria = pelicula.progress() < 0.99
        pelicula.kill()
        pelicula = null
        el.removeEventListener('pointerdown', salta)
        gsap.set([...$(el, '.vd-pt').children, $(el, '.vd-vista')].filter(Boolean), { clearProps: 'transform,opacity,visibility' })
        guarda()
        if (!corria) return
        sonido.calla()
        animacion = gsap.timeline()
        animacion.fromTo([$(el, '.vd-vista'), $(el, '.vd-acc')].filter(Boolean), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0)
        if ($(el, '.vd-flujo')) animacion.add(animaFlujo($(el, '.vd-flujo')), 0)
        posar()
      }
      /** De la pregunta a la propuesta: con película la primera vez que se propone algo a ese problema. */
      function propone() {
        momento = 'p'
        const R = rutas()
        if (!reduced && local.tiene(p().id) && !vistas.has(p().id) && R.length && !todasNo() && aceptada() < 0) return estrena()
        pinta()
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
        if (momento === 'p' && !alFinal) return propone(), true
        izquierda()
        derecha()
        gsap.fromTo($(el, '.vd-izq').children, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.04 })
        posar(0.8)
        return true
      }

      /** → : de la pregunta a la propuesta, de la propuesta al siguiente problema. */
      function avanza() {
        if (deck.busy) return true
        if (pelicula) return salta(), true
        if (momento === 'q') return propone(), true
        return irProblema(i + 1)
      }
      /** ← : de la propuesta a sus preguntas, de las preguntas al problema anterior. */
      function regresa() {
        if (deck.busy) return true
        salta()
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
          pie: `<button type="button" class="cd-b cd-b--pri" data-cerrar-demo="interesa">${esc(T.interesa)}</button><button type="button" class="cd-b" data-cerrar-demo="no">${esc(T.no)}</button>`,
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
        if (nuevo === 'interesa') {
          dot.pulse(1.3)
          sonido.toca('anota')
        }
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

      el.innerHTML = `<div class="vk-local"></div><div class="vd-lado"></div><div class="scene-inner vk vk--local vd--local"><section class="vd-der"></section><section class="vd-izq"></section><i class="vd-a0"></i></div>`
      situar()
      if (dir < 0) momento = 'p'
      const dichas = E.datos.cartas || {}
      local = montaLocal($(el, '.vk-local'), { giro: E.nicho.id, negocio: E.negocio, solo: todos.map((x) => x.id), respuestas: Object.fromEntries(todos.map((x) => [x.id, dichas[x.id] === 'aveces' ? 'aveces' : 'si'])), resueltas: true, reduced })
      local.ve(p().id, { seco: true })
      if (import.meta.env.DEV) window.__local = local
      // si llega directo a la propuesta (ese problema no tiene preguntas), la película corre al entrar
      const alLlegar = momento === 'p' && dir >= 0 && !reduced && local.tiene(p().id) && aceptada() < 0 && !todasNo()
      izquierda()
      if (alLlegar) $(el, '.vd-der').innerHTML = '<div class="vd-panel"></div>'
      else derecha({ animar: false })

      on('[data-m]', (b) => {
        const x = p()
        const r = { ...respuestas(), [b.dataset.m]: b.dataset.v === '1' }
        E.ponHallazgo(x.id, { matices: r, etiquetas: E.etiquetas(x.id, r) })
        E.hilo?.jalon()
        // entra la siguiente pregunta; si era la última, la propuesta
        const falta = preguntas().findIndex((m, k) => k > qi && !(m.id in r))
        if (falta < 0) {
          foco = Math.max(0, rutas().findIndex((y) => !reaccion(y.sol)))
          return propone()
        }
        qi = falta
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
      if (momento === 'q' || alLlegar) tl.fromTo($(el, '.vk-local'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7 }, 0.1)
      if (alLlegar) tl.call(estrena, null, 0.85)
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
        resize() {
          salta()
          mide()
          local.encuadra()
        },
        key(e) {
          if (e.target?.matches?.('input, textarea')) return false
          if (pelicula && 'dioxDIOX'.includes(e.key)) salta()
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
          pelicula?.kill()
          pelicula = null
          vista?.destruir()
          vista = null
        },
      }
    },
  })
