import { store } from '../data/store.js'
import { ir, rutaActual } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { aviso, confirmar, dialogo } from '../app/capas.js'
import { agrupar, copiar, dinero, esc, fecha, mayus } from '../app/util.js'
import { METODOS } from '../data/esquema.js'
import { marco } from './marco.js'
import { vineta } from './vinetas.js'
import { cab, cifra, negocio, vacio } from './vistas.js'
import { confirmarPago, debePagar, estadoMembresia, nombreModalidad, puedeComprar, requiereAtencion, resumenCobranza } from './cobranza.js'
import { avisar, dlgHacerloSuyo, dlgPago, editarMembresia } from './dialogos.js'
import { botonRecibo, dlgRecibo } from './recibo.js'
import { conVuelta } from './hacer.js'
import { ico } from './iconos.js'
import { botonMas, menu } from './menu.js'

// Cobranza: arriba lo que hay que cobrar, con el botón para cobrarlo; después, quién va al corriente.

const ORDEN = { vencida: 0, prueba_vencida: 0, por_cobrar: 1, por_renovar: 2, por_vencer: 2, sin_fecha: 2, prueba: 3, al_corriente: 4, liquidada: 5, pausada: 6, cancelada: 7 }
const COLOR = { vencida: 'rojo', prueba_vencida: 'rojo', por_cobrar: 'rojo', por_vencer: 'amarillo', por_renovar: 'amarillo', sin_fecha: 'amarillo', prueba: 'azul', al_corriente: 'verde', liquidada: 'verde' }

/** Una membresía. Con `suya`, dentro del expediente: el título es la membresía, no el negocio. */
export const filaCuenta = (m, suya = false) => {
  const e = estadoMembresia(m)
  const urge = requiereAtencion(m)
  const tarde = ['vencida', 'prueba_vencida'].includes(e.id)
  const prueba = m.modalidad === 'prueba'
  const renueva = e.id === 'por_renovar'
  const son = debePagar(m)
  const que = suya || prueba ? '' : renueva ? `Renovación anual${son ? `, ${dinero(son)}` : ''}` : `${nombreModalidad(m.modalidad)}${m.monto ? `, ${dinero(m.monto)}` : ''}`
  const hasta = m.vence && !urge && m.estado !== 'cancelada' ? `${m.modalidad === 'contado' ? 'dominio, hospedaje y soporte hasta el' : 'cubre hasta el'} ${fecha(m.vence, 'media')}` : ''
  return `<li class="pend" data-membresia="${m.id}">
    <span class="pend-ico pend-ico--${COLOR[e.id] || 'tinta'}">${ico(e.id === 'pausada' ? 'reloj' : e.id === 'cancelada' ? 'cerrar' : 'dinero')}</span>
    ${suya ? '<div class="pend-tx">' : `<a class="pend-tx" href="#/crm/prospecto/${m.prospecto_id}?t=cuenta">`}<b>${esc(suya ? `${nombreModalidad(m.modalidad)}${m.monto ? `, ${dinero(m.monto)}` : ''}` : negocio(m.prospecto_id))}</b><span class="${tarde ? 'es-tarde' : ''}">${esc([urge || suya || ['pausada', 'cancelada', 'prueba', 'liquidada'].includes(e.id) ? e.texto : '', que, hasta].filter(Boolean).join('. ').replace(/\. (cubre|dominio)/, ', $1'))}</span>${suya && m.inicio ? `<span>Desde el ${esc(fecha(m.inicio, 'completa'))}</span>` : ''}${suya ? '</div>' : '</a>'}
    <div class="pend-acc">${urge ? `<button type="button" class="a-btn" data-avisar>${prueba ? 'Preguntarle' : 'Avisarle'}</button><button type="button" class="a-btn a-btn--fantasma" data-pagar>${prueba ? '¿Se queda?' : 'Ya pagó'}</button>` : ''}</div>
    ${botonMas(negocio(m.prospecto_id))}
  </li>`
}

