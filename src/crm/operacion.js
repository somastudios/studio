import { store } from '../data/store.js'
import { ir } from '../app/router.js'
import { abrirApp, alTocar } from '../app/vista.js'
import { confirmar, aviso } from '../app/capas.js'
import { esc } from '../app/util.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { operacionDe, paraGuardar, plantilla, llenarMesas, leerCarta, conRol, ROLES, FORMAS } from '../operacion/plantilla.js'
import { mapa, colorDe } from '../operacion/mapa.js'

// #/crm/prospecto/:id/operacion — la operación de un negocio: sus mesas en el mapa, su equipo,
// su carta y sus reglas. Lo que se configura aquí es lo que enseñan las demos de ese negocio
// (y con lo que después arranca su sistema). Está pensada para llenarse en uno o dos minutos:
// cada paso tiene un atajo y todo lo demás ya trae un valor.
//
// La pantalla lleva su propio estado y guarda sola. No se repinta cuando cambia el almacén,
// para que escribir o arrastrar no se interrumpa.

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
  const L = comida ? { una: 'mesa', unas: 'mesas', Una: 'Mesa', Unas: 'Mesas' } : { una: 'lugar', unas: 'lugares', Una: 'Lugar', Unas: 'Lugares' }
  const app = abrirApp({ tema: 'paper', titulo: `Operación · ${pros.negocio || 'Prospecto'}` })

  let op = operacionDe(pros, nicho)
  let paso = PASOS.some(([k]) => k === consulta.t) ? consulta.t : 'mesas'
  let elegida = null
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
    const e = app.querySelector('[data-estado]')
    if (e) e.textContent = guardado === 'guardando' ? 'Guardando…' : guardado === 'guardado' ? 'Guardado' : `Plantilla de ${nicho?.nombre?.toLowerCase() || 'su giro'}, sin cambios`
  }

  const meseros = () => conRol(op, 'mesero')
  const pintaMesa = (m) => ({ color: colorDe(op, m.mesero), sub: m.sillas ? `${m.sillas} sillas` : '' })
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

  function fichaMesa() {
    const m = laMesa()
    if (!m)
      return `<div class="op-ficha"><p class="a-fuerte">Toque una ${L.una} para cambiarla</p><p class="a-p">Arrástrela a su lugar. Al tocarla puede ponerle nombre, sillas, zona y quién la atiende.</p>
        <div class="op-leyenda">${meseros().map((n) => `<span><i style="background:${colorDe(op, n)}"></i>${esc(n)}</span>`).join('') || '<span>Todavía no hay quien atienda, agréguelos en Equipo.</span>'}</div></div>`
    return `<div class="op-ficha" data-ficha>
      <label class="a-campo"><span>Nombre</span><input class="a-in" data-m="nombre" value="${esc(m.nombre)}" maxlength="12" autocomplete="off" /></label>
      <div class="a-campo"><span>Sillas</span><div><span class="op-cuenta"><button type="button" data-sillas="-1" aria-label="Una silla menos">−</button><output data-sillas-n>${m.sillas || 0}</output><button type="button" data-sillas="1" aria-label="Una silla más">+</button></span></div></div>
      <div class="a-campo"><span>Forma</span><div class="op-opc">${FORMAS.map((f) => `<button type="button" data-forma="${f}" aria-pressed="${(m.forma || 'cuadrada') === f}">${NOMBRE_FORMA[f]}</button>`).join('')}</div></div>
      ${op.zonas.length > 1 ? `<div class="a-campo"><span>Zona</span><div class="op-opc">${op.zonas.map((z) => `<button type="button" data-zona="${esc(z)}" aria-pressed="${m.zona === z}">${esc(z)}</button>`).join('')}</div></div>` : ''}
      <div class="a-campo"><span>La atiende</span><div class="op-opc">${meseros()
        .map((n) => `<button type="button" data-mesero="${esc(n)}" aria-pressed="${m.mesero === n}">${esc(n)}</button>`)
        .join('')}<button type="button" data-mesero="" aria-pressed="${!m.mesero}">Sin asignar</button></div></div>
      <div class="a-entre"><button type="button" class="a-btn a-btn--ch" data-otra>Otra igual</button><button type="button" class="a-enlace a-mudo" data-quitar-mesa>Quitar esta ${L.una}</button></div>
    </div>`
  }

  function pasoMesas() {
    return `
      <div class="op-barra">
        <span class="a-p">¿Cuántas ${L.unas} tiene?</span>
        <span class="op-cuenta"><button type="button" data-cuantas="-1" aria-label="Una menos">−</button><input type="number" inputmode="numeric" min="0" max="60" value="${op.mesas.length}" data-cuantas-n aria-label="Cuántas ${L.unas}" /><button type="button" data-cuantas="1" aria-label="Una más">+</button></span>
        <button type="button" class="a-btn" data-acomodar>Acomodarlas solas</button>
        <span class="op-crece"></span>
        <button type="button" class="a-btn a-btn--pri" data-agregar-mesa>Agregar ${L.una}</button>
      </div>
      <div class="op-dos">
        <div>
          <div data-mapa></div>
          <label class="a-campo" style="margin-top:16px"><span>Zonas, separadas por coma</span><input class="a-in" data-zonas value="${esc(op.zonas.join(', '))}" autocomplete="off" /></label>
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
        elegida = elegida === mid ? null : mid
        mp.pon({ elegida })
        lado()
      },
      alMover: (mid, x, y) => {
        op.mesas = op.mesas.map((m) => (m.id === mid ? { ...m, x, y } : m))
        elegida = mid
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
      <form class="op-barra" data-form-equipo>
        <input class="a-in op-crece" name="nombres" placeholder="Nombres separados por coma: Lupita, Chuy, Mariana" autocomplete="off" style="flex:1 1 280px" />
        <button type="submit" class="a-btn a-btn--pri">Agregar</button>
      </form>
      ${
        op.equipo.length
          ? `<div class="op-lista">${op.equipo
              .map(
                (p, i) => `<div class="op-fila" data-persona="${i}">
                  <input class="a-in op-fila-n" data-p="nombre" value="${esc(p.nombre)}" maxlength="30" autocomplete="off" aria-label="Nombre" />
                  <div class="op-opc">${ROLES.map((r) => `<button type="button" data-rol="${r.id}" aria-pressed="${p.rol === r.id}">${r.nombre}</button>`).join('')}</div>
                  <button type="button" class="op-x" data-quitar-persona aria-label="Quitar a ${esc(p.nombre)}">×</button>
                </div>`,
              )
              .join('')}</div>`
          : '<p class="a-p">Todavía no hay nadie en el equipo, agregue los nombres arriba.</p>'
      }
      <p class="a-ayuda" style="margin-top:12px">El rol decide qué ve cada quien y cómo se reparten las propinas y el cierre.</p>`
  }

  // ───────────────────────── Carta ─────────────────────────

  const estaciones = () => op.estaciones
  function filaCarta(c, i) {
    const mas = abierto === i
    return `<div class="op-fila" data-plato="${i}">
      <input class="a-in op-fila-n" data-c="nombre" value="${esc(c.nombre)}" maxlength="60" autocomplete="off" aria-label="Nombre" />
      <input class="a-in op-precio" data-c="precio" type="number" inputmode="numeric" min="0" value="${c.precio || 0}" aria-label="Precio" />
      ${estaciones().length > 1 ? `<div class="op-opc">${estaciones().map((e) => `<button type="button" data-estacion="${esc(e.id)}" aria-pressed="${c.estacion === e.id}">${esc(e.nombre)}</button>`).join('')}</div>` : ''}
      <span class="op-cuenta op-cuenta--ch" title="Minutos que tarda en salir"><button type="button" data-min="-1" aria-label="Un minuto menos">−</button><input type="number" inputmode="numeric" min="1" max="120" value="${c.minutos || 10}" data-c="minutos" aria-label="Minutos" /><button type="button" data-min="1" aria-label="Un minuto más">+</button></span>
      <span class="a-k">min</span>
      <button type="button" class="a-enlace a-mudo" data-mas aria-expanded="${mas}">${mas ? 'Cerrar' : 'Qué lleva'}</button>
      <button type="button" class="op-x" data-quitar-plato aria-label="Quitar ${esc(c.nombre)}">×</button>
      ${
        mas
          ? `<div class="op-mas">
              <label class="a-campo"><span>Sin esto no se puede preparar</span><input class="a-in" data-c="lleva" value="${esc((c.lleva || []).join(', '))}" placeholder="Ron, hielo" autocomplete="off" /></label>
              <label class="a-campo"><span>Adorno o guarnición que puede faltar</span><input class="a-in" data-c="adorno" value="${esc((c.adorno || []).join(', '))}" placeholder="Pepino, hierbabuena" autocomplete="off" /></label>
              <label class="a-campo"><span>Categoría</span><input class="a-in" data-c="categoria" value="${esc(c.categoria || '')}" autocomplete="off" /></label>
            </div>`
          : ''
      }
    </div>`
  }
  function pasoCarta() {
    const cats = [...new Set(op.carta.map((c) => c.categoria || 'Carta'))]
    return `
      <form data-form-carta>
        <label class="a-campo"><span>Pegue aquí el menú: un renglón por ${L.una === 'mesa' ? 'platillo' : 'producto'}, con su precio al final</span>
          <textarea class="a-in" name="texto" rows="5" placeholder="Entradas&#10;Guacamole con totopos 95&#10;Queso fundido 110&#10;&#10;Cocteles&#10;Piña colada 120" spellcheck="false"></textarea></label>
        <div class="op-barra" style="margin-top:10px"><button type="submit" class="a-btn a-btn--pri" value="reemplazar">Leer y reemplazar la carta</button><button type="submit" class="a-btn" value="agregar">Agregar a la carta</button><span class="a-ayuda">Los minutos y la estación salen por categoría, luego se corrigen abajo.</span></div>
      </form>
      <div class="a-seccion-cab" style="margin-top:22px"><h2 class="a-h2">${op.carta.length} en la carta</h2><span class="a-k">precio · dónde se prepara · minutos</span></div>
      <div class="op-lista">${cats.map((cat) => `<p class="op-cat">${esc(cat)}</p>${op.carta.map((c, i) => ((c.categoria || 'Carta') === cat ? filaCarta(c, i) : '')).join('')}`).join('')}</div>`
  }

  // ───────────────────────── Reglas ─────────────────────────

  const cuenta = (clave, valor, sufijo, min, max) =>
    `<span class="op-cuenta"><button type="button" data-r="${clave}" data-d="-1" aria-label="Menos">−</button><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${valor}" data-rn="${clave}" aria-label="${sufijo}" /><button type="button" data-r="${clave}" data-d="1" aria-label="Más">+</button></span> <span class="a-k">${sufijo}</span>`
  const regla = (t, s, control) => `<div class="op-regla"><div><p class="op-regla-t">${t}</p><p class="op-regla-s">${s}</p></div><div>${control}</div></div>`

  function pasoReglas() {
    const r = op.reglas
    const pr = r.propina
    return `
      <div class="op-dos op-dos--par">
        <section>
          <h2 class="a-h2">En el piso</h2>
          ${regla(`${L.Una} sin atención`, `Si nadie pasa por una ${L.una} en este tiempo, le avisa a quien la atiende. Si sigue igual, al encargado.`, cuenta('alertaMesa', r.alertaMesa, 'min', 3, 60))}
          ${regla('Quién trae la terminal', 'A esa persona le llega el aviso cuando una mesa pide la cuenta con tarjeta.', `<div class="op-opc"><button type="button" data-terminal="encargado" aria-pressed="${r.terminal !== 'mesero'}">El encargado</button><button type="button" data-terminal="mesero" aria-pressed="${r.terminal === 'mesero'}">Cada mesero</button></div>`)}
          <h2 class="a-h2" style="margin-top:26px">Propinas</h2>
          ${regla('Propina sugerida', 'La que se le propone al comensal al cobrar.', cuenta('propina.sugerida', pr.sugerida, '%', 0, 30))}
          ${regla('Lo que aporta cada mesero', 'El porcentaje de su venta que va al fondo común. Una mesa sin propina, con motivo, no cuenta.', cuenta('propina.aporta', pr.aporta, '%', 0, 20))}
          ${regla('El fondo se reparte así', 'Entre quienes no reciben propina directa. Si hoy falta un rol, su parte se va a los demás.', `<div style="display:grid;gap:8px;justify-items:end">${['cocina', 'barra', 'ayudante'].map((k) => `<div>${cuenta(`propina.fondo.${k}`, pr.fondo[k] ?? 0, ROLES.find((x) => x.id === k).plural.toLowerCase(), 0, 100)}</div>`).join('')}</div>`)}
          <label class="a-campo" style="margin-top:8px"><span>Motivos válidos para «sin propina», uno por renglón</span><textarea class="a-in" data-motivos rows="4">${esc((pr.motivos || []).join('\n'))}</textarea></label>
          <h2 class="a-h2" style="margin-top:26px">Reconocimientos del mes</h2>
          ${[
            ['puntualidad', 'Puntualidad', 'Quien más días llegó a tiempo.'],
            ['apoyo', 'Quien más apoya', 'Quien más veces ayudó en una mesa que no era suya.'],
            ['venta', 'Quien más vende', 'La venta más alta del mes.'],
          ]
            .map(([k, t, s]) => regla(t, s, `<label class="a-sw"><input type="checkbox" data-rec="${k}" ${r.reconocimientos?.[k] ? 'checked' : ''} /><i></i></label>`))
            .join('')}
        </section>
        <section>
          <h2 class="a-h2">El cierre</h2>
          <p class="a-p" style="margin:6px 0 12px">Cada tarea rota por día entre quienes tienen ese rol. Así se sabe desde antes a quién le toca.</p>
          <div class="op-lista">${(r.cierre || [])
            .map(
              (t, i) => `<div class="op-fila" data-tarea="${i}">
                <input class="a-in op-fila-n" data-t="tarea" value="${esc(t.tarea)}" maxlength="80" autocomplete="off" aria-label="Tarea" />
                <select class="a-in" data-t="rol" style="width:auto" aria-label="A quién le toca">${ROLES.filter((x) => x.id !== 'encargado').map((x) => `<option value="${x.id}" ${t.rol === x.id ? 'selected' : ''}>${x.plural}</option>`).join('')}</select>
                <button type="button" class="op-x" data-quitar-tarea aria-label="Quitar esta tarea">×</button>
              </div>`,
            )
            .join('')}</div>
          <button type="button" class="a-btn a-btn--ch" data-tarea-nueva style="margin-top:10px">Agregar tarea</button>
          <label class="a-campo" style="margin-top:22px"><span>Limpieza a fondo, para cuando hay poca gente. Una por renglón</span><textarea class="a-in" data-fondo rows="4">${esc((r.fondo || []).join('\n'))}</textarea></label>
        </section>
      </div>`
  }

  // ───────────────────────── La pantalla ─────────────────────────

  function pintar() {
    app.innerHTML = `
      <div class="a-pagina">
        <p class="a-k crm-miga"><a class="a-enlace" href="#/crm/prospecto/${esc(id)}">${esc(pros.negocio || 'Prospecto')}</a> / Operación</p>
        <header class="a-cab">
          <div><h1 class="a-h1">Operación</h1><p class="a-p" style="margin-top:10px;max-width:56ch">Lo que ponga aquí es lo que enseñan las demos de ${esc(pros.negocio || 'este negocio')}: ${comida ? 'sus mesas, su gente y su carta' : 'sus lugares, su gente y lo que vende'}.</p><p class="op-estado" data-estado style="margin-top:8px"></p></div>
          <div class="a-cab-acc"><a class="a-btn" href="#/crm/prospecto/${esc(id)}">Volver al expediente</a><a class="a-btn a-btn--pri" href="#/demos?p=${esc(id)}">Ver las demos con estos datos</a></div>
        </header>
        <div class="a-tabs" role="tablist">${PASOS.map(([k, t]) => `<button type="button" class="a-tab" role="tab" data-paso="${k}" aria-selected="${paso === k}">${k === 'mesas' ? L.Unas : t}</button>`).join('')}</div>
        <div style="margin-top:22px" data-cuerpo>${paso === 'equipo' ? pasoEquipo() : paso === 'carta' ? pasoCarta() : paso === 'reglas' ? pasoReglas() : pasoMesas()}</div>
        <div class="crm-peligro"><button type="button" class="a-enlace a-mudo" data-plantilla>Volver a la plantilla del giro</button></div>
      </div>`
    marca()
    if (paso === 'mesas') montaMapa()
    else {
      mp?.destruir()
      mp = null
    }
  }
  /** Repinta solo el cuerpo del paso, y devuelve el foco al campo que lo tenía. */
  function cuerpo() {
    const a = document.activeElement
    const fila = a && app.contains(a) ? a.closest('[data-plato],[data-persona],[data-tarea]') : null
    const tipo = fila ? ['plato', 'persona', 'tarea'].find((k) => k in fila.dataset) : null
    const campo = fila ? ['c', 'p', 't'].find((k) => k in a.dataset) : null
    const donde = tipo && campo ? `[data-${tipo}="${fila.dataset[tipo]}"] [data-${campo}="${a.dataset[campo]}"]` : null
    app.querySelector('[data-cuerpo]').innerHTML = paso === 'equipo' ? pasoEquipo() : paso === 'carta' ? pasoCarta() : paso === 'reglas' ? pasoReglas() : pasoMesas()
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
      const v = k === 'precio' ? entero(t.value, 0, 999999, 0) : k === 'minutos' ? entero(t.value, 1, 120, 10) : k === 'lleva' || k === 'adorno' ? lista(t.value) : t.value.trim()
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
      const leida = leerCarta(e.target.texto.value)
      if (!leida.length) return void aviso('No encontré ningún renglón con precio, revise el texto.')
      const estacionUnica = estaciones().length === 1 ? estaciones()[0].id : null
      const lista2 = leida.map((c) => (estacionUnica ? { ...c, estacion: estacionUnica } : c))
      op.carta = e.submitter?.value === 'agregar' ? [...op.carta, ...lista2] : lista2
      abierto = null
      cuerpo()
      guarda()
      aviso(`${leida.length} ${leida.length === 1 ? 'renglón leído' : 'renglones leídos'}.`, { tipo: 'ok' })
    }
  }

  app.addEventListener('input', escribe)
  app.addEventListener('change', cambio)
  app.addEventListener('submit', envio)
  const q = [
    alTocar(app, '[data-paso]', (b) => {
      paso = b.dataset.paso
      elegida = null
      abierto = null
      history.replaceState(null, '', `#/crm/prospecto/${id}/operacion?t=${paso}`)
      pintar()
    }),
    // mesas
    alTocar(app, '[data-cuantas]', (b) => ponCuantas(op.mesas.length + +b.dataset.cuantas)),
    alTocar(app, '[data-acomodar]', async () => {
      if (op.mesas.length && !(await confirmar({ titulo: `¿Acomodar las ${op.mesas.length} ${L.unas} de nuevo?`, texto: 'Se pierde el lugar que les haya dado en el mapa. Los nombres y quién las atiende se quedan.', si: 'Acomodar' }))) return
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
      cuerpo()
      guarda()
    }),
    alTocar(app, '[data-otra]', () => {
      const m = laMesa()
      if (!m) return
      const nueva = { ...m, id: idNuevo(), nombre: nombreNuevo(), x: Math.min(95, m.x + 8), y: Math.min(93, m.y + 6) }
      op.mesas = [...op.mesas, nueva]
      elegida = nueva.id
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
    alTocar(app, '[data-rol]', (b) => {
      const i = +b.closest('[data-persona]').dataset.persona
      const p = op.equipo[i]
      op.equipo = op.equipo.map((x, k) => (k === i ? { ...x, rol: b.dataset.rol } : x))
      if (b.dataset.rol !== 'mesero') op.mesas = op.mesas.map((m) => (m.mesero === p.nombre ? { ...m, mesero: '' } : m))
      cuerpo()
      guarda()
    }),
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
      const v = entero((op.carta[i].minutos || 10) + +b.dataset.min, 1, 120, 10)
      op.carta = op.carta.map((c, k) => (k === i ? { ...c, minutos: v } : c))
      fila.querySelector('[data-c="minutos"]').value = v
      guarda()
    }),
    alTocar(app, '[data-mas]', (b) => {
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
      if (!(await confirmar({ titulo: '¿Volver a la plantilla del giro?', texto: `Se borra lo configurado para ${pros.negocio || 'este negocio'}: mesas, equipo, carta y reglas.`, si: 'Volver a la plantilla', peligro: true }))) return
      clearTimeout(reloj)
      reloj = null
      store.guardar('prospectos', { id, operacion: null })
      op = { ...plantilla(nicho), propia: false }
      elegida = null
      abierto = null
      guardado = 'plantilla'
      pintar()
    }),
  ]

  pintar()
  return () => {
    if (reloj) ahora()
    app.removeEventListener('input', escribe)
    app.removeEventListener('change', cambio)
    app.removeEventListener('submit', envio)
    q.forEach((f) => f())
    mp?.destruir()
  }
}
