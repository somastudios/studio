import { store } from '../data/store.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { agrupar, deDia, dia, enlaceCalendario, esc, fecha, mayus, relativo, sumaDias } from '../app/util.js'
import { comoLlegar } from '../app/mapa.js'
import { marco } from './marco.js'
import { vineta } from './vinetas.js'
import { cab, negocio, tipoCita, vacio } from './vistas.js'
import { avisar, editarCita } from './dialogos.js'
import { conVuelta, haz } from './hacer.js'
import { ico } from './iconos.js'
import { botonMas, menu } from './menu.js'

// Agenda: los siete días de un vistazo y, abajo, cada cita con lo que toca hacer con ella.

const QUE = { visita1: ['agenda', 'azul'], visita2: ['propuesta', 'azul'], seguimiento: ['sigue', 'amarillo'], llamada: ['telefono', 'amarillo'], cobro: ['dinero', 'rojo'], otro: ['cita', 'tinta'] }
const abierta = (c) => c.estado !== 'hecha' && c.estado !== 'cancelada'

/** Lo que toca con una cita según cuándo es: confirmarla, ir, o marcarla como hecha. */
function toca(c, p) {
  if (!abierta(c)) return null
  if (!c.inicio) return p?.telefono ? { t: 'Escribirle', hace: 'escribir' } : { t: 'Ponerle fecha', hace: 'cita' }
  const d = dia(c.inicio)
  if (d < dia()) return { t: 'Ya se hizo', hace: 'cita-hecha' }
  if (d === dia()) {
    if (c.tipo === 'visita2' && p) return { t: 'Presentar', ir: `/visita2/${p.id}` }
    if (c.tipo === 'visita1') return { t: 'Presentar', ir: `/presala${p ? `?p=${p.id}` : ''}` }
    if (c.tipo === 'cobro' && p) return { t: 'Cobrar', hace: 'pagar' }
    if (c.tipo === 'llamada' && p?.telefono) return { t: 'Llamar', url: `tel:${p.telefono}` }
    return { t: 'Ya se hizo', hace: 'cita-hecha' }
  }
  if (c.estado !== 'pendiente') return null
  const escrito = p && store.lista('avisos', (a) => a.prospecto_id === p.id && a.tipo === 'cita' && a.enviado > (c.creado || '')).length
  return escrito ? { t: 'Ya confirmó', hace: 'cita-confirmada' } : p ? { t: 'Confirmarla', hace: 'confirmar' } : null
}

const ESTADO = { confirmada: ['azul', 'Confirmada'], hecha: ['ok', 'Hecha'], cancelada: ['mudo', 'Cancelada'] }

export function filaAgenda(c) {
  const p = store.uno('prospectos', c.prospecto_id)
  const [i, color] = QUE[c.tipo] || QUE.otro
  const a = toca(c, p)
  const e = ESTADO[c.estado]
  const pasada = c.inicio && dia(c.inicio) < dia()
  const clase = c.inicio && dia(c.inicio) === dia() ? 'a-btn--pri' : ''
  return `<li class="pend cita ${abierta(c) ? '' : 'es-hecha'}" data-cita-fila="${c.id}">
    <span class="pend-ico pend-ico--${color}">${ico(i)}</span>
    <button type="button" class="pend-tx" data-cita="${c.id}"><b>${c.inicio ? `<span class="cita-hora a-num">${esc(fecha(c.inicio, 'hora'))}</span>` : ''}${esc(p ? negocio(p.id) : c.notas || 'Sin negocio')}</b><span>${esc([tipoCita(c.tipo), c.lugar && c.lugar !== p?.negocio ? c.lugar : '', c.inicio ? '' : 'falta acordar la fecha'].filter(Boolean).join(', '))}</span></button>
    <div class="pend-acc">${a ? (a.url ? `<a class="a-btn ${clase}" href="${esc(a.url)}">${a.t}</a>` : `<button type="button" class="a-btn ${clase}" data-toca>${a.t}</button>`) : ''}${e ? `<span class="a-chip a-chip--${e[0]}">${e[1]}</span>` : pasada || !c.inicio ? '' : '<span class="a-chip a-chip--liso">Sin confirmar</span>'}</div>
    ${botonMas(p?.negocio || 'esta cita')}
  </li>`
}

