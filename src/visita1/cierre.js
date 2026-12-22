import gsap from 'gsap'
import { $, $$, words, wordsDot, rise, fade, pad } from '../core/fx.js'
import { ringBtn, scopeGlyph } from '../icons/icons.js'
import { C } from '../content/es.js'
import { V1 } from '../content/visita.js'
import { AREA } from '../content/base.js'
import { SOL } from '../content/soluciones.js'
import { store } from '../data/store.js'
import { esc, fecha, plantilla } from '../app/util.js'
import { escena, tx, linea } from './base.js'
import { fichaViva, alcanceVivo, urgeVivo, rondaVivo } from './trazos-escenas.js'
import { sugerir } from './sugerencias.js'
import { juntos } from './expres.js'
import { citaDe } from './cita.js'
import { DURA, letreroDe, montaCortina } from './cortina.js'
import { hayLocal } from './local.js'
import { montaRepaso } from './repaso.js'

// La segunda mitad de la visita: lo que no se dijo, hasta dónde quiere llegar, el expediente
// a la vista y la despedida. La fecha de la siguiente visita está en cita.js.

const titular = (T, cls) => `<h2 class="t-display ${cls}"><span class="ln">${words(T[0])}</span><span class="ln">${wordsDot(T[1])}</span></h2>`

/** Antes de cerrar: tres cosas frecuentes del giro que no salieron. Solo sí o no. */
export const ronda = (E) =>
  escena({
    id: 'ronda',
    theme: 'ink',
    title: V1.ronda.nav,
    pinta(el, { on, dot }) {
      const T = V1.ronda
      // Qué preguntar sale de las visitas ya hechas en ese giro; con pocas, de la regla de siempre.
      const sugeridos = sugerir(E, 3)
      const candidatos = sugeridos.map((x) => x.p)
      const conDe = (p) => {
        const sol = SOL[(E.hallazgo(p.id)?.rutas || []).find((r) => r.reaccion === 'sugerida')?.sol]
        if (!sol || E.datos.ronda[p.id] !== true) return ''
        return plantilla(E.dichoEnOtros(p.id)[sol.id]?.interesa ? T.conYa : T.con, { solucion: sol.nombre })
      }
      const cifra = (p) => {
        const de10 = sugeridos.find((x) => x.p === p)?.de10
        return de10 >= 3 ? plantilla(T.cifra, { n: de10, plural: E.plural }) : ''
      }
      el.innerHTML = `
        <div class="scene-inner vr">
          <header class="vr-cab"><div class="vr-tv"><svg class="tv cine" viewBox="0 0 240 200" aria-hidden="true"></svg></div>${titular(T.titulo, 'vr-h')}<p class="t-body vr-intro">${tx(T.intro, { plural: E.plural })}</p></header>
          <ol class="vr-lista">
            ${
              candidatos
                .map(
                  (p, i) => `<li class="vr-item" data-p="${esc(p.id)}">
                    <span class="t-label vr-n">${pad(i + 1)}${p.area ? ` · ${esc(AREA[p.area]?.nombre || '')}` : ''}</span>
                    <p class="vr-t">${esc(p.titulo)}</p>
                    <p class="t-body vr-s">${esc(p.senal)}</p>${cifra(p) ? `<p class="t-label vr-cifra">${esc(cifra(p))}</p>` : ''}<p class="t-label vr-con">${esc(conDe(p))}</p>
                    <div class="seg" role="radiogroup" aria-label="${esc(p.titulo)}">
                      <button type="button" role="radio" data-v="1" aria-checked="${E.datos.ronda[p.id] === true}">${esc(T.si)}</button>
                      <button type="button" role="radio" data-v="0" aria-checked="${E.datos.ronda[p.id] === false}">${esc(T.no)}</button>
                    </div>
                  </li>`,
                )
                .join('') || `<li class="vr-item"><p class="vr-t">${esc(T.vacio)}</p></li>`
            }
          </ol>
        </div>`
      // la libreta anota cada respuesta: palomea lo que también le pasa y tacha lo que no
      const svgL = $(el, '.vr-tv svg')
      const libreta = rondaVivo(svgL, candidatos.map((p) => E.datos.ronda[p.id] ?? null))
      svgL._vivo = libreta
      on('.vr-item [data-v]', (b) => {
        const li = b.closest('.vr-item')
        const pid = li.dataset.p
        const si = b.dataset.v === '1'
        libreta.pon($$(el, '.vr-item').indexOf(li), si)
        E.datos.ronda[pid] = si
        E.guardaDatos()
        // lo que también le pasa no se queda en el aire: se anota con la pieza que lo resolvería,
        // de preferencia una que ya eligió
        const ruta = si ? E.rutas(E.problema(pid)).find((r) => !r.descartada) || null : null
        if (si) E.ponHallazgo(pid, { estado: 'mencionado', orden: 100 + Object.keys(E.datos.ronda).indexOf(pid), rutas: ruta ? [{ sol: ruta.sol, reaccion: 'sugerida' }] : [] })
        else E.quitaHallazgo(pid)
        const z = $(li, '.vr-con')
        z.textContent = ruta ? plantilla(ruta.ya ? T.conYa : T.con, { solucion: ruta.solucion.nombre }) : ''
        $$(li, '[data-v]').forEach((x) => x.setAttribute('aria-checked', String(x === b)))
        if (si) dot.pulse(1.2)
      })
      const tl = linea()
      rise(tl, $$(el, '.vr-h .wi'), 0, { stagger: 0.07 })
      fade(tl, $(el, '.vr-intro'), 0.4)
      tl.fromTo($$(el, '.vr-item'), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.12 }, 0.45)
      tl.fromTo($(el, '.vr-tv'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.2)
      return { tl, anchor: () => $(el, '.period') }
    },
  })

