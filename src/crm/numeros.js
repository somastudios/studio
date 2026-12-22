import { store } from '../data/store.js'
import { alTocar } from '../app/vista.js'
import { deDia, dia, dinero, esc, fecha, mayus, sumaDias, sumaMeses } from '../app/util.js'
import { MOTIVOS, ORIGENES } from '../data/esquema.js'
import { marco } from './marco.js'
import { cab, negocio, vacio } from './vistas.js'
import { vineta } from './vinetas.js'
import { abreAjuste } from './ajustes.js'
import { ico } from './iconos.js'

// Números: cómo va Soma. Primero una frase que los lee; luego las metas, el dinero por mes, hasta
// dónde llegan los negocios, por qué se quedan y de dónde salen. Todo se cuenta de lo que ya está
// anotado, nada se captura aparte.

const n1 = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
const nombreMes = (m) => fecha(`${m}-15`, 'mes').split(' ')[0]
const corto = (n) => (n >= 100000 ? `$${Math.round(n / 1000)} mil` : n >= 10000 ? `$${(n / 1000).toFixed(1).replace('.0', '')} mil` : dinero(n))
const lunes = () => dia(sumaDias(dia(), -((deDia(dia()).getDay() + 6) % 7)))

/** Lo que llevan contra sus metas. Las que están en cero no se cuentan. */
export function metas() {
  const m = store.ajuste('metas') || {}
  const visitas = store.lista('visitas', (v) => v.inicio && dia(v.inicio) >= lunes())
  const mes = dia().slice(0, 7)
  const L = [
    { id: 'visitas', t: 'Primeras visitas', cuando: 'esta semana', va: visitas.filter((v) => v.tipo !== 2).length, meta: Number(m.visitas) || 0, f: String },
    { id: 'segundas', t: 'Segundas visitas', cuando: 'esta semana', va: visitas.filter((v) => v.tipo === 2).length, meta: Number(m.segundas) || 0, f: String },
    { id: 'clientes', t: 'Clientes nuevos', cuando: 'este mes', va: nuevos(mes).length, meta: Number(m.clientes) || 0, f: String },
    { id: 'cobrado', t: 'Cobrado', cuando: 'este mes', va: cobrado(mes).total, meta: Number(m.cobrado) || 0, f: dinero },
  ]
  return L.filter((x) => x.meta > 0)
}

/** Las que ya son venta: a quien está a prueba todavía le falta decidir. */
const vendidas = () => store.lista('membresias', (m) => m.modalidad !== 'prueba')

/** Quién se volvió cliente en ese mes: cuenta su primera membresía. */
const nuevos = (mes) => {
  const primera = new Map()
  vendidas().forEach((m) => {
    const d = m.inicio || (m.creado || '').slice(0, 10)
    if (d && (!primera.has(m.prospecto_id) || d < primera.get(m.prospecto_id))) primera.set(m.prospecto_id, d)
  })
  return [...primera].filter(([, d]) => d.startsWith(mes)).map(([id]) => id)
}

const cobrado = (mes) => {
  const pagos = store.lista('pagos', (p) => p.estado === 'confirmado' && (p.fecha || '').startsWith(mes))
  return { mes, pagos, total: pagos.reduce((s, p) => s + (Number(p.monto) || 0), 0) }
}

/** Hasta dónde llegó cada negocio, por lo que de verdad pasó con él y no solo por su etapa de hoy. */
function camino() {
  const visto = new Set(store.lista('visitas').map((v) => v.prospecto_id))
  const conPropuesta = new Set(store.lista('propuestas', (q) => q.enviada || ['presentada', 'aceptada', 'rechazada'].includes(q.estado)).map((q) => q.prospecto_id))
  const paga = new Set(vendidas().map((m) => m.prospecto_id))
  const aPrueba = new Set(store.lista('membresias', (m) => m.modalidad === 'prueba').map((m) => m.prospecto_id))
  const orden = ['nuevo', 'visitado', 'demo', 'propuesta', 'cliente']
  const todos = store.lista('prospectos').map((p) => {
    const e = orden.indexOf(p.etapa || 'nuevo')
    if (aPrueba.has(p.id) && !paga.has(p.id)) return { p, llego: 3 }
    return { p, llego: Math.max(e, visto.has(p.id) ? 1 : 0, conPropuesta.has(p.id) ? 3 : 0, paga.has(p.id) ? 4 : 0) }
  })
  const cuantos = (k) => todos.filter((x) => x.llego >= k).length
  return { todos, pasos: [['Anotados', todos.length], ['Visitados', cuantos(1), 'de los anotados'], ['Con propuesta', cuantos(3), 'de los visitados'], ['Clientes', cuantos(4), 'de los que tuvieron propuesta']] }
}

