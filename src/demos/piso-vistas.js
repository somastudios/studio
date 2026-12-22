import { esc, dinero, toca, hoja, relojes, hora, iniciales, tono } from './kit.js'
import { cortePropinas, repartoCierre, horaFloja, reconocimientos as reconocimientosDe } from '../operacion/logica.js'
import { conRol } from '../operacion/plantilla.js'
import { cuentasDeMuestra, meseros, mesaDe } from './piso.js'
import { palabras, puestos } from '../operacion/palabras.js'

// Cuatro pantallas de piso que viven dentro de otros módulos (comandero, caja y tareas).
// Todas leen la operación del negocio (ctx.op): su equipo y sus reglas.
//   cuenta          — teléfono de quien trae la terminal: las mesas que piden la cuenta.
//   propinas        — tableta del encargado: el corte de propinas del turno.
//   cierre          — teléfono de quien atiende: lo que le toca hoy para cerrar.
//   reconocimientos — teléfono del dueño: quién va ganando cada reconocimiento del mes.

const avatar = (n) => `<span class="dk-avatar" style="background:${tono(n)}">${esc(iniciales(n))}</span>`

// ───────────────────────── La cuenta con terminal ─────────────────────────

export function cuenta(el, { negocio, nicho, op, avisar }) {
  const t = relojes()
  const ms = meseros(op)
  const L = palabras(nicho)
  const pr = op.reglas.propina
  const conTerminal = op.reglas.terminal === 'mesero' ? ms[0] : conRol(op, 'encargado')[0] || 'El encargado'
  const mesa = (i) => mesaDe(nicho, op.mesas[i % op.mesas.length] || { nombre: String(i + 1) })
  const piden = [
    { id: 1, mesa: mesa(2), mesero: ms[0], total: 1260, hace: 2, voy: false },
    { id: 2, mesa: mesa(6), mesero: ms[1 % ms.length], total: 2062, hace: 0, voy: false },
  ]
  const efectivo = [{ mesa: mesa(4), mesero: ms[1 % ms.length], total: 493 }]
  let cobrado = 6840
  let n = 2

  function pintar() {
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(conTerminal)} · trae la terminal</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-rejilla">
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${piden.length}</p><p class="dk-cifra-e">Piden la cuenta</p></div>
          <div class="dk-cifra"><p class="dk-cifra-n dk-num">${dinero(cobrado)}</p><p class="dk-cifra-e">Cobrado hoy</p></div>
        </div>
        <p class="dk-sub dk-mt-g">Con tarjeta</p>
        ${
          piden
            .map(
              (p) => `<div class="dk-tarjeta dk-mt dk-aparece">
                <div class="dk-entre"><span class="dk-titulo">${esc(p.mesa)}</span><span class="dk-titulo dk-num">${dinero(p.total)}</span></div>
                <p class="dk-nota dk-mt">${L.Lo} atiende ${esc(p.mesero)} · pidió la cuenta ${p.hace ? `hace ${p.hace} min` : 'ahora'}</p>
                ${p.voy ? `<button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-cobra="${p.id}">Cobrar ${dinero(p.total)}</button>` : `<button class="dk-btn dk-btn--pri dk-btn--bloque dk-mt-g" data-voy="${p.id}">Voy con la terminal</button>`}
              </div>`,
            )
            .join('') || `<div class="dk-tarjeta dk-mt"><p class="dk-fuerte">Nadie espera la terminal</p><p class="dk-nota">Cuando ${L.un} ${L.una} pida la cuenta con tarjeta, aparecerá aquí.</p></div>`
        }
        <p class="dk-sub dk-mt-g">En efectivo, cobra quien atiende</p>
        <div class="dk-lista dk-mt">${efectivo.map((e) => `<div class="dk-fila"><div class="dk-crece"><p class="dk-fila-t">${esc(e.mesa)}</p><p class="dk-fila-s">La cobra ${esc(e.mesero)}, sin moverse de ahí</p></div><span class="dk-fuerte dk-num">${dinero(e.total)}</span></div>`).join('')}</div>
        <p class="dk-nota dk-mt" style="text-align:center">${L.quien} ya no busca a nadie: el aviso llega con ${L.la} ${L.una} y el total.</p>
      </div>`
  }

  toca(el, '[data-voy]', (b) => {
    const p = piden.find((x) => x.id === +b.dataset.voy)
    if (!p) return
    p.voy = true
    pintar()
    avisar(`${p.mesero} ya sabe que usted va ${L.al} ${p.mesa.toLowerCase()}`)
  })
  // Al cobrar se anota la propina. «Sin propina» pide un motivo: esa mesa no se le cobra al mesero.
  toca(el, '[data-cobra]', (b) => {
    const p = piden.find((x) => x.id === +b.dataset.cobra)
    if (!p) return
    let sin = false
    const pcts = [...new Set([pr.sugerida, pr.sugerida + 5, pr.sugerida + 10])].filter((x) => x > 0)
    const h = hoja(el, '')
    const dibuja = () => {
      h.el.innerHTML = sin
        ? `<p class="dk-titulo">¿Por qué no dejó propina?</p><p class="dk-nota" style="margin-top:2px">Con el motivo, ${L.Esta.toLowerCase()} ${L.una} no cuenta para lo que ${esc(p.mesero)} aporta al fondo. El encargado lo revisa en el corte.</p>
           <div class="dk-lista dk-mt-g">${(pr.motivos || []).map((mo) => `<button class="dk-fila" data-motivo="${esc(mo)}"><div class="dk-crece"><p class="dk-fila-t">${esc(mo)}</p></div></button>`).join('')}</div>
           <button class="dk-btn dk-btn--bloque dk-mt" data-atras>Regresar</button>`
        : `<p class="dk-titulo">${esc(p.mesa)} · ${dinero(p.total)}</p><p class="dk-nota" style="margin-top:2px">¿Cuánto dejó de propina?</p>
           <div class="dk-rejilla dk-rejilla--3 dk-mt-g">${pcts.map((x) => `<button class="dk-btn" data-pct="${x}" style="flex-direction:column;gap:3px;min-height:62px"><span>${x} %</span><span class="dk-nota dk-num">${dinero(Math.round((p.total * x) / 100))}</span></button>`).join('')}</div>
           <button class="dk-btn dk-btn--bloque dk-mt" data-sin>Sin propina</button>
           <button class="dk-btn dk-btn--suave dk-btn--bloque dk-mt" data-cerrar>Todavía no cobro</button>`
    }
    const cierra = (propina, motivo) => {
      piden.splice(piden.indexOf(p), 1)
      cobrado += p.total
      h.cerrar()
      pintar()
      avisar(propina ? `${p.mesa} cobrad${L.o}. ${dinero(propina)} de propina para ${p.mesero}.` : `${p.mesa} cobrad${L.o} sin propina: ${motivo.toLowerCase()}.`)
    }
    dibuja()
    h.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-sin]')) {
        sin = true
        return dibuja()
      }
      if (e.target.closest('[data-atras]')) {
        sin = false
        return dibuja()
      }
      const pct = e.target.closest('[data-pct]')
      if (pct) return cierra(Math.round((p.total * +pct.dataset.pct) / 100), '')
      const mo = e.target.closest('[data-motivo]')
      if (mo) cierra(0, mo.dataset.motivo)
    })
  })

  t.cada(1000 * 60, () => {
    piden.forEach((p) => p.hace++)
    pintar()
  })
  t.cada(13000, () => {
    if (piden.length >= 3 || el.querySelector('.dk-velo')) return
    const i = ++n
    const p = { id: i, mesa: mesa(i * 3), mesero: ms[i % ms.length], total: [749, 425, 1540, 880][i % 4], hace: 0, voy: false }
    piden.push(p)
    pintar()
    avisar(`${p.mesa} pide la cuenta con tarjeta`)
  })
  pintar()
  return { destruir: () => t.limpia() }
}

// ───────────────────────── El corte de propinas ─────────────────────────

export function propinas(el, { negocio, nicho, op, avisar }) {
  const cuentas = cuentasDeMuestra(op, nicho)
  const L = palabras(nicho)
  const rol = (id) => puestos(nicho, [id]).find((r) => r.id === id)?.nombre || id
  const pr = op.reglas.propina
  let elegido = null
  let cerrado = false

  function pintar() {
    const r = cortePropinas(op, cuentas)
    if (!elegido) elegido = r.porRevisar[0] || r.meseros[0]?.mesero
    const m = r.meseros.find((x) => x.mesero === elegido)
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · propinas del turno</p><p class="dk-barra-s">${cuentas.length} cuentas cerradas · cada quien aporta ${pr.aporta} % de su venta al fondo</p></div>
        ${cerrado ? '<span class="dk-chip dk-chip--ok">Cerrado</span>' : `<button class="dk-btn dk-btn--chico dk-btn--pri" data-cerrar-corte>Cerrar propinas</button>`}</header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)">
        <section data-rueda>
          <p class="dk-sub">Quienes atendieron</p>
          <div class="dk-lista dk-mt">${r.meseros
            .map(
              (x) => `<button class="dk-fila" data-quien="${esc(x.mesero)}" style="${x.mesero === elegido ? 'background:var(--dk-acento-f)' : ''}">${avatar(x.mesero)}
                <div class="dk-crece"><p class="dk-fila-t">${esc(x.mesero)}</p><p class="dk-fila-s">${x.mesas} ${x.mesas === 1 ? L.una : L.unas} · vendió ${dinero(x.venta)}${x.sin.length ? ` · ${x.sin.length} sin propina` : ''}</p></div>
                ${r.porRevisar.includes(x.mesero) ? '<span class="dk-chip dk-chip--alerta">Revisar</span>' : ''}
                <span style="text-align:right"><span class="dk-fuerte dk-num" style="display:block">${dinero(x.neto)}</span><span class="dk-nota">se lleva</span></span>
              </button>`,
            )
            .join('')}</div>
          <p class="dk-sub dk-mt-g">El fondo de hoy · ${dinero(r.fondo)}</p>
          <div class="dk-lista dk-mt">${r.reparto.map((x) => `<div class="dk-fila">${avatar(x.quien)}<div class="dk-crece"><p class="dk-fila-t">${esc(x.quien)}</p><p class="dk-fila-s">${esc(rol(x.rol))}</p></div><span class="dk-fuerte dk-num">${dinero(x.toca)}</span></div>`).join('') || '<p class="dk-nota" style="padding:14px">Hoy no hay a quién repartirle el fondo.</p>'}</div>
        </section>
        <aside data-rueda>
          ${
            m
              ? `<div class="dk-entre"><span class="dk-titulo">${esc(m.mesero)}</span>${r.porRevisar.includes(m.mesero) ? '<span class="dk-chip dk-chip--alerta">Le pasa más que al resto</span>' : ''}</div>
                <div class="dk-rejilla dk-rejilla--3 dk-mt">
                  <div class="dk-cifra" style="background:none"><p class="dk-cifra-n dk-num">${dinero(m.propinas)}</p><p class="dk-cifra-e">Recibió de propina</p></div>
                  <div class="dk-cifra"><p class="dk-cifra-n dk-num">${dinero(m.aporte)}</p><p class="dk-cifra-e">Aporta al fondo</p></div>
                  <div class="dk-cifra"><p class="dk-cifra-n dk-num">${dinero(m.neto)}</p><p class="dk-cifra-e">Se lleva</p></div>
                </div>
                <p class="dk-nota dk-mt">Aporta ${pr.aporta} % de ${dinero(m.base)}${m.base < m.venta ? `, no de los ${dinero(m.venta)} que vendió: se le descuentan ${L.las} ${L.unas} sin propina con motivo.` : ', lo que vendió.'}</p>
                <p class="dk-sub dk-mt-g">${L.Unas} sin propina</p>
                ${
                  m.sin.length
                    ? `<div class="dk-lista dk-mt">${cuentas
                        .filter((c) => c.mesero === m.mesero && !(c.propina > 0))
                        .map(
                          (c) => `<div class="dk-fila" style="flex-wrap:wrap"><div class="dk-crece"><p class="dk-fila-t">${esc(c.mesa)} · ${dinero(c.total)}</p><p class="dk-fila-s">${c.motivo ? esc(c.motivo) : 'No puso motivo: sí cuenta'}</p></div>
                            ${c.motivo ? `<button class="dk-btn dk-btn--chico ${c.rechazada ? '' : 'dk-btn--oscuro'}" data-acepta="${esc(c.id)}">Vale</button><button class="dk-btn dk-btn--chico ${c.rechazada ? 'dk-btn--oscuro' : ''}" data-rechaza="${esc(c.id)}">No vale</button>` : '<span class="dk-chip">Se le cobra</span>'}</div>`,
                        )
                        .join('')}</div><p class="dk-nota dk-mt">Si un motivo no vale, ${L.esa} ${L.una} vuelve a contar y el aporte se recalcula.</p>`
                    : `<div class="dk-tarjeta dk-mt"><p class="dk-nota">Tod${L.o}s sus ${L.unas} dejaron propina.</p></div>`
                }`
              : ''
          }
        </aside>
      </div>`
  }

  toca(el, '[data-quien]', (b) => {
    elegido = b.dataset.quien
    pintar()
  })
  const pon = (id, rechazada) => {
    const c = cuentas.find((x) => x.id === id)
    if (!c || cerrado) return
    c.rechazada = rechazada
    pintar()
    avisar(rechazada ? `${c.mesa}: el motivo no vale, vuelve a contar para ${c.mesero}` : `${c.mesa}: motivo aceptado, no se le cobra a ${c.mesero}`)
  }
  toca(el, '[data-acepta]', (b) => pon(b.dataset.acepta, false))
  toca(el, '[data-rechaza]', (b) => pon(b.dataset.rechaza, true))
  toca(el, '[data-cerrar-corte]', () => {
    cerrado = true
    pintar()
    avisar('Propinas cerradas. Cada quien ve lo suyo en su celular.')
  })
  pintar()
  return { destruir() {} }
}

