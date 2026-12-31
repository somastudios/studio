import { store } from '../data/store.js'
import { aviso } from '../app/capas.js'
import { alTocar } from '../app/vista.js'
import { copiar, enlaceWhatsApp, esc, sinAcentos } from '../app/util.js'
import { NICHOS, nicho as nichoDe } from '../content/nichos/index.js'
import { SOL, SOLUCIONES } from '../content/soluciones.js'
import { MODS } from '../demos/index.js'
import { abrirDemo, montarDemo } from '../demos/host.js'
import { base, mensaje } from './cobranza.js'
import { avisar } from './dialogos.js'
import { emblemaGiro } from './emblemas.js'
import { ico } from './iconos.js'
import { marco } from './marco.js'
import { cab } from './vistas.js'

// «Demos»: todo lo que se le puede enseñar a un negocio, con su giro y su nombre puestos. Cada
// tarjeta trae la pantalla de verdad, viva. Al tocarla se abre en grande, y de ahí se le manda para
// que la pruebe en su teléfono.
//
//   #/demos              eliges el giro y el nombre
//   #/demos?p=<id>       las de un negocio: primero lo que resuelve lo que dijo en la visita

/** Una demo puede servir a varias soluciones: aquí va una sola vez, con el nombre de la primera. */
const DEMOS = Object.values(
  SOLUCIONES.reduce((m, s) => {
    const { modulo, vista } = s.demo
    const k = `${modulo}/${vista}`
    if (MODS[modulo]?.vistas?.[vista]) (m[k] ||= { k, modulo, vista, t: s.nombre, d: MODS[modulo].vistas[vista].titulo, aparato: MODS[modulo].vistas[vista].dispositivo || 'telefono', txt: '' }).txt += sinAcentos(` ${s.nombre} ${MODS[modulo].nombre} ${MODS[modulo].vistas[vista].titulo}`)
    return m
  }, {}),
)
const deSol = (id) => (SOL[id] ? `${SOL[id].demo.modulo}/${SOL[id].demo.vista}` : null)

/** Las demos en el orden en que conviene enseñarlas: [{ t, d, L }] */
function ordena(giro, p) {
  const puestas = new Set()
  const toma = (claves) => [...new Set(claves)].filter((k) => k && !puestas.has(k) && puestas.add(k)).map((k) => DEMOS.find((x) => x.k === k)).filter(Boolean)
  const rutas = (x) => (x?.rutas || []).map((r) => deSol(r.sol))
  const suyo = p ? store.lista('hallazgos', { prospecto_id: p.id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)) : []
  // de cada problema, primero la solución que eligió y luego las otras que lo resuelven
  const dijo = toma([...suyo.map((h) => deSol(h.elegida)), ...suyo.flatMap((h) => rutas(giro.problemas.find((x) => x.id === h.problema_id)))])
  const problemas = [...giro.problemas].sort((a, b) => (b.frecuente ? 1 : 0) - (a.frecuente ? 1 : 0))
  return [
    { t: 'Por lo que te dijo', L: dijo },
    { t: giro.id === 'general' ? 'Las que más sirven' : `Para ${giro.plural || giro.nombre.toLowerCase()}`, L: toma(problemas.flatMap(rutas)) },
    { t: 'De otros giros', L: toma(DEMOS.map((x) => x.k)) },
  ].filter((g) => g.L.length)
}

/** El enlace público de una demo: es la misma pantalla, con datos de ejemplo. */
export const enlaceDemo = ({ modulo, vista }, giro, negocio) => `${base()}#/demo/${modulo}/${vista}?n=${encodeURIComponent(giro)}&b=${encodeURIComponent(negocio)}`

