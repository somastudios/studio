import '../styles/main.css'
import '../styles/visita.css'
import './recibo.css'

import gsap from 'gsap'
import { copiar, esc, enlaceWhatsApp, espera, fecha, plantilla } from '../app/util.js'
import { RECIBO as T } from '../content/recibo.js'
import { deAqui, esId, pide } from '../para/servidor.js'
import { ANCHO, folio, imagen, lienzo, lienzoSello, nombreArchivo, renglones, sitioSello } from './papel.js'

// La página del recibo: el enlace que le llega al cliente cuando paga, y a donde regresa al pagar
// con tarjeta. El papel sale de la impresora, el punto cae y deja el sello.
//
//   recibo/#<id del pago>   su recibo; si el pago sigue confirmándose, espera y sale solo
//   recibo/#gracias         volvió de pagar, sin saber cuál pago
//   recibo/#cancelado       se arrepintió a medio pago

const raiz = document.getElementById('recibo')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (s) => raiz.querySelector(s)
const cual = decodeURIComponent(location.hash.slice(1)).trim()
addEventListener('hashchange', () => location.reload())

raiz.innerHTML = `
  <p class="pa-marca rc-marca"><i class="pa-aro"></i>Soma</p>
  <main class="rc-hoja">
    <div class="rc-texto" aria-live="polite">
      <h1 class="rc-t"></h1>
      <p class="rc-p"></p>
      <div class="rc-acc"></div>
    </div>
    <div class="rc-maq">
      <div class="rc-tira"><div class="rc-papel"></div></div>
      <div class="rc-cuerpo"><i class="rc-luz"><b class="rc-punto"></b></i><i class="rc-boca"></i></div>
    </div>
  </main>`
const punto = $('.rc-punto')

let dicho = ''
/** Cambia el texto. Si ya dice eso, no parpadea. */
function dice(t, d, { boton = '' } = {}) {
  if (dicho === t + d + boton) return
  dicho = t + d + boton
  $('.rc-t').textContent = t
  $('.rc-p').textContent = d
  $('.rc-acc').innerHTML = boton
  if (!reduced) gsap.fromTo([$('.rc-t'), $('.rc-p'), $('.rc-acc')], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.06 })
}
const busca_ = (si) => raiz.classList.toggle('busca', si) // la luz de la impresora late mientras espera
const otraVez = `<button type="button" class="vd-v vd-v--pri pa-btn" data-otra>${T.otra}</button>`

/** El recibo de un pago que todavía no sube: solo lo ve quien lo registró, en su dispositivo. */
function deEsteEquipo(id) {
  const g = deAqui.uno('pagos', id)
  if (!g) return null
  const p = deAqui.uno('prospectos', g.prospecto_id)
  return { ...g, pagado: g.estado === 'confirmado', recibio: g.registrado_por, negocio: p?.negocio, contacto: p?.contacto, soma: deAqui.contacto() }
}

async function busca(id) {
  const inicio = Date.now()
  const lleva = () => (Date.now() - inicio) / 1000
  busca_(true)
  dice(T.buscando.t, T.buscando.d)
  for (;;) {
    let r
    let falla = false
    try {
      r = await pide('recibo_ver', id)
    } catch {
      falla = true
    }
    r ||= deEsteEquipo(id)
    if (r?.pagado) return imprime(r)
    if (r) {
      // Stripe ya cobró y el aviso viene en camino
      const t = lleva() > 180 ? T.tarda : T.confirmando
      dice(t.t, t.d)
      if (lleva() > 1500) return busca_(false)
      await espera(lleva() > 180 ? 12000 : 3000)
      continue
    }
    if (falla && !navigator.onLine) {
      dice(T.red.t, T.red.d)
      await new Promise((ok) => (addEventListener('online', ok, { once: true }), setTimeout(ok, 8000)))
      continue
    }
    // puede que quien lo mandó todavía no tenga señal: se le da un rato
    if (lleva() > (falla ? 45 : 20)) {
      busca_(false)
      const t = falla ? T.falla : T.no
      return dice(t.t, t.d, { boton: otraVez })
    }
    await espera(3500)
  }
}

async function imprime(r) {
  busca_(false)
  const nombre = String(r.contacto || '').trim().split(/\s+/)[0]
  document.title = `${T.papel.titulo} ${folio(r.id)} · Soma`
  const nitido = Math.min(3, devicePixelRatio || 1) * 2
  const { c, m } = await lienzo(r, ANCHO * nitido, { conSello: false })
  const papel = $('.rc-papel')
  papel.append(c)
  // lo mismo que dice el papel, para quien usa lector de pantalla
  papel.insertAdjacentHTML('beforeend', `<dl class="rc-lee"><dt>${T.papel.pago}</dt><dd>${esc(m.texto)}, ${esc(r.concepto || '')}</dd>${renglones(r).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`)
  const s = lienzoSello(r, nitido)
  s.className = 'rc-sello'
  const { x, y } = sitioSello(m)
  s.style.cssText = `left:${((x - 52) / ANCHO) * 100}%;top:${((y - 52) / m.alto) * 100}%;width:${(104 / ANCHO) * 100}%`
  papel.append(s)
  c.setAttribute('aria-hidden', 'true')
  raiz.style.setProperty('--razon', m.alto / ANCHO)
  raiz.classList.add('con-papel')

  const tel = String(r.soma?.whatsapp || '').replace(/\D/g, '')
  dice(
    nombre ? plantilla(T.listo.t, { nombre }) : T.listo.sinNombre,
    r.cubre_hasta ? plantilla(T.listo.cubre, { fecha: fecha(r.cubre_hasta, 'completa').replace(/ /g, '\u00a0') }) : T.listo.solo,
    {
      boton: `<button type="button" class="vd-v vd-v--pri pa-btn" data-guarda>${T.guardar}</button><button type="button" class="vd-v pa-btn" data-comparte>${T.compartir}</button>${
        tel ? `<a class="rc-duda" target="_blank" rel="noopener" href="${esc(enlaceWhatsApp(tel, plantilla(T.dudaMsj, { folio: folio(r.id) })))}">${T.duda}</a>` : ''
      }`,
    },
  )
  acciones(r)
  if (reduced) return
  sale(papel, s)
}