const metodo = (id) => METODOS.find((x) => x.id === id)?.nombre || id || ''
const PAGO = { confirmado: ['verde', 'listo'], pendiente: ['amarillo', 'reloj'], fallido: ['rojo', 'cerrar'], reembolsado: ['tinta', 'cerrar'] }
export const filaPago = (g, suyo = false) => {
  const [color, i] = PAGO[g.estado] || PAGO.pendiente
  const datos = [mayus(fecha(g.fecha || g.creado, 'corta')), metodo(g.metodo).toLowerCase(), g.referencia, g.registrado_por && `lo registró ${g.registrado_por}`].filter(Boolean).join(', ')
  const como = g.estado === 'pendiente' ? 'todavía no entra' : g.estado === 'fallido' ? 'el cobro falló' : g.estado === 'reembolsado' ? 'se le devolvió' : ''
  return `<li class="pend cuenta" data-pago="${g.id}">
    <span class="pend-ico pend-ico--${color}">${ico(i)}</span>
    ${suyo ? '<div class="pend-tx">' : `<a class="pend-tx" href="#/crm/prospecto/${g.prospecto_id}?t=cuenta">`}<b>${esc(suyo ? mayus(g.concepto || 'Pago') : negocio(g.prospecto_id))}</b>${suyo ? (como ? `<span>${mayus(como)}</span>` : '') : `<span>${esc([g.concepto, como].filter(Boolean).join(', '))}</span>`}<span>${esc(datos)}${suyo && g.cubre_hasta ? `, cubre hasta el ${esc(fecha(g.cubre_hasta, 'corta'))}` : ''}</span>${suyo ? '</div>' : '</a>'}
    <div class="pend-acc cuenta-acc"><b class="cuenta-n a-num">${dinero(g.monto || 0)}</b>${g.estado === 'confirmado' ? botonRecibo(g) : g.estado === 'pendiente' ? `${g.enlace ? '<button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-copia-enlace>Copiar enlace</button>' : ''}<button type="button" class="a-btn a-btn--ch" data-confirma>Ya entró</button>` : ''}</div>
  </li>`
}

