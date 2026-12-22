import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { confirmar, aviso } from '../app/capas.js'
import { esc, dia, fecha, dinero, relativo, diasPara, enlaceCalendario, agrupar, copiar, saludo } from '../app/util.js'
import { ETAPAS, METODOS } from '../data/esquema.js'
import { NICHO } from '../content/nichos/index.js'
import { boil, P } from '../core/boil.js'
import { marco } from './marco.js'
import { escena } from './escenas.js'
import { proyecta } from './pixel.js'
import { emblemaFecha } from './emblemas.js'
import { vineta } from './vinetas.js'
import { estadoMembresia, requiereAtencion, resumenCobranza, nombreModalidad, confirmarPago } from './cobranza.js'
import { botonRecibo, dlgRecibo } from './recibo.js'
import { editarProspecto, editarCita, avisar, dlgPago, editarMembresia, editarSistema, dlgConectar, dlgCredenciales, TIPOS_CITA } from './dialogos.js'

// Las pantallas del CRM, menos el expediente y los ajustes (que tienen su propio archivo).

const etapa = (id) => ETAPAS.find((e) => e.id === id)?.nombre || 'Por visitar'
const chipEtapa = (id) => `<span class="a-chip a-chip--${id === 'cliente' ? 'ok' : id === 'perdido' || id === 'pausa' ? 'mudo' : id === 'propuesta' || id === 'demo' ? 'azul' : 'liso'}">${esc(etapa(id))}</span>`
const giro = (p) => p?.nicho_otro || NICHO[p?.nicho]?.nombre || 'Giro sin definir'
const negocio = (id) => store.uno('prospectos', id)?.negocio || 'Sin prospecto'
const tipoCita = (t) => TIPOS_CITA.find(([k]) => k === t)?.[1] || 'Cita'
const vacio = (t, d, accion = '') => `<div class="a-vacio"><p class="a-vacio-t">${t}</p><p class="a-p">${d}</p>${accion}</div>`
const cifra = (n, e, f = 'num') => `<div class="a-cifra"><p class="a-cifra-n a-num" data-n="${Number(n) || 0}" data-f="${f}">${f === 'dinero' ? dinero(n) : n}</p><p class="a-cifra-e">${e}</p></div>`

// Iconos de línea para «Hoy».
const ICO_CITA = `<svg class="hoy-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.6v5M9.5 15.1h5"/></svg>`
const ICO_IR = `<svg class="hoy-ico hoy-ico--ir" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`
const ICO_FLECHA = `<svg class="hoy-ico hoy-ico--ir" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`
const CHISPA = `<svg class="ficha-chispa" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11C1-3 3-1 11 0 3 1 1 3 0 11-1 3-3 1-11 0-3-1-1-3 0-11Z"/></svg>`
/** Encabezado de una sección de «Hoy»: icono, título, una línea y el enlace con su flecha. */
const cabHoy = (titulo, enlace, ruta) => `<div class="a-seccion-cab hoy-cab"><h2 class="a-h2">${ICO_CITA}<span>${titulo}</span></h2><i class="hoy-linea"></i><a class="a-enlace hoy-ir" href="#${ruta}">${enlace}${ICO_FLECHA}</a></div>`

/** Ficha de «Hoy»: un dato en su color, con su escena de pixel art. Lleva a su sección. */
const ficha = (color, cual, ruta, n, e, f = 'num') => {
  const txt = f === 'dinero' ? dinero(n) : String(n)
  return `<a class="ficha ficha--${color}" href="#${ruta}"><i class="ficha-brillo"></i>${CHISPA}<span class="ficha-tx"><span class="ficha-n a-num${txt.length > 5 ? ' ficha-n--largo' : ''}" data-n="${Number(n) || 0}" data-f="${f}">${txt}</span><span class="ficha-e">${e}</span></span><span class="ficha-px" aria-hidden="true">${escena(cual)}</span></a>`
}

// La regla bajo cada encabezado: un trazo a mano que se dibuja al entrar.
const REGLA = `<svg class="crm-regla" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">${boil(P.line(0, 5, 1000, 5, 22), { amp: 1.3, cls: 'draw', seed: 700 })}</svg>`

