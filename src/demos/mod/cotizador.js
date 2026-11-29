import { esc, dinero, toca, hora } from '../kit.js'

// Cotizador.
//   cotizar — tableta: se eligen conceptos, la cotización se arma sola y se manda por WhatsApp.

export default {
  id: 'cotizador',
  nombre: 'Cotizador',
  vistas: { cotizar: { titulo: 'Así se cotiza en un minuto', dispositivo: 'tableta' } },
  montar(el, ctx) {
    return cotizar(el, ctx)
  },
}

function cotizar(el, { negocio, m, nicho, avisar }) {
  // se cotiza lo que el negocio vende: servicios con precio y productos
  const cosas = [...m.servicios.filter((s) => s.precio > 0).map((s) => ({ nombre: s.nombre, precio: s.precio })), ...m.productos.map((p) => ({ nombre: p.nombre, precio: p.precio }))].slice(0, 9)
  const quien = m.clientes[1]
  const lleva = new Map([[cosas[0].nombre, 1], [cosas[Math.min(2, cosas.length - 1)].nombre, 2]])
  let desc = 0
  let enviada = false
  const precio = (n) => cosas.find((c) => c.nombre === n).precio
  const sub = () => [...lleva].reduce((s, [n, c]) => s + c * precio(n), 0)

  function pintar() {
    const s = sub()
    const total = Math.round(s * (1 - desc / 100))
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · cotización</p><p class="dk-barra-s">Para ${esc(quien)} · folio C-0${218 + lleva.size}</p></div>${enviada ? `<span class="dk-chip dk-chip--ok">Enviada ${hora()}</span>` : ''}</header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)">
        <section data-rueda>
          <p class="dk-sub">Toque lo que va a cotizar</p>
          <div class="dk-lista dk-mt">${cosas.map((c) => `<button class="dk-fila" data-mas="${esc(c.nombre)}"><div class="dk-crece"><p class="dk-fila-t">${esc(c.nombre)}</p><p class="dk-fila-s dk-num">${dinero(c.precio)}</p></div>${lleva.has(c.nombre) ? `<span class="dk-chip dk-chip--acento">${lleva.get(c.nombre)}</span>` : '<span class="dk-nota">Agregar</span>'}</button>`).join('')}</div>
        </section>
        <aside data-rueda style="display:flex;flex-direction:column">
          <div class="dk-tarjeta" style="flex:1">
            <div class="dk-entre"><span class="dk-titulo">${esc(negocio)}</span><span class="dk-nota">Vigente 15 días</span></div>
            <p class="dk-nota">Cotización para ${esc(quien)}</p>
            <div class="dk-sep"></div>
            ${[...lleva].map(([n, c]) => `<div class="dk-entre" style="padding:6px 0"><span class="dk-crece">${esc(n)}</span><span class="dk-cant" style="margin:0 12px"><button class="dk-ico-btn" data-menos="${esc(n)}" aria-label="Quitar uno">−</button>${c}</span><span class="dk-num dk-fuerte" style="min-width:5em;text-align:right">${dinero(c * precio(n))}</span></div>`).join('') || '<p class="dk-nota">Todavía no agrega nada.</p>'}
            <div class="dk-sep"></div>
            <div class="dk-entre"><span>Subtotal</span><span class="dk-num">${dinero(s)}</span></div>
            <div class="dk-entre dk-mt"><span>Descuento</span><span>${[0, 5, 10].map((d) => `<button class="dk-btn dk-btn--chico ${d === desc ? 'dk-btn--oscuro' : ''}" data-desc="${d}" style="margin-left:6px">${d} %</button>`).join('')}</span></div>
            <div class="dk-entre dk-mt-g"><span class="dk-fuerte">Total</span><span class="dk-titulo dk-titulo--g dk-num">${dinero(total)}</span></div>
          </div>
          <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-envia ${lleva.size ? '' : 'disabled'}>${enviada ? 'Enviar de nuevo' : `Enviar a ${esc(quien.split(' ')[0])} por WhatsApp`}</button>
        </aside>
      </div>`
  }
  toca(el, '[data-mas]', (b) => {
    lleva.set(b.dataset.mas, (lleva.get(b.dataset.mas) || 0) + 1)
    enviada = false
    pintar()
  })
  toca(el, '[data-menos]', (b) => {
    const n = (lleva.get(b.dataset.menos) || 0) - 1
    n > 0 ? lleva.set(b.dataset.menos, n) : lleva.delete(b.dataset.menos)
    enviada = false
    pintar()
  })
  toca(el, '[data-desc]', (b) => {
    desc = +b.dataset.desc
    pintar()
  })
  toca(el, '[data-envia]', () => {
    enviada = true
    pintar()
    avisar(`Cotización enviada a ${quien}, sin errores de cuenta`)
  })
  pintar()
  return { destruir() {} }
}
