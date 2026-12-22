import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { dia, diasPara, dinero, esc, fecha, mayus, sumaMeses } from '../app/util.js'
import { marco } from './marco.js'
import { vineta } from './vinetas.js'
import { cab, cifra, negocio } from './vistas.js'
import { area, campo, GUARDAR, lista } from './dialogos.js'
import { conVuelta } from './hacer.js'
import { ico } from './iconos.js'
import { botonMas, menu } from './menu.js'
import { CADA, cadaCuanto, CORREO, cuestaMantener, deSoma, DOMINIOS, dolar, entraDe, esDominio, limpiaDominio, mantenidos, porRenovar, precioDominio, proxima, resumenGastos, siRenueva, sugiereDominio, TIPOS, tipoDe, vigentes, yaNoPaga } from './servicios.js'

// «Lo que pagamos»: los dominios, el hospedaje, la base de datos y los correos. Arriba, cuánto sale y
// cuánto entra; después lo que es de todos y lo de cada cliente. Lo que se acerca avisa en «Hoy».

export const PAGINA = { Hostinger: 'https://hpanel.hostinger.com/', Supabase: 'https://supabase.com/dashboard' }

const cuesta = (s) => (s.moneda === 'USD' ? `US$${Number(s.costo) || 0}` : dinero(s.costo || 0))

export function filaServicio(s) {
  const t = tipoDe(s)
  const cuando = proxima(s)
  const d = cuando ? diasPara(cuando) : null
  const pronto = !s.auto && d !== null && d <= 30
  const solo = yaNoPaga(s)
  const dice = solo
    ? `Ya no es cliente, deberías dejar que venza${cuando ? ` el ${fecha(cuando, 'completa')}` : ''}`
    : !cuando
      ? 'Falta anotar cuándo se renueva'
      : d < 0
        ? `Venció el ${fecha(cuando, 'completa')}, revisa si sigue abierto`
        : s.auto
          ? `Se cobra solo el ${fecha(cuando, 'completa')}`
          : `Hay que renovarlo antes del ${fecha(cuando, 'completa')}`
  return `<li class="pend cuenta" data-servicio="${s.id}">
    <span class="pend-ico pend-ico--${d !== null && d < 0 ? 'rojo' : t.color}">${ico(t.ico)}</span>
    <div class="pend-tx"><b>${esc(s.nombre || t.nombre)}</b><span class="${d !== null && d < 0 ? 'es-tarde' : ''}">${esc(dice)}</span></div>
    <div class="pend-acc cuenta-acc"><b class="cuenta-n gas-n a-num">${cuesta(s)}<small>${cadaCuanto(s)}</small></b>${pronto && !solo ? '<button type="button" class="a-btn a-btn--ch" data-renovado>Ya lo renové</button>' : ''}</div>
    ${botonMas(s.nombre || t.nombre)}
  </li>`
}

/** Ya se pagó: la fecha avanza lo que cubre, y se puede deshacer. */
export function renovado(s) {
  const vence = siRenueva(s)
  store.anotar(s.prospecto_id, 'gasto', `Se renovó ${s.nombre}, ${cuesta(s)}. Queda hasta el ${fecha(vence, 'completa')}.`, { servicio_id: s.id }, sesion.nombre)
  conVuelta('servicios', s, { vence }, `Queda cubierto hasta el ${fecha(vence, 'completa')}.`)
}

// ───────────────────────── Anotarlos ─────────────────────────

