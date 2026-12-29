// Los botones: porcelana de Blender (herramientas/anillo/boton.py) con un riel donde rueda una canica de
// luz. Aquí se arman y se mueven:
//   en reposo   la canica le da la vuelta al riel, despacio
//   encima      se acelera
//   al picarle  el botón se hunde y la canica brinca al centro
//   al soltarlo la canica regresa a su riel
// El de WhatsApp además se pone verde, y al soltarlo se le pintan las dos palomitas.
// El riel es redondo, así que la luz es una sola foto que gira: no hay cuadros que bajar.
import './boton.css'
import blanco from './boton/blanco.webp'
import blancoH from './boton/blanco-hundido.webp'
import negro from './boton/negro.webp'
import negroH from './boton/negro-hundido.webp'
import luzB from './boton/luz-blanco.webp'
import luzN from './boton/luz-negro.webp'

const CUADROS = 10
const PALOMAS = '<svg viewBox="0 0 34 20" aria-hidden="true"><path d="M2 11.2l6 6L20.4 3" pathLength="1"/><path d="M13.6 15.4l1.8 1.8L30.8 3" pathLength="1"/></svg>'

const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches
const TONOS = { blanco: [['b', blanco], ['b h', blancoH]], negro: [['b', negro], ['b h', negroH]], dos: [['b', blanco], ['b h', blancoH], ['n', negro], ['n h', negroH]] }

// La foto del cuerpo se arma a la medida de cada botón: las puntas se quedan como salieron de Blender y lo de
// en medio se estira. Se hace en un lienzo y en pixeles enteros: así no se le ve la unión en ninguna pantalla.
const PUNTAS = [325, 219], ALTO = 1.7 // de la foto, en pixeles; y cuántos altos de botón mide con su sombra
const FOTOS = {}
const foto = (src) => (FOTOS[src] ||= new Promise((r) => Object.assign(new Image(), { onload() { r(this) }, src })))
async function arma(a) {
  const h = parseFloat(getComputedStyle(a).height), w = a.offsetWidth, d = Math.min(3, devicePixelRatio || 1), va = `${w}|${h}|${d}`
  if (!h || !w || a.va === va) return
  a.va = va
  for (const c of a.querySelectorAll('.cu')) {
    const im = await foto(c.dataset.foto)
    if (a.va !== va) return
    const W = Math.round((w + h * 0.68) * d), H = Math.round(h * ALTO * d), k = H / im.naturalHeight, iz = Math.round(PUNTAS[0] * k), de = Math.round(PUNTAS[1] * k), x = c.getContext('2d')
    c.width = W
    c.height = H
    x.imageSmoothingQuality = 'high'
    x.drawImage(im, 0, 0, PUNTAS[0], im.naturalHeight, 0, 0, iz, H)
    x.drawImage(im, PUNTAS[0], 0, im.naturalWidth - PUNTAS[0] - PUNTAS[1], im.naturalHeight, iz, 0, Math.max(0, W - iz - de), H)
    x.drawImage(im, im.naturalWidth - PUNTAS[1], 0, PUNTAS[1], im.naturalHeight, W - de, 0, de, H)
  }
}
const mira = new ResizeObserver((l) => l.forEach((e) => arma(e.target)))

/** Viste un `.boton`. `tono`: blanco, negro, o los dos (blanco, y negro cuando pasa sobre lo claro). */
export function viste(a, tono = a.matches('.boton--nav') ? 'dos' : a.matches('.boton--b') ? 'negro' : 'blanco') {
  if (a.classList.contains('porcelana')) return
  const deWa = /wa\.me/.test(a.getAttribute('href') || '')
  a.classList.add('porcelana')
  a.classList.toggle('boton--wa', deWa)
  a.querySelector('.aro')?.remove()
  for (const t of [...a.childNodes]) if (t.nodeType === 3 && t.data.trim()) t.replaceWith(Object.assign(document.createElement('span'), { textContent: t.data.trim() }))
  const luz = `--l:url(${tono === 'negro' ? luzN : luzB})${tono === 'dos' ? `;--ln:url(${luzN})` : ''}`
  a.insertAdjacentHTML('afterbegin', `${TONOS[tono].map(([c, f]) => `<canvas class="cu ${c}" data-foto="${f}"></canvas>`).join('')}<i class="riel"><i class="canica" style="${luz}"></i></i>`)
  mira.observe(a, { box: 'border-box' })
  if (deWa) a.insertAdjacentHTML('beforeend', `<i class="visto">${PALOMAS}</i>`)
  for (const i of a.querySelectorAll('i, canvas')) i.setAttribute('aria-hidden', 'true')
  const canica = a.querySelector('.canica')
  if (QUIETO) return
  const gira = canica.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 3600, iterations: Infinity })
  // la rapidez cambia poco a poco, como algo que rueda
  let v = 1, meta = 1, corre = 0
  const paso = () => {
    v += (meta - v) * 0.12
    if (Math.abs(meta - v) < 0.02) v = meta
    gira.playbackRate = v
    corre = v === meta ? 0 : requestAnimationFrame(paso)
  }
  const rapidez = (m) => ((meta = m), (corre ||= requestAnimationFrame(paso)))
  // del riel al centro y de regreso
  let cae = null, abajo = false, regreso = 0
  const brinca = (si) => {
    if (abajo === si) return
    abajo = si
    const de = parseFloat(getComputedStyle(canica).backgroundPositionX) || 0, a = si ? 100 : 0
    cae?.cancel()
    cae = canica.animate([{ backgroundPositionX: `${de}%` }, { backgroundPositionX: `${a}%` }], { duration: si ? 200 : 300, easing: `steps(${Math.max(1, Math.round((Math.abs(a - de) / 100) * CUADROS))})`, fill: 'forwards' })
    if (si) gira.pause()
    else cae.finished.then(() => abajo || gira.play(), () => {})
  }
  const sobre = (si) => (a.classList.toggle('va', si), rapidez(si ? 3.4 : 1))
  const aprieta = () => (clearTimeout(regreso), a.classList.add('aprieta'), brinca(true))
  const suelta = (espera = 0) => (a.classList.remove('aprieta'), clearTimeout(regreso), (regreso = setTimeout(() => brinca(false), espera)))
  a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && sobre(true))
  a.addEventListener('pointerleave', () => (sobre(false), a.classList.contains('aprieta') && suelta()))
  a.addEventListener('focus', () => a.matches(':focus-visible') && sobre(true))
  a.addEventListener('blur', () => sobre(false))
  a.addEventListener('pointerdown', (e) => e.button === 0 && aprieta())
  a.addEventListener('pointercancel', () => suelta())
  a.addEventListener('pointerup', () => suelta(1100))
  a.addEventListener('click', () => {
    if (!abajo) aprieta(), setTimeout(() => suelta(1100), 160) // con el teclado
    a.classList.toggle('mandado', deWa)
  })
}
