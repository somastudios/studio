// suelta-mensajes.cjs   la página tal como la abre cualquiera: corriendo sola, con sonido prendido, y en versión quieta
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json' }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  for (const [n, o, seg] of [['sola', {}, 14], ['quieta', { reducedMotion: 'reduce' }, 1]]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o }), p = await c.newPage(), err = []
    p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && err.push(m.text())); p.on('response', (r) => r.status() >= 400 && !/favicon/.test(r.url()) && err.push(r.status() + ' ' + r.url()))
    await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
    await p.evaluate(() => [...document.querySelectorAll('#toca button')].find((b) => b.dataset.id === 'son')?.click())
    await p.waitForTimeout(seg * 1000); const e = await p.evaluate(() => PICOS.estado()); await p.screenshot({ path: path.join(require('os').tmpdir(), `mensajes-${n}.png`) })
    console.log(n, '· segundo', e.t, '·', e.modo, '· dijo «' + e.dicho + '» ·', err.length ? 'ERRORES ' + [...new Set(err)].slice(0, 3).join(' | ') : 'sin errores'); await c.close()
  }
  await b.close(); s.close()
})
