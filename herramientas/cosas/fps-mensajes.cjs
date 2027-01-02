// fps-mensajes.cjs <frenado> <ancho> <alto> <densidad>   cuadros por segundo en lo más pesado (todos gritando) y cuánto trabaja el hilo principal
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const [, , K = 4, W = 390, H = 844, E = 2] = process.argv, D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +E })
  await p.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.__c = []; window.requestAnimationFrame = (f) => r((t) => { const a = performance.now(); f(t); window.__c.push([t, performance.now() - a]) }) })
  const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: +K })
  const t0 = Date.now(); await p.goto(`http://localhost:${s.address().port}/`); await p.waitForFunction(() => window.PICOS, null, { timeout: 60000 }); console.log(`frenado ${K}× · ${W}×${H} a ${E}× · lista en ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  const mide = async (n, seg) => { await p.evaluate(() => { window.__c = [] }); await p.waitForTimeout(seg * 1000); console.log(n.padEnd(22), await p.evaluate(() => { const c = window.__c, d = c.slice(1).map((v, i) => v[0] - c[i][0]).sort((a, b) => a - b), j = c.map((v) => v[1]).sort((a, b) => a - b); return `${(1000 * d.length / d.reduce((a, b) => a + b, 0)).toFixed(0)} cuadros/s · el peor ${d[d.length - 1].toFixed(0)} ms · trabajo por cuadro ${j[j.length >> 1].toFixed(1)} ms (p95 ${j[Math.floor(j.length * 0.95)].toFixed(1)}) · finura ${PICOS.estado().fino}` })) }
  await mide('uno o dos mensajes', 4)
  await p.waitForFunction(() => PICOS.estado().pendientes.length >= 6, null, { timeout: 60000 }); await mide('todos gritando', 4)
  await b.close(); s.close()
})
