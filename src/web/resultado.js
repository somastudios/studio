// El resultado del diagnóstico. Lo que más pesa se arranca del ticket y se queda arriba; abajo se contesta igual que la portada: «ya hay»
// a mano y la solución en letra grande. De la orilla sale un celular con ese sistema andando y el nombre del negocio puesto.
// Es lo que en persona hace «Esto haríamos» (src/visita1/diagnostico.js), y a donde lleva todo lo demás de la página.
import { aJalones, papelito } from './anota.js'
import { AZUL, traeLetras } from './cinetica.js'
import { aMano } from './escribe.js'
import { CALMA } from './movimiento.js'
import { FUERA } from './servidor.js'
import { demo, seguro } from './ventana.js'

const $ = (s, e) => e.querySelector(s)
const LLEGA = 'cubic-bezier(.16,1,.3,1)'
const ANCHO = 390 // de lo que mide un celular: así se ve el sistema, aunque aquí salga en chiquito
export const REGRESA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>'

/** Con poca señal, con el ahorro de datos o en un teléfono muy modesto no se carga solo: sale su foto, y se abre al picarle. */
const poquito = () => {
  const c = navigator.connection
  return !!c?.saveData || /2g|3g/.test(c?.effectiveType || '') || (navigator.deviceMemory || 8) < 3
}

/** Cómo queda, en dos: la primera frase va arriba; en teléfono, lo que sigue sale debajo del celular. */
export const dos = (t) => { const i = t.search(/\. (?=[A-ZÁÉÍÓÚÑ¿¡])/); return i < 0 ? [t] : [t.slice(0, i + 1), t.slice(i + 2)] }

/** Lo que se escribió a mano puede ser largo: en el papelito va el principio. */
const corta = (t) => (t.length > 66 ? `${t.slice(0, 60).replace(/\s+\S*$/, '')}...` : t)

let fotos = null
/** La foto de cada sistema, de la pared con todos: qué pedazo del mosaico le toca. */
const traeFotos = (base) => (fotos ||= fetch(`${base}pantallas.json`).then((r) => r.json()).then((l) => Object.fromEntries(l.map((q, i) => [q.ruta, `${((i % 16) / 15) * 100}% ${(Math.floor(i / 16) / 3) * 100}%`]))).catch(() => ({})))
const MOSAICO = () => (matchMedia('(pointer: coarse)').matches ? 'pantallas-c.webp' : 'pantallas.webp')

/** Los renglones de la solución, del tamaño que los haga llenar el ancho sin pasar de tres. */
function talla(e, ancho, alto) {
  e.style.fontSize = '100px'
  const palabras = e.firstChild.textContent.split(' '), c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(e)
  c.font = `400 100px ${s.fontFamily}`
  if ('letterSpacing' in c) c.letterSpacing = s.letterSpacing
  const mide = (l) => c.measureText(l.join(' ')).width
  // de todas las formas de partirla en uno, dos o tres renglones, la que deje la letra más grande
  let mejor = { q: 0 }
  const prueba = (cortes) => {
    const l = [], f = [0, ...cortes, palabras.length]
    for (let i = 1; i < f.length; i++) l.push(palabras.slice(f[i - 1], f[i]))
    const q = Math.min(ancho / (Math.max(...l.map(mide)) + 26), alto / (l.length * 96))
    if (q > mejor.q + 0.001) mejor = { q, l }
  }
  prueba([])
  for (let i = 1; i < palabras.length; i++) {
    prueba([i])
    for (let j = i + 1; j < palabras.length; j++) prueba([i, j])
  }
  e.style.fontSize = `${(mejor.q * 100).toFixed(1)}px`
  return mejor.l.map((r) => r.join(' '))
}

