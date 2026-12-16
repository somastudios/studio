import { esc, dinero, toca, relojes, haceMin, enMin } from '../kit.js'

// Entregas.
//   tablero — tableta: todos los pedidos, vengan de donde vengan, con su etapa a la vista.
//   rastreo — teléfono del cliente: ve en qué va su pedido sin llamar a preguntar.

export default {
  id: 'entregas',
  nombre: 'Entregas',
  vistas: {
    tablero: { titulo: 'Así se ven todos los pedidos', dispositivo: 'tableta' },
    rastreo: { titulo: 'Así sigue su pedido el cliente', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return ctx.vista === 'rastreo' ? rastreo(el, ctx) : tablero(el, ctx)
  },
}

function tablero(el, { negocio, m, v, avisar }) {
  const t = relojes()
  const COLS = [
    { id: 'recibido', nombre: 'Recibidos', accion: 'Preparar' },
    { id: 'prep', nombre: 'En preparación', accion: 'Mandar' },
    { id: 'camino', nombre: 'En camino', accion: 'Entregado' },
    { id: 'entregado', nombre: 'Entregados', accion: '' },
  ]
  const CANAL = ['WhatsApp', 'Teléfono', 'En línea', 'Mostrador']
  let folio = 318
  let n = 0
  const arma = (col) => {
    const i = n++
    const a = m.productos[(i * 3 + 1) % m.productos.length]
    const b = m.productos[(i * 5) % m.productos.length]
    return { folio: folio++, quien: m.clientes[i % m.clientes.length], canal: CANAL[i % 4], lleva: m.personal[(i + 1) % m.personal.length], items: `2 × ${a.nombre}, 1 × ${b.nombre}`, total: a.precio * 2 + b.precio, min: 4 + ((i * 7) % 23), col }
  }
  const pedidos = [arma('entregado'), arma('camino'), arma('prep'), arma('prep'), arma('recibido')]

  function pintar() {
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · ${esc(v.pedidos)}</p><p class="dk-barra-s">${pedidos.filter((p) => p.col !== 'entregado').length} en curso · todos en una sola pantalla</p></div><span class="dk-chip dk-chip--ok">En vivo</span></header>
      <div class="dk-cols" style="grid-auto-columns:minmax(0,1fr)">
        ${COLS.map((c) => {
          const lista = pedidos.filter((p) => p.col === c.id)
          return `<section class="dk-col"><div class="dk-col-t"><span>${c.nombre}</span><span class="dk-chip">${lista.length}</span></div>
            <div class="dk-col-c" data-rueda>
              ${
                lista
                  .map(
                    (p) => `<article class="dk-tarjeta dk-aparece" style="margin:0">
                      <div class="dk-entre"><span class="dk-fuerte">#${p.folio}</span><span class="dk-chip">${p.canal}</span></div>
                      <p class="dk-fila-t dk-mt">${esc(p.quien)}</p><p class="dk-nota">${esc(p.items)}</p>
                      <p class="dk-fila-s dk-mt">${c.id === 'camino' ? `Lo lleva ${esc(p.lleva)} · llega ${enMin(p.min)}` : c.id === 'entregado' ? `Entregó ${esc(p.lleva)} · ${haceMin(p.min)}` : `Pidió ${haceMin(p.min)}`}</p>
                      <div class="dk-entre dk-mt"><span class="dk-num dk-fuerte">${dinero(p.total)}</span>${c.accion ? `<button class="dk-btn dk-btn--chico ${c.id === 'recibido' ? 'dk-btn--pri' : ''}" data-avanza="${p.folio}">${c.accion}</button>` : '<span class="dk-chip dk-chip--ok">✓</span>'}</div>
                    </article>`,
                  )
                  .join('') || '<p class="dk-nota" style="padding:8px 4px">Nada por aquí.</p>'
              }
            </div></section>`
        }).join('')}
      </div>`
  }
  toca(el, '[data-avanza]', (b) => {
    const p = pedidos.find((x) => x.folio === +b.dataset.avanza)
    if (!p) return
    const k = COLS.findIndex((c) => c.id === p.col)
    p.col = COLS[k + 1].id
    if (p.col === 'camino') avisar(`Se avisó a ${p.quien}: su ${v.pedido} va en camino`)
    if (p.col === 'entregado') p.min = 0
    pintar()
  })
  t.cada(10000, () => {
    if (pedidos.filter((p) => p.col === 'recibido').length >= 2) return
    const p = arma('recibido')
    p.min = 0
    pedidos.push(p)
    pintar()
    avisar(`Nuevo ${v.pedido} por ${p.canal}`)
  })
  pintar()
  return { destruir: () => t.limpia() }
}

function rastreo(el, { negocio, m, v, avisar }) {
  const t = relojes()
  const PASOS = ['Recibido', 'En preparación', 'En camino', 'Entregado']
  const lleva = m.personal[1]
  const a = m.productos[1 % m.productos.length]
  const b = m.productos[4 % m.productos.length]
  let i = 1

  function pintar() {
    const x = 28 + (i >= 2 ? (i === 3 ? 244 : 120) : 0)
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Su ${esc(v.pedido)} #318</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-tarjeta">
          <p class="dk-nota">${i === 3 ? 'Ya llegó' : 'Llega aproximadamente'}</p>
          <p class="dk-titulo dk-titulo--g dk-num">${i === 3 ? 'Entregado' : enMin(i === 2 ? 9 : 24)}</p>
          <svg viewBox="0 0 300 64" style="display:block;width:100%;margin-top:10px" aria-hidden="true">
            <path d="M28 40 C90 8 130 64 180 34 S250 22 272 40" fill="none" stroke="var(--dk-linea)" stroke-width="4" stroke-linecap="round"/>
            <circle cx="28" cy="40" r="6" fill="var(--dk-tx)"/><circle cx="272" cy="40" r="6" fill="none" stroke="var(--dk-tx)" stroke-width="3"/>
            <circle cx="${x}" cy="${i === 2 ? 30 : 40}" r="9" fill="var(--dk-acento)" style="transition:cx .8s cubic-bezier(.2,.8,.2,1),cy .8s cubic-bezier(.2,.8,.2,1)"/>
          </svg>
          <div class="dk-entre dk-mt"><span class="dk-nota">${esc(negocio)}</span><span class="dk-nota">Su domicilio</span></div>
        </div>
        <div class="dk-tarjeta dk-mt"><div class="dk-pasos">
          ${PASOS.map((p, k) => `<div class="dk-paso ${k < i ? 'es-hecho' : k === i ? 'es-ahora' : ''}"><div><p class="dk-fuerte">${p}</p>${k === i ? `<p class="dk-nota ${i < 3 ? 'dk-pulso' : ''}">${['', 'Lo están preparando.', `Lo lleva ${esc(lleva)}.`, 'Gracias por pedir aquí.'][k]}</p>` : ''}</div></div>`).join('')}
        </div></div>
        <div class="dk-tarjeta dk-mt"><p class="dk-sub" style="margin-top:0">Lo que pidió</p><div class="dk-entre dk-mt"><span>2 × ${esc(a.nombre)}</span><span class="dk-num">${dinero(a.precio * 2)}</span></div><div class="dk-entre"><span>1 × ${esc(b.nombre)}</span><span class="dk-num">${dinero(b.precio)}</span></div><div class="dk-sep"></div><div class="dk-entre"><span class="dk-fuerte">Total</span><span class="dk-fuerte dk-num">${dinero(a.precio * 2 + b.precio)}</span></div></div>
      </div>
      <footer class="dk-pie"><button class="dk-btn dk-btn--bloque" data-otra>${i === 3 ? 'Verlo otra vez' : `Escribirle a ${esc(negocio)}`}</button></footer>`
  }
  const corre = () => {
    t.limpia()
    i = 1
    pintar()
    t.en(4200, () => {
      i = 2
      pintar()
      avisar(`Su ${v.pedido} va en camino`)
    })
    t.en(9600, () => {
      i = 3
      pintar()
      avisar(`Su ${v.pedido} llegó`)
    })
  }
  toca(el, '[data-otra]', () => (i === 3 ? corre() : avisar('Se abriría su WhatsApp con el negocio')))
  corre()
  return { destruir: () => t.limpia() }
}
