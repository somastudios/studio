import { esc, dinero, toca, hoja, haceMin, enMin } from '../kit.js'

// Órdenes de servicio.
//   orden — tableta: cada trabajo con su orden: qué se recibió, en qué va y cuándo se entrega.

export default {
  id: 'ordenes',
  nombre: 'Órdenes de servicio',
  vistas: { orden: { titulo: 'Así se sigue cada trabajo', dispositivo: 'tableta' } },
  montar(el, ctx) {
    return orden(el, ctx)
  },
}

function orden(el, { negocio, m, v, avisar }) {
  const ETAPAS = ['Recibido', 'En proceso', 'Listo', 'Entregado']
  const que = m.servicios.filter((s) => s.nombre).map((s) => s.nombre)
  let folio = 1204
  const ordenes = m.clientes.slice(0, 5).map((q, i) => ({
    folio: folio++,
    quien: q,
    trabajo: que[i % que.length],
    nota: ['Dejó anticipo', 'Urge para el viernes', '', 'Pidió que le avisen por WhatsApp', ''][i],
    precio: m.servicios[i % m.servicios.length].precio || m.productos[i % m.productos.length].precio * 2,
    lleva: m.personal[i % m.personal.length],
    etapa: [0, 1, 1, 2, 3][i],
    min: [12, 95, 160, 240, 400][i],
  }))
  function pintar() {
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · órdenes</p><p class="dk-barra-s">${ordenes.filter((o) => o.etapa < 3).length} trabajos en curso</p></div><button class="dk-btn dk-btn--chico dk-btn--pri" data-nueva>Recibir un trabajo</button></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-lista">
          ${ordenes
            .map(
              (o, i) => `<div class="dk-fila" style="align-items:flex-start;padding:14px">
                <span class="dk-mosaico dk-num" style="background:var(--dk-fondo);font-weight:700;font-size:12px">${o.folio}</span>
                <div class="dk-crece"><p class="dk-fila-t">${esc(o.trabajo)} · ${esc(o.quien)}</p><p class="dk-fila-s">Lo lleva ${esc(o.lleva)} · se recibió ${haceMin(o.min)}${o.nota ? ` · ${esc(o.nota)}` : ''}</p>
                  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px">${ETAPAS.map((e, k) => `<div><div class="dk-avance" style="height:6px"><i style="width:${k <= o.etapa ? 100 : 0}%;${o.etapa === 3 ? 'background:var(--dk-ok)' : ''}"></i></div><p class="dk-nota" style="margin-top:4px;${k === o.etapa ? 'color:var(--dk-tx);font-weight:600' : ''}">${e}</p></div>`).join('')}</div>
                </div>
                <div style="text-align:right"><p class="dk-num dk-fuerte">${dinero(o.precio)}</p>${o.etapa < 3 ? `<button class="dk-btn dk-btn--chico ${o.etapa === 2 ? 'dk-btn--pri' : ''} dk-mt" data-avanza="${i}">${['Empezar', 'Marcar listo', 'Entregar'][o.etapa]}</button>` : '<span class="dk-chip dk-chip--ok dk-mt">Entregado</span>'}</div>
              </div>`,
            )
            .join('')}
        </div>
        <p class="dk-nota dk-mt" style="text-align:center">Cuando un trabajo queda listo, ${esc(v.cliente)} recibe el aviso sin que nadie le llame.</p>
      </div>`
  }
  toca(el, '[data-avanza]', (b) => {
    const o = ordenes[+b.dataset.avanza]
    o.etapa++
    pintar()
    avisar(o.etapa === 2 ? `Se avisó a ${o.quien}: su trabajo está listo` : o.etapa === 3 ? `Orden ${o.folio} entregada y cobrada` : `Orden ${o.folio} en proceso`)
  })
  toca(el, '[data-nueva]', () => {
    const h = hoja(el, `<p class="dk-titulo">¿Qué se recibe?</p><div class="dk-lista dk-mt-g">${que.slice(0, 4).map((q) => `<button class="dk-fila" data-que="${esc(q)}"><div class="dk-crece"><p class="dk-fila-t">${esc(q)}</p></div><span class="dk-nota">Entrega ${enMin(180)}</span></button>`).join('')}</div><button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cancelar</button>`)
    h.el.addEventListener('click', (e) => {
      const q = e.target.closest('[data-que]')
      if (!q) return
      ordenes.unshift({ folio: folio++, quien: m.clientes[5 % m.clientes.length], trabajo: q.dataset.que, nota: '', precio: m.servicios[0].precio || 250, lleva: m.personal[0], etapa: 0, min: 0 })
      h.cerrar()
      pintar()
      avisar(`Orden ${folio - 1} creada, con su comprobante para ${v.cliente}`)
    })
  })
  pintar()
  return { destruir() {} }
}
