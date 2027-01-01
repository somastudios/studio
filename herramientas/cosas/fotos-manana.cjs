// fotos del cuadro que contesta, a pasos contados. manana-w.cjs <sale.png> <ancho> <alto> <dpr> estado1 estado2 …
// estado: p0.4 (qué tanto se destejió), s0.6 (segundos después de soltarse), q1 (quieto, 1 segundo)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/manana'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const [sale, w, h, dpr, ...est] = process.argv.slice(2)
;(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(D, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0)
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr })
  p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text())); p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 900)))
  await p.goto('http://localhost:' + s.address().port + '/#pasos')
  await p.waitForFunction(() => window.MANANA, null, { timeout: 20000 })
  const fotos = []
  for (const e of est) {
    await p.evaluate((e) => {
      const M = window.MANANA, k = e[0], v = +e.slice(1), corre = (s) => { for (let i = 0; i < s * 120; i++) M.paso(1 / 120) }
      if (k === 'q') corre(v)
      if (k === 'p') { M.dedo(95); while (M.E.modo === 'atorado' && M.E.p < v) { M.avanza(0.01); corre(0.02) } corre(0.1) }
      if (k === 's') { M.dedo(95); while (M.E.modo === 'atorado') { M.avanza(0.02); corre(0.02) } M.dedo(0); while (M.E.modo !== 'libre') corre(0.01); corre(Math.max(0, v - M.E.u)) }
      M.dibuja()
    }, e)
    fotos.push(await p.screenshot())
  }
  await b.close(); s.close()
  fotos.forEach((f, i) => fs.writeFileSync(sale.replace('.png', `-${i}.png`), f))
  console.log('fotos', fotos.length)
})().catch((e) => { console.log('ERROR', e.message.slice(0, 600)); process.exit(1) })
