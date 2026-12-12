import { esc, dinero, toca, hoja, relojes, hora } from '../kit.js'
import { cola as colaDe, trabajo, turno, diceTurno, estadoCarta, afectados } from '../../operacion/logica.js'
import { ordenesDeMuestra, insumosDe, meseros, mesaDe, deEstacion } from '../piso.js'

// Preparación. Las tres pantallas leen la operación del negocio (ctx.op): sus estaciones, los
// minutos de cada producto y qué insumos lleva. Las reglas están en src/operacion/logica.js.
//   cola     — tableta en cocina o en barra: cada pedido en orden de llegada, solo con lo que
//              le toca a esa estación y cuánto debe tardar. «Se echó a perder» lo repite sin
//              cobrarlo y lo anota como merma.
//   avisos   — teléfono de quien atiende: sus pedidos, cuántos van antes y cuánto falta; lo
//              listo, arriba.
//   agotados — tableta de cocina o barra: se toca «se acabó» y al lado se ve cómo queda
//              tachado en el celular de quien atiende.

export default {
  id: 'cocina',
  nombre: 'Preparación',
  vistas: {
    cola: { titulo: 'Así se ve lo que hay que preparar', dispositivo: 'tableta' },
    avisos: { titulo: 'Así sabe cuánto falta para su pedido', dispositivo: 'telefono' },
    agotados: { titulo: 'Así se avisa que algo se acabó', dispositivo: 'tableta' },
  },
  montar(el, ctx) {
    return ctx.vista === 'avisos' ? avisos(el, ctx) : ctx.vista === 'agotados' ? agotados(el, ctx) : cola(el, ctx)
  },
}

const MOTIVOS = ['Se cayó', 'Salió mal', 'Pedido equivocado', 'Lo devolvió la mesa']
const precioDe = (op, nombre) => op.carta.find((c) => c.nombre === nombre)?.precio || 0
const estDe = (op, nombre) => op.carta.find((c) => c.nombre === nombre)?.estacion || op.estaciones[0].id
const minDe = (op, nombre) => op.carta.find((c) => c.nombre === nombre)?.minutos || 10
const faltaAlgo = (o) => o.items.some((x) => !x.hecho)

/** Un pedido nuevo, para que la cola siga viva. */
function otro(op, nicho, n) {
  const mesa = op.mesas[(n * 5 + 1) % Math.max(1, op.mesas.length)] || { id: 'm1', nombre: '1' }
  const items = op.estaciones
    .map((e, k) => deEstacion(op, e.id)[(n * 3 + k) % Math.max(1, deEstacion(op, e.id).length)])
    .filter(Boolean)
    .map((c, k) => ({ nombre: c.nombre, cant: 1 + ((n + k) % 2) }))
  return { id: `n${n}`, folio: 300 + n, mesa: mesa.id, de: mesaDe(nicho, mesa), mesero: mesa.mesero || meseros(op)[n % meseros(op).length], min: 0, enviada: true, nota: '', items }
}

// ───────────────────────── La cola de una estación ─────────────────────────

