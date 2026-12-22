// La propuesta que abre el cliente con su enlace, de punta a punta, con un servidor de mentira.
//   node scripts/propuesta.cjs <puerto> [carpeta para las capturas]
// Revisa, en cinco tamaños: que no truene, que cada paso quepa sin tapar el botón, que el botón no se
// mueva, que al elegir cómo pagar el mensaje salga con eso, y los casos raros: sin precios, ya
// aceptada, vencida, la que no existe, sin señal y la vista previa del equipo.
const { chromium } = require('playwright')
const path = require('path')
const [, , puerto = '5180', dir = ''] = process.argv
const ID = '4b1e2c3d-5a6f-4b7c-8d9e-0f1a2b3c4d5e'
const en = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10)
const BASE = {
  id: ID, estado: 'presentada', titulo: 'Sistema para La Casona', resumen: 'Comandas en el celular de cada mesero, con la cocina y la barra viendo lo mismo.',
  modulos: ['comandero', 'mesas-con-dueno', 'agotados-en-vivo'], incluye: ['Comandero en el celular', 'Mapa de mesas', 'Agotados en vivo', 'Corte del día'],
  demo_url: null, precio_contado: 18000, precio_mensual: 1500, desc_6: 10, desc_12: 20, prueba_dias: 7, mantenimiento: null, vigencia: en(12), modalidad: null,
  negocio: 'La Casona', nicho: 'restaurante', contacto: 'Rosa Pérez', soma: { whatsapp: '3411234567' },
}
const TAM = { 'cel-chico': [360, 640], cel: [390, 844], 'tab-v': [820, 1180], lap: [1280, 720], 1920: [1920, 1080] }
const LARGA = ['Comandero en el celular de cada mesero', 'Mapa de mesas con su encargado', 'Agotados en vivo para cocina y barra', 'Turno de cada comanda en la cola', 'Merma de un toque, con su motivo', 'Propinas al corte', 'Tareas de cierre repartidas', 'La cuenta con quien trae la terminal', 'Reporte del día en su teléfono']

// nombre, tamaño, lo que contesta el servidor («corta» = sin señal), lo que se espera, opciones
const CASOS = [
  ['completa', 'cel', BASE, { pasos: 6, elige: 'semestral', dice: /6 meses/ }],
  ['larga', 'cel-chico', { ...BASE, negocio: 'Restaurante y Marisquería Los Girasoles', titulo: 'Sistema para Restaurante y Marisquería Los Girasoles', incluye: LARGA, contacto: 'María Guadalupe' }, { pasos: 7, elige: 'contado', dice: /un solo pago/ }],
  ['su sistema', 'lap', { ...BASE, contacto: null, demo_url: 'casona.ejemplo.mx', incluye: LARGA.slice(0, 6), nicho: 'bar' }, { pasos: 6, elige: 'mensual', dice: /mes a mes/ }],
  ['un pago', 'tab-v', { ...BASE, precio_mensual: null, prueba_dias: 0, modulos: [], vigencia: en(-3), mantenimiento: 'Un año de soporte incluido, después $900 al año.' }, { pasos: 5, elige: 'contado', dice: /un solo pago/ }],
  ['aceptada', '1920', { ...BASE, estado: 'aceptada', modalidad: 'anual' }, { pasos: 6 }],
  ['sin precio', 'cel', { ...BASE, precio_contado: null, precio_mensual: null, soma: null, resumen: null, nicho: 'barberia', modulos: null }, { pasos: 4 }],
  ['reducido', 'cel', BASE, { pasos: 6, elige: 'anual', dice: /12 meses/ }, { reducedMotion: 'reduce' }],
  ['no existe', 'cel', null, { solo: /^No encontramos/ }],
  ['sin señal', 'lap', 'corta', { solo: /^No pudimos abrir/ }],
  ['previa', 'cel', null, { pasos: 6, previa: true, elige: 'mensual', dice: /mes a mes/ }],
]

