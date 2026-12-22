// Prueba el configurador de operación del CRM de punta a punta, en un navegador:
// llena mesas, arrastra una, la renombra, agrega equipo, pega una carta, cambia una regla,
// recarga y revisa que todo se guardó y que la demo enseña esos datos.
//   node scripts/configurador.cjs <puerto> <carpeta>
// Deja capturas en <carpeta> (laptop y teléfono) y sale con código 1 si algo falla.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

;(async () => {
  const [puerto, salida] = process.argv.slice(2)
  const dir = path.resolve(salida)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch()
  const fallas = []
  const errores = []
  const revisa = (ok, que) => (ok ? null : fallas.push(que))

  const p = await b.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 })
  p.on('pageerror', (e) => errores.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('soma.local', '1')
    localStorage.setItem('soma.nombre', 'Prueba')
  })
  await p.goto(`http://localhost:${puerto}/#/crm`)
  await p.waitForTimeout(700)
  const id = await p.evaluate(async () => {
    const { store } = await import('/src/data/store.js')
    return store.guardar('prospectos', { negocio: 'Casa de Prueba', nicho: 'restaurante', etapa: 'nuevo' }).id
  })
  const guardada = () =>
    p.evaluate(async (i) => {
      const { store } = await import('/src/data/store.js')
      return store.uno('prospectos', i).operacion || null
    }, id)

  // ── desde el expediente se llega por la pestaña ──
  await p.goto(`http://localhost:${puerto}/#/crm/prospecto/${id}`)
  await p.waitForTimeout(500)
  await p.locator('[data-tab="operacion"]').click()
  await p.waitForTimeout(500)
  revisa((await p.locator('.mp .mp-mesa').count()) === 8, 'la plantilla debía traer 8 mesas')
  revisa((await guardada()) === null, 'sin cambios no debe guardarse nada')

  // ── mesas: 12, acomodadas, una arrastrada y renombrada ──
  const t0 = Date.now()
  await p.locator('[data-cuantas-n]').fill('12')
  await p.locator('[data-cuantas-n]').blur()
  await p.waitForTimeout(150)
  revisa((await p.locator('.mp .mp-mesa').count()) === 12, 'debían quedar 12 mesas')
  await p.locator('[data-acomodar]').click()
  await p.waitForTimeout(200)
  await p.locator('.capa button', { hasText: 'Acomodar' }).last().click()
  await p.waitForTimeout(300)
  const caja = await p.locator('.mp').boundingBox()
  const mesa = await p.locator('.mp-mesa').nth(2).boundingBox()
  await p.mouse.move(mesa.x + mesa.width / 2, mesa.y + mesa.height / 2)
  await p.mouse.down()
  await p.mouse.move(caja.x + caja.width * 0.8, caja.y + caja.height * 0.82, { steps: 8 })
  await p.mouse.up()
  await p.waitForTimeout(200)
  await p.locator('[data-m="nombre"]').fill('VIP')
  await p.locator('[data-forma="redonda"]').click()
  await p.locator('[data-sillas="1"]').click()
  await p.locator('[data-sillas="1"]').click()
  await p.waitForTimeout(500)
  const segMesas = (Date.now() - t0) / 1000
  await p.screenshot({ path: `${dir}/mesas.png` })
  let op = await guardada()
  const vip = op?.mesas?.find((m) => m.nombre === 'VIP')
  revisa(op?.mesas?.length === 12, 'las 12 mesas no se guardaron')
  revisa(vip && Math.abs(vip.x - 80) <= 3 && Math.abs(vip.y - 82) <= 3, `la mesa arrastrada no quedó donde se soltó: ${JSON.stringify(vip)}`)
  revisa(vip?.forma === 'redonda' && vip?.sillas === 6, 'la forma o las sillas no se guardaron')
  revisa(new Set(op.mesas.map((m) => m.id)).size === 12, 'hay mesas con el mismo id')

  // ── de quién es cada mesa: se elige a alguien y se tocan sus mesas ──
  await p.locator('[data-suelta]').click().catch(() => {})
  await p.waitForTimeout(150)
  await p.locator('[data-pincel="Chuy"]').click()
  await p.waitForTimeout(150)
  for (const k of [0, 1, 3]) await p.locator('.mp-mesa').nth(k).click()
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${dir}/quien.png` })
  op = await guardada()
  revisa([0, 1, 3].every((k) => op.mesas[k].mesero === 'Chuy'), `tocar las mesas no se las dio a Chuy: ${op.mesas.map((m) => m.mesero).join(', ')}`)
  await p.locator('.mp-mesa').nth(0).click()
  await p.waitForTimeout(500)
  op = await guardada()
  revisa(!op.mesas[0].mesero, 'tocarla otra vez debía quitársela')

  // ── equipo ──
  await p.locator('[data-paso="equipo"]').click()
  await p.waitForTimeout(200)
  await p.locator('[data-form-equipo] input').fill('Toro, Alex')
  await p.locator('[data-form-equipo] button').click()
  await p.waitForTimeout(150)
  await p.locator('[data-persona]', { has: p.locator('input[value="Toro"]') }).locator('[data-rol="barra"]').click()
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${dir}/equipo.png` })
  op = await guardada()
  revisa(op.equipo.find((x) => x.nombre === 'Toro')?.rol === 'barra', 'Toro debía quedar en barra')
  revisa(op.equipo.find((x) => x.nombre === 'Alex')?.rol === 'mesero', 'Alex debía quedar de mesero')

  // ── carta pegada ──
  await p.locator('[data-paso="carta"]').click()
  await p.waitForTimeout(200)
  await p.locator('[data-form-carta] textarea').fill('Entradas\nAguachile de camarón 185\nTostada de atún ..... $95\n\nCocteles\nPiña colada 120\nMezcalita de jamaica 130\n')
  await p.locator('[data-form-carta] button[value="reemplazar"]').click()
  await p.waitForTimeout(300)
  revisa((await p.locator('[data-plato]').count()) === 4, 'debían leerse 4 renglones')
  const pina = p.locator('[data-plato]', { has: p.locator('input[value="Piña colada"]') })
  await pina.locator('[data-min="1"]').click()
  await pina.locator('[data-detalle]').click()
  await p.waitForTimeout(150)
  await p.locator('[data-c="lleva"]').fill('Ron, Piña')
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${dir}/carta.png` })
  op = await guardada()
  const pc = op.carta.find((c) => c.nombre === 'Piña colada')
  revisa(op.carta.length === 4, 'la carta no se guardó')
  revisa(pc?.estacion === 'barra' && pc?.minutos === 6, `la piña colada debía ir a barra con 6 min: ${JSON.stringify(pc)}`)
  revisa(JSON.stringify(pc?.lleva) === '["Ron","Piña"]', 'lo que lleva no se guardó')
  revisa(op.carta.find((c) => c.nombre === 'Tostada de atún')?.precio === 95, 'el precio con puntos no se leyó')

  // ── reglas ──
  await p.locator('[data-paso="reglas"]').click()
  await p.waitForTimeout(200)
  await p.locator('[data-r="alertaMesa"][data-d="1"]').click()
  await p.locator('[data-terminal="mesero"]').click()
  await p.locator('[data-rec="venta"]').evaluate((e) => e.click())
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${dir}/reglas.png`, fullPage: true })
  op = await guardada()
  revisa(op.reglas.alertaMesa === 11, 'la alerta de mesa no subió a 11')
  revisa(op.reglas.terminal === 'mesero', 'la terminal no cambió')
  revisa(op.reglas.reconocimientos.venta === false, 'el reconocimiento no se apagó')

  // ── recargar: todo sigue ahí ──
  await p.reload()
  await p.waitForTimeout(700)
  await p.goto(`http://localhost:${puerto}/#/crm/prospecto/${id}/operacion`)
  await p.waitForTimeout(500)
  revisa((await p.locator('.mp .mp-mesa').count()) === 12, 'al recargar no están las 12 mesas')
  revisa((await p.locator('.mp-mesa', { hasText: 'VIP' }).count()) === 1, 'al recargar no está la mesa VIP')
  revisa((await p.locator('[data-estado]').textContent()) === 'Guardado', 'el estado debía decir Guardado')

  // ── la demo enseña esos datos ──
  await p.goto(`http://localhost:${puerto}/#/demo/comandero/mesas?p=${id}&dentro=1`)
  await p.waitForSelector('.dk > *', { state: 'attached' })
  await p.waitForTimeout(900)
  await p.screenshot({ path: `${dir}/demo.png` })
  const texto = await p.locator('.dk').innerText()
  revisa(/Casa de Prueba/.test(texto), 'la demo no lleva el nombre del negocio')

  // ── teléfono: el configurador cabe y se puede usar ──
  await p.setViewportSize({ width: 390, height: 800 })
  await p.goto(`http://localhost:${puerto}/#/crm/prospecto/${id}/operacion`)
  await p.waitForTimeout(800)
  await p.screenshot({ path: `${dir}/tel-mesas.png`, fullPage: true })
  revisa(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'en teléfono la página se desborda a lo ancho')
  await p.locator('[data-paso="carta"]').click()
  await p.waitForTimeout(300)
  await p.screenshot({ path: `${dir}/tel-carta.png`, fullPage: true })
  revisa(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'en teléfono la carta se desborda a lo ancho')
  await p.locator('[data-paso="reglas"]').click()
  await p.waitForTimeout(300)
  revisa(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'en teléfono las reglas se desbordan a lo ancho')
  await p.setViewportSize({ width: 1280, height: 860 })

  // ── volver a la plantilla ──
  await p.goto(`http://localhost:${puerto}/#/crm/prospecto/${id}/operacion`)
  await p.waitForTimeout(400)
  await p.locator('[data-plantilla]').click()
  await p.waitForTimeout(200)
  await p.locator('.capa button', { hasText: 'Volver a la plantilla' }).last().click()
  await p.waitForTimeout(300)
  revisa((await guardada()) === null, 'volver a la plantilla debía borrar lo guardado')
  revisa((await p.locator('.mp .mp-mesa').count()) === 8, 'la plantilla debía volver a 8 mesas')

  await p.evaluate(async (i) => {
    const { store } = await import('/src/data/store.js')
    store.borrar('prospectos', i)
  }, id)

  console.log(`mesas listas en ${segMesas.toFixed(1)} s de máquina`)
  console.log(errores.length ? 'errores de consola:\n' + errores.join('\n') : 'errores de consola: 0')
  console.log(fallas.length ? fallas.map((f) => '  ✗ ' + f).join('\n') : 'todo bien')
  await b.close()
  process.exit(fallas.length || errores.length ? 1 : 0)
})()