export function creaResultado(caja, base) {
  const hoja = $('.hoja', caja), e = document.createElement('div'), R = { va: '', f: null, r: null, abierto: false }
  e.className = 'res'
  e.innerHTML = `<div class="res-1">
      <div class="res-dice"><div class="res-q"></div><h2><span class="res-ya">ya hay</span> <span class="res-h"></span></h2><p class="res-para"></p>
        <div class="botones res-bot"><button type="button" class="boton" data-quiero><i class="aro"></i><span>Lo quiero</span></button><button type="button" class="liga" data-dentro>Probarlo</button></div></div>
      <div class="res-hueco"><div class="res-cel"><div class="res-p"><i class="aro espera"></i></div><button type="button" class="res-abre" data-dentro aria-label="Probarlo"></button></div></div>
    </div><div class="res-2"></div>`
  const pie = Object.assign(document.createElement('div'), { className: 'res-pie', innerHTML: '<div class="botones"><button type="button" class="boton" data-quiero><i class="aro"></i><span>Lo quiero</span></button><button type="button" class="liga" data-dentro>Probarlo</button></div>' })
  const barra = Object.assign(document.createElement('div'), { className: 'res-barra', innerHTML: `<button type="button" class="sale-de" data-fuera>${REGRESA}<span>Regresar</span></button><b></b><button type="button" class="boton" data-quiero><i class="aro"></i><span>Lo quiero</span></button>` })
  const cierra = Object.assign(document.createElement('button'), { type: 'button', className: 'cerrar res-cierra', ariaLabel: 'Cerrar', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>' })
  cierra.dataset.cierra = ''
  hoja.append(e, pie, barra, cierra)
  const cel = $('.res-cel', e), p = $('.res-p', e), h = $('.res-h', e)
  R.e = e
  e.tabIndex = -1
  /** Adentro del celular nada más se le puede picar al celular. */
  const quietos = (si) => { for (const q of [$('.res-dice', e), $('.res-2', e)]) q.inert = si }

  /** El celular mide lo que mida; adentro, el sistema se dibuja al tamaño de uno de verdad y se encoge. */
  const mide = () => {
    const w = p.clientWidth || 1, k = R.abierto && w > 600 ? 1 : w / ANCHO
    p.style.setProperty('--k', k.toFixed(4))
    p.style.setProperty('--al', `${(p.clientHeight / k).toFixed(1)}px`)
    p.style.setProperty('--an', `${(w / k).toFixed(1)}px`)
  }
  const ojo = new ResizeObserver(mide)
  ojo.observe(p)

  /** El sistema vivo. Es la misma dirección con otro final, así que cambiar de uno a otro no vuelve a cargar nada. */
  R.carga = (s, d) => {
    const va = demo({ ruta: s.ruta, giro: d.giro || 'general', negocio: d.negocio })
    if (FUERA || R.va === va) return
    R.va = va
    if (!R.f) {
      R.f = Object.assign(document.createElement('iframe'), { title: s.nombre, tabIndex: -1, src: va })
      R.f.addEventListener('load', () => {
        setTimeout(() => p.classList.add('vivo'), 450)
        R.f.contentWindow.addEventListener('keydown', (q) => q.key === 'Escape' && !q.defaultPrevented && R.fuera())
      })
      p.prepend(R.f)
    } else {
      // que no se alcance a ver el sistema de antes
      p.classList.remove('vivo')
      R.f.contentWindow.location.replace(new URL(va, location.href).href)
      clearTimeout(R.reloj)
      R.reloj = setTimeout(() => p.classList.add('vivo'), 420)
    }
    R.f.title = s.nombre
  }
  /** En las últimas preguntas ya se sabe por dónde va: se va cargando para que al llegar ya esté andando. */
  R.adelanta = (s, d) => s && !poquito() && R.carga(s, d)

  const retrato = async (el, ruta) => {
    const l = await traeFotos(base)
    if (l[ruta]) el.style.background = `url("${base}${MOSAICO()}") ${l[ruta]} / 1600% 400%`
  }

  /** Pone el resultado. `r`: lo que contesta propuesta.js; `abajo`: lo que va después (los pasos, lo demás y a dónde se manda). */
  R.pon = async (r, d, abajo, animado = true, pedazo) => {
    R.r = r
    R.d = d
    const { s, uno } = r, letra = await traeLetras(base).catch(() => null)
    e.classList.toggle('sin-sistema', !s)
    pie.classList.toggle('sin-sistema', !s)
    const [una, otra] = s ? dos(s.para) : ['Eso no está en la lista de lo que ya hay. Con un WhatsApp se ve si se puede armar.']
    $('.res-para', e).innerHTML = `${seguro(una)}${otra ? ` <span class="largo">${seguro(otra)}</span>` : ''}`
    h.innerHTML = `<span>${seguro(s ? s.ya : 'con quién platicarlo')}</span>`
    $('.res-2', e).innerHTML = abajo
    for (const q of e.querySelectorAll('[data-foto]')) retrato(q, q.dataset.foto)
    caja.classList.add('con-res')
    $('.cont', caja).inert = true
    e.scrollTop = 0
    const q = $('.res-q', e), dice = $('.res-dice', e), ya = $('.res-ya', e), dicho = s ? s.ya : 'con quién platicarlo'
    ya.textContent = 'ya hay'
    let papel = null
    const color = r.uno.id === d.pesa && (d.marcados || []).length > 1 ? AZUL : undefined // como venía en el ticket
    // la solución llena el ancho, como la palabra de la portada. El punto azul es el mismo
    const arma = (k) => {
      const v = innerHeight > innerWidth
      q.innerHTML = `<p class="oculto">${seguro(uno.t)}</p>`
      if (letra) (papel = papelito(corta(uno.t), k * Math.min(dice.clientWidth * (v ? 0.6 : 0.5), innerHeight * (v ? 0.36 : 0.46)), letra, 'res-papel', color).c), q.append(papel)
      h.innerHTML = `<span>${seguro(dicho)}</span>`
      const l = talla(h, dice.clientWidth, k * innerHeight * (v ? 0.17 : 0.3))
      h.innerHTML = l.map((t, i) => `<span class="res-r">${t.split(' ').map((w) => `<b>${seguro(w)}</b>`).join(' ')}${i === l.length - 1 ? '<i class="res-punto"></i><span class="oculto">.</span>' : ''}</span>`).join(' ')
      ya.style.fontSize = `${Math.min(parseFloat(h.style.fontSize) * 0.62, 92).toFixed(1)}px`
      return !s || (v ? $('.res-hueco', e).offsetTop < innerHeight * 0.68 : $('.res-1', e).offsetHeight <= innerHeight + 1)
    }
    // de un vistazo: si no cabe, el papelito y las letras se encogen juntos
    R.otra = () => [1, 0.9, 0.8, 0.7, 0.6].some(arma)
    R.otra()
    if (letra) for (const li of e.querySelectorAll('[data-papel]')) (li.innerHTML = `<span class="oculto">${li.innerHTML}</span>`), li.append(papelito(corta(li.dataset.papel), innerHeight > innerWidth ? Math.min(164, innerWidth * 0.4) : 214, letra, 'res-papel').c)
    const escribe = aMano(ya, { junta: -40 })
    if (s) FUERA || poquito() ? retrato(p, s.ruta).then(() => p.classList.add('foto')) : R.carga(s, d)
    mide()
    e.focus({ preventScroll: true })
    if (CALMA || !animado) return escribe(1)
    // en orden: se arranca lo que pasa, se escribe «ya hay», se prende con qué se quita y sale el celular
    const de = papel && pedazo?.()
    if (de) arranca(papel, de)
    else papel && aJalones(papel, { delay: 200 })
    const t0 = performance.now(), corre = (t) => (escribe((t - t0 - 460) / 560), t - t0 < 1060 && e.isConnected ? requestAnimationFrame(corre) : escribe(1))
    requestAnimationFrame(corre)
    h.querySelectorAll('b, .res-punto').forEach((b, i) => b.animate([{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1, offset: 0.21 }, { opacity: 0.45, offset: 0.42 }, { opacity: 1, offset: 0.43 }, { opacity: 1 }], { duration: 300, delay: 780 + i * 80, fill: 'backwards' }))
    const sube = (x, y, delay, dura = 700) => x?.animate([{ opacity: 0, transform: `translate3d(0,${y},0)` }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: dura, delay, easing: LLEGA, fill: 'backwards' })
    sube($('.res-para', e), '14px', 1080)
    sube($('.res-bot', e), '14px', 1180)
    sube(pie, '100%', 1400)
    sube($('.res-hueco', e), innerHeight > innerWidth ? '46vh' : '70vh', 820, 1100)
  }
  /** El pedazo del ticket se despega, brinca tantito y vuela a su lugar, por encima de la hoja que va subiendo. */
  function arranca(papel, de) {
    const c = papel.cloneNode(), w = papel.offsetWidth, al = papel.offsetHeight, x = papel.offsetLeft, y = papel.offsetTop
    c.getContext('2d').drawImage(papel, 0, 0)
    Object.assign(c.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, margin: 0, zIndex: 25 })
    papel.style.visibility = 'hidden'
    hoja.append(c)
    const b = hoja.getBoundingClientRect(), dx = de.x - b.left - x - w / 2, dy = de.y - b.top - y - al / 2, k = de.an / w, g = (de.giro * 180) / Math.PI + 2
    const pon = (x, y, g, k) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${g.toFixed(2)}deg) scale(${k.toFixed(4)})`
    c.animate(
      [
        { transform: pon(dx, dy, g, k), easing: 'cubic-bezier(.3,0,.3,1)' },
        { transform: pon(dx * 1.02, dy - al * 0.06, g - 5, k * 1.07), offset: 0.24, easing: 'cubic-bezier(.55,0,.15,1)' },
        { transform: pon(0, 0, 2.4, 1.02), offset: 0.84, easing: 'ease-out' },
        { transform: 'none' },
      ],
      { duration: 820 },
    ).finished.catch(() => {}).then(() => (c.remove(), (papel.style.visibility = '')))
  }
  // en un teléfono, abrir el teclado o esconder la barra también es un `resize`: ahí nada más cuenta girarlo
  let ancho = innerWidth
  addEventListener('resize', () => {
    if (!e.isConnected || !caja.classList.contains('con-res') || R.abierto || (ancho === innerWidth && matchMedia('(pointer: coarse)').matches)) return
    ancho = innerWidth
    R.otra?.()
  })

  // ── entrar al celular: la misma caída de la portada, nada más que aquí adentro se le puede picar ──
  R.dentro = (s, desde = cel) => {
    if (FUERA) return void open(demo({ ruta: s.ruta, giro: R.d.giro, negocio: R.d.negocio }), '_blank', 'noopener')
    const a = desde.getBoundingClientRect()
    R.carga(s, R.d)
    R.viendo = s
    R.abierto = true
    $('b', barra).textContent = s.nombre
    caja.classList.add('dentro')
    quietos(true)
    R.f.tabIndex = 0
    const b = cel.getBoundingClientRect()
    mide()
    if (!CALMA) cel.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${Math.min(a.height, b.height * (a.width / b.width) * 1.4) / b.height})` }, { transform: 'none' }], { duration: 520, easing: LLEGA })
    R.f.focus?.()
  }
  R.fuera = () => {
    if (!R.abierto) return false
    const a = cel.getBoundingClientRect()
    R.abierto = false
    caja.classList.remove('dentro')
    quietos(false)
    R.f.tabIndex = -1
    e.focus({ preventScroll: true })
    if (R.r.s) R.carga(R.r.s, R.d)
    mide()
    const b = cel.getBoundingClientRect()
    if (!CALMA) cel.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` }, { transform: 'none' }], { duration: 440, easing: LLEGA })
    return true
  }
  // ya que se está viendo a dónde se manda, los botones de abajo estorban
  R.vigila = () => {
    const va = $('.res-va', e)
    if (va) new IntersectionObserver(([q]) => pie.classList.toggle('sobra', q.isIntersecting), { root: e, threshold: 0.2 }).observe(va)
  }
  R.quita = () => (R.fuera(), caja.classList.remove('con-res'), ($('.cont', caja).inert = false))
  return R
}
