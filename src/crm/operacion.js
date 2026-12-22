import { store } from '../data/store.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { confirmar, aviso } from '../app/capas.js'
import { esc } from '../app/util.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { operacionDe, paraGuardar, plantilla, llenarMesas, leerCarta, conRol, ROLES, FORMAS } from '../operacion/plantilla.js'
import { mapa, colorDe } from '../operacion/mapa.js'
import { marco } from './marco.js'
import { cab } from './vistas.js'
import { emblemaGiro } from './emblemas.js'
import { ico } from './iconos.js'
import { conPropina, palabras, puestos } from '../operacion/palabras.js'

// #/crm/prospecto/:id/operacion — la operación de un negocio: sus mesas en el mapa, su equipo,
// su carta y sus reglas. Lo que se configura aquí es lo que enseñan las demos de ese negocio
// (y con lo que después arranca su sistema). Está pensada para llenarse en uno o dos minutos:
// cada paso tiene un atajo y todo lo demás ya trae un valor.
//
// La pantalla vive en el marco del CRM pero lleva su propio estado y guarda sola. No se repinta
// cuando cambia el almacén, para que escribir o arrastrar no se interrumpa.

const PASOS = [
  ['mesas', 'Mesas'],
  ['equipo', 'Equipo'],
  ['carta', 'Carta'],
  ['reglas', 'Reglas'],
]
const NOMBRE_FORMA = { cuadrada: 'Cuadrada', redonda: 'Redonda', larga: 'Larga' }
const lista = (texto) =>
  String(texto || '')
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
const entero = (v, min, max, def = min) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def
}