export function vistaDemos({ consulta }) {
  const P = () => (consulta.p ? store.uno('prospectos', consulta.p) : null)
  let giro = P()?.nicho || consulta.n || 'restaurante'
  let nombre = P()?.negocio || consulta.b || 'La Casona'
  let busca = ''
  const N = () => nichoDe(giro)
  // con su propia operación si ya se le puso: su carta, sus mesas y su gente
  const operacion = () => (P()?.nicho === giro ? P().operacion : null)

  const tarjeta = (x) => `<article class="dem" data-txt="${esc(x.txt)}">
      <div class="dem-v dem-v--${x.aparato}" data-mini="${x.k}" inert aria-hidden="true"><div class="dem-d"></div></div>
      <button type="button" class="dem-abre" data-demo="${x.k}"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></button>
    </article>`

  function pintar(main) {
    const p = P()
    main.innerHTML = `
      <p class="a-k crm-miga">${p ? `<a class="a-enlace" href="#/crm/prospectos">Prospectos</a> / <a class="a-enlace" href="#/crm/prospecto/${esc(p.id)}">${esc(p.negocio)}</a>` : '<a class="a-enlace" href="#/crm/ajustes">Ajustes</a>'}</p>
      ${cab({
        t: p ? 'Sus demos' : 'Demos',
        emblema: emblemaGiro(giro),
        extra: `<p class="hoy-lectura op-lectura">${p ? `Ya traen el nombre de ${esc(p.negocio)}. Abre una para enseñársela o para mandársela a su teléfono.` : 'Elige un giro y ponles el nombre del negocio, así las verá el dueño.'}</p>`,
        acc: p ? `<a class="a-btn hoy-boton" href="#/crm/prospecto/${esc(p.id)}/operacion">${ico('lapiz')}Ponerle sus datos</a>` : '',
      })}
      <div class="dem-barra">
        ${p ? '' : `<label class="a-campo"><span>Giro</span><select class="a-in" data-giro>${NICHOS.map((x) => `<option value="${esc(x.id)}" ${x.id === giro ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
        <label class="a-campo"><span>Nombre del negocio</span><input class="a-in" data-nombre value="${esc(nombre)}" autocomplete="off" /></label>`}
        <label class="pros-busca">${ico('buscar')}<input class="a-in" type="search" data-busca placeholder="Buscar una demo" aria-label="Buscar una demo" value="${esc(busca)}" autocomplete="off" /></label>
      </div>
      <div data-cuerpo>
        ${ordena(N(), p)
          .map((g) => `<section class="a-seccion dem-grupo"><div class="a-seccion-cab"><h2 class="a-h2">${esc(g.t)}</h2></div><div class="dem-rejilla">${g.L.map(tarjeta).join('')}</div></section>`)
          .join('')}
        <p class="a-vacio dem-nada" hidden>No hay una demo con ese nombre, deberías probar con otra palabra.</p>
      </div>`
  }

  // ── Las pantallas vivas: solo las que se ven, y se arman de una en una para no trabar ──
  let vivas = new Map()
  let cola = []
  let turno = 0
  let ojo = null
  const apaga = (v) => {
    cola = cola.filter((x) => x !== v)
    vivas.get(v)?.destruir()
    vivas.delete(v)
    v.classList.remove('es-viva')
  }
  const sigue = () => {
    clearTimeout(turno)
    if (!cola.length) return
    turno = setTimeout(() => {
      const v = cola.shift()
      if (v?.isConnected && !vivas.has(v)) {
        const [modulo, vista] = v.dataset.mini.split('/')
        vivas.set(v, montarDemo(v.firstElementChild, { modulo, vista, negocio: nombre, nicho: N(), operacion: operacion(), mini: true }))
        requestAnimationFrame(() => v.classList.add('es-viva'))
      }
      sigue()
    }, 24)
  }
  const limpia = () => {
    ojo?.disconnect()
    clearTimeout(turno)
    ;[...vivas.keys()].forEach(apaga)
    cola = []
  }
  function monta(main) {
    limpia()
    // lo que de verdad se desliza cambia entre laptop y teléfono
    const rueda = [main.closest('.crm-main'), document.getElementById('app')].find((e) => e && /auto|scroll/.test(getComputedStyle(e).overflowY)) || null
    ojo = new IntersectionObserver(
      (E) => {
        E.forEach(({ target: v, isIntersecting: si }) => (si ? !vivas.has(v) && !cola.includes(v) && cola.push(v) : apaga(v)))
        sigue()
      },
      { root: rueda, rootMargin: '40% 0px' },
    )
    main.querySelectorAll('[data-mini]').forEach((v) => ojo.observe(v))
    filtra(main)
  }
  function filtra(main) {
    const partes = sinAcentos(busca).trim().split(/\s+/).filter(Boolean)
    main.querySelectorAll('.dem').forEach((t) => (t.hidden = !partes.every((w) => t.dataset.txt.includes(w))))
    main.querySelectorAll('.dem-grupo').forEach((g) => (g.hidden = !g.querySelector('.dem:not([hidden])')))
    main.querySelector('.dem-nada').hidden = !!main.querySelector('.dem:not([hidden])')
  }

  const m = marco(P() ? 'prospectos' : 'ajustes', pintar, { despues: monta, quieto: true })

  function abre(k) {
    const x = DEMOS.find((y) => y.k === k)
    const p = P()
    const capa = abrirDemo({
      titulo: x.t,
      sub: x.d,
      modulo: x.modulo,
      vista: x.vista,
      negocio: nombre,
      nicho: N(),
      operacion: operacion(),
      pie: `<button type="button" class="cd-b cd-b--pri" data-manda>${ico('mensaje')}Mandársela</button><button type="button" class="cd-b" data-copia>Copiar enlace</button>`,
    })
    const enlace = enlaceDemo(x, giro, nombre)
    capa.el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-copia]')) return aviso((await copiar(enlace)) ? 'Enlace copiado.' : 'No se pudo copiar.')
      if (!e.target.closest('[data-manda]')) return
      const t = mensaje('demo', { prospecto: p || { negocio: nombre }, enlace, demo: x.t })
      const texto = t.includes(enlace) ? t : `${t}\n\n${enlace}`
      if (p) return avisar({ prospecto: p, tipo: 'demo', texto })
      // sin un negocio guardado, WhatsApp pregunta a quién
      window.open(enlaceWhatsApp('', texto), '_blank', 'noopener')
    })
  }

  const cambio = (e) => {
    if (e.target.matches('[data-giro]')) giro = e.target.value
    else if (e.target.matches('[data-nombre]')) nombre = e.target.value.trim() || 'La Casona'
    else return
    history.replaceState(null, '', `#/demos?n=${encodeURIComponent(giro)}&b=${encodeURIComponent(nombre)}`)
    m.repinta({ tab: true })
  }
  const escribe = (e) => {
    // el nombre se guarda conforme se escribe: al elegir el giro la lista se vuelve a pintar en el siguiente cuadro, y si ese
    // cuadro llegaba tarde se perdía lo que ya se había escrito
    if (e.target.matches('[data-nombre]')) nombre = e.target.value.trim() || 'La Casona'
    if (!e.target.matches('[data-busca]')) return
    busca = e.target.value
    filtra(m.main)
  }
  m.main.addEventListener('change', cambio)
  m.main.addEventListener('input', escribe)
  const quita = alTocar(m.main, '[data-demo]', (b) => abre(b.dataset.demo))
  return () => {
    limpia()
    m.main.removeEventListener('change', cambio)
    m.main.removeEventListener('input', escribe)
    quita()
    m.cerrar()
  }
}
