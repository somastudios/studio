import '../styles/main.css'
import '../styles/scenes.css'
import '../styles/visita.css'
import './para.css'

import gsap from 'gsap'
import { createDot } from '../core/dot.js'
import { ringBtn } from '../icons/icons.js'
import { copiar, diasPara, esc, plantilla } from '../app/util.js'
import { PARA as T } from '../content/para.js'
import { V1 } from '../content/visita.js'
import { SOL } from '../content/soluciones.js'
import { txt, vocab } from '../content/base.js'
import { LOCALES } from '../visita1/local-registro.js'
import { letreroDe } from '../visita1/cortina.js'
import { clave, desarma } from './enlace.js'
import { montaEscenario } from './escenario.js'
import { CARGA } from './locales.js'

// La página del dueño: la que se le manda por WhatsApp después de la visita. Va aparte de la app
// para que abra en un momento con datos del celular: solo trae el giro que toca. Todo lo que dice
// viene en el enlace (enlace.js). Nunca suena y no guarda nada.
//
// Arriba (o a un lado) está el escenario; abajo, el texto, un paso a la vez. Al deslizar, el
// escenario va detrás del texto.

const raiz = document.getElementById('para')
const dot = createDot(document.getElementById('dot'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (s) => raiz.querySelector(s)
const datos = desarma(location.hash)
// abrir otro enlace en la misma pestaña solo cambia lo que va después del #
addEventListener('hashchange', () => location.reload())

const GIROS = import.meta.glob(['../content/nichos/*.js', '!../content/nichos/index.js'])
const idDe = (ruta) => ruta.split('/').pop().slice(0, -3)

function armazon(pasos) {
  raiz.innerHTML = `
    <div class="pa-escena" aria-hidden="true">
      <div class="pa-calle"><div class="tv cine s0-intro cl-escena"></div></div>
      <div class="pa-dentro"><div class="vk-local"></div></div>
      <div class="cl-velo"></div>
      <i class="cl-ancla"></i><i class="pa-nudo"></i>
    </div>
    <main class="pa-texto" tabindex="0">${pasos}</main>
    <p class="pa-marca"><i class="pa-aro"><b></b></i>Soma</p>
    ${ringBtn(' ', { dir: 'down', cls: 'pa-sigue' })}`
  // el punto se mete en este botón cuando hay algo que soltar
  $('.pa-sigue .rbtn-ring').insertAdjacentHTML('beforeend', '<i class="pa-punto"></i>')
}

const paso = (id, dentro) => `<section class="pa-paso" data-paso="${id}">${dentro}</section>`
const titulo = (t, n = 2) => `<h${n} class="pa-t">${esc(t)}</h${n}>`
const parrafo = (t) => `<p class="pa-p">${esc(t)}</p>`
/** Para que un renglón no se parta entre «jueves» y «24». */
const junto = (t) => t.replace(/ /g, '\u00a0')

/** Lo que dice cada paso. Los que no aplican (nada más que contar, sin solución…) no salen. */
function textos(d, nicho) {
  const v = vocab(nicho)
  const p = d.problema && nicho.problemas.find((x) => clave(x.id, 3) === d.problema)
  const ruta = p && (p.rutas.find((r) => clave(r.sol, 3) === d.solucion) || p.rutas[0])
  const sol = ruta && SOL[ruta.sol]
  const otros = d.otros.map((c) => nicho.problemas.find((x) => clave(x.id, 3) === c)).filter(Boolean)
  const datos = { negocio: d.negocio, quienes: d.quienes, nombre: d.contacto }
  const di = (s) => plantilla(s, datos)
  // si la cita ya pasó, el letrero no puede seguir diciendo que volvemos
  const cita = d.cita?.inicio && diasPara(d.cita.inicio) < 0 ? null : d.cita
  const letrero = letreroDe(cita, V1.cierre.letrero)
  const hayFecha = !!cita?.inicio
  const tituloProblema = p ? txt(p.titulo, v) : d.titulo
  const dice = [
    paso('hola', titulo(di(d.contacto ? T.hola.t : T.hola.sinNombre), 1) + parrafo(di(/ y |,/.test(d.quienes) ? T.hola.varios : T.hola.uno))),
  ]
  if (tituloProblema) {
    dice.push(paso('pesa', `<p class="t-ceja">${otros.length ? T.pesa.k : T.pesa.solo}</p>` + titulo(tituloProblema) + (p?.senal ? parrafo(txt(p.senal, v)) : '')))
    dice.push(
      paso(
        'resuelto',
        `<p class="t-ceja">${T.resuelto.k}</p>` +
          (sol
            ? titulo(sol.nombre) + parrafo(txt(ruta.para, v)) + `<div class="pa-acc"><button type="button" class="vd-v vd-v--pri pa-btn" data-prueba>${T.resuelto.prueba}</button></div><p class="pa-n">${T.resuelto.nota}</p>`
            : titulo(T.resuelto.medida) + parrafo(di(T.resuelto.medidaD))),
      ),
    )
  }
  if (otros.length) dice.push(paso('todo', titulo(T.todo.t) + `<ul class="pa-lista">${otros.map((o) => `<li>${esc(txt(o.titulo, v))}</li>`).join('')}</ul>` + parrafo(T.todo.d)))
  dice.push(
    paso(
      'cita',
      titulo(hayFecha ? `${letrero[0]} ${junto(letrero[1])} ${junto(letrero[2])}` : cita ? T.cita.mensajeT : T.cita.nadaT) +
        parrafo(hayFecha ? T.cita.fecha : cita ? T.cita.mensaje : T.cita.nada) +
        `<div class="pa-acc">${hayFecha ? `<a class="vd-v vd-v--pri pa-btn" data-calendario href="${esc(calendario(d, cita))}" ${conArchivo ? 'download="soma.ics"' : 'target="_blank" rel="noopener"'}>${T.cita.calendario}</a>` : ''}<button type="button" class="vd-v pa-btn" data-comparte>${T.cita.compartir}</button></div>`,
    ),
  )
  return { html: dice.join(''), letrero, problema: p?.id || null, otros: otros.map((o) => o.id), sol }
}

// ── La fecha, a su calendario ──
// En iPhone, un archivo de evento, que abre su calendario (solo Safari lo entiende); en lo demás,
// Google Calendar. Sin zona en los dos: «10 am» son las 10 am de donde está el negocio.
const esIphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
const conArchivo = esIphone && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent)
function calendario(d, cita) {
  const dos = (n) => String(n).padStart(2, '0')
  const local = (x) => `${x.getFullYear()}${dos(x.getMonth() + 1)}${dos(x.getDate())}T${dos(x.getHours())}${dos(x.getMinutes())}00`
  const a = local(cita.inicio)
  const b = local(new Date(cita.inicio.getTime() + 45 * 6e4))
  const detalle = plantilla(T.cita.detalle, { negocio: d.negocio })
  if (!conArchivo) return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: T.cita.evento, dates: `${a}/${b}`, details: detalle, location: d.negocio })
  const limpio = (s) => s.replace(/[\\;,]/g, (c) => '\\' + c)
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Soma//ES', 'BEGIN:VEVENT', `UID:${a}-${clave(d.negocio, 5)}@soma`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${a}`, `DTEND:${b}`, `SUMMARY:${limpio(T.cita.evento)}`, `DESCRIPTION:${limpio(detalle)}`, `LOCATION:${limpio(d.negocio)}`, 'END:VEVENT', 'END:VCALENDAR']
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics.join('\r\n'))
}