/** El dominio de un cliente. Con escribirlo basta: lo que cuesta y cuándo se renueva se llenan solos. */
export async function dlgDominio(p, s = null) {
  const r = await dialogo({
    titulo: s ? 'Su dominio' : `El dominio de ${p.negocio}`,
    ancho: 520,
    html: `<div class="a-campos a-campos--2 a-campos--par">
      <div class="a-ancho">${campo('Dominio', 'nombre', s?.nombre || sugiereDominio(p.negocio), 'required autofocus autocapitalize="none" autocomplete="off" spellcheck="false" inputmode="url"')}</div>
      ${campo('Cada año cuesta', 'costo', s?.costo ?? '', 'type="number" min="0" step="1"')}
      ${campo('Se renueva el', 'vence', s?.vence || dia(sumaMeses(dia(), 12)), 'type="date"')}
      <div class="a-ancho">${lista('Cómo se renueva', 'auto', [['0', 'A mano, avísame 30 días antes'], ['1', 'Se cobra solo en la tarjeta']], s?.auto ? '1' : '0')}</div>
    </div><p class="a-ayuda gas-dice" data-dice role="status"></p>`,
    acciones: GUARDAR,
    alAbrir(dlg) {
      const n = dlg.querySelector('[name="nombre"]')
      const c = dlg.querySelector('[name="costo"]')
      let puesto = s ? null : ''
      const lee = () => {
        const d = limpiaDominio(n.value)
        const x = precioDominio(d)
        const dice = dlg.querySelector('[data-dice]')
        if (x && puesto !== null && c.value === puesto) c.value = puesto = String(x[1])
        const trampa = x && x[1] > DOMINIOS.com[1] * 2 && x[0] < 100
        dice.classList.toggle('es-alerta', !!trampa)
        dice.textContent = !d ? '' : !esDominio(d) ? 'Le falta la terminación, por ejemplo .com.' : !x ? 'No tengo el precio de esa terminación, revísalo en Hostinger.' : trampa ? `El primer año cuesta ${dinero(x[0])}, pero después serán ${dinero(x[1])} cada año. Un .com se queda en ${dinero(DOMINIOS.com[1])}.` : `En Hostinger, el primer año cuesta ${dinero(x[0])} y cada renovación ${dinero(x[1])}.`
      }
      dlg.addEventListener('input', lee)
      lee()
    },
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      const nombre = limpiaDominio(f.nombre)
      if (!esDominio(nombre)) return aviso('Ese dominio no está completo, revisa cómo termina.'), false
      const fila = store.guardar('servicios', { ...(s ? { id: s.id } : { prospecto_id: p.id, tipo: 'dominio', proveedor: 'Hostinger', moneda: 'MXN', cada: 12, estado: 'activo' }), nombre, costo: f.costo ?? precioDominio(nombre)?.[1] ?? 0, vence: f.vence || null, auto: f.auto === '1' })
      aviso('Guardado, te avisaré antes de que venza.', { tipo: 'ok' })
      return fila
    },
  })
  return r?.id ? r : null
}

/** Cualquier otro gasto: hospedaje, base de datos, correo o lo que sea. */
export async function dlgServicio(s = {}) {
  if (s.tipo === 'dominio' && s.prospecto_id && s.id) return dlgDominio(store.uno('prospectos', s.prospecto_id), s)
  const quienes = store.lista('prospectos', (p) => p.etapa === 'cliente' || p.id === s.prospecto_id).sort((a, b) => (a.negocio || '').localeCompare(b.negocio || '', 'es'))
  const r = await dialogo({
    titulo: s.id ? 'Editar gasto' : s.titulo || 'Nuevo gasto',
    ancho: 560,
    html: `${s.ayuda ? `<p class="dlg-texto">${esc(s.ayuda)}</p>` : ''}<div class="a-campos a-campos--2 a-campos--par" style="margin-top:14px">
      <div class="a-ancho">${campo('Nombre', 'nombre', s.nombre, 'required autofocus')}</div>
      ${lista('Qué es', 'tipo', TIPOS.map((t) => [t.id, t.nombre]), s.tipo || 'otro')}
      ${lista('De quién', 'prospecto_id', [['', 'De Soma, para todos'], ...quienes.map((p) => [p.id, p.negocio])], s.prospecto_id || '')}
      ${campo('Cuánto cuesta', 'costo', s.costo ?? '', 'type="number" min="0" step="0.01" required')}
      ${lista('En qué moneda', 'moneda', [['MXN', 'Pesos'], ['USD', 'Dólares']], s.moneda || 'MXN')}
      ${lista('Cada cuánto se paga', 'cada', CADA.map(([n, t]) => [n, t]), s.cada || 12)}
      ${campo('Siguiente pago', 'vence', s.vence || dia(sumaMeses(dia(), s.cada || 12)), 'type="date"')}
      ${lista('Cómo se renueva', 'auto', [['0', 'A mano, avísame'], ['1', 'Se cobra solo']], s.auto ? '1' : '0')}
      <div data-dolar hidden>${campo('El dólar está en', 'dolar', dolar(), 'type="number" min="1" step="0.01"')}</div>
      ${area('Notas', 'notas', s.notas, 2)}
    </div>`,
    acciones: GUARDAR,
    alAbrir(dlg) {
      const m = dlg.querySelector('[name="moneda"]')
      const pon = () => (dlg.querySelector('[data-dolar]').hidden = m.value !== 'USD')
      m.addEventListener('change', pon)
      pon()
    },
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      if (!f.nombre) return aviso('Falta el nombre.'), false
      if (f.costo === null) return aviso('Falta cuánto cuesta.'), false
      if (f.moneda === 'USD' && f.dolar) store.ponAjuste('gastos', { ...store.ajuste('gastos'), dolar: f.dolar })
      delete f.dolar
      aviso('Guardado.', { tipo: 'ok' })
      return store.guardar('servicios', { ...(s.id ? { id: s.id } : { estado: 'activo', proveedor: s.proveedor || null }), ...f, cada: Number(f.cada), auto: f.auto === '1', prospecto_id: f.prospecto_id || null, vence: f.vence || null })
    },
  })
  return r?.id ? r : null
}

