import { esc, dinero, toca, hoja, tono, iniciales } from '../kit.js'

// Clientes y seguimiento.
//   embudo   — tableta: cada persona que preguntó, con su siguiente paso y su fecha.
//   clientes — teléfono: quién es cada cliente, qué ha llevado y cuándo vino por última vez.

export default {
  id: 'seguimiento',
  nombre: 'Clientes y seguimiento',
  vistas: {
    embudo: { titulo: 'Así no se pierde ningún interesado', dispositivo: 'tableta' },
    clientes: { titulo: 'Así se conoce a cada cliente', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return ctx.vista === 'clientes' ? clientes(el, ctx) : embudo(el, ctx)
  },
}

function embudo(el, { negocio, m, v, avisar }) {
  const COLS = [
    { id: 'nuevo', nombre: 'Preguntaron', accion: 'Le contesté' },
    { id: 'espera', nombre: 'Esperan respuesta', accion: 'Ya decidió' },
    { id: 'cerrado', nombre: 'Compraron', accion: '' },
  ]
  const ORIGEN = ['WhatsApp', 'Instagram', 'En el local', 'Recomendación']
  const gente = m.clientes.slice(0, 6).map((q, i) => {
    const s = m.servicios[i % m.servicios.length]
    const p = m.productos[(i * 3) % m.productos.length]
    return { quien: q, por: ORIGEN[i % 4], quiere: i % 2 ? p.nombre : s.nombre, vale: i % 2 ? p.precio * 3 : s.precio || p.precio * 2, dias: [0, 1, 3, 2, 6, 4][i], col: ['nuevo', 'nuevo', 'espera', 'espera', 'espera', 'cerrado'][i] }
  })
  function pintar() {
    const olvidados = gente.filter((g) => g.col !== 'cerrado' && g.dias >= 3).length
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · interesados</p><p class="dk-barra-s">Cada persona que preguntó, con lo que sigue</p></div>${olvidados ? `<span class="dk-chip dk-chip--alerta">${olvidados} sin respuesta hace días</span>` : '<span class="dk-chip dk-chip--ok">Nadie olvidado</span>'}</header>
      <div class="dk-cols" style="grid-auto-columns:minmax(0,1fr)">
        ${COLS.map((c) => {
          const lista = gente.filter((g) => g.col === c.id)
          return `<section class="dk-col"><div class="dk-col-t"><span>${c.nombre}</span><span class="dk-chip">${lista.length}</span></div><div class="dk-col-c" data-rueda>
            ${
              lista
                .map(
                  (g) => `<article class="dk-tarjeta dk-aparece" style="margin:0">
                    <div class="dk-entre"><span class="dk-fuerte">${esc(g.quien)}</span><span class="dk-chip">${g.por}</span></div>
                    <p class="dk-nota dk-mt">Preguntó por ${esc(g.quiere)}</p>
                    <div class="dk-entre dk-mt"><span class="dk-chip ${c.id === 'cerrado' ? 'dk-chip--ok' : g.dias >= 3 ? 'dk-chip--mal' : ''}">${c.id === 'cerrado' ? dinero(g.vale) : g.dias === 0 ? 'hoy' : `hace ${g.dias} ${g.dias === 1 ? 'día' : 'días'}`}</span>${c.accion ? `<button class="dk-btn dk-btn--chico ${g.dias >= 3 ? 'dk-btn--pri' : ''}" data-avanza="${gente.indexOf(g)}">${c.accion}</button>` : ''}</div>
                  </article>`,
                )
                .join('') || '<p class="dk-nota" style="padding:8px 4px">Nada por aquí.</p>'
            }</div></section>`
        }).join('')}
      </div>`
  }
  toca(el, '[data-avanza]', (b) => {
    const g = gente[+b.dataset.avanza]
    g.col = g.col === 'nuevo' ? 'espera' : 'cerrado'
    g.dias = 0
    pintar()
    avisar(g.col === 'cerrado' ? `${g.quien} compró: ${dinero(g.vale)}` : `Se avisará mañana para retomar a ${g.quien}`)
  })
  pintar()
  return { destruir() {} }
}

function clientes(el, { negocio, m, v }) {
  const gente = m.clientes.map((q, i) => ({
    quien: q,
    visitas: [14, 3, 22, 7, 1, 9][i % 6],
    ultima: [2, 41, 6, 15, 88, 9][i % 6],
    gasto: [4820, 760, 9150, 2310, 180, 3040][i % 6],
    lleva: [0, 1, 2].map((k) => m.productos[(i * 2 + k * 3) % m.productos.length].nombre),
  }))
  let texto = ''
  function pintar() {
    const lista = gente.filter((g) => g.quien.toLowerCase().includes(texto))
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${gente.length} ${esc(String(v.clientes).replace(/^(los|las)\s+/i, ''))} en su base</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <input class="dk-campo" data-busca placeholder="Buscar por nombre" value="${esc(texto)}" />
        <div class="dk-lista dk-mt-g">
          ${lista.map((g) => `<button class="dk-fila" data-ficha="${gente.indexOf(g)}"><span class="dk-avatar" style="background:${tono(g.quien)}">${esc(iniciales(g.quien))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(g.quien)}</p><p class="dk-fila-s">${g.visitas} visitas · la última hace ${g.ultima} días</p></div>${g.visitas >= 9 ? '<span class="dk-chip dk-chip--acento">Frecuente</span>' : g.ultima > 60 ? '<span class="dk-chip dk-chip--alerta">No ha vuelto</span>' : ''}</button>`).join('') || '<p class="dk-nota" style="padding:14px">Nadie con ese nombre.</p>'}
        </div>
      </div>`
    const c = el.querySelector('[data-busca]')
    c.addEventListener('input', () => {
      texto = c.value.toLowerCase()
      pintar()
      const n = el.querySelector('[data-busca]')
      n.focus()
      n.setSelectionRange(n.value.length, n.value.length)
    })
  }
  toca(el, '[data-ficha]', (b) => {
    const g = gente[+b.dataset.ficha]
    hoja(
      el,
      `<div class="dk-entre"><span><span class="dk-avatar" style="background:${tono(g.quien)};display:inline-grid;vertical-align:middle;margin-right:10px">${esc(iniciales(g.quien))}</span><span class="dk-titulo">${esc(g.quien)}</span></span></div>
       <div class="dk-rejilla dk-rejilla--3 dk-mt-g">${[[g.visitas, 'Visitas'], [dinero(g.gasto), 'Ha gastado'], [`${g.ultima} d`, 'Sin venir']].map(([n, e]) => `<div class="dk-cifra"><p class="dk-cifra-n dk-num">${n}</p><p class="dk-cifra-e">${e}</p></div>`).join('')}</div>
       <p class="dk-sub">Lo que más lleva</p><div class="dk-mt">${g.lleva.map((x) => `<div class="dk-entre" style="padding:6px 0"><span>${esc(x)}</span></div>`).join('')}</div>
       <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-cerrar>Escribirle por WhatsApp</button><button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cerrar</button>`,
    )
  })
  pintar()
  return { destruir() {} }
}
