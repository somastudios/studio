import { MODS } from './index.js'
import { muestra } from './muestra.js'
import { operacionDe, muestraDe } from '../operacion/plantilla.js'
import { hayFotos, fotosPara } from './fotos.js'
import { toast } from './kit.js'
import { vocab } from '../content/base.js'
import { abrirCapa } from '../app/capas.js'
import { esc } from '../app/util.js'
import Trazo from '../core/trazo-vivo.js'
import { escenaDe } from './escenas/index.js'
import { preparaSet } from './escenas/set.js'

// Anfitrión de demos: dibuja el dispositivo (teléfono, tableta o escritorio), escala la pantalla
// para que quepa y monta el módulo. Se usa en la capa de demo de las visitas, en la galería
// y en la ruta suelta #/demo/… (la que abre el cliente en su propio teléfono).

/** Tamaño lógico de cada dispositivo. Las demos se diseñan en estos píxeles; el anfitrión escala. */
export const DISPOSITIVOS = {
  telefono: { w: 360, h: 740 },
  tableta: { w: 1000, h: 700 },
  escritorio: { w: 1240, h: 760 },
}
/** En un teléfono parado una tableta no se lee: sus paneles van uno bajo el otro, en este ancho. */
const PARADO = 440

/** Lo que mide un aparato, con todo y marco, en un hueco de `cw` × `ch`; `k` es su escala. */
export function medidaDe(disp, cw, ch, mini = false) {
  if (disp === 'escena') return { k: 1, w: Math.min(cw, ch * 1.9), h: Math.min(ch, cw / 0.5) }
  const { w, h } = DISPOSITIVOS[disp]
  const borde = disp === 'escritorio' ? 0 : mini ? 5 : disp === 'telefono' ? 11 : 14
  const barra = disp !== 'escritorio' ? 0 : mini ? 14 : 34
  const k = Math.min((cw - borde * 2) / w, (ch - borde * 2 - barra) / h, 1.6)
  return { k, w: w * k + borde * 2, h: h * k + borde * 2 + barra }
}

const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches

/** En qué se enseña esta demo: una escena en 3D o el aparato en el que se usa. */
export const aparatoDe = (modulo, vista, nicho) => (escenaDe(modulo, vista, nicho) ? 'escena' : MODS[modulo]?.vistas?.[vista]?.dispositivo || 'telefono')

/** Baja la escena de una demo antes de que la abran. */
export const preparaDemo = (modulo, vista, nicho) => {
  const en = escenaDe(modulo, vista, nicho)
  if (en) preparaSet(en.escena.set)
}

/**
 * Monta una demo dentro de `contenedor` (que debe tener tamaño propio). Si esa pantalla tiene una
 * escena en 3D, abre con la escena y la pantalla completa queda en el botón «Por dentro».
 * `muestra`: la escena sola, sin nada que tocar (para donde la demo es la portada de otra cosa).
 * `dentro`: abre directo con la pantalla, y la escena queda en el botón «Por fuera».
 * `escena: false`: nada más la pantalla.
 * `plena`: sin marco, a todo el contenedor (para teléfonos reales).
 * `mini`: en una tarjeta, con el marco delgado para que no se coma la pantalla.
 * `operacion`: la plantilla guardada de ese negocio (prospecto.operacion). Con ella la demo
 * enseña su carta, su gente y sus mesas; sin ella, la muestra del giro.
 * `url`: en lugar de una demo, el sitio de esa dirección en una tableta.
 */
export function montarDemo(contenedor, opciones) {
  const { modulo, vista, nicho, mini, url, operacion, escena = true } = opciones
  const en = escena && !mini && !url && escenaDe(modulo, vista, nicho, datosDe(nicho, operacion).op)
  return en ? montarEscena(contenedor, en, opciones) : montarPantalla(contenedor, opciones)
}