function cola(el, { negocio, v, nicho, op, avisar }) {
  const t = relojes()
  let ordenes = ordenesDeMuestra(op, nicho, 5)
  let est = op.estaciones[0].id
  let listos = 23
  let nuevos = 0
  const merma = []
  const nombreEst = () => op.estaciones.find((e) => e.id === est)?.nombre || 'Preparación'

  function pintar() {
    const fila = colaDe(op, ordenes, est)
    const perdido = merma.reduce((s, x) => s + x.precio, 0)
    el.innerHTML = `
      <header class="dk-barra">
        <div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · ${esc(nombreEst().toLowerCase())}</p><p class="dk-barra-s">${fila.length} en cola · ${listos} listos hoy${merma.length ? ` · merma de hoy: ${merma.length}, ${dinero(perdido)}` : ''}</p></div>
        <span class="dk-chip dk-chip--ok">En vivo · ${hora()}</span>
      </header>
      ${op.estaciones.length > 1 ? `<nav class="dk-tabs" role="tablist">${op.estaciones.map((e) => `<button class="dk-tab" role="tab" aria-selected="${e.id === est}" data-est="${esc(e.id)}">${esc(e.nombre)} · ${colaDe(op, ordenes, e.id).length}</button>`).join('')}</nav>` : ''}
      <div class="dk-cols" style="grid-auto-columns:minmax(0,1fr)">
        ${
          fila
            .slice(0, 4)
            .map(({ orden: o, antes }) => {
              const its = o.items.map((x, k) => ({ ...x, k })).filter((x) => estDe(op, x.nombre) === est)
              const debe = trabajo(op, { items: its.map((x) => ({ ...x, hecho: false })) }, est)
              const tarde = o.min > debe + 2
              const falta = its.filter((x) => !x.hecho).length
              return `<section class="dk-col dk-aparece ${tarde ? 'pi-tarde' : ''}">
                <div class="dk-col-t"><span>${antes + 1}. ${esc(o.de)}</span><span class="dk-chip ${tarde ? 'dk-chip--mal' : o.min >= debe ? 'dk-chip--alerta' : ''}">${o.min} min</span></div>
                <div class="dk-col-c" data-rueda>
                  <p class="dk-nota">#${o.folio} · ${esc(o.mesero)} · debe salir en ${debe} min</p>
                  ${its
                    .map(
                      (x) => `<button class="dk-tarjeta co-item ${x.hecho ? 'es-ok' : ''}" data-item="${esc(o.id)}:${x.k}" style="margin:0;text-align:left;width:100%">
                        <span class="dk-fuerte">${x.hecho ? '✓ ' : ''}${x.cant} × ${esc(x.nombre)}</span>
                        <span class="dk-nota" style="display:block;margin-top:2px">${x.repite ? '<b class="pi-repite">Repetir · no se cobra</b>' : `${minDe(op, x.nombre)} min`}</span>
                      </button>`,
                    )
                    .join('')}
                  ${o.nota ? `<p class="dk-chip dk-chip--alerta">${esc(o.nota)}</p>` : ''}
                </div>
                <button class="dk-btn ${falta ? '' : 'dk-btn--pri'} dk-btn--bloque dk-mt" data-listo="${esc(o.id)}">${falta ? `Listo · ${its.length - falta} de ${its.length}` : 'Listo, avisar'}</button>
                <button class="pi-enlace" data-perdio="${esc(o.id)}">Se echó a perder</button>
              </section>`
            })
            .join('') || `<div class="dk-centro"><span class="dk-listo">✓</span><p class="dk-titulo dk-mt">Todo salió</p><p class="dk-nota">No hay ${esc(v.pedidos)} en espera en ${esc(nombreEst().toLowerCase())}.</p></div>`
        }
      </div>`
  }

  toca(el, '[data-est]', (b) => {
    est = b.dataset.est
    pintar()
  })
  toca(el, '[data-item]', (b) => {
    const [id, k] = b.dataset.item.split(':')
    const x = ordenes.find((o) => o.id === id)?.items[+k]
    if (!x) return
    x.hecho = !x.hecho
    pintar()
  })
  toca(el, '[data-listo]', (b) => {
    const o = ordenes.find((x) => x.id === b.dataset.listo)
    if (!o) return
    o.items.forEach((x) => estDe(op, x.nombre) === est && (x.hecho = true))
    if (!faltaAlgo(o)) {
      ordenes = ordenes.filter((x) => x !== o)
      listos++
      avisar(`Se avisó a ${o.mesero}: ${o.de} está completa`)
    } else avisar(`Se avisó a ${o.mesero}: ${o.de}, lo de ${nombreEst().toLowerCase()} está listo`)
    pintar()
  })
  // «Se echó a perder»: qué fue y por qué. Vuelve a la cola sin cobrarse y queda como merma.
  toca(el, '[data-perdio]', (b) => {
    const o = ordenes.find((x) => x.id === b.dataset.perdio)
    if (!o) return
    const its = o.items.map((x, k) => ({ ...x, k })).filter((x) => estDe(op, x.nombre) === est)
    let cual = its.length === 1 ? its[0].k : null
    const h = hoja(el, '')
    const dibuja = () => {
      h.el.innerHTML = `<p class="dk-titulo">¿Qué se echó a perder?</p><p class="dk-nota" style="margin-top:2px">${esc(o.de)} · se repite sin cobrarle a la mesa.</p>
        <div class="dk-lista dk-mt-g">${its.map((x) => `<button class="dk-fila" data-cual="${x.k}" style="${cual === x.k ? 'background:var(--dk-acento-f)' : ''}"><div class="dk-crece"><p class="dk-fila-t">${x.cant} × ${esc(x.nombre)}</p></div>${cual === x.k ? '<span class="dk-chip dk-chip--acento">Este</span>' : ''}</button>`).join('')}</div>
        <p class="dk-sub dk-mt-g">¿Por qué?</p>
        <div class="dk-rejilla dk-mt">${MOTIVOS.map((mo) => `<button class="dk-btn dk-btn--chico" data-motivo="${esc(mo)}" ${cual == null ? 'disabled' : ''}>${esc(mo)}</button>`).join('')}</div>
        <button class="dk-btn dk-btn--bloque dk-mt-g" data-cerrar>Cancelar</button>`
    }
    dibuja()
    h.el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-cual]')
      if (c) {
        cual = +c.dataset.cual
        return dibuja()
      }
      const mo = e.target.closest('[data-motivo]')
      if (!mo || cual == null) return
      const x = o.items[cual]
      x.hecho = false
      x.repite = true
      merma.push({ que: x.nombre, motivo: mo.dataset.motivo, precio: precioDe(op, x.nombre) })
      h.cerrar()
      pintar()
      avisar(`Anotado como merma: ${x.nombre}. Se repite sin cobrarlo.`)
    })
  })

  // el tiempo corre y cada tanto entra un pedido
  t.cada(5000, () => {
    ordenes.forEach((o) => o.min++)
    pintar()
  })
  t.cada(12000, () => {
    if (ordenes.length >= 6) return
    const o = otro(op, nicho, ++nuevos)
    ordenes.push(o)
    pintar()
    avisar(`Entró ${v.pedido} de ${o.de}`)
  })

  pintar()
  return { destruir: () => t.limpia() }
}

