// La página del dueño, de punta a punta: la abre como la abriría él y la recorre con su botón.
//   node scripts/para.cjs <puerto> [carpeta para las capturas]
// Revisa, en cinco tamaños: que no truene, que cada texto quepa sin tapar el botón, que el botón no
// se mueva, y que lleguen el giro con local, el que no, el problema escrito a mano, la cita por
// mensaje, la que ya pasó, el enlace cortado, la muestra y movimiento reducido.
const { chromium } = require('playwright')
const path = require('path')
const [, , puerto = '5180', dir = ''] = process.argv
const URL_ = `http://localhost:${puerto}/para/`

const manana = (d, h = 10) => {
  const f = new Date()
  f.setDate(f.getDate() + d)
  f.setHours(h, 0, 0, 0)
  return f.toISOString()
}

;(async () => {
  const { arma } = await import(path.join(__dirname, '../src/para/enlace.js'))
  const nicho = async (g) => (await import(path.join(__dirname, `../src/content/nichos/${g}.js`))).default
  const delGiro = async (g, i = 0) => {
    const n = await nicho(g)
    const p = n.problemas
    return { giro: g, problema: p[i].id, solucion: p[i].rutas[0].sol, otros: [p[i + 1], p[i + 2], p[i + 3]].filter(Boolean).map((x) => x.id) }
  }
  const base = { negocio: 'La Casona', contacto: 'Rosa Pérez', quienes: 'Dalí y Alex', cita: { inicio: manana(2) } }
  const TAM = { 'cel-chico': [360, 640], cel: [390, 844], 'tab-v': [820, 1180], lap: [1280, 720], 1920: [1920, 1080] }
  const CASOS = [
    ['restaurante', 'cel', { ...base, ...(await delGiro('restaurante')) }],
    ['restaurante', 'cel-chico', { ...base, negocio: 'Restaurante Los Girasoles', ...(await delGiro('restaurante', 2)) }],
    ['bar', 'lap', { ...base, contacto: '', cita: { por_mensaje: true }, ...(await delGiro('bar')) }],
    ['taqueria', 'tab-v', { ...base, cita: null, ...(await delGiro('taqueria')) }],
    ['cafeteria', '1920', { ...base, quienes: 'Alex', cita: { inicio: manana(-3) }, ...(await delGiro('cafeteria')) }],
    ['sin local', 'cel', { ...base, negocio: 'Barbería Don Beto', ...(await delGiro('barberia')) }],
    ['sin local', 'cel-chico', { ...base, negocio: 'Consultorio Santa María', ...(await delGiro('consultorio')) }],
    ['escrito a mano', 'lap', { ...base, giro: 'restaurante', problema: null, titulo: 'Se me va la luz y no puedo cobrar', solucion: null, otros: [] }],
    ['cortado', 'cel', null],
    ['reducido', 'cel', { ...base, ...(await delGiro('restaurante')) }, { reducedMotion: 'reduce' }],
  ]
  const b = await chromium.launch()
  const fallas = []
  const una = async ([nombre, tam, d, extra = {}]) => {
    const [width, height] = TAM[tam]
    const c = await b.newContext({ viewport: { width, height }, hasTouch: width < 900, isMobile: width < 900, ...extra })
    const p = await c.newPage()
    const mal = (t) => fallas.push(`${nombre} (${tam}): ${t}`)
    p.on('pageerror', (e) => mal('truena: ' + e.message))
    p.on('console', (m) => m.type() === 'error' && mal('consola: ' + m.text().slice(0, 160)))
    await p.goto(URL_ + (d ? '#' + arma(d) : '#La-Casona/Rosa/Alex/1cvbm'))
    await p.waitForSelector('.pa.ya', { timeout: 20000 })
    const pasos = await p.$$eval('.pa-paso', (s) => s.map((x) => x.dataset.paso))
    const van = !d ? 1 : d.otros.length ? 5 : 4
    if (pasos.length !== van) mal(`salieron ${pasos.length} pasos en vez de ${van}: ${pasos}`)
    let lugar = null
    for (const [i, id] of pasos.entries()) {
      if (i) {
        await p.click('.pa-sigue')
        await p.waitForFunction((x) => document.querySelector('.pa').dataset.paso === x, id, { timeout: 4000 }).catch(() => mal(`el botón no llegó a «${id}»`))
        await p.waitForFunction((x) => {
          const s = document.querySelector(`[data-paso="${x}"].pa-paso`)
          const suelo = parseFloat(getComputedStyle(document.querySelector('.pa')).getPropertyValue('--suelo')) || 0
          return Math.abs(s.getBoundingClientRect().top - suelo) < 2
        }, id, { timeout: 4000 }).catch(() => mal(`«${id}» no quedó en su lugar`))
      }
      const r = await p.evaluate((x) => {
        const s = document.querySelector(`[data-paso="${x}"].pa-paso`)
        const boton = document.querySelector('.pa-sigue')
        const q = boton.getBoundingClientRect()
        const suelo = parseFloat(getComputedStyle(document.querySelector('.pa')).getPropertyValue('--suelo')) || 0
        const hijos = [...s.children].map((e) => e.getBoundingClientRect())
        return { fondo: Math.max(...hijos.map((h) => h.bottom)), derecha: Math.max(...hijos.map((h) => h.right)), arriba: Math.min(...hijos.map((h) => h.top)), suelo, boton: boton.disabled ? null : [Math.round(q.left), Math.round(q.top)] }
      }, id)
      const tope = r.boton ? r.boton[1] : height
      if (r.fondo > tope + 1) mal(`«${id}» no cabe: le faltan ${Math.round(r.fondo - tope)} px`)
      if (r.derecha > width) mal(`«${id}» se sale por la derecha`)
      if (r.boton && lugar && String(lugar) !== String(r.boton)) mal(`el botón se movió de ${lugar} a ${r.boton}`)
      lugar ||= r.boton
      if (dir) {
        await p.waitForTimeout(id === 'cita' ? 5600 : id === 'hola' ? 700 : 2600)
        await p.screenshot({ path: path.join(dir, `para-${nombre.replace(/ /g, '-')}-${tam}-${i}-${id}.png`) })
      }
      // la muestra abre, y al volver sigue en el mismo paso
      if (id === 'resuelto' && nombre === 'restaurante' && tam === 'cel') {
        await p.click('[data-prueba]')
        const f = await (await p.waitForSelector('.pa-demo iframe')).contentFrame()
        await f.waitForSelector('.demo-suelta-zona > *', { timeout: 15000 }).catch(() => mal('la muestra no abrió'))
        if (await f.locator('a[href="#/demos"]').count()) mal('la muestra le ofrece al dueño el catálogo de demos')
        if (dir) await p.waitForTimeout(900), await p.screenshot({ path: path.join(dir, 'para-muestra.png') })
        await p.goBack()
        await p.waitForSelector('.pa-demo', { state: 'detached', timeout: 3000 }).catch(() => mal('atrás no cerró la muestra'))
        if ((await p.getAttribute('.pa', 'data-paso')) !== 'resuelto') mal('al volver de la muestra perdió su lugar')
      }
    }
    if (nombre === 'cafeteria' && /Volvemos/.test(await p.textContent('.pa-texto'))) mal('sigue anunciando una cita que ya pasó')
    await c.close()
  }
  // de dos en dos: con más, el navegador se atora y los tiempos dejan de ser de fiar
  const cola = [...CASOS]
  await Promise.all([0, 1].map(async () => {
    while (cola.length) {
      const caso = cola.shift()
      await una(caso).catch((e) => fallas.push(`${caso[0]} (${caso[1]}): ${e.message.split('\n')[0]}`))
    }
  }))
  await b.close()
  if (fallas.length) return console.log(fallas.join('\n')), process.exit(1)
  console.log(`La página del dueño está bien: ${CASOS.length} casos, 5 tamaños.`)
})()