function montarEscena(contenedor, en, opciones) {
  const { modulo, vista, negocio, nicho, plena = false, muestra: portada = false, operacion = null } = opciones
  contenedor.innerHTML = `
    <div class="dv dv--escena ${plena ? 'dv--plena' : ''}">
      <div class="dv-esc ${portada ? 'es--muestra' : ''}"></div>
      ${portada ? '' : '<div class="dv-dentro" hidden></div><button type="button" class="dv-por">Por dentro</button>'}
    </div>`
  const dv = contenedor.firstElementChild
  const lugar = dv.querySelector('.dv-esc')
  const caja = dv.querySelector('.dv-dentro')
  const por = dv.querySelector('.dv-por')
  let api = null
  let dentro = null
  let fin = false
  const alterna = (va) => {
    lugar.hidden = va
    caja.hidden = !va
    por.textContent = va ? 'Por fuera' : 'Por dentro'
    dv.classList.toggle('es-dentro', va)
    if (va) dentro ||= montarPantalla(caja, opciones)
    else afuera()
  }
  por?.addEventListener('click', () => alterna(!lugar.hidden))

  function afuera() {
    if (api) return
    const { op, m } = datosDe(nicho, operacion)
    api = en.escena.montar(lugar, { ...en, op, m, negocio: negocio || 'Su negocio', nicho, v: vocab(nicho), acento: nicho?.acento || '#216fff', muestra: portada })
    // sin las fotos del set (se abrió sin señal y nunca se habían bajado) queda la pantalla de siempre
    api.set.listo.catch(() => {
      if (fin) return
      if (portada) {
        api.destruir()
        dentro = montarPantalla(lugar, opciones)
      } else {
        alterna(true)
        por.remove()
      }
    })
  }
  if (opciones.dentro && !portada) alterna(true)
  else afuera()
  return {
    meta: MODS[modulo]?.vistas?.[vista],
    destruir() {
      fin = true
      dentro?.destruir()
      api?.destruir()
      contenedor.innerHTML = ''
    },
  }
}

function montarPantalla(contenedor, { modulo, vista, negocio, nicho, plena = false, mini = false, operacion = null, url = '' }) {
  const mod = MODS[modulo]
  const meta = mod?.vistas?.[vista]
  const disp = url ? 'tableta' : meta?.dispositivo || 'telefono'
  const { w, h } = DISPOSITIVOS[disp]
  const acento = nicho?.acento || '#216fff'
  // UI Soma necesita el acento en tres números (para sombras teñidas) y saber si encima va
  // texto claro u oscuro: gana el que contraste más.
  const rgb = /^#[0-9a-f]{6}$/i.test(acento) ? [1, 3, 5].map((i) => parseInt(acento.slice(i, i + 2), 16)) : [33, 111, 255]
  const luz = rgb.map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
  const sobre = (luz + 0.05) / 0.0515 > 1.05 / (luz + 0.05) ? '#050506' : '#fff'
  const nombre = negocio || 'Su negocio'
  const dominio = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 22)

  contenedor.innerHTML = `
    <div class="dv dv--${disp} ${plena ? 'dv--plena' : ''} ${mini ? 'dv--mini' : ''}">
      <div class="dv-marco">
        ${disp === 'escritorio' ? `<div class="dv-nav"><i></i><i></i><i></i><span class="dv-url">${esc(dominio || 'sunegocio')}.soma.app</span></div>` : ''}
        <div class="dv-pantalla"><div class="dk" style="--dk-acento:${esc(acento)};--dk-acento-rgb:${rgb.join(' ')};--dk-acento-tx:${sobre}"></div></div>
      </div>
      ${disp === 'telefono' || mini ? '' : '<p class="dv-gira"><i aria-hidden="true"></i>Con el teléfono acostado se ve en grande</p>'}
    </div>`

  const dv = contenedor.firstElementChild
  const marco = dv.querySelector('.dv-marco')
  const pantalla = dv.querySelector('.dv-pantalla')
  const raiz = dv.querySelector('.dk')

  // La pantalla siempre mide w×h por dentro; por fuera se escala al espacio disponible.
  function ajustar() {
    // El espacio útil es el de adentro del relleno: si el contenedor trae relleno y se cuenta,
    // el dispositivo sale más grande que su hueco y se corta por abajo.
    const cs = getComputedStyle(contenedor)
    const cw = contenedor.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    const ch = contenedor.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
    if (!(cw > 0) || !(ch > 0)) return
    const parado = disp !== 'telefono' && meta?.parado !== false && !mini && !url && cw < 620 && ch > cw
    dv.toggleAttribute('data-parado', parado)
    dv.classList.toggle('dv--plena', plena || parado)
    if (plena || parado) {
      const ancho = parado ? PARADO : w
      const k = cw / ancho
      pantalla.style.width = `${ancho}px`
      pantalla.style.height = `${ch / k}px`
      pantalla.style.transform = `scale(${k})`
      marco.style.width = `${cw}px`
      marco.style.height = `${ch}px`
      return
    }
    const m = medidaDe(disp, cw, ch, mini)
    const k = m.k
    pantalla.style.width = `${w}px`
    pantalla.style.height = `${h}px`
    pantalla.style.transform = `scale(${k})`
    marco.style.width = `${m.w}px`
    marco.style.height = `${m.h}px`
    marco.style.setProperty('--k', k)
  }
  const ro = new ResizeObserver(ajustar)
  ro.observe(contenedor)
  ajustar()

  let api = null
  if (url) {
    pantalla.innerHTML = `<iframe class="dv-sitio" src="${esc(url)}" title="${esc(nombre)}" allow="clipboard-write; fullscreen"></iframe>`
  } else if (!mod || !meta) {
    raiz.innerHTML = `<div class="dk-vacio"><p class="dk-titulo">Esta demostración se está preparando</p><p class="dk-nota">${esc(modulo)} · ${esc(vista)}</p></div>`
  } else {
    try {
      const { op, m } = datosDe(nicho, operacion)
      api = mod.montar(raiz, {
        vista,
        negocio: nombre,
        nicho,
        v: vocab(nicho),
        m,
        op,
        acento,
        reducido,
        avisar: (t) => toast(raiz, t),
      })
    } catch (e) {
      console.error(`[demo ${modulo}/${vista}]`, e)
      raiz.innerHTML = `<div class="dk-vacio"><p class="dk-titulo">No se pudo abrir esta demostración</p></div>`
    }
  }

  return {
    meta,
    destruir() {
      ro.disconnect()
      try {
        api?.destruir?.()
      } catch (e) {
        console.error(e)
      }
      contenedor.innerHTML = ''
    },
  }
}

