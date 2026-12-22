import { store } from '../data/store.js'
import { ir } from '../app/router.js'
import { dialogo } from '../app/capas.js'
import { dia, esc, fecha, mayus, sinAcentos, telBonito } from '../app/util.js'
import { ETAPAS } from '../data/esquema.js'
import { giro, negocio, tipoCita } from './vistas.js'
import { editarCita } from './dialogos.js'
import { anotarNegocio } from './captura.js'
import { registraPago } from './cuentas.js'
import { dlgTarea } from './tareas.js'
import { dlgRuta } from './ruta.js'
import { listaAjustes, abreAjuste } from './ajustes.js'
import { ico } from './iconos.js'

// Buscar: desde cualquier pantalla del CRM, un negocio, una cita, un sistema o algo que hacer.
// En la laptop se abre con Ctrl K; en el teléfono, con la lupa de arriba.

const CUANTOS = 8
const etapa = (p) => ETAPAS.find((e) => e.id === (p.etapa || 'nuevo'))?.nombre || ''

/** Lo que se puede hacer o abrir. `txt` es por lo que se encuentra, sin acentos. */
function cosas() {
  const L = []
  const pon = (tipo, t, d, icono, color, hace, mas = '') => L.push({ tipo, t, d, icono, color, hace, txt: sinAcentos(`${t} ${d} ${mas}`) })
  store
    .lista('prospectos')
    .sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || ''))
    .forEach((p) => pon('negocio', p.negocio, [giro(p), etapa(p)].filter(Boolean).join(', '), 'local', p.etapa === 'cliente' ? 'verde' : 'azul', () => ir(`/crm/prospecto/${p.id}`), `${p.contacto || ''} ${p.direccion || ''} ${p.telefono || ''} ${telBonito(p.telefono || '')}`))
  pon('hacer', 'Nueva visita', 'Prepara la presentación', 'agenda', 'azul', () => ir('/presala'), 'presentar presentacion')
  pon('hacer', 'Anotar un negocio', 'Su nombre, una foto y dónde está', 'local', 'amarillo', () => anotarNegocio(), 'prospecto agregar')
  pon('hacer', 'Nueva cita', 'Aparta el día y la hora', 'cita', 'verde', () => editarCita(), 'agendar')
  pon('hacer', 'Nuevo pendiente', 'Algo que uno de los dos tiene que hacer', 'tarea', 'tinta', () => dlgTarea(), 'tarea')
  pon('hacer', 'Registrar un pago', 'Y mandar su recibo', 'dinero', 'verde', () => registraPago(), 'cobrar recibo')
  pon('hacer', 'Enseñar una demo', 'Con el giro y el nombre del negocio', 'pagina', 'azul', () => ir('/demos'), 'demos galeria catalogo mandar')
  pon('hacer', 'Salir a visitar', 'Los que faltan, del más cercano al más lejano', 'ruta', 'verde', () => dlgRuta(), 'mapa')
  store
    .lista('citas', (c) => c.inicio && dia(c.inicio) >= dia() && !['hecha', 'cancelada'].includes(c.estado))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .forEach((c) => pon('cita', c.prospecto_id ? negocio(c.prospecto_id) : tipoCita(c.tipo), `${tipoCita(c.tipo)}, ${fecha(c.inicio, 'larga')} a las ${fecha(c.inicio, 'hora')}`, 'cita', 'amarillo', () => editarCita(c), 'cita'))
  store.lista('sistemas').forEach((s) => pon('sistema', s.nombre, `Sistema de ${s.prospecto_id ? negocio(s.prospecto_id) : 'Soma'}`, 'sistema', 'tinta', () => ir(s.prospecto_id ? `/crm/prospecto/${s.prospecto_id}?t=cuenta` : '/crm/sistemas')))
  for (const [t, r, i] of [['Hoy', '/crm', 'listo'], ['Prospectos', '/crm/prospectos', 'local'], ['Agenda', '/crm/agenda', 'agenda'], ['Cobranza', '/crm/cobranza', 'dinero'], ['Sistemas', '/crm/sistemas', 'sistema'], ['Números', '/crm/numeros', 'numeros'], ['Ajustes', '/crm/ajustes', 'llave']]) pon('lugar', t, 'Abrir la sección', i, 'tinta', () => ir(r))
  listaAjustes().forEach((a) => pon('lugar', a.t, 'En Ajustes', a.ico, 'tinta', () => abreAjuste(a.id)))
  return L
}

function encuentra(L, busca) {
  const q = sinAcentos(busca).trim()
  if (!q) return [...L.filter((x) => x.tipo === 'negocio').slice(0, 4), ...L.filter((x) => x.tipo === 'hacer')].slice(0, CUANTOS)
  const partes = q.split(/\s+/)
  const van = L.filter((x) => partes.every((w) => x.txt.includes(w)))
    .map((x, i) => ({ x, i, k: sinAcentos(x.t).startsWith(q) ? 0 : sinAcentos(x.t).includes(q) ? 1 : 2 }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((r) => r.x)
    .slice(0, CUANTOS)
  if (!van.some((x) => x.tipo === 'negocio')) {
    const t = mayus(busca.trim())
    van.push({ t: `Anotar «${t}»`, d: 'Todavía no está en tus negocios', icono: 'mas', color: 'azul', hace: () => anotarNegocio({ negocio: t }) })
  }
  return van
}

export async function abreBusca() {
  const L = cosas()
  let van = []
  let cual = 0
  const i = await dialogo({
    titulo: 'Buscar',
    ancho: 560,
    html: `<div class="busca"><label class="pros-busca">${ico('buscar')}<input class="a-in" type="search" data-q placeholder="Un negocio, un teléfono o algo que hacer" aria-label="Buscar" aria-controls="busca-lista" autocomplete="off" autofocus /></label>
      <div class="mas" id="busca-lista" role="listbox" aria-label="Resultados"></div></div>`,
    alAbrir(dlg, cerrar) {
      const caja = dlg.querySelector('#busca-lista')
      const campo = dlg.querySelector('[data-q]')
      const elige = (n) => {
        cual = (n + van.length) % van.length
        caja.querySelectorAll('.mas-op').forEach((b, k) => b.setAttribute('aria-selected', String(k === cual)))
        caja.children[cual]?.scrollIntoView({ block: 'nearest' })
      }
      const pinta = () => {
        van = encuentra(L, campo.value)
        caja.innerHTML = van.map((x, k) => `<button type="button" class="mas-op" role="option" data-k="${k}"><span class="pend-ico pend-ico--${x.color}">${ico(x.icono)}</span><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span>${ico('ir')}</button>`).join('')
        elige(0)
      }
      pinta()
      campo.addEventListener('input', pinta)
      dlg.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') elige(cual + 1)
        else if (e.key === 'ArrowUp') elige(cual - 1)
        else if (e.key === 'Enter' && e.target === campo) cerrar(String(cual))
        else return
        e.preventDefault()
      })
      caja.addEventListener('click', (e) => e.target.closest('[data-k]') && cerrar(e.target.closest('[data-k]').dataset.k))
    },
  })
  if (i != null) van[i]?.hace()
}

// Ctrl K o ⌘ K, solo dentro del CRM y sin nada abierto encima.
if (typeof addEventListener === 'function')
  addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return
    if (document.body.dataset.modo !== 'app' || !document.querySelector('.crm') || document.querySelector('#capas > *')) return
    e.preventDefault()
    abreBusca()
  })
