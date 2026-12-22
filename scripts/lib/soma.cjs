// Lo que comparten los guiones de navegador de Soma: una página lista para probar, un reloj que
// se adelanta a mano, estados sembrados, el medidor de lo que se sale y las hojas de contacto.
//
// El reloj es la pieza clave. Con `pagina()` la página lleva el reloj de Playwright: el tiempo
// sigue corriendo normal, pero `avanza(p, 1500)` lo adelanta 1.5 s en unas décimas. Así un guion
// que antes esperaba de verdad cada animación ahora la salta, y ve exactamente lo mismo.
const { chromium } = require('playwright')
const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')

const TAM = {
  1920: [1920, 1080],
  1440: [1440, 810],
  1280: [1280, 720],
  'tab-h': [1024, 768],
  'tab-v': [820, 1180],
  cel: [390, 844],
  'cel-chico': [360, 740],
  // nombres cortos
  lap: [1440, 810],
  tab: [1024, 768],
}

// Con estas banderas el navegador termina de dibujar todo antes de entregar cada cuadro. Sin
// ellas dibuja por partes y a destiempo, y la misma pantalla puede salir con unos pixeles de
// diferencia en los bordes redondos. Hacen falta para comparar fotos (`cambio.cjs`).
const BANDERAS_FIJAS = [
  '--run-all-compositor-stages-before-draw',
  '--disable-checker-imaging',
  '--disable-threaded-animation',
  '--disable-threaded-scrolling',
  '--disable-new-content-rendering-timeout',
  '--disable-partial-raster',
]
/** Abre el navegador. `fijo: true` lo pone en modo de fotos repetibles. */
// las escenas en 3D pintan con WebGL: sin tarjeta de video lo hace el procesador, y hay que pedirlo
const CON_3D = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const navegador = ({ fijo = false } = {}) => chromium.launch({ args: fijo ? [...BANDERAS_FIJAS, ...CON_3D] : CON_3D })

// El día y la hora que ve la página con el reloj quieto: siempre los mismos, para que dos fotos
// de la misma pantalla salgan idénticas hoy y dentro de un mes.
const FECHA_FIJA = new Date('2026-12-16T12:00:00').getTime()

/**
 * Una página en modo local (sin cuenta), con sus errores a la mano en `p.errores`.
 * `reloj: false` deja el tiempo de verdad (para medir cuadros por segundo, por ejemplo).
 * `reloj: 'quieto'` lo detiene en una fecha fija: solo corre cuando se llama a `avanza`. Con eso
 * y `fotoFija`, la misma pantalla da la misma foto, pixel por pixel.
 */
async function pagina(b, { ancho = 1440, alto = 810, nombre = 'Dalí', reloj = true, hora = 0, ...mas } = {}) {
  const p = await b.newPage({ viewport: { width: +ancho, height: +alto }, deviceScaleFactor: 1, hasTouch: +ancho < 700, ...mas })
  p.errores = []
  p.on('pageerror', (e) => p.errores.push('error: ' + e.message))
  p.on('console', (m) => m.type() === 'error' && !/supabase|Failed to load|ERR_|net::/i.test(m.text()) && p.errores.push('consola: ' + m.text()))
  await p.addInitScript((n) => {
    try {
      localStorage.setItem('soma.local', '1')
      localStorage.setItem('soma.nombre', n)
    } catch {}
  }, nombre)
  // Vite avisa por aquí cuando cambia un archivo y la página se recarga: si acaba de guardarse
  // algo, la recarga caía a media revisión y la última acción se perdía.
  await p.routeWebSocket((u) => u.hostname === 'localhost', () => {})
  // cuántas peticiones siguen en el aire: sirve para saber si la página ya terminó de cargar
  p.enElAire = 0
  p.ultimaRed = 0
  p.on('request', () => (p.enElAire++, (p.ultimaRed = Date.now())))
  p.on('requestfinished', () => (p.enElAire--, (p.ultimaRed = Date.now())))
  p.on('requestfailed', () => (p.enElAire--, (p.ultimaRed = Date.now())))
  p.conReloj = !!reloj
  if (reloj === 'quieto') {
    await p.addInitScript(() => {
      window.__fijo = true // src/core/boil.js: trazos que no dependen del orden de carga
      // El trazo que hierve de los iconos alterna tres dibujos con una animación de CSS que no
      // sigue este reloj: para la foto se queda en el primero, igual que con movimiento reducido.
      document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style')
        // Y nada lleva `will-change`: con él, el navegador guarda la pieza como imagen al tamaño
        // que tenía en ese instante y luego la estira, así que el punto azul sale más o menos
        // nítido según la prisa que lleve la máquina.
        // Y las animaciones y transiciones de CSS, que tampoco siguen este reloj, pasan en el
        // acto y una sola vez: así ninguna queda a medias al tomar la foto. (La app no espera
        // sus eventos de fin; si algún día lo hace, esto hay que afinarlo.)
        st.textContent =
          '.boil>path{animation:none!important}.boil>path:first-child{visibility:visible!important}' +
          '*{will-change:auto!important}' +
          '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important}'
        document.head.appendChild(st)
      })
    })
    await p.clock.install({ time: FECHA_FIJA })
    await p.clock.pauseAt(FECHA_FIJA + 1000)
  } else if (reloj) await p.clock.install(hora ? { time: new Date().setHours(hora, 0, 0, 0) } : undefined)
  return p
}

/**
 * Deja pasar `ms` milisegundos en la página. Con reloj, los adelanta de a saltos de `paso` (lo
 * que corre con GSAP, con temporizadores y con el motor de trazo llega a donde iba a llegar) y
 * termina de una vez las transiciones de CSS, que no siguen ese reloj. Sin reloj, espera.
 * `fino: true` avanza cuadro por cuadro: más lento, exacto para fotografiar una animación.
 */
async function avanza(p, ms, { paso = 100, fino = false } = {}) {
  if (!p.conReloj) return p.waitForTimeout(ms)
  if (ms > 0) {
    if (fino) await p.clock.runFor(ms)
    else for (let t = 0; t < ms; t += paso) await p.clock.fastForward(Math.min(paso, ms - t))
  }
  await p
    .evaluate(() => {
      for (const a of document.getAnimations()) {
        if (a.effect?.getComputedTiming?.().iterations === Infinity) continue
        try {
          a.finish()
        } catch {}
      }
    })
    .catch(() => {})
}