/** Días entre la primera visita y el sí, en promedio. null si todavía no hay con qué. */
function tardan() {
  const L = store
    .lista('propuestas', (q) => q.estado === 'aceptada' && q.respondida)
    .map((q) => {
      const v = store.lista('visitas', (x) => x.prospecto_id === q.prospecto_id && x.inicio).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
      return v && (new Date(q.respondida) - new Date(v.inicio)) / 864e5
    })
    .filter((d) => d >= 0)
  return L.length ? Math.max(1, Math.round(L.reduce((s, d) => s + d, 0) / L.length)) : null
}

const cuenta = (lista, de, nombres) => {
  const c = new Map()
  lista.forEach((x) => c.set(de(x), [...(c.get(de(x)) || []), x]))
  return [...c].map(([id, l]) => ({ t: nombres.find((n) => n.id === id)?.nombre || 'Sin anotar', n: l.length, l })).sort((a, b) => b.n - a.n)
}

/** Lo que dicen los números, en una frase. */
function lee(meses, pasos) {
  const [antes, este] = meses.slice(-2)
  const v = metas().find((x) => x.id === 'visitas')
  if (este.total && antes.total) {
    const d = este.total - antes.total
    return `Este mes han cobrado ${dinero(este.total)}, ${d === 0 ? 'lo mismo' : `${dinero(Math.abs(d))} ${d > 0 ? 'más' : 'menos'}`} que en ${nombreMes(antes.mes)}.`
  }
  if (este.total) return `Este mes han cobrado ${dinero(este.total)}.`
  if (v) return v.va >= v.meta ? 'La meta de visitas de esta semana ya está cumplida.' : `Van ${n1(v.va, 'visita', 'visitas')} esta semana, ${v.meta - v.va === 1 ? 'falta una' : `faltan ${v.meta - v.va}`} para la meta.`
  return `Llevan ${n1(pasos[1][1], 'negocio visitado', 'negocios visitados')}.`
}

const barra = ({ t, d = '', n, de, color = '' }) => `<li class="num-b">
  <span class="num-b-t"><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span><span class="num-b-n a-num">${n}</span>
  <i class="num-b-riel ${color}" aria-hidden="true"><i style="--k:${de ? Math.max(n / de, n ? 0.02 : 0).toFixed(3) : 0}"></i></i>
</li>`