/**
 * Alcance, una pregunta a la vez: cuál le urge más, por dónde empezamos y cómo le acomoda
 * tenerlo. Sin cifras. La sugerencia es siempre empezar por uno, marque los que marque: contar
 * problemas no cuesta.
 */
export const alcance = (E) =>
  escena({
    id: 'alcance',
    theme: 'ink',
    title: V1.alcance.nav,
    pinta(el, { on, dot, deck, dir }) {
      const T = V1.alcance
      const niveles = T.niveles
      const pr = () => E.prospecto
      const marcados = E.marcados()
      // con un solo problema no hay nada que elegir: ese es el urgente
      if (marcados.length === 1 && E.datos.urgente !== marcados[0].id) {
        E.datos.urgente = marcados[0].id
        E.guardaDatos()
      }
      if (E.datos.urgente && !marcados.some((p) => p.id === E.datos.urgente)) E.datos.urgente = null
      const urgente = () => marcados.find((p) => p.id === E.datos.urgente) || null
      const PASOS = [...(marcados.length > 1 ? ['urge'] : []), 'donde', 'como']
      let paso = dir < 0 ? PASOS.length - 1 : 0
      const cual = () => niveles.findIndex((n) => n.id === pr().alcance)
      const detalle = (n) => (n.dUrge && urgente() ? plantilla(n.dUrge, { problema: urgente().titulo }) : n.d)

      const cuerpo = () => {
        const k = PASOS[paso]
        const cab = `<p class="t-label vl-k"><i class="vl-pa"></i>${PASOS.length > 1 ? `${paso + 1} de ${PASOS.length} · ` : ''}${esc(T.pasos[k])}</p>`
        if (k === 'urge')
          return `${cab}<div class="vl-urge" role="radiogroup" aria-label="${esc(T.pasos.urge)}">${marcados
            .map((p) => `<button type="button" class="vl-forma vl-u" role="radio" data-urge="${esc(p.id)}" aria-pressed="${E.datos.urgente === p.id}" aria-checked="${E.datos.urgente === p.id}"><span class="t-name vl-ft">${esc(p.titulo)}</span></button>`)
            .join('')}</div><p class="t-body vl-suyo">${esc(T.urgeNota)}</p>`
        if (k === 'donde')
          return `${cab}<div class="vl-niveles" role="radiogroup" aria-label="${esc(T.pasos.donde)}">
              ${niveles
                .map(
                  (n, i) => `<button type="button" class="vl-nivel" role="radio" data-alcance="${esc(n.id)}" aria-checked="${pr().alcance === n.id}">
                    <span class="vl-glifo">${scopeGlyph(i + 1)}<i class="vl-a"></i>${i === 0 ? `<span class="t-label vl-sug">${esc(T.sugerido)}</span>` : ''}</span>
                    <span><span class="t-display vl-nn">${esc(n.t)}</span><span class="t-body vl-nt">${esc(detalle(n))}</span></span>
                  </button>`,
                )
                .join('')}
            </div><p class="t-body vl-suyo">${esc(T.dondeNota)}</p>`
        return `${cab}<div class="vl-formas">${T.formas.map((f) => `<button type="button" class="vl-forma" data-forma="${f.id}" aria-pressed="${pr().modalidad_interes === f.id}"><span class="t-name vl-ft">${esc(f.t)}</span><span class="t-body vl-fd">${esc(f.d)}</span></button>`).join('')}</div>
            <p class="t-body vl-suyo">${esc(T.suyo)}</p><p class="t-body vl-suyo">${esc(T.prueba)}</p>`
      }

      el.innerHTML = `
        <div class="scene-inner vl">
          <header class="vl-cab"><div class="vl-tv"><svg class="tv cine vl-s-alc" viewBox="44 -22 240 232" aria-hidden="true"></svg><svg class="tv cine vl-s-urge" viewBox="44 -22 240 232" aria-hidden="true"></svg></div>${titular(T.titulo, 'vl-h')}<p class="t-body vl-intro">${esc(T.intro)}</p><p class="t-label vl-nota">${esc(T.nota)}</p></header>
          <div class="vl-cuerpo"></div>
        </div>`
      const svg = $(el, '.vl-tv svg')
      const vivo = alcanceVivo(svg, Math.max(0, cual()))
      svg._vivo = vivo
      // mientras elige cuál le urge, el dibujo son sus problemas colgando como hilos
      const hilos = PASOS.includes('urge') ? urgeVivo($(el, '.vl-s-urge'), marcados.length, marcados.findIndex((p) => p.id === E.datos.urgente)) : null
      if (hilos) $(el, '.vl-s-urge')._vivo = hilos
      const ancla = () => $(el, '.vl-nivel[aria-checked="true"] .vl-a') || $(el, '.vl-pa') || $(el, '.period')
      const posar = () => !deck.busy && dot.to(ancla(), { duration: 0.6, ease: 'expo.out' })
      function pinta(animar = true) {
        const z = $(el, '.vl-cuerpo')
        z.innerHTML = cuerpo()
        z.dataset.paso = PASOS[paso]
        $(el, '.vl-tv').dataset.ve = PASOS[paso] === 'urge' ? 'urge' : 'alc'
        if (animar) gsap.fromTo(z.children, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.07 })
        posar()
      }
      const irPaso = (k) => {
        if (deck.busy || k < 0 || k >= PASOS.length) return false
        paso = k
        pinta()
        return true
      }
      // al contestar se ve un instante lo elegido y entra la siguiente pregunta
      const luego = () => setTimeout(() => irPaso(paso + 1), 420)

      on('[data-urge]', (b) => {
        E.datos.urgente = b.dataset.urge
        E.guardaDatos()
        $$(el, '[data-urge]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
        hilos?.elige($$(el, '[data-urge]').indexOf(b))
        dot.pulse(1.2)
        // se queda un momento para ver el hilo tensarse antes de la siguiente pregunta
        setTimeout(() => irPaso(paso + 1), 1100)
      })
      const elige = (b, sigue = true) => {
        E.ponProspecto({ alcance: b.dataset.alcance })
        $$(el, '.vl-nivel').forEach((x) => x.setAttribute('aria-checked', String(x === b)))
        vivo.ir(cual())
        posar()
        if (sigue) luego()
      }
      on('[data-alcance]', (b) => elige(b))
      on('[data-forma]', (b) => {
        E.ponProspecto({ modalidad_interes: b.dataset.forma })
        $$(el, '[data-forma]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
        dot.pulse(1.2)
      })
      // con ↑ ↓ se cambia de nivel sin tocar el ratón
      const tecla = (e) => {
        if (PASOS[paso] !== 'donde' || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return false
        const i = Math.max(0, Math.min(niveles.length - 1, cual() + (e.key === 'ArrowDown' ? 1 : -1)))
        elige($$(el, '.vl-nivel')[i], false)
        return true
      }
      pinta(false)
      const tl = linea()
      rise(tl, $$(el, '.vl-h .wi'), 0, { stagger: 0.07 })
      fade(tl, [$(el, '.vl-intro'), $(el, '.vl-nota')], 0.4)
      tl.fromTo($(el, '.vl-cuerpo'), { autoAlpha: 0, x: 20 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: 'expo.out' }, 0.4)
      tl.fromTo($(el, '.vl-tv'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.3)
      tl.call(() => vivo.pon(Math.max(0, cual())), null, 0.3)
      return { tl, anchor: ancla, key: tecla, next: () => irPaso(paso + 1), prev: () => irPaso(paso - 1) }
    },
  })

/**
 * Lo que entendimos: el cliente ve que se le escuchó y puede corregir. Arriba va lo que más le
 * pesa, con lo que haríamos; debajo, en un renglón cada una, las demás cosas que contó.
 */
export const expediente = (E) =>
  escena({
    id: 'expediente',
    theme: 'paper',
    title: V1.expediente.nav,
    pinta(el, { alEscribir, dot, deck, dir, reduced }) {
      const T = V1.expediente
      const H = E.hallazgos()
      const urg = H.find((h) => h.problema_id === E.datos.urgente) || H.find((h) => h.elegida) || H[0] || null
      const otros = H.filter((h) => h !== urg)
      const pr = E.prospecto
      const sol = (h) => SOL[h?.elegida] || SOL[(h?.rutas || []).find((r) => r.reaccion === 'sugerida')?.sol] || null
      const guarda = () =>
        alEscribir('[name="correccion"]', (c) => {
          E.datos.correccion = c.value
          E.guardaDatos()
        })
      if (hayLocal(E.nicho.id)) {
        // su local a la vista: cada cosa que contó con su hilo, y el punto suelta por donde empezamos
        const cosas = [urg, ...otros].filter(Boolean).map((h) => ({ id: h.problema_id, r: E.datos.cartas?.[h.problema_id] === 'aveces' ? 'aveces' : 'si' }))
        const con = urg && (sol(urg) ? sol(urg).nombre : urg.a_medida ? T.medida : T.sinRuta)
        el.innerHTML = `
          <div class="vk-local"></div>
          <div class="scene-inner vk vk--local ve--local">
            <div class="vk-zona">
              ${titular(T.titulo, 've-h')}
              ${
                urg
                  ? `<section class="ve-urg" data-h="${esc(urg.problema_id)}">
                      <p class="t-ceja vk-k"><i class="vk-a ve-a" data-dot></i><span>${esc(T.urge)}</span></p>
                      <p class="ve-t">${esc(urg.titulo)}</p>
                      <p class="ve-r"><span>${esc(con)}</span></p>
                    </section>`
                  : `<p class="ve-vacio">${esc(T.vacio)}<i class="ve-a" data-dot></i></p>`
              }
              ${otros.length ? `<section class="ve-otros ${otros.length > 3 ? 've-otros--muchas' : ''}"><p class="t-ceja">${esc(T.tambien)}</p><ul>${otros.map((h) => `<li data-h="${esc(h.problema_id)}">${esc(h.titulo)}</li>`).join('')}</ul></section>` : ''}
              <textarea class="v-in ve-falta" name="correccion" rows="1" placeholder="${esc(T.falta)}" aria-label="${esc(T.falta)}">${esc(E.datos.correccion || '')}</textarea>
            </div>
          </div>`
        guarda()
        const r = montaRepaso(el, { nicho: E.nicho, negocio: E.negocio, cosas, suelta: urg ? [urg.problema_id] : [], ancla: () => $(el, '.ve-a'), dot, deck, dir, reduced })
        rise(r.tl, $$(el, '.ve-h .wi'), 0, { stagger: 0.07 })
        fade(r.tl, [$(el, '.ve-otros > .t-ceja'), $(el, '.ve-falta')].filter(Boolean), 0.8, { stagger: 0.2 })
        return r
      }
      el.innerHTML = `
        <div class="scene-inner ve">
          <header class="ve-cab">
            ${titular(T.titulo, 've-h')}
            <label class="ve-falta"><span class="t-ceja">${esc(T.falta)}</span><textarea class="v-in" name="correccion" rows="2" placeholder="${esc(T.faltaPh)}">${esc(E.datos.correccion || '')}</textarea></label>
          </header>
          <article class="ve-ficha" data-rueda>
            <div class="ve-fcab"><span class="t-display ve-negocio">${esc(E.negocio)}</span><span class="ve-fecha">${esc(pr.nicho_otro || E.nicho.nombre)} · ${esc(fecha(new Date(), 'larga'))}</span></div>
            ${
              urg
                ? `<section class="ve-urg">
                    <p class="t-ceja ve-k"><i class="ve-a" data-dot></i><span>${esc(T.urge)}</span></p>
                    <p class="ve-t">${esc(urg.titulo)}</p>
                    <p class="ve-r">${sol(urg) ? esc(sol(urg).nombre) : urg.a_medida ? esc(T.medida) : esc(T.sinRuta)}</p>
                    ${urg.etiquetas?.length ? `<p class="ve-e">${urg.etiquetas.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : ''}
                    ${urg.nota ? `<p class="ve-nota">«${esc(urg.nota)}»</p>` : ''}
                  </section>`
                : `<p class="ve-vacio">${esc(T.vacio)}<i class="ve-a" data-dot></i></p>`
            }
            ${
              otros.length
                ? `<section class="ve-otros"><p class="t-ceja ve-k">${esc(T.tambien)}</p><ul>${otros
                    .map((h) => `<li>${esc(h.titulo)}${sol(h) ? `<span class="ve-con">${esc(sol(h).nombre)}</span>` : ''}</li>`)
                    .join('')}</ul></section>`
                : ''
            }
          </article>
        </div>`
      guarda()
      const tl = linea()
      rise(tl, $$(el, '.ve-h .wi'), 0, { stagger: 0.07 })
      tl.fromTo($(el, '.ve-ficha'), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' }, 0.15)
      tl.fromTo([...$$(el, '.ve-urg > *'), ...$$(el, '.ve-otros > .ve-k, .ve-otros li')], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'expo.out', stagger: 0.07 }, 0.4)
      fade(tl, [$(el, '.ve-falta')], 0.9)
      return { tl, anchor: () => $(el, '.ve-a') }
    },
  })

/** Quiénes de Soma van en esta visita. Sirve igual para la primera y para la segunda. */
function quienesVan(E) {
  if (E.presentadores) return E.presentadores()
  const todos = store.ajuste('presentadores') || []
  const ids = E.visita?.presentadores || []
  const van = todos.filter((p) => ids.includes(p.id))
  return van.length ? van : todos.slice(0, 1)
}

/**
 * Despedida: su negocio cierra por hoy. El punto baja la cortina y se queda de clavo, con un
 * letrero que dice cuándo volvemos (cortina.js). Aquí la visita queda cerrada y guardada.
 */
export const despedida = (E, { alLlegar, T = V1.cierre } = {}) =>
  escena({
    id: 'cierre',
    theme: 'ink',
    title: T.nav,
    pinta(el, { dot, deck, reduced, on }) {
      alLlegar?.()
      const cita = T.cita ? citaDe(E) : null // en la segunda visita esa cita ya fue
      const nombre = (E.prospecto.contacto || '').split(' ')[0]
      const k = store.ajuste('contacto') || {}
      const contacto = Object.entries({ WhatsApp: k.whatsapp, Correo: k.correo, Web: k.web, Instagram: k.instagram }).filter(([, v]) => v && String(v).trim())
      // la fecha ya la dice el letrero; esta es para quien usa lector de pantalla
      const dicho = cita?.inicio && !cita.por_mensaje ? plantilla(T.cita, { fecha: fecha(cita.inicio, 'larga'), hora: fecha(cita.inicio, 'hora') }) : ''
      const quienes = quienesVan(E).map((x) => x.nombre).filter(Boolean)
      el.innerHTML = `
        <div class="tv cine s0-intro cl-escena" aria-hidden="true"></div>
        <div class="cl-velo"></div>
        <i class="cl-ancla" data-dot></i>
        <div class="scene-inner s9 s9--local">
          <div class="s9-text">
            <h2 class="t-display s9-h"><span class="ln">${words(nombre ? `${T.gracias},` : T.gracias)}</span>${nombre ? `<span class="ln">${words(esc(nombre))}</span>` : ''}</h2>
            ${dicho ? `<p class="s9-dicho">${esc(dicho)}</p>` : ''}
            ${cita?.por_mensaje ? `<p class="vc-cita">${esc(T.mensaje)}</p>` : ''}
            <p class="t-body s9-body">${esc(T.cuerpo)}</p>
            ${quienes.length && T.atendio ? `<p class="s9-quien"><span class="t-ceja">${esc(quienes.length > 1 ? T.atendieron : T.atendio)}</span><b>${esc(juntos(quienes))}</b></p>` : ''}
            <div class="s9-cols">
              ${contacto.length ? `<ul class="s9-contact selectable">${contacto.map(([a, v]) => `<li><span class="t-label">${a}</span><span class="s9-cv">${esc(v)}</span></li>`).join('')}</ul>` : ''}
            </div>
            <div class="s9-foot">${ringBtn(T.terminar, { act: 'salir' })}</div>
          </div>
        </div>`
      const reloj = { t: 0 }
      const ancla = $(el, '.cl-ancla')
      const suelo = () => $(el, '.s9-text').getBoundingClientRect().top - el.getBoundingClientRect().top
      const techo = () => (document.querySelector('.hud-top')?.getBoundingClientRect().bottom || 0) + 6
      const cortina = montaCortina($(el, '.cl-escena'), {
        giro: E.nicho.id,
        familia: E.nicho.familia,
        icono: E.nicho.icono,
        negocio: E.negocio,
        lineas: letreroDe(cita, T.letrero),
        reloj,
        reduced,
        ancla,
        mueve: (v) => !deck.busy && dot.set(v),
      })
      const encuadra = () => {
        el.style.setProperty('--suelo', suelo() + 'px')
        cortina.encuadra(suelo(), techo())
      }
      encuadra()
      // si tocan el dibujo, el letrero se mece
      on('.s9--local', (_, e) => e.target.closest('.s9-text > *') || cortina.empuja())
      const tl = linea()
      tl.to(reloj, { t: DURA, duration: DURA, ease: 'none' }, 0)
      rise(tl, $$(el, '.s9-h .wi'), 0.05, { stagger: 0.09, duration: 1.15 })
      fade(tl, [$(el, '.vc-cita'), $(el, '.s9-body'), $(el, '.s9-quien'), ...$$(el, '.s9-contact li'), $(el, '.s9-foot')].filter(Boolean), 0.6, { stagger: 0.08 })
      return {
        tl,
        anchor: () => ancla,
        resize() {
          encuadra()
          dot.snap(ancla)
        },
      }
    },
  })