/** Encabezado de sección: rótulo, título, emblema a la derecha y acciones debajo. */
export const cab = ({ k = '', t, acc = '', emblema = '', extra = '' }) => `<header class="a-cab crm-cab">
  <div class="crm-cab-tx">${k ? `<p class="a-k">${k}</p>` : ''}<h1 class="a-h1">${t}</h1>${extra}</div>
  ${emblema ? `<div class="crm-emblema" aria-hidden="true">${emblema}</div>` : ''}
  ${acc ? `<div class="a-cab-acc">${acc}</div>` : ''}
  ${REGLA}
</header>`

const CORTO = { nuevo: 'Por visitar', visitado: 'Visitado', demo: 'Demo', propuesta: 'Propuesta', cliente: 'Cliente' }

const filaCita = (c) => `<button type="button" class="a-item" style="--cols:92px 1fr auto" data-cita="${c.id}">
  <span class="a-num a-fuerte">${c.inicio ? esc(fecha(c.inicio, 'hora')) : 'Por acordar'}</span>
  <span><span class="a-item-t">${esc(negocio(c.prospecto_id))}</span><br><span class="a-item-s">${esc(tipoCita(c.tipo))}${c.lugar ? ` · ${esc(c.lugar)}` : ''}</span></span>
  <span class="a-chip a-chip--${c.estado === 'hecha' ? 'ok' : c.estado === 'cancelada' ? 'mudo' : c.estado === 'confirmada' ? 'azul' : 'liso'}">${esc({ pendiente: 'Pendiente', confirmada: 'Confirmada', hecha: 'Hecha', cancelada: 'Cancelada' }[c.estado] || 'Pendiente')}</span>
</button>`

const filaMembresia = (m) => {
  const e = estadoMembresia(m)
  return `<div class="a-item" style="--cols:1.4fr 1fr auto auto" data-membresia="${m.id}">
    <span><a class="a-item-t a-enlace" href="#/crm/prospecto/${m.prospecto_id}">${esc(negocio(m.prospecto_id))}</a><br><span class="a-item-s">${esc(nombreModalidad(m.modalidad))} · ${dinero(m.monto || 0)}${m.vence ? ` · ${m.modalidad === 'contado' ? 'soporte hasta el' : 'vence'} ${esc(fecha(m.vence, 'corta'))}` : ''}</span></span>
    <span class="a-chip a-chip--${e.chip}">${esc(e.texto)}</span>
    <button type="button" class="a-btn a-btn--ch" data-avisar>Avisar</button>
    <button type="button" class="a-btn a-btn--ch a-btn--pri" data-pagar>Registrar pago</button>
  </div>`
}

/** Acciones comunes sobre membresías y citas, para cualquier vista que las liste. */
function acciones(main) {
  return [
    alTocar(main, '[data-cita]', (b) => editarCita(store.uno('citas', b.dataset.cita))),
    alTocar(main, '[data-avisar]', (b) => {
      const m = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
      avisar({ prospecto: store.uno('prospectos', m.prospecto_id), membresia: m })
    }),
    alTocar(main, '[data-pagar]', (b) => {
      const m = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
      dlgPago({ prospecto: store.uno('prospectos', m.prospecto_id), membresia: m })
    }),
    alTocar(main, '[data-recibo]', (b) => dlgRecibo(store.uno('pagos', b.dataset.recibo))),
    alTocar(main, '[data-editar-membresia]', (b) => {
      const m = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
      editarMembresia(m, store.uno('prospectos', m.prospecto_id))
    }),
  ]
}

// ───────────────────────── Hoy ─────────────────────────

