import { irisA, reducido } from '../app/transicion.js'
import { abrirApp, alTocar } from '../app/vista.js'
import { ir } from '../app/router.js'
import { aviso } from '../app/capas.js'
import { ahora, dia, esc, fecha, sinAcentos } from '../app/util.js'
import { distancia, enOrden, metros } from '../app/mapa.js'
import { store } from '../data/store.js'
import { NICHO, NICHOS, nicho as nichoPorId } from '../content/nichos/index.js'
import { FAMILIAS } from '../content/base.js'
import { adivinaGiro } from '../content/adivina.js'
import { icoNicho } from '../icons/render.js'
import { grabadora } from '../visita1/grabadora.js'
import { girosFrecuentes } from '../crm/captura.js'
import { miLugar, yo } from '../crm/pendientes.js'
import { ubicame } from '../crm/ruta.js'
import { ico } from '../crm/iconos.js'
import { cajaFachada, montaFachada } from './fachada.js'
import { antesDeEntrar } from './antes.js'

// «Nueva visita»: lo que se prepara en la banqueta, antes de tocar la puerta. A un lado, qué
// negocio es y quién va; al otro, su fachada, que se pinta con lo que se va eligiendo. Si el
// negocio ya estaba anotado, son dos toques. Con ?p=<id> se abre con ese negocio puesto.

const VAN = 'soma.van'
const tactil = () => matchMedia('(pointer: coarse)').matches

/** Los de la última vez; la primera, todos. */
function quienesFueron(personas) {
  let van = []
  try {
    van = JSON.parse(localStorage.getItem(VAN) || '[]')
  } catch {}
  van = personas.filter((p) => van.includes(p.id)).map((p) => p.id)
  return van.length ? van : personas.slice(0, 2).map((p) => p.id)
}

/** A los que toca ir: primero las citas de hoy, luego los que faltan, del más cercano al más lejano. */
function porVisitar(n = 4) {
  const hoy = dia()
  const citas = store
    .lista('citas', (c) => c.tipo === 'visita1' && c.inicio && dia(c.inicio) === hoy && !['cancelada', 'hecha'].includes(c.estado))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map((c) => ({ p: store.uno('prospectos', c.prospecto_id), d: `Hoy a las ${fecha(c.inicio, 'hora')}` }))
    .filter((x) => x.p)
  const ya = new Set(citas.map((x) => x.p.id))
  const aqui = miLugar()
  const faltan = enOrden(store.lista('prospectos', (p) => (p.etapa || 'nuevo') === 'nuevo' && !ya.has(p.id)), aqui).map((p) => ({
    p,
    d: aqui && p.ubicacion?.lat ? metros(distancia(aqui, p.ubicacion)) : p.nicho_otro || NICHO[p.nicho]?.nombre || 'Falta su giro',
  }))
  return [...citas, ...faltan].slice(0, n)
}