/** Lo que se le puede anotar a un cliente. */
export const agregaA = (p) =>
  menu(`Lo que se paga por ${p.negocio}`, [
    { t: 'Su dominio', ico: 'dominio', hace: () => dlgDominio(p) },
    { t: 'Su correo', ico: 'correo', hace: () => dlgServicio({ tipo: 'correo', prospecto_id: p.id, proveedor: 'Hostinger', nombre: `Correo de ${p.negocio}`, costo: CORREO, cada: 12 }) },
    { t: 'Otro gasto', ico: 'recibo', hace: () => dlgServicio({ prospecto_id: p.id }) },
  ])

// Los dos que Soma necesita una sola vez, con lo que conviene saber antes de pagarlos.
const PRIMEROS = [
  {
    tipo: 'hospedaje',
    t: 'Un solo hospedaje para todos',
    d: `El plan Unlimited de Hostinger aguanta todos los sitios que hagan. Cuatro años juntos cuestan ${dinero(2832)}, y renovar uno solo cuesta ${dinero(3600)}.`,
    b: 'Ya lo compramos',
    s: { tipo: 'hospedaje', nombre: 'Hospedaje de Soma', proveedor: 'Hostinger', costo: 2832, cada: 48, titulo: 'El hospedaje de Soma' },
  },
  {
    tipo: 'base',
    t: 'Una sola base de datos',
    d: 'Para empezar basta la gratis de Supabase. Cuando un cliente la use todos los días, pasen a la de US$25 al mes, que cuesta lo mismo con uno que con treinta.',
    b: 'Ya la pagamos',
    s: { tipo: 'base', nombre: 'Base de datos de Soma', proveedor: 'Supabase', costo: 25, moneda: 'USD', cada: 1, auto: true, titulo: 'La base de datos de Soma' },
  },
]

// ───────────────────────── La pantalla ─────────────────────────

/** Lo que queda con un cliente al mes, en una frase corta. */
export function deja(p_id) {
  const entra = entraDe(p_id)
  const { total } = cuestaMantener(p_id)
  if (!entra) return `Mantenerlo cuesta unos ${dinero(Math.round(total))} al mes`
  return `Paga ${dinero(Math.round(entra))} al mes y mantenerlo cuesta ${dinero(Math.round(total))}, quedan ${dinero(Math.round(entra - total))}`
}