// ── La muestra del sistema, encima de la página. La app entera se baja hasta que la pide ──
function prueba(sol, d, giro) {
  const capa = document.createElement('div')
  capa.className = 'pa-demo'
  capa.dataset.theme = 'ink'
  capa.setAttribute('role', 'dialog')
  capa.setAttribute('aria-modal', 'true')
  capa.setAttribute('aria-label', sol.nombre)
  const q = new URLSearchParams({ n: giro, b: d.negocio })
  capa.innerHTML = `
    <div class="pa-demo-cab"><button type="button" class="vd-v pa-btn" data-cierra>${T.resuelto.volver}</button><span>${esc(sol.nombre)}</span></div>
    <div class="pa-demo-zona"><p><i class="pa-espera"></i>${T.resuelto.abriendo}</p><iframe title="${esc(sol.nombre)}" src="../#/demo/${sol.demo.modulo}/${sol.demo.vista}?${esc(q)}"></iframe></div>`
  document.body.append(capa)
  document.body.classList.add('pa-tapado') // la animación de atrás descansa
  capa.querySelector('iframe').addEventListener('load', () => capa.classList.add('lista'))
  const boton = capa.querySelector('[data-cierra]')
  boton.focus()
  history.pushState({ demo: true }, '') // el botón de atrás del teléfono cierra la muestra, no la página
  const cierra = () => {
    removeEventListener('popstate', cierra)
    removeEventListener('keydown', tecla)
    document.body.classList.remove('pa-tapado')
    capa.remove()
    $('[data-prueba]')?.focus({ preventScroll: true })
  }
  const vuelve = () => {
    cierra()
    if (history.state?.demo) history.back()
  }
  const tecla = (e) => e.key === 'Escape' && vuelve()
  addEventListener('popstate', cierra)
  addEventListener('keydown', tecla)
  boton.addEventListener('click', vuelve)
}

/** El teléfono pregunta a quién mandárselo; donde no se puede, se copia. */
async function comparte(b, d) {
  const url = location.href
  if (navigator.share) return navigator.share({ title: d.negocio, url }).catch(() => {})
  if (await copiar(url)) {
    const antes = b.textContent
    b.textContent = T.cita.copiado
    setTimeout(() => (b.textContent = antes), 2200)
  }
}