export function vistaNumeros() {
  let mes = dia().slice(0, 7)
  const detalle = (x) => {
    if (!x.pagos.length) return `En ${nombreMes(x.mes)} no se registró ningún pago.`
    const quien = cuenta(x.pagos, (p) => p.prospecto_id, []).map((q) => ({ id: q.l[0].prospecto_id, $: q.l.reduce((s, p) => s + (Number(p.monto) || 0), 0) })).sort((a, b) => b.$ - a.$)
    return `${mayus(nombreMes(x.mes))}: ${quien.slice(0, 3).map((q) => `${negocio(q.id)} ${dinero(q.$)}`).join(', ')}${quien.length > 3 ? ` y ${n1(quien.length - 3, 'más', 'más')}` : ''}.`
  }
  const m = marco('hoy', (main) => {
    const { todos, pasos } = camino()
    const miga = '<a class="a-enlace" href="#/crm">Hoy</a> / Cómo van'
    if (!todos.length) {
      main.innerHTML = `${cab({ k: miga, t: 'Números', emblema: vineta('numeros') })}${vacio('Todavía no hay números', 'Saldrán solos con lo que vayas anotando, empieza por un negocio.', '<a class="a-btn a-btn--pri" href="#/crm/prospectos">Ir a prospectos</a>')}`
      return
    }
    const meses = Array.from({ length: 6 }, (_, i) => cobrado(dia(sumaMeses(`${dia().slice(0, 7)}-01`, i - 5)).slice(0, 7)))
    const tope = Math.max(...meses.map((x) => x.total))
    const L = metas()
    const fuera = store.lista('prospectos', (p) => ['perdido', 'pausa'].includes(p.etapa))
    const razones = cuenta(fuera, (p) => p.motivo || '', MOTIVOS)
    const origenes = cuenta(todos, (x) => x.p.origen || '', ORIGENES)
    const [, vis, , cli] = pasos.map((x) => x[1])
    const dias = tardan()
    const elegido = meses.find((x) => x.mes === mes) || meses[5]
    main.innerHTML = `
      ${cab({ k: miga, t: 'Números', emblema: vineta('numeros'), extra: `<p class="hoy-lectura">${esc(lee(meses, pasos))}</p>` })}
      <div class="num-rejilla">
        <div class="num-col">
        <section class="a-tarjeta num-t" style="--o:1">
          <div class="num-cab"><h2 class="a-h2">Las metas</h2><button type="button" class="a-btn a-btn--ch" data-metas>Cambiarlas</button></div>
          ${
            L.length
              ? `<ul class="num-metas">${L.map((x) => {
                  const lista = x.va >= x.meta
                  return `<li class="num-meta ${lista ? 'es-lista' : ''}"><span class="num-b-t"><b>${x.t}</b><small>${mayus(x.cuando)}</small></span>
                  <span class="num-meta-n a-num">${lista ? ico('listo') : ''}${x.f(x.va)}<small> de ${x.f(x.meta)}</small></span>
                  <i class="num-b-riel" role="meter" aria-label="${x.t} ${x.cuando}" aria-valuemin="0" aria-valuemax="${x.meta}" aria-valuenow="${Math.min(x.va, x.meta)}"><i style="--k:${Math.min(1, x.va / x.meta).toFixed(3)}"></i></i></li>`
                }).join('')}</ul>`
              : '<p class="a-p">Todavía no hay metas, ponerlas ayuda a saber si la semana va bien.</p>'
          }
        </section>
        <section class="a-tarjeta num-t" style="--o:3">
          <div class="num-cab"><h2 class="a-h2">Hasta dónde llegan</h2></div>
          <ul class="num-bs">${pasos.map(([t, n, de], i) => barra({ t, n, de: todos.length, d: de && pasos[i - 1][1] ? `${Math.round((n / pasos[i - 1][1]) * 100)}% ${de}` : 'Desde el principio' })).join('')}</ul>
          <p class="num-nota">${vis >= 3 && cli ? `De cada 10 que visitan, ${Math.max(1, Math.round((cli / vis) * 10))} se ${Math.round((cli / vis) * 10) <= 1 ? 'vuelve cliente' : 'vuelven clientes'}.` : 'Con más visitas se podrá saber cuántos se vuelven clientes.'}${dias ? ` Entre la primera visita y el sí pasan ${n1(dias, 'día', 'días')}.` : ''}</p>
        </section>
        ${
          razones.length
            ? `<section class="a-tarjeta num-t" style="--o:5"><div class="num-cab"><h2 class="a-h2">Por qué se quedan</h2></div>
          <ul class="num-bs">${razones.map((r) => barra({ t: r.t, n: r.n, de: razones[0].n, d: r.l.slice(0, 2).map((p) => p.negocio).join(', ') + (r.l.length > 2 ? ` y ${r.l.length - 2} más` : ''), color: 'es-rojo' })).join('')}</ul></section>`
            : ''
        }
        </div>
        <div class="num-col">
        <section class="a-tarjeta num-t" style="--o:2">
          <div class="num-cab"><h2 class="a-h2">Cobrado por mes</h2><a class="a-btn a-btn--ch" href="#/crm/cobranza">Ver pagos</a></div>
          ${
            tope
              ? `<div class="num-meses" role="group" aria-label="Cobrado en los últimos seis meses">${meses.map((x) => `<button type="button" class="num-mes" data-mes="${x.mes}" aria-pressed="${x === elegido}" aria-label="${mayus(nombreMes(x.mes))}, ${dinero(x.total)}"><span class="num-mes-n a-num">${x.total ? corto(x.total) : '0'}</span><i style="--k:${(x.total / tope).toFixed(3)}"></i><span class="num-mes-t">${mayus(nombreMes(x.mes)).slice(0, 3)}</span></button>`).join('')}</div>
          <p class="num-nota" aria-live="polite">${esc(detalle(elegido))}</p>`
              : '<p class="a-p">Todavía no hay pagos, aparecerán aquí en cuanto registres el primero.</p>'
          }
        </section>
        <section class="a-tarjeta num-t" style="--o:4">
          <div class="num-cab"><h2 class="a-h2">De dónde salen</h2></div>
          <ul class="num-bs">${origenes.map((o) => { const c = o.l.filter((x) => x.llego >= 4).length; return barra({ t: o.t, n: o.n, de: origenes[0].n, d: c ? n1(c, 'ya es cliente', 'ya son clientes') : 'Ninguno es cliente todavía' }) }).join('')}</ul>
        </section>
        </div>
      </div>`
  })
  const q = [
    alTocar(m.main, '[data-mes]', (b) => {
      mes = b.dataset.mes
      m.main.querySelectorAll('[data-mes]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
      m.main.querySelector('.num-meses + .num-nota').textContent = detalle(cobrado(mes))
    }),
    alTocar(m.main, '[data-metas]', async () => {
      await abreAjuste('metas')
      m.repinta()
    }),
  ]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}