;(async () => {
  const b = await chromium.launch()
  const fallas = []
  const una = async ([nombre, tam, contesta, van, extra = {}]) => {
    const [width, height] = TAM[tam]
    const c = await b.newContext({ viewport: { width, height }, hasTouch: width < 900, isMobile: width < 900, ...extra })
    const p = await c.newPage()
    const mal = (t) => fallas.push(`${nombre} (${tam}): ${t}`)
    p.on('pageerror', (e) => mal('truena: ' + e.message))
    p.on('console', (m) => m.type() === 'error' && contesta !== 'corta' && mal('consola: ' + m.text().slice(0, 160)))
    await p.route('**/rest/v1/rpc/propuesta_ver', (r) => (contesta === 'corta' ? r.abort() : r.fulfill({ json: contesta })))
    if (van.previa)
      await p.addInitScript(([q, id]) => {
        localStorage.setItem('soma.db.propuestas', JSON.stringify([{ ...q, id, prospecto_id: 'p1', enviada: null }]))
        localStorage.setItem('soma.db.prospectos', JSON.stringify([{ id: 'p1', negocio: q.negocio, nicho: q.nicho, contacto: q.contacto }]))
        localStorage.setItem('soma.db.ajustes', JSON.stringify([{ id: 'contacto', valor: q.soma }]))
      }, [BASE, ID])
    await p.goto(`http://localhost:${puerto}/propuesta/#${ID}`)
    const foto = async (como, ms) => dir && (await p.waitForTimeout(ms), await p.screenshot({ path: path.join(dir, `prop-${nombre.replace(/ /g, '-')}-${tam}-${como}.png`) }))
    if (van.solo) {
      await p.waitForFunction((re) => new RegExp(re).test(document.querySelector('.pr-solo h1')?.textContent || ''), van.solo.source, { timeout: 12000 }).catch(() => mal('no lo dice'))
      await foto('solo', 300)
      return c.close()
    }
    await p.waitForSelector('.pa.ya .pa-paso', { timeout: 20000 })
    if (van.previa && !(await p.locator('.pr-previa').count())) mal('no avisa que es vista previa')
    const pasos = await p.$$eval('.pa-paso', (s) => s.map((x) => x.dataset.paso))
    if (pasos.length !== van.pasos) mal(`salieron ${pasos.length} pasos en vez de ${van.pasos}: ${pasos}`)
    let lugar = null
    for (const [i, id] of pasos.entries()) {
      if (i) {
        await p.click('.pa-sigue')
        await p.waitForFunction((x) => {
          const s = document.querySelector(`[data-paso="${x}"].pa-paso`)
          const suelo = parseFloat(getComputedStyle(document.querySelector('.pa')).getPropertyValue('--suelo')) || 0
          return document.querySelector('.pa').dataset.paso === x && Math.abs(s.getBoundingClientRect().top - suelo) < 2
        }, id, { timeout: 5000 }).catch(() => mal(`el botón no llegó a «${id}»`))
      }
      if (id === 'pago' && van.elige) {
        await p.waitForTimeout(700)
        await p.click(`[data-op="${van.elige}"]`)
        if ((await p.getAttribute(`[data-op="${van.elige}"]`, 'aria-checked')) !== 'true') mal('no quedó elegida')
      }
      const r = await p.evaluate((x) => {
        const s = document.querySelector(`[data-paso="${x}"].pa-paso`)
        const boton = document.querySelector('.pa-sigue')
        const q = boton.getBoundingClientRect()
        const hijos = [...s.children].filter((e) => !e.hidden).map((e) => e.getBoundingClientRect())
        return { fondo: Math.max(...hijos.map((h) => h.bottom)), derecha: Math.max(...hijos.map((h) => h.right)), boton: boton.disabled ? null : [Math.round(q.left), Math.round(q.top)], entera: document.querySelector('.pa').classList.contains('pa-final') }
      }, id)
      const tope = r.boton ? r.boton[1] : height
      if (r.fondo > tope + 1) mal(`«${id}» no cabe: le faltan ${Math.round(r.fondo - tope)} px`)
      if (!r.boton && !r.entera) mal(`«${id}» sale borrado abajo`)
      if (r.derecha > width) mal(`«${id}» se sale por la derecha`)
      if (r.boton && lugar && String(lugar) !== String(r.boton)) mal(`el botón se movió de ${lugar} a ${r.boton}`)
      lugar ||= r.boton
      await foto(`${i}-${id}`, id === 'hola' ? 900 : id === 'pago' && van.elige ? 700 : 2300)
      if (id === 'prueba' && nombre === 'completa') {
        await p.locator('[data-prueba]').first().click()
        const f = await (await p.waitForSelector('.pa-demo iframe')).contentFrame()
        await f.waitForSelector('.demo-suelta-zona > *', { timeout: 15000 }).catch(() => mal('la muestra no abrió'))
        await p.goBack()
        await p.waitForSelector('.pa-demo', { state: 'detached', timeout: 3000 }).catch(() => mal('atrás no cerró la muestra'))
      }
    }
    if (van.elige) {
      const href = decodeURIComponent((await p.getAttribute('[data-si]', 'href')) || '')
      if (!/^https:\/\/wa\.me\/52?1?3411234567\?text=/.test(href) || !van.dice.test(href)) mal('el mensaje sale «' + href + '»')
      // el punto se queda junto a lo que eligió
      await p.waitForTimeout(1900)
      const lejos = await p.evaluate(() => {
        const m = (e) => ((r) => [r.left + r.width / 2, r.top + r.height / 2])(e.getBoundingClientRect())
        const [a, b_] = [m(document.querySelector('.pr-elegido .pr-aro')), m(document.querySelector('#dot > *'))]
        return Math.hypot(a[0] - b_[0], a[1] - b_[1])
      })
      if (lejos > 3) mal(`el punto quedó a ${Math.round(lejos)} px de lo que eligió`)
    }
    await c.close()
  }
  // de tres en tres: con más, el navegador se atora y los tiempos dejan de ser de fiar
  const cola = [...CASOS]
  await Promise.all([0, 1, 2].map(async () => {
    while (cola.length) {
      const caso = cola.shift()
      await una(caso).catch((e) => fallas.push(`${caso[0]} (${caso[1]}): ${e.message.split('\n')[0]}`))
    }
  }))
  await b.close()
  if (fallas.length) return console.log(fallas.join('\n')), process.exit(1)
  console.log(`La propuesta está bien: ${CASOS.length} casos, 5 tamaños.`)
})()
