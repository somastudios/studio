import '../styles/main.css'
import '../styles/scenes.css'
import '../styles/visita.css'
import '../para/para.css'
import './propuesta.css'

import { deDia, diasPara, dinero, enlaceWhatsApp, esc, espera, fecha, plantilla } from '../app/util.js'
import { precioPlazo } from '../app/precios.js'
import { PROPUESTA as T } from '../content/para.js'
import { SOL } from '../content/soluciones.js'
import { $, comparte, dot, junto, paso, parrafo, pon, prueba, raiz, reduced, titulo } from '../para/hoja.js'
import { deAqui, esId, pide } from '../para/servidor.js'

// La propuesta por enlace: propuesta/#<id>. Lo que se platicó, por escrito, para que la lea con
// calma quien decide y la pueda compartir. Es la misma hoja que la página del dueño: su fachada
// arriba y un paso a la vez. Los precios viven en el servidor, no en el enlace, y solo se ven
// cuando ya se mandó; quien la preparó la puede ver antes, en su propio dispositivo.

const id = decodeURIComponent(location.hash.slice(1)).trim()
const GIROS = import.meta.glob(['../content/nichos/*.js', '!../content/nichos/index.js'])

function deEsteEquipo() {
  const q = deAqui.uno('propuestas', id)
  if (!q) return null
  const p = deAqui.uno('prospectos', q.prospecto_id)
  return { ...q, negocio: p?.negocio, nicho: p?.nicho, contacto: p?.contacto, soma: deAqui.contacto(), previa: !q.enviada }
}

/** La propuesta, o por qué no se pudo: 'no' (no existe) o 'falla' (no hubo respuesta). */
async function trae() {
  if (!esId(id)) return 'no'
  let falla = true
  for (const pausa of [0, 1200, 3500]) {
    if (pausa) await espera(pausa)
    try {
      const q = await pide('propuesta_ver', id)
      if (q) return q
      falla = false
    } catch {}
    const aqui = deEsteEquipo()
    if (aqui) return aqui
  }
  return falla ? 'falla' : 'no'
}

/** Las formas de pago que sí tienen precio: { id, t, n, d }. */
function formas(q) {
  const P = T.pago
  const plazo = (cual, meses) => {
    const x = precioPlazo(q, meses)
    return { id: cual, t: P[cual].t, n: plantilla(P[cual].n, { monto: dinero(x.total) }), d: x.ahorro ? plantilla(P[cual].d, { ahorro: dinero(x.ahorro) }) : P[cual].solo || P[cual].d }
  }
  const van = Number(q.precio_mensual) > 0 ? [plazo('mensual', 1), plazo('semestral', 6), plazo('anual', 12)] : []
  if (Number(q.precio_contado) > 0) van.push({ id: 'contado', t: P.contado.t, n: plantilla(P.contado.n, { monto: dinero(q.precio_contado) }), d: q.mantenimiento || P.contado.d })
  return van
}

const cierto = (d) => junto(fecha(d, 'completa'))
const partes = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n))