async function empieza() {
  const roto = () => ({ ...T.roto })
  const ruta = datos && Object.keys(GIROS).find((r) => clave(idDe(r), 2) === datos.giro)
  const giro = ruta ? idDe(ruta) : null
  const carga = giro && (CARGA[giro] || CARGA.general)().catch(() => null)
  const nicho = ruta ? (await GIROS[ruta]().catch(() => null))?.default : null
  const bien = !!nicho
  const t = bien ? textos(datos, nicho) : null
  armazon(bien ? t.html : paso('hola', titulo(roto().t, 1) + parrafo(roto().d)))
  if (bien) document.title = `${datos.negocio} · Soma`

  const texto = $('.pa-texto')
  const boton = $('.pa-sigue')
  const quien = datos?.contacto || 'usted'
  const escena = montaEscenario(raiz, {
    dot,
    marca: $('.pa-aro b'),
    punto: $('.pa-punto'),
    giro: giro || 'otro',
    familia: nicho?.familia || 'otro',
    icono: nicho?.icono || '',
    negocio: datos?.negocio || 'Su negocio',
    letreroHola: [T.para, quien],
    letreroCita: t?.letrero || ['Hasta', 'pronto'],
    problema: t?.problema,
    otros: t?.otros || [],
    tableta: !!datos?.tableta,
    reduced,
  })

  // ── Dónde acaba el dibujo y empieza el texto ──
  const secciones = [...raiz.querySelectorAll('.pa-paso')]
  let suelo = 0
  function acomoda() {
    const vertical = innerWidth < innerHeight
    // el texto más largo manda: el dibujo se queda con lo demás, entre dos quintos y poco más de la mitad
    raiz.style.setProperty('--suelo', '0px')
    const alto = Math.max(...secciones.map((s) => s.lastElementChild.getBoundingClientRect().bottom - s.firstElementChild.getBoundingClientRect().top))
    suelo = vertical ? Math.round(Math.max(innerHeight * 0.4, Math.min(innerHeight * 0.54, innerHeight - alto - 112))) : 0
    raiz.style.setProperty('--suelo', `${suelo}px`)
    escena.encuadra(suelo, $('.pa-marca').getBoundingClientRect().bottom + 4)
  }
  // con cuál va: el que ya pasó de la mitad
  const cual = () => {
    const y = texto.scrollTop + (innerHeight - suelo) * 0.45
    return secciones.findLast((s) => s.offsetTop - suelo <= y) || secciones[0]
  }
  let destino = null // a dónde va por un toque: la escena se adelanta y no espera a que llegue el texto
  let pendiente = 0
  function muestra(s) {
    const id = s.dataset.paso
    if (id === escena.paso) return
    escena.ve(id)
    raiz.dataset.paso = id
    const sigue = secciones[secciones.indexOf(s) + 1]
    boton.classList.toggle('no', !sigue)
    boton.disabled = !sigue
    if (sigue) boton.querySelector('.rbtn-label').textContent = T.sigue[id]
  }
  function mira() {
    pendiente = 0
    const s = cual()
    if (destino && s !== destino) return
    destino = null
    muestra(s)
  }
  function sigue() {
    const s = secciones[secciones.indexOf(destino || cual()) + 1]
    if (!s) return
    destino = s
    muestra(s)
    texto.scrollTo({ top: s.offsetTop - suelo, behavior: reduced ? 'auto' : 'smooth' })
  }
  // si agarra el texto con el dedo o la rueda, manda el texto
  for (const e of ['touchstart', 'wheel', 'keydown']) texto.addEventListener(e, () => (destino = null), { passive: true })
  texto.addEventListener('scroll', () => (pendiente ||= requestAnimationFrame(mira)), { passive: true })
  boton.addEventListener('click', sigue)
  texto.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return
    // un toque en el dibujo: suelta el nudo o empuja el letrero
    if (innerWidth < innerHeight ? e.clientY > suelo : e.clientX < innerWidth * 0.46) return
    if (escena.paso === 'pesa') sigue()
    else escena.toca()
  })
  $('[data-prueba]')?.addEventListener('click', () => prueba(t.sol, datos, giro))
  $('[data-comparte]')?.addEventListener('click', (e) => comparte(e.currentTarget, datos))

  let espera = 0
  addEventListener('resize', () => {
    clearTimeout(espera)
    espera = setTimeout(() => {
      const s = cual()
      acomoda()
      texto.scrollTo({ top: s.offsetTop - suelo, behavior: 'auto' })
    }, 60)
  })

  await document.fonts?.load?.('800 20px Archivo').catch(() => {})
  acomoda()
  texto.focus({ preventScroll: true })
  mira()
  if (!reduced) gsap.fromTo([...secciones[0].children], { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.09, delay: 0.25 })
  raiz.classList.add('ya')

  // el local de su giro llega después: mientras, ya se ve su fachada
  const local = t?.problema && (await carga)
  if (local) {
    LOCALES[giro] = local
    escena.conLocal()
  }
}

empieza()