/** La entrada de una demo: el punto dibuja un aro, el aro se abre y por ahí aparece la pantalla. */
function entrada(zona) {
  if (reducido || !zona) return
  const { P, T, monta, punto, pon, traza, tramo, suave, golpe } = Trazo
  const o = document.createElement('div')
  o.className = 'cd-entra'
  o.innerHTML = '<svg class="tv cine" viewBox="0 0 120 120" aria-hidden="true"></svg>'
  zona.classList.add('es-entrando')
  zona.appendChild(o)
  const t0 = performance.now() / 1000
  monta(o.firstElementChild, {
    dur: Infinity,
    cartel: 1,
    svg: () => T(P.circ(60, 60, 34, 16), { cls: 'ln tz', amp: 0.7, n: 'aro' }) + punto(7),
    paso(q, t) {
      const k = t - t0
      const p = suave(tramo(k, 0.04, 0.46))
      traza(q('aro'), p)
      const a = (-90 + 360 * p) * (Math.PI / 180)
      const g = golpe(k, 0.46, 0.22)
      pon(q('pt'), { x: 60 + 34 * Math.cos(a), y: 60 + 34 * Math.sin(a), sx: 1 + 0.35 * g })
    },
  })
  setTimeout(() => {
    o.classList.add('se-va')
    zona.classList.remove('es-entrando')
  }, 520)
  setTimeout(() => o.remove(), 980)
}

export const tituloDemo = (modulo, vista) => MODS[modulo]?.vistas?.[vista]?.titulo || ''

/** Los datos con los que se viste una demo: la operación guardada del negocio, o la muestra del giro. */
function datosDe(nicho, operacion) {
  const op = operacionDe({ operacion }, nicho)
  return { op, m: op.propia ? muestraDe(op, muestra(nicho), nicho) : muestra(nicho) }
}

/** ¿Esta pantalla, con estos datos, va a salir con fotos? Solo entonces se ofrece el crédito. */
export function llevaFotos(modulo, vista, nicho, operacion = null) {
  if (!hayFotos || !MODS[modulo]?.vistas?.[vista]?.fotos) return false
  const { m } = datosDe(nicho, operacion)
  const foto = fotosPara(m.productos, nicho)
  return (m.productos || []).some((p) => foto(p))
}

/**
 * Abre una demo en una capa sobre lo que haya. `pie` es HTML opcional bajo el dispositivo
 * (las visitas ponen ahí los botones de reacción). Devuelve { el, cerrar }.
 */
export function abrirDemo({ titulo, sub = '', modulo, vista, negocio, nicho, pie = '', alCerrar, operacion = null, dentro = false }) {
  let demo = null
  const capa = abrirCapa({
    clase: 'capa-demo',
    html: `
      <header class="cd-cab">
        <div><p class="cd-k">Demostración con datos de ejemplo${llevaFotos(modulo, vista, nicho, operacion) ? ', <a class="cd-cred" href="#/creditos" target="_blank" rel="noopener">créditos de las fotos</a>' : ''}</p><h2 class="t-display cd-t">${esc(titulo || tituloDemo(modulo, vista) || 'Demostración')}</h2>${sub ? `<p class="cd-sub">${esc(sub)}</p>` : ''}</div>
        <button type="button" class="cd-b cd-cierra" data-cerrar-demo>Cerrar</button>
      </header>
      <div class="cd-zona"></div>
      ${pie ? `<footer class="cd-pie">${pie}</footer>` : ''}`,
    alCerrar: (v) => {
      demo?.destruir()
      alCerrar?.(v)
    },
  })
  demo = montarDemo(capa.el.querySelector('.cd-zona'), { modulo, vista, negocio, nicho, operacion, dentro })
  entrada(capa.el.querySelector('.cd-zona'))
  capa.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cerrar-demo]')
    if (b) capa.cerrar(b.dataset.cerrarDemo || undefined)
  })
  return capa
}
