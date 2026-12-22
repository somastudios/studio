import gsap from 'gsap'
import { montarDeck } from '../deck/montar.js'
import { ir } from '../app/router.js'
import { abrirCapa } from '../app/capas.js'
import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { vocab } from '../content/base.js'
import { SOL } from '../content/soluciones.js'
import { V2 } from '../content/visita.js'
import { $, $$, words, wordsDot, rise, fade, pad } from '../core/fx.js'
import { ringBtn } from '../icons/icons.js'
import { abrirDemo } from '../demos/host.js'
import { hayDemo } from '../demos/index.js'
import { esc, ahora, fecha, dinero, plantilla } from '../app/util.js'
import { escena, tx, linea } from '../visita1/base.js'
import { portada } from '../visita1/apertura.js'
import { despedida, quienesVan } from '../visita1/cierre.js'
import { conEspacios } from '../visita1/espacios.js'
import { montaRepaso } from '../visita1/repaso.js'
import { precioPlazo, calculaCompra, reglasCompra } from '../crm/cobranza.js'
import { precioVivo } from '../visita1/trazos-escenas.js'
import { ENTRA as PAGO_ENTRA, montaPago } from './pago.js'
import { ENTRA as DECISION_ENTRA, montaDecision } from './decision.js'

// La segunda visita: recordar lo que dijo, dejarle probar su sistema y, ahora sí, hablar de precio.

const titular = (T, cls) => `<h2 class="t-display ${cls}"><span class="ln">${words(T[0])}</span><span class="ln">${wordsDot(T[1])}</span></h2>`

/** Le dice al dibujo dónde empieza el texto (en vertical va arriba de él) y dónde acaba el encabezado. */
function acomoda(el, texto, dibujo) {
  const suelo = texto.getBoundingClientRect().top - el.getBoundingClientRect().top
  const techo = (document.querySelector('.hud-top')?.getBoundingClientRect().bottom || 0) + 6
  el.style.setProperty('--suelo', suelo + 'px')
  el.style.setProperty('--techo', techo + 'px')
  dibujo.encuadra(suelo, techo)
}

