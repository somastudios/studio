import { esc, toca, hoja, hora, tono, iniciales } from '../kit.js'

// Expedientes.
//   ficha    — tableta: todo el historial de una persona en una ficha, con lo que sigue.
//   formatos — teléfono del cliente: llena y firma un formato en pantalla.

export default {
  id: 'expediente',
  nombre: 'Expedientes',
  vistas: {
    ficha: { titulo: 'Así se ve el historial de cada quien', dispositivo: 'tableta' },
    formatos: { titulo: 'Así se llena y se firma un formato', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return ctx.vista === 'formatos' ? formatos(el, ctx) : ficha(el, ctx)
  },
}

function ficha(el, { negocio, m, v, avisar }) {
  const gente = m.clientes.slice(0, 5).map((q, i) => ({
    quien: q,
    desde: ['marzo de 2024', 'enero de 2025', 'junio de 2023', 'octubre de 2025', 'mayo de 2024'][i],
    proxima: ['jueves, 10:00 a. m.', '', 'lunes, 5:30 p. m.', 'viernes, 12:00 p. m.', ''][i],
    visitas: [0, 1, 2].map((k) => ({ que: m.servicios[(i + k) % m.servicios.length].nombre, con: m.personal[(i + k) % m.personal.length], hace: [9, 38, 71][k], nota: ['Todo en orden, regresa en un mes.', 'Pidió cambiar su horario a las tardes.', 'Primera visita.'][k] })),
  }))
  let sel = 0
  function pintar() {
    const g = gente[sel]
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · expedientes</p><p class="dk-barra-s">El historial de cada persona, en segundos</p></div></header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,0.8fr) minmax(0,1.4fr)">
        <section data-rueda><div class="dk-lista">${gente.map((x, i) => `<button class="dk-fila" data-sel="${i}" style="${i === sel ? 'background:var(--dk-acento-f)' : ''}"><span class="dk-avatar" style="background:${tono(x.quien)}">${esc(iniciales(x.quien))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(x.quien)}</p><p class="dk-fila-s">${x.proxima ? `Viene el ${esc(x.proxima)}` : `Desde ${esc(x.desde)}`}</p></div></button>`).join('')}</div></section>
        <aside data-rueda>
          <div class="dk-entre"><span class="dk-titulo">${esc(g.quien)}</span><span class="dk-chip">Desde ${esc(g.desde)}</span></div>
          <div class="dk-tarjeta dk-tarjeta--acento dk-mt-g"><p class="dk-nota">Próxima ${esc(v.cita)}</p><div class="dk-entre"><span class="dk-fuerte">${g.proxima ? esc(g.proxima) : 'Sin fecha todavía'}</span><button class="dk-btn dk-btn--chico" data-agenda>${g.proxima ? 'Mover' : 'Agendar'}</button></div></div>
          <p class="dk-sub dk-mt-g">Historial</p>
          ${g.visitas.map((x) => `<div class="dk-tarjeta dk-mt"><div class="dk-entre"><span class="dk-fuerte">${esc(x.que)}</span><span class="dk-nota">hace ${x.hace} días · ${esc(x.con)}</span></div><p class="dk-nota dk-mt">${esc(x.nota)}</p></div>`).join('')}
          <button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-nota>Agregar una nota de hoy</button>
        </aside>
      </div>`
  }
  toca(el, '[data-sel]', (b) => {
    sel = +b.dataset.sel
    pintar()
  })
  toca(el, '[data-nota]', () => {
    gente[sel].visitas.unshift({ que: m.servicios[0].nombre, con: m.personal[0], hace: 0, nota: 'Nota de hoy, guardada en su expediente.' })
    pintar()
    avisar(`Nota guardada en el expediente de ${gente[sel].quien}`)
  })
  toca(el, '[data-agenda]', () => avisar(`Aquí se abriría la agenda para ${gente[sel].quien}`))
  pintar()
  return { destruir() {} }
}

function formatos(el, { negocio, m, v, avisar }) {
  const quien = m.clientes[0]
  const PREG = ['¿Es su primera vez aquí?', '¿Tiene alguna alergia o condición que debamos saber?', '¿Acepta recibir recordatorios por WhatsApp?']
  const resp = [true, false, null]
  let firmado = false
  let trazo = ''
  function pintar() {
    const listo = resp.every((r) => r !== null) && firmado
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Formato de registro · ${esc(quien)}</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        ${PREG.map((p, i) => `<div class="dk-tarjeta ${i ? 'dk-mt' : ''}"><p class="dk-fuerte">${p}</p><div class="dk-rejilla dk-mt">${[['Sí', true], ['No', false]].map(([t, val]) => `<button class="dk-btn dk-btn--chico ${resp[i] === val ? 'dk-btn--oscuro' : ''}" data-resp="${i}:${val ? 1 : 0}">${t}</button>`).join('')}</div></div>`).join('')}
        <p class="dk-sub dk-mt-g">Firme aquí con el dedo</p>
        <div class="dk-tarjeta dk-mt" style="padding:0;overflow:hidden"><svg data-firma viewBox="0 0 300 110" style="display:block;width:100%;touch-action:none;cursor:crosshair"><line x1="24" y1="84" x2="276" y2="84" stroke="var(--dk-linea)" stroke-width="2"/><path d="${trazo}" fill="none" stroke="var(--dk-tx)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${firmado ? '' : '<text x="150" y="60" text-anchor="middle" fill="var(--dk-tx3)" font-size="13">Dibuje su firma</text>'}</svg></div>
        ${firmado ? '<button class="dk-btn dk-btn--chico dk-mt" data-borra>Borrar la firma</button>' : ''}
      </div>
      <footer class="dk-pie"><button class="dk-btn dk-btn--pri dk-btn--bloque" data-guarda ${listo ? '' : 'disabled'}>${listo ? 'Guardar formato firmado' : 'Conteste y firme para guardar'}</button></footer>`
    const svg = el.querySelector('[data-firma]')
    let dibuja = false
    const punto = (e) => {
      const r = svg.getBoundingClientRect()
      return `${(((e.clientX - r.left) / r.width) * 300).toFixed(1)} ${(((e.clientY - r.top) / r.height) * 110).toFixed(1)}`
    }
    svg.addEventListener('pointerdown', (e) => {
      dibuja = true
      svg.setPointerCapture(e.pointerId)
      trazo += `M${punto(e)}`
    })
    svg.addEventListener('pointermove', (e) => {
      if (!dibuja) return
      trazo += `L${punto(e)}`
      svg.querySelector('path').setAttribute('d', trazo)
    })
    svg.addEventListener('pointerup', () => {
      if (!dibuja) return
      dibuja = false
      firmado = trazo.length > 40
      pintar()
    })
  }
  toca(el, '[data-resp]', (b) => {
    const [i, val] = b.dataset.resp.split(':')
    resp[+i] = val === '1'
    pintar()
  })
  toca(el, '[data-borra]', () => {
    trazo = ''
    firmado = false
    pintar()
  })
  toca(el, '[data-guarda]', () => avisar(`Formato firmado a las ${hora()}, quedó en el expediente de ${quien}`))
  // llega con una firma de ejemplo, para que se entienda sin tocar
  trazo = 'M52 74L64 48L74 76L86 44L98 78L112 52L128 74L150 60L176 70L204 52L232 66L252 58'
  firmado = true
  resp[2] = true
  pintar()
  return { destruir() {} }
}