/** Espera, en tiempo de verdad, a que la página deje de cargar cosas y de cambiar. */
async function quieta(p, { max = 4000 } = {}) {
  const firma = () => p.evaluate(() => document.querySelectorAll('*').length + location.hash).catch(() => '')
  let antes = ''
  let iguales = 0
  for (const t0 = Date.now(); Date.now() - t0 < max; ) {
    const ahora = p.enElAire > 0 ? '' : await firma()
    iguales = ahora && ahora === antes ? iguales + 1 : 0
    if (iguales >= 3) return
    antes = ahora
    await new Promise((r) => setTimeout(r, 40))
  }
}

/**
 * Deja que la página termine lo que empezó con la última acción (un módulo que se carga al
 * vuelo, por ejemplo) antes de mover el reloj. Sin esto, lo que se monta tarde arranca en un
 * instante distinto cada vez. Cuesta unas centésimas de tiempo de verdad.
 */
async function asentada(p, { max = 4000, calma = 100 } = {}) {
  // Un módulo que se carga al vuelo pide otros al llegar: entre una petición y la siguiente hay
  // un hueco. Por eso no basta con que no haya peticiones en el aire: tiene que pasar un rato
  // (`calma`, en milisegundos de verdad) sin que la red se mueva.
  for (const t0 = Date.now(); Date.now() - t0 < max; ) {
    await p.evaluate(() => 0).catch(() => {}) // una vuelta completa por la página
    if (p.enElAire <= 0 && Date.now() - p.ultimaRed >= calma) return
    await new Promise((r) => setTimeout(r, 15))
  }
}

/**
 * Abre la app en una ruta («/crm», «/demo/comandero/mesas?n=bar») y espera a que la vista esté
 * montada. La app lo avisa en <html data-montadas> (src/app/router.js); con una versión de la
 * app anterior a ese aviso, se espera a que la página se quede quieta.
 */
async function entra(p, puerto, ruta = '/', { nueva = false } = {}) {
  // `nueva` carga la página desde cero. Hace falta después de sembrar: si se acaba de editar el
  // almacén, el servidor le da a la app otra copia y lo sembrado solo está en localStorage.
  if (nueva) await p.goto('about:blank')
  const url = `http://localhost:${puerto}/#${ruta.replace(/^#/, '')}`
  const misma = p.url().startsWith(`http://localhost:${puerto}/`)
  const cuenta = () => p.evaluate(() => +document.documentElement.dataset.montadas || 0).catch(() => 0)
  const iban = misma ? await cuenta() : 0
  if (misma) {
    if (p.url() === url) return
    await p.evaluate((u) => (location.href = u), url)
  } else await p.goto(url)
  await p.waitForFunction(() => document.body && (document.querySelector('#stage .is-on, .dk, .ps, .crm, main, [data-modo]') || document.body.dataset.modo), null, { timeout: 15000 }).catch(() => {})
  if (p.avisa === undefined) p.avisa = await p.evaluate(() => 'montadas' in document.documentElement.dataset).catch(() => false)
  if (p.avisa) await p.waitForFunction((n) => (+document.documentElement.dataset.montadas || 0) > n, iban, { timeout: 15000 }).catch(() => {})
  else await quieta(p)
}

/**
 * Siembra un negocio con su primera visita y devuelve { visita, prospecto } (sus ids). La página
 * ya tiene que estar en la app. Opciones:
 *   negocio, nicho, contacto   quién es
 *   escena                     en qué lámina se abre (0 portada, 1 trato, 2 cartas, 3 diagnóstico, 4 entendimos, 5 fecha, 6 gracias)
 *   marcados                   cuántos problemas frecuentes ya dijo que sí
 *   ids                        o cuáles, por su id
 *   cartas: 'todas'            las demás cartas ya contestadas con «no»
 *   urgente                    el primero marcado es el que más le pesa, y le pasa a diario
 *   conSolucion                ese ya tiene su solución elegida
 *   cita: { en, hora, mensaje } la segunda visita ya acordada: en cuántos días y a qué hora, o por mensaje
 *   datos                      lo que se quiera encimar en `visita.datos`
 *   van                        quiénes presentan: ['dali', 'alex'] (o SOMA_VAN=dali,alex)
 */
function siembra(p, o = {}) {
  o = { van: (process.env.SOMA_VAN || 'dali').split(','), ...o }
  return p.evaluate(async (o) => {
    const { store } = await import('/src/data/store.js')
    const { nicho: nichoPorId } = await import('/src/content/nichos/index.js')
    const n = nichoPorId(o.nicho || 'restaurante')
    const pr = store.guardar('prospectos', { negocio: o.negocio || 'La Casona', nicho: n.id, etapa: 'nuevo', contacto: o.contacto || '', telefono: o.contacto ? '523411234567' : '' })
    const frecuentes = n.problemas.filter((x) => x.frecuente)
    const lista = (frecuentes.length >= 3 ? frecuentes : n.problemas).slice(0, 7)
    const ids = o.ids || lista.slice(0, o.marcados || 0).map((x) => x.id)
    const cartas = Object.fromEntries(ids.map((id) => [id, 'si']))
    if (o.cartas === 'todas') for (const x of lista) cartas[x.id] ||= 'no'
    const urgente = o.urgente && ids[0] ? ids[0] : null
    const datos = { escena: o.escena || 0, marcados: ids, propios: [], ronda: {}, cartas, urgente, eligioUrgente: !!urgente, frecuencia: urgente ? { [urgente]: 'diario' } : {}, ...(o.datos || {}) }
    const v = store.guardar('visitas', { prospecto_id: pr.id, tipo: 1, inicio: new Date().toISOString(), presentadores: o.van, estado: 'en_curso', datos })
    ids.forEach((id, i) => {
      const x = n.problemas.find((y) => y.id === id)
      const sol = i === 0 && o.conSolucion ? x.rutas?.[0]?.sol || null : null
      store.guardar('hallazgos', { prospecto_id: pr.id, visita_id: v.id, problema_id: id, area: x.area || null, titulo: x.titulo, matices: {}, etiquetas: id === urgente ? ['Le pasa todos los días'] : [], rutas: sol ? [{ sol, reaccion: 'interesa' }] : [], elegida: sol, estado: sol ? 'explorado' : 'detectado', a_medida: false, orden: i })
    })
    if (o.cita) {
      const d = new Date()
      d.setDate(d.getDate() + (o.cita.en ?? 2))
      d.setHours(o.cita.hora ?? 10, 0, 0, 0)
      store.guardar('citas', { prospecto_id: pr.id, tipo: 'visita2', inicio: d.toISOString(), minutos: 45, lugar: pr.negocio, estado: 'pendiente', por_mensaje: !!o.cita.mensaje, quien: ['dali'] })
    }
    return { visita: v.id, prospecto: pr.id }
  }, o)
}

