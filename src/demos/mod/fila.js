import { esc, toca, relojes, tono, iniciales } from '../kit.js'

// Filas y turnos.
//   turno    — teléfono del cliente: toma su turno, ve cuántos faltan y le avisan cuando le toca.
//   pantalla — tableta en el local: el orden de la espera, a la vista; se llama al siguiente.

export default {
  id: 'fila',
  nombre: 'Turnos',
  vistas: {
    turno: { titulo: 'Así espera su cliente', dispositivo: 'telefono' },
    pantalla: { titulo: 'Así se ordena la espera', dispositivo: 'tableta' },
  },
  montar(el, ctx) {
    return ctx.vista === 'pantalla' ? pantalla(el, ctx) : turno(el, ctx)
  },
}

function turno(el, { negocio, m, v, avisar }) {
  const t = relojes()
  let mio = 0 // 0: todavía no toma turno
  let va = 41
  function pintar() {
    const faltan = mio ? mio - va : 0
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${mio ? 'Su turno' : 'Tome su turno sin hacer fila'}</p></div></header>
      <div class="dk-cuerpo">
        ${
          !mio
            ? `<div class="dk-centro" style="flex:none;padding:26px 0"><p class="dk-nota">Van atendiendo el</p><p class="dk-titulo dk-titulo--g dk-num" style="font-size:54px">${va}</p><p class="dk-nota dk-mt">Hay 5 personas esperando, unos 20 minutos.</p></div>
               <p class="dk-sub">¿Para qué viene?</p>
               <div class="dk-lista dk-mt">${m.servicios.slice(0, 3).map((s) => `<button class="dk-fila" data-toma><div class="dk-crece"><p class="dk-fila-t">${esc(s.nombre)}</p><p class="dk-fila-s">${s.minutos} min aprox.</p></div><span class="dk-nota">Tomar turno</span></button>`).join('')}</div>`
            : `<div class="dk-centro" style="flex:none;padding:22px 0"><p class="dk-nota">Su turno</p><p class="dk-titulo dk-titulo--g dk-num" style="font-size:64px;color:var(--dk-acento)">${mio}</p>
                 <p class="dk-fuerte dk-mt">${faltan > 0 ? `Faltan ${faltan} antes de usted` : 'Es su turno, puede pasar'}</p>
                 <p class="dk-nota ${faltan > 0 ? 'dk-pulso' : ''}">${faltan > 0 ? `Unos ${faltan * 4} minutos. Puede esperar donde quiera.` : `Lo atiende ${esc(m.personal[0])}.`}</p></div>
               <div class="dk-tarjeta"><div class="dk-entre"><span>Van atendiendo el</span><span class="dk-titulo dk-num">${va}</span></div><div class="dk-avance dk-mt"><i style="width:${Math.min(100, ((va - 41) / (mio - 41)) * 100)}%"></i></div></div>
               <p class="dk-nota dk-mt" style="text-align:center">Le avisaremos aquí y por WhatsApp cuando falten dos.</p>`
        }
      </div>
      ${mio ? `<footer class="dk-pie"><button class="dk-btn dk-btn--bloque" data-deja>Dejar mi turno</button></footer>` : ''}`
  }
  toca(el, '[data-toma]', () => {
    mio = 46
    pintar()
    avisar(`Turno ${mio}, le avisaremos cuando le toque`)
    t.cada(2600, () => {
      if (va >= mio) return t.limpia()
      va++
      pintar()
      if (mio - va === 2) avisar('Faltan dos, ya puede acercarse')
      if (va === mio) avisar('Es su turno')
    })
  })
  toca(el, '[data-deja]', () => {
    t.limpia()
    mio = 0
    va = 41
    pintar()
  })
  pintar()
  return { destruir: () => t.limpia() }
}

function pantalla(el, { negocio, m, v, avisar }) {
  let n = 41
  const cola = m.clientes.slice(0, 5).map((q, i) => ({ turno: 42 + i, quien: q, para: m.servicios[i % m.servicios.length].nombre }))
  let atendiendo = { turno: 41, quien: m.clientes[5 % m.clientes.length], con: m.personal[0] }
  function pintar() {
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · turnos</p><p class="dk-barra-s">${cola.length} en espera · unos ${cola.length * 4} minutos</p></div><button class="dk-btn dk-btn--chico dk-btn--pri" data-sig ${cola.length ? '' : 'disabled'}>Llamar al siguiente</button></header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)">
        <section class="dk-centro" style="background:var(--dk-acento-f)">
          <p class="dk-sub" style="margin:0">Pase el turno</p>
          <p class="dk-num dk-aparece" style="font-size:120px;font-weight:800;line-height:1;letter-spacing:-.04em;color:var(--dk-acento)">${atendiendo.turno}</p>
          <p class="dk-titulo dk-mt">${esc(atendiendo.quien)}</p><p class="dk-nota">Con ${esc(atendiendo.con)}</p>
        </section>
        <aside data-rueda>
          <p class="dk-sub">Siguen</p>
          <div class="dk-lista dk-mt">${cola.map((c, i) => `<div class="dk-fila"><span class="dk-mosaico dk-num" style="background:${i === 0 ? 'var(--dk-acento)' : 'var(--dk-fondo)'};color:${i === 0 ? '#fff' : 'inherit'};font-weight:700">${c.turno}</span><div class="dk-crece"><p class="dk-fila-t">${esc(c.quien)}</p><p class="dk-fila-s">${esc(c.para)}</p></div><span class="dk-nota">${i === 0 ? 'Sigue' : `~${i * 4} min`}</span></div>`).join('') || '<p class="dk-nota" style="padding:14px">Nadie en espera.</p>'}</div>
          <button class="dk-btn dk-btn--bloque dk-mt-g" data-nuevo>Dar un turno en mostrador</button>
        </aside>
      </div>`
  }
  toca(el, '[data-sig]', () => {
    const c = cola.shift()
    if (!c) return
    atendiendo = { turno: c.turno, quien: c.quien, con: m.personal[c.turno % m.personal.length] }
    n = c.turno
    pintar()
    avisar(`Turno ${c.turno}: se avisó a ${c.quien} en su teléfono`)
  })
  toca(el, '[data-nuevo]', () => {
    const turno = Math.max(n, ...cola.map((c) => c.turno)) + 1
    cola.push({ turno, quien: m.clientes[turno % m.clientes.length], para: m.servicios[turno % m.servicios.length].nombre })
    pintar()
    avisar(`Turno ${turno} entregado`)
  })
  pintar()
  return { destruir() {} }
}