/** El papel sale a jalones, como de impresora; se corta; y el punto cae a dejar el sello. */
function sale(papel, s) {
  const maq = $('.rc-cuerpo')
  const tl = gsap.timeline({ delay: 0.35 })
  gsap.set(papel, { yPercent: -101 })
  gsap.set(s, { autoAlpha: 0 })
  // cada jalón es un renglón; de repente la impresora se detiene a pensar
  const jalones = [9, 6, 5, 11, 4, 4, 6, 5, 9, 5, 5, 6, 5, 5, 6, 5, 5]
  const total = jalones.reduce((a, b) => a + b, 0)
  let va = 0
  let en = 0
  jalones.forEach((j, i) => {
    va += j
    tl.to(papel, { yPercent: -101 + (101 * va) / total, duration: 0.052, ease: 'none' }, en)
    tl.to(maq, { y: i % 2 ? 0.7 : -0.5, duration: 0.026, ease: 'none', yoyo: true, repeat: 1 }, en)
    en += i === 3 || i === 8 ? 0.17 : 0.083
  })
  tl.to(maq, { y: 0, duration: 0.05 }, en)
  // el corte: cae tantito y se mece
  tl.to(papel, { y: 13, duration: 0.09, ease: 'power3.in' }, en + 0.12)
  tl.fromTo(papel, { rotation: 0 }, { keyframes: { rotation: [0, 1.5, -0.8, 0.35, 0] }, duration: 0.95, ease: 'sine.inOut' }, en + 0.18)
  // el punto brinca de su luz, cae y deja el sello
  const golpe = en + 1.05
  tl.add(() => {
    const a = punto.getBoundingClientRect()
    const b = s.getBoundingClientRect()
    const dx = b.left + b.width / 2 - (a.left + a.width / 2)
    const dy = b.top + b.height / 2 - (a.top + a.height / 2)
    gsap.timeline()
      .to(punto, { scaleY: 0.7, scaleX: 1.25, duration: 0.12, ease: 'power2.out' })
      .to(punto, { x: dx, duration: 0.5, ease: 'sine.inOut' }, 0.12)
      .to(punto, { y: Math.min(-70, dy * 0.2 - 70), scaleY: 1.2, scaleX: 0.9, duration: 0.22, ease: 'power2.out' }, 0.12)
      .to(punto, { y: dy, duration: 0.28, ease: 'power3.in' }, 0.34)
      .to(punto, { scale: 3.4, autoAlpha: 0, duration: 0.16, ease: 'power2.out' }, 0.62)
      .set(punto, { x: 0, y: 0, scale: 0, autoAlpha: 1 })
      .to(punto, { scale: 1, duration: 0.5, ease: 'back.out(2.4)' }, 1.05)
  }, golpe - 0.62)
  tl.set(s, { autoAlpha: 1 }, golpe)
  tl.fromTo(s, { scale: 1.42 }, { scale: 1, duration: 0.13, ease: 'power4.in' }, golpe)
  tl.fromTo(papel, { y: 13 }, { keyframes: { y: [13, 19, 11.5, 13] }, duration: 0.42, ease: 'power2.out' }, golpe + 0.11)
  tl.fromTo(papel, { rotation: 0 }, { keyframes: { rotation: [0, 0.9, -0.4, 0] }, duration: 0.6, ease: 'sine.out', immediateRender: false }, golpe + 0.11)
}

function acciones(r) {
  // la imagen se prepara desde ahora: al tocar el botón ya tiene que estar, o el teléfono no deja compartirla
  let archivo = null
  imagen(r).then((b) => b && (archivo = new File([b], nombreArchivo(r), { type: 'image/png' })))
  const conImagen = () => archivo && navigator.canShare?.({ files: [archivo] })
  const baja = () => {
    if (!archivo) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(archivo)
    a.download = archivo.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  // en iPhone una descarga se va a Archivos y nadie la encuentra: el menú de compartir sí la guarda en Fotos
  const esIphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
  $('[data-guarda]').addEventListener('click', () => (esIphone && conImagen() ? navigator.share({ files: [archivo] }).catch(() => {}) : baja()))
  $('[data-comparte]').addEventListener('click', async (e) => {
    const b = e.currentTarget
    if (conImagen()) return navigator.share({ files: [archivo] }).catch(() => {})
    if (navigator.share) return navigator.share({ title: document.title, url: location.href }).catch(() => {})
    if (!(await copiar(location.href))) return
    b.textContent = T.copiado
    setTimeout(() => (b.textContent = T.compartir), 2200)
  })
}

raiz.addEventListener('click', (e) => e.target.closest('[data-otra]') && busca(cual))

if (esId(cual)) busca(cual)
else {
  const t = cual === 'gracias' || cual === 'cancelado' ? T[cual] : T.no
  raiz.classList.add('sin')
  dice(t.t, t.d)
}
raiz.classList.add('ya')