/** Siembra lo que necesita la segunda visita (primera visita terminada, hallazgos y propuesta) y devuelve
 *  el id del negocio. `escena` es la lámina en la que abre; con `marcados`, los hallazgos son esos tantos de sus problemas frecuentes; `banco`
 *  pone una cuenta de mentira y `stripe`, el pago con tarjeta; `propuesta` cambia lo que haga falta de
 *  la propuesta (o SOMA_PROPUESTA con ese JSON). */
function siembraVisita2(p, o = {}) {
  o = { van: (process.env.SOMA_VAN || 'dali').split(','), propuesta: JSON.parse(process.env.SOMA_PROPUESTA || '{}'), ...o }
  return p.evaluate(async (o) => {
    const { store } = await import('/src/data/store.js')
    if (o.banco) store.ponAjuste('banco', { titular: 'Titular De Prueba', banco: 'Banco Ejemplo', clabe: '000000000000000000', cuenta: '' })
    if (o.stripe) store.ponAjuste('stripe', { conectado: true, cuenta: 'Prueba', termina: '0000' })
    const a = store.guardar('prospectos', { negocio: o.negocio || 'La Casona', nicho: o.nicho || 'restaurante', etapa: 'demo', contacto: 'Rosa Elizondo', telefono: '523411234567' })
    const v = store.guardar('visitas', { prospecto_id: a.id, tipo: 1, inicio: new Date(Date.now() - 7 * 864e5).toISOString(), presentadores: o.van, estado: 'terminada' })
    if (o.escena) store.guardar('visitas', { prospecto_id: a.id, tipo: 2, inicio: new Date().toISOString(), presentadores: o.van, estado: 'en_curso', datos: { escena: o.escena } })
    const { nicho: nichoPorId } = await import('/src/content/nichos/index.js')
    const n = nichoPorId(a.nicho)
    const frecuentes = n.problemas.filter((x) => x.frecuente)
    const lo = o.marcados
      ? (frecuentes.length >= 3 ? frecuentes : n.problemas).slice(0, o.marcados).map((x) => [x.area, x.id, x.titulo, x.rutas?.[0]?.sol])
      : [
          ['atencion', 'servicio-lento', 'El servicio en mesa es lento', 'comandero'],
          ['inventarios', 'se-acaba-insumo', 'Se acaban ingredientes sin aviso', 'inventario'],
        ]
    lo.forEach(([area, problema_id, titulo, sol], orden) => store.guardar('hallazgos', { prospecto_id: a.id, visita_id: v.id, area, problema_id, titulo, elegida: sol || null, estado: 'explorado', rutas: sol ? [{ sol, reaccion: 'interesa' }] : [], orden }))
    store.guardar('propuestas', { prospecto_id: a.id, titulo: `Sistema para ${a.negocio}`, incluye: ['Comandas en el celular', 'Inventario con alertas'], precio_contado: 18000, precio_mensual: 1500, prueba_dias: o.prueba || 0, estado: 'borrador', ...o.propuesta })
    return a.id
  }, o)
}

/**
 * Un CRM con un mes de trabajo: negocios en todas las etapas, citas, propuestas, membresías al
 * corriente y vencidas, pagos con y sin recibo, sistemas y pendientes. Todo inventado. Devuelve los
 * ids que hacen falta para abrir sus pantallas.
 */
