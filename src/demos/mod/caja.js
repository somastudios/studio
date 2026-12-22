import { esc, dinero, toca, hoja, relojes, hora, haceMin, porGrupo, tono, iniciales } from '../kit.js'
import { propinas } from '../piso-vistas.js'

// Caja y cobro.
//   venta — tableta: se arma la venta, se cobra en efectivo o con tarjeta y queda registrada.
//   corte — tableta: al cerrar el turno se cuenta el efectivo y se compara con lo vendido.
//   fiado — teléfono: lo que cada cliente debe, con sus abonos y un recordatorio amable.
//   link  — teléfono: se cobra a distancia con un enlace que el cliente paga desde su teléfono.
//   propinas — tableta: el corte de propinas del turno (está en ../piso-vistas.js).

const sinArt = (s) => String(s).replace(/^(los|las|el|la)\s+/i, '')

export default {
  id: 'caja',
  nombre: 'Caja y cobro',
  vistas: {
    venta: { titulo: 'Así se cobra', dispositivo: 'tableta' },
    corte: { titulo: 'Así se cierra el turno', dispositivo: 'tableta' },
    fiado: { titulo: 'Así se lleva lo que le deben', dispositivo: 'telefono' },
    link: { titulo: 'Así se cobra a distancia', dispositivo: 'telefono' },
    propinas: { titulo: 'Así se reparten las propinas', dispositivo: 'tableta' },
  },
  montar(el, ctx) {
    return { venta, corte, fiado, link, propinas }[ctx.vista](el, ctx)
  },
}

/** Lo que se vende en este negocio: productos, o servicios si de eso vive. */
const catalogo = (m, nicho) => (['cuidado', 'salud'].includes(nicho?.familia) ? m.servicios.filter((s) => s.precio > 0).map((s) => ({ nombre: s.nombre, precio: s.precio, categoria: 'Servicios' })) : []).concat(m.productos)

// ───────────────────────── Punto de venta ─────────────────────────

