import gsap from 'gsap'
import { $, $$ } from '../core/fx.js'
import { sonido } from '../core/sonido.js'
import { abrirCapa } from '../app/capas.js'
import { esc, plantilla } from '../app/util.js'
import { abrirDemo, medidaDe, montarDemo } from '../demos/host.js'
import { MODS, hayDemo } from '../demos/index.js'
import { SOL } from '../content/soluciones.js'
import { txt } from '../content/base.js'
import { V2 } from '../content/visita.js'
import { escena, linea, titular } from '../visita1/base.js'
import { montaLocal } from '../visita1/local.js'

// «Su sistema»: una pieza a la vez, en su propio local y de noche. La cámara entra al cuarto donde
// pasaba ese problema, ya resuelto; alguien de su gente enseña el aparato, el punto toca el botón
// azul y el sistema de verdad sale de su mano, listo para tocarse. La persona se queda junto a él.
// Al final la cámara se abre, todo el local trabaja y se lee lo que incluye.
//
// → pasa a la pieza que sigue (o se brinca la película, si va a la mitad) y ← regresa.
// Si la propuesta trae la dirección de su sistema ya hecho, esa es la única pieza.

const DESDE = 0.25 // la escena resuelta empieza ya empezada: el parpadeo del hilo no hace falta
const CABEN = 12 // renglones de lo que incluye: más de eso nadie lo lee en una pantalla
const TURNO = 1.25 // con todo el local a la vista, cada cuánto le toca a otro cuarto volver a contar lo suyo
const mezcla = (a, b, p) => a + (b - a) * p
const curva = gsap.parseEase('power3.inOut')
const PALOMA = '<svg viewBox="0 0 22 18" aria-hidden="true"><path pathLength="1" d="M2.4 9.8C4.6 11.4 6.4 13.4 8 15.6 11 10 14.8 5.6 19.6 2.4"/></svg>'

/** Lo que se va a enseñar: una pieza por solución, con lo que dijo el cliente. */
function armaPiezas({ hallazgos, nicho, v, negocio, pr }) {
  const T = V2.demo
  if (pr.demo_url) return [{ id: hallazgos[0]?.problema_id, url: pr.demo_url, disp: 'tableta', dijo: negocio, nombre: T.propio, para: T.intro, otros: [] }]
  const piezas = []
  for (const h of hallazgos) {
    const s = SOL[h.elegida]
    if (!s || !hayDemo(s.demo.modulo, s.demo.vista)) continue
    const ya = piezas.find((x) => x.s.id === s.id)
    if (ya) {
      ya.otros.push(h.titulo)
      continue
    }
    const ruta = nicho.problemas.find((x) => x.id === h.problema_id)?.rutas?.find((r) => r.sol === s.id)
    piezas.push({ s, id: h.problema_id, disp: MODS[s.demo.modulo].vistas[s.demo.vista].dispositivo || 'telefono', dijo: h.titulo, nombre: s.nombre, para: ruta?.para || txt(s.resumen, v), otros: [] })
  }
  return piezas
}

