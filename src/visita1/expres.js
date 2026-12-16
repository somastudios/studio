import gsap from 'gsap'
import { boil, P } from '../core/boil.js'
import { $, $$, words, wordsDot, rise, fade } from '../core/fx.js'
import { V1 } from '../content/visita.js'
import { MINUTOS_VISITA } from '../config.js'
import { esc } from '../app/util.js'
import { escena, tx, linea } from './base.js'
import { sueleVivo } from './trazos-escenas.js'
import { ordenCartas } from './sugerencias.js'

// La visita corta. Dos láminas que antes eran cinco:
//   · el trato: cuánto dura y qué no va a pasar, de un vistazo
//   · las cartas: lo que suele pasar en su giro, una cosa a la vez. El cliente no explica nada,
//     solo reconoce. Al final elige la que más le pesa y dice cada cuánto le pasa.

/** «Dalí», «Dalí y Alex», «Dalí, Alex y Toro». */
export const juntos = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)

/** El trato: diez minutos, sin vender. */
export const trato = (E) =>
  escena({
    id: 'trato',
    theme: 'paper',
    title: V1.trato.nav,
    pinta(el) {
      const T = V1.trato
      const quienes = E.presentadores().map((x) => x.nombre).filter(Boolean)
      el.innerHTML = `
        <div class="scene-inner vt">
          <div class="vt-izq">
            <p class="t-ceja vt-k">${esc(T.ceja)}</p>
            <h2 class="t-display vt-h">${T.titulo.map((l, i) => `<span class="ln">${i === T.titulo.length - 1 ? wordsDot(l) : words(l)}</span>`).join('')}</h2>
            <ul class="vt-lista">${T.puntos.map((x) => `<li>${tx(x, { negocio: E.negocio })}</li>`).join('')}</ul>
          </div>
          <div class="vt-der">
            <div class="vt-reloj">
              <svg viewBox="-100 -100 200 200" aria-hidden="true">${boil(P.circle(0, 0, 90, 44), { amp: 0.42, cls: 'draw vt-aro' })}</svg>
              <p class="vt-min"><b class="t-display">${MINUTOS_VISITA}</b><span>${esc(T.minutos)}</span></p>
            </div>
            ${quienes.length ? `<p class="vt-somos">${tx(T.somos, { quienes: juntos(quienes) })}</p>` : ''}
          </div>
        </div>`
      const tl = linea()
      rise(tl, $$(el, '.vt-h .wi'), 0, { stagger: 0.07 })
      tl.fromTo($(el, '.vt-aro'), { '--draw': 1.06 }, { '--draw': 0, duration: 1.3, ease: 'expo.inOut' }, 0.15)
      fade(tl, [$(el, '.vt-k'), $(el, '.vt-min'), ...$$(el, '.vt-lista li'), $(el, '.vt-somos')].filter(Boolean), 0.45, { stagger: 0.09 })
      return { tl, anchor: () => $(el, '.period') }
    },
  })

const TOPE = 7 // cuántas cartas se enseñan de entrada