function venta(el, { negocio, m, v, nicho, avisar }) {
  const cosas = catalogo(m, nicho)
  const cats = porGrupo(cosas, 'categoria')
  const ticket = new Map() // nombre → cantidad
  let cat = cats[0][0]
  let folio = 482
  let hoy = { ventas: 37, total: 12480 }
  const precio = (n) => cosas.find((p) => p.nombre === n).precio
  const total = () => [...ticket].reduce((s, [n, c]) => s + c * precio(n), 0)

  function pintar() {
    const lista = cats.find(([c]) => c === cat)[1]
    el.innerHTML = `
      <header class="dk-barra">
        <div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · caja</p><p class="dk-barra-s">Atiende ${esc(m.personal[0])} · hoy van ${hoy.ventas} ventas, ${dinero(hoy.total)}</p></div>
        <span class="dk-chip dk-chip--ok">Turno abierto</span>
      </header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)">
        <section data-rueda>
          <nav class="dk-tabs dk-tabs--dentro" role="tablist">${cats.map(([c]) => `<button class="dk-tab" role="tab" aria-selected="${c === cat}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</nav>
          <div class="dk-rejilla dk-rejilla--3">
            ${lista
              .map(
                (p) => `<button class="dk-tarjeta cj-tecla" data-mas="${esc(p.nombre)}" style="margin:0;text-align:left">
                  <span class="dk-mosaico dk-mosaico--ch" style="background:${tono(p.nombre)};color:#333">${esc(p.nombre.charAt(0))}</span>
                  <p class="dk-fila-t dk-mt">${esc(p.nombre)}</p><p class="dk-fila-s dk-num">${dinero(p.precio)}</p>
                  ${ticket.get(p.nombre) ? `<span class="dk-chip dk-chip--acento cj-n">${ticket.get(p.nombre)}</span>` : ''}
                </button>`,
              )
              .join('')}
          </div>
        </section>
        <aside style="display:flex;flex-direction:column">
          <p class="dk-sub">Venta #${folio}</p>
          <div class="dk-crece dk-mt" data-rueda style="overflow-y:auto">
            ${
              ticket.size
                ? [...ticket]
                    .map(
                      ([n, c]) => `<div class="dk-entre" style="padding:8px 0;border-bottom:1px solid var(--dk-linea)">
                        <div class="dk-crece"><p class="dk-fila-t">${esc(n)}</p><p class="dk-fila-s dk-num">${dinero(precio(n))}</p></div>
                        <span class="dk-cant"><button class="dk-ico-btn" data-menos="${esc(n)}" aria-label="Quitar uno">−</button>${c}<button class="dk-ico-btn dk-ico-btn--pri" data-mas="${esc(n)}" aria-label="Agregar uno">+</button></span>
                      </div>`,
                    )
                    .join('')
                : `<p class="dk-nota" style="padding:18px 0">Toque lo que se lleva ${esc(v.cliente)} y aquí se irá armando la venta.</p>`
            }
          </div>
          <div class="dk-sep"></div>
          <div class="dk-entre"><span class="dk-fuerte">Total</span><span class="dk-titulo dk-titulo--g dk-num">${dinero(total())}</span></div>
          <div class="dk-rejilla dk-mt-g">
            <button class="dk-btn" data-cobra="efectivo" ${ticket.size ? '' : 'disabled'}>Efectivo</button>
            <button class="dk-btn dk-btn--pri" data-cobra="tarjeta" ${ticket.size ? '' : 'disabled'}>Tarjeta</button>
          </div>
        </aside>
      </div>`
  }

  function cobrar(metodo) {
    const t = total()
    const billetes = [...new Set([t, Math.ceil(t / 50) * 50, Math.ceil(t / 100) * 100, Math.ceil(t / 500) * 500])].slice(0, 4)
    let recibido = metodo === 'efectivo' ? billetes[1] ?? t : t
    const cuerpo = () => `
      <p class="dk-titulo">Cobrar ${dinero(t)}</p>
      ${
        metodo === 'efectivo'
          ? `<p class="dk-etq">¿Con cuánto paga?</p>
             <div class="dk-rejilla dk-rejilla--4">${billetes.map((b) => `<button class="dk-btn dk-btn--chico ${b === recibido ? 'dk-btn--oscuro' : ''}" data-recibe="${b}">${dinero(b)}</button>`).join('')}</div>
             <div class="dk-tarjeta dk-mt-g"><div class="dk-entre"><span>Cambio</span><span class="dk-titulo dk-titulo--g dk-num">${dinero(recibido - t)}</span></div></div>`
          : `<div class="dk-tarjeta dk-mt-g"><p class="dk-fuerte">Acerque la tarjeta a la terminal</p><p class="dk-nota dk-pulso">Esperando el pago…</p></div>`
      }
      <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-listo>Registrar venta</button>
      <button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Volver</button>`
    const h = hoja(el, cuerpo())
    h.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-recibe]')
      if (b) {
        recibido = +b.dataset.recibe
        h.el.innerHTML = cuerpo()
      }
      if (e.target.closest('[data-listo]')) {
        h.cerrar()
        hoy = { ventas: hoy.ventas + 1, total: hoy.total + t }
        avisar(`Venta #${folio} registrada · ${metodo === 'efectivo' ? `cambio ${dinero(recibido - t)}` : 'pagó con tarjeta'}`)
        folio++
        ticket.clear()
        pintar()
      }
    })
  }

  toca(el, '[data-cat]', (b) => {
    cat = b.dataset.cat
    pintar()
  })
  toca(el, '[data-mas]', (b) => {
    ticket.set(b.dataset.mas, (ticket.get(b.dataset.mas) || 0) + 1)
    pintar()
  })
  toca(el, '[data-menos]', (b) => {
    const n = (ticket.get(b.dataset.menos) || 0) - 1
    n > 0 ? ticket.set(b.dataset.menos, n) : ticket.delete(b.dataset.menos)
    pintar()
  })
  toca(el, '[data-cobra]', (b) => cobrar(b.dataset.cobra))

  // arranca con una venta a medias, para que se entienda de un vistazo
  ticket.set(cosas[0].nombre, 2)
  ticket.set(cosas[Math.min(3, cosas.length - 1)].nombre, 1)
  pintar()
  return { destruir() {} }
}