export function vistaOperacion({ id, consulta }) {
  const pros = store.uno('prospectos', id)
  if (!pros) return void ir('/crm/prospectos')
  const nicho = nichoPorId(pros.nicho)
  const comida = nicho?.familia === 'comida'
  const L = palabras(nicho)
  // un platillo se mide en minutos y un tinte, en horas
  const [maxMin, pasoMin] = comida ? [120, 1] : [600, 5]
  const losPuestos = () => puestos(nicho, op.equipo.map((p) => p.rol))
  const suNombre = pros.negocio || 'este negocio'
  let app = null

  let op = operacionDe(pros, nicho)
  let paso = PASOS.some(([k]) => k === consulta.t) ? consulta.t : 'mesas'
  let elegida = null
  let pincel = null // el mesero que se está repartiendo: cada mesa que se toca queda a su nombre
  let abierto = null // el renglón de la carta que enseña sus detalles
  let mp = null
  let guardado = op.propia ? 'guardado' : 'plantilla'
  let reloj = null

  // ── Guardar: solo, poco después del último cambio ──
  function guarda() {
    guardado = 'guardando'
    marca()
    clearTimeout(reloj)
    reloj = setTimeout(ahora, 350)
  }
  function ahora() {
    clearTimeout(reloj)
    reloj = null
    op.propia = true
    store.guardar('prospectos', { id, operacion: paraGuardar(op) })
    guardado = 'guardado'
    marca()
  }
  function marca() {
    const e = app?.querySelector('[data-estado]')
    if (!e) return
    // sin cambios no hay a qué volver
    app.querySelector('.crm-peligro').hidden = !op.propia
    e.className = `a-chip op-estado ${guardado === 'guardado' ? 'a-chip--ok' : guardado === 'guardando' ? 'a-chip--azul' : 'a-chip--mudo'}`
    e.textContent = guardado === 'guardando' ? 'Guardando…' : guardado === 'guardado' ? 'Guardado' : `Plantilla de ${nicho?.nombre?.toLowerCase() || 'su giro'}`
  }
  /** Los números de las pestañas: cuánto lleva cada paso. */
  function cuentaPasos() {
    const n = { mesas: op.mesas.length, equipo: op.equipo.length, carta: op.carta.length }
    app.querySelectorAll('[data-lleva]').forEach((e) => (e.textContent = n[e.dataset.lleva]))
  }

  const meseros = () => conRol(op, 'mesero')
  const pintaMesa = (m) => ({ color: colorDe(op, m.mesero), sub: m.sillas ? `${m.sillas} sillas` : '', clase: pincel && m.mesero !== pincel ? 'es-ajena' : '' })
  const laMesa = () => op.mesas.find((m) => m.id === elegida) || null
  const idNuevo = () => {
    let n = op.mesas.length + 1
    while (op.mesas.some((m) => m.id === `m${n}`)) n++
    return `m${n}`
  }
  const nombreNuevo = () => {
    let n = op.mesas.length + 1
    while (op.mesas.some((m) => m.nombre === String(n))) n++
    return String(n)
  }

  // ───────────────────────── Mesas ─────────────────────────

  const deQuien = (n) => op.mesas.filter((m) => m.mesero === n).length
  const inicial = (n) => esc((n || '?').trim().charAt(0).toUpperCase())
  const persona = (n, attr, si, cuantas = '') => `<button type="button" class="op-persona" ${attr}="${esc(n)}" aria-pressed="${si}"><i style="background:${colorDe(op, n)}">${inicial(n)}</i><span>${esc(n)}</span>${cuantas === '' ? '' : `<small>${cuantas}</small>`}</button>`

  function fichaMesa() {
    const m = laMesa()
    if (!m)
      return `<div class="a-tarjeta op-ficha">
        <div>
          <h2 class="op-ficha-t">¿Quién atiende cada ${L.una}?</h2>
          ${
            meseros().length
              ? `<p class="a-p" data-pincel-txt>${pincel ? `Toca en el mapa ${L.las} ${L.unas} de ${esc(pincel)}.` : `Elige a alguien y luego toca sus ${L.unas}.`}</p>
          <div class="op-gente">${meseros().map((n) => persona(n, 'data-pincel', pincel === n, deQuien(n))).join('')}</div>
          ${pincel ? '<button type="button" class="a-btn a-btn--ch" data-pincel="">Listo</button>' : ''}`
              : `<p class="a-p">Todavía no hay quien atienda, deberías agregarlos primero.</p><button type="button" class="a-btn a-btn--ch" data-paso="equipo" style="margin-top:12px">Ir a Equipo</button>`
          }
        </div>
        <p class="a-ayuda">Arrastra ${L.un} ${L.una} para mover${L.lo}. Tóca${L.lo} para cambiar su nombre, sus sillas o su forma.</p>
        <label class="a-campo"><span>Zonas, separadas con coma</span><input class="a-in" data-zonas value="${esc(op.zonas.join(', '))}" autocomplete="off" /></label>
      </div>`
    return `<div class="a-tarjeta op-ficha" data-ficha>
      <div class="op-ficha-cab"><h2 class="op-ficha-t">${L.Una} ${esc(m.nombre)}</h2><button type="button" class="op-x" data-suelta aria-label="Cerrar">${ico('cerrar')}</button></div>
      <div class="op-par">
        <label class="a-campo"><span>Nombre</span><input class="a-in" data-m="nombre" value="${esc(m.nombre)}" maxlength="12" autocomplete="off" /></label>
        <div class="a-campo"><span>Sillas</span><span class="op-cuenta"><button type="button" data-sillas="-1" aria-label="Una silla menos">−</button><output data-sillas-n>${m.sillas || 0}</output><button type="button" data-sillas="1" aria-label="Una silla más">+</button></span></div>
      </div>
      <div class="a-campo"><span>${L.Lo} atiende</span><div class="op-gente">${meseros().map((n) => persona(n, 'data-mesero', m.mesero === n)).join('')}<button type="button" class="op-persona" data-mesero="" aria-pressed="${!m.mesero}"><i></i><span>Nadie</span></button></div></div>
      <div class="a-campo"><span>Forma</span><div class="op-opc">${FORMAS.map((f) => `<button type="button" data-forma="${f}" aria-pressed="${(m.forma || 'cuadrada') === f}"><i class="op-forma op-forma--${f}"></i>${NOMBRE_FORMA[f]}</button>`).join('')}</div></div>
      ${op.zonas.length > 1 ? `<div class="a-campo"><span>Zona</span><div class="op-opc">${op.zonas.map((z) => `<button type="button" data-zona="${esc(z)}" aria-pressed="${m.zona === z}">${esc(z)}</button>`).join('')}</div></div>` : ''}
      <div class="op-pie"><button type="button" class="a-btn a-btn--ch" data-otra>Otr${L.o} igual</button><button type="button" class="a-btn a-btn--ch a-btn--fantasma op-quita" data-quitar-mesa>Quitar${L.lo}</button></div>
    </div>`
  }

  function pasoMesas() {
    return `
      <div class="op-dos">
        <div class="op-mapa">
          <div class="op-barra">
            <span class="op-cuenta op-cuenta--g"><button type="button" data-cuantas="-1" aria-label="${L.Un} menos">−</button><input type="number" inputmode="numeric" min="0" max="60" value="${op.mesas.length}" data-cuantas-n aria-label="Cuánt${L.o}s ${L.unas} tiene" /><button type="button" data-cuantas="1" aria-label="${L.Un} más">+</button></span>
            <b class="op-barra-t">${op.mesas.length === 1 ? L.una : L.unas}</b>
            <span class="op-barra-b"><button type="button" class="a-btn" data-acomodar>Acomodar${L.los}</button><button type="button" class="a-btn a-btn--pri" data-agregar-mesa>Agregar ${L.una}</button></span>
          </div>
          <div data-mapa></div>
        </div>
        <div data-lado>${fichaMesa()}</div>
      </div>`
  }

  function montaMapa() {
    mp?.destruir()
    mp = null
    const el = app.querySelector('[data-mapa]')
    if (!el) return
    mp = mapa(el, {
      op,
      editar: true,
      elegida,
      pinta: pintaMesa,
      alTocar: (mid) => {
        if (pincel) {
          op.mesas = op.mesas.map((m) => (m.id === mid ? { ...m, mesero: m.mesero === pincel ? '' : pincel } : m))
          mp.pon({ op })
          lado()
          return guarda()
        }
        elegida = elegida === mid ? null : mid
        mp.pon({ elegida })
        lado()
      },
      alMover: (mid, x, y) => {
        op.mesas = op.mesas.map((m) => (m.id === mid ? { ...m, x, y } : m))
        if (!pincel) elegida = mid
        mp.pon({ op, elegida })
        lado()
        guarda()
      },
    })
  }
  const lado = () => {
    const z = app.querySelector('[data-lado]')
    if (z) z.innerHTML = fichaMesa()
  }
  const cambiaMesa = (cambio, { repintaLado = true } = {}) => {
    op.mesas = op.mesas.map((m) => (m.id === elegida ? { ...m, ...cambio } : m))
    mp?.pon({ op })
    if (repintaLado) lado()
    guarda()
  }

  // ───────────────────────── Equipo ─────────────────────────

  function pasoEquipo() {
    return `
      <form class="op-agrega" data-form-equipo>
        <label class="a-campo"><span>Nombres, separados con coma</span><input class="a-in" name="nombres" placeholder="Lupita, Chuy, Mariana" autocomplete="off" /></label>
        <button type="submit" class="a-btn a-btn--pri">Agregar</button>
      </form>
      ${
        op.equipo.length
          ? `<div class="a-tarjeta op-lista">${op.equipo
              .map(
                (p, i) => `<div class="op-fila op-fila--gente" data-persona="${i}">
                  <i class="op-cara" ${p.rol === 'mesero' ? `style="background:${colorDe(op, p.nombre)}"` : ''}>${inicial(p.nombre)}</i>
                  <input class="a-in op-fila-n" data-p="nombre" value="${esc(p.nombre)}" maxlength="30" autocomplete="off" aria-label="Nombre" />
                  <div class="op-opc">${losPuestos().map((r) => `<button type="button" data-rol="${r.id}" aria-pressed="${p.rol === r.id}">${r.nombre}</button>`).join('')}</div>
                  <select class="a-in op-rol" data-rol-sel aria-label="Qué hace">${losPuestos().map((r) => `<option value="${r.id}" ${p.rol === r.id ? 'selected' : ''}>${r.nombre}</option>`).join('')}</select>
                  <button type="button" class="op-x" data-quitar-persona aria-label="Quitar a ${esc(p.nombre)}">${ico('cerrar')}</button>
                </div>`,
              )
              .join('')}</div>`
          : '<p class="a-p">Todavía no hay nadie en el equipo, escribe sus nombres arriba.</p>'
      }
      <p class="a-ayuda" style="margin-top:14px">Su puesto decide qué ve cada quien y cómo se reparten las propinas y el cierre.</p>`
  }

  // ───────────────────────── Carta ─────────────────────────

  const estaciones = () => op.estaciones
  function filaCarta(c, i) {
    const mas = abierto === i
    return `<div class="op-fila op-fila--plato" data-plato="${i}">
      <input class="a-in op-fila-n" data-c="nombre" value="${esc(c.nombre)}" maxlength="60" autocomplete="off" aria-label="Nombre" />
      <label class="op-precio"><span>$</span><input class="a-in" data-c="precio" type="number" inputmode="numeric" min="0" value="${c.precio || 0}" aria-label="Precio" /></label>
      ${estaciones().length > 1 ? `<div class="a-seg op-donde">${estaciones().map((e) => `<button type="button" data-estacion="${esc(e.id)}" aria-pressed="${c.estacion === e.id}">${esc(e.nombre)}</button>`).join('')}</div>` : ''}
      <span class="op-min" title="Minutos que tarda en salir"><span class="op-cuenta op-cuenta--ch"><button type="button" data-min="-${pasoMin}" aria-label="Menos minutos">−</button><input type="number" inputmode="numeric" min="${pasoMin}" max="${maxMin}" step="${pasoMin}" value="${c.minutos || 10}" data-c="minutos" aria-label="Minutos que tarda" /><button type="button" data-min="${pasoMin}" aria-label="Más minutos">+</button></span><small>min</small></span>
      <button type="button" class="a-btn a-btn--ch a-btn--fantasma op-lleva" data-detalle aria-expanded="${mas}">${mas ? 'Cerrar' : 'Qué lleva'}</button>
      <button type="button" class="op-x" data-quitar-plato aria-label="Quitar ${esc(c.nombre)}">${ico('cerrar')}</button>
      ${
        mas
          ? `<div class="op-mas">
              <label class="a-campo"><span>Sin esto no se puede preparar</span><input class="a-in" data-c="lleva" value="${esc((c.lleva || []).join(', '))}" placeholder="Ron, hielo" autocomplete="off" /></label>
              <label class="a-campo"><span>Adorno que puede faltar</span><input class="a-in" data-c="adorno" value="${esc((c.adorno || []).join(', '))}" placeholder="Pepino, hierbabuena" autocomplete="off" /></label>
              <label class="a-campo"><span>Categoría</span><input class="a-in" data-c="categoria" value="${esc(c.categoria || '')}" autocomplete="off" /></label>
            </div>`
          : ''
      }
    </div>`
  }
  function pasoCarta() {
    const cats = [...new Set(op.carta.map((c) => c.categoria || L.Carta))]
    return `
      <form class="a-tarjeta op-pega" data-form-carta>
        <label class="a-campo"><span>Pega ${comida ? 'su menú' : 'su lista de precios'}, un ${L.cosa} por renglón y su precio al final</span>
          <textarea class="a-in" name="texto" rows="4" placeholder="${comida ? 'Entradas&#10;Guacamole con totopos 95&#10;Queso fundido 110' : L.cosa === 'servicio' ? 'Servicios&#10;Consulta 300&#10;Paquete completo 850' : L.cosa === 'concepto' ? 'Lo que más piden&#10;Un día entre semana 650&#10;Fin de semana 900' : 'Lo que más sale&#10;Cinta métrica 85&#10;Juego de llaves 340'}" spellcheck="false"></textarea></label>
        <div class="op-pega-b"><button type="submit" class="a-btn a-btn--pri" value="reemplazar">${comida ? 'Usar esta carta' : 'Usar esta lista'}</button><button type="submit" class="a-btn" value="agregar">Agregar a la que hay</button></div>
        <p class="a-ayuda">${comida ? 'Los minutos y dónde se prepara salen solos, abajo se corrigen.' : 'Los minutos salen solos, abajo se corrigen.'}</p>
      </form>
      ${cats.map((cat) => `<h2 class="op-cat">${esc(cat)}</h2><div class="a-tarjeta op-lista">${op.carta.map((c, i) => ((c.categoria || L.Carta) === cat ? filaCarta(c, i) : '')).join('')}</div>`).join('')}`
  }

  // ───────────────────────── Reglas ─────────────────────────

  const cuenta = (clave, valor, sufijo, min, max) =>
    `<span class="op-min"><span class="op-cuenta"><button type="button" data-r="${clave}" data-d="-1" aria-label="Menos">−</button><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${valor}" data-rn="${clave}" aria-label="${sufijo}" /><button type="button" data-r="${clave}" data-d="1" aria-label="Más">+</button></span><small>${sufijo}</small></span>`
  const regla = (t, s, control, ancha = false) => `<div class="op-regla ${ancha ? 'op-regla--ancha' : ''}"><div><p class="op-regla-t">${t}</p><p class="op-regla-s">${s}</p></div><div class="op-regla-c">${control}</div></div>`
  const renglones = (L) => Math.min(10, Math.max(3, (L || []).length + 1))
  const apaga = (clave, si) => `<label class="a-sw"><input type="checkbox" data-rec="${clave}" ${si ? 'checked' : ''} /><i></i></label>`

  function pasoReglas() {
    const r = op.reglas
    const pr = r.propina
    return `
      <div class="op-dos op-dos--par">
        <div class="op-col">
          <section class="a-tarjeta">
            <h2 class="op-ficha-t">En el piso</h2>
            ${regla(`${L.Una} sin atención`, `Si nadie pasa en este tiempo, le avisa a quien ${L.lo} atiende y luego al encargado.`, cuenta('alertaMesa', r.alertaMesa, 'min', 3, 60))}
            ${regla('Quién trae la terminal', `A esa persona le llega el aviso cuando ${L.un} ${L.una} pide la cuenta con tarjeta.`, `<div class="a-seg"><button type="button" data-terminal="encargado" aria-pressed="${r.terminal !== 'mesero'}">Encargado</button><button type="button" data-terminal="mesero" aria-pressed="${r.terminal === 'mesero'}">${comida ? 'Mesero' : 'Quien atiende'}</button></div>`)}
          </section>
          ${!conPropina(nicho) ? '' : `<section class="a-tarjeta">
            <h2 class="op-ficha-t">Propinas</h2>
            ${regla('Propina sugerida', 'La que se le propone al cliente al cobrar.', cuenta('propina.sugerida', pr.sugerida, '%', 0, 30))}
            ${regla('Lo que aporta cada quien', `La parte de su venta que va al fondo de todos. ${L.Un} ${L.una} sin propina, con motivo, no cuenta.`, cuenta('propina.aporta', pr.aporta, '%', 0, 20))}
            ${!comida ? '' : regla('Cómo se reparte el fondo', 'Entre quienes no reciben propina directa. Si hoy falta alguien, su parte se va a los demás.', `<div class="op-fondo">${['cocina', 'barra', 'ayudante'].map((k) => `<div><span>${ROLES.find((x) => x.id === k).plural}</span>${cuenta(`propina.fondo.${k}`, pr.fondo[k] ?? 0, '%', 0, 100)}</div>`).join('')}</div>`, true)}
            <label class="a-campo" style="margin-top:14px"><span>Motivos válidos para «sin propina», uno por renglón</span><textarea class="a-in" data-motivos rows="${renglones(pr.motivos)}">${esc((pr.motivos || []).join('\n'))}</textarea></label>
          </section>`}
          <section class="a-tarjeta">
            <h2 class="op-ficha-t">Limpieza a fondo</h2>
            <label class="a-campo" style="margin-top:12px"><span>Para cuando hay poca gente, una por renglón</span><textarea class="a-in" data-fondo rows="${renglones(r.fondo)}">${esc((r.fondo || []).join('\n'))}</textarea></label>
          </section>
        </div>
        <div class="op-col">
          <section class="a-tarjeta">
            <h2 class="op-ficha-t">El cierre</h2>
            <p class="a-p op-ficha-p">Cada tarea rota por día entre quienes tienen ese puesto, así se sabe desde antes a quién le toca.</p>
            <div class="op-lista">${(r.cierre || [])
              .map(
                (t, i) => `<div class="op-fila op-fila--tarea" data-tarea="${i}">
                  <input class="a-in op-fila-n" data-t="tarea" value="${esc(t.tarea)}" maxlength="80" autocomplete="off" aria-label="Tarea" />
                  <select class="a-in" data-t="rol" aria-label="A quién le toca">${losPuestos().filter((x) => x.id !== 'encargado').map((x) => `<option value="${x.id}" ${t.rol === x.id ? 'selected' : ''}>${x.plural}</option>`).join('')}</select>
                  <button type="button" class="op-x" data-quitar-tarea aria-label="Quitar esta tarea">${ico('cerrar')}</button>
                </div>`,
              )
              .join('')}</div>
            <button type="button" class="a-btn a-btn--ch" data-tarea-nueva style="margin-top:14px">Agregar tarea</button>
          </section>
          <section class="a-tarjeta">
            <h2 class="op-ficha-t">Reconocimientos del mes</h2>
            ${[
              ['puntualidad', 'Puntualidad', 'Quien más días llegó a tiempo.'],
              ['apoyo', 'Quien más apoya', `Quien más veces ayudó en ${L.un} ${L.una} que no era suy${L.o}.`],
              ['venta', 'Quien más vende', 'La venta más alta del mes.'],
            ]
              .map(([k, t, d]) => regla(t, d, apaga(k, r.reconocimientos?.[k])))
              .join('')}
          </section>
        </div>
      </div>`
  }

  // ───────────────────────── La pantalla ─────────────────────────

  const elPaso = () => (paso === 'equipo' ? pasoEquipo() : paso === 'carta' ? pasoCarta() : paso === 'reglas' ? pasoReglas() : pasoMesas())
  function pintar(main) {
    main.innerHTML = `
      <p class="a-k crm-miga"><a class="a-enlace" href="#/crm/prospectos">Prospectos</a> / <a class="a-enlace" href="#/crm/prospecto/${esc(id)}">${esc(suNombre)}</a></p>
      ${cab({
        t: 'Su operación',
        extra: `<p class="hoy-lectura op-lectura">${comida ? 'Sus mesas, su gente y su carta' : 'Sus lugares, su gente y lo que vende'}. Lo que pongas aquí es lo que verá en sus demos.</p>`,
        emblema: emblemaGiro(nicho?.icono || 'general'),
        acc: `<a class="a-btn hoy-boton" href="#/demos?p=${esc(id)}">${ico('pagina')}Ver sus demos</a><span class="a-chip op-estado" data-estado></span>`,
      })}
      <div class="a-tabs" role="tablist">${PASOS.map(([k, t]) => `<button type="button" class="a-tab" role="tab" data-paso="${k}" aria-selected="${paso === k}">${k === 'mesas' ? L.Unas : k === 'carta' ? L.Carta : t}${k === 'reglas' ? '' : `<small class="op-lleva-n" data-lleva="${k}"></small>`}</button>`).join('')}</div>
      <div class="crm-cuerpo" data-cuerpo>${elPaso()}</div>
      <div class="crm-peligro"><button type="button" class="a-enlace a-mudo" data-plantilla>Volver a la plantilla del giro</button></div>`
    // los números van antes de que el marco mida las pestañas
    const n = { mesas: op.mesas.length, equipo: op.equipo.length, carta: op.carta.length }
    main.querySelectorAll('[data-lleva]').forEach((e) => (e.textContent = n[e.dataset.lleva]))
  }
  /** Con el contenido ya en pantalla: el estado y, en su paso, el mapa. */
  function monta(main) {
    app = main
    marca()
    if (paso === 'mesas') return montaMapa()
    mp?.destruir()
    mp = null
  }
  /** Repinta solo el cuerpo del paso, y devuelve el foco al campo que lo tenía. */
  function cuerpo() {
    const a = document.activeElement
    const fila = a && app.contains(a) ? a.closest('[data-plato],[data-persona],[data-tarea]') : null
    const tipo = fila ? ['plato', 'persona', 'tarea'].find((k) => k in fila.dataset) : null
    const campo = fila ? ['c', 'p', 't'].find((k) => k in a.dataset) : null
    const donde = tipo && campo ? `[data-${tipo}="${fila.dataset[tipo]}"] [data-${campo}="${a.dataset[campo]}"]` : null
    app.querySelector('[data-cuerpo]').innerHTML = elPaso()
    cuentaPasos()
    if (paso === 'mesas') montaMapa()
    if (donde) app.querySelector(donde)?.focus()
  }

  // ── Cambios en campos de texto: se guardan sin repintar, para no perder el cursor ──
  const escribe = (e) => {
    const t = e.target
    if (t.matches('[data-m="nombre"]')) return cambiaMesa({ nombre: t.value.trim() || '?' }, { repintaLado: false })
    if (t.matches('[data-zonas]')) {
      const z = lista(t.value)
      if (!z.length) return
      op.zonas = z
      op.mesas = op.mesas.map((m) => (z.includes(m.zona) ? m : { ...m, zona: z[0] }))
      mp?.pon({ op })
      return guarda()
    }
    const persona = t.closest('[data-persona]')
    if (persona && t.matches('[data-p="nombre"]')) {
      const i = +persona.dataset.persona
      const antes = op.equipo[i].nombre
      const nombre = t.value.trim()
      if (!nombre) return
      op.equipo = op.equipo.map((p, k) => (k === i ? { ...p, nombre } : p))
      op.mesas = op.mesas.map((m) => (m.mesero === antes ? { ...m, mesero: nombre } : m))
      return guarda()
    }
    const plato = t.closest('[data-plato]')
    if (plato && t.dataset.c) {
      const i = +plato.dataset.plato
      const k = t.dataset.c
      const v = k === 'precio' ? entero(t.value, 0, 999999, 0) : k === 'minutos' ? entero(t.value, 1, maxMin, 10) : k === 'lleva' || k === 'adorno' ? lista(t.value) : t.value.trim()
      if (k === 'nombre' && !v) return
      op.carta = op.carta.map((c, x) => (x === i ? { ...c, [k]: v } : c))
      return guarda()
    }
    const tarea = t.closest('[data-tarea]')
    if (tarea && t.dataset.t) {
      const i = +tarea.dataset.tarea
      op.reglas.cierre = op.reglas.cierre.map((x, k) => (k === i ? { ...x, [t.dataset.t]: t.value } : x))
      return guarda()
    }
    if (t.matches('[data-motivos]')) {
      op.reglas.propina.motivos = lista(t.value)
      return guarda()
    }
    if (t.matches('[data-fondo]')) {
      op.reglas.fondo = lista(t.value)
      return guarda()
    }
    if (t.matches('[data-rn]')) return ponRegla(t.dataset.rn, entero(t.value, +t.min, +t.max, +t.min), false)
    if (t.matches('[data-rec]')) {
      op.reglas.reconocimientos = { ...op.reglas.reconocimientos, [t.dataset.rec]: t.checked }
      return guarda()
    }
  }
  function ponRegla(clave, valor, repinta = true) {
    const partes = clave.split('.')
    let o = op.reglas
    for (const p of partes.slice(0, -1)) o = o[p]
    o[partes.at(-1)] = valor
    if (repinta) {
      const c = app.querySelector(`[data-rn="${clave}"]`)
      if (c) c.value = valor
    }
    guarda()
  }
  /** Al salir del campo de cuántas mesas: se agregan o se quitan del final para llegar al número. */
  function ponCuantas(n) {
    n = entero(n, 0, 60, op.mesas.length)
    if (n === op.mesas.length) return
    if (n < op.mesas.length) {
      op.mesas = op.mesas.slice(0, n)
      if (!laMesa()) elegida = null
    } else {
      const ms = meseros()
      while (op.mesas.length < n) {
        const k = op.mesas.length
        op.mesas = [...op.mesas, { id: idNuevo(), nombre: nombreNuevo(), x: 10 + ((k * 13) % 80), y: 14 + ((Math.floor(k / 6) * 17 + (k % 2) * 6) % 74), sillas: 4, forma: 'cuadrada', zona: op.zonas[0], mesero: ms.length ? ms[k % ms.length] : '' }]
      }
    }
    cuerpo()
    guarda()
  }
  const cambio = (e) => {
    if (e.target.matches('[data-cuantas-n]')) return ponCuantas(e.target.value)
    if (e.target.matches('select[data-t]')) escribe(e)
    if (e.target.matches('[data-rol-sel]')) ponRol(+e.target.closest('[data-persona]').dataset.persona, e.target.value)
  }
  /** Cambia el puesto de alguien. Si deja de ser mesero, sus mesas quedan sin quien las atienda. */
  function ponRol(i, rol) {
    const p = op.equipo[i]
    op.equipo = op.equipo.map((x, k) => (k === i ? { ...x, rol } : x))
    if (rol !== 'mesero') op.mesas = op.mesas.map((m) => (m.mesero === p.nombre ? { ...m, mesero: '' } : m))
    cuerpo()
    guarda()
  }
  const envio = (e) => {
    e.preventDefault()
    if (e.target.matches('[data-form-equipo]')) {
      const nuevos = lista(e.target.nombres.value).filter((n) => !op.equipo.some((p) => p.nombre.toLowerCase() === n.toLowerCase()))
      if (!nuevos.length) return
      op.equipo = [...op.equipo, ...nuevos.map((nombre) => ({ nombre, rol: 'mesero' }))]
      cuerpo()
      guarda()
      app.querySelector('[data-form-equipo] input')?.focus()
    }
    if (e.target.matches('[data-form-carta]')) {
      const leida = leerCarta(e.target.texto.value, L.Carta)
      if (!leida.length) return void aviso('No encontré ningún renglón con precio, revisa el texto.')
      const estacionUnica = estaciones().length === 1 ? estaciones()[0].id : null
      const lista2 = leida.map((c) => (estacionUnica ? { ...c, estacion: estacionUnica } : c))
      op.carta = e.submitter?.value === 'agregar' ? [...op.carta, ...lista2] : lista2
      abierto = null
      cuerpo()
      guarda()
      aviso(`${leida.length} ${leida.length === 1 ? 'renglón leído' : 'renglones leídos'}.`, { tipo: 'ok' })
    }
  }

  const m = marco('prospectos', pintar, { despues: monta, quieto: true })
  app = m.main
  app.addEventListener('input', escribe)
  app.addEventListener('change', cambio)
  app.addEventListener('submit', envio)
  const q = [
    alTocar(app, '[data-paso]', (b) => {
      paso = b.dataset.paso
      elegida = null
      pincel = null
      abierto = null
      history.replaceState(null, '', `#/crm/prospecto/${id}/operacion?t=${paso}`)
      m.repinta({ tab: true })
    }),
    // mesas
    alTocar(app, '[data-pincel]', (b) => {
      pincel = b.dataset.pincel && b.dataset.pincel !== pincel ? b.dataset.pincel : null
      mp?.pon({ op })
      lado()
    }),
    alTocar(app, '[data-suelta]', () => {
      elegida = null
      mp?.pon({ elegida })
      lado()
    }),
    alTocar(app, '[data-cuantas]', (b) => ponCuantas(op.mesas.length + +b.dataset.cuantas)),
    alTocar(app, '[data-acomodar]', async () => {
      if (op.mesas.length && !(await confirmar({ titulo: `¿Acomodar las ${op.mesas.length} ${L.unas} de nuevo?`, texto: 'Se perderá el lugar que les diste en el mapa, sus nombres y quién ${L.los} atiende se quedan.', si: 'Acomodar' }))) return
      const base = llenarMesas(op.mesas.length, op.zonas, meseros())
      op.mesas = op.mesas.map((m, i) => ({ ...m, x: base[i].x, y: base[i].y }))
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-agregar-mesa]', () => {
      const ms = meseros()
      const nueva = { id: idNuevo(), nombre: nombreNuevo(), x: 50, y: 50, sillas: 4, forma: 'cuadrada', zona: op.zonas[0], mesero: ms[0] || '' }
      op.mesas = [...op.mesas, nueva]
      elegida = nueva.id
      pincel = null
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-otra]', () => {
      const m = laMesa()
      if (!m) return
      const nueva = { ...m, id: idNuevo(), nombre: nombreNuevo(), x: Math.min(95, m.x + 8), y: Math.min(93, m.y + 6) }
      op.mesas = [...op.mesas, nueva]
      elegida = nueva.id
      pincel = null
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-quitar-mesa]', () => {
      op.mesas = op.mesas.filter((m) => m.id !== elegida)
      elegida = null
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-sillas]', (b) => cambiaMesa({ sillas: entero((laMesa()?.sillas || 0) + +b.dataset.sillas, 1, 30, 4) })),
    alTocar(app, '[data-forma]', (b) => cambiaMesa({ forma: b.dataset.forma })),
    alTocar(app, '[data-zona]', (b) => cambiaMesa({ zona: b.dataset.zona })),
    alTocar(app, '[data-mesero]', (b) => cambiaMesa({ mesero: b.dataset.mesero })),
    // equipo
    alTocar(app, '[data-rol]', (b) => ponRol(+b.closest('[data-persona]').dataset.persona, b.dataset.rol)),
    alTocar(app, '[data-quitar-persona]', (b) => {
      const i = +b.closest('[data-persona]').dataset.persona
      const p = op.equipo[i]
      op.equipo = op.equipo.filter((_, k) => k !== i)
      op.mesas = op.mesas.map((m) => (m.mesero === p.nombre ? { ...m, mesero: '' } : m))
      cuerpo()
      guarda()
    }),
    // carta
    alTocar(app, '[data-estacion]', (b) => {
      const i = +b.closest('[data-plato]').dataset.plato
      op.carta = op.carta.map((c, k) => (k === i ? { ...c, estacion: b.dataset.estacion } : c))
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-min]', (b) => {
      const fila = b.closest('[data-plato]')
      const i = +fila.dataset.plato
      const v = entero((op.carta[i].minutos || 10) + +b.dataset.min, 1, maxMin, 10)
      op.carta = op.carta.map((c, k) => (k === i ? { ...c, minutos: v } : c))
      fila.querySelector('[data-c="minutos"]').value = v
      guarda()
    }),
    alTocar(app, '[data-detalle]', (b) => {
      const i = +b.closest('[data-plato]').dataset.plato
      abierto = abierto === i ? null : i
      cuerpo()
    }),
    alTocar(app, '[data-quitar-plato]', (b) => {
      const i = +b.closest('[data-plato]').dataset.plato
      op.carta = op.carta.filter((_, k) => k !== i)
      abierto = null
      cuerpo()
      guarda()
    }),
    // reglas
    alTocar(app, '[data-r]', (b) => {
      const c = app.querySelector(`[data-rn="${b.dataset.r}"]`)
      ponRegla(b.dataset.r, entero(+c.value + +b.dataset.d, +c.min, +c.max, +c.min))
    }),
    alTocar(app, '[data-terminal]', (b) => {
      op.reglas.terminal = b.dataset.terminal
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-tarea-nueva]', () => {
      op.reglas.cierre = [...(op.reglas.cierre || []), { tarea: 'Tarea nueva', rol: 'mesero' }]
      cuerpo()
      guarda()
      const campos = app.querySelectorAll('[data-t="tarea"]')
      campos[campos.length - 1]?.select()
    }),
    alTocar(app, '[data-quitar-tarea]', (b) => {
      const i = +b.closest('[data-tarea]').dataset.tarea
      op.reglas.cierre = op.reglas.cierre.filter((_, k) => k !== i)
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-plantilla]', async () => {
      if (!(await confirmar({ titulo: '¿Volver a la plantilla del giro?', texto: `Se borrará lo que configuraste para ${suNombre}: ${L.unas}, equipo, ${L.Carta.toLowerCase()} y reglas.`, si: 'Volver a la plantilla', peligro: true }))) return
      clearTimeout(reloj)
      reloj = null
      store.guardar('prospectos', { id, operacion: null })
      op = { ...plantilla(nicho), propia: false }
      elegida = null
      pincel = null
      abierto = null
      guardado = 'plantilla'
      m.repinta({ tab: true })
    }),
  ]

  return () => {
    if (reloj) ahora()
    app.removeEventListener('input', escribe)
    app.removeEventListener('change', cambio)
    app.removeEventListener('submit', envio)
    q.forEach((f) => f())
    mp?.destruir()
    m.cerrar()
  }
}
