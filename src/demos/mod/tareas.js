import { esc, toca, hoja, hora, haceMin, tono, iniciales } from '../kit.js'
import { cierre, reconocimientos } from '../piso-vistas.js'

// Organización del equipo.
//   checklist — teléfono: la lista de abrir y la de cerrar; se palomea y queda quién y a qué hora.
//   bitacora  — teléfono: lo que un turno le deja pendiente al siguiente, por escrito.
//   horarios  — tableta: quién trabaja qué día, y la asistencia de hoy.
//   proceso   — tableta: cómo viaja el trabajo hoy y cómo se acordó que viaje.
//   cierre    — teléfono: lo que le toca a cada quien para cerrar hoy (../piso-vistas.js).
//   reconocimientos — teléfono: quién va ganando cada reconocimiento del mes (../piso-vistas.js).

export default {
  id: 'tareas',
  nombre: 'Organización del equipo',
  vistas: {
    checklist: { titulo: 'Así se abre y se cierra', dispositivo: 'telefono' },
    bitacora: { titulo: 'Así se entrega el turno', dispositivo: 'telefono' },
    horarios: { titulo: 'Así se arma la semana', dispositivo: 'tableta' },
    proceso: { titulo: 'Así queda acordado el proceso', dispositivo: 'tableta' },
    cierre: { titulo: 'Así sabe cada quien qué le toca al cerrar', dispositivo: 'telefono' },
    reconocimientos: { titulo: 'Así se reconoce a quien cumple', dispositivo: 'telefono' },
  },
  montar(el, ctx) {
    return { checklist, bitacora, horarios, proceso, cierre, reconocimientos }[ctx.vista](el, ctx)
  },
}

const comida = (nicho) => nicho?.familia === 'comida'

// ───────────────────────── Listas de apertura y cierre ─────────────────────────

