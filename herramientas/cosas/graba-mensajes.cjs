// graba-mensajes.cjs <carpeta> <desde> <hasta>   cuadros a 30 por segundo de una vuelta completa, con dedo y todo
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const [, , S, A, B] = process.argv, D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }, FPS = 30
const TOCA = [[4.9, 'hola'], [7.0, 'tiene'], [8.6, 'hola'], [19.0, 'si']]
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.85 })
  p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
  await p.addStyleTag({ content: '#dice{transition:none!important}#cierre{animation:none!important}.dedo{position:absolute;width:46px;height:46px;margin:-23px;border-radius:50%;background:#fff8;border:2px solid #fff;pointer-events:none;z-index:9}' })
  const di = []
  for (let n = 0; n < +B * FPS; n++) {
    const t = (n + 1) / FPS
    await p.evaluate(([d, pinta]) => { const r = PICOS; r.paso(d, 60) }, [1 / FPS, 0])
    for (const [q, id] of TOCA) if (Math.abs(t - q) < 0.5 / FPS) await p.evaluate((id) => { const c = PICOS.cajas.find((c) => c.id === id && !c.cerrada), b = c && c.b; if (!b) return console.log('sin botón ' + id); const r = b.getBoundingClientRect(), o = document.createElement('i'); o.className = 'dedo'; o.style.left = r.x + r.width / 2 + 'px'; o.style.top = r.y + r.height / 2 + 'px'; o.t = PICOS.E.t; document.querySelector('#todo').append(o); if (id === 'si') b.click(); else b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })) }, id)
    await p.evaluate(() => { for (const o of document.querySelectorAll('.dedo')) { const u = (PICOS.E.t - o.t) / 0.4; if (u > 1) o.remove(); else { o.style.scale = 1 - 0.3 * Math.sin(Math.min(1, u * 2) * Math.PI); o.style.opacity = 1 - u } } const d = document.querySelector('#dice'); d.classList.remove('cambia'); const e = PICOS.estado(); d.firstElementChild.textContent = e.dicho; d.style.opacity = e.dicho ? 1 : 0; document.querySelector('#cierre').hidden = !(e.modo === 'final' && PICOS.fin && PICOS.E.t - PICOS.fin > 0.65); if (e.modo === 'final' && !PICOS.fin) PICOS.fin = PICOS.E.t })
    if (t < +A) continue
    await p.screenshot({ path: path.join(S, String(n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 })
  }
  await b.close(); s.close()
})
