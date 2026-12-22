import { esc, dinero, toca } from '../kit.js'

// Costo real y margen.
//   producto — tableta: cada producto con lo que cuesta hacerlo y lo que deja. Se mueve el
//              precio y se ve qué pasa con el margen.

export default {
  id: 'costos',
  nombre: 'Costos y margen',
  vistas: { producto: { titulo: 'Así se ve lo que deja cada cosa', dispositivo: 'tableta' } },
  montar(el, ctx) {
    return producto(el, ctx)
  },
}

/** En qué se va el precio además de lo que se compra: no es lo mismo una cocina que una tienda. */
const OTRO = { comida: 'Mano de obra y empaque', tiendas: 'Renta, luz y personal' }
/** Lo que cuesta cada producto: tres insumos del negocio y una parte de lo que cuesta tener abierto. */
export const costosDe = (m, nicho) =>
  m.productos.slice(0, 8).map((p, i) => {
    const parte = [0.58, 0.31, 0.44, 0.72, 0.36, 0.49, 0.27, 0.63][i % 8]
    const total = Math.round(p.precio * parte)
    const ins = [0, 1, 2].map((k) => m.insumos[(i * 2 + k) % m.insumos.length].nombre)
    const reparto = [0.46, 0.27, 0.12]
    const lineas = ins.map((n, k) => [n, Math.round(total * reparto[k])])
    lineas.push([OTRO[nicho?.familia] || 'Quien atiende y el local', total - lineas.reduce((s, x) => s + x[1], 0)])
    return { nombre: p.nombre, precio: p.precio, costo: total, lineas }
  })

function producto(el, { negocio, m, v, nicho }) {
  const cosas = costosDe(m, nicho)
  const margen = (c) => Math.round(((c.precio - c.costo) / c.precio) * 100)
  const color = (pct) => (pct < 35 ? 'var(--dk-mal)' : pct < 50 ? 'var(--dk-alerta)' : 'var(--dk-ok)')
  let sel = cosas.reduce((a, c, i) => (margen(c) < margen(cosas[a]) ? i : a), 0)

  function pintar() {
    const c = cosas[sel]
    const pct = margen(c)
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · costos</p><p class="dk-barra-s">Lo que cuesta y lo que deja cada ${esc(v.producto)}</p></div><span class="dk-chip dk-chip--alerta">${cosas.filter((x) => margen(x) < 35).length} dejan poco</span></header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)">
        <section data-rueda>
          <div class="dk-lista">
            ${cosas
              .map((x, i) => {
                const p = margen(x)
                return `<button class="dk-fila" data-sel="${i}" style="${i === sel ? 'background:var(--dk-acento-f)' : ''}"><div class="dk-crece"><p class="dk-fila-t">${esc(x.nombre)}</p>
                  <div class="dk-avance dk-mt" style="height:6px"><i style="--p:${Math.max(4, p)}%;background:${color(p)}"></i></div></div>
                  <span class="dk-num dk-fuerte" style="color:${color(p)}">${p} %</span></button>`
              })
              .join('')}
          </div>
        </section>
        <aside data-rueda>
          <p class="dk-sub">${esc(c.nombre)}</p>
          <div class="dk-mt">${c.lineas.map(([n, x]) => `<div class="dk-entre" style="padding:7px 0;border-bottom:1px solid var(--dk-linea)"><span>${esc(n)}</span><span class="dk-num dk-fuerte">${dinero(x)}</span></div>`).join('')}</div>
          <div class="dk-entre dk-mt-g"><span class="dk-fuerte">Cuesta hacerlo</span><span class="dk-titulo dk-num">${dinero(c.costo)}</span></div>
          <div class="dk-tarjeta dk-mt-g">
            <div class="dk-entre"><span class="dk-fuerte">Se vende en</span><span class="dk-cant"><button class="dk-ico-btn" data-precio="-5" aria-label="Bajar precio">−</button><span class="dk-titulo dk-num">${dinero(c.precio)}</span><button class="dk-ico-btn dk-ico-btn--pri" data-precio="5" aria-label="Subir precio">+</button></span></div>
            <div class="dk-sep"></div>
            <div class="dk-entre"><span>Le deja</span><span class="dk-titulo dk-titulo--g dk-num" style="color:${color(pct)}">${dinero(c.precio - c.costo)} · ${pct} %</span></div>
            <p class="dk-nota dk-mt">${pct < 35 ? `De cada ${esc(v.producto)} le queda poco, debería subir el precio o revisar la porción.` : pct < 50 ? 'Deja lo justo, cualquier aumento de insumos se lo come.' : 'Es de los que más dejan, conviene empujarlo.'}</p>
          </div>
        </aside>
      </div>`
  }
  toca(el, '[data-sel]', (b) => {
    sel = +b.dataset.sel
    pintar()
  })
  toca(el, '[data-precio]', (b) => {
    cosas[sel].precio = Math.max(cosas[sel].costo + 5, cosas[sel].precio + +b.dataset.precio)
    pintar()
  })
  pintar()
  return { destruir() {} }
}