export function vistaCobranza() {
  let pestana = 'membresias'
  const m = marco('cobranza', (main) => {
    const r = resumenCobranza()
    const mem = store.lista('membresias').sort((a, b) => (ORDEN[estadoMembresia(a).id] ?? 9) - (ORDEN[estadoMembresia(b).id] ?? 9) || (a.vence || '').localeCompare(b.vence || ''))
    const pagos = store.lista('pagos').sort((a, b) => (b.fecha || b.creado || '').localeCompare(a.fecha || a.creado || ''))
    const urgen = mem.filter(requiereAtencion)
    const cobrar = urgen.filter((x) => x.modalidad !== 'prueba')
    const bien = mem.filter((x) => !requiereAtencion(x) && !['cancelada', 'pausada'].includes(x.estado))
    const fuera = mem.filter((x) => ['cancelada', 'pausada'].includes(x.estado))
    const st = store.ajuste('stripe') || {}
    const grupo = (t, l, n = '') => (l.length ? `<section class="cuentas-g"><div class="hoy-lista-cab"><h2 class="a-h2">${t}</h2>${n}</div><ol class="pends">${l.map((x) => filaCuenta(x)).join('')}</ol></section>` : '')
    main.innerHTML = `
      ${cab({
        k: 'Membresía Soma y pagos únicos',
        t: 'Cobranza',
        emblema: vineta('cobranza'),
        acc: `<button type="button" class="a-btn a-btn--pri a-btn--g" data-registrar>${ico('mas')}Registrar un pago</button><a class="a-btn a-btn--g" href="#/crm/gastos">Lo que pagamos</a>${st.conectado ? `<span class="a-chip a-chip--${st.modo === 'real' ? 'ok' : 'azul'}">Tarjeta ${st.modo === 'real' ? 'conectada' : 'en modo de prueba'}</span>` : '<a class="a-btn a-btn--fantasma" href="#/crm/ajustes?abre=tarjeta">Conectar pagos con tarjeta</a>'}`,
      })}
      <div class="a-rejilla crm-cifras">
        ${cifra(r.cobradoMes, 'Cobrado este mes', 'dinero')}
        ${cifra(r.mensualRecurrente, 'Entra cada mes por membresías', 'dinero')}
        ${cifra(r.porVencer.length, 'Por vencer')}
        ${cifra(r.vencidas.length, 'Vencidas o por cobrar')}
      </div>
      <div class="a-tabs" style="margin-top:28px" role="tablist">
        <button type="button" class="a-tab" role="tab" data-tab="membresias" aria-selected="${pestana === 'membresias'}">Clientes</button>
        <button type="button" class="a-tab" role="tab" data-tab="pagos" aria-selected="${pestana === 'pagos'}">Pagos</button>
      </div>
      <div class="crm-cuerpo" data-cuerpo>${
        pestana === 'membresias'
          ? mem.length
            ? `${grupo('Hay que cobrar', cobrar, `<span class="hoy-n a-num">${cobrar.length}</span>`)}${grupo('Se les acaba la prueba', urgen.filter((x) => x.modalidad === 'prueba'))}${grupo('Al corriente', bien)}${grupo('En pausa o cancelados', fuera)}`
            : vacio('Todavía no cobras membresías', 'Aparecerán aquí cuando un cliente acepte su propuesta.')
          : pagos.length
            ? [...agrupar(pagos, (p) => (p.fecha || p.creado || '').slice(0, 7))]
                .map(([mes, L]) => `<section class="cuentas-g"><p class="hoy-dia">${esc(mayus(fecha(`${mes}-01`, 'mes')))}<span>${dinero(L.filter((p) => p.estado === 'confirmado').reduce((s, p) => s + (Number(p.monto) || 0), 0))} cobrados</span></p><ol class="pends">${L.map((x) => filaPago(x)).join('')}</ol></section>`)
                .join('')
            : vacio('Todavía no has registrado pagos', 'Cada pago quedará aquí con su fecha, su recibo y quién lo recibió.')
      }</div>`
  })
  const q = [
    alTocar(m.main, '[data-tab]', (b) => {
      pestana = b.dataset.tab
      m.repinta({ tab: true })
    }),
    alTocar(m.main, '[data-registrar]', registraPago),
    ...accionesCuenta(m.main),
  ]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

/** Lo que hacen los botones de una membresía y de un pago, en Cobranza y en el expediente. */
export function accionesCuenta(main) {
  const deM = (b) => {
    const x = store.uno('membresias', b.closest('[data-membresia]').dataset.membresia)
    return { x, p: store.uno('prospectos', x.prospecto_id) }
  }
  const deG = (b) => store.uno('pagos', b.closest('[data-pago]').dataset.pago)
  return [
    alTocar(main, '[data-avisar]', (b) => {
      const { x, p } = deM(b)
      avisar({ prospecto: p, membresia: x })
    }),
    alTocar(main, '[data-pagar]', (b) => {
      const { x, p } = deM(b)
      dlgPago({ prospecto: p, membresia: x })
    }),
    alTocar(main, '[data-recibo]', (b) => dlgRecibo(store.uno('pagos', b.dataset.recibo))),
    alTocar(main, '[data-confirma]', async (b) => {
      const g = deG(b)
      if (g.enlace && !(await confirmar({ titulo: '¿Ya entró este pago?', texto: 'Los pagos con tarjeta se marcan solos, hazlo a mano solo si ya lo viste en la cuenta.', si: 'Sí, ya entró' }))) return
      dlgRecibo(confirmarPago(g))
    }),
    alTocar(main, '[data-membresia] [data-mas-op]', (b) => {
      const { x, p } = deM(b)
      const aqui = rutaActual().startsWith('/crm/prospecto/')
      const va = !['cancelada', 'pausada'].includes(x.estado)
      menu(p?.negocio || 'Membresía', [
        { t: x.modalidad === 'prueba' ? '¿Se queda con el sistema?' : 'Registrar un pago', ico: x.modalidad === 'prueba' ? 'listo' : 'dinero', hace: () => dlgPago({ prospecto: p, membresia: x }) },
        { t: 'Mandarle un mensaje', ico: 'mensaje', hace: () => avisar({ prospecto: p, membresia: x }) },
        puedeComprar(x) && { t: 'Quiere comprar su sistema', ico: 'llave', hace: () => dlgHacerloSuyo({ prospecto: p, membresia: x }) },
        { t: 'Editar la membresía', ico: 'lapiz', hace: () => editarMembresia(x, p) },
        !aqui && { t: 'Abrir su expediente', ico: 'local', hace: () => ir(`/crm/prospecto/${p.id}`) },
        va ? { t: 'Poner en pausa', ico: 'reloj', hace: () => conVuelta('membresias', x, { estado: 'pausada' }, 'La membresía quedó en pausa, no se le cobrará.') } : { t: 'Reactivarla', ico: 'sigue', hace: () => conVuelta('membresias', x, { estado: 'activa' }, 'La membresía está activa otra vez.') },
      ])
    }),
    alTocar(main, '[data-copia-enlace]', async (b) => aviso((await copiar(deG(b).enlace)) ? 'Enlace copiado.' : 'No se pudo copiar.')),
  ]
}

/** De quién es el pago: primero los clientes; con uno solo, ni se pregunta. */
export async function registraPago() {
  const conM = new Set(store.lista('membresias', (x) => x.estado !== 'cancelada').map((x) => x.prospecto_id))
  const L = store.lista('prospectos', (p) => p.etapa === 'cliente' || conM.has(p.id)).sort((a, b) => a.negocio.localeCompare(b.negocio, 'es'))
  if (!L.length) return aviso('Todavía no tienes clientes, primero activa una propuesta.')
  const id =
    L.length === 1
      ? L[0].id
      : await dialogo({
          titulo: '¿Quién pagó?',
          ancho: 420,
          html: `<div class="crm-opciones">${L.map((p) => `<button type="button" class="a-btn a-btn--g" data-p="${p.id}">${ico('local')}<span>${esc(p.negocio)}</span></button>`).join('')}</div>`,
          alAbrir: (dlg, cerrar) => dlg.addEventListener('click', (e) => e.target.closest('[data-p]') && cerrar(e.target.closest('[data-p]').dataset.p)),
        })
  if (!id) return
  const suyas = store.lista('membresias', (x) => x.prospecto_id === id && x.estado !== 'cancelada')
  dlgPago({ prospecto: store.uno('prospectos', id), membresia: suyas.find(requiereAtencion) || suyas[0] || null })
}