function siembraMes(p) {
  return p.evaluate(async () => {
    const { store } = await import('/src/data/store.js')
    const { nicho } = await import('/src/content/nichos/index.js')
    const en = (d, h = 10, m = 0) => {
      const x = new Date()
      x.setDate(x.getDate() + d)
      x.setHours(h, m, 0, 0)
      return x
    }
    const iso = (d, h, m) => en(d, h, m).toISOString()
    const dia = (d) => {
      const x = en(d)
      return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
    }
    const movidos = {}
    const g = (t, x, movido) => {
      const f = store.guardar(t, x)
      if (movido != null) movidos[f.id] = { creado: iso(movido - 6), actualizado: iso(movido) }
      return { ...f }
    }
    const N = {}
    const negocio = (k, nombre, giro, etapa, contacto, movido, mas = {}) => (N[k] = g('prospectos', { negocio: nombre, nicho: giro, etapa, contacto, telefono: '34112345' + String(10 + Object.keys(N).length), ...mas }, movido))
    negocio('casona', 'La Casona', 'restaurante', 'cliente', 'Rosa Elizondo', -1, { puesto: 'Dueña', direccion: 'Av. Colón 214, Centro', origen: 'recomendado', recomendado_por: 'Toro', responsable: 'dali', mejor_hora: 'De 4 a 6 de la tarde' })
    negocio('gallo', 'Bar El Gallo', 'bar', 'cliente', 'Memo Ruiz', -3, { origen: 'conocido', responsable: 'alex' })
    negocio('beto', 'Barbería Don Beto', 'barberia', 'cliente', 'Beto Salas', -9, { origen: 'caminando', responsable: 'dali' })
    negocio('girasol', 'Los Girasoles', 'restaurante', 'propuesta', 'Lupita Chávez', -4, { origen: 'caminando', responsable: 'dali', ubicacion: { lat: 19.7048, lng: -103.4617 } })
    negocio('cafe', 'Café Nogal', 'cafeteria', 'demo', 'Iván Mora', -2, { origen: 'redes', responsable: 'alex' })
    negocio('tacos', 'Tacos El Güero', 'taqueria', 'visitado', 'Chuy Peña', 0, { origen: 'caminando', responsable: 'dali' })
    negocio('gym', 'Gimnasio Titán', 'gimnasio', 'visitado', 'Laura Nava', -8, { origen: 'recomendado', recomendado_por: 'Memo Ruiz', responsable: 'alex' })
    negocio('optica', 'Óptica Central', 'optica', 'nuevo', '', -1, { telefono: '', direccion: 'Reforma 88', ubicacion: { lat: 19.7061, lng: -103.4642 }, origen: 'caminando' })
    negocio('farma', 'Farmacia San José', 'farmacia', 'nuevo', '', -1, { telefono: '', direccion: 'Federico del Toro 310', ubicacion: { lat: 19.7093, lng: -103.4655 }, origen: 'caminando' })
    negocio('hotel', 'Hotel Zapotlán', 'hotel', 'nuevo', 'Recepción', -2, { origen: 'claude', ubicacion: { lat: 19.7021, lng: -103.4598 } })
    negocio('vet', 'Veterinaria Huellas', 'veterinaria', 'pausa', 'Dra. Mónica', -20, { motivo: 'no_momento', proxima_accion: 'Volver a buscarla', proxima_fecha: dia(0) })
    negocio('spa', 'Spa Jazmín', 'spa', 'perdido', 'Jazmín', -14, { motivo: 'precio' })
    const visita = (k, tipo, d, h, estado = 'terminada', mas = {}) => g('visitas', { prospecto_id: N[k].id, tipo, inicio: iso(d, h), fin: iso(d, h, 22), presentadores: ['dali', 'alex'], estado, animo: 'abierto', ...mas })
    for (const [k, d] of [['casona', -26], ['gallo', -24], ['beto', -40], ['girasol', -12], ['cafe', -5], ['tacos', 0], ['gym', -8], ['spa', -20], ['vet', -20]]) N[k].v = visita(k, 1, d, 11).id
    for (const [k, d] of [['casona', -18], ['gallo', -15], ['beto', -33], ['girasol', -4]]) visita(k, 2, d, 17)
    for (const k of ['casona', 'gallo', 'girasol', 'cafe', 'tacos', 'gym'])
      nicho(N[k].nicho).problemas.filter((x) => x.frecuente).slice(0, 3).forEach((x, i) => g('hallazgos', { prospecto_id: N[k].id, visita_id: N[k].v, problema_id: x.id, area: x.area, titulo: x.titulo, elegida: i ? null : x.rutas?.[0]?.sol, rutas: x.rutas?.[0] ? [{ sol: x.rutas[0].sol, reaccion: 'interesa' }] : [], estado: 'explorado', orden: i }))
    const cita = (k, tipo, d, h, estado, mas = {}) => g('citas', { prospecto_id: N[k].id, tipo, inicio: iso(d, h), minutos: 45, lugar: N[k].negocio, estado, quien: ['dali', 'alex'], ...mas })
    cita('cafe', 'visita2', 1, 17, 'pendiente')
    cita('tacos', 'visita2', 3, 12, 'confirmada')
    cita('beto', 'cobro', 0, 19, 'confirmada')
    const propuesta = (k, mas) => g('propuestas', { prospecto_id: N[k].id, titulo: `Sistema para ${N[k].negocio}`, resumen: 'Comandas en el celular de cada mesero, con la cocina y la barra viendo lo mismo.', incluye: ['Comandero en el celular', 'Mapa de mesas', 'Agotados en vivo', 'Corte del día'], precio_contado: 18000, precio_mensual: 1500, desc_6: 10, desc_12: 20, prueba_dias: 7, estado: 'lista', ...mas })
    propuesta('casona', { estado: 'aceptada', modalidad: 'mensual' })
    propuesta('gallo', { estado: 'aceptada', modalidad: 'semestral' })
    const pr = propuesta('girasol', { estado: 'presentada', enviada: iso(-3, 12) })
    const sis = (k, nombre, estado, d) => g('sistemas', { prospecto_id: N[k].id, nombre, url: `https://${k}.ejemplo.mx`, estado, llave: 'soma_prueba_' + k, modo_vencido: 'aviso', ultima_senal: iso(d, 9), version: '1.2.0' })
    const s1 = sis('casona', 'Comandas La Casona', 'activo', 0)
    sis('gallo', 'Barra El Gallo', 'activo', -5)
    const mem = (k, modalidad, monto, d, mas = {}) => g('membresias', { prospecto_id: N[k].id, modalidad, monto, moneda: 'MXN', inicio: dia(-30), vence: dia(d), estado: 'activa', auto: false, ...mas })
    const m1 = mem('casona', 'mensual', 1500, 29, { sistema_id: s1.id })
    const m2 = mem('gallo', 'semestral', 8100, 4)
    mem('beto', 'mensual', 900, -2)
    const pago = (k, m, monto, d, metodo, mas = {}) => g('pagos', { prospecto_id: N[k].id, membresia_id: m?.id || null, concepto: m ? { mensual: 'Membresía mensual', semestral: 'Membresía a 6 meses' }[m.modalidad] : 'Fotografía de platillos', monto, moneda: 'MXN', metodo, estado: 'confirmado', fecha: dia(d), cubre_hasta: m ? m.vence : null, registrado_por: 'Dalí', ...mas })
    const g1 = pago('casona', m1, 1500, -1, 'transferencia', { referencia: 'SPEI 40921' })
    pago('casona', null, 1200, -9, 'efectivo', { recibo_enviado: iso(-9, 14) })
    pago('gallo', m2, 8100, -15, 'transferencia', { recibo_enviado: iso(-15, 14) })
    const tarea = (k, texto, d, mas = {}) => g('tareas', { prospecto_id: k ? N[k].id : null, texto, tipo: 'manual', quien: 'dali', para: d == null ? null : dia(d), ...mas })
    tarea('casona', 'Enseñarle a su equipo a usarlo', 0, { tipo: 'entrega', sistema_id: s1.id, quien: 'alex', orden: 3 })
    tarea('casona', 'Cargar sus productos, precios y fotos', -1, { tipo: 'entrega', sistema_id: s1.id, quien: 'alex', orden: 0, hecha: iso(-1, 20), hecha_por: 'Alex' })
    tarea('casona', 'Visitarlo a la semana', 7, { tipo: 'entrega', sistema_id: s1.id, quien: 'dali', orden: 6 })
    tarea(null, 'Imprimir tarjetas para salir el viernes', 2)
    // la fecha de la última vez que alguien movió cada negocio se pone a mano, en lo guardado
    localStorage.setItem('soma.db.prospectos', JSON.stringify(store.lista('prospectos').map((f) => ({ ...f, ...movidos[f.id] }))))
    return { prospecto: N.casona.id, optica: N.optica.id, girasol: N.girasol.id, cafe: N.cafe.id, tacos: N.tacos.id, gallo: N.gallo.id, gym: N.gym.id, propuesta: pr.id, pago: g1.id, sistema: s1.id, visita: N.tacos.v, otraVisita: N.gym.v }
  })
}

