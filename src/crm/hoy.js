import gsap from 'gsap'
import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { aviso } from '../app/capas.js'
import { agrupar, deDia, dia, esc, fecha, mayus, relativo, saludo, sumaDias } from '../app/util.js'
import { marco } from './marco.js'
import { proyecta } from './pixel.js'
import { emblemaFecha } from './emblemas.js'
import { cab, cabHoy, ficha, filaCita, acciones } from './vistas.js'
import { resumenCobranza } from './cobranza.js'
import { editarCita } from './dialogos.js'
import { ico } from './iconos.js'
import { dejaParaManana, esMio, pendientes, yo } from './pendientes.js'
import { haz } from './hacer.js'
import { instalar, pasos, saltar, tarjetaAlistar } from './alistar.js'
import { ubicame } from './ruta.js'

// «Hoy»: lo primero que se abre. A la izquierda, qué toca hacer, con su botón; a la derecha, cómo
// va el negocio. Lo que se resuelve sale de la lista y lo demás sube.

const reducido = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const CUANTOS = 5

// Cada clase de pendiente tiene su icono y su color, los mismos cuatro de las fichas.
const ASPECTO = {
  visita: ['agenda', 'azul'],
  cobro: ['dinero', 'rojo'],
  propuesta: ['propuesta', 'amarillo'],
  recibo: ['recibo', 'verde'],
  confirmar: ['mensaje', 'azul'],
  pagina: ['pagina', 'azul'],
  sistema: ['sistema', 'rojo'],
  tarea: ['tarea', 'tinta'],
  sigue: ['sigue', 'amarillo'],
  ruta: ['ruta', 'verde'],
}

const boton = (a, clase, k) => (a.url ? `<a class="a-btn ${clase}" href="${esc(a.url)}" ${a.url.startsWith('tel:') ? '' : 'target="_blank" rel="noopener"'}>${esc(a.t)}</a>` : `<button type="button" class="a-btn ${clase}" data-haz="${k}">${esc(a.t)}</button>`)

export const filaPendiente = (x, primera = false) => {
  const [i, color] = ASPECTO[x.que]
  const tx = `<b>${esc(x.t)}</b><span class="${x.nivel === 0 ? 'es-tarde' : ''}">${esc(x.d)}</span>`
  return `<li class="pend ${primera ? 'pend--uno' : ''}" data-pend="${esc(x.id)}">
    <span class="pend-ico pend-ico--${color}">${ico(i)}</span>
    ${x.p ? `<a class="pend-tx" href="#/crm/prospecto/${x.p.id}">${tx}</a>` : `<p class="pend-tx">${tx}</p>`}
    <div class="pend-acc">${boton(x.acc, primera ? 'a-btn--pri' : '', 'acc')}${x.otra ? boton(x.otra, 'a-btn--fantasma', 'otra') : ''}</div>
    <button type="button" class="pend-luego" data-luego title="Dejar para mañana" aria-label="Dejar para mañana: ${esc(x.t)}">${ico('reloj')}</button>
  </li>`
}

// lo que cuenta como «cosas de hoy»: salir a visitar es una invitación, no un pendiente
const deHoy = (L) => L.filter((x) => x.nivel < 2 && x.que !== 'ruta')
const cuantas = (n, una, varias) => (n === 1 ? una : varias.replace('{n}', n))

/** La frase bajo el saludo: qué va primero. Solo dice lo que es cierto ahora mismo. */
function lectura(L, r) {
  const van = deHoy(L)
  const total = store.lista('prospectos').length
  if (!total) return 'Aquí verás qué toca hacer cada día, primero hay que dejar todo listo.'
  if (van.length) {
    const p = van[0]
    return p.que === 'tarea' ? cuantas(van.length, 'Hoy solo hay una cosa que hacer.', 'Hoy hay {n} cosas que hacer.') : cuantas(van.length, `Hoy solo hay una cosa que hacer, es con ${p.t}.`, `Hoy hay {n} cosas que hacer, la primera es con ${p.t}.`)
  }
  const faltan = store.lista('prospectos', (p) => (p.etapa || 'nuevo') === 'nuevo').length
  if (faltan) return cuantas(faltan, 'No hay pendientes, solo falta visitar un negocio.', 'No hay pendientes, solo falta visitar {n} negocios.')
  if (new Date().getHours() >= 19) return 'Es tarde, lo que no termines hoy seguirá aquí mañana.'
  return r.alCorriente.length ? 'No hay pendientes y tus clientes están al corriente.' : 'No hay pendientes, el día estará tranquilo.'
}

