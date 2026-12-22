// Fotografía todas las demos en varios giros y arma una hoja por giro, para revisar de un
// vistazo si cada pantalla habla el idioma de ese negocio.
//   node scripts/demos.cjs <puerto> <carpeta> [giros separados por coma] [módulos separados por coma]
// Deja <carpeta>/<giro>/<modulo>-<vista>.png y <carpeta>/hoja-<giro>.png.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

;(async () => {
  const [puerto, salida, giros = 'restaurante,barberia,abarrotes', solo = ''] = process.argv.slice(2)
  const dir = path.resolve(salida)
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: 1 })
  const errores = []
  let donde = ''
  p.on('pageerror', (e) => errores.push(`${donde}: ${e.message}`))
  await p.addInitScript(() => {
    localStorage.setItem('soma.local', '1')
    localStorage.setItem('soma.nombre', 'Prueba')
  })
  await p.goto(`http://localhost:${puerto}/#/crm`)
  await p.waitForTimeout(800)
  let demos = await p.evaluate(async () => {
    const { MODS } = await import('/src/demos/index.js')
    return Object.values(MODS).flatMap((m) => Object.keys(m.vistas).map((v) => `${m.id}/${v}`))
  })
  if (solo) demos = demos.filter((d) => solo.split(',').includes(d.split('/')[0]))
  const NOMBRE = { restaurante: 'La Casona', barberia: 'Barbería Don Beto', abarrotes: 'Abarrotes Lupita', taqueria: 'Tacos El Güero', consultorio: 'Consultorio Ríos', hotel: 'Hotel Mirador' }
  for (const giro of giros.split(',')) {
    fs.mkdirSync(`${dir}/${giro}`, { recursive: true })
    const celdas = []
    for (const d of demos) {
      donde = `${d} (${giro})`
      await p.goto(`http://localhost:${puerto}/#/demo/${d}?n=${giro}&b=${encodeURIComponent(NOMBRE[giro] || 'Negocio de Prueba')}&dentro=1`)
      await p.waitForTimeout(700)
      const f = `${dir}/${giro}/${d.replace('/', '-')}.png`
      await p.screenshot({ path: f })
      celdas.push(`<div style="position:relative"><img src="file://${f}" style="width:100%;display:block"><b style="position:absolute;left:4px;top:3px;background:#216fff;color:#fff;padding:1px 6px">${d}</b></div>`)
    }
    fs.writeFileSync(`${dir}/_${giro}.html`, `<body style="margin:0;background:#888;font:13px sans-serif"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px">${celdas.join('')}</div></body>`)
    const h = await b.newPage({ viewport: { width: 1800, height: 600 } })
    await h.goto(`file://${dir}/_${giro}.html`)
    await h.waitForTimeout(400)
    await h.screenshot({ path: `${dir}/hoja-${giro}.png`, fullPage: true })
    await h.close()
    console.log(`${giro}: ${demos.length} demos`)
  }
  console.log(errores.length ? errores.join('\n') : 'sin errores')
  await b.close()
})()
