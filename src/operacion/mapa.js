// El mapa de mesas. Una sola pieza para dos lugares: el configurador del CRM (donde se arma
// arrastrando) y las demos (donde se ve el salón vivo). Estilos en src/styles/operacion.css.
//
//   const mp = mapa(el, { op, editar, pinta, alTocar, alMover })
//   mp.pon({ op, grupos, elegida })    vuelve a dibujar con datos nuevos
//   mp.destruir()
//
// `pinta(mesa)` decide cómo se ve cada mesa: { clase, sub, color }. `color` tiñe la mesa (el
// de su mesero). En modo editar cada mesa se arrastra; un toque sin arrastre llama `alTocar`.

import { grupoDe } from './logica.js'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** Colores para distinguir meseros en el mapa. Suaves, se leen con tinta encima. */
const COLORES = ['#f2c9a8', '#b9dcc4', '#c3cff0', '#ecc3dc', '#e8dca0', '#bfe0e6', '#d9c7ee', '#f0b9b0']

/** El color de cada mesero, estable mientras no cambie el orden del equipo. */
export function colorDe(op, nombre) {
  const i = op.equipo.filter((p) => p.rol === 'mesero').findIndex((p) => p.nombre === nombre)
  return i < 0 ? '' : COLORES[i % COLORES.length]
}

const LADO = { cuadrada: [9, 9], redonda: [9.5, 9.5], larga: [15, 8] }