function checklist(el, { negocio, m, nicho, avisar }) {
  const LISTAS = {
    Apertura: comida(nicho)
      ? ['Encender planchas y campanas', 'Revisar la temperatura de los refrigeradores', 'Contar el fondo de caja', 'Montar las estaciones', 'Revisar las reservaciones del día', 'Baños limpios y surtidos']
      : ['Encender equipos y luces', 'Contar el fondo de caja', 'Revisar la limpieza', 'Acomodar el mostrador', 'Revisar los pendientes de ayer', 'Abrir al público'],
    Cierre: comida(nicho) ? ['Corte de caja', 'Guardar y etiquetar producto', 'Apagar planchas y gas', 'Sacar la basura', 'Cerrar con llave'] : ['Corte de caja', 'Guardar mercancía', 'Apagar equipos', 'Sacar la basura', 'Cerrar con llave'],
  }
  const quien = m.personal[0]
  const hecho = { Apertura: new Map(), Cierre: new Map() }
  LISTAS.Apertura.slice(0, 3).forEach((t, i) => hecho.Apertura.set(t, haceMin(34 - i * 9)))
  let cual = 'Apertura'

  function pintar() {
    const lista = LISTAS[cual]
    const n = hecho[cual].size
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(quien)} · ${cual.toLowerCase()} de hoy</p></div></header>
      <nav class="dk-tabs" role="tablist">${Object.keys(LISTAS).map((k) => `<button class="dk-tab" role="tab" aria-selected="${k === cual}" data-lista="${k}">${k}</button>`).join('')}</nav>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-tarjeta"><div class="dk-entre"><span class="dk-fuerte">${n} de ${lista.length} hechas</span><span class="dk-chip ${n === lista.length ? 'dk-chip--ok' : ''}">${n === lista.length ? 'Completa' : 'En curso'}</span></div>
          <div class="dk-avance dk-mt"><i style="--p:${(n / lista.length) * 100}%"></i></div></div>
        <div class="dk-lista dk-mt-g">
          ${lista
            .map((t) => {
              const h = hecho[cual].get(t)
              return `<button class="dk-fila" data-tarea="${esc(t)}"><span class="dk-chip ${h ? 'dk-chip--ok' : ''}" style="width:26px;height:26px;justify-content:center;padding:0">${h ? '✓' : ''}</span>
                <div class="dk-crece"><p class="dk-fila-t" style="${h ? 'color:var(--dk-tx2)' : ''}">${esc(t)}</p>${h ? `<p class="dk-fila-s">${esc(quien)} · ${h}</p>` : ''}</div></button>`
            })
            .join('')}
        </div>
        <p class="dk-nota dk-mt" style="text-align:center">Usted ve desde su teléfono si se abrió completo y a qué hora.</p>
      </div>`
  }
  toca(el, '[data-lista]', (b) => {
    cual = b.dataset.lista
    pintar()
  })
  toca(el, '[data-tarea]', (b) => {
    const t = b.dataset.tarea
    hecho[cual].has(t) ? hecho[cual].delete(t) : hecho[cual].set(t, hora())
    pintar()
    if (hecho[cual].size === LISTAS[cual].length) avisar(`${cual} completa, firmada por ${quien} a las ${hora()}`)
  })
  pintar()
  return { destruir() {} }
}

// ───────────────────────── Bitácora entre turnos ─────────────────────────

function bitacora(el, { negocio, m, v, avisar }) {
  const p = m.productos
  const notas = [
    { de: m.personal[1], t: `Se acabó ${p[4 % p.length].nombre}, ya se pidió y llega mañana.`, h: 95, mio: false },
    { de: m.personal[1], t: `${m.clientes[0]} dejó pagado un ${v.pedido} para recoger a las 6.`, h: 140, mio: false },
    { de: m.personal[2], t: 'La terminal de tarjetas falló dos veces, hay que reiniciarla si pasa.', h: 210, mio: false },
  ]
  const RAPIDAS = [`Se acabó ${p[1 % p.length].nombre}`, 'Falta pagarle al proveedor', `${m.clientes[2]} pasa mañana por su ${v.pedido}`, 'Se descompuso algo']
  const quien = m.personal[0]

  function pintar() {
    const pend = notas.filter((n) => !n.mio)
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(quien)} · turno de la tarde</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <p class="dk-sub">Lo que le dejó el turno anterior</p>
        ${
          pend
            .map(
              (n) => `<div class="dk-tarjeta dk-mt dk-aparece">
                <div class="dk-entre"><span class="dk-fila-s"><span class="dk-avatar dk-avatar--ch" style="background:${tono(n.de)};display:inline-grid;vertical-align:middle;margin-right:6px">${esc(iniciales(n.de))}</span>${esc(n.de)} · ${haceMin(n.h)}</span>${n.ok ? '<span class="dk-chip dk-chip--ok">Retomado</span>' : ''}</div>
                <p class="dk-fuerte dk-mt">${esc(n.t)}</p>
                ${n.ok ? '' : `<button class="dk-btn dk-btn--chico dk-mt" data-retoma="${notas.indexOf(n)}">Lo retomo</button>`}
              </div>`,
            )
            .join('') || '<p class="dk-nota dk-mt">No le dejaron pendientes.</p>'
        }
        <p class="dk-sub dk-mt-g">Lo que usted le deja al siguiente</p>
        ${notas.filter((n) => n.mio).map((n) => `<div class="dk-tarjeta dk-tarjeta--acento dk-mt dk-aparece"><p class="dk-fila-s">${esc(n.de)} · ${hora()}</p><p class="dk-fuerte dk-mt">${esc(n.t)}</p></div>`).join('') || '<p class="dk-nota dk-mt">Todavía no anota nada.</p>'}
      </div>
      <footer class="dk-pie"><button class="dk-btn dk-btn--pri dk-btn--bloque" data-nueva>Dejar un pendiente</button></footer>`
  }
  toca(el, '[data-retoma]', (b) => {
    notas[+b.dataset.retoma].ok = true
    pintar()
  })
  toca(el, '[data-nueva]', () => {
    const h = hoja(el, `<p class="dk-titulo">¿Qué le deja al siguiente turno?</p><div class="dk-lista dk-mt-g">${RAPIDAS.map((r) => `<button class="dk-fila" data-rapida="${esc(r)}"><div class="dk-crece"><p class="dk-fila-t">${esc(r)}</p></div></button>`).join('')}</div><button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cancelar</button>`)
    h.el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-rapida]')
      if (!r) return
      notas.push({ de: quien, t: r.dataset.rapida + '.', h: 0, mio: true })
      h.cerrar()
      pintar()
      avisar('Anotado, el siguiente turno lo verá al llegar')
    })
  })
  pintar()
  return { destruir() {} }
}

// ───────────────────────── Horarios y asistencia ─────────────────────────