export function vistaAgenda() {
  const m = marco('agenda', (main) => {
    const hoy = dia()
    const citas = store.lista('citas').sort((a, b) => (a.inicio || '').localeCompare(b.inicio || ''))
    const proximas = citas.filter((c) => c.inicio && dia(c.inicio) >= hoy && c.estado !== 'cancelada')
    const sinFecha = citas.filter((c) => !c.inicio && abierta(c))
    const sinMarcar = citas.filter((c) => c.inicio && dia(c.inicio) < hoy && abierta(c)).reverse()
    const pasadas = citas.filter((c) => c.inicio && dia(c.inicio) < hoy && !abierta(c)).reverse().slice(0, 12)
    const grupo = (lista) =>
      [...agrupar(lista, (c) => dia(c.inicio))].map(([d, L]) => `<p class="hoy-dia" id="dia-${d}">${esc(mayus(fecha(d, 'larga')))}<span>${esc(relativo(d))}</span></p><ol class="pends">${L.map(filaAgenda).join('')}</ol>`).join('')
    const seccion = (t, dentro) => `<section class="a-seccion"><div class="hoy-lista-cab"><h2 class="a-h2">${t}</h2></div>${dentro}</section>`
    const van = proximas.filter(abierta).length
    main.innerHTML = `
      ${cab({ k: van ? `${van} por venir` : '', t: 'Agenda', emblema: vineta('agenda'), acc: `<button type="button" class="a-btn a-btn--pri a-btn--g" data-nueva-cita>${ico('mas')}Nueva cita</button>` })}
      <div class="semana" role="group" aria-label="Los siete días que vienen">${Array.from({ length: 7 }, (_, k) => {
        const d = sumaDias(dia(), k)
        const L = proximas.filter((c) => dia(c.inicio) === dia(d) && abierta(c))
        const nombre = fecha(d, 'media').split(' ')[0].replace(/[.,]/g, '')
        return `<button type="button" class="semana-dia ${k === 0 ? 'es-hoy' : ''} ${L.length ? 'con-citas' : ''}" data-dia="${dia(d)}" aria-label="${esc(`${fecha(d, 'larga')}, ${L.length ? `${L.length} ${L.length === 1 ? 'cita' : 'citas'}` : 'sin citas, apartar una'}`)}"><span>${esc(nombre)}</span><b class="a-num">${deDia(dia(d)).getDate()}</b><i>${'<u></u>'.repeat(Math.min(3, L.length))}</i></button>`
      }).join('')}</div>
      ${sinMarcar.length ? seccion('¿Se hicieron?', `<ol class="pends">${sinMarcar.map(filaAgenda).join('')}</ol>`) : ''}
      ${proximas.length ? grupo(proximas) : vacio('No tienes citas por venir', 'Las que agendes al terminar una visita aparecerán aquí, también puedes tocar un día para apartarlo.')}
      ${sinFecha.length ? seccion('Falta acordar la fecha', `<ol class="pends">${sinFecha.map(filaAgenda).join('')}</ol>`) : ''}
      ${pasadas.length ? seccion('Las que ya pasaron', grupo(pasadas)) : ''}`
  })
  const deFila = (b) => {
    const c = store.uno('citas', b.closest('[data-cita-fila]').dataset.citaFila)
    return { cita: c, p: store.uno('prospectos', c.prospecto_id) }
  }
  const q = [
    alTocar(m.main, '[data-cita]', (b) => editarCita(store.uno('citas', b.dataset.cita))),
    alTocar(m.main, '[data-nueva-cita]', () => editarCita()),
    alTocar(m.main, '[data-toca]', (b) => {
      const x = deFila(b)
      haz(x, toca(x.cita, x.p))
    }),
    alTocar(m.main, '[data-dia]', (b) => {
      const d = b.dataset.dia
      const l = m.main.querySelector(`#dia-${d}`)
      if (l) l.scrollIntoView({ behavior: 'smooth', block: 'center' })
      else editarCita(null, null, d)
    }),
    alTocar(m.main, '[data-mas-op]', (b) => {
      const { cita: c, p } = deFila(b)
      const mapa = p && comoLlegar(p)
      const va = abierta(c)
      menu(p?.negocio || 'Esta cita', [
        { t: 'Cambiar la cita', ico: 'lapiz', hace: () => editarCita(c) },
        va && c.inicio && p?.telefono && { t: 'Confirmarla por WhatsApp', ico: 'mensaje', hace: () => avisar({ prospecto: p, cita: c, tipo: 'cita' }) },
        va && c.inicio && { t: 'Pasarla a Google Calendar', ico: 'cita', url: enlaceCalendario({ titulo: `${tipoCita(c.tipo)}, ${negocio(c.prospecto_id)}`, inicio: c.inicio, minutos: c.minutos || 45, lugar: c.lugar || p?.direccion || '', detalle: c.notas || '' }) },
        va && mapa && { t: 'Cómo llegar', ico: 'pin', url: mapa },
        p && { t: 'Abrir su expediente', ico: 'local', hace: () => ir(`/crm/prospecto/${p.id}`) },
        va && { t: 'Ya se hizo', ico: 'listo', hace: () => conVuelta('citas', c, { estado: 'hecha' }, 'La cita quedó como hecha.') },
        !va && { t: 'Volver a abrirla', ico: 'sigue', hace: () => conVuelta('citas', c, { estado: 'pendiente' }, 'La cita vuelve a estar pendiente.') },
        va && { t: 'Cancelar la cita', ico: 'cerrar', peligro: true, hace: () => conVuelta('citas', c, { estado: 'cancelada' }, 'Cita cancelada.') },
      ])
    }),
  ]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}