// ───────────────────────── Mis pedidos: cuánto falta ─────────────────────────

function avisos(el, { negocio, v, nicho, op, avisar }) {
  const t = relojes()
  const yo = meseros(op)[0]
  let ordenes = ordenesDeMuestra(op, nicho, 5)
  // para que haya qué mirar, tres de los pedidos en curso son de quien trae el teléfono
  ordenes.forEach((o, i) => (o.mesero = i === 1 || i === 3 || i === 4 ? yo : o.mesero === yo ? meseros(op)[1] || yo : o.mesero))
  const porEntregar = [{ id: 'e0', de: mesaDe(nicho, op.mesas[1 % op.mesas.length] || { nombre: '2' }), que: op.carta[1 % op.carta.length].nombre, min: 1, voy: false }]
  const entregados = [
    { de: mesaDe(nicho, op.mesas[4 % op.mesas.length] || { nombre: '5' }), que: op.carta[2 % op.carta.length].nombre, seg: 40 },
    { de: mesaDe(nicho, op.mesas[2 % op.mesas.length] || { nombre: '3' }), que: op.carta[5 % op.carta.length].nombre, seg: 55 },
  ]
  let nuevos = 0
  let paso = 0

  function pintar() {
    const mios = ordenes.filter((o) => o.mesero === yo && faltaAlgo(o))
    el.innerHTML = `
      <header class="dk-barra dk-barra--acento"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)}</p><p class="dk-barra-s">${esc(yo)} · sus ${esc(v.pedidos)}</p></div></header>
      <div class="dk-cuerpo" data-rueda>
        ${
          porEntregar.length
            ? `<p class="dk-sub">Ya puede entregar</p>${porEntregar
                .map(
                  (p) => `<div class="dk-tarjeta dk-tarjeta--acento dk-aparece dk-mt">
                    <div class="dk-entre"><span class="dk-titulo">${esc(p.de)}</span><span class="dk-chip dk-chip--acento">${p.min ? `hace ${p.min} min` : 'ahora'}</span></div>
                    <p class="dk-nota dk-mt">${esc(p.que)}${p.mas ? ' y lo demás' : ''}</p>
                    <div class="dk-rejilla dk-mt-g"><button class="dk-btn ${p.voy ? 'dk-btn--oscuro' : 'dk-btn--pri'}" data-voy="${esc(p.id)}">${p.voy ? 'En camino' : 'Voy'}</button><button class="dk-btn" data-entregue="${esc(p.id)}">Entregado</button></div>
                  </div>`,
                )
                .join('')}`
            : ''
        }
        <p class="dk-sub ${porEntregar.length ? 'dk-mt-g' : ''}">En preparación</p>
        ${
          mios
            .map((o) => {
              const tu = turno(op, ordenes, o.id)
              return `<div class="dk-tarjeta dk-mt">
                <div class="dk-entre"><span class="dk-fuerte">${esc(o.de)}</span><span class="dk-nota">la mandó hace ${o.min} min</span></div>
                ${tu.por.map((x) => `<div class="pi-turno"><span class="pi-turno-e">${esc(x.nombre)}</span><span class="pi-turno-t">${esc(diceTurno(x.antes, x.falta))}</span></div>`).join('')}
                <p class="dk-nota" style="margin-top:8px">${o.items.filter((x) => !x.hecho).map((x) => `${x.cant} × ${esc(x.nombre)}`).join(' · ')}</p>
              </div>`
            })
            .join('') || `<div class="dk-tarjeta dk-mt"><p class="dk-fuerte">No tiene nada en preparación</p><p class="dk-nota">Lo que mande aparecerá aquí, con su turno.</p></div>`
        }
        <p class="dk-sub dk-mt-g">Entregados hace poco</p>
        <div class="dk-lista dk-mt">
          ${entregados
            .slice(0, 3)
            .map((x) => `<div class="dk-fila"><span class="dk-chip dk-chip--ok">✓</span><div class="dk-crece"><p class="dk-fila-t">${esc(x.de)}</p><p class="dk-fila-s">${esc(x.que)}</p></div><span class="dk-nota dk-num">en ${x.seg} s</span></div>`)
            .join('')}
        </div>
        <p class="dk-nota dk-mt" style="text-align:center">Ya no hay que ir a preguntar: el turno se ve aquí.</p>
      </div>`
  }

  toca(el, '[data-voy]', (b) => {
    const p = porEntregar.find((x) => x.id === b.dataset.voy)
    if (p) p.voy = !p.voy
    pintar()
  })
  toca(el, '[data-entregue]', (b) => {
    const i = porEntregar.findIndex((x) => x.id === b.dataset.entregue)
    if (i < 0) return
    const [p] = porEntregar.splice(i, 1)
    entregados.unshift({ de: p.de, que: p.que, seg: 25 + ((p.que.length * 13) % 30) })
    avisar(`${p.de}: entregado`)
    pintar()
  })

  // La preparación avanza: cada tanto, una estación termina lo que tenía al frente.
  t.cada(4500, () => {
    ordenes.forEach((o) => o.min++)
    const e = op.estaciones[paso++ % op.estaciones.length]
    const frente = colaDe(op, ordenes, e.id)[0]?.orden
    if (frente && paso % 2 === 0) {
      frente.items.forEach((x) => estDe(op, x.nombre) === e.id && (x.hecho = true))
      if (!faltaAlgo(frente)) {
        ordenes = ordenes.filter((x) => x !== frente)
        if (frente.mesero === yo) {
          porEntregar.unshift({ id: frente.id, de: frente.de, que: frente.items[0].nombre, mas: frente.items.length > 1, min: 0, voy: false })
          avisar(`${frente.de}: listo para entregar`)
        }
      }
    }
    if (ordenes.length < 4) {
      const o = otro(op, nicho, ++nuevos)
      if (nuevos % 2) o.mesero = yo
      ordenes.push(o)
    }
    porEntregar.forEach((p) => p.min++)
    pintar()
  })

  pintar()
  return { destruir: () => t.limpia() }
}