function textos(q) {
  const nombre = String(q.contacto || '').trim().split(/\s+/)[0]
  const datos = { negocio: q.negocio, nombre }
  const di = (s) => plantilla(s, datos)
  const dice = [paso('hola', titulo(di(nombre ? T.hola.t : T.hola.sinNombre), 1) + parrafo(di(T.hola.d)))]

  const incluye = (q.incluye || []).filter(Boolean)
  if (q.resumen) dice.push(paso('que', titulo(q.titulo || T.que) + parrafo(q.resumen), 'cerca'))
  // en vertical caben menos renglones: lo que sobra sale en otro paso
  const van = partes(incluye, innerWidth < innerHeight ? 5 : 7)
  van.forEach((l, i) => dice.push(paso(i ? `incluye${i}` : 'incluye', titulo(i ? T.incluye.mas : T.incluye.t) + `<ul class="pa-lista">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, 'cerca')))

  // probarlo: su sistema, si ya tiene dirección; si no, las muestras de lo que eligió
  const muestras = q.demo_url ? [] : (q.modulos || []).map((m) => SOL[m]).filter(Boolean).slice(0, 3)
  if (q.demo_url) dice.push(paso('prueba', titulo(T.prueba.suyo) + parrafo(T.prueba.suyoD) + `<div class="pa-acc"><a class="vd-v vd-v--pri pa-btn" target="_blank" rel="noopener" href="${esc(/^https?:/i.test(q.demo_url) ? q.demo_url : 'https://' + q.demo_url)}">${T.prueba.abrir}</a></div>`, 'cerca'))
  else if (muestras.length)
    dice.push(paso('prueba', titulo(T.prueba.t) + parrafo(muestras.length > 1 ? T.prueba.varias : T.prueba.una) + `<div class="pa-acc">${muestras.map((s) => `<button type="button" class="vd-v pa-btn" data-prueba="${esc(s.id)}">${esc(s.nombre)}</button>`).join('')}</div>`, 'cerca'))

  const ops = formas(q)
  const gratis = Number(q.prueba_dias) > 0 ? plantilla(T.pago.prueba, { dias: junto(`${q.prueba_dias} ${q.prueba_dias == 1 ? 'día' : 'días'}`) }) : ''
  dice.push(
    paso(
      'pago',
      titulo(T.pago.t) +
        (ops.length
          ? (gratis ? parrafo(gratis) : '') +
            `<div class="pr-ops" role="radiogroup" aria-label="${T.pago.t}">${ops.map((o) => `<button type="button" class="pr-op" role="radio" aria-checked="false" data-op="${o.id}"><i class="pr-aro"></i><span>${esc(o.t)}</span><b>${esc(junto(o.n))}</b></button>`).join('')}</div><p class="pa-n pr-detalle" aria-live="polite">${T.pago.elija}</p>`
          : parrafo(T.pago.sinPrecio)),
      'lejos',
    ),
  )

  const tel = String(q.soma?.whatsapp || '').replace(/\D/g, '')
  const vence = q.vigencia && diasPara(deDia(q.vigencia))
  const acepto = q.estado === 'aceptada'
  dice.push(
    paso(
      'cita',
      titulo(acepto ? T.cita.aceptadaT : T.cita.t) +
        `<p class="pr-elegido" hidden><i class="pr-aro"></i><span></span></p>` +
        parrafo(acepto ? T.cita.aceptada : tel ? T.cita.d : T.cita.chat) +
        `<div class="pa-acc">${tel ? (acepto ? '' : `<a class="vd-v vd-v--pri pa-btn" target="_blank" rel="noopener" data-si>${T.cita.si}</a>`) + `<a class="vd-v pa-btn" target="_blank" rel="noopener" href="${esc(enlaceWhatsApp(tel, di(T.cita.msjDuda)))}">${T.cita.duda}</a>` : ''}<button type="button" class="${tel ? 'pr-otro' : 'vd-v pa-btn'}" data-comparte>${T.cita.compartir}</button></div>` +
        (vence != null && vence !== '' && !acepto ? `<p class="pa-n">${plantilla(vence < 0 ? T.cita.vencio : T.cita.vigente, { fecha: cierto(q.vigencia) })}</p>` : ''),
      'decide',
    ),
  )
  return { html: dice.join(''), ops, tel, nombre, di }
}

/** Una pantalla con una sola cosa que decir, sin la calle. */
function aviso(t, { otra = false } = {}) {
  raiz.innerHTML = `<p class="pa-marca"><i class="pa-aro"><b class="pr-fijo"></b></i>Soma</p><main class="pr-solo">${titulo(t.t, 1)}${parrafo(t.d)}${otra ? `<div class="pa-acc"><button type="button" class="vd-v vd-v--pri pa-btn" data-otra>${T.otra}</button></div>` : ''}</main>`
  $('[data-otra]')?.addEventListener('click', () => location.reload())
  raiz.classList.add('ya')
}

async function empieza() {
  // si tarda, se dice; si no, ni se nota
  const lento = setTimeout(() => aviso(T.abriendo), 1400)
  const q = await trae()
  clearTimeout(lento)
  if (typeof q === 'string') return aviso(T[q], { otra: true })

  const nicho = (await GIROS[`../content/nichos/${q.nicho}.js`]?.().catch(() => null))?.default
  const t = textos(q)
  document.title = `Propuesta para ${q.negocio} · Soma`
  raiz.classList.remove('ya')
  const { escena } = await pon({
    pasos: t.html,
    sigue: T.sigue,
    // el dibujo cede: aquí hay más que leer
    minimo: 0.32,
    escena: {
      giro: nicho?.id || 'otro',
      familia: nicho?.familia || 'otro',
      icono: nicho?.icono || '',
      negocio: q.negocio || 'Su negocio',
      letreroHola: [T.para, t.nombre || 'usted'],
      letreroCita: ['Hasta', 'pronto'],
      otros: [],
      // el punto se queda junto a lo que eligió
      sitio: () => $(`.pa-paso[data-paso="${raiz.dataset.paso}"] .pr-puesto .pr-aro`),
    },
  })
  if (q.previa) raiz.insertAdjacentHTML('beforeend', `<p class="pr-previa">${T.previa}</p>`)

  /** Marca cómo quiere pagarlo: el punto brinca a esa opción y el mensaje ya sale con ella. */
  function elige(cual, { calla = false } = {}) {
    const o = t.ops.find((x) => x.id === cual)
    for (const b of raiz.querySelectorAll('.pr-op')) {
      const es = b.dataset.op === cual
      b.classList.toggle('pr-puesto', es)
      b.setAttribute('aria-checked', es)
    }
    const si = $('[data-si]')
    if (si) si.href = enlaceWhatsApp(t.tel, plantilla(T.cita.msjSi, { negocio: q.negocio, forma: o ? T.cita.formas[o.id] : '' }))
    if (!o) return
    $('.pr-detalle').textContent = o.d
    const e = $('.pr-elegido')
    e.hidden = false
    e.classList.add('pr-puesto')
    e.querySelector('span').textContent = `${o.t}, ${junto(o.n)}`
    if (calla) return
    const aro = $('.pr-op.pr-puesto .pr-aro')
    if (reduced) return dot.snap(aro)
    dot.to(aro, { duration: 0.5, ease: 'back.out(1.5)' })
    escena.festeja()
  }
  elige(q.modalidad, { calla: true })
  raiz.addEventListener('click', (e) => {
    const op = e.target.closest('[data-op]')
    if (op) return elige(op.dataset.op)
    const m = e.target.closest('[data-prueba]')
    if (m) return prueba(SOL[m.dataset.prueba], { negocio: q.negocio, giro: q.nicho }, m)
    const c = e.target.closest('[data-comparte]')
    if (c) return comparte(c, document.title)
    if (e.target.closest('[data-si]')) escena.festeja()
  })
  // con las flechas del teclado se recorren las opciones, como en cualquier lista de opciones
  $('.pr-ops')?.addEventListener('keydown', (e) => {
    const va = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!va) return
    e.preventDefault()
    e.stopPropagation()
    const l = [...raiz.querySelectorAll('.pr-op')]
    const b = l[(l.indexOf(document.activeElement) + va + l.length) % l.length]
    b.focus()
    elige(b.dataset.op)
  })
}

empieza()