// ───────────────────────── Corte de caja ─────────────────────────

const DEN = [500, 200, 100, 50, 20, 10]
const FONDO = 500
const RETIRO = 600
const VENDIDO = { efectivo: 4380, tarjeta: 6120, transferencia: 1150 }
// quien cuenta ya lleva casi todo: faltan cuarenta pesos por explicar
const BILLETES = { 500: 5, 200: 5, 100: 5, 50: 4, 20: 2, 10: 0 }
/** Los cuarenta pesos: una salida chica que alguien anotó desde su celular y nadie ha autorizado. */
export const SALIDA = { que: 'Garrafón de agua', n: 40, de: 2 }
export const CORTE = { fondo: FONDO, efectivo: VENDIDO.efectivo, retiro: RETIRO, debe: FONDO + VENDIDO.efectivo - RETIRO, contado: DEN.reduce((s, d) => s + d * BILLETES[d], 0) }

function corte(el, { negocio, m, nicho, avisar }) {
  const cuenta = { ...BILLETES }
  const contado = () => DEN.reduce((s, d) => s + d * cuenta[d], 0)
  let autorizada = false
  const debe = () => CORTE.debe - (autorizada ? SALIDA.n : 0)
  const falta = () => contado() - debe()
  const MOV = [
    { h: 8, quien: m.personal[0], t: 'Abrió el turno con fondo', n: FONDO },
    { h: 196, quien: m.personal[1], t: 'Cobró en efectivo', n: 385 },
    { h: 174, quien: m.personal[0], t: 'Retiro para proveedor', n: -RETIRO },
    { h: 61, quien: m.personal[2], t: 'Cobró en efectivo', n: 240 },
    { h: 12, quien: m.personal[1], t: 'Cobró en efectivo', n: 465 },
  ]
  let cerrado = false
  // La merma ya anotada no es dinero que falte
  const comida = nicho?.familia === 'comida'
  const MERMA = comida ? [{ que: `1 × ${m.productos[m.productos.length - 2].nombre}`, por: 'Se cayó', n: m.productos[m.productos.length - 2].precio }, { que: `1 × ${m.productos[1].nombre}`, por: 'Pedido equivocado', n: m.productos[1].precio }] : [{ que: `1 × ${m.productos[1].nombre}`, por: 'Salió dañado', n: m.productos[1].precio }]
  const merma = MERMA.reduce((s, x) => s + x.n, 0)

  function pintar() {
    const dif = falta()
    const esEsa = dif === -SALIDA.n && !autorizada
    el.innerHTML = `
      <header class="dk-barra">
        <div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · corte de caja</p><p class="dk-barra-s">Turno de ${esc(m.personal[0])} · abrió a las ${haceMin(480)}</p></div>
        <span class="dk-chip ${cerrado ? 'dk-chip--ok' : 'dk-chip--alerta'}">${cerrado ? 'Turno cerrado' : 'Por cerrar'}</span>
      </header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">
        <section data-rueda>
          <p class="dk-sub">Lo que se vendió</p>
          <div class="dk-rejilla dk-rejilla--3 dk-mt">
            ${[['Efectivo', VENDIDO.efectivo], ['Tarjeta', VENDIDO.tarjeta], ['Transferencia', VENDIDO.transferencia]].map(([e, n]) => `<div class="dk-cifra"><p class="dk-cifra-n dk-num">${dinero(n)}</p><p class="dk-cifra-e">${e}</p></div>`).join('')}
          </div>
          <div class="dk-tarjeta dk-tarjeta--acento dk-mt-g"><div class="dk-entre"><div><p class="dk-fuerte">Debe haber en caja</p><p class="dk-nota">Fondo ${dinero(FONDO)} + efectivo ${dinero(VENDIDO.efectivo)} − salidas ${dinero(RETIRO + (autorizada ? SALIDA.n : 0))}</p></div><span class="dk-titulo dk-titulo--g dk-num">${dinero(debe())}</span></div></div>
          <p class="dk-sub dk-mt-g">Ya explicado, no hay que buscarlo</p>
          <div class="dk-lista dk-mt">
            ${MERMA.map((x) => `<div class="dk-fila"><div class="dk-crece"><p class="dk-fila-t">${esc(x.que)}</p><p class="dk-fila-s">Merma · ${esc(x.por.toLowerCase())}, se repitió sin cobrar</p></div><span class="dk-num dk-fuerte">${dinero(x.n)}</span></div>`).join('')}
            <div class="dk-fila"><div class="dk-crece"><p class="dk-fila-t">Salió sin comanda</p><p class="dk-fila-s">Nada se prepara si no está en una orden</p></div><span class="dk-chip dk-chip--ok">Nada</span></div>
          </div>
          <p class="dk-nota dk-mt">La merma de hoy suma ${dinero(merma)}. Es producto, no dinero: no descuadra la caja.</p>
          <p class="dk-sub dk-mt-g">Movimientos del turno</p>
          <div class="dk-lista dk-mt">
            <div class="dk-fila"><span class="dk-avatar dk-avatar--ch" style="background:${tono(m.personal[SALIDA.de])}">${esc(iniciales(m.personal[SALIDA.de]))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(SALIDA.que)}</p><p class="dk-fila-s">${esc(m.personal[SALIDA.de])} · ${haceMin(128)}</p></div>${autorizada ? `<span class="dk-num dk-fuerte" style="color:var(--dk-mal)">− ${dinero(SALIDA.n)}</span>` : '<span class="dk-chip dk-chip--alerta">Por autorizar</span>'}</div>
            ${MOV.map((x) => `<div class="dk-fila"><span class="dk-avatar dk-avatar--ch" style="background:${tono(x.quien)}">${esc(iniciales(x.quien))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(x.t)}</p><p class="dk-fila-s">${esc(x.quien)} · ${haceMin(x.h)}</p></div><span class="dk-num dk-fuerte" style="color:${x.n < 0 ? 'var(--dk-mal)' : 'inherit'}">${x.n < 0 ? '− ' : ''}${dinero(Math.abs(x.n))}</span></div>`).join('')}
          </div>
        </section>
        <aside data-rueda>
          <p class="dk-sub">Lo que se contó</p>
          <div class="dk-lista dk-mt">
            ${DEN.map((d) => `<div class="dk-fila"><div class="dk-crece"><p class="dk-fila-t dk-num">${dinero(d)}</p><p class="dk-fila-s dk-num">${dinero(d * cuenta[d])}</p></div><span class="dk-cant"><button class="dk-ico-btn" data-den="${d}" data-d="-1" aria-label="Uno menos" ${cerrado ? 'disabled' : ''}>−</button>${cuenta[d]}<button class="dk-ico-btn dk-ico-btn--pri" data-den="${d}" data-d="1" aria-label="Uno más" ${cerrado ? 'disabled' : ''}>+</button></span></div>`).join('')}
          </div>
          <div class="dk-tarjeta dk-mt-g" style="background:${dif === 0 ? 'var(--dk-ok-f)' : 'var(--dk-mal-f)'};border-color:transparent">
            <div class="dk-entre"><span class="dk-fuerte">Contado</span><span class="dk-titulo dk-num">${dinero(contado())}</span></div>
            <p class="dk-fuerte dk-mt" style="color:${dif === 0 ? 'var(--dk-ok)' : 'var(--dk-mal)'}">${dif === 0 ? 'Cuadra, no falta ni sobra nada.' : esEsa ? `Faltan ${dinero(-dif)}. ${esc(m.personal[SALIDA.de])} anotó ${dinero(SALIDA.n)} de ${esc(SALIDA.que.toLowerCase())} y falta que usted lo autorice.` : dif < 0 ? `Faltan ${dinero(-dif)}. Conviene empezar por el último cobro en efectivo: ${dinero(MOV[MOV.length - 1].n)}, de ${esc(MOV[MOV.length - 1].quien)}, a las ${haceMin(MOV[MOV.length - 1].h)}` : `Sobran ${dinero(dif)}, debería revisar el último cobro.`}</p>
            ${esEsa && !cerrado ? '<button class="dk-btn dk-btn--bloque dk-mt" data-autoriza>Autorizar la salida</button>' : ''}
          </div>
          <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-cierra ${cerrado ? 'disabled' : ''}>${cerrado ? 'Turno cerrado' : 'Cerrar turno'}</button>
        </aside>
      </div>`
  }

  toca(el, '[data-den]', (b) => {
    const d = +b.dataset.den
    cuenta[d] = Math.max(0, cuenta[d] + +b.dataset.d)
    pintar()
  })
  toca(el, '[data-autoriza]', () => {
    autorizada = true
    pintar()
    avisar(`Salida autorizada, le avisa a ${m.personal[SALIDA.de]}`)
  })
  toca(el, '[data-cierra]', () => {
    cerrado = true
    const dif = falta()
    avisar(dif === 0 ? `Turno cerrado por ${m.personal[0]} a las ${hora()}` : `Turno cerrado con una diferencia de ${dinero(Math.abs(dif))}, quedó anotada`)
    pintar()
  })
  pintar()
  return { destruir() {} }
}

