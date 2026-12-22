import gsap from 'gsap'
import { $, $$ } from '../core/fx.js'
import { store } from '../data/store.js'
import { V1 } from '../content/visita.js'
import { esc, fecha, dia, sumaDias, telBonito, plantilla } from '../app/util.js'
import { escena, tx, linea } from './base.js'
import { montaAzotea } from './azotea.js'
import { sonido } from '../core/sonido.js'

// «El siguiente paso»: apartar la demostración, una pregunta a la vez. Primero quién decide (si
// es otra persona, el día se le pregunta pensando en ella), luego el día, la hora y con quién
// quedamos. Atrás, la azotea de su negocio (azotea.js) lleva la cuenta: alguien se sienta en la
// silla de director, las hojas del calendario vuelan, el cielo pasa los días y la mano escribe el
// nombre. La cámara se queda en lo que se está preguntando y al final se abre para ver todo junto.

const HORAS = [9, 10, 11, 12, 13, 16, 17, 18, 19]
const horaTexto = (h) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? 'a. m.' : 'p. m.'}`
const MIRA = { quien: 'sil', dia: 'cal', hora: 'rel', contacto: 'tar', listo: 'junto' }

/** La fecha de la segunda visita, si ya se apartó. */
export const citaDe = (E) => store.lista('citas', (c) => c.prospecto_id === E.prospecto.id && c.tipo === 'visita2' && c.estado !== 'cancelada').sort((a, b) => (b.creado > a.creado ? 1 : -1))[0] || null

export const agenda = (E) =>
  escena({
    id: 'agenda',
    theme: 'ink',
    title: V1.agenda.nav,
    pinta(el, { on, dot, deck, reduced }) {
      const T = V1.agenda
      let previa = citaDe(E)
      const dias = Array.from({ length: 7 }, (_, k) => sumaDias(new Date(), k + 1)) // una semana: menos que elegir
      let selDia = previa?.inicio && !previa.por_mensaje ? dia(previa.inicio) : null
      let selHora = previa?.inicio && !previa.por_mensaje ? new Date(previa.inicio).getHours() : null
      let porMensaje = !!previa?.por_mensaje
      const decisor = { decide: '', nombre: '', ...(E.datos.decisor || {}) }
      const contacto = { contacto: E.prospecto.contacto || '', puesto: E.prospecto.puesto || '', telefono: E.prospecto.telefono ? telBonito(E.prospecto.telefono) : '' }
      let cambio = null
      let aviso = ''

      const pasos = () => ['quien', 'dia', ...(porMensaje ? [] : ['hora']), 'contacto', ...(previa ? ['listo'] : [])]
      let paso = previa ? 'listo' : 'quien'
      const en = () => Math.max(0, pasos().indexOf(paso))
      const quienDecide = () => decisor.nombre.trim() || 'quien decide'
      const ocupadas = (d) => new Set(store.lista('citas', (c) => c.inicio && c.estado !== 'cancelada' && c.id !== previa?.id && dia(c.inicio) === d).map((c) => new Date(c.inicio).getHours()))
      const inicio = () => (porMensaje || !selDia || selHora == null ? null : new Date(`${selDia}T${String(selHora).padStart(2, '0')}:00:00`).toISOString())
      const quedamos = () => (porMensaje ? T.listoMsg : plantilla(decisor.decide === 'no' ? T.listoCon : T.listo, { fecha: fecha(inicio(), 'larga'), hora: fecha(inicio(), 'hora'), quien: quienDecide() }))

      const puntos = () => {
        const p = pasos().filter((x) => x !== 'listo')
        return `<ol class="vk-puntos" aria-hidden="true">${p.map((_, i) => `<li data-r="${paso === 'listo' || i < en() ? 'si' : ''}"></li>`).join('')}</ol>`
      }
      const cabeza = (t, d) => `
        ${puntos()}
        <p class="t-ceja vk-k"><i class="vk-a"></i><span>${esc(T.titulo.join(' '))}</span></p>
        <h2 class="vk-t">${esc(t)}</h2>
        ${d ? `<p class="vk-s">${esc(d)}</p>` : ''}`
      const boton = (attrs, t, cls = '') => `<button type="button" class="vd-v vd-v--g ${cls}" ${attrs}>${esc(t)}</button>`
      const campo = (n, ph, mas = '') => `<input class="v-in" name="${n}" autocomplete="off" placeholder="${esc(ph)}" aria-label="${esc(ph)}" ${mas}/>`

      function cuerpo() {
        if (paso === 'quien')
          return `
            ${cabeza(plantilla(T.decide, { negocio: E.negocio }), T.intro)}
            <div class="vk-sn" role="radiogroup" aria-label="${tx(T.decide, { negocio: E.negocio })}">
              ${boton(`role="radio" data-decide="si" aria-pressed="${decisor.decide === 'si'}" aria-checked="${decisor.decide === 'si'}"`, T.decideSi)}
              ${boton(`role="radio" data-decide="no" aria-pressed="${decisor.decide === 'no'}" aria-checked="${decisor.decide === 'no'}"`, T.decideNo)}
            </div>
            <form class="vg-form vg-decisor" ${decisor.decide === 'no' ? '' : 'hidden'} novalidate>
              ${campo('decisor', T.decisorPh, `value="${esc(decisor.nombre)}"`)}
              <button type="submit" class="vd-v vd-v--pri">${esc(T.seguir)}</button>
              <p class="vg-nota">${esc(T.decisorNota)}</p>
            </form>`
        if (paso === 'dia')
          return `
            ${cabeza(decisor.decide === 'no' ? plantilla(T.diaDecisor, { quien: quienDecide() }) : T.dia, aviso)}
            <div class="vg-dias" role="radiogroup" aria-label="${esc(T.dia)}">
              ${dias.map((d) => `<button type="button" class="vg-dia" role="radio" data-dia="${dia(d)}" aria-pressed="${selDia === dia(d)}" aria-checked="${selDia === dia(d)}"><span>${esc(fecha(d, 'media').split(' ')[0].replace('.', ''))}</span><b class="t-display">${d.getDate()}</b></button>`).join('')}
              <button type="button" class="vg-dia vg-msj" role="radio" data-mensaje aria-pressed="${porMensaje}" aria-checked="${porMensaje}"><span>${esc(T.mensaje)}</span></button>
            </div>`
        if (paso === 'hora') {
          const oc = selDia ? ocupadas(selDia) : new Set()
          return `
            ${cabeza(T.hora, selDia ? mayus(fecha(new Date(`${selDia}T12:00:00`), 'larga')) : '')}
            <div class="vg-horas" role="radiogroup" aria-label="${esc(T.hora)}">
              ${HORAS.map((h) => `<button type="button" class="vd-v" role="radio" data-hora="${h}" aria-pressed="${selHora === h}" aria-checked="${selHora === h}" ${oc.has(h) ? 'disabled' : ''}>${horaTexto(h)}</button>`).join('')}
            </div>`
        }
        if (paso === 'contacto')
          return `
            ${cabeza(T.quien, '')}
            <form class="vg-form vg-contacto" novalidate>
              ${campo('contacto', T.nombre, `value="${esc(contacto.contacto)}"`)}
              ${campo('puesto', T.puesto, `value="${esc(contacto.puesto)}"`)}
              ${campo('telefono', T.tel, `inputmode="tel" value="${esc(contacto.telefono)}"`)}
              <button type="submit" class="vd-v vd-v--g vd-v--pri" data-agendar>${esc(porMensaje ? T.guardar : T.agendar)}</button>
            </form>`
        return `
          ${cabeza(quedamos(), '')}
          <ol class="vg-sigue">${T.sigue.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
          <button type="button" class="vk-liga" data-cambiar>${esc(T.cambiar)}</button>`
      }

      el.innerHTML = `
        <div class="vg-tv" aria-hidden="true"><div class="tv cine s0-intro az"></div><div class="cl-velo"></div></div>
        <div class="scene-inner vk vk--medio">
          <div class="vk-zona"></div>
          <i class="vk-a0"></i>
        </div>`
      const zona = $(el, '.vk-zona')
      const digitos = (v) => v.replace(/\D/g, '').length
      const vivo = montaAzotea(
        $(el, '.az'),
        {
          hoy: dia(new Date()),
          dia: selDia,
          hora: selHora,
          mensaje: porMensaje,
          nombre: contacto.contacto,
          puesto: contacto.puesto,
          tel: digitos(contacto.telefono),
          decide: decisor.decide,
          decisor: decisor.nombre,
          hecho: !!previa,
        },
        { reduced },
      )
      $(el, '.az')._vivo = vivo
      /** En vertical el dibujo va arriba del texto: hay que decirle dónde empieza. */
      const encuadra = (seco) => {
        const suelo = zona.getBoundingClientRect().top - el.getBoundingClientRect().top
        el.style.setProperty('--suelo', suelo + 'px')
        vivo.encuadra(suelo, (document.querySelector('.hud-top')?.getBoundingClientRect().bottom || 0) + 6, seco)
      }

      const ancla = () => $(el, '.vk-a') || $(el, '.vk-a0')
      const guardaDecisor = () => {
        E.datos.decisor = { decide: decisor.decide, nombre: decisor.nombre.trim() }
        E.guardaDatos()
      }

      /** Lo que hay que conectar cada vez que cambia la pregunta. */
      function enlaza() {
        const deci = $(el, '[name="decisor"]')
        deci?.addEventListener('input', (e) => {
          decisor.nombre = e.target.value
          guardaDecisor()
          vivo.pon('decisor', decisor.nombre)
        })
        for (const [n, campoVivo, mide] of [['contacto', 'nombre', String], ['puesto', 'puesto', String], ['telefono', 'tel', digitos]])
          $(el, `[name="${n}"]`)?.addEventListener('input', (e) => {
            contacto[n] = e.target.value
            vivo.pon(campoVivo, mide(e.target.value))
          })
        $(el, '.vg-form')?.addEventListener('submit', (e) => {
          e.preventDefault()
          if (paso === 'quien') sigue()
          else guardar()
        })
      }

      function pinta(sentido = 0) {
        cambio?.kill()
        const entra = () => {
          zona.innerHTML = cuerpo()
          aviso = ''
          gsap.set(zona, { x: 0 })
          vivo.mira(MIRA[paso])
          encuadra(false)
          if (!deck.busy) dot.to(ancla(), { duration: 0.55, ease: 'expo.out' })
          enlaza()
        }
        if (!sentido) return entra()
        cambio = gsap
          .timeline()
          .to(zona, { autoAlpha: 0, x: -18 * sentido, duration: 0.14, ease: 'power2.out' })
          .call(entra)
          .fromTo(zona, { autoAlpha: 0, x: 26 * sentido }, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'expo.out' })
      }
      function ir(cual) {
        if (deck.busy || !cual || cual === paso) return false
        const de = en()
        paso = cual
        pinta(Math.sign(en() - de) || 1)
        return true
      }
      const sigue = () => ir(pasos()[en() + 1])
      let espera = 0
      /** Al contestar se alcanza a ver qué hizo el dibujo y entra lo que sigue. */
      const luego = (ms) => {
        clearTimeout(espera)
        const desde = paso
        espera = setTimeout(() => paso === desde && sigue(), ms)
      }
      const marca = (sel, b) =>
        $$(el, sel).forEach((x) => {
          x.setAttribute('aria-pressed', String(x === b))
          x.setAttribute('aria-checked', String(x === b))
        })

      function guardar() {
        E.ponProspecto({ contacto: contacto.contacto.trim() || null, puesto: contacto.puesto.trim() || null, telefono: contacto.telefono.replace(/\D/g, '') || null })
        if (!porMensaje && !inicio()) {
          // falta el día o la hora: se regresa ahí, en vez de solo decirlo
          aviso = T.falta
          return ir(selDia ? 'hora' : 'dia')
        }
        previa = store.guardar('citas', { ...(previa ? { id: previa.id } : {}), prospecto_id: E.prospecto.id, tipo: 'visita2', inicio: inicio(), minutos: 45, lugar: E.negocio, estado: 'pendiente', por_mensaje: porMensaje, quien: E.visita.presentadores || [] })
        vivo.listo()
        sonido.toca('sello', { en: 0.12 }) // cuando el sello pega en el calendario
        dot.pulse(1.3)
        ir('listo')
      }

      on('[data-decide]', (b) => {
        decisor.decide = b.dataset.decide
        marca('[data-decide]', b)
        guardaDecisor()
        vivo.pon('decide', decisor.decide)
        sonido.toca('aro', { vol: 0.8 })
        dot.pulse(1.2)
        const f = $(el, '.vg-decisor')
        f.hidden = decisor.decide !== 'no'
        // con el campo nuevo el texto crece: el dibujo y el punto se acomodan
        encuadra(false)
        dot.to(ancla(), { duration: 0.5, ease: 'expo.out' })
        if (decisor.decide === 'no') {
          gsap.fromTo(f, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'expo.out' })
          $(el, '[name="decisor"]').focus({ preventScroll: true })
        } else luego(720)
      })
      on('[data-dia]', (b) => {
        selDia = b.dataset.dia
        porMensaje = false
        if (selHora != null && ocupadas(selDia).has(selHora)) selHora = null
        marca('.vg-dia', b)
        vivo.pon('mensaje', false)
        vivo.pon('hora', selHora)
        vivo.pon('dia', selDia)
        sonido.toca('aro', { vol: 0.8, tono: 2 }) // cada respuesta, un escalón más arriba
        if (!reduced) vivo.hojas.forEach((seg, i) => sonido.toca('toque', { en: seg, vol: 0.7, tono: i % 2 ? 2 : 0 }))
        luego(vivo.tarda)
      })
      on('[data-mensaje]', (b) => {
        porMensaje = true
        selDia = selHora = null
        marca('.vg-dia', b)
        vivo.pon('dia', null)
        vivo.pon('hora', null)
        vivo.pon('mensaje', true)
        luego(900)
      })
      on('[data-hora]', (b) => {
        selHora = +b.dataset.hora
        marca('[data-hora]', b)
        vivo.pon('hora', selHora)
        sonido.toca('aro', { vol: 0.8, tono: 4 })
        luego(1250)
      })
      on('[data-cambiar]', () => ir('dia'))

      zona.innerHTML = cuerpo()
      vivo.mira(MIRA[paso], true)
      encuadra(true)
      enlaza()
      const tl = linea()
      tl.fromTo(zona, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'expo.out' }, 0.1)
      tl.fromTo($(el, '.vg-tv'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.05)
      return {
        tl,
        anchor: ancla,
        next: () => sigue(),
        prev: () => paso !== 'listo' && ir(pasos()[en() - 1]),
        resize() {
          encuadra(true)
          dot.snap(ancla())
        },
        leave() {
          clearTimeout(espera)
          cambio?.kill()
        },
      }
    },
  })

const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1)
