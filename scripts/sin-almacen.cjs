// La app donde el navegador no deja guardar nada, como en algunas vistas previas: que se pueda entrar,
// anotar un negocio, encontrarlo y empezar una visita, y que diga que no se está guardando.
//   npx vite build && node scripts/sin-almacen.cjs [carpeta]
const fs = require('fs')
const http = require('http')
const path = require('path')
const { navegador } = require('./lib/soma.cjs')

;(async () => {
  const salida = process.argv[2]
  const app = fs.readFileSync('dist/index.html')
  // un marco aislado es otro origen: ahí localStorage e IndexedDB truenan en cuanto alguien los toca
  const marco = '<body style="margin:0"><iframe sandbox="allow-scripts allow-forms" src="/app" style="border:0;width:100vw;height:100vh"></iframe></body>'
  const srv = http.createServer((q, r) => {
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    r.end(q.url === '/app' ? app : marco)
  })
  await new Promise((ok) => srv.listen(0, ok))
  const b = await navegador()
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.setDefaultTimeout(9000)
  const errores = []
  p.on('pageerror', (e) => errores.push(e.message))
  await p.goto(`http://localhost:${srv.address().port}/`)
  const f = p.frameLocator('iframe')
  let bien = 0
  let mal = 0
  const revisa = async (que, fn) => {
    const e = await fn().then((v) => (v === false ? 'no pasó' : null), (x) => x.message.split('\n')[0])
    e ? mal++ : bien++
    console.log(`${e ? '✗' : '✓'} ${que}${e ? `: ${e}` : ''}`)
    if (salida) await p.screenshot({ path: path.join(salida, `sin-almacen-${bien + mal}.png`) })
  }
  await revisa('se entra sin cuenta', async () => {
    await f.locator('[data-local]').first().click()
    await f.locator('.crm').waitFor()
  })
  await revisa('dice que no se está guardando', () => f.locator('.crm', { hasText: 'Modo de prueba' }).waitFor())
  await revisa('se anota un negocio', async () => {
    await f.locator('[data-anotar]').first().click()
    await f.locator('.dlg [name="negocio"]').fill('La Casona')
    await f.locator('.dlg [data-accion="ok"]').click()
    await f.locator('.dlg').waitFor({ state: 'detached' })
  })
  await revisa('y aparece en la lista', async () => {
    await f.locator('.crm-secciones a[href="#/crm/prospectos"]').first().click()
    await f.locator('.crm', { hasText: 'La Casona' }).waitFor()
  })
  await revisa('se empieza una visita', async () => {
    await f.locator('a[href="#/presala"]').first().click()
    await f.locator('#ps-negocio').fill('Tacos El Güero')
    await f.locator('[data-nicho="restaurante"]').click()
    await f.locator('[data-empezar]').click()
    await f.locator('.deck, [data-deck], .s1, .s-uno, .lamina').first().waitFor()
  })
  for (const e of new Set(errores)) console.log(`✗ error de la app: ${e}`)
  console.log(`\n${bien} bien, ${mal + new Set(errores).size} con fallas`)
  await b.close()
  srv.close()
  process.exit(mal || errores.length ? 1 : 0)
})()