// ───────────────────────── Agotados en vivo ─────────────────────────

function agotados(el, { negocio, nicho, op, avisar }) {
  const comida = nicho?.familia === 'comida'
  const yo = meseros(op)[0]
  const insumos = insumosDe(op).slice(0, 7)
  const ag = { productos: [], insumos: [], cambios: {} }
  let lado = insumos.length ? 'insumos' : 'productos'
  // una orden que todavía no se envía, con algo que depende del primer insumo: así, al
  // tocar «se acabó», se ve el aviso a quien la estaba tomando
  const delPrimero = insumos[0]?.lleva[0] || insumos[0]?.adorno[0] || op.carta[0].nombre
  const ordenes = [
    { id: 'p1', mesa: 'm4', de: mesaDe(nicho, op.mesas[3 % op.mesas.length] || { nombre: '4' }), mesero: yo, enviada: false, items: [{ nombre: delPrimero, cant: 2 }] },
    { id: 'p2', mesa: 'm7', de: mesaDe(nicho, op.mesas[6 % op.mesas.length] || { nombre: '7' }), mesero: meseros(op)[1] || yo, enviada: true, items: [{ nombre: op.carta[3 % op.carta.length].nombre, cant: 1 }] },
  ]
  // arranca con algo ya agotado, para que el efecto se vea sin tocar nada
  const yaNoHay = op.carta.find((c) => c.nombre !== delPrimero && !(c.lleva || []).length)?.nombre || op.carta[op.carta.length - 1].nombre
  ag.productos.push(yaNoHay)

  const esta = (lista, n) => lista.includes(n)
  function pintar() {
    const carta = estadoCarta(op, ag)
    const av = afectados(op, ag, ordenes)
    const cats = [...new Set(op.carta.map((c) => c.categoria))]
    const tachados = [...carta.values()].filter((x) => x.estado === 'agotado').length
    el.innerHTML = `
      <header class="dk-barra"><div class="dk-crece"><p class="dk-barra-t">${esc(negocio)} · lo que se acabó</p><p class="dk-barra-s">${comida ? 'Cocina y barra' : 'Quien prepara'} lo marca una vez y todos se enteran</p></div><span class="dk-chip ${tachados ? 'dk-chip--alerta' : 'dk-chip--ok'}">${tachados ? `${tachados} sin ofrecer` : 'Hay de todo'}</span></header>
      <div class="dk-dos" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)">
        <section data-rueda>
          <nav class="dk-tabs dk-tabs--dentro" role="tablist">
            ${insumos.length ? `<button class="dk-tab" role="tab" aria-selected="${lado === 'insumos'}" data-lado="insumos">Ingredientes</button>` : ''}
            <button class="dk-tab" role="tab" aria-selected="${lado === 'productos'}" data-lado="productos">${comida ? 'Platillos y bebidas' : 'Productos'}</button>
          </nav>
          <div class="dk-lista">
            ${
              lado === 'insumos'
                ? insumos
                    .map((i) => {
                      const no = esta(ag.insumos, i.nombre)
                      const deps = [...i.lleva, ...i.adorno]
                      return `<div class="dk-fila ${no ? 'pi-no' : ''}"><div class="dk-crece"><p class="dk-fila-t">${esc(i.nombre)}</p><p class="dk-fila-s">${deps.length === 1 ? `Lo lleva ${esc(deps[0])}` : `Lo llevan ${deps.length}: ${esc(deps.slice(0, 2).join(', '))}${deps.length > 2 ? '…' : ''}`}</p></div>
                        <button class="dk-btn dk-btn--chico" data-insumo="${esc(i.nombre)}">${no ? 'Ya hay' : 'Se acabó'}</button></div>`
                    })
                    .join('')
                : op.carta
                    .slice(0, 9)
                    .map((c) => {
                      const no = esta(ag.productos, c.nombre)
                      return `<div class="dk-fila ${no ? 'pi-no' : ''}"><div class="dk-crece"><p class="dk-fila-t">${esc(c.nombre)}</p><p class="dk-fila-s">${esc(c.categoria)}</p></div>
                        <button class="dk-btn dk-btn--chico" data-producto="${esc(c.nombre)}">${no ? 'Ya hay' : 'Se acabó'}</button></div>`
                    })
                    .join('')
            }
          </div>
          <p class="dk-nota dk-mt">${lado === 'insumos' ? 'Al acabarse un ingrediente se tacha todo lo que lo lleva. Si era un adorno, se avisa el cambio.' : 'Un toque y deja de ofrecerse. Otro toque cuando vuelva a haber.'}</p>
        </section>
        <aside class="pi-espejo" data-rueda>
          <p class="dk-sub">Así lo ve ${esc(yo)} en su celular</p>
          <div class="pi-tel">
            ${av.map((a) => `<div class="pi-aviso ${a.estado === 'cambia' ? 'pi-aviso--cambia' : ''}"><b>${esc(a.avisar === 'mesero' ? a.mesa : `${a.mesa}, ya en preparación`)}</b> pidió ${esc(a.producto)}. ${esc(a.estado === 'cambia' ? `${a.texto}: avísele antes de servir.` : `${a.texto}: ofrézcale otra cosa.`)}</div>`).join('')}
            ${cats
              .slice(0, 4)
              .map(
                (cat) => `<p class="pi-cat">${esc(cat)}</p>${op.carta
                  .filter((c) => c.categoria === cat)
                  .slice(0, 4)
                  .map((c) => {
                    const e = carta.get(c.nombre)
                    return `<div class="pi-plato ${e.estado === 'agotado' ? 'es-agotado' : ''}"><span class="pi-plato-n">${esc(c.nombre)}</span>${e.estado === 'agotado' ? `<span class="dk-chip dk-chip--mal">${esc(e.motivo)}</span>` : e.estado === 'cambia' ? `<span class="dk-chip dk-chip--alerta">${esc(e.aviso)}</span>` : `<span class="dk-nota dk-num">${dinero(c.precio)}</span>`}</div>`
                  })
                  .join('')}`,
              )
              .join('')}
          </div>
        </aside>
      </div>`
  }

  toca(el, '[data-lado]', (b) => {
    lado = b.dataset.lado
    pintar()
  })
  toca(el, '[data-producto]', (b) => {
    const n = b.dataset.producto
    if (esta(ag.productos, n)) ag.productos = ag.productos.filter((x) => x !== n)
    else ag.productos.push(n)
    pintar()
    avisar(esta(ag.productos, n) ? `${n}: tachado en todos los celulares` : `${n}: ya se puede ofrecer`)
  })
  toca(el, '[data-insumo]', (b) => {
    const n = b.dataset.insumo
    const i = insumos.find((x) => x.nombre === n)
    if (esta(ag.insumos, n)) {
      ag.insumos = ag.insumos.filter((x) => x !== n)
      delete ag.cambios[n]
      pintar()
      return avisar(`${n}: ya hay, todo vuelve a ofrecerse`)
    }
    const marca = (por) => {
      ag.insumos.push(n)
      if (por) ag.cambios[n] = por
      pintar()
      const tacha = i.lleva.length
      avisar(tacha ? `${n}: ${tacha === 1 ? 'se tachó 1' : `se tacharon ${tacha}`} en todos los celulares` : `${n}: los meseros ya saben del cambio`)
    }
    // Si es adorno de algo, se pregunta con qué se cambia: el mesero debe decírselo a la mesa.
    if (!i.adorno.length) return marca('')
    const otros = insumos.filter((x) => x.nombre !== n && !esta(ag.insumos, x.nombre)).slice(0, 3)
    const h = hoja(
      el,
      `<p class="dk-titulo">Se acabó: ${esc(n.toLowerCase())}</p><p class="dk-nota" style="margin-top:2px">Va de adorno en ${esc(i.adorno.slice(0, 2).join(' y '))}. ¿Con qué sale ahora?</p>
       <div class="dk-lista dk-mt-g"><button class="dk-fila" data-por=""><div class="dk-crece"><p class="dk-fila-t">Sale sin ${esc(n.toLowerCase())}</p></div></button>${otros.map((x) => `<button class="dk-fila" data-por="${esc(x.nombre)}"><div class="dk-crece"><p class="dk-fila-t">Con ${esc(x.nombre.toLowerCase())}</p></div></button>`).join('')}</div>
       <p class="dk-nota dk-mt">${esc(yo)} y los demás lo ven al instante, para avisarle a la mesa antes de servir.</p>
       <button class="dk-btn dk-btn--bloque dk-mt" data-cerrar>Cancelar</button>`,
    )
    h.el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-por]')
      if (!p) return
      h.cerrar()
      marca(p.dataset.por)
    })
  })

  pintar()
  return { destruir() {} }
}
