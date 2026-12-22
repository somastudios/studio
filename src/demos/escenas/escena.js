import { gsap } from 'gsap'
import { montarSet } from './set.js'
import { esc } from '../kit.js'

// Lo que comparten todas las escenas: el set atrás, un aparato o un tablero adelante y una sola
// frase que dice qué tocar o qué acaba de pasar. Cada escena pone su diseño, sus textos y sus toques.
//
//   const T = tablado(raiz, { set: 'cocina', clase: 'es--cocina', encuadres, frente: '<html>' })
//   T.dice('Mándela a la cocina')             la frase, y se cambia por la que sigue
//   T.acaba('El mesero se entera…', otra)     la última, con el botón para verlo otra vez
//   T.despues(1.2, fn)                        se cancela sola si la escena se cierra

export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches

export function tablado(raiz, { set, clase = '', encuadres, encuadre, frente = '', mece }) {
  const el = document.createElement('div')
  el.className = `es ${clase}`
  el.innerHTML = `<div class="es-caja"><div class="es-set"></div><div class="es-velo" aria-hidden="true"></div>${frente}<div class="es-dice" aria-live="polite"></div></div>`
  raiz.append(el)
  const $ = (s) => el.querySelector(s)
  const S = montarSet($('.es-set'), set, { encuadres, encuadre, mece })
  const voz = $('.es-dice')
  const pend = new Set()
  let cerrado = false

  const T = {
    el,
    $,
    $$: (s) => [...el.querySelectorAll(s)],
    set: S,
    get cerrado() {
      return cerrado
    },
    /** Cambia la frase. `mas` es HTML que va debajo (el botón de «Otra vez»). */
    dice(texto, mas = '') {
      const antes = [...voz.children]
      const p = document.createElement('div')
      p.className = 'es-frase'
      p.innerHTML = `<p>${esc(texto)}</p>${mas}`
      voz.append(p)
      if (quieto) return antes.forEach((x) => x.remove()), p
      antes.forEach((x) => gsap.to(x, { yPercent: -40, autoAlpha: 0, duration: 0.24, ease: 'power2.in', onComplete: () => x.remove() }))
      gsap.fromTo(p, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out', delay: antes.length ? 0.2 : 0 })
      return p
    },
    acaba(texto, alRepetir) {
      const p = T.dice(texto, '<button type="button" class="es-otra">Otra vez</button>')
      p.querySelector('.es-otra').addEventListener('click', alRepetir)
      return p
    },
    paso: (n) => (el.dataset.paso = n),
    despues(seg, fn) {
      const d = gsap.delayedCall(quieto ? Math.min(seg, 0.4) : seg, () => (pend.delete(d), !cerrado && fn()))
      pend.add(d)
      return d
    },
    /** Olvida lo que faltaba por pasar: para empezar otra vez. */
    olvida: () => (pend.forEach((d) => d.kill()), pend.clear()),
    destruir() {
      cerrado = true
      T.olvida()
      gsap.killTweensOf(el.querySelectorAll('*'))
      S.destruir()
      el.remove()
    },
  }
  return T
}

/** Un teléfono de verdad en pantallas anchas; en el teléfono del cliente, la mitad de abajo. */
export const telefono = (html, clase = '') => `<div class="es-tel ${clase}"><div class="es-tel-cuerpo"><div class="es-tel-pan">${html}</div><i class="es-tel-brillo" aria-hidden="true"></i></div></div>`

/** Un toquecito en la mano, donde se puede. */
export const vibra = (p = 12) => {
  try {
    navigator.vibrate?.(p)
  } catch {
    /* no todos lo dejan */
  }
}