export function vistaHoy() {
  const m = marco('hoy', (main) => {
    const hoy = dia()
    const limite = dia(new Date(Date.now() + 7 * 864e5))
    const citas = store.lista('citas', (c) => c.estado !== 'cancelada' && c.estado !== 'hecha' && (!c.inicio || (dia(c.inicio) >= hoy && dia(c.inicio) <= limite))).sort((a, b) => (a.inicio || '9') .localeCompare(b.inicio || '9'))
    const cobrar = store.lista('membresias', requiereAtencion).sort((a, b) => (a.vence || '').localeCompare(b.vence || ''))
    const conCita = new Set(store.lista('citas', (c) => c.estado !== 'cancelada' && c.estado !== 'hecha').map((c) => c.prospecto_id))
    const frios = store.lista('prospectos', (p) => ['visitado', 'demo', 'propuesta'].includes(p.etapa) && !conCita.has(p.id) && diasPara(p.actualizado) <= -5)
    const porVisitar = store.lista('prospectos', { etapa: 'nuevo' }).length
    const r = resumenCobranza()
    const total = store.lista('prospectos').length
    const porDia = [...agrupar(citas, (c) => (c.inicio ? dia(c.inicio) : 'por-acordar'))]
    // La lectura: una frase que dice cómo viene el día, antes de los números. Solo afirma lo
    // que es cierto ahora mismo; hay una variante por estado.
    const hoyCitas = citas.filter((c) => c.inicio && dia(c.inicio) === hoy)
    const cuantas = (n, una, varias) => (n === 1 ? una : varias.replace('{n}', n))
    const lectura = r.vencidas.length
      ? cuantas(r.vencidas.length, 'Una membresía ya venció, deberías avisarle hoy.', '{n} membresías ya vencieron, deberías avisarles hoy.')
      : r.porVencer.length
        ? cuantas(r.porVencer.length, 'Una membresía está por vencer, podrías avisarle antes.', '{n} membresías están por vencer, podrías avisarles antes.')
        : hoyCitas.length
          ? cuantas(hoyCitas.length, `Hoy tienes una cita, es a las ${fecha(hoyCitas[0].inicio, 'hora')}.`, `Hoy tienes {n} citas, la primera es a las ${fecha(hoyCitas[0].inicio, 'hora')}.`)
          : total === 0
            ? 'Este es tu día, aquí verás tus citas y lo que hay por cobrar.'
            : porVisitar
              ? cuantas(porVisitar, 'No tienes citas hoy, te falta visitar a un prospecto.', 'No tienes citas hoy, te falta visitar a {n} prospectos.')
              : new Date().getHours() >= 19
                ? 'Es tarde, lo que no termines hoy seguirá aquí mañana.'
                : 'No tienes pendientes hoy, el día estará tranquilo.'
    main.innerHTML = `
      ${cab({ extra: `<p class="hoy-lectura">${esc(lectura)}</p>`, k: `${ICO_CITA}<span>${esc(fecha(new Date(), 'larga'))}</span>`, t: sesion.nombre ? `${saludo()}, ${esc(sesion.nombre.split(' ')[0])}` : saludo(), emblema: emblemaFecha(), acc: `<button type="button" class="a-btn hoy-cita" data-nueva-cita><i></i><span class="hoy-cita-tx">${ICO_CITA}Nueva cita</span>${ICO_IR}</button>` })}
      <div class="crm-fichas">
        ${ficha('azul', 'puertas', '/crm/prospectos', total - store.lista('prospectos', (p) => ['cliente', 'perdido'].includes(p.etapa)).length, 'Prospectos en proceso')}
        ${ficha('amarillo', 'agentes', '/crm/prospectos', store.lista('prospectos', { etapa: 'cliente' }).length, 'Clientes')}
        ${ficha('verde', 'billetes', '/crm/cobranza', r.cobradoMes, 'Cobrado este mes', 'dinero')}
        ${ficha('rojo', 'cobro', '/crm/cobranza', r.vencidas.length + r.porVencer.length, 'Por cobrar o por vencer')}
      </div>
      ${
        total === 0
          ? `<section class="a-seccion">${vacio('Todavía no tienes prospectos', 'Deberías preparar tu primera visita, su expediente aparecerá aquí al terminar.', '<a class="a-btn a-btn--pri" href="#/presala">Preparar visita</a>')}</section>`
          : `
      <section class="a-seccion">${cabHoy('Próximos siete días', 'Ver la agenda', '/crm/agenda')}
        ${
          citas.length
            ? porDia.map(([d, lista]) => `<p class="a-k crm-dia">${d === 'por-acordar' ? 'Por acordar por mensaje' : `${esc(fecha(d, 'larga'))} · ${esc(relativo(d))}`}</p><div class="a-lista">${lista.map(filaCita).join('')}</div>`).join('')
            : vacio('No tienes citas esta semana', 'Las citas que apartes en una visita aparecerán aquí.')
        }
      </section>
      <section class="a-seccion">${cabHoy('Por cobrar', 'Ver cobranza', '/crm/cobranza')}
        ${cobrar.length ? `<div class="a-lista">${cobrar.map(filaMembresia).join('')}</div>` : vacio('Nadie te debe nada', 'Las membresías por vencer aparecerán aquí con su aviso listo.')}
      </section>
      ${
        frios.length
          ? `<section class="a-seccion"><div class="a-seccion-cab"><h2 class="a-h2">Se están enfriando</h2><span class="a-k">Sin cita ni noticias en 5 días</span></div>
              <div class="a-lista">${frios.map((p) => `<a class="a-item" style="--cols:1fr auto auto" href="#/crm/prospecto/${p.id}"><span><span class="a-item-t">${esc(p.negocio)}</span><br><span class="a-item-s">${esc(giro(p))}${p.proxima_accion ? ` · ${esc(p.proxima_accion)}` : ''}</span></span>${chipEtapa(p.etapa)}<span class="a-item-s">${esc(relativo(p.actualizado))}</span></a>`).join('')}</div></section>`
          : ''
      }
      ${porVisitar ? `<p class="a-p" style="margin-top:28px">${porVisitar === 1 ? 'Te falta visitar a 1 prospecto' : `Te falta visitar a ${porVisitar} prospectos`}. <a class="a-enlace" href="#/crm/prospectos">Verlos</a></p>` : ''}`
      }`
  }, { despues: proyecta })
  const q = [...acciones(m.main), alTocar(m.main, '[data-nueva-cita]', () => editarCita())]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

// ───────────────────────── Prospectos ─────────────────────────

export function vistaProspectos() {
  let filtro = ''
  let busca = ''
  const m = marco('prospectos', (main) => {
    const todos = store.lista('prospectos').sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || ''))
    const q = busca.trim().toLowerCase()
    const lista = todos.filter((p) => (!filtro || (p.etapa || 'nuevo') === filtro) && (!q || `${p.negocio} ${p.contacto || ''} ${giro(p)}`.toLowerCase().includes(q)))
    const cuenta = (id) => todos.filter((p) => (p.etapa || 'nuevo') === id).length
    const previa = main.querySelector('[data-busca]')
    const teniaFoco = previa && document.activeElement === previa
    main.innerHTML = `
      ${cab({ k: `${todos.length} en total`, t: 'Prospectos', emblema: vineta('prospectos'), acc: '<button type="button" class="a-btn" data-nuevo>Agregar sin visita</button>' })}
      <div class="crm-embudo" role="group" aria-label="Filtrar por etapa">
        <svg class="crm-embudo-linea" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">${boil(P.line(0, 5, 1000, 5, 18), { amp: 1.4, seed: 710 })}</svg>
        ${ETAPAS.slice(0, 5)
          .map((e, i) => `<button type="button" class="crm-nodo ${cuenta(e.id) ? '' : 'es-cero'}" data-f="${e.id}" aria-pressed="${filtro === e.id}"><span class="crm-nodo-aro"><svg viewBox="0 0 48 48" aria-hidden="true">${boil(P.circle(24, 24, 21, 14), { amp: 0.45, attrs: 'stroke-width="1.7"', seed: 720 + i })}</svg><b class="a-num">${cuenta(e.id)}</b></span><span class="a-k">${CORTO[e.id]}</span></button>`)
          .join('')}
      </div>
      <div class="a-fila crm-filtros">
        <input class="a-in crm-busca" data-busca type="search" placeholder="Buscar por negocio, contacto o giro" value="${esc(busca)}" />
        <div class="a-fila">
          <button type="button" class="a-chip a-chip--liso crm-f" data-f="" aria-pressed="${!filtro}">Todos · ${todos.length}</button>
          ${ETAPAS.slice(5).filter((e) => cuenta(e.id)).map((e) => `<button type="button" class="a-chip a-chip--liso crm-f" data-f="${e.id}" aria-pressed="${filtro === e.id}">${e.nombre} · ${cuenta(e.id)}</button>`).join('')}
        </div>
      </div>
      ${
        lista.length
          ? `<div class="a-lista" data-cuerpo style="margin-top:14px">${lista
              .map((p) => {
                const cita = store.lista('citas', (c) => c.prospecto_id === p.id && c.estado !== 'cancelada' && c.estado !== 'hecha' && c.inicio && dia(c.inicio) >= dia()).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
                return `<a class="a-item" style="--cols:1.5fr 1fr auto" href="#/crm/prospecto/${p.id}">
                  <span><span class="a-item-t">${esc(p.negocio)}</span><br><span class="a-item-s">${esc(giro(p))}${p.contacto ? ` · ${esc(p.contacto)}` : ''}</span></span>
                  <span class="a-item-s">${cita ? `Cita ${esc(relativo(cita.inicio))}, ${esc(fecha(cita.inicio, 'hora'))}` : p.proxima_accion ? esc(p.proxima_accion) : `Movido ${esc(relativo(p.actualizado))}`}</span>
                  ${chipEtapa(p.etapa)}
                </a>`
              })
              .join('')}</div>`
          : todos.length
            ? vacio('No hay nada con ese nombre', 'Deberías probar con otra etapa o borrar la búsqueda.')
            : vacio('Todavía no tienes prospectos', 'El primero aparecerá aquí cuando termines una visita, también puedes agregarlo a mano.', '<a class="a-btn a-btn--pri" href="#/presala">Preparar una visita</a>')
      }`
    if (teniaFoco) {
      const b = main.querySelector('[data-busca]')
      b.focus()
      b.setSelectionRange(busca.length, busca.length)
    }
  })
  const alEscribir = (e) => {
    if (!e.target.matches('[data-busca]')) return
    busca = e.target.value
    e.target.blur()
    m.repinta()
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const b = m.main.querySelector('[data-busca]')
      b?.focus()
      b?.setSelectionRange(busca.length, busca.length)
    }))
  }
  m.main.addEventListener('input', alEscribir)
  const q = [
    alTocar(m.main, '[data-f]', (b) => {
      filtro = filtro === b.dataset.f ? '' : b.dataset.f
      m.repinta({ tab: true })
    }),
    alTocar(m.main, '[data-nuevo]', async () => {
      const p = await editarProspecto()
      if (p) ir(`/crm/prospecto/${p.id}`)
    }),
  ]
  return () => {
    m.main.removeEventListener('input', alEscribir)
    q.forEach((f) => f())
    m.cerrar()
  }
}

