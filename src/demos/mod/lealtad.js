import qrcode from 'qrcode-generator'
import { esc, toca, tono, iniciales } from '../kit.js'

/** Un código QR de verdad, para que la tarjeta se vea como se verá. */
function qr(texto) {
  const q = qrcode(0, 'M')
  q.addData(texto)
  q.make()
  const n = q.getModuleCount()
  let r = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`
  return `<svg viewBox="0 0 ${n} ${n}" width="132" height="132" fill="var(--dk-tx)" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`
}

// Lealtad.
//   tarjeta   — teléfono del cliente: sus sellos, sin cartón que se pierda.
//   promos    — tableta: se elige a quién le llega la promoción y se manda.
//   reactivar — teléfono: quién hace tiempo no viene, con la invitación ya escrita.

const sinArt = (s) => String(s).replace(/^(los|las|el|la)\s+/i, '')

export default {
  id: 'lealtad',
  nombre: 'Lealtad',
  vistas: {
    tarjeta: { titulo: 'Así junta sellos su cliente', dispositivo: 'telefono' },
    promos: { titulo: 'Así se manda una promoción', dispositivo: 'tableta' },
    reactivar: { titulo: 'Así se invita a quien no ha vuelto', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return { tarjeta, promos, reactivar }[ctx.vista](el, ctx)
  },
}

function tarjeta(el, { negocio, m, v, avisar }) {
  const META = 8
  const premio = m.productos[0].nombre
  const quien = m.clientes[3] || m.clientes[0]
  let sellos = 5
  function pintar() {
    const gano = sellos >= META
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">La tarjeta de ${esc(quien)}</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-tarjeta dk-tarjeta--acento">
          <p class="dk-nota">${gano ? 'Ya tiene su recompensa' : `Le faltan ${META - sellos} para su recompensa`}</p>
          <p class="dk-titulo dk-titulo--g">${gano ? `${esc(premio)} de regalo` : `${sellos} de ${META} sellos`}</p>
          <div class="dk-rejilla dk-rejilla--4 dk-mt-g">
            ${Array.from({ length: META }, (_, k) => `<span class="dk-mosaico" style="width:auto;aspect-ratio:1;border-radius:50%;${k < sellos ? 'background:var(--dk-acento);color:#fff' : 'background:var(--dk-fondo);color:var(--dk-tx3)'}">${k < sellos ? '✓' : k + 1}</span>`).join('')}
          </div>
        </div>
        <div class="dk-tarjeta dk-mt dk-centro" style="flex:none;padding:18px">
          ${qr(`soma:${negocio}:${quien}`)}
          <p class="dk-nota dk-mt">Enseñe este código al pagar y se le suma un sello.</p>
        </div>
      </div>
      <footer class="dk-pie"><button class="dk-btn dk-btn--pri dk-btn--bloque" data-sello>${gano ? 'Usar la recompensa' : 'Simular una visita'}</button></footer>`
  }
  toca(el, '[data-sello]', () => {
    if (sellos >= META) {
      sellos = 0
      avisar(`Recompensa entregada, la tarjeta de ${quien} empieza de nuevo`)
    } else {
      sellos++
      avisar(sellos >= META ? `${quien} ganó: ${premio} de regalo` : `Sello ${sellos} de ${META}`)
    }
    pintar()
  })
  pintar()
  return { destruir() {} }
}

