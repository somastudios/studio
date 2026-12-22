import { store } from '../data/store.js'
import { ir } from '../app/router.js'
import { aviso, dialogo } from '../app/capas.js'
import { esc } from '../app/util.js'
import { NICHO } from '../content/nichos/index.js'
import { comoLlegar, distancia, dondeEstoy, enOrden, metros, PORQUE, rutaPorVarios, tieneLugar, yaDioPermiso } from '../app/mapa.js'
import { estoyEn, miLugar } from './pendientes.js'
import { ico } from './iconos.js'

// Salir a visitar: los negocios que faltan, del más cercano al más lejano, y la ruta completa en
// Google Maps. La ubicación solo se usa aquí, para ordenar.

const porVisitar = () => store.lista('prospectos', (p) => (p.etapa || 'nuevo') === 'nuevo')

/** Pregunta dónde está solo si ya hay permiso o si alguien lo pidió. */
export async function ubicame({ pedir = false } = {}) {
  if (!pedir && !(await yaDioPermiso())) return miLugar()
  const l = await dondeEstoy()
  if (l.error) return pedir && aviso(PORQUE[l.error], { tipo: 'mal' }), miLugar()
  return estoyEn(l), l
}

const pinta = (lista, aqui) => `
  <ol class="ruta">${lista
    .map(
      (p, i) => `<li class="ruta-fila" data-p="${p.id}">
        <span class="ruta-n">${i + 1}</span>
        <button type="button" class="ruta-tx" data-abrir><b>${esc(p.negocio)}</b><small>${esc([NICHO[p.nicho]?.nombre, aqui && p.ubicacion?.lat ? metros(distancia(aqui, p.ubicacion)) : p.direccion || (tieneLugar(p) ? '' : 'Sin ubicación')].filter(Boolean).join(' · '))}</small></button>
        ${tieneLugar(p) ? `<a class="a-btn a-btn--ch ruta-ir" href="${esc(comoLlegar(p))}" target="_blank" rel="noopener" aria-label="Cómo llegar a ${esc(p.negocio)}">${ico('pin')}</a>` : ''}
        <button type="button" class="a-btn a-btn--ch" data-visitar>Visitar</button>
      </li>`,
    )
    .join('')}</ol>`

export async function dlgRuta() {
  let lista = porVisitar()
  if (!lista.length) return import('./captura.js').then((m) => m.anotarNegocio())
  let aqui = miLugar()
  lista = enOrden(lista, aqui)
  let acomoda = null
  const r = await dialogo({
    titulo: 'Salir a visitar',
    ancho: 560,
    html: `<div data-lista>${pinta(lista, aqui)}</div>`,
    acciones: [
      ...(navigator.geolocation ? [{ id: 'cerca', texto: 'Ordenar por cercanía' }] : []),
      ...(lista.some(tieneLugar) ? [{ id: 'maps', texto: 'Abrir la ruta en Maps', pri: true }] : []),
    ],
    alAbrir(dlg, cerrar) {
      acomoda = async (pedir) => {
        const antes = aqui
        aqui = await ubicame({ pedir })
        if (!aqui || aqui === antes) return
        lista = enOrden(lista, aqui)
        dlg.querySelector('[data-lista]').innerHTML = pinta(lista, aqui)
        dlg.querySelector('[data-accion="cerca"]')?.remove()
      }
      acomoda(false)
      dlg.addEventListener('click', (e) => {
        const id = e.target.closest('[data-p]')?.dataset.p
        if (e.target.closest('[data-visitar]')) cerrar({ ir: `/presala?p=${id}` })
        else if (e.target.closest('[data-abrir]')) cerrar({ ir: `/crm/prospecto/${id}` })
      })
    },
    antesDeCerrar(id) {
      if (id === 'cerca') return acomoda(true), false
      if (id === 'maps') return window.open(rutaPorVarios(lista), '_blank', 'noopener'), false
    },
  })
  if (r?.ir) ir(r.ir)
}