/** Cuántas primeras visitas van esta semana contra la meta. */
export function semana() {
  const metas = store.ajuste('metas') || {}
  const hoy = deDia(dia())
  const lunes = dia(sumaDias(dia(), -((hoy.getDay() + 6) % 7)))
  const van = store.lista('visitas', (v) => v.tipo !== 2 && v.inicio && dia(v.inicio) >= lunes).length
  return { van, meta: Number(metas.visitas) || 0 }
}

const laMeta = () => {
  const { van, meta } = semana()
  if (!meta) return ''
  const k = Math.min(1, van / meta)
  return `<a class="hoy-meta" href="#/crm/numeros" style="--k:${k}">
    <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="17"/><circle class="hoy-meta-va" cx="22" cy="22" r="17" pathLength="1" stroke-dasharray="${k} 1"/></svg>
    <span><b>${van >= meta ? 'Meta cumplida' : `${van} de ${meta} visitas`}</b><small>${van >= meta ? `Llevas ${cuantas(van, 'una visita', '{n} visitas')} esta semana` : van ? 'Lo que llevas de la semana' : 'Todavía no sales esta semana'}</small></span>${ico('ir')}
  </a>`
}

const SIN_NADA = (hayNegocios) => `<div class="pend-vacio"><span class="pend-ico pend-ico--verde">${ico('listo')}</span><div><b>${hayNegocios ? 'Ya no hay nada para hoy' : 'Todavía no hay negocios'}</b><p>${hayNegocios ? 'Podrías salir a anotar más negocios.' : 'Lo que toque hacer con cada uno aparecerá aquí.'}</p></div><button type="button" class="a-btn" data-anotar>Anotar un negocio</button></div>`