// ───────────────────────── Agenda ─────────────────────────

export function vistaAgenda() {
  const m = marco('agenda', (main) => {
    const hoy = dia()
    const citas = store.lista('citas').sort((a, b) => (a.inicio || '').localeCompare(b.inicio || ''))
    const proximas = citas.filter((c) => c.inicio && dia(c.inicio) >= hoy && c.estado !== 'cancelada')
    const sinFecha = citas.filter((c) => !c.inicio && c.estado !== 'cancelada' && c.estado !== 'hecha')
    const pasadas = citas.filter((c) => c.inicio && dia(c.inicio) < hoy).reverse().slice(0, 20)
    const grupo = (lista) =>
      [...agrupar(lista, (c) => dia(c.inicio))]
        .map(
          ([d, L]) => `<p class="a-k crm-dia">${esc(fecha(d, 'larga'))} · ${esc(relativo(d))}</p><div class="a-lista">${L.map(
            (c) => `<div class="crm-cita">${filaCita(c)}<div class="a-fila crm-cita-acc">
              ${c.estado !== 'hecha' && dia(c.inicio) >= hoy ? `<a class="a-btn a-btn--ch a-btn--fantasma" target="_blank" rel="noopener" href="${esc(enlaceCalendario({ titulo: `${tipoCita(c.tipo)} · ${negocio(c.prospecto_id)}`, inicio: c.inicio, minutos: c.minutos || 45, lugar: c.lugar || '', detalle: c.notas || '' }))}">Agregar a Google Calendar</a>` : ''}
              ${c.prospecto_id && c.estado !== 'hecha' && dia(c.inicio) >= hoy ? `<button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-confirmar="${c.id}">Confirmar por WhatsApp</button>` : ''}
              ${c.estado !== 'hecha' && c.estado !== 'cancelada' ? `<button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-hecha="${c.id}">Marcar hecha</button>` : ''}
              ${c.tipo === 'visita2' && c.prospecto_id && c.estado !== 'hecha' ? `<a class="a-btn a-btn--ch" href="#/crm/prospecto/${c.prospecto_id}">Preparar la visita</a>` : ''}
            </div></div>`,
          ).join('')}</div>`,
        )
        .join('')
    main.innerHTML = `
      ${cab({ k: `${proximas.length} por venir`, t: 'Agenda', emblema: vineta('agenda'), acc: '<button type="button" class="a-btn a-btn--pri" data-nueva-cita>Nueva cita</button>' })}
      <div class="crm-semana" aria-hidden="true">${Array.from({ length: 7 }, (_, k) => {
        const d = new Date()
        d.setDate(d.getDate() + k)
        const n = proximas.filter((c) => dia(c.inicio) === dia(d)).length
        return `<div class="crm-dia-celda ${k === 0 ? 'es-hoy' : ''}"><span class="a-k">${esc(fecha(d, 'media').split(' ')[0])}</span><b class="crm-dia-n a-num">${d.getDate()}</b><span class="crm-dia-p">${'<i></i>'.repeat(Math.min(3, n))}</span></div>`
      }).join('')}</div>
      ${proximas.length ? grupo(proximas) : vacio('No tienes citas por venir', 'Las citas de tus visitas aparecerán aquí, también puedes crear una.')}
      ${sinFecha.length ? `<section class="a-seccion"><div class="a-seccion-cab"><h2 class="a-h2">Por acordar por mensaje</h2></div><div class="a-lista">${sinFecha.map(filaCita).join('')}</div></section>` : ''}
      ${pasadas.length ? `<section class="a-seccion"><div class="a-seccion-cab"><h2 class="a-h2">Anteriores</h2></div>${grupo(pasadas)}</section>` : ''}`
  })
  const q = [
    alTocar(m.main, '[data-cita]', (b) => editarCita(store.uno('citas', b.dataset.cita))),
    alTocar(m.main, '[data-nueva-cita]', () => editarCita()),
    alTocar(m.main, '[data-hecha]', (b) => store.guardar('citas', { id: b.dataset.hecha, estado: 'hecha' })),
    alTocar(m.main, '[data-confirmar]', (b) => {
      const c = store.uno('citas', b.dataset.confirmar)
      avisar({ prospecto: store.uno('prospectos', c.prospecto_id), cita: c, tipo: 'cita' })
    }),
  ]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

// ───────────────────────── Cobranza ─────────────────────────

export function vistaCobranza() {
  let pestana = 'membresias'
  const m = marco('cobranza', (main) => {
    const r = resumenCobranza()
    const mem = store.lista('membresias').sort((a, b) => {
      const o = { vencida: 0, prueba_vencida: 0, por_cobrar: 1, por_vencer: 2, sin_fecha: 2, prueba: 3, al_corriente: 4, liquidada: 5, pausada: 6, cancelada: 7 }
      return (o[estadoMembresia(a).id] ?? 9) - (o[estadoMembresia(b).id] ?? 9) || (a.vence || '').localeCompare(b.vence || '')
    })
    const pagos = store.lista('pagos').sort((a, b) => (b.fecha || b.creado || '').localeCompare(a.fecha || a.creado || ''))
    const metodo = (id) => METODOS.find((x) => x.id === id)?.nombre || id || ''
    main.innerHTML = `
      ${cab({ k: 'Membresía Soma y pagos únicos', t: 'Cobranza', emblema: vineta('cobranza'), acc: store.ajuste('stripe')?.conectado ? `<span class="a-chip a-chip--${store.ajuste('stripe').modo === 'real' ? 'ok' : 'azul'}">Tarjeta: ${store.ajuste('stripe').modo === 'real' ? 'conectada' : 'en modo de prueba'}</span>` : `<a class="a-btn a-btn--ch" href="#/crm/ajustes?tarjeta">Conectar pagos con tarjeta</a>` })}
      <div class="a-rejilla crm-cifras">
        ${cifra(r.cobradoMes, 'Cobrado este mes', 'dinero')}
        ${cifra(r.mensualRecurrente, 'Ingreso mensual por membresías', 'dinero')}
        ${cifra(r.porVencer.length, 'Por vencer')}
        ${cifra(r.vencidas.length, 'Vencidas o por cobrar')}
      </div>
      <div class="a-tabs" style="margin-top:28px" role="tablist">
        <button type="button" class="a-tab" role="tab" data-tab="membresias" aria-selected="${pestana === 'membresias'}">Membresías · ${mem.length}</button>
        <button type="button" class="a-tab" role="tab" data-tab="pagos" aria-selected="${pestana === 'pagos'}">Pagos · ${pagos.length}</button>
      </div>
      <div data-cuerpo>${
        pestana === 'membresias'
          ? mem.length
            ? `<div class="a-lista">${mem.map((x) => filaMembresia(x).replace('<button type="button" class="a-btn a-btn--ch" data-avisar>', '<button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-editar-membresia>Editar</button><button type="button" class="a-btn a-btn--ch" data-avisar>').replace('--cols:1.4fr 1fr auto auto', '--cols:1.4fr 1fr auto auto auto')).join('')}</div>`
            : vacio('Todavía no tienes membresías', 'Aparecerán aquí cuando un cliente acepte su propuesta.')
          : pagos.length
            ? [...agrupar(pagos, (p) => (p.fecha || p.creado || '').slice(0, 7))]
                .map(
                  ([mes, L]) => `<p class="a-k crm-dia">${esc(fecha(`${mes}-01`, 'mes'))} · ${dinero(L.filter((p) => p.estado === 'confirmado').reduce((s, p) => s + (Number(p.monto) || 0), 0))} cobrados</p>
                  <div class="a-lista">${L.map(
                    (p) => `<div class="a-item" style="--cols:86px 1.4fr 1fr auto auto" data-pago="${p.id}">
                      <span class="a-item-s a-num">${esc(fecha(p.fecha || p.creado, 'corta'))}</span>
                      <span><a class="a-item-t a-enlace" href="#/crm/prospecto/${p.prospecto_id}">${esc(negocio(p.prospecto_id))}</a><br><span class="a-item-s">${esc(p.concepto || '')}${p.referencia ? ` · ${esc(p.referencia)}` : ''}</span></span>
                      <span class="a-item-s">${esc(metodo(p.metodo))}${p.registrado_por ? ` · ${esc(p.registrado_por)}` : ''}</span>
                      <span class="a-fuerte a-num">${dinero(p.monto || 0)}</span>
                      ${
                        p.estado === 'confirmado'
                          ? `<span class="a-fila"><span class="a-chip a-chip--ok">Pagado</span>${botonRecibo(p)}</span>`
                          : p.estado === 'pendiente'
                            ? `<span class="a-fila"><span class="a-chip a-chip--alerta">Pendiente</span>${p.enlace ? '<button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-copia-enlace>Copiar enlace</button>' : ''}<button type="button" class="a-btn a-btn--ch" data-confirma>Marcar pagado</button></span>`
                            : `<span class="a-chip a-chip--mal">${p.estado === 'fallido' ? 'Falló' : 'Reembolsado'}</span>`
                      }
                    </div>`,
                  ).join('')}</div>`,
                )
                .join('')
            : vacio('Todavía no has registrado pagos', 'Cada pago quedará aquí con su fecha y quién lo recibió.')
      }</div>`
  })
  const q = [
    ...acciones(m.main),
    alTocar(m.main, '[data-tab]', (b) => {
      pestana = b.dataset.tab
      m.repinta({ tab: true })
    }),
    alTocar(m.main, '[data-copia-enlace]', async (b) => aviso((await copiar(store.uno('pagos', b.closest('[data-pago]').dataset.pago).enlace)) ? 'Enlace copiado.' : 'No se pudo copiar.')),
    alTocar(m.main, '[data-confirma]', async (b) => {
      const p = store.uno('pagos', b.closest('[data-pago]').dataset.pago)
      if (await confirmar({ titulo: 'Marcar pago como recibido', texto: 'Hazlo solo si ya lo confirmaste por fuera, los pagos con enlace se marcan solos.', si: 'Marcar recibido' })) dlgRecibo(confirmarPago(p))
    }),
  ]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

// ───────────────────────── Sistemas ─────────────────────────

export const senal = (s) => {
  if (!s.ultima_senal) return { t: 'Sin señal todavía', c: 'mudo' }
  const min = (Date.now() - new Date(s.ultima_senal)) / 60000
  if (min < 60 * 26) return { t: min < 60 ? 'Activo hace un momento' : `Última señal ${fecha(s.ultima_senal, 'hora')}`, c: 'ok' }
  return { t: `Última señal ${relativo(s.ultima_senal)}`, c: min > 60 * 24 * 7 ? 'mal' : 'alerta' }
}

export const filaSistema = (s) => {
  const mem = store.lista('membresias', (x) => x.sistema_id === s.id && x.estado !== 'cancelada')[0]
  const e = estadoMembresia(mem)
  const sn = senal(s)
  const estados = { demo: 'Demo', prueba: 'En prueba', activo: 'Activo', suspendido: 'Suspendido', baja: 'De baja' }
  return `<div class="crm-sistema" data-sistema="${s.id}">
    <div class="a-entre"><div><p class="a-item-t">${esc(s.nombre)}</p><p class="a-item-s">${s.prospecto_id ? `<a class="a-enlace" href="#/crm/prospecto/${s.prospecto_id}">${esc(negocio(s.prospecto_id))}</a>` : 'Sin cliente'}${s.url ? ` · <a class="a-enlace" target="_blank" rel="noopener" href="${esc(s.url)}">${esc(s.url.replace(/^https?:\/\//, ''))}</a>` : ''}${s.version ? ` · v${esc(s.version)}` : ''}</p></div>
      <div class="a-fila"><span class="a-chip a-chip--${s.estado === 'suspendido' ? 'mal' : s.estado === 'activo' ? 'ok' : 'liso'}">${estados[s.estado] || 'Demo'}</span><span class="a-chip a-chip--${sn.c}">${esc(sn.t)}</span><span class="a-chip a-chip--${e.chip}">${esc(e.texto)}</span></div></div>
    <div class="a-fila" style="margin-top:12px">
      <button type="button" class="a-btn a-btn--ch" data-conectar>Conectar</button>
      <button type="button" class="a-btn a-btn--ch" data-accesos>Accesos</button>
      <button type="button" class="a-btn a-btn--ch" data-editar-sistema>Editar</button>
      <button type="button" class="a-btn a-btn--ch ${s.estado === 'suspendido' ? 'a-btn--pri' : 'a-btn--peligro'}" data-suspender>${s.estado === 'suspendido' ? 'Reactivar' : 'Suspender'}</button>
    </div>
  </div>`
}

export function accionesSistema(main) {
  const de = (b) => store.uno('sistemas', b.closest('[data-sistema]').dataset.sistema)
  return [
    alTocar(main, '[data-conectar]', (b) => dlgConectar(de(b))),
    alTocar(main, '[data-accesos]', (b) => dlgCredenciales(de(b))),
    alTocar(main, '[data-editar-sistema]', (b) => editarSistema(de(b))),
    alTocar(main, '[data-suspender]', async (b) => {
      const s = de(b)
      const suspender = s.estado !== 'suspendido'
      if (suspender && !(await confirmar({ titulo: `¿Suspender «${s.nombre}»?`, texto: 'El sistema se pausará la próxima vez que alguien lo abra, podrás reactivarlo aquí.', si: 'Suspender', peligro: true }))) return
      store.guardar('sistemas', { id: s.id, estado: suspender ? 'suspendido' : 'activo' })
      store.anotar(s.prospecto_id, 'sistema', suspender ? `Se suspendió «${s.nombre}».` : `Se reactivó «${s.nombre}».`, null, sesion.nombre)
    }),
  ]
}

export function vistaSistemas() {
  const m = marco('sistemas', (main) => {
    const L = store.lista('sistemas').sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es'))
    main.innerHTML = `
      ${cab({ k: 'Lo que hemos entregado', t: 'Sistemas', emblema: vineta('sistemas'), extra: '<p class="a-p" style="margin-top:12px">Estos son los sistemas que entregaste, cada uno avisa aquí que sigue funcionando.</p>', acc: '<button type="button" class="a-btn a-btn--pri" data-nuevo-sistema>Nuevo sistema</button>' })}
      ${L.length ? L.map(filaSistema).join('') : vacio('Todavía no has entregado sistemas', 'Deberías registrar aquí cada sistema que entregues, así podrás cuidarlo a distancia.')}`
  })
  const q = [...accionesSistema(m.main), alTocar(m.main, '[data-nuevo-sistema]', () => editarSistema())]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

export { etapa, chipEtapa, giro, filaCita, filaMembresia, acciones, vacio, tipoCita }