export const sistema = ({ E, hallazgos, propuesta }) =>
  escena({
    id: 'demo',
    theme: 'ink',
    title: V2.demo.nav,
    pinta(el, { dot, deck, dir, on, reduced }) {
      const T = V2.demo
      const pr = propuesta() || {}
      const piezas = armaPiezas({ hallazgos, nicho: E.nicho, v: E.v, negocio: E.negocio, pr })
      const lista = (pr.incluye || []).filter(Boolean)
      const incluye = lista.length > CABEN ? [...lista.slice(0, CABEN - 1), plantilla(T.mas, { n: lista.length - CABEN + 1 })] : lista
      const pasos = [...piezas, ...(incluye.length ? [{ todo: true }] : [])]
      if (!pasos.length) pasos.push({ todo: true, vacio: true })

      // lo que contó y esta pieza resuelve: a lo más dos renglones
      const dijo = (p) => [p.dijo, ...(p.otros.length > 1 ? [plantilla(T.otras, { n: p.otros.length })] : p.otros)]
      const tapado = 'style="opacity:0;visibility:hidden"' // nace sin verse: así no hay que tocarlo al entrar
      const panel = (p, k) =>
        p.todo
          ? `<section class="ws-paso ws-paso--todo" data-paso="${k}" ${tapado}>
              ${titular(p.vacio ? T.titulo : T.incluye, 'ws-h')}
              ${p.vacio ? `<p class="ws-d">${esc(T.medida)}</p>` : `<ul class="ws-lista" style="--n:${incluye.length}">${incluye.map((x) => `<li>${PALOMA}<span>${esc(x)}</span></li>`).join('')}</ul>`}
            </section>`
          : `<section class="ws-paso" data-paso="${k}" ${tapado}>
              <div class="ws-dijo">${dijo(p).map((x) => `<p class="t-ceja vk-k"><i class="vk-a"></i><span>${esc(x)}</span></p>`).join('')}</div>
              <h2 class="t-display ws-t" ${p.nombre.length > 26 ? 'data-largo' : ''}>${esc(p.nombre)}</h2>
              <p class="ws-d">${esc(p.para)}</p>
              <div class="ws-acc">
                <button type="button" class="vd-v vd-v--pri" data-grande>${esc(T.abrir)}<kbd>D</kbd></button>
                ${p.url ? `<a class="ws-liga" target="_blank" rel="noopener" href="${esc(p.url)}">${esc(T.pestana)}</a>` : `<p class="ws-nota">${esc(T.tocar)}</p>`}
              </div>
            </section>`
      el.innerHTML = `
        <div class="vk-local"></div>
        <div class="ws-lado"></div>
        <div class="scene-inner vk vk--local ws">
          <div class="vk-zona">
            ${piezas.length > 1 ? `<ol class="vk-puntos" aria-hidden="true">${piezas.map(() => '<li></li>').join('')}</ol>` : ''}
            <div class="ws-pila">${pasos.map(panel).join('')}</div>
          </div>
        </div>`

      const deEsa = (k) => $(el, `[data-paso="${k}"]`)
      const zona = $(el, '.vk-zona')
      const lado = $(el, '.ws-lado')
      let i = -1 // el paso a la vista; -1 mientras no arranca
      let ap = null // el aparato que está afuera: { k, caja, vista }
      let pelicula = null
      let vuelo = null // el aparato, en el aire
      let turno = null // con todo el local a la vista, a qué cuarto le toca
      let suelo = 0
      const vistas = new Set()

      const local = montaLocal($(el, '.vk-local'), {
        giro: E.nicho.id,
        negocio: E.negocio,
        solo: piezas.map((p) => p.id),
        respuestas: Object.fromEntries(piezas.map((p) => [p.id, 'si'])),
        conDia: true,
        lleno: true,
        resueltas: true,
        principal: piezas[0]?.id,
        reduced,
      })
      if (import.meta.env.DEV) window.__local = local
      const enTableta = (p) => p.disp !== 'telefono'
      const conEscena = (p) => !!p.id && local.tiene(p.id)
      for (const id of local.ids) local.suelta(id, { seco: true, tableta: enTableta(piezas.find((p) => p.id === id) || {}) && piezas.some((p) => p.id === id) })

      const vertical = () => el.clientWidth < el.clientHeight
      const techo = () => (document.querySelector('.hud-top')?.getBoundingClientRect().bottom || 0) - el.getBoundingClientRect().top
      /** En vertical el local va arriba del texto: hay que decirle a qué altura empieza. Las piezas
       *  miden todas lo mismo; la lista de lo que incluye, lo suyo. */
      const primero = dir < 0 ? pasos.length - 1 : 0
      const esTodo = (k) => !!pasos[k]?.todo
      function asienta(k) {
        if (zona.hasAttribute('data-todo') === esTodo(k)) return
        zona.toggleAttribute('data-todo', esTodo(k))
        mide()
      }
      function mide() {
        suelo = zona.getBoundingClientRect().top - el.getBoundingClientRect().top
        local.piso(suelo)
        lado.style.setProperty('--suelo', `${Math.round(suelo)}px`)
      }
      zona.toggleAttribute('data-todo', esTodo(primero))
      mide()
      local.general({ seco: true })

      // si avanzan a la mitad, el punto ya es de la lámina que sigue: lo que falte no lo jala
      let mia = null
      const aqui = () => mia === null || deck.index === mia
      const ancla = () => {
        const p = deEsa(Math.max(0, i))
        return $(p, '.vk-a') || $(p, '.period')
      }

      // ── El aparato ──
      /** Lo monta, todavía sin enseñarlo. Se toca ahí mismo; si quedó chico, se abre en grande. */
      function trae(k) {
        if (ap?.k === k) return ap
        retira(ap)
        const p = pasos[k]
        const caja = document.createElement('div')
        caja.className = 'ws-ap'
        caja.dataset.ap = p.disp
        caja.dataset.lado = conEscena(p) && local.lado(p.id) > 0 ? 'izq' : 'der'
        caja.dataset.rueda = '' // deslizar adentro no cambia de lámina
        caja.innerHTML = '<div class="ws-ap-d"></div>'
        lado.append(caja)
        const vista = montarDemo(caja.firstElementChild, { url: p.url, modulo: p.s?.demo.modulo, vista: p.s?.demo.vista, negocio: E.negocio, nicho: E.nicho, operacion: E.prospecto?.operacion })
        caja.addEventListener('click', (e) => {
          e.stopPropagation() // lo que se toque adentro es del sistema, no de la presentación
          if (caja.matches('[data-chico]')) abre()
        })
        ap = { k, caja, vista }
        lugar()
        return ap
      }
      function retira(a) {
        if (!a) return
        a.vista.destruir()
        a.caja.remove()
        if (ap === a) ap = null
      }
      /** Dónde queda el aparato que está afuera: su centro y lo que mide. */
      function lugar() {
        const { caja } = ap
        const m = medidaDe(caja.dataset.ap, caja.clientWidth, caja.clientHeight)
        caja.toggleAttribute('data-chico', m.k < 0.7)
        return { x: caja.offsetLeft + caja.offsetWidth / 2, y: caja.offsetTop + caja.offsetHeight / 2, w: m.w, h: m.h }
      }
      /** A dónde se recorre la cámara para que quien lo enseña quepa junto al aparato. */
      function hueco(R, p) {
        const W = el.clientWidth
        const arriba = R.y - R.h / 2
        if (enTableta(p)) return { x: vertical() ? W / 2 : R.x, y: arriba + 0.02 * R.h, alto: arriba - techo() - 4, juntos: true }
        const x0 = vertical() ? 0 : W * 0.5
        return { x: R.x < (x0 + W) / 2 ? (R.x + R.w / 2 + W) / 2 : (x0 + R.x - R.w / 2) / 2 }
      }

      // ── El texto ──
      function puntos() {
        $$(el, '.vk-puntos li').forEach((x, j) => (j <= i ? x.setAttribute('data-r', 'si') : x.removeAttribute('data-r')))
      }
      /** Sale el texto de antes y sube el que sigue. Lo que se toca llega con el aparato. */
      function cambiaTexto(tl, antes, k, en) {
        if (antes >= 0) tl.to(deEsa(antes), { autoAlpha: 0, duration: 0.18 }, 0)
        const p = deEsa(k)
        tl.set(p, { autoAlpha: 1 }, en)
        if (pasos[k].todo) {
          tl.fromTo($$(p, '.ws-h .wi'), { yPercent: 118 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.07 }, en + 0.05)
          const xs = [...$$(p, '.ws-lista li'), ...$$(p, '.ws-d')]
          const cada = Math.min(0.2, 1.3 / xs.length)
          gsap.set(xs, { autoAlpha: 0 })
          xs.forEach((x, j) => {
            const t = en + 0.55 + j * cada
            tl.fromTo(x, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out' }, t)
            tl.fromTo($(x, 'path') || {}, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power2.out' }, t + 0.12)
            if (j < 6) sonido.al(tl, t + 0.12, 'anota', { vol: 0.3 })
          })
          return
        }
        const [ceja, ...resto] = [...p.children].filter((x) => !x.matches('.ws-acc'))
        tl.fromTo(ceja, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, en + 0.05) // sin moverse: ahí aterriza el punto
        tl.fromTo(resto, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.65, ease: 'expo.out', stagger: 0.09 }, en + 0.14)
        gsap.set($(p, '.ws-acc'), { autoAlpha: 0 })
      }

      /** Todo el local trabajando: los cuartos se turnan para volver a contar cómo quedaron. */
      function trabajan(espera) {
        turno?.kill()
        if (reduced) return
        let n = 0
        const toca = () => {
          const ven = local.aLaVista()
          if (ven.length) local.repite(ven[n++ % ven.length])
          turno = gsap.delayedCall(ven.length > 2 ? TURNO : 3.8 / Math.max(1, ven.length), toca)
        }
        turno = gsap.delayedCall(espera, toca)
      }

      // ── La película de cada paso ──
      function irA(k) {
        if (k < 0 || k >= pasos.length) return false
        pelicula?.kill()
        vuelo?.kill()
        turno?.kill()
        const antes = i
        const p = pasos[k]
        i = k
        const nueva = !vistas.has(k)
        vistas.add(k)
        if (reduced) {
          compon()
          dot.to(ancla(), { duration: 0.01 })
          return true
        }
        const previo = ap
        ap = null
        const tl = (pelicula = gsap.timeline({ onComplete: () => (pelicula = null) }))
        const va = previo || (antes >= 0 && esTodo(antes) !== esTodo(k)) ? 0.16 : 0 // primero se va lo de antes
        if (previo) tl.to(previo.caja, { y: 46, scale: 0.9, autoAlpha: 0, duration: 0.26, ease: 'power2.in', onComplete: () => retira(previo) }, 0)
        cambiaTexto(tl, antes, k, va + 0.1)
        tl.call(() => (asienta(k), aqui() && !deck.busy && dot.to(ancla(), { duration: 0.6 })), null, va)
        if (p.todo) {
          tl.call(() => (local.general(), puntos(), trabajan(1.4)), null, va)
          return true
        }
        const q = conEscena(p) ? p.id : null
        tl.call(
          () => {
            if (!q) return local.general()
            local.suelta(q, { tableta: enTableta(p), ...(nueva ? { desde: DESDE } : { seco: true }) })
            local.ve(q)
          },
          null,
          va,
        )
        sonido.al(tl, va + 0.42, 'luz', { vol: 0.5 })
        // montarlo cuesta un cuadro: se hace cuando la cámara ya llegó
        const sale = va + (!q ? 0.6 : nueva ? local.dura(q) - 0.3 - DESDE : 1)
        tl.call(() => trae(k), null, nueva && q ? va + 1.2 : va + 0.02)
        if (q) {
          tl.call(() => aqui() && dot.to(local.boton(), { duration: 0.46, ease: 'power3.in' }), null, sale - 0.46)
          tl.call(() => aqui() && dot.pulse(1.5), null, sale)
          sonido.al(tl, sale, 'toc', { vol: 0.7 })
          tl.call(() => aqui() && dot.to(ancla(), { duration: 0.75, ease: 'expo.out' }), null, sale + 0.18)
        }
        tl.call(() => (saca(k), puntos()), null, sale + 0.04)
        sonido.al(tl, sale + 0.06, 'entra')
        tl.fromTo($(deEsa(k), '.ws-acc'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'expo.out' }, sale + 0.55)
        tl.set({}, {}, sale + 1.1)
        return true
      }
      /** El sistema sale de la mano de quien lo enseña y crece hasta su lugar. */
      function saca(k) {
        const { caja } = trae(k)
        const p = pasos[k]
        const q = conEscena(p)
        if (q) caja.dataset.lado = local.lado(p.id) > 0 ? 'izq' : 'der'
        const R = lugar()
        if (q) local.acompana(hueco(R, p), 1)
        const va = { p: 0 }
        vuelo = gsap.to(va, {
          p: 1,
          duration: q ? 0.95 : 0.7,
          ease: 'none',
          onUpdate() {
            const c = (q && local.celular()) || { x: R.x, y: R.y + 0.3 * R.h, h: 0.8 * R.h }
            const e = curva(va.p)
            gsap.set(caja, { x: mezcla(c.x - R.x, 0, e), y: mezcla(c.y - R.y, 0, e) - 0.06 * R.h * Math.sin(Math.PI * e), scale: (c.h / R.h) ** (1 - e), rotation: q ? -8 * Math.sin(Math.PI * Math.min(1, e * 1.05)) * (caja.dataset.lado === 'izq' ? 1 : -1) : 0, autoAlpha: Math.min(1, va.p / 0.14) })
          },
          onComplete: () => gsap.set(caja, { clearProps: 'transform' }),
        })
      }
      /** Deja el paso como queda al terminar su película, sin contarla. */
      function compon(dur = 0.01) {
        pelicula?.kill()
        vuelo?.kill()
        turno?.kill()
        pelicula = null
        asienta(i)
        const p = pasos[i]
        for (const x of $$(el, '.ws-paso')) {
          gsap.set([x, ...$$(x, '*')], { clearProps: 'transform,opacity,visibility,strokeDashoffset' })
          gsap.set(x, { autoAlpha: +x.dataset.paso === i ? 1 : 0 })
        }
        puntos()
        for (const x of $$(lado, '.ws-ap')) if (x !== ap?.caja) x.remove()
        if (p.todo) {
          retira(ap)
          trabajan(1.4)
          return local.general({ seco: dur < 0.1 })
        }
        const q = conEscena(p)
        if (q) {
          local.suelta(p.id, { seco: true, tableta: enTableta(p) })
          local.ve(p.id, { seco: dur < 0.1 })
        } else local.general({ seco: dur < 0.1 })
        const { caja } = trae(i)
        if (q) caja.dataset.lado = local.lado(p.id) > 0 ? 'izq' : 'der'
        const R = lugar()
        if (q) local.acompana(hueco(R, p), dur)
        gsap.set(caja, { clearProps: 'transform' })
        if (dur < 0.1) gsap.set(caja, { autoAlpha: 1 })
        else gsap.to(caja, { autoAlpha: 1, duration: 0.3 })
      }
      /** A la mitad de la película: se va al final. */
      function brinca() {
        if (!pelicula) return false
        sonido.calla()
        compon(0.5)
        if (aqui() && !deck.busy) dot.to(ancla(), { duration: 0.4, ease: 'expo.out' })
        return true
      }

      function abre() {
        const p = pasos[i]
        if (!p || p.todo) return
        if (!p.url) return abrirDemo({ titulo: p.nombre, sub: p.para, modulo: p.s.demo.modulo, vista: p.s.demo.vista, negocio: E.negocio, nicho: E.nicho, operacion: E.prospecto?.operacion })
        const c = abrirCapa({ clase: 'capa-demo wd-plena', html: `<header class="cd-cab"><div><p class="t-label cd-k">${esc(E.negocio)}</p></div><button type="button" class="cd-x t-label" data-x>Cerrar <span aria-hidden="true">×</span></button></header><iframe src="${esc(p.url)}" title="${esc(p.nombre)}" allow="clipboard-write; fullscreen"></iframe>` })
        c.el.querySelector('[data-x]').addEventListener('click', () => c.cerrar())
      }
      on('[data-grande]', abre)
      const toque = (e) => !e.target.closest('button, a, .ws-ap') && brinca()
      el.addEventListener('pointerdown', toque)

      const tl = linea()
      tl.call(() => (mia = deck.index), null, 0.01)
      tl.fromTo($(el, '.vk-local'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0)
      if (dir < 0 || reduced) {
        // al regresar no se vuelve a contar: está como se quedó
        i = primero
        pasos.forEach((_, k) => vistas.add(k))
        compon()
        tl.fromTo([zona, lado], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.1)
      } else {
        tl.call(() => i < 0 && irA(0), null, 0.55)
      }

      return {
        tl,
        anchor: ancla,
        next() {
          if (deck.busy) return true
          return brinca() || irA(i + 1)
        },
        prev() {
          if (deck.busy) return true
          return irA(i - 1)
        },
        key(e) {
          if (e.key.toLowerCase() !== 'd') return false
          return abre(), true
        },
        resize() {
          mide()
          local.encuadra()
          if (i >= 0) compon()
        },
        leave() {
          pelicula?.kill()
          vuelo?.kill()
          turno?.kill()
          pelicula = null
          el.removeEventListener('pointerdown', toque)
          retira(ap)
        },
      }
    },
  })