export function vistaHoy() {
  let todos = false
  let mios = false
  try {
    mios = localStorage.getItem('soma.mios') === '1'
  } catch {}
  let antes = null // dónde estaba cada fila antes de repintar, para que suban en vez de brincar
  let puesto = null

  const m = marco(
    'hoy',
    (main) => {
      // con lo que hay en pantalla se mide ahora; lo nuevo se pinta aparte
      const lista = main !== puesto && puesto?.querySelector('.pends')
      if (lista) antes = new Map([...lista.querySelectorAll('[data-pend]')].map((f) => [f.dataset.pend, { y: f.offsetTop, el: f }]))

      const quien = yo()
      const L0 = pendientes()
      const deOtros = quien && L0.some((x) => !esMio(x, quien))
      const L = deOtros && mios ? L0.filter((x) => esMio(x, quien)) : L0
      const urgentes = deHoy(L)
      const salen = todos ? L : L.slice(0, CUANTOS)
      const r = resumenCobranza()
      const prospectos = store.lista('prospectos')
      const total = prospectos.length
      const manana = dia(sumaDias(dia(), 1))
      const limite = dia(sumaDias(dia(), 7))
      const citas = store.lista('citas', (c) => c.estado !== 'cancelada' && c.estado !== 'hecha' && c.inicio && dia(c.inicio) >= manana && dia(c.inicio) <= limite).sort((a, b) => a.inicio.localeCompare(b.inicio))
      const porDia = [...agrupar(citas, (c) => dia(c.inicio))]

      main.innerHTML = `
      ${cab({
        k: `<span>${esc(mayus(fecha(new Date(), 'larga')))}</span>`,
        t: sesion.nombre ? `${saludo()}, ${esc(sesion.nombre.split(' ')[0])}` : saludo(),
        extra: `<p class="hoy-lectura">${esc(lectura(L, r))}</p>`,
        emblema: emblemaFecha(),
        acc: `<button type="button" class="a-btn hoy-boton" data-anotar>${ico('local')}<span>Anotar un negocio</span></button><button type="button" class="a-btn hoy-boton" data-nueva-cita>${ico('cita')}<span>Nueva cita</span></button>`,
      })}
      <div class="hoy-mesa">
        <div class="hoy-toca">
          ${tarjetaAlistar()}
          ${
            total || L.length
              ? `<section class="hoy-lista"><div class="hoy-lista-cab"><h2 class="a-h2">Para hoy</h2>${urgentes.length ? `<span class="hoy-n a-num">${urgentes.length}</span>` : ''}
              ${deOtros ? `<div class="a-seg hoy-quien" role="group" aria-label="De quién"><button type="button" data-mios="0" aria-pressed="${!mios}">Todo</button><button type="button" data-mios="1" aria-pressed="${mios}">Lo mío</button></div>` : ''}</div>
              ${L.length ? `<ol class="pends">${salen.map((x, i) => filaPendiente(x, i === 0)).join('')}</ol>` : SIN_NADA(true)}
              ${L.length > CUANTOS ? `<button type="button" class="hoy-demas" data-demas>${todos ? 'Ver menos' : `Ver los demás, son ${L.length - CUANTOS}`}</button>` : ''}</section>`
              : ''
          }
        </div>
        <div class="hoy-van">
          <div class="crm-fichas">
            ${ficha('azul', 'puertas', '/crm/prospectos', prospectos.filter((p) => !['cliente', 'perdido', 'pausa'].includes(p.etapa)).length, 'Negocios en proceso')}
            ${ficha('amarillo', 'agentes', '/crm/prospectos?e=cliente', prospectos.filter((p) => p.etapa === 'cliente').length, 'Clientes')}
            ${ficha('verde', 'billetes', '/crm/cobranza', r.cobradoMes, 'Cobrado este mes', 'dinero')}
            ${ficha('rojo', 'cobro', '/crm/cobranza', r.vencidas.length + r.porVencer.length, 'Por cobrar o por vencer')}
          </div>
          ${total ? laMeta() : ''}
        </div>
      </div>
      ${
        total
          ? `<section class="a-seccion">${cabHoy('Los próximos días', 'Ver la agenda', '/crm/agenda')}
        ${citas.length ? porDia.map(([d, l]) => `<p class="hoy-dia">${esc(mayus(fecha(d, 'larga')))}<span>${esc(relativo(d))}</span></p><div class="a-lista">${l.map(filaCita).join('')}</div>`).join('') : `<p class="hoy-nada">No hay citas en los próximos siete días. <button type="button" class="a-enlace" data-nueva-cita>Apartar una</button></p>`}
      </section>`
          : ''
      }`
    },
    {
      despues(main) {
        puesto = main
        proyecta(main)
        acomoda(main)
      },
    },
  )

  /** Las filas suben a su lugar nuevo; la que se resolvió se tacha y se va. */
  function acomoda(main) {
    const viejas = antes
    antes = null
    const ul = main.querySelector('.pends')
    if (!viejas || !ul || reducido) return
    const nuevas = [...ul.querySelectorAll('[data-pend]')]
    const estan = new Set(nuevas.map((f) => f.dataset.pend))
    nuevas.forEach((f) => {
      const v = viejas.get(f.dataset.pend)
      if (!v) gsap.fromTo(f, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'expo.out', delay: 0.12, clearProps: 'transform,opacity,visibility' })
      else if (Math.abs(v.y - f.offsetTop) > 1) gsap.fromTo(f, { y: v.y - f.offsetTop }, { y: 0, duration: 0.55, ease: 'expo.inOut', delay: 0.1, clearProps: 'transform' })
    })
    for (const [id, v] of viejas) {
      if (estan.has(id) || !v.el.dataset.va) continue
      const c = v.el
      c.classList.add('pend--sale')
      c.style.top = `${v.y}px`
      ul.appendChild(c)
      gsap.timeline({ onComplete: () => c.remove() }).to(c, { x: 36, autoAlpha: 0, duration: 0.42, ease: 'power2.in' }, 0.16)
    }
  }

  const buscaP = (b) => {
    const id = b.closest('[data-pend]').dataset.pend
    return pendientes().find((x) => x.id === id)
  }
  const sale = (b) => (b.closest('[data-pend]').dataset.va = '1')
  const q = [
    ...acciones(m.main),
    alTocar(m.main, '[data-haz]', (b) => {
      const x = buscaP(b)
      if (!x) return
      sale(b)
      haz(x, x[b.dataset.haz])
    }),
    alTocar(m.main, '[data-luego]', (b) => {
      const x = buscaP(b)
      if (!x) return
      sale(b)
      dejaParaManana(x)
      m.repinta()
      aviso('Mañana vuelve a salir.')
    }),
    alTocar(m.main, '[data-demas]', () => {
      todos = !todos
      m.repinta()
    }),
    alTocar(m.main, '[data-mios]', (b) => {
      mios = b.dataset.mios === '1'
      try {
        localStorage.setItem('soma.mios', mios ? '1' : '0')
      } catch {}
      m.repinta()
    }),
    alTocar(m.main, '[data-nueva-cita]', () => editarCita()),
    alTocar(m.main, '[data-anotar]', () => haz({}, { hace: 'anotar' })),
    alTocar(m.main, '[data-alistar]', (b) => {
      const p = pasos().find((x) => x.id === b.closest('[data-alista]').dataset.alista)
      if (p.hace === 'instalar') instalar().then(() => m.repinta())
      else haz({}, p)
    }),
    alTocar(m.main, '[data-saltar]', (b) => {
      saltar(b.closest('[data-alista]').dataset.alista)
      m.repinta()
    }),
  ]
  // si ya hay permiso, la ruta dice qué tan cerca está el siguiente
  if (store.lista('prospectos', (p) => p.ubicacion?.lat && (p.etapa || 'nuevo') === 'nuevo').length) ubicame().then((l) => l && m.repinta())
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

export { ir }