// ───────────────────────── Cuentas por cobrar ─────────────────────────

function fiado(el, { negocio, m, v, avisar }) {
  const cuentas = m.clientes.slice(0, 5).map((quien, i) => {
    const a = m.productos[(i * 3) % m.productos.length]
    const b = m.productos[(i * 5 + 1) % m.productos.length]
    const mov = [
      { t: a.nombre, n: a.precio * (1 + (i % 3)), d: 9 + i * 2 },
      { t: b.nombre, n: b.precio * 2, d: 4 + i },
    ]
    if (i % 2) mov.push({ t: 'Abono', n: -Math.round((a.precio + b.precio) / 2 / 10) * 10, d: 2 })
    return { quien, mov }
  })
  const saldo = (c) => c.mov.reduce((s, x) => s + x.n, 0)
  const dias = (d) => (d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`)

  function pintar() {
    const total = cuentas.reduce((s, c) => s + saldo(c), 0)
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Lo que le deben, cuenta por cuenta</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-rejilla">
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${dinero(total)}</p><p class="dk-cifra-e">Por cobrar</p></div>
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${cuentas.filter((c) => saldo(c) > 0).length}</p><p class="dk-cifra-e">${esc(sinArt(v.clientes))} con saldo</p></div>
        </div>
        <div class="dk-lista dk-mt-g">
          ${cuentas
            .map((c, i) => {
              const s = saldo(c)
              const viejo = Math.max(...c.mov.filter((x) => x.n > 0).map((x) => x.d))
              return `<button class="dk-fila" data-cuenta="${i}">
                <span class="dk-avatar" style="background:${tono(c.quien)}">${esc(iniciales(c.quien))}</span>
                <div class="dk-crece"><p class="dk-fila-t">${esc(c.quien)}</p><p class="dk-fila-s">${s > 0 ? `Debe desde ${dias(viejo)}` : 'Al corriente'}</p></div>
                ${s > 0 ? `<span class="dk-num dk-fuerte">${dinero(s)}</span>` : '<span class="dk-chip dk-chip--ok">Pagó</span>'}
              </button>`
            })
            .join('')}
        </div>
        <p class="dk-nota dk-mt" style="text-align:center">Toque una cuenta para ver qué se llevó y anotar un abono.</p>
      </div>`
  }

  function abrir(i) {
    const c = cuentas[i]
    const cuerpo = () => {
      const s = saldo(c)
      const abonos = [...new Set([Math.min(s, 50), Math.min(s, 100), Math.min(s, 200), s])].filter((x) => x > 0)
      return `
        <p class="dk-titulo">${esc(c.quien)}</p>
        <div class="dk-mt">${c.mov.map((x) => `<div class="dk-entre" style="padding:7px 0"><span>${esc(x.t)} <span class="dk-nota">· ${dias(x.d)}</span></span><span class="dk-num dk-fuerte" style="color:${x.n < 0 ? 'var(--dk-ok)' : 'inherit'}">${x.n < 0 ? '− ' : ''}${dinero(Math.abs(x.n))}</span></div>`).join('')}</div>
        <div class="dk-sep"></div>
        <div class="dk-entre"><span class="dk-fuerte">${s > 0 ? 'Debe' : 'Saldo'}</span><span class="dk-titulo dk-num">${dinero(s)}</span></div>
        ${
          s > 0
            ? `<p class="dk-etq">Anotar un abono</p>
               <div class="dk-rejilla dk-rejilla--4">${abonos.map((a) => `<button class="dk-btn dk-btn--chico ${a === s ? 'dk-btn--pri' : ''}" data-abono="${a}">${a === s ? 'Todo' : dinero(a)}</button>`).join('')}</div>
               <button class="dk-btn dk-btn--suave dk-btn--bloque dk-mt-g" data-recuerda>Enviarle un recordatorio</button>`
            : `<p class="dk-nota dk-mt">Ya no debe nada.</p>`
        }
        <button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cerrar</button>`
    }
    const h = hoja(el, cuerpo())
    h.el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-abono]')
      if (a) {
        c.mov.push({ t: 'Abono', n: -+a.dataset.abono, d: 0 })
        avisar(`Abono de ${dinero(+a.dataset.abono)} anotado a ${c.quien}`)
        h.el.innerHTML = cuerpo()
        pintar()
      }
      if (e.target.closest('[data-recuerda]')) {
        avisar(`Recordatorio enviado a ${c.quien} por WhatsApp`)
        h.cerrar()
      }
    })
  }

  toca(el, '[data-cuenta]', (b) => abrir(+b.dataset.cuenta))
  pintar()
  return { destruir() {} }
}

