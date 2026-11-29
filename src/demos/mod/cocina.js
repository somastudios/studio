import { esc, toca, relojes, haceMin, hora } from '../kit.js'

// Preparación.
//   cola   — tableta en cocina (o en el área donde se prepara): cada pedido en orden de
//            llegada, con su tiempo a la vista. Lo que lleva mucho sube solo.
//   avisos — teléfono de quien entrega: se entera en el momento en que algo está listo.

export default {
  id: 'cocina',
  nombre: 'Preparación',
  vistas: {
    cola: { titulo: 'Así se ve lo que hay que preparar', dispositivo: 'tableta' },
    avisos: { titulo: 'Así se avisa que algo está listo', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return ctx.vista === 'avisos' ? avisos(el, ctx) : cola(el, ctx)
  },
}

/** De dónde viene un pedido: una mesa si es comida servida, o el nombre de quien lo pidió. */
const origen = (nicho, m, i) => (nicho?.familia === 'comida' ? `Mesa ${[4, 7, 2, 9, 1, 5, 3, 8][i % 8]}` : m.clientes[i % m.clientes.length])
const LIMITE = 12 // minutos a partir de los cuales un pedido ya urge

// ───────────────────────── La cola ─────────────────────────

function cola(el, { negocio, m, v, nicho, avisar }) {
  const t = relojes()
  let folio = 214
  let n = 0
  const arma = (min) => {
    const i = n++
    const a = m.productos[(i * 3) % m.productos.length]
    const b = m.productos[(i * 5 + 2) % m.productos.length]
    const c = m.productos[(i * 7 + 4) % m.productos.length]
    const items = [`2 × ${a.nombre}`, `1 × ${b.nombre}`, ...(i % 2 ? [`1 × ${c.nombre}`] : [])]
    return { folio: folio++, de: origen(nicho, m, i), quien: m.personal[i % m.personal.length], items: items.map((x) => ({ t: x, ok: false })), min, nota: i % 3 === 1 ? 'Sin cebolla' : '' }
  }
  const pedidos = [arma(16), arma(9), arma(6), arma(2)]
  if (nicho?.familia !== 'comida') pedidos.forEach((p) => (p.nota = ''))
  pedidos[0].items[0].ok = true
  let listos = 23

  function pintar() {
    // lo que más lleva esperando va primero
    const orden = [...pedidos].sort((a, b) => b.min - a.min)
    const promedio = orden.length ? Math.round(orden.reduce((s, p) => s + p.min, 0) / orden.length) : 0
    el.innerHTML = `
      <header class="dk-barra">
        <div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · ${nicho?.familia === 'comida' ? 'cocina' : 'preparación'}</p><p class="dk-barra-s">${orden.length} en cola · ${promedio} min en promedio · ${listos} listos hoy</p></div>
        <span class="dk-chip dk-chip--ok">En vivo · ${hora()}</span>
      </header>
      <div class="dk-cols" style="grid-auto-columns:minmax(0,1fr)">
        ${
          orden
            .slice(0, 4)
            .map((p) => {
              const urge = p.min >= LIMITE
              const hechos = p.items.filter((x) => x.ok).length
              return `<section class="dk-col dk-aparece" style="${urge ? 'background:var(--dk-mal-f)' : ''}">
                <div class="dk-col-t"><span>${esc(p.de)}</span><span class="dk-chip ${urge ? 'dk-chip--mal' : p.min >= 7 ? 'dk-chip--alerta' : ''}">${p.min} min</span></div>
                <div class="dk-col-c" data-rueda>
                  <p class="dk-nota">#${p.folio} · lo tomó ${esc(p.quien)} · ${haceMin(p.min)}</p>
                  ${p.items.map((x, k) => `<button class="dk-tarjeta co-item ${x.ok ? 'es-ok' : ''}" data-item="${p.folio}:${k}" style="margin:0;text-align:left;width:100%"><span class="dk-fuerte">${x.ok ? '✓ ' : ''}${esc(x.t)}</span></button>`).join('')}
                  ${p.nota ? `<p class="dk-chip dk-chip--alerta">${esc(p.nota)}</p>` : ''}
                </div>
                <button class="dk-btn ${hechos === p.items.length ? 'dk-btn--pri' : ''} dk-btn--bloque dk-mt" data-listo="${p.folio}">${hechos === p.items.length ? 'Listo, avisar' : `Listo · ${hechos} de ${p.items.length}`}</button>
              </section>`
            })
            .join('') || `<div class="dk-centro"><span class="dk-listo">✓</span><p class="dk-titulo dk-mt">Todo salió</p><p class="dk-nota">No hay ${esc(v.pedidos)} en espera.</p></div>`
        }
      </div>`
  }

  toca(el, '[data-item]', (b) => {
    const [f, k] = b.dataset.item.split(':').map(Number)
    const x = pedidos.find((p) => p.folio === f)?.items[k]
    if (!x) return
    x.ok = !x.ok
    pintar()
  })
  toca(el, '[data-listo]', (b) => {
    const i = pedidos.findIndex((p) => p.folio === +b.dataset.listo)
    if (i < 0) return
    const [p] = pedidos.splice(i, 1)
    listos++
    avisar(`Se avisó a ${p.quien}: ${p.de} está listo`)
    pintar()
  })

  // el tiempo corre y cada tanto entra un pedido: lo viejo sube solo
  t.cada(5000, () => {
    pedidos.forEach((p) => p.min++)
    pintar()
  })
  t.cada(11000, () => {
    if (pedidos.length >= 4) return
    const p = arma(0)
    if (nicho?.familia !== 'comida') p.nota = ''
    pedidos.push(p)
    pintar()
    avisar(`Entró ${v.pedido} de ${p.de}`)
  })

  pintar()
  return { destruir: () => t.limpia() }
}

// ───────────────────────── Avisos a quien entrega ─────────────────────────

function avisos(el, { negocio, m, v, nicho, avisar }) {
  const t = relojes()
  let n = 0
  const arma = (min) => {
    const i = n++
    const a = m.productos[(i * 3 + 1) % m.productos.length]
    return { id: i, de: origen(nicho, m, i), que: a.nombre, min, voy: false }
  }
  const porEntregar = [arma(1), arma(0)]
  const entregados = [
    { de: origen(nicho, m, 5), que: m.productos[2 % m.productos.length].nombre, seg: 40 },
    { de: origen(nicho, m, 6), que: m.productos[5 % m.productos.length].nombre, seg: 55 },
  ]

  function pintar() {
    const promedio = Math.round(entregados.reduce((s, x) => s + x.seg, 0) / entregados.length)
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(m.personal[0])} · lo que ya puede entregar</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-rejilla">
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${porEntregar.length}</p><p class="dk-cifra-e">Por entregar</p></div>
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${promedio} s</p><p class="dk-cifra-e">De listo a entregado</p></div>
        </div>
        <p class="dk-sub dk-mt-g">Listos ahora</p>
        ${
          porEntregar
            .map(
              (p) => `<div class="dk-tarjeta dk-tarjeta--acento dk-aparece dk-mt">
                <div class="dk-entre"><span class="dk-titulo">${esc(p.de)}</span><span class="dk-chip dk-chip--acento">${p.min ? `hace ${p.min} min` : 'ahora'}</span></div>
                <p class="dk-nota dk-mt">${esc(p.que)} y lo demás de su ${esc(v.pedido)}</p>
                <div class="dk-rejilla dk-mt-g"><button class="dk-btn ${p.voy ? 'dk-btn--oscuro' : 'dk-btn--pri'}" data-voy="${p.id}">${p.voy ? 'En camino' : 'Voy'}</button><button class="dk-btn" data-entregue="${p.id}">Entregado</button></div>
              </div>`,
            )
            .join('') || `<div class="dk-tarjeta dk-mt"><p class="dk-fuerte">Nada pendiente</p><p class="dk-nota">Le avisaremos aquí en cuanto algo esté listo.</p></div>`
        }
        <p class="dk-sub dk-mt-g">Entregados hace poco</p>
        <div class="dk-lista dk-mt">
          ${entregados
            .slice(0, 4)
            .map((x) => `<div class="dk-fila"><span class="dk-chip dk-chip--ok">✓</span><div class="dk-crece"><p class="dk-fila-t">${esc(x.de)}</p><p class="dk-fila-s">${esc(x.que)}</p></div><span class="dk-nota dk-num">en ${x.seg} s</span></div>`)
            .join('')}
        </div>
      </div>`
  }

  toca(el, '[data-voy]', (b) => {
    const p = porEntregar.find((x) => x.id === +b.dataset.voy)
    if (p) p.voy = !p.voy
    pintar()
  })
  toca(el, '[data-entregue]', (b) => {
    const i = porEntregar.findIndex((x) => x.id === +b.dataset.entregue)
    if (i < 0) return
    const [p] = porEntregar.splice(i, 1)
    entregados.unshift({ de: p.de, que: p.que, seg: 25 + ((p.id * 13) % 30) })
    avisar(`${p.de}: entregado`)
    pintar()
  })
  // cada tanto sale algo de preparación
  t.cada(8000, () => {
    if (porEntregar.length >= 3) return
    const p = arma(0)
    porEntregar.unshift(p)
    pintar()
    avisar(`${p.de}: ${p.que}, listo`)
  })
  pintar()
  return { destruir: () => t.limpia() }
}