function promos(el, { negocio, m, v, avisar }) {
  const top = m.productos[3 % m.productos.length].nombre
  const GRUPOS = [
    { id: 'finde', t: 'Vinieron en fin de semana', n: 86, msj: `Hola, {nombre}. Este martes y miércoles hay 2×1 en ${top} en ${negocio}. Lo esperamos.` },
    { id: 'lejos', t: 'No vienen hace más de 30 días', n: 41, msj: `Hola, {nombre}. Hace tiempo no lo vemos en ${negocio}. En su próxima visita, la casa invita algo.` },
    { id: 'fan', t: `Piden seguido ${top}`, n: 27, msj: `Hola, {nombre}. Su ${top} de siempre tiene novedad esta semana en ${negocio}, pase a probarlo.` },
    { id: 'cumple', t: 'Cumplen años este mes', n: 12, msj: `Feliz cumpleaños, {nombre}. En ${negocio} lo esperamos con un detalle de la casa.` },
  ]
  let sel = 0
  const enviados = new Set()
  function pintar() {
    const g = GRUPOS[sel]
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · promociones</p><p class="dk-barra-s">La promoción le llega a quien sí le interesa</p></div></header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)">
        <section data-rueda>
          <p class="dk-sub">¿A quién le llega?</p>
          <div class="dk-lista dk-mt">${GRUPOS.map((x, i) => `<button class="dk-fila" data-grupo="${i}" style="${i === sel ? 'background:var(--dk-acento-f)' : ''}"><div class="dk-crece"><p class="dk-fila-t">${esc(x.t)}</p><p class="dk-fila-s">${x.n} ${esc(sinArt(v.clientes))}</p></div>${enviados.has(x.id) ? '<span class="dk-chip dk-chip--ok">Enviada</span>' : ''}</button>`).join('')}</div>
          <p class="dk-nota dk-mt-g">Los grupos se arman solos con lo que cada quien ha pedido y cuándo vino.</p>
        </section>
        <aside data-rueda>
          <p class="dk-sub">El mensaje</p>
          <div class="dk-chat dk-mt" style="border-radius:var(--dk-r);padding:16px"><div class="dk-burbuja dk-burbuja--yo">${esc(g.msj.replace('{nombre}', m.clientes[sel % m.clientes.length].split(' ').pop()))}</div></div>
          <p class="dk-nota dk-mt">Cada mensaje sale con el nombre de la persona.</p>
          <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-envia ${enviados.has(g.id) ? 'disabled' : ''}>${enviados.has(g.id) ? `Enviada a ${g.n}` : `Enviar a ${g.n} ${esc(sinArt(v.clientes))}`}</button>
        </aside>
      </div>`
  }
  toca(el, '[data-grupo]', (b) => {
    sel = +b.dataset.grupo
    pintar()
  })
  toca(el, '[data-envia]', () => {
    enviados.add(GRUPOS[sel].id)
    avisar(`Promoción enviada a ${GRUPOS[sel].n} ${sinArt(v.clientes)} por WhatsApp`)
    pintar()
  })
  pintar()
  return { destruir() {} }
}

function reactivar(el, { negocio, m, v, avisar }) {
  const lista = m.clientes.slice(0, 5).map((q, i) => ({ quien: q, dias: [64, 71, 88, 95, 120][i], solia: m.productos[(i * 3 + 2) % m.productos.length].nombre, visitas: [14, 9, 22, 6, 11][i], invitado: false }))
  function pintar() {
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(v.clientes.replace(/^./, (c) => c.toUpperCase()))} que no han vuelto</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-rejilla">
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${lista.filter((x) => !x.invitado).length}</p><p class="dk-cifra-e">Sin venir en 60 días</p></div>
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${lista.filter((x) => x.invitado).length}</p><p class="dk-cifra-e">Ya invitados</p></div>
        </div>
        ${lista
          .map(
            (x, i) => `<div class="dk-tarjeta dk-mt">
              <div class="dk-entre"><span><span class="dk-avatar dk-avatar--ch" style="background:${tono(x.quien)};display:inline-grid;vertical-align:middle;margin-right:8px">${esc(iniciales(x.quien))}</span><span class="dk-fuerte">${esc(x.quien)}</span></span><span class="dk-chip ${x.invitado ? 'dk-chip--ok' : 'dk-chip--alerta'}">${x.invitado ? 'Invitado' : `hace ${x.dias} días`}</span></div>
              <p class="dk-nota dk-mt">Vino ${x.visitas} veces, casi siempre por ${esc(x.solia)}.</p>
              ${x.invitado ? '' : `<button class="dk-btn dk-btn--chico dk-btn--pri dk-mt" data-invita="${i}">Mandarle la invitación</button>`}
            </div>`,
          )
          .join('')}
        <p class="dk-nota dk-mt" style="text-align:center">La invitación ya va escrita, con su nombre y lo que solía pedir.</p>
      </div>`
  }
  toca(el, '[data-invita]', (b) => {
    const x = lista[+b.dataset.invita]
    x.invitado = true
    avisar(`Invitación enviada a ${x.quien}`)
    pintar()
  })
  pintar()
  return { destruir() {} }
}