// ───────────────────────── Cobro con enlace ─────────────────────────

function link(el, { negocio, m, v, avisar }) {
  const t = relojes()
  const quien = m.clientes[1]
  let monto = Math.round((m.productos[4 % m.productos.length].precio * 2 + m.productos[0].precio) / 10) * 10
  let paso = 'crear' // crear · enviado · pagado
  let ve = 'negocio' // negocio · cliente

  function pintar() {
    const cabeza = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Cobrar con un enlace</p></div></header>
      <nav class="dk-tabs" role="tablist"><button class="dk-tab" role="tab" aria-selected="${ve === 'negocio'}" data-ve="negocio">Lo que ve usted</button><button class="dk-tab" role="tab" aria-selected="${ve === 'cliente'}" data-ve="cliente">Lo que ve ${esc(v.cliente)}</button></nav>`
    if (ve === 'cliente') {
      el.innerHTML = `${cabeza}
        <div class="dk-cuerpo">
          <div class="dk-centro" style="flex:none;padding:14px 0 18px">
            ${paso === 'pagado' ? '<span class="dk-listo">✓</span>' : `<span class="dk-avatar" style="background:${tono(negocio)}">${esc(iniciales(negocio))}</span>`}
            <p class="dk-nota dk-mt">${paso === 'pagado' ? 'Pago recibido' : `${esc(negocio)} le cobra`}</p>
            <p class="dk-titulo dk-titulo--g dk-num">${dinero(monto)}</p>
          </div>
          ${
            paso === 'pagado'
              ? `<div class="dk-tarjeta"><p class="dk-fuerte">Gracias, ${esc(quien.split(' ')[0])}.</p><p class="dk-nota">Su comprobante llegó a su WhatsApp.</p></div>`
              : paso === 'crear'
                ? `<div class="dk-tarjeta"><p class="dk-nota">Aquí verá ${esc(v.cliente)} su cobro en cuanto usted cree el enlace.</p></div>`
                : `<div class="dk-tarjeta"><label class="dk-etq" style="margin-top:0">Número de tarjeta</label><div class="dk-campo dk-num">•••• •••• •••• 4242</div>
                   <div class="dk-rejilla dk-mt"><div class="dk-campo dk-num">08 / 29</div><div class="dk-campo dk-num">•••</div></div></div>
                   <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-paga>Pagar ${dinero(monto)}</button>
                   <p class="dk-nota dk-mt" style="text-align:center">Pago seguro, sus datos no se guardan en el negocio.</p>`
          }
        </div>`
      return
    }
    el.innerHTML = `${cabeza}
      <div class="dk-cuerpo">
        ${
          paso === 'crear'
            ? `<label class="dk-etq" style="margin-top:0">¿Cuánto va a cobrar?</label>
               <div class="dk-tarjeta"><div class="dk-entre"><button class="dk-ico-btn" data-monto="-50" aria-label="Menos">−</button><span class="dk-titulo dk-titulo--g dk-num">${dinero(monto)}</span><button class="dk-ico-btn dk-ico-btn--pri" data-monto="50" aria-label="Más">+</button></div></div>
               <label class="dk-etq">¿A quién?</label>
               <div class="dk-lista"><div class="dk-fila"><span class="dk-avatar" style="background:${tono(quien)}">${esc(iniciales(quien))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(quien)}</p><p class="dk-fila-s">Por WhatsApp</p></div></div></div>
               <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-crea>Crear y enviar enlace</button>
               <p class="dk-nota dk-mt" style="text-align:center">Sirve para anticipos, pedidos a domicilio o cobrar sin estar ahí.</p>`
            : `<div class="dk-centro" style="flex:none;padding:14px 0 18px">
                 <span class="dk-listo" style="${paso === 'pagado' ? '' : 'background:var(--dk-alerta-f);color:var(--dk-alerta)'}">${paso === 'pagado' ? '✓' : '…'}</span>
                 <p class="dk-titulo dk-titulo--g dk-num dk-mt">${dinero(monto)}</p>
                 <p class="dk-nota ${paso === 'pagado' ? '' : 'dk-pulso'}">${paso === 'pagado' ? `Pagado a las ${hora()}` : `Enviado a ${esc(quien)}, esperando su pago`}</p>
               </div>
               <div class="dk-tarjeta"><div class="dk-pasos">
                 ${['Enlace enviado', `${esc(quien.split(' ')[0])} lo abrió`, 'Pago confirmado'].map((p, k) => `<div class="dk-paso ${paso === 'pagado' || k < 1 ? 'es-hecho' : k === 1 ? 'es-ahora' : ''}"><div><p class="dk-fuerte">${p}</p></div></div>`).join('')}
               </div></div>
               <button class="dk-btn dk-btn--bloque dk-mt-g" data-otro>${paso === 'pagado' ? 'Cobrar otro' : 'Cancelar enlace'}</button>`
        }
      </div>`
  }

  const pagado = () => {
    if (paso !== 'enviado') return
    paso = 'pagado'
    pintar()
    avisar(`${quien} pagó ${dinero(monto)}`)
  }
  toca(el, '[data-ve]', (b) => {
    ve = b.dataset.ve
    pintar()
  })
  toca(el, '[data-monto]', (b) => {
    monto = Math.max(50, monto + +b.dataset.monto)
    pintar()
  })
  toca(el, '[data-crea]', () => {
    paso = 'enviado'
    pintar()
    avisar('Enlace enviado por WhatsApp')
    // si nadie toca nada, el cliente paga solo: así se ve el recorrido completo
    t.en(7000, pagado)
  })
  toca(el, '[data-paga]', () => {
    t.limpia()
    pagado()
  })
  toca(el, '[data-otro]', () => {
    t.limpia()
    paso = 'crear'
    ve = 'negocio'
    pintar()
  })
  pintar()
  return { destruir: () => t.limpia() }
}
