// Comprueba que Soma abra sin señal y que avise cuando hay versión nueva.
//   npx vite build && node scripts/sin-senal.cjs
// Trabaja sobre una copia de dist en una carpeta temporal; no toca la de verdad.
const fs = require('fs')
const os = require('os')
const path = require('path')
const http = require('http')
const { navegador, pagina } = require('./lib/soma.cjs')

const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }
;(async () => {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'soma-sin-senal-'))
  fs.cpSync('dist', casa, { recursive: true })
  const srv = http.createServer((q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/studio\//, '/')
    if (f.endsWith('/')) f += 'index.html'
    const ruta = path.join(casa, path.normalize(f))
    if (!ruta.startsWith(casa) || !fs.existsSync(ruta)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': TIPO[path.extname(ruta)] || 'application/octet-stream' })
    r.end(fs.readFileSync(ruta))
  })
  await new Promise((ok) => srv.listen(0, ok))
  const url = `http://localhost:${srv.address().port}/studio/`
  const b = await navegador()
  const p = await pagina(b, { ancho: 390, alto: 844, reloj: false })
  const ctx = p.context()
  p.setDefaultTimeout(6000)
  await p.addInitScript(() => localStorage.setItem('soma.sw', '1'))
  const pasos = []
  const revisa = async (que, fn) => {
    const mal = await fn().then((v) => (v === false ? 'no pasó' : null), (e) => e.message.split('\n')[0])
    pasos.push(!mal)
    console.log(`${mal ? '✗' : '✓'} ${que}${mal ? `: ${mal}` : ''}`)
  }
  await p.goto(url + '#/crm')
  await revisa('se guarda la copia al abrirlo', async () => {
    await p.waitForSelector('.crm')
    // si la compilada no es la de ahora, no hay copia que esperar: que lo diga y no se quede colgado
    await p.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, mal) => setTimeout(() => mal(new Error('no se registró la copia sin señal, ¿compilaste?')), 8000))]))
    await p.waitForFunction(() => caches.match('./').then(Boolean), null, { timeout: 8000 })
  })
  await revisa('los datos para instalarlo están completos', async () => {
    const m = await p.evaluate(async () => {
      const l = document.querySelector('link[rel=manifest]').href
      const j = await fetch(l).then((r) => r.json())
      const ok = await Promise.all(j.icons.map((i) => fetch(new URL(i.src, l)).then((r) => r.ok)))
      return { inicio: new URL(j.start_url, l).href, iconos: ok.every(Boolean) }
    })
    return m.iconos && m.inicio === url + '#/crm'
  })
  await revisa('abre sin señal', async () => {
    await ctx.setOffline(true)
    await p.reload()
    await p.waitForSelector('.crm .a-pagina > *', { timeout: 8000 })
    await ctx.setOffline(false)
  })
  await revisa('avisa cuando hay versión nueva', async () => {
    fs.appendFileSync(path.join(casa, 'index.html'), '\n<!-- otra versión -->')
    await p.reload()
    await p.waitForSelector('.aviso:has-text("versión nueva")', { timeout: 8000 })
  })
  await revisa('al actualizar ya no vuelve a avisar', async () => {
    await p.click('.aviso-boton')
    await p.waitForSelector('.crm .a-pagina > *')
    await p.waitForTimeout(1500)
    return (await p.locator('.aviso:has-text("versión nueva")').count()) === 0
  })
  await b.close()
  srv.close()
  fs.rmSync(casa, { recursive: true, force: true })
  process.exit(pasos.every(Boolean) ? 0 : 1)
})()
