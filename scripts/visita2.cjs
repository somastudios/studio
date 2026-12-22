// Recorre la segunda visita con datos de ejemplo y captura cada escena.
//   node scripts/visita2.cjs <puerto> <carpeta-de-salida> [con-url]
const { chromium } = require('playwright')
const { avanza } = require('./lib/soma.cjs')
const fs = require('fs')

;(async () => {
  const [puerto, salida, conUrl] = process.argv.slice(2)
  fs.mkdirSync(salida, { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 })
  p.conReloj = true
  await p.clock.install() // el tiempo se adelanta con avanza(): ver scripts/lib/soma.cjs
  const errores = []
  p.on('pageerror', (e) => errores.push('error: ' + e.message))
  p.on('console', (m) => m.type() === 'error' && !/supabase|Failed to load|ERR_|net::/i.test(m.text()) && errores.push('consola: ' + m.text()))
  await p.addInitScript(() => {
    try {
      localStorage.setItem('soma.local', '1')
      localStorage.setItem('soma.nombre', 'Dalí')
    } catch {} // about:blank no tiene localStorage
  })
  await p.goto(`http://localhost:${puerto}/#/crm`)
  await avanza(p, 700)
  const id = await p.evaluate(async (url) => {
    const { store } = await import('/src/data/store.js')
    const a = store.guardar('prospectos', { negocio: 'La Casona', nicho: 'restaurante', etapa: 'demo', contacto: 'Rosa Elizondo', telefono: '523411234567' })
    // la cita que se apartó el primer día: hoy, a las cinco
    const hoy = new Date(); hoy.setHours(17, 0, 0, 0)
    store.guardar('citas', { prospecto_id: a.id, tipo: 'visita2', inicio: hoy.toISOString(), minutos: 45, lugar: 'La Casona', estado: 'pendiente', por_mensaje: false })
    const v = store.guardar('visitas', { prospecto_id: a.id, tipo: 1, inicio: new Date(Date.now() - 7 * 864e5).toISOString(), presentadores: ['dali'], estado: 'terminada' })
    store.guardar('hallazgos', { prospecto_id: a.id, visita_id: v.id, area: 'atencion', problema_id: 'servicio-lento', titulo: 'El servicio en mesa es lento', elegida: 'comandero', nota: 'En domingo no se dan abasto', estado: 'explorado', orden: 0 })
    store.guardar('hallazgos', { prospecto_id: a.id, visita_id: v.id, area: 'inventarios', problema_id: 'se-acaba-insumo', titulo: 'Se acaban ingredientes sin aviso', elegida: 'inventario-alertas', estado: 'explorado', orden: 1 })
    store.guardar('hallazgos', { prospecto_id: a.id, visita_id: v.id, area: 'organizacion', problema_id: 'comandas-perdidas', titulo: 'Las comandas se pierden o llegan mal', a_medida: true, estado: 'explorado', orden: 2 })
    store.guardar('propuestas', { prospecto_id: a.id, titulo: 'Sistema para La Casona', demo_url: url || null, incluye: ['Comandas en el celular para 6 meseros', 'Pantalla de cocina', 'Inventario con alertas por WhatsApp', 'Capacitación al equipo'], precio_contado: 18000, precio_mensual: 1800, desc_6: 10, desc_12: 20, prueba_dias: 7, mantenimiento: 'Soporte y correcciones sin costo durante 3 meses.', estado: 'lista' })
    store.ponAjuste('banco', { titular: 'Soma Studio', banco: 'BBVA', clabe: '012 345 6789 0123 4567', cuenta: '' })
    return a.id
  }, conUrl ? `http://localhost:${puerto}/#/demo/comandero/mesas?n=restaurante&b=La%20Casona` : '')
  let n = 0
  const foto = async (nombre, espera = 2800) => {
    await avanza(p, espera)
    await p.screenshot({ path: `${salida}/${String(n++).padStart(2, '0')}-${nombre}.png` })
  }
  // Se abre de cero para que la app lea lo que se sembró: con recargas en caliente, el import
  // de arriba puede ser otra copia del módulo y la app no lo vería.
  await p.goto('about:blank')
  await p.goto(`http://localhost:${puerto}/#/visita2/${id}`)
  await p.waitForSelector('#stage .is-on', { timeout: 15000 })
  await foto('portada', 3200)
  // la portada espera un toque: arranca la intro y otro toque la salta
  await p.keyboard.press('ArrowRight'); await avanza(p, 700)
  await p.keyboard.press('ArrowRight'); await avanza(p, 500)
  await p.keyboard.press('ArrowRight'); await foto('portada-negocio', 2200)
  await p.keyboard.press('ArrowRight'); await foto('recap', 3200)
  // «Su sistema»: una pieza a la vez y, al final, lo que incluye
  const flecha = async (k, espera) => { await p.keyboard.press(k); await avanza(p, espera, { fino: true }) }
  const sistema = () => p.evaluate(() => {
    const l = document.querySelector('#stage .is-on')
    const ve = (e) => !!e && getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > 0.95
    const pasos = [...l.querySelectorAll('.ws-paso')]
    const paso = pasos.findIndex(ve)
    return { pasos: pasos.length, paso, aparatos: l.querySelectorAll('.ws-ap').length, afuera: ve(l.querySelector('.ws-ap')), boton: ve(pasos[paso]?.querySelector('.ws-acc')) }
  })
  const espera = async (que, quiero) => {
    const hay = await sistema()
    for (const k in quiero) if (hay[k] !== quiero[k]) errores.push(`sistema, ${que}: ${k} es ${hay[k]} y debía ser ${quiero[k]}`)
    return hay
  }
  await flecha('ArrowRight', 2300)
  const { pasos } = await espera('a media película', { paso: 0, afuera: false, boton: false })
  await flecha('ArrowRight', 900)
  await espera('al brincársela', { paso: 0, aparatos: 1, afuera: true, boton: true })
  await foto('sistema-1', 300)
  await p.keyboard.press('d'); await avanza(p, 900)
  if (!(await p.locator('.capa-demo').count())) errores.push('sistema: la tecla D no lo abre en grande')
  await p.keyboard.press('Escape'); await avanza(p, 900)
  if (await p.locator('.capa-demo').count()) errores.push('sistema: Escape no cierra lo que se abrió en grande')
  for (let k = 1; k < pasos; k++) {
    await flecha('ArrowRight', 5200)
    const todo = k === pasos - 1
    await espera(`paso ${k + 1}`, { paso: k, aparatos: todo ? 0 : 1, ...(todo ? {} : { afuera: true, boton: true }) })
    await foto(`sistema-${k + 1}`, 0)
  }
  await flecha('ArrowLeft', 2600)
  await espera('de regreso', { paso: pasos - 2, aparatos: 1, afuera: true, boton: true })
  await flecha('ArrowRight', 900); await flecha('ArrowRight', 300)
  await p.keyboard.press('ArrowRight'); await foto('precio')
  if (!(await p.locator('.is-on [data-plazo]').count())) errores.push('después de «Su sistema» no sigue el precio')
  await flecha('ArrowLeft', 2600)
  await espera('al volver del precio', { paso: pasos - 1, aparatos: 0 })
  await p.keyboard.press('ArrowRight'); await avanza(p, 2800)
  await p.locator('[data-plazo="12"]').click().catch((e) => errores.push('plazo: ' + e.message.split('\n')[0]))
  await foto('precio-12', 700)
  await p.keyboard.press('ArrowRight'); await foto('pago')
  await p.keyboard.press('ArrowRight'); await avanza(p, 1800)
  // El espacio en construcción (si está encendido en src/config.js).
  if (await p.locator('.ve-obra').count()) { await foto('espacio-entrega', 900); await p.keyboard.press('ArrowRight') }
  await foto('decision')
  await p.locator('[data-op="mensual"]').click().catch((e) => errores.push('decision: ' + e.message.split('\n')[0]))
  await foto('decision-elegida', 1000)
  await p.keyboard.press('ArrowRight'); await foto('cierre', 3200)
  await p.locator('[data-act="salir"]').first().click()
  await foto('crm-propuesta', 1000)
  await p.locator('[data-activar]').click().catch((e) => errores.push('activar: ' + e.message.split('\n')[0]))
  await foto('crm-activado', 900)
  const fin = await p.evaluate(async (id) => {
    const { store } = await import('/src/data/store.js')
    return { etapa: store.uno('prospectos', id).etapa, propuesta: store.lista('propuestas', { prospecto_id: id })[0].estado, membresias: store.lista('membresias', { prospecto_id: id }).map((m) => `${m.modalidad} ${m.monto} vence ${m.vence}`) }
  }, id)
  console.log(JSON.stringify(fin))
  console.log(errores.length ? errores.join('\n') : 'sin errores')
  await b.close()
})()