// ── Estados con nombre: llegar a una pantalla sin recorrer la app ──
const SIGUE = ['tecla', 'ArrowRight']
const AL_NEGOCIO = [SIGUE, ['espera', 600], SIGUE, ['espera', 400], SIGUE, ['espera', 2400]] // de la espera al nombre del negocio
const TRES = { marcados: 3, urgente: true }
const ESTADOS = {
  presala: { ruta: '/presala' },
  'presala:nombre': { ruta: '/presala', pasos: [['escribe', '#ps-negocio', 'Barbería Don Beto']] },
  'presala:todos': { ruta: '/presala', pasos: [['escribe', '#ps-negocio', 'Óptica Zapotlán'], ['clic', '[data-todos]']] },
  entrar: { ruta: '/entrar' },
  'entrar:crear': { ruta: '/entrar', pasos: [['clic', '[data-modo="crear"]']] },
  general: { ruta: '/general' },
  demos: { ruta: '/demos' },
  crm: { ruta: '/crm', con: 'negocio' },
  'crm:demos': { ruta: (x) => `/demos?p=${x.prospecto}`, con: 'negocio' },
  'crm:prospectos': { ruta: '/crm/prospectos', con: 'negocio' },
  'crm:expediente': { ruta: (x) => `/crm/prospecto/${x.prospecto}`, con: 'negocio' },
  'crm:operacion': { ruta: (x) => `/crm/prospecto/${x.prospecto}/operacion`, con: 'negocio' },
  'crm:operacion-equipo': { ruta: (x) => `/crm/prospecto/${x.prospecto}/operacion?t=equipo`, con: 'negocio' },
  'crm:operacion-carta': { ruta: (x) => `/crm/prospecto/${x.prospecto}/operacion?t=carta`, con: 'negocio' },
  'crm:operacion-reglas': { ruta: (x) => `/crm/prospecto/${x.prospecto}/operacion?t=reglas`, con: 'negocio' },
  'crm:agenda': { ruta: '/crm/agenda', con: 'negocio' },
  'crm:cobranza': { ruta: '/crm/cobranza', con: 'negocio' },
  'crm:sistemas': { ruta: '/crm/sistemas', con: 'negocio' },
  'crm:ajustes': { ruta: '/crm/ajustes' },
  // las mismas pantallas, con un mes de trabajo encima
  mes: { ruta: '/crm', con: 'mes' },
  'mes:presala': { ruta: '/presala', con: 'mes' },
  'mes:cierre': { ruta: (x) => `/visita/${x.visita}/cierre`, con: 'mes' },
  'mes:cierre-vuelve': { ruta: (x) => `/visita/${x.otraVisita}/cierre`, con: 'mes', pasos: [['clic', '[data-resultado="no_decide"]']] },
  'mes:cierre-no': { ruta: (x) => `/visita/${x.otraVisita}/cierre`, con: 'mes', pasos: [['clic', '[data-resultado="no_interesa"]']] },
  'mes:prospectos': { ruta: '/crm/prospectos', con: 'mes' },
  'mes:agenda': { ruta: '/crm/agenda', con: 'mes' },
  'mes:cobranza': { ruta: '/crm/cobranza', con: 'mes' },
  'mes:pagos': { ruta: '/crm/cobranza', con: 'mes', pasos: [['clic', '[data-tab="pagos"]']] },
  'mes:recibo': { ruta: '/crm/cobranza', con: 'mes', pasos: [['clic', '[data-tab="pagos"]'], ['clic', '[data-recibo]']] },
  'mes:expediente': { ruta: (x) => `/crm/prospecto/${x.prospecto}`, con: 'mes' },
  'mes:nuevo': { ruta: (x) => `/crm/prospecto/${x.optica}`, con: 'mes' },
  'mes:cuenta': { ruta: (x) => `/crm/prospecto/${x.prospecto}?t=cuenta`, con: 'mes' },
  'mes:propuesta': { ruta: (x) => `/crm/prospecto/${x.girasol}?t=propuesta`, con: 'mes' },
  'mes:sistemas': { ruta: '/crm/sistemas', con: 'mes' },
  'mes:numeros': { ruta: '/crm/numeros', con: 'mes' },
  'mes:busca': { ruta: '/crm/agenda', con: 'mes', pasos: [['clic', '[data-buscar]:visible']] },
  'v1:espera': { visita: { escena: 0 } },
  'v1:cartel': { visita: { escena: 0 }, pasos: [SIGUE, ['espera', 6600]] },
  'v1:negocio': { visita: { escena: 0 }, pasos: AL_NEGOCIO },
  'v1:trato': { visita: { escena: 1 } },
  'v1:cartas': { visita: { escena: 2 } },
  'v1:otra': { visita: { escena: 2, marcados: 2, cartas: 'todas' } },
  'v1:pesa': { visita: { escena: 2, marcados: 3, cartas: 'todas' }, pasos: [SIGUE] },
  'v1:frecuencia': { visita: { escena: 2, marcados: 1, cartas: 'todas' }, pasos: [SIGUE] },
  'v1:diagnostico': { visita: { escena: 3, ...TRES } },
  'v1:propuesta': { visita: { escena: 3, ...TRES }, pasos: [['clic', '[data-salta]'], ['espera', 7000]] },
  'v1:anotado': { visita: { escena: 3, ...TRES }, pasos: [['clic', '[data-salta]'], ['espera', 7000], ['clic', '[data-voto="interesa"]'], ['espera', 900]] },
  'v1:entendimos': { visita: { escena: 4, ...TRES, conSolucion: true } },
  'v1:entendimos-todas': { visita: { escena: 4, marcados: 7, urgente: true, conSolucion: true } },
  'v1:fecha': { visita: { escena: 5, ...TRES, conSolucion: true } },
  'v1:fecha-dia': { visita: { escena: 5, ...TRES, conSolucion: true }, pasos: [['clic', '[data-decide="si"]'], ['espera', 900]] },
  'v1:fecha-hora': { visita: { escena: 5, ...TRES, conSolucion: true }, pasos: [['clic', '[data-decide="si"]'], ['espera', 900], ['clic', '[data-dia]:nth-child(4)'], ['espera', 1200]] },
  'v1:fecha-contacto': { visita: { escena: 5, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo' }, pasos: [['clic', '[data-decide="si"]'], ['espera', 900], ['clic', '[data-dia]:nth-child(4)'], ['espera', 1200], ['clic', '[data-hora="16"]'], ['espera', 1300]] },
  'v1:fecha-lista': { visita: { escena: 5, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo' }, pasos: [['clic', '[data-decide="si"]'], ['espera', 900], ['clic', '[data-dia]:nth-child(4)'], ['espera', 1200], ['clic', '[data-hora="16"]'], ['espera', 1300], ['clic', '[data-agendar]'], ['espera', 1800]] },
  'v1:cita': { visita: { escena: 5, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo' } },
  'v1:gracias': { visita: { escena: 6, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo' } },
  'v1:gracias-cita': { visita: { escena: 6, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo', cita: { en: 2, hora: 10 } } },
  'v1:gracias-mensaje': { visita: { escena: 6, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo', cita: { mensaje: true } } },
  // la lámina de antes, para ver bajar la cortina: --tecla ArrowRight --t …
  'v1:adios': { visita: { escena: 5, ...TRES, conSolucion: true, contacto: 'Rosa Elizondo', cita: { en: 2, hora: 10 } } },
  'v2:portada': { visita2: true },
  // la lámina de antes de «Lo que nos contó»: --tecla ArrowRight --t … para verla entrar
  'v2:negocio': { visita2: { marcados: 3 }, pasos: AL_NEGOCIO },
  'v2:recap': { visita2: { marcados: 3, escena: 1 }, pasos: [['espera', 3600]] },
  'v2:recap-todas': { visita2: { marcados: 7, escena: 1 }, pasos: [['espera', 6600]] },
  'v2:sistema-todas': { visita2: { marcados: 7, escena: 2 }, pasos: [['espera', 1000]] },
  // las que siguen, cada una ya asentada. «-antes» es la misma sin su último paso: para verla entrar
  ...Object.fromEntries(
    ['sistema', 'precio', 'pago', 'decision', 'gracias'].flatMap((k, i) => {
      const pasos = [['espera', 1000]]
      const visita2 = { marcados: 3, banco: true, prueba: 7, escena: i + 2 }
      return [['v2:' + k, { visita2, pasos }], [`v2:${k}-antes`, { visita2: { ...visita2, escena: i + 1 }, pasos: i ? pasos : [['espera', 3600]] }], [`v2:${k}-tarjeta`, { visita2: { ...visita2, stripe: true }, pasos }]]
    }),
  ),
  // la página que se le manda al dueño, en cada uno de sus pasos
  ...Object.fromEntries(['para', 'para:pesa', 'para:resuelto', 'para:todo', 'para:cita'].map((k, i) => [k, { para: true, pasos: Array.from({ length: i }, () => [['clic', '.pa-sigue'], ['espera', 2600]]).flat() }])),
}

/** Qué estado es `que`: uno con nombre, «demo:<módulo>/<vista>», «v1:problema=<id>» (el diagnóstico
 *  con ese solo problema marcado), «para:problema=<id>» (la página del dueño con ese problema) o una
 *  ruta que empiece con /. */
function estadoDe(que, o = {}) {
  if (que.startsWith('demo:')) return { ruta: `/demo/${que.slice(5)}?n=${o.giro || 'restaurante'}&b=${encodeURIComponent(o.negocio || 'La Casona')}` }
  if (que.startsWith('para:problema=')) return { para: que.slice(14), pasos: [['clic', '.pa-sigue'], ['espera', 2600]] }
  if (que.startsWith('v1:problema=')) return { visita: { escena: 3, ids: [que.slice(12)], urgente: true } }
  return ESTADOS[que] || (/^[#/]/.test(que) ? { ruta: que.replace(/^#/, '') } : null)
}

/** Todas las demos que existen, como «demo:<módulo>/<vista>» (se le pregunta a la app). */
function listaDemos(p) {
  return p.evaluate(async () => {
    const { MODS } = await import('/src/demos/index.js')
    return Object.entries(MODS).flatMap(([m, d]) => Object.keys(d.vistas || {}).map((v) => `demo:${m}/${v}`))
  })
}

/** Hace una acción de las que se escriben en un estado o en la línea de comandos. Devuelve un texto si falló. */
async function hazPaso(p, [k, v, x], { deja = 1200 } = {}) {
  let falla = null
  // con una escena en 3D corriendo, el navegador de prueba no alcanza a ver el botón quieto: se toca directo
  if (k === 'clic')
    await p
      .locator(v)
      .first()
      .click({ timeout: 4000 })
      .catch(async () => {
        const pudo = await p.evaluate((q) => { const e = document.querySelector(q); e?.click(); return !!e }, v).catch(() => false)
        if (!pudo) falla = `no se pudo hacer clic en ${v}`
      })
  else if (k === 'tecla') await p.keyboard.press(v)
  else if (k === 'escribe') await p.locator(v).first().fill(x, { timeout: 4000 }).catch(() => (falla = `no se pudo escribir en ${v}`))
  if (k !== 'espera') await asentada(p)
  if (k === 'espera') await avanza(p, +v)
  else if (deja) await avanza(p, deja)
  return falla
}

/** Abre la página del dueño con los tres problemas más frecuentes de su giro y cita en dos días. */
async function entraPara(p, puerto, { nicho, negocio, problema }) {
  // su texto se desplaza con el movimiento suave del navegador, que no le hace caso al reloj de
  // mentira: aquí se mueve a mano para que en los videos dure lo que dura
  if (p.conReloj)
    await p.addInitScript(() => {
      const nativo = Element.prototype.scrollTo
      Element.prototype.scrollTo = function (a, ...mas) {
        if (a?.behavior !== 'smooth') return nativo.call(this, a, ...mas)
        const [de, t0] = [this.scrollTop, performance.now()]
        this.style.scrollSnapType = 'none'
        const va = (n) => {
          const k = Math.min(1, (n - t0) / 480)
          this.scrollTop = de + (a.top - de) * (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2)
          if (k < 1) requestAnimationFrame(va)
          else this.style.scrollSnapType = ''
        }
        requestAnimationFrame(va)
      }
    })
  const { arma } = await import('../../src/para/enlace.js')
  const n = (await import(`../../src/content/nichos/${nicho}.js`)).default
  const suyo = problema && n.problemas.find((x) => x.id === problema)
  if (problema && !suyo) throw new Error(`${nicho} no tiene el problema «${problema}»`)
  const van = [suyo, ...n.problemas.filter((x) => x.frecuente && x !== suyo)].filter(Boolean).slice(0, 4)
  const cita = new Date(FECHA_FIJA && p.conReloj ? FECHA_FIJA : Date.now())
  cita.setDate(cita.getDate() + 2)
  cita.setHours(10, 0, 0, 0)
  const enlace = arma({ negocio, contacto: 'Rosa', quienes: 'Dalí y Alex', giro: nicho, problema: van[0].id, solucion: van[0].rutas[0].sol, otros: van.slice(1).map((x) => x.id), cita: { inicio: cita.toISOString() } })
  await p.goto(`http://localhost:${puerto}/para/#${enlace}`)
  for (let k = 0; k < 80 && !(await p.$('.pa.ya')); k++) {
    await asentada(p, { calma: 40 })
    if (p.conReloj) await p.clock.runFor(16)
  }
}

/**
 * Lleva la página a un estado y lo deja asentado. `o.giro` y `o.negocio` dicen de quién es;
 * `o.pasos` son acciones de más; `o.sinUltima` no deja pasar el tiempo tras la última acción
 * (para fotografiar lo que viene cuadro por cuadro). Devuelve las fallas que hubo.
 */
async function ponEstado(p, puerto, que, o = {}) {
  const e = estadoDe(que, o)
  if (!e) throw new Error(`No conozco «${que}»`)
  const quien = { nicho: o.giro || 'restaurante', negocio: o.negocio || 'La Casona' }
  if (e.para) await entraPara(p, puerto, { ...quien, problema: e.para === true ? null : e.para })
  else if (e.visita) {
    await entra(p, puerto, '/crm')
    const x = await siembra(p, { ...quien, ...e.visita })
    await entra(p, puerto, `/visita/${x.visita}`, { nueva: true })
  } else if (e.visita2) {
    await entra(p, puerto, '/crm')
    const id = await siembraVisita2(p, { ...quien, ...(e.visita2 === true ? {} : e.visita2) })
    await entra(p, puerto, `/visita2/${id}`, { nueva: true })
  } else if (e.con) {
    await entra(p, puerto, '/crm/ajustes')
    const x = e.con === 'mes' ? await siembraMes(p) : await siembra(p, { ...quien, contacto: 'Rosa Elizondo', escena: 3, marcados: 3, urgente: true, conSolucion: true })
    await entra(p, puerto, typeof e.ruta === 'function' ? e.ruta(x) : e.ruta, { nueva: true })
  } else await entra(p, puerto, e.ruta)
  await Promise.race([p.evaluate(() => document.fonts.ready.then(() => 1)).catch(() => 0), new Promise((r) => setTimeout(r, 2500))])
  await asentada(p)
  if (!e.para) await avanza(p, 2600)
  const fallas = []
  const pasos = [...(e.pasos || []), ...(o.pasos || [])]
  for (let i = 0; i < pasos.length; i++) {
    const f = await hazPaso(p, pasos[i], { deja: o.sinUltima && i === pasos.length - 1 ? 0 : 1200 })
    if (f) fallas.push(f)
  }
  return fallas
}

/** Una foto que sale igual cada vez: fija el temblor del trazo y detiene lo que se mueve solo. */
async function fotoFija(p, archivo) {
  await p.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 4000 }).catch(() => {})
  // el trazo vivo se detiene en un segundo fijo, sin contar desde cuándo arrancó cada corto
  await p.evaluate(() => window.Trazo && window.Trazo.fija(100, true)).catch(() => {})
  // y Playwright lleva a su final las animaciones de CSS que queden corriendo
  await p.screenshot({ path: archivo, animations: 'disabled' })
}

/** Corre dentro de la página: qué se sale de la lámina que está a la vista (o de la página, si no hay lámina). */
function medir() {
  const lam = document.querySelector('.is-on .scene-inner') || document.querySelector('.is-on')
  const vw = document.documentElement.clientWidth
  if (!lam) return { titulo: document.title, num: '', fallas: document.documentElement.scrollWidth > vw + 1 ? ['la página se desplaza a lo ancho'] : [] }
  const caja = lam.getBoundingClientRect()
  // los límites de verdad: debajo de la barra de arriba y encima del pie (número y flechas)
  const techo = document.querySelector('.hud-top')?.getBoundingClientRect().bottom ?? caja.top
  const piso = document.querySelector('.hud-bottom')?.getBoundingClientRect().top ?? caja.bottom
  const fallas = []
  const nombre = (e) => (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName.toLowerCase())
  // un ancestro que recorta o desplaza se hace cargo de lo que no cabe adentro
  const recortado = (e) => {
    for (let a = e.parentElement; a && a !== lam.parentElement; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (s.overflowY !== 'visible' || s.overflowX !== 'visible') {
        const r = a.getBoundingClientRect()
        if (r.bottom <= piso + 3 && r.right <= vw + 1 && r.left >= -1) return true
      }
    }
    return false
  }
  for (const e of lam.querySelectorAll('*')) {
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue
    if (e.matches('.w, .wi, .ln, .period, [data-dot]') || e.closest('.w')) continue // las máscaras de los titulares
    const s = getComputedStyle(e)
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue
    const r = e.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) continue
    if (recortado(e)) continue
    const propio = getComputedStyle(lam)
    const desplaza = propio.overflowY !== 'visible'
    if (r.right > vw + 2 || r.left < -2) fallas.push(`${nombre(e)} se sale a lo ancho`)
    else if (!desplaza && r.bottom > piso + 2 && r.top < window.innerHeight) fallas.push(`${nombre(e)} tapa el pie`)
    else if (r.top < techo - 2 && r.bottom > 0 && !desplaza) fallas.push(`${nombre(e)} tapa la barra de arriba`)
  }
  if (document.documentElement.scrollWidth > vw + 1) fallas.push('la página se desplaza a lo ancho')
  return {
    num: document.querySelector('.hud-num')?.textContent || '',
    titulo: document.querySelector('.hud-title')?.textContent || '',
    fallas: [...new Set(fallas)].slice(0, 6),
  }
}

/**
 * Junta varias fotos en una sola imagen. `fotos` es [[archivo, rótulo], …]; los archivos tienen
 * que estar en la misma carpeta que `salida`.
 */
async function hojaDeContacto(b, fotos, salida, { cols = 4, celda = 360 } = {}) {
  const dir = path.dirname(salida)
  const h = await b.newPage({ viewport: { width: cols * (celda + 12) + 12, height: 400 }, deviceScaleFactor: 1 })
  const html = `<body style="margin:0;background:#222;font:12px system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},${celda}px);gap:12px;padding:12px;align-items:start">${fotos
    .map(([f, r]) => `<figure style="margin:0"><img src="${path.basename(f)}" style="width:100%;display:block"><figcaption style="padding:3px 0">${r}</figcaption></figure>`)
    .join('')}</div></body>`
  const pagina = path.join(dir, `_hoja-${path.basename(salida)}.html`)
  fs.writeFileSync(pagina, html)
  await h.goto('file://' + pagina)
  await h.waitForFunction(() => [...document.images].every((i) => i.complete))
  await h.screenshot({ path: salida, fullPage: true })
  await h.close()
  fs.rmSync(pagina, { force: true })
}

/**
 * Una hoja por renglones: `filas` es [{ rotulo, fotos: [{ f, rotulo, caja? }] }]. Todas las fotos
 * quedan del mismo alto, así una de laptop y una de teléfono caben lado a lado. `caja` es
 * [x, y, ancho, alto] en pixeles de la foto y se marca con un recuadro rojo.
 */
async function hojaPorFilas(b, filas, salida, { alto = 400, ancho = 1560 } = {}) {
  const dir = path.dirname(salida)
  const tam = (f) => {
    const d = fs.readFileSync(f)
    return [d.readUInt32BE(16), d.readUInt32BE(20)]
  }
  const foto = ({ f, rotulo = '', caja }) => {
    const [w, h] = tam(f)
    const marca = caja
      ? `<i style="position:absolute;left:${(100 * caja[0]) / w}%;top:${(100 * caja[1]) / h}%;width:${(100 * caja[2]) / w}%;height:${(100 * caja[3]) / h}%;outline:2px solid #ff3b30;outline-offset:3px"></i>`
      : ''
    const rel = path.relative(dir, f).split(path.sep).map(encodeURIComponent).join('/')
    return `<figure style="margin:0"><div style="position:relative;height:${alto}px;aspect-ratio:${w}/${h}"><img src="${rel}" style="height:100%;display:block">${marca}</div><figcaption style="padding:3px 0;color:#bbb">${rotulo}</figcaption></figure>`
  }
  const html = `<body style="margin:0;background:#1b1b1b;font:12px system-ui;color:#fff;padding:12px">${filas
    .map((fila) => `${fila.rotulo ? `<p style="margin:10px 0 6px;font-size:14px;font-weight:600">${fila.rotulo}</p>` : ''}<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">${fila.fotos.map(foto).join('')}</div>`)
    .join('')}</body>`
  const pag = path.join(dir, `_hoja-${path.basename(salida)}.html`)
  fs.writeFileSync(pag, html)
  const h = await b.newPage({ viewport: { width: ancho, height: 400 }, deviceScaleFactor: 1 })
  await h.goto('file://' + pag)
  await h.waitForFunction(() => [...document.images].every((i) => i.complete))
  await h.screenshot({ path: salida, fullPage: true })
  await h.close()
  fs.rmSync(pag, { force: true })
}

/** Corre `fn` sobre cada cosa de la lista, de a `n` a la vez. */
async function enTandas(lista, n, fn) {
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(n, lista.length) }, async () => {
      while (i < lista.length) {
        const k = i++
        await fn(lista[k], k)
      }
    }),
  )
}

/** Se asegura de que haya un servidor de desarrollo en ese puerto: si no, lo levanta y lo deja. */
async function servidor(puerto = 5180) {
  const vivo = async () => {
    try {
      return (await fetch(`http://localhost:${puerto}/`)).ok
    } catch {
      return false
    }
  }
  if (await vivo()) return puerto
  spawn('npx', ['vite', '--port', String(puerto), '--strictPort'], { stdio: 'ignore', detached: true, cwd: path.resolve(__dirname, '../..') }).unref()
  for (let k = 0; k < 80; k++) {
    if (await vivo()) return puerto
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error(`no se pudo levantar el servidor en el puerto ${puerto}`)
}

/** Elige un giro en «Nueva visita»: a la vista solo salen los más usados, los demás están en «Ver todos». */
async function eligeGiro(p, giro) {
  const b = p.locator(`[data-nicho="${giro}"]`)
  if (!(await b.count())) await p.locator('[data-todos]').click()
  await b.click()
}

module.exports = { eligeGiro, TAM, FECHA_FIJA, ESTADOS, navegador, pagina, avanza, entra, siembra, siembraVisita2, estadoDe, listaDemos, hazPaso, siembraMes, ponEstado, fotoFija, quieta, asentada, medir, hojaDeContacto, hojaPorFilas, enTandas, servidor }