// ───────────────────────── El cierre repartido ─────────────────────────

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const numDia = (d = new Date()) => Math.floor(d.getTime() / 86400000)

export function cierre(el, { negocio, nicho, op, avisar }) {
  const t = relojes()
  const yo = meseros(op)[0]
  const dia = numDia()
  let tareas = repartoCierre(op, null, dia).map((x, i) => ({ ...x, id: i, hecha: x.quien !== yo && i % 3 === 0 ? hora(new Date(Date.now() - (i + 2) * 240000)) : '' }))
  const manana = repartoCierre(op, null, dia + 1).filter((x) => x.quien === yo)
  const ocupadas = 2
  let floja = horaFloja(op, ocupadas, dia)
  const L = palabras(nicho)

  function pintar() {
    const mias = tareas.filter((x) => x.quien === yo)
    const otras = tareas.filter((x) => x.quien !== yo)
    const hechas = tareas.filter((x) => x.hecha).length
    const gente = [...new Set(otras.map((x) => x.quien))]
    const todo = hechas === tareas.length
    const loMio = mias.every((x) => x.hecha)
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(yo)} · cierre del ${DIAS[new Date().getDay()]}</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        <div class="dk-tarjeta"><div class="dk-entre"><span class="dk-fuerte">${todo ? 'Cierre completo' : `${hechas} de ${tareas.length} hechas`}</span><span class="dk-chip ${todo ? 'dk-chip--ok' : ''}">${todo ? `A las ${hora()}` : 'En curso'}</span></div><div class="dk-avance dk-mt" style="--p:${Math.round((hechas / tareas.length) * 100)}%"><i></i></div>
          ${todo ? '<p class="dk-nota dk-mt">Todos terminaron lo suyo. Ya pueden irse.</p>' : loMio ? `<p class="dk-nota dk-mt">Lo suyo ya quedó. Faltan ${esc(gente.filter((g) => otras.some((x) => x.quien === g && !x.hecha)).join(' y '))}.</p>` : ''}</div>
        ${
          floja
            ? `<div class="dk-tarjeta dk-tarjeta--acento dk-mt dk-aparece"><p class="dk-nota">Hay ${ocupadas} de ${op.mesas.length} ${L.unas} ocupad${L.o}s. Buen momento para:</p><p class="dk-fuerte dk-mt">${esc(floja)}</p><button class="dk-btn dk-btn--bloque dk-mt" data-floja>La tomo</button></div>`
            : ''
        }
        <p class="dk-sub dk-mt-g">Hoy le toca a usted</p>
        <div class="dk-lista dk-mt">${
          mias
            .map(
              (x) => `<div class="dk-fila ${x.hecha ? 'pi-hecha' : ''}"><button class="pi-palomita ${x.hecha ? 'es-ok' : ''}" data-hecha="${x.id}" aria-label="${x.hecha ? 'Desmarcar' : 'Marcar hecha'}: ${esc(x.tarea)}">${x.hecha ? '✓' : ''}</button>
                <div class="dk-crece" data-hecha="${x.id}"><p class="dk-fila-t" style="white-space:normal">${esc(x.tarea)}</p>${x.hecha ? `<p class="dk-fila-s">Hecha a las ${esc(x.hecha)}</p>` : x.suple ? '<p class="dk-fila-s">Hoy la cubre usted, faltó quien la hace</p>' : ''}</div>
                ${x.hecha ? '' : `<button class="pi-enlace" style="width:auto;margin:0" data-cambia="${x.id}">Cambiar</button>`}</div>`,
            )
            .join('') || '<p class="dk-nota" style="padding:14px">Hoy no le toca nada del cierre.</p>'
        }</div>
        <p class="dk-sub dk-mt-g">Los demás</p>
        <div class="dk-lista dk-mt">${gente
          .map((g) => {
            const su = otras.filter((x) => x.quien === g)
            const ok = su.filter((x) => x.hecha).length
            return `<div class="dk-fila">${avatar(g)}<div class="dk-crece"><p class="dk-fila-t">${esc(g)}</p><p class="dk-fila-s" style="white-space:normal">${esc(su.map((x) => x.tarea).join(' · '))}</p></div><span class="dk-chip ${ok === su.length ? 'dk-chip--ok' : ''}">${ok} de ${su.length}</span></div>`
          })
          .join('')}</div>
        ${manana.length ? `<p class="dk-nota dk-mt" style="text-align:center">Mañana le toca: ${esc(manana.map((x) => x.tarea.toLowerCase()).join(' y '))}.</p>` : ''}
      </div>`
  }

  toca(el, '[data-hecha]', (b) => {
    const x = tareas.find((y) => y.id === +b.dataset.hecha)
    if (!x) return
    x.hecha = x.hecha ? '' : hora()
    pintar()
  })
  toca(el, '[data-floja]', () => {
    tareas = [...tareas, { id: tareas.length, tarea: floja, rol: 'mesero', quien: yo, hecha: '' }]
    floja = null
    pintar()
    avisar('Anotada a su nombre. El encargado ya lo ve.')
  })
  toca(el, '[data-cambia]', (b) => {
    const x = tareas.find((y) => y.id === +b.dataset.cambia)
    if (!x) return
    const otros = meseros(op).filter((n) => n !== yo)
    const h = hoja(
      el,
      `<p class="dk-titulo">¿Con quién la cambia?</p><p class="dk-nota" style="margin-top:2px">${esc(x.tarea)}. El cambio vale cuando la otra persona acepta.</p>
       <div class="dk-lista dk-mt-g">${otros.map((n) => `<button class="dk-fila" data-con="${esc(n)}">${avatar(n)}<div class="dk-crece"><p class="dk-fila-t">${esc(n)}</p></div><span class="dk-nota">Pedirle</span></button>`).join('') || '<p class="dk-nota" style="padding:14px">Hoy no hay con quién cambiarla.</p>'}</div>
       <button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cancelar</button>`,
    )
    h.el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-con]')
      if (!c) return
      const con = c.dataset.con
      h.cerrar()
      avisar(`Se le pidió a ${con}`)
      t.en(2400, () => {
        // se cambia por la primera tarea pendiente de esa persona
        const suya = tareas.find((y) => y.quien === con && !y.hecha)
        x.quien = con
        if (suya) suya.quien = yo
        pintar()
        avisar(suya ? `${con} aceptó: a usted le toca ahora «${suya.tarea.toLowerCase()}»` : `${con} aceptó y la toma`)
      })
    })
  })
  // los demás van terminando lo suyo
  t.cada(6500, () => {
    const x = tareas.find((y) => y.quien !== yo && !y.hecha)
    if (!x || el.querySelector('.dk-velo')) return
    x.hecha = hora()
    pintar()
  })
  pintar()
  return { destruir: () => t.limpia() }
}

// ───────────────────────── Reconocimientos del mes ─────────────────────────

export function reconocimientos(el, { negocio, nicho, op }) {
  const ms = meseros(op)
  const L = palabras(nicho)
  const gente = op.equipo.filter((p) => p.rol !== 'encargado').map((p) => p.nombre)
  // un mes de muestra: casi todos llegan a tiempo, uno se retrasa seguido
  const entradas = gente.flatMap((quien, i) => Array.from({ length: 20 }, (_, d) => ({ quien, tarde: (d * 7 + i * 3) % [23, 6, 11, 9, 15][i % 5] === 0 ? 10 : 0 })))
  const apoyos = ms.flatMap((quien, i) => Array.from({ length: [6, 9, 4, 7][i % 4] }, () => ({ quien })))
  const ventas = ms.map((quien, i) => ({ quien, total: [48200, 41750, 36900, 44100][i % 4] }))
  const r = reconocimientosDe(op, { entradas, apoyos, ventas })
  const hoy = new Date()
  const faltan = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() - hoy.getDate()
  const DICE = { puntualidad: 'Quien más días llegó a tiempo', apoyo: `Quien más ayudó en ${L.unas} que no eran suy${L.o}s`, venta: 'La venta más alta del mes' }

  el.innerHTML = `
    <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">Reconocimientos · ${faltan === 0 ? 'el mes cierra hoy' : `faltan ${faltan} ${faltan === 1 ? 'día' : 'días'} para cerrar el mes`}</p></div></header>
    <div class="dk-cuerpo" data-rueda>
      ${
        r
          .map(
            (x, k) => `<div class="dk-tarjeta ${k ? 'dk-mt' : ''}">
              <p class="dk-sub">${esc(x.nombre)}</p>
              <p class="dk-nota" style="margin-top:4px">${esc(DICE[x.id])}</p>
              ${
                x.tabla.length
                  ? `<div class="dk-fila-h dk-mt" style="display:flex;align-items:center;gap:12px">${avatar(x.gana)}<div class="dk-crece"><p class="dk-titulo">${esc(x.gana)}</p><p class="dk-nota">${esc(x.tabla[0].texto)}</p></div><span class="dk-chip dk-chip--acento">Va ganando</span></div>
                     ${x.tabla
                       .slice(1, 3)
                       .map((f, i) => `<div class="pi-turno"><span class="pi-turno-e">${i + 2}. ${esc(f.quien)}</span><span class="dk-nota">${esc(f.texto)}</span></div>`)
                       .join('')}`
                  : '<p class="dk-nota dk-mt">Todavía no hay datos de este mes.</p>'
              }
            </div>`,
          )
          .join('') || `<div class="dk-tarjeta"><p class="dk-fuerte">No hay reconocimientos activos</p><p class="dk-nota">Se encienden en las reglas del negocio.</p></div>`
      }
      <p class="dk-nota dk-mt" style="text-align:center">La cuenta se lleva sola, con lo que el equipo ya registra. El premio lo decide usted.</p>
    </div>`
  return { destruir() {} }
}