function horarios(el, { negocio, m, avisar }) {
  const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  const TURNOS = ['Mañana', 'Tarde', 'Descansa']
  const hoy = (new Date().getDay() + 6) % 7
  const semana = m.personal.map((_, i) => DIAS.map((_, d) => ((i + d) % 4 === 3 ? 2 : (i + d) % 2)))
  const entrada = m.personal.map((_, i) => (semana[i][hoy] === 2 ? null : i < 2 ? haceMin(190 - i * 12) : ''))

  function pintar() {
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · horarios</p><p class="dk-barra-s">Semana publicada, cada quien la ve en su celular</p></div><button class="dk-btn dk-btn--chico dk-btn--pri" data-publica>Publicar cambios</button></header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)">
        <section data-rueda>
          <div style="display:grid;grid-template-columns:1.3fr repeat(7,1fr);gap:6px;align-items:center">
            <span></span>${DIAS.map((d, k) => `<span class="dk-sub" style="margin:0;text-align:center;${k === hoy ? 'color:var(--dk-acento)' : ''}">${d}</span>`).join('')}
            ${m.personal
              .map(
                (p, i) =>
                  `<span class="dk-fuerte">${esc(p)}</span>` +
                  DIAS.map((_, d) => {
                    const t = semana[i][d]
                    return `<button class="dk-btn dk-btn--chico ${t === 0 ? 'dk-btn--suave' : t === 1 ? 'dk-btn--oscuro' : ''}" style="padding:0;${t === 2 ? 'opacity:.5' : ''}" data-turno="${i}:${d}">${TURNOS[t].slice(0, 3)}</button>`
                  }).join(''),
              )
              .join('')}
          </div>
          <p class="dk-nota dk-mt-g">Toque un turno para cambiarlo. Nadie tiene que preguntar si hoy le toca.</p>
        </section>
        <aside data-rueda>
          <p class="dk-sub">Asistencia de hoy</p>
          <div class="dk-lista dk-mt">
            ${m.personal
              .map((p, i) => {
                const e = entrada[i]
                return `<div class="dk-fila"><span class="dk-avatar" style="background:${tono(p)}">${esc(iniciales(p))}</span><div class="dk-crece"><p class="dk-fila-t">${esc(p)}</p><p class="dk-fila-s">${e === null ? 'Descansa hoy' : e ? `Entró ${e}` : `Turno de la ${TURNOS[semana[i][hoy]].toLowerCase()}`}</p></div>
                  ${e === null ? '' : e ? '<span class="dk-chip dk-chip--ok">Presente</span>' : `<button class="dk-btn dk-btn--chico" data-entra="${i}">Marcar entrada</button>`}</div>`
              })
              .join('')}
          </div>
        </aside>
      </div>`
  }
  toca(el, '[data-turno]', (b) => {
    const [i, d] = b.dataset.turno.split(':').map(Number)
    semana[i][d] = (semana[i][d] + 1) % 3
    if (d === hoy) entrada[i] = semana[i][d] === 2 ? null : entrada[i] || ''
    pintar()
  })
  toca(el, '[data-entra]', (b) => {
    entrada[+b.dataset.entra] = hora()
    pintar()
    avisar(`${m.personal[+b.dataset.entra]} marcó su entrada`)
  })
  toca(el, '[data-publica]', () => avisar('Semana publicada, se avisó a todo el equipo'))
  pintar()
  return { destruir() {} }
}

// ───────────────────────── Ordenar el proceso ─────────────────────────

function proceso(el, { negocio, v, nicho }) {
  const P = comida(nicho)
    ? {
        hoy: [[v.personal, 'Toma la orden en papel'], ['Cocina', 'Recibe la orden a gritos o en un papel', true], ['Cocina', 'Prepara como va pudiendo', true], [v.personal, 'Pregunta si ya salió su mesa', true], ['Caja', 'Suma la cuenta a mano']],
        despues: [[v.personal, 'Toma la orden y la confirma con la mesa'], ['Cocina', 'Recibe la orden completa, en el orden en que entró'], ['Cocina', 'Prepara y avisa cuando está listo'], [v.personal, 'Entrega en cuanto recibe el aviso'], ['Caja', 'Cobra la cuenta que ya está armada']],
      }
    : {
        hoy: [['Mostrador', `Recibe el ${v.pedido} de palabra`], ['Quien esté libre', 'Lo prepara cuando se acuerda', true], ['Mostrador', `Busca en qué quedó el ${v.pedido}`, true], [v.cliente, 'Llama para preguntar', true], ['Caja', 'Cobra de memoria']],
        despues: [['Mostrador', `Anota el ${v.pedido} con nombre y hora de entrega`], ['Responsable del día', 'Lo prepara en el orden acordado'], ['Responsable del día', 'Lo marca como listo'], ['Mostrador', `Avisa a ${v.cliente} y entrega`], ['Caja', 'Cobra lo que quedó anotado']],
      }
  let cual = 'hoy'
  function pintar() {
    const pasos = P[cual]
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · cómo viaja un ${esc(v.pedido)}</p><p class="dk-barra-s">Antes de cambiar herramientas, se acuerda quién hace qué</p></div></header>
      <nav class="dk-tabs" role="tablist"><button class="dk-tab" role="tab" aria-selected="${cual === 'hoy'}" data-ve="hoy">Como se hace hoy</button><button class="dk-tab" role="tab" aria-selected="${cual === 'despues'}" data-ve="despues">Como quedó acordado</button></nav>
      <div class="dk-cols" style="grid-auto-columns:minmax(0,1fr)">
        ${pasos
          .map(
            ([quien, que, mal], i) => `<section class="dk-col dk-aparece ${mal ? 'es-mal' : ''}" style="${mal ? 'background:var(--dk-mal-f)' : cual === 'despues' ? 'background:var(--dk-ok-f)' : ''}">
              <div class="dk-col-t"><span>Paso ${i + 1}</span>${mal ? '<span class="dk-chip dk-chip--mal">Aquí se pierde</span>' : ''}</div>
              <div class="dk-tarjeta" style="margin:0"><p class="dk-fila-s">${esc(String(quien).replace(/^./, (c) => c.toUpperCase()))}</p><p class="dk-fuerte dk-mt">${esc(que)}</p></div>
            </section>`,
          )
          .join('')}
      </div>
      <footer class="dk-pie"><p class="dk-nota" style="text-align:center">${cual === 'hoy' ? 'Tres de los cinco pasos dependen de que alguien se acuerde.' : 'Cada paso tiene un responsable y nada depende de la memoria.'}</p></footer>`
  }
  toca(el, '[data-ve]', (b) => {
    cual = b.dataset.ve
    pintar()
  })
  pintar()
  return { destruir() {} }
}