export function vistaGastos() {
  const m = marco('cobranza', (main) => {
    const r = resumenGastos()
    const mios = deSoma()
    const vivos = mantenidos()
    const quienes = [...new Set([...vigentes().map((s) => s.prospecto_id).filter(Boolean), ...vivos])].map((id) => store.uno('prospectos', id)).filter(Boolean).sort((a, b) => (a.negocio || '').localeCompare(b.negocio || '', 'es'))
    const pronto = porRenovar().filter((x) => !x.s.auto && !yaNoPaga(x.s)).length
    const faltan = PRIMEROS.filter((x) => !mios.some((s) => s.tipo === x.tipo))
    const sale = Math.round(r.sale)
    const entra = Math.round(r.entra)
    main.innerHTML = `
      ${cab({
        k: '<a class="a-enlace" href="#/crm/cobranza">Cobranza</a> / Dominios, hospedaje y base de datos',
        t: 'Lo que pagamos',
        emblema: vineta('cobranza'),
        extra: `<p class="hoy-lectura">${esc(!r.lista.length ? 'Anota aquí lo que cuesta mantener los sistemas, cada renovación avisará sola en «Hoy».' : !entra ? `Cada mes salen ${dinero(sale)} y todavía no entra nada por membresías.` : r.queda >= 0 ? `Cada mes entran ${dinero(entra)} y salen ${dinero(sale)}, les quedan ${dinero(entra - sale)}.` : `Cada mes salen ${dinero(sale)} y entran ${dinero(entra)}, faltan ${dinero(sale - entra)}.`)}</p>`,
        acc: `<button type="button" class="a-btn a-btn--pri a-btn--g" data-nuevo-gasto>${ico('mas')}Agregar un gasto</button>`,
      })}
      ${
        r.lista.length
          ? `<div class="a-rejilla crm-cifras">${cifra(sale, 'Sale cada mes', 'dinero')}${cifra(entra, 'Entra cada mes por membresías', 'dinero')}${cifra(Math.round(r.sale * 12), 'Sale en un año', 'dinero')}${cifra(pronto, 'Por renovar este mes')}</div>`
          : ''
      }
      <section class="cuentas-g gas-g"><div class="hoy-lista-cab"><h2 class="a-h2">De Soma, para todos los clientes</h2></div>
        ${mios.length ? `<ol class="pends">${mios.map(filaServicio).join('')}</ol>` : ''}
        ${faltan.length ? `<div class="gas-primeros">${faltan.map((x) => `<article class="a-tarjeta gas-p"><span class="pend-ico pend-ico--${tipoDe(x.s).color}">${ico(tipoDe(x.s).ico)}</span><h3 class="a-h3">${esc(x.t)}</h3><p class="a-p">${esc(x.d)}</p><button type="button" class="a-btn" data-primero="${x.tipo}">${esc(x.b)}</button></article>`).join('')}</div>` : ''}
      </section>
      ${
        quienes.length
          ? quienes
              .map((p) => {
                const L = vigentes(p.id)
                return `<section class="cuentas-g gas-g"><div class="hoy-lista-cab"><h2 class="a-h2"><a href="#/crm/prospecto/${p.id}?t=cuenta">${esc(p.negocio)}</a></h2><button type="button" class="a-btn a-btn--ch hoy-quien" data-agrega="${p.id}">Agregar</button></div>
                  <p class="gas-deja">${esc(vivos.has(p.id) ? `${deja(p.id)}.` : 'Ya no es cliente, lo suyo no conviene renovarlo.')}</p>
                  ${L.length ? `<ol class="pends">${L.map(filaServicio).join('')}</ol>` : `<p class="a-p">Todavía no tiene dominio, con anotarlo te avisaré antes de que venza.</p>`}</section>`
              })
              .join('')
          : `<section class="cuentas-g gas-g"><div class="hoy-lista-cab"><h2 class="a-h2">De cada cliente</h2></div><p class="a-p">Cuando un negocio sea cliente, su dominio y su correo irán aquí.</p></section>`
      }`
  })
  const q = [
    alTocar(m.main, '[data-nuevo-gasto]', () => dlgServicio()),
    alTocar(m.main, '[data-primero]', (b) => {
      const x = PRIMEROS.find((y) => y.tipo === b.dataset.primero)
      dlgServicio({ ...x.s, vence: dia(sumaMeses(dia(), x.s.cada)) })
    }),
    alTocar(m.main, '[data-agrega]', (b) => agregaA(store.uno('prospectos', b.dataset.agrega))),
    ...accionesServicio(m.main),
  ]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}

/** Los botones de cada gasto, aquí y en el expediente. */
export function accionesServicio(main) {
  const de = (b) => store.uno('servicios', b.closest('[data-servicio]').dataset.servicio)
  return [
    alTocar(main, '[data-renovado]', (b) => renovado(de(b))),
    alTocar(main, '[data-servicio] [data-mas-op]', (b) => {
      const s = de(b)
      menu(s.nombre, [
        { t: 'Editar', ico: 'lapiz', hace: () => dlgServicio(s) },
        !s.auto && s.vence && { t: 'Ya lo renové', ico: 'listo', hace: () => renovado(s) },
        PAGINA[s.proveedor] && { t: `Abrir ${s.proveedor}`, ico: 'flecha', url: PAGINA[s.proveedor] },
        s.prospecto_id && { t: `Abrir ${negocio(s.prospecto_id)}`, ico: 'local', hace: () => ir(`/crm/prospecto/${s.prospecto_id}`) },
        { t: 'Ya no se paga', ico: 'cerrar', peligro: true, hace: () => conVuelta('servicios', s, { estado: 'baja' }, `${mayus(s.nombre)} ya no se cuenta.`) },
      ])
    }),
  ]
}