export function vistaVisita2({ id }) {
  const prospecto = store.uno('prospectos', id)
  if (!prospecto) return void ir('/crm')
  const nicho = nichoPorId(prospecto.nicho)
  const propuesta = () => store.lista('propuestas', { prospecto_id: id }).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0] || null
  const hallazgos = store.lista('hallazgos', (h) => h.prospecto_id === id && h.estado !== 'mencionado').sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
  const primera = store.lista('visitas', (v) => v.prospecto_id === id && v.tipo !== 2).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''))[0]
  let visita = store.lista('visitas', (v) => v.prospecto_id === id && v.tipo === 2 && v.estado === 'en_curso')[0] || store.guardar('visitas', { prospecto_id: id, tipo: 2, inicio: ahora(), presentadores: primera?.presentadores || [], estado: 'en_curso', datos: {} })
  let cerrada = false
  const apunta = (x) => (visita = store.guardar('visitas', { id: visita.id, datos: { ...(visita.datos || {}), ...x } }))

  const E = {
    prospecto,
    nicho,
    v: vocab(nicho),
    get negocio() {
      return prospecto.negocio || 'su negocio'
    },
    // de aquí sale quiénes de Soma van hoy
    get visita() {
      return visita
    },
  }

  function finalizar() {
    if (cerrada) return
    cerrada = true
    visita = store.guardar('visitas', { id: visita.id, estado: 'terminada', fin: ahora() })
    const p = store.uno('prospectos', id)
    if (!['cliente', 'perdido'].includes(p.etapa)) store.guardar('prospectos', { id, etapa: 'propuesta' })
    const pr = propuesta()
    if (pr && ['borrador', 'lista'].includes(pr.estado)) store.guardar('propuestas', { id: pr.id, estado: 'presentada' })
    store.anotar(id, 'visita', 'Segunda visita: se presentó la propuesta.', { visita_id: visita.id }, sesion.nombre)
    store.sincronizar()
  }

  // ── Lo que nos contó ──
  const recap = escena({
    id: 'recap',
    theme: 'paper',
    title: V2.recap.nav,
    pinta(el, { dot, deck, dir, reduced }) {
      const T = V2.recap
      const intro = primera?.inicio ? tx(T.intro, { fecha: fecha(primera.inicio, 'larga') }) : esc(T.sinFecha)
      // el mismo repaso del primer día, pero hoy el punto suelta todo lo que su sistema resuelve
      const cartas = primera?.datos?.cartas || {}
      const renglon = (h) => {
        const s = SOL[h.elegida]
        return `<li data-h="${esc(h.problema_id)}">${esc(h.titulo)}<p class="ve-r ${s ? '' : 've-r--espera'}"><span>${esc(s ? s.nombre : T.medida)}</span></p></li>`
      }
      el.innerHTML = `
        <div class="vk-local"></div>
        <div class="scene-inner vk vk--local ve--local ve--sabe">
          <div class="vk-zona">
            ${titular(T.titulo, 've-h')}
            <p class="ve-dijo">${intro}</p>
            ${hallazgos.length ? `<section class="ve-otros ${hallazgos.length > 4 ? 've-otros--muchas' : ''}"><ul>${hallazgos.map(renglon).join('')}</ul></section>` : `<p class="ve-vacio">${esc(T.vacio)}</p>`}
          </div>
        </div>`
      const r = montaRepaso(el, {
        nicho,
        negocio: E.negocio,
        cosas: hallazgos.map((h) => ({ id: h.problema_id, r: cartas[h.problema_id] === 'aveces' ? 'aveces' : 'si' })),
        suelta: hallazgos.filter((h) => SOL[h.elegida]).map((h) => h.problema_id),
        ancla: () => $(el, '.period'),
        dot,
        deck,
        dir,
        reduced,
      })
      rise(r.tl, $$(el, '.ve-h .wi'), 0, { stagger: 0.07 })
      fade(r.tl, [$(el, '.ve-dijo'), $(el, '.ve-vacio')].filter(Boolean), 0.35)
      return r
    },
  })

  // ── Su sistema ──
  const demo = escena({
    id: 'demo',
    theme: 'ink',
    title: V2.demo.nav,
    pinta(el, { on }) {
      const T = V2.demo
      const pr = propuesta()
      const url = pr?.demo_url
      const piezas = []
      for (const h of hallazgos) {
        const s = SOL[h.elegida]
        if (s && hayDemo(s.demo.modulo, s.demo.vista) && !piezas.some((x) => x.s.id === s.id)) piezas.push({ s, h })
      }
      el.innerHTML = `
        <div class="scene-inner wd">
          <header class="wd-cab">
            <div>${titular(T.titulo, 'wd-h')}<p class="t-body wd-intro">${url ? tx(T.intro, { negocio: E.negocio }) : esc(T.sinUrl)}</p></div>
            ${url ? `<div class="wd-acc">${ringBtn(T.abrir, { attrs: 'data-plena' })}<a class="t-label wd-otra" target="_blank" rel="noopener" href="${esc(url)}">${esc(T.pestana)}</a></div>` : ''}
          </header>
          ${
            url
              ? `<div class="wd-marco"><div class="wd-barra"><i></i><i></i><i></i><span>${esc(url.replace(/^https?:\/\//, ''))}</span></div><iframe src="${esc(url)}" title="${esc(pr.titulo || 'Demostración')}" loading="eager" allow="clipboard-write; fullscreen"></iframe></div>`
              : `<div class="wd-piezas" data-rueda>${
                  piezas
                    .map(
                      ({ s, h }, i) => `<article class="wd-pieza"><p class="t-label">${pad(i + 1)} · ${esc(h.titulo)}</p><h3 class="t-display wd-pn">${esc(s.nombre)}</h3>${ringBtn(T.probar, { attrs: `data-pieza="${esc(s.id)}"` })}</article>`,
                    )
                    .join('') || `<p class="t-body">${esc(V2.recap.vacio)}</p>`
                }</div>`
          }
        </div>`
      on('[data-plena]', () => {
        const c = abrirCapa({ clase: 'capa-demo wd-plena', html: `<header class="cd-cab"><div><p class="t-label cd-k">${esc(E.negocio)}</p></div><button type="button" class="cd-x t-label" data-x>Cerrar <span aria-hidden="true">×</span></button></header><iframe src="${esc(url)}" title="Demostración" allow="clipboard-write; fullscreen"></iframe>` })
        c.el.querySelector('[data-x]').addEventListener('click', () => c.cerrar())
      })
      on('[data-pieza]', (b) => {
        const s = SOL[b.dataset.pieza]
        abrirDemo({ titulo: s.nombre, modulo: s.demo.modulo, vista: s.demo.vista, negocio: E.negocio, nicho, operacion: prospecto.operacion })
      })
      const tl = linea()
      rise(tl, $$(el, '.wd-h .wi'), 0, { stagger: 0.07 })
      fade(tl, [$(el, '.wd-intro'), $(el, '.wd-acc')].filter(Boolean), 0.35)
      tl.fromTo($(el, '.wd-marco') || $$(el, '.wd-pieza'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1 }, 0.4)
      return { tl, anchor: () => $(el, '.period') }
    },
  })

  // ── Cómo se paga ──
  const precio = escena({
    id: 'precio',
    theme: 'paper',
    title: V2.precio.nav,
    pinta(el, { on, dot }) {
      const T = V2.precio
      const pr = propuesta()
      const hay = pr && (pr.precio_contado || pr.precio_mensual)
      // «Hacerlo suyo»: cuánto le quedaría comprarlo después de un año de membresía
      const alAnio = pr?.precio_contado && pr?.precio_mensual ? calculaCompra(pr.precio_contado, pr.precio_mensual * 12).total : 0
      let plazo = 1
      const pintaPlazo = () => {
        const x = precioPlazo(pr, plazo)
        $(el, '.wp-mensual').textContent = dinero(x.mensual)
        $(el, '.wp-total').textContent = plazo > 1 ? `${T.total}: ${dinero(x.total)}${x.ahorro > 0 ? ` · ${plantilla(T.ahorra, { monto: dinero(x.ahorro) })}` : ''}` : ''
        $$(el, '[data-plazo]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.plazo === plazo)))
      }
      el.innerHTML = `
        <div class="scene-inner wp">
          <header class="wp-cab"><div class="wp-tv"><svg class="tv cine" viewBox="92 -18 136 226" aria-hidden="true"></svg></div>${titular(T.titulo, 'wp-h')}<p class="t-body wp-intro">${esc(hay ? T.intro : T.sinPrecio)}</p>
            ${hay && pr.prueba_dias ? `<p class="t-body wp-prueba">${tx(T.prueba, { dias: pr.prueba_dias })}</p>` : ''}</header>
          ${
            hay
              ? `<div class="wp-cuerpo">
                  <div class="wp-ops">
                    ${
                      pr.precio_mensual
                        ? `<article class="wp-op wp-op--m"><p class="t-label">${esc(T.membT)}</p><p class="t-display wp-n"><span class="wp-mensual"></span><span class="wp-al">${esc(T.alMes)}</span></p>
                            <div class="wp-plazos">${T.plazos.map((x) => `<button type="button" class="v-chip" data-plazo="${x.meses}" aria-pressed="false">${esc(x.t)}</button>`).join('')}</div>
                            <p class="t-label wp-total"></p><p class="t-body wp-d">${esc(T.membD)}</p>${alAnio ? `<p class="t-body wp-d wp-suyo">${tx(T.suyo, { monto: dinero(alAnio) })}</p>` : ''}</article>`
                        : ''
                    }
                    ${pr.precio_contado ? `<article class="wp-op"><p class="t-label">${esc(T.contadoT)}</p><p class="t-display wp-n">${dinero(pr.precio_contado)}</p><p class="t-body wp-d">${tx(T.contadoD, { meses: reglasCompra().meses })}</p>${pr.mantenimiento ? `<p class="t-label wp-k">${esc(T.mantenimiento)}</p><p class="t-body wp-d">${esc(pr.mantenimiento)}</p>` : ''}</article>` : ''}
                  </div>
                  ${pr.incluye?.length ? `<div class="wp-inc"><p class="t-label">${esc(T.incluye)}</p><ul>${pr.incluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
                </div>`
              : ''
          }
        </div>`
      if (hay && pr.precio_mensual) pintaPlazo()
      on('[data-plazo]', (b) => {
        plazo = +b.dataset.plazo
        pintaPlazo()
        dot.pulse(1.2)
      })
      precioVivo($(el, '.wp-tv svg'))
      const tl = linea()
      rise(tl, $$(el, '.wp-h .wi'), 0, { stagger: 0.07 })
      tl.fromTo($(el, '.wp-tv'), { autoAlpha: 0, y: -20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.2)
      fade(tl, [$(el, '.wp-intro'), $(el, '.wp-prueba')].filter(Boolean), 0.4)
      if (hay) {
        tl.fromTo($$(el, '.wp-op'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.15 }, 0.45)
        if ($(el, '.wp-inc')) fade(tl, $(el, '.wp-inc'), 0.9)
      }
      return { tl, anchor: () => $(el, '.period') }
    },
  })

  // ── Formas de pago ──
  const pago = escena({
    id: 'pago',
    theme: 'paper',
    title: V2.pago.nav,
    pinta(el, { on, dot, deck, reduced }) {
      const T = V2.pago
      const b = store.ajuste('banco') || {}
      const quien = [b.banco, b.titular].filter(Boolean).join(' · ')
      const numero = b.clabe ? `CLABE ${b.clabe}` : b.cuenta ? `Cuenta ${b.cuenta}` : ''
      const banco = quien || numero ? `${quien ? `<span>${esc(quien)}</span>` : ''}${numero ? `<b>${esc(numero)}</b>` : ''}` : esc(T.sinBanco)
      // sin Stripe conectado no se promete un enlace de pago que no se puede crear
      const formas = ['transferencia', 'efectivo', ...(store.ajuste('stripe')?.conectado ? ['tarjeta'] : [])]
      const fila = (id) => `
        <li class="wg-item" data-forma="${id}">
          <button type="button" class="wg-b" aria-pressed="false"><span class="wg-aro"><i class="wg-a"></i></span><span class="t-display wg-t">${esc(T[id].t)}</span></button>
          <p class="wg-d">${esc(T[id].d)}</p>
          ${id === 'transferencia' ? `<p class="wg-banco selectable">${banco}</p>` : ''}
        </li>`
      el.innerHTML = `
        <div class="tv cine s0-intro cl-escena" aria-hidden="true"></div>
        <div class="cl-velo"></div>
        <div class="scene-inner wg ${formas.length > 2 ? 'wg--tres' : ''}">
          <div class="wg-izq">
            ${titular(T.titulo, 'wg-h')}
            <p class="wg-intro">${esc(T.intro)}</p>
            <ol class="wg-lista">${formas.map(fila).join('')}</ol>
          </div>
        </div>`
      // el punto se para en la que se está viendo
      const ancla = () => $(el, '.wg-item[data-viva] .wg-a')
      const prende = (id) => {
        for (const x of $$(el, '.wg-item')) {
          x.toggleAttribute('data-viva', x.dataset.forma === id)
          $(x, '.wg-b').setAttribute('aria-pressed', String(x.dataset.forma === id))
        }
      }
      prende(formas[0])
      const reloj = { t: 0 }
      const mesa = montaPago($(el, '.cl-escena'), {
        giro: nicho.id,
        familia: nicho.familia,
        icono: nicho.icono,
        negocio: E.negocio,
        quienes: quienesVan(E),
        formas,
        reloj,
        reduced,
        alCambiar: (id) => {
          prende(id)
          if (!deck.busy) dot.to(ancla(), { duration: 0.6 })
        },
      })
      const encuadra = () => acomoda(el, $(el, '.wg-izq'), mesa)
      encuadra()
      on('[data-forma]', (x, e) => {
        // los datos de la cuenta se pueden seleccionar sin que la escena empiece otra vez
        if (e.target.closest('.wg-banco')) return
        mesa.elige(x.dataset.forma)
        dot.pulse(1.25)
      })
      // con las flechas ↑ ↓ se pasa de una a otra
      const tecla = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return false
        const k = formas.indexOf(mesa.forma) + (e.key === 'ArrowDown' ? 1 : -1)
        if (formas[k]) mesa.elige(formas[k])
        return true
      }
      const tl = linea()
      tl.to(reloj, { t: PAGO_ENTRA, duration: PAGO_ENTRA, ease: 'none' }, 0)
      rise(tl, $$(el, '.wg-h .wi'), 0, { stagger: 0.07 })
      fade(tl, [$(el, '.wg-intro'), ...$$(el, '.wg-item')], 0.35, { stagger: 0.09 })
      return { tl, anchor: ancla, resize: encuadra, key: tecla }
    },
  })

  // ── Su decisión ──
  const decision = escena({
    id: 'decision',
    theme: 'ink',
    title: V2.decision.nav,
    pinta(el, { on, dot, deck, reduced }) {
      const T = V2.decision
      const pr = propuesta()
      const opciones = T.opciones.filter((o) => (o.id === 'contado' ? pr?.precio_contado : o.id === 'mensual' ? pr?.precio_mensual : o.id === 'prueba' ? pr?.prueba_dias : true))
      let sel = opciones.some((o) => o.id === pr?.modalidad) ? pr.modalidad : ''
      const dias = pr?.prueba_dias || 7
      const dice = () => (sel ? plantilla(T.listo[sel], { dias: dias === 1 ? '1 día' : `${dias} días` }) : T.intro)
      const fila = (o) => `<li class="wg-item" data-op="${o.id}"><button type="button" class="wg-b" aria-pressed="false"><span class="wg-aro"><i class="wg-a"></i></span><span class="t-display wg-t">${esc(o.t)}</span></button></li>`
      el.innerHTML = `
        <div class="tv cine s0-intro cl-escena" aria-hidden="true"></div>
        <div class="cl-velo cl-velo--cerca"></div>
        <div class="scene-inner wg wg--deci">
          <div class="wg-izq">
            ${titular(T.titulo, 'wg-h')}
            <p class="wg-intro" aria-live="polite">${esc(dice())}</p>
            <ol class="wg-lista">${opciones.map(fila).join('')}</ol>
          </div>
        </div>`
      const items = $$(el, '.wg-item')
      const ancla = () => $(el, '.wg-item[data-viva] .wg-a') || $(el, '.period')
      const prende = () => {
        $(el, '.wg-lista').toggleAttribute('data-nada', !sel)
        for (const x of items) {
          x.toggleAttribute('data-viva', x.dataset.op === sel)
          $(x, '.wg-b').setAttribute('aria-pressed', String(x.dataset.op === sel))
        }
      }
      prende()
      const reloj = { t: 0 }
      const calle = montaDecision($(el, '.cl-escena'), { giro: nicho.id, familia: nicho.familia, icono: nicho.icono, negocio: E.negocio, dias, elegida: sel, reloj, reduced })
      const encuadra = () => acomoda(el, $(el, '.wg-izq'), calle)
      encuadra()
      const elige = (id) => {
        if (!id || id === sel) return
        sel = id
        prende()
        calle.elige(id)
        // lo que sigue se dice en el lugar de la introducción: nada se mueve
        const p = $(el, '.wg-intro')
        gsap.killTweensOf(p)
        gsap.to(p, { autoAlpha: 0, duration: reduced ? 0 : 0.14, onComplete: () => ((p.textContent = dice()), gsap.to(p, { autoAlpha: 1, duration: reduced ? 0 : 0.35 })) })
        if (pr) store.guardar('propuestas', { id: pr.id, modalidad: sel, estado: 'presentada' })
        apunta({ decision: T.opciones.find((o) => o.id === sel)?.t })
        if (sel === 'pensar') store.guardar('prospectos', { id: prospecto.id, proxima_accion: 'Dar seguimiento a la propuesta' })
        if (!deck.busy) dot.to(ancla(), { duration: 0.7, ease: 'expo.inOut' })
        dot.pulse(1.25)
      }
      on('[data-op]', (x) => elige(x.dataset.op))
      // con las flechas ↑ ↓ se recorre la decisión sin tocar el ratón
      const tecla = (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return false
        const k = opciones.findIndex((o) => o.id === sel)
        elige(opciones[Math.max(0, Math.min(opciones.length - 1, k + (e.key === 'ArrowDown' || k < 0 ? 1 : -1)))]?.id)
        return true
      }
      const tl = linea()
      tl.to(reloj, { t: DECISION_ENTRA, duration: DECISION_ENTRA, ease: 'none' }, 0)
      rise(tl, $$(el, '.wg-h .wi'), 0, { stagger: 0.07 })
      fade(tl, [$(el, '.wg-intro'), ...items], 0.35, { stagger: 0.09 })
      return { tl, anchor: ancla, resize: encuadra, key: tecla }
    },
  })

  const scenes = conEspacios([portada(E, V2.portada), recap, demo, precio, pago, decision, despedida(E, { alLlegar: finalizar, T: V2.cierre })], [[pago.id, 'entrega', 'paper']])
  const d = montarDeck({
    scenes,
    // si la tableta se recarga a media junta, sigue en la lámina en la que iban
    inicial: visita.datos?.escena || 0,
    titulo: `${E.negocio} · Soma`,
    alCambiar(i) {
      if (!cerrada) apunta({ escena: i })
    },
    alSalir() {
      if (!cerrada) {
        // Si se sale antes del final, la visita queda registrada como incompleta.
        store.guardar('visitas', { id: visita.id, estado: 'salida_rapida', fin: ahora() })
        cerrada = true
      }
      ir(`/crm/prospecto/${id}?t=propuesta`)
    },
    extraHud: '<button type="button" class="hud-salir t-label" data-act="salir">Salir</button>',
  })
  return () => d.destruir()
}
