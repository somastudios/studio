import { store } from '../data/store.js'
import { alTocar } from '../app/vista.js'
import { esc, relativo } from '../app/util.js'
import { distancia, metros } from '../app/mapa.js'
import { ETAPAS } from '../data/esquema.js'
import { marco } from './marco.js'
import { vineta } from './vinetas.js'
import { cab, chipEtapa, giro, vacio } from './vistas.js'
import { CORTO } from './camino.js'
import { ASPECTO } from './fila.js'
import { anotarNegocio } from './captura.js'
import { ico } from './iconos.js'
import { miLugar, pendientes, siguientePaso } from './pendientes.js'
import { dlgRuta, ubicame } from './ruta.js'
import { boil, P } from '../core/boil.js'

// Prospectos: todos los negocios, primero los que necesitan algo. Cada renglón dice qué sigue.

const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function vistaProspectos({ consulta = {} } = {}) {
  let filtro = ETAPAS.some((e) => e.id === consulta.e) ? consulta.e : ''
  let busca = ''

  const m = marco('prospectos', (main) => {
    const todos = store.lista('prospectos')
    const toca = pendientes()
    const yo = miLugar()
    const cuenta = (id) => todos.filter((p) => (p.etapa || 'nuevo') === id).length
    const ALFINAL = { pausa: 1, perdido: 2 }
    const lista = todos
      .filter((p) => !filtro || (p.etapa || 'nuevo') === filtro)
      .map((p) => ({ p, x: siguientePaso(p, toca)[0], lejos: yo && p.ubicacion?.lat ? distancia(yo, p.ubicacion) : Infinity }))
      .map((r) => ({ ...r, urge: r.x.nivel < 2 && toca.includes(r.x) ? r.x.nivel : 2 }))
      .sort((a, b) =>
        filtro === 'nuevo'
          ? a.lejos - b.lejos || (b.p.actualizado || '').localeCompare(a.p.actualizado || '')
          : (ALFINAL[a.p.etapa] || 0) - (ALFINAL[b.p.etapa] || 0) || a.urge - b.urge || (b.p.actualizado || '').localeCompare(a.p.actualizado || ''),
      )
    const fila = ({ p, x, urge, lejos }) => {
      const fuera = ['pausa', 'perdido'].includes(p.etapa)
      const cerca = isFinite(lejos) && (p.etapa || 'nuevo') === 'nuevo' ? `, está ${metros(lejos)}` : ''
      const que = fuera || x.que === 'bien' ? `Movido ${relativo(p.actualizado)}` : `${x.d}${cerca}`
      return `<a class="a-item pros" href="#/crm/prospecto/${p.id}" data-txt="${esc(plano(`${p.negocio} ${p.contacto || ''} ${giro(p)} ${p.direccion || ''} ${p.telefono || ''}`))}">
        <span><span class="a-item-t">${esc(p.negocio)}</span><br><span class="a-item-s">${esc(giro(p))}${p.contacto ? ` · ${esc(p.contacto)}` : ''}</span></span>
        <span class="pros-sigue ${urge === 0 ? 'es-tarde' : urge === 1 ? 'es-hoy' : ''}">${fuera || x.que === 'bien' ? '' : `<i class="pros-punto pros-punto--${ASPECTO[x.que][1]}"></i>`}<span>${esc(que)}</span></span>
        ${chipEtapa(p.etapa)}
      </a>`
    }
    main.innerHTML = `
      ${cab({
        k: todos.length ? `${todos.length} en total` : '',
        t: 'Prospectos',
        emblema: vineta('prospectos'),
        acc: `<button type="button" class="a-btn hoy-boton" data-anotar>${ico('local')}<span>Anotar un negocio</span></button>${cuenta('nuevo') ? `<button type="button" class="a-btn hoy-boton" data-ruta>${ico('ruta')}<span>Salir a visitar</span></button>` : ''}`,
      })}
      <div class="crm-embudo" role="group" aria-label="Filtrar por etapa">
        <svg class="crm-embudo-linea" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">${boil(P.line(0, 5, 1000, 5, 18), { amp: 1.4, seed: 710 })}</svg>
        ${ETAPAS.slice(0, 5)
          .map((e, i) => `<button type="button" class="crm-nodo ${cuenta(e.id) ? '' : 'es-cero'}" data-f="${e.id}" aria-pressed="${filtro === e.id}"><span class="crm-nodo-aro"><svg viewBox="0 0 48 48" aria-hidden="true">${boil(P.circle(24, 24, 21, 14), { amp: 0.45, attrs: 'stroke-width="1.7"', seed: 720 + i })}</svg><b class="a-num">${cuenta(e.id)}</b></span><span class="a-k">${CORTO[e.id]}</span></button>`)
          .join('')}
      </div>
      ${
        todos.length
          ? `<div class="a-fila crm-filtros">
        <label class="pros-busca">${ico('buscar')}<input class="a-in crm-busca" data-busca type="search" placeholder="Buscar un negocio" aria-label="Buscar un negocio" autocomplete="off" value="${esc(busca)}" /></label>
        <div class="a-fila">
          <button type="button" class="a-chip a-chip--liso crm-f" data-f="" aria-pressed="${!filtro}">Todos · ${todos.length}</button>
          ${ETAPAS.slice(5).filter((e) => cuenta(e.id)).map((e) => `<button type="button" class="a-chip a-chip--liso crm-f" data-f="${e.id}" aria-pressed="${filtro === e.id}">${e.nombre} · ${cuenta(e.id)}</button>`).join('')}
        </div>
      </div>
      ${lista.length ? `<div class="a-lista pros-lista" data-cuerpo>${lista.map(fila).join('')}</div>` : vacio(filtro === 'nuevo' ? 'No hay negocios por visitar' : 'No hay nadie en esta etapa', filtro === 'nuevo' ? 'Podrías salir a anotar los que veas por la calle, con su foto basta.' : 'Los negocios llegarán aquí conforme avancen.')}
      <div data-nadie hidden>${vacio('No hay nada con ese nombre', 'Deberías probar con otra palabra, o anotarlo si es nuevo.')}</div>`
          : vacio('Todavía no tienes negocios', 'Anota los que veas por la calle con su nombre y una foto, después solo tendrás que visitarlos.', '<button type="button" class="a-btn a-btn--pri" data-anotar>Anotar el primero</button>')
      }`
    filtra(main)
  })

  /** Buscar esconde renglones en su lugar: así no se pierde el teclado del teléfono. */
  function filtra(main) {
    const q = plano(busca).trim()
    let n = 0
    main.querySelectorAll('.pros').forEach((f) => {
      const va = !q || q.split(/\s+/).every((w) => f.dataset.txt.includes(w))
      f.hidden = !va
      if (va) n++
    })
    const nadie = main.querySelector('[data-nadie]')
    if (nadie) nadie.hidden = !q || n > 0
    const caja = main.querySelector('.pros-lista')
    if (caja) caja.hidden = !!q && n === 0
  }
  const alEscribir = (e) => {
    if (!e.target.matches('[data-busca]')) return
    busca = e.target.value
    filtra(m.main)
  }
  m.main.addEventListener('input', alEscribir)
  const q = [
    alTocar(m.main, '[data-f]', (b) => {
      filtro = filtro === b.dataset.f ? '' : b.dataset.f
      m.repinta({ tab: true })
    }),
    alTocar(m.main, '[data-anotar]', () => anotarNegocio()),
    alTocar(m.main, '[data-ruta]', () => dlgRuta()),
  ]
  if (store.lista('prospectos', (p) => p.ubicacion?.lat && (p.etapa || 'nuevo') === 'nuevo').length) ubicame().then((l) => l && m.repinta())
  return () => {
    m.main.removeEventListener('input', alEscribir)
    q.forEach((f) => f())
    m.cerrar()
  }
}