/** Las cartas: «¿le pasa?», una a la vez. */
export const cartas = (E) =>
  escena({
    id: 'cartas',
    theme: 'ink',
    title: V1.cartas.nav,
    pinta(el, { dot, deck, dir, on }) {
      const T = V1.cartas
      // lo que contestó en cada carta: { id: 'si' | 'aveces' | 'no' }
      const R = (E.datos.cartas ||= {})
      // con visitas suficientes de ese giro, primero lo que más ha salido
      const lista = ordenCartas(E, TOPE)
      // si ya había marcado alguno por otro camino (una visita vieja), cuenta como contestado
      for (const p of lista) if (!(p.id in R) && E.datos.marcados.includes(p.id)) R[p.id] = 'si'

      const marcados = () => E.marcados()
      const urgente = () => marcados().find((p) => p.id === E.datos.urgente) || null
      /** Los pasos de la lámina. Los primeros (cartas y «algo más») no cambian de lugar. */
      const pasos = () => {
        const m = marcados().length
        return [...lista.map((p) => ({ t: 'carta', p })), { t: 'otra' }, ...(m > 1 ? [{ t: 'pesa' }] : []), ...(m > 0 ? [{ t: 'frec' }] : [])]
      }
      const primeraSinContestar = () => {
        const k = lista.findIndex((p) => !(p.id in R))
        return k >= 0 ? k : lista.length
      }
      let paso = dir < 0 ? pasos().length - 1 : primeraSinContestar()
      let cambio = null

      /** Con un solo problema no hay nada que elegir: ese es el que pesa. */
      function fijaUrgente() {
        const M = marcados()
        const sigue = E.datos.eligioUrgente && M.some((p) => p.id === E.datos.urgente)
        if (sigue) return
        E.datos.eligioUrgente = false
        E.datos.urgente = M.length === 1 ? M[0].id : null
      }

      const puntos = () => `<ol class="vk-puntos" aria-hidden="true">${lista.map((p) => `<li data-r="${R[p.id] || ''}"></li>`).join('')}</ol>`
      const ceja = (t) => `<p class="t-ceja vk-k"><i class="vk-a"></i><span>${esc(t)}</span></p>`
      const boton = (attrs, t, k = '', cls = '') => `<button type="button" class="vd-v vd-v--g ${cls}" ${attrs}>${esc(t)}${k ? `<kbd>${k}</kbd>` : ''}</button>`

      function cuerpo() {
        const x = pasos()[paso]
        if (x.t === 'carta') {
          const p = x.p
          const r = R[p.id]
          return `
            ${puntos()}
            ${ceja(T.ceja)}
            <h2 class="vk-t">${esc(p.titulo)}</h2>
            ${p.senal ? `<p class="vk-s">${esc(p.senal)}</p>` : ''}
            <div class="vk-sn" role="radiogroup" aria-label="${esc(p.titulo)}">
              ${boton(`role="radio" data-r="si" aria-checked="${r === 'si'}" aria-pressed="${r === 'si'}"`, T.si, 'S')}
              ${boton(`role="radio" data-r="aveces" aria-checked="${r === 'aveces'}" aria-pressed="${r === 'aveces'}"`, T.aveces, 'A')}
              ${boton(`role="radio" data-r="no" aria-checked="${r === 'no'}" aria-pressed="${r === 'no'}"`, T.no, 'N')}
            </div>
            <button type="button" class="vk-liga" data-basta ${marcados().length >= 2 ? '' : 'disabled'}>${esc(T.basta)}</button>`
        }
        if (x.t === 'otra') {
          const nada = marcados().length === 0
          return `
            ${puntos()}
            ${ceja(T.otraK)}
            <h2 class="vk-t">${esc(nada ? T.nadaT : T.otraT)}</h2>
            <p class="vk-s">${esc(nada ? T.nadaD : T.otraD)}</p>
            ${E.datos.propios.length ? `<ul class="vk-propios">${E.datos.propios.map((p) => `<li><span class="vk-dicho">${esc(T.dichoUsted)}</span>${esc(p.titulo)}</li>`).join('')}</ul>` : ''}
            <form class="vk-otra"><input class="v-in" name="otra" autocomplete="off" placeholder="${esc(T.otraPh)}" aria-label="${esc(T.otraPh)}" /><button type="submit" class="vd-v">${esc(T.agregar)}</button></form>
            ${nada ? '' : `<div class="vk-sn">${boton('data-sigue', T.esTodo, '→', 'vd-v--pri')}</div>`}`
        }
        if (x.t === 'pesa') {
          return `
            ${ceja(T.pesaK)}
            <h2 class="vk-t">${esc(T.pesaT)}</h2>
            <p class="vk-s">${esc(T.pesaD)}</p>
            <div class="vk-ops" role="radiogroup" aria-label="${esc(T.pesaT)}">
              ${marcados()
                .map((p) => `<button type="button" class="vk-op" role="radio" data-urge="${esc(p.id)}" aria-checked="${E.datos.urgente === p.id}" aria-pressed="${E.datos.urgente === p.id}">${esc(p.titulo)}</button>`)
                .join('')}
            </div>`
        }
        // cada cuánto le pasa lo que más le pesa
        fijaUrgente()
        const u = urgente() || marcados()[0]
        const f = E.datos.frecuencia?.[u.id]
        return `
          ${ceja(T.frecK)}
          <h2 class="vk-t">${esc(T.frecT)}</h2>
          <p class="vk-s">«${esc(u.titulo)}»</p>
          <div class="vk-sn vk-sn--col" role="radiogroup" aria-label="${esc(T.frecT)}">
            ${T.frecs.map((x2) => boton(`role="radio" data-frec="${x2.id}" data-p="${esc(u.id)}" aria-checked="${f === x2.id}" aria-pressed="${f === x2.id}"`, x2.t)).join('')}
          </div>`
      }

      const posar = () => !deck.busy && dot.to($(el, '.vk-a') || $(el, '.vk-a0'), { duration: 0.55, ease: 'expo.out' })

      /** Cambia lo que hay en la zona: lo viejo sale hacia donde se avanza y lo nuevo entra detrás. */
      function pinta(sentido = 0) {
        const zona = $(el, '.vk-zona')
        cambio?.kill()
        const entra = () => {
          zona.innerHTML = cuerpo()
          posar()
          $(el, '.vk-otra')?.addEventListener('submit', (e) => {
            e.preventDefault()
            const v = e.target.otra.value.trim()
            if (!v) return
            E.agregaPropio(v)
            fijaUrgente()
            E.guardaDatos()
            vivo.pon(E.datos.marcados.length)
            dot.pulse(1.2)
            pinta()
          })
        }
        if (!sentido) return entra()
        cambio = gsap
          .timeline()
          .to(zona, { autoAlpha: 0, x: -18 * sentido, duration: 0.14, ease: 'power2.out' })
          .call(entra)
          .fromTo(zona, { autoAlpha: 0, x: 26 * sentido }, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'expo.out' })
      }

      function ir(k) {
        if (deck.busy || k < 0) return false
        const n = pasos().length
        if (k >= n) return false
        const sentido = Math.sign(k - paso) || 1
        paso = k
        pinta(sentido)
        return true
      }
      /** Al contestar se ve un instante lo elegido y entra lo siguiente; al final, la siguiente lámina. */
      const luego = (ms = 240) => setTimeout(() => ir(paso + 1) || deck.next(), ms)

      on('[data-r]', (b) => {
        const x = pasos()[paso]
        if (x?.t !== 'carta' || b.tagName !== 'BUTTON') return
        const v = b.dataset.r
        R[x.p.id] = v
        if ((v !== 'no') !== E.datos.marcados.includes(x.p.id)) E.alterna(x.p.id)
        fijaUrgente()
        E.guardaDatos()
        $$(el, '.vk-sn [data-r]').forEach((y) => y.setAttribute('aria-pressed', String(y === b)) || y.setAttribute('aria-checked', String(y === b)))
        vivo.pon(E.datos.marcados.length)
        if (v !== 'no') dot.pulse(1.25)
        luego()
      })
      on('[data-basta]', () => ir(lista.length))
      on('[data-sigue]', () => ir(paso + 1) || deck.next())
      on('[data-urge]', (b) => {
        E.datos.urgente = b.dataset.urge
        E.datos.eligioUrgente = true
        E.guardaDatos()
        $$(el, '[data-urge]').forEach((y) => y.setAttribute('aria-pressed', String(y === b)) || y.setAttribute('aria-checked', String(y === b)))
        dot.pulse(1.2)
        luego(320)
      })
      on('[data-frec]', (b) => {
        E.ponFrecuencia(b.dataset.p, b.dataset.frec)
        $$(el, '[data-frec]').forEach((y) => y.setAttribute('aria-pressed', String(y === b)) || y.setAttribute('aria-checked', String(y === b)))
        dot.pulse(1.2)
        luego(320)
      })

      el.innerHTML = `
        <div class="scene-inner vk">
          <div class="vk-zona"></div>
          <div class="vk-tv"><svg class="tv cine" viewBox="0 0 300 240" aria-hidden="true"></svg></div>
          <i class="vk-a0"></i>
        </div>`
      const vivo = sueleVivo($(el, '.vk-tv svg'), E.datos.marcados.length)
      $(el, '.vk-tv svg')._vivo = vivo
      $(el, '.vk-zona').innerHTML = cuerpo()

      const tl = linea()
      tl.fromTo($(el, '.vk-zona'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' }, 0.1)
      tl.fromTo($(el, '.vk-tv'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.4)
      return {
        tl,
        anchor: () => $(el, '.vk-a') || $(el, '.vk-a0'),
        next: () => ir(paso + 1),
        prev: () => ir(paso - 1),
        key(e) {
          if (e.target?.matches?.('input, textarea')) return false
          const b = { s: 'si', a: 'aveces', n: 'no' }[e.key.toLowerCase()]
          const boton = b && pasos()[paso]?.t === 'carta' && $(el, `.vk-sn [data-r="${b}"]`)
          return boton ? (boton.click(), true) : false
        },
        leave() {
          cambio?.kill()
          fijaUrgente()
          if (!E.datos.urgente && marcados().length) E.datos.urgente = marcados()[0].id
          E.guardaDatos()
        },
      }
    },
  })