export function vistaPresala({ consulta }) {
  const app = abrirApp({ tema: 'paper', titulo: 'Nueva visita · Soma' })
  const previo = consulta.p ? store.uno('prospectos', consulta.p) : null
  const personas = store.ajuste('presentadores') || []
  const soy = yo()
  const st = {
    negocio: previo?.negocio || '',
    nicho: previo?.nicho || '',
    otro: previo?.nicho_otro || '',
    elegido: !!previo?.nicho, // el giro lo puso alguien: ya no se adivina
    todos: false,
    van: new Set(quienesFueron(personas)),
    graba: false,
    filtro: '',
  }
  if (soy) st.van.add(soy)

  const conocido = () => previo || store.lista('prospectos', (p) => st.negocio.trim() && sinAcentos(p.negocio.trim()) === sinAcentos(st.negocio.trim()))[0] || null
  const falta = () => (!st.negocio.trim() ? 'Falta el nombre del negocio.' : !st.nicho ? 'Falta elegir el tipo de negocio.' : '')
  const $ = (s) => app.querySelector(s)

  // ── Lo que cambia ──
  const boton = (n) => `<button type="button" class="ps-nicho ${st.nicho === n.id ? 'vivo' : ''}" data-nicho="${esc(n.id)}" aria-pressed="${st.nicho === n.id}">${icoNicho(n.icono)}<span>${esc(st.todos ? n.nombre : n.nombre.split(/ o |, /)[0])}</span></button>`

  function pintaGiros() {
    const f = sinAcentos(st.filtro.trim())
    const z = $('.ps-giros')
    if (!st.todos) {
      const pocos = girosFrecuentes(8)
      if (st.nicho && !pocos.includes(st.nicho)) pocos[7] = st.nicho
      z.innerHTML = `<div class="ps-rejilla">${pocos.map((id) => boton(NICHO[id])).join('')}</div>`
      return
    }
    const grupos = FAMILIAS.map((fam) => ({ fam, lista: NICHOS.filter((n) => n.familia === fam.id && (!f || sinAcentos(`${n.nombre} ${n.plural}`).includes(f) || adivinaGiro(st.filtro) === n.id)) })).filter((g) => g.lista.length)
    z.innerHTML = grupos.map(({ fam, lista }) => `<div class="ps-fam"><h3>${esc(fam.nombre)}</h3><div class="ps-rejilla">${lista.map(boton).join('')}</div></div>`).join('') || '<p class="a-p">No hay un giro con ese nombre, deberías elegir «Otro giro».</p>'
  }

  // Solo «Otro giro» pide algo más: a qué se dedica.
  function pintaOtro() {
    const z = $('.ps-otro')
    if (z.hidden === (st.nicho !== 'general') && z.firstChild) return
    z.hidden = st.nicho !== 'general'
    if (!z.hidden) z.innerHTML = `<label class="a-campo"><span>¿A qué se dedica?</span><input class="a-in" data-otro value="${esc(st.otro)}" placeholder="Por ejemplo: vivero, imprenta, purificadora" /></label>`
  }

  function pintaLista() {
    const z = $('.ps-faltan')
    if (!z) return
    const L = porVisitar()
    z.hidden = !L.length
    z.innerHTML = L.map(({ p, d }) => `<button type="button" class="ps-uno" data-p="${esc(p.id)}" aria-pressed="${conocido()?.id === p.id}"><span class="ps-uno-ico">${icoNicho(NICHO[p.nicho]?.icono || 'general')}</span><span><b>${esc(p.negocio)}</b><small>${esc(d)}</small></span></button>`).join('')
  }

  function pintaAntes() {
    const z = $('.ps-antes')
    z.classList.toggle('es-vacia', !st.nicho)
    z.innerHTML = antesDeEntrar(st.nicho) || '<p>Elige el tipo de negocio y aquí saldrá cómo empezar la plática y en qué fijarte.</p>'
  }

  let listo = false
  function pintaPie() {
    const c = conocido()
    $('.ps-conocido').textContent = c && !previo && c.etapa !== 'nuevo' ? 'Este negocio ya tiene expediente, la visita se sumará a su historial.' : ''
    app.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === c?.id)))
    const que = falta()
    $('[data-empezar]').disabled = !!que
    $('.ps-falta').textContent = que || (tactil() ? 'Se abrirá a pantalla completa. Si se acaba antes, toca «Salir» hasta arriba.' : 'Se abrirá a pantalla completa. Si se acaba antes, presiona Escape dos veces.')
    if (!que !== listo) local.listo((listo = !que))
  }

  let reloj = 0
  /** La fachada espera a que dejes de escribir: pintarla en cada letra trabaría al teléfono. */
  function pintaFachada(espera = 0) {
    clearTimeout(reloj)
    const pinta = () => {
      const n = st.nicho ? nichoPorId(st.nicho) : null
      local.pon({ negocio: st.negocio.trim() || 'Su negocio', giro: n?.id || 'general', familia: n?.familia || 'otro', icono: n?.icono || 'general' })
      $('.ps-vista').classList.toggle('es-vacia', !st.negocio.trim())
    }
    espera ? (reloj = setTimeout(pinta, espera)) : pinta()
  }

  app.innerHTML = `
    <div class="ps piel">
      <header class="ps-cab"><a class="ps-volver" href="#/crm">${ico('ir')}<span>Volver al CRM</span></a></header>
      <div class="ps-lado">
        ${cajaFachada()}
        <aside class="ps-antes" aria-label="Antes de entrar"></aside>
      </div>
      <div class="ps-hoja">
        <h1 class="a-h1 ps-h">Nueva visita</h1>

        <section class="ps-paso">
          <label class="ps-t" for="ps-negocio">¿A dónde vas?</label>
          <input id="ps-negocio" class="a-in ps-negocio" value="${esc(st.negocio)}" placeholder="Nombre del negocio" autocomplete="off" autocapitalize="words" enterkeyhint="done" ${previo ? 'readonly' : ''} />
          <p class="a-ayuda ps-conocido" role="status"></p>
          ${previo ? '<a class="a-enlace ps-cambia" href="#/presala">Es otro negocio</a>' : '<div class="ps-faltan" role="group" aria-label="Los que faltan por visitar" hidden></div>'}
        </section>

        <section class="ps-paso">
          <div class="ps-paso-cab"><h2 class="ps-t">¿Qué tipo de negocio es?</h2><button type="button" class="a-enlace" data-todos>Ver todos</button></div>
          <input class="a-in ps-buscar" type="search" placeholder="Buscar un giro" aria-label="Buscar un giro" hidden />
          <div class="ps-giros"></div>
          <div class="ps-otro" hidden></div>
        </section>

        <section class="ps-paso">
          <h2 class="ps-t">¿Quién va?</h2>
          <div class="ps-van">${personas.map((p) => `<button type="button" class="ps-persona" data-va="${esc(p.id)}" aria-pressed="${st.van.has(p.id)}"><i>${ico('listo')}</i>${esc(p.nombre)}</button>`).join('')}</div>
          <label class="a-sw ps-graba"><input type="checkbox" data-graba ${grabadora.soportada ? '' : 'disabled'} /><i></i><span><b>Grabar la conversación</b><small class="ps-mic">${grabadora.soportada ? 'Deberías pedirle permiso antes, después podrás repasar qué le interesó.' : 'Este navegador no permite grabar audio.'}</small></span></label>
        </section>

        <footer class="ps-pie">
          <button type="button" class="a-btn a-btn--pri a-btn--g" data-empezar>Empezar</button>
          <p class="a-ayuda ps-falta" role="status"></p>
        </footer>
      </div>
    </div>`

  const local = montaFachada($('.ps-vista .tv'), { gente: personas, reducido })
  local.van([...st.van])
  pintaGiros()
  pintaOtro()
  pintaAntes()
  pintaLista()
  pintaFachada()
  pintaPie()
  if (!previo && !tactil()) $('#ps-negocio').focus()
  // con permiso de ubicación, los más cercanos suben sin preguntar nada
  ubicame().then((l) => l && app.contains($('.ps-faltan')) && pintaLista())

  // ── Lo que se toca ──
  function elegir(id, porAlguien = true) {
    if (porAlguien) st.elegido = !!id
    if (id === st.nicho) return
    st.nicho = id
    pintaGiros()
    pintaOtro()
    pintaAntes()
    pintaPie()
    pintaFachada()
  }
  const alEscribir = (e) => {
    const t = e.target
    if (t.id === 'ps-negocio') {
      st.negocio = t.value
      const c = conocido()
      if (c?.nicho) elegir(c.nicho, false)
      else if (!st.elegido) elegir(adivinaGiro(st.negocio), false)
      pintaFachada(320)
    } else if (t.matches('.ps-buscar')) {
      st.filtro = t.value
      pintaGiros()
    } else if (t.matches('[data-otro]')) st.otro = t.value
    pintaPie()
  }
  const alCambiar = async (e) => {
    if (!e.target.matches('[data-graba]')) return
    st.graba = e.target.checked
    if (!st.graba) return grabadora.soltar()
    const nota = $('.ps-mic')
    if (await grabadora.pedirPermiso()) return void (nota.textContent = 'El micrófono está listo, empezará a grabar con la presentación.')
    st.graba = e.target.checked = false
    nota.textContent = 'El navegador bloqueó el micrófono, revisa el permiso e inténtalo de nuevo.'
  }
  const alTeclear = (e) => {
    if (e.key !== 'Enter') return
    if (e.target.id === 'ps-negocio') e.target.blur()
    if (e.target.matches('.ps-buscar')) $('.ps-giros [data-nicho]')?.click()
  }
  const vivo = (e) => {
    const b = e.target.closest?.('.ps-nicho')
    b?.classList.toggle('vivo', e.type === 'pointerover' || b.getAttribute('aria-pressed') === 'true')
  }
  const oye = { input: alEscribir, change: alCambiar, keydown: alTeclear, pointerover: vivo, pointerout: vivo }
  for (const [k, f] of Object.entries(oye)) app.addEventListener(k, f)

  const q = [
    alTocar(app, '[data-nicho]', (b) => elegir(b.dataset.nicho)),
    alTocar(app, '[data-todos]', (b) => {
      st.todos = !st.todos
      st.filtro = ''
      b.textContent = st.todos ? 'Ver menos' : 'Ver todos'
      const busca = $('.ps-buscar')
      busca.hidden = !st.todos
      busca.value = ''
      pintaGiros()
      if (st.todos && !tactil()) busca.focus()
    }),
    alTocar(app, '[data-p]', (b) => {
      const p = store.uno('prospectos', b.dataset.p)
      st.negocio = $('#ps-negocio').value = p.negocio
      st.otro = p.nicho_otro || ''
      elegir(p.nicho || adivinaGiro(p.negocio))
      pintaFachada()
      pintaPie()
    }),
    alTocar(app, '[data-va]', (b) => {
      const id = b.dataset.va
      st.van.has(id) && st.van.size > 1 ? st.van.delete(id) : st.van.add(id)
      app.querySelectorAll('[data-va]').forEach((x) => x.setAttribute('aria-pressed', String(st.van.has(x.dataset.va))))
      local.van([...st.van])
    }),
    alTocar(app, '[data-empezar]', (b, e) => {
      if (falta()) return aviso(falta())
      try {
        localStorage.setItem(VAN, JSON.stringify([...st.van]))
      } catch {}
      const c = conocido()
      const prospecto = store.guardar('prospectos', { ...(c ? { id: c.id } : { etapa: 'nuevo' }), negocio: st.negocio.trim(), nicho: st.nicho, nicho_otro: st.nicho === 'general' ? st.otro.trim() || null : null })
      const visita = store.guardar('visitas', { prospecto_id: prospecto.id, tipo: 1, inicio: ahora(), presentadores: [...st.van], graba: st.graba, estado: 'en_curso', datos: {} })
      b.disabled = true
      document.documentElement.requestFullscreen?.().catch(() => {})
      // la tinta sale del botón y cubre todo: lo siguiente que se ve ya es para el cliente
      const r = b.getBoundingClientRect()
      irisA({ x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2 }, 'ink', () => ir(`/visita/${visita.id}`))
    }),
  ]

  return () => {
    clearTimeout(reloj)
    local.quita()
    q.forEach((f) => f())
    for (const [k, f] of Object.entries(oye)) app.removeEventListener(k, f)
  }
}