export function mapa(el, opciones) {
  let { op, grupos = [], elegida = null } = opciones
  const { editar = false, pinta = () => ({}), alTocar = () => {}, alMover = () => {} } = opciones
  el.classList.add('mp')
  el.classList.toggle('mp--editar', editar)

  function dibuja() {
    const zonas = op.zonas.length > 1 ? op.zonas : []
    // con pocas mesas se dibujan más grandes; con muchas, más chicas para que no se encimen
    const k = Math.max(0.7, Math.min(1.3, 3.6 / Math.sqrt(Math.max(1, op.mesas.length))))
    // Las mesas juntas se unen con una banda, para que se lea que son una sola cuenta.
    const bandas = grupos
      .map((g) => {
        const ms = g.ids.map((id) => op.mesas.find((m) => m.id === id)).filter(Boolean)
        return ms
          .slice(1)
          .map((m, i) => `<line x1="${ms[i].x}" y1="${ms[i].y}" x2="${m.x}" y2="${m.y}"/>`)
          .join('')
      })
      .join('')
    el.innerHTML = `
      <svg class="mp-bandas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${bandas}</svg>
      ${zonas
        .map((z) => {
          const ms = op.mesas.filter((m) => m.zona === z)
          if (!ms.length) return ''
          // va encima de su mesa de más arriba (de la primera, si hay varias a esa altura), alineada
          // con su orilla: así nunca queda debajo de una mesa, sin importar el tamaño del mapa
          const y = Math.min(...ms.map((m) => m.y))
          const t = ms.filter((m) => m.y <= y + 3).sort((a, b) => a.x - b.x)[0]
          const [w, h] = LADO[t.forma] || LADO.cuadrada
          return `<span class="mp-zona" style="left:calc(${t.x}% - max(20px, var(--mp-u) * ${((w * k) / 2).toFixed(2)}));top:max(18px, calc(${y}% - max(23px, var(--mp-u) * ${((h * k) / 2).toFixed(2)}) - 7px))">${esc(z)}</span>`
        })
        .join('')}
      ${op.mesas
        .map((m) => {
          const p = pinta(m) || {}
          const [w, h] = LADO[m.forma] || LADO.cuadrada
          const g = grupoDe(grupos, m.id)
          return `<button type="button" class="mp-mesa mp-mesa--${esc(m.forma || 'cuadrada')} ${p.clase || ''} ${g ? 'es-junta' : ''} ${elegida === m.id ? 'es-elegida' : ''}" data-mesa="${esc(m.id)}"
            style="left:${m.x}%;top:${m.y}%;--w:${(w * k).toFixed(2)};--h:${(h * k).toFixed(2)};${p.color ? `--mp-c:${p.color}` : ''}" aria-label="Mesa ${esc(m.nombre)}${m.mesero ? `, de ${esc(m.mesero)}` : ''}">
            <span class="mp-n">${esc(m.nombre)}</span>${p.sub ? `<span class="mp-s">${esc(p.sub)}</span>` : ''}
          </button>`
        })
        .join('')}
      ${op.mesas.length ? '' : '<p class="mp-vacio">Todavía no hay mesas en el mapa.</p>'}`
  }

  // El tamaño de las mesas sigue al ancho del mapa: --mp-u es un centésimo del ancho.
  const ro = new ResizeObserver(() => el.style.setProperty('--mp-u', `${el.clientWidth / 100}px`))
  ro.observe(el)
  el.style.setProperty('--mp-u', `${el.clientWidth / 100}px`)

  // Arrastrar (solo al editar) y tocar. Un movimiento de menos de 5 px cuenta como toque.
  let arrastre = null
  const abajo = (e) => {
    const b = e.target.closest('[data-mesa]')
    if (!b || !el.contains(b)) return
    const m = op.mesas.find((x) => x.id === b.dataset.mesa)
    if (!m) return
    arrastre = { id: m.id, b, x0: e.clientX, y0: e.clientY, mx: m.x, my: m.y, movio: false }
    if (editar) b.setPointerCapture?.(e.pointerId)
  }
  const mueve = (e) => {
    if (!arrastre || !editar) return
    const dx = e.clientX - arrastre.x0
    const dy = e.clientY - arrastre.y0
    if (!arrastre.movio && Math.hypot(dx, dy) < 5) return
    arrastre.movio = true
    const r = el.getBoundingClientRect()
    const x = Math.round(Math.max(5, Math.min(95, arrastre.mx + (dx / r.width) * 100)))
    const y = Math.round(Math.max(7, Math.min(93, arrastre.my + (dy / r.height) * 100)))
    arrastre.x = x
    arrastre.y = y
    arrastre.b.style.left = `${x}%`
    arrastre.b.style.top = `${y}%`
    arrastre.b.classList.add('es-arrastrada')
  }
  const arriba = () => {
    if (!arrastre) return
    const a = arrastre
    arrastre = null
    a.b.classList.remove('es-arrastrada')
    if (a.movio) alMover(a.id, a.x, a.y)
    else alTocar(a.id)
  }
  const cancela = () => {
    if (!arrastre) return
    arrastre.b.style.left = `${arrastre.mx}%`
    arrastre.b.style.top = `${arrastre.my}%`
    arrastre.b.classList.remove('es-arrastrada')
    arrastre = null
  }
  el.addEventListener('pointerdown', abajo)
  el.addEventListener('pointermove', mueve)
  el.addEventListener('pointerup', arriba)
  el.addEventListener('pointercancel', cancela)
  // con teclado: Enter o espacio sobre una mesa cuenta como toque
  const tecla = (e) => {
    const b = e.target.closest?.('[data-mesa]')
    if (!b) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      alTocar(b.dataset.mesa)
    }
    if (!editar || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    const m = op.mesas.find((x) => x.id === b.dataset.mesa)
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]
    alMover(m.id, Math.max(5, Math.min(95, m.x + d[0])), Math.max(7, Math.min(93, m.y + d[1])))
    el.querySelector(`[data-mesa="${CSS.escape(m.id)}"]`)?.focus()
  }
  el.addEventListener('keydown', tecla)

  dibuja()
  return {
    pon(n) {
      if (n.op) op = n.op
      if (n.grupos) grupos = n.grupos
      if ('elegida' in n) elegida = n.elegida
      dibuja()
    },
    destruir() {
      ro.disconnect()
      el.removeEventListener('pointerdown', abajo)
      el.removeEventListener('pointermove', mueve)
      el.removeEventListener('pointerup', arriba)
      el.removeEventListener('pointercancel', cancela)
      el.removeEventListener('keydown', tecla)
    },
  }
}
