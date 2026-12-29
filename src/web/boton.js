// El botón de WhatsApp: porcelana de Blender (herramientas/anillo/boton.py) con un riel donde rueda una
// canica de luz. Aquí se arma y se mueve:
//   en reposo   la canica le da la vuelta al riel, despacio
//   encima      se acelera y se pone verde
//   al picarle  el botón se hunde y la canica brinca al centro
//   al soltarlo se pintan las dos palomitas, y la canica regresa a su riel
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

/** Viste un enlace de WhatsApp. `dos`: también lleva la versión negra, para cuando pasa sobre lo claro. */
export function viste(a, { dos = false, quieto = false } = {}) {
  const cuerpo = (f, c) => `<i class="cu ${c}" style="border-image-source:url(${f})"></i>`
  a.classList.add('boton--wa')
  a.querySelector('.aro')?.remove()
  for (const t of [...a.childNodes]) if (t.nodeType === 3 && t.data.trim()) t.replaceWith(Object.assign(document.createElement('span'), { textContent: t.data.trim() }))
  a.insertAdjacentHTML('afterbegin', `${cuerpo(blanco, 'b')}${cuerpo(blancoH, 'b h')}${dos ? cuerpo(negro, 'n') + cuerpo(negroH, 'n h') : ''}<i class="riel"><i class="canica" style="--l:url(${luzB})${dos ? `;--ln:url(${luzN})` : ''}"></i></i>`)
  a.insertAdjacentHTML('beforeend', `<i class="visto">${PALOMAS}</i>`)
  for (const i of a.querySelectorAll('i')) i.setAttribute('aria-hidden', 'true')
  const canica = a.querySelector('.canica')
  if (quieto) return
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
    a.classList.add('mandado')
  })
}
