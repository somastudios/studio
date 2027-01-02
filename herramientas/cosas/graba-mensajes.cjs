// graba-mensajes.cjs <carpeta> <desde> <hasta> [ancho] [alto] [densidad]   cuadros a 30 por segundo de una vuelta completa, con dedo y todo
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const [, , S, A, B, W = 390, H = 844, Z = 1.85] = process.argv, D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json' }, FPS = 30
const TOCA = [[5.9, 'hola'], [8.9, 'info'], [20.0, 'papel'], [21.0, 'papel'], [23.8, 'si'], [38.2, 'gato'], [40.3, 'gato'], [42.5, 'gato']]
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: +Z })
  p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
  await p.addStyleTag({ content: '#lienzo{transition:none!important}.dedo{position:absolute;width:46px;height:46px;margin:-23px;border-radius:50%;background:#fff8;border:2px solid #fff;pointer-events:none;z-index:9}' })
  for (let n = 0; n < +B * FPS; n++) {
    const t = (n + 1) / FPS
    await p.evaluate(([d, t, TOCA]) => {
      PICOS.paso(d, 60)
      for (const [q, id] of TOCA) if (Math.abs(t - q) < d / 2) {
        const c = id === 'papel' ? PICOS.E.papel : id === 'gato' ? { b: [...document.querySelectorAll('#toca button')].find((b) => b.textContent === 'El gato') } : PICOS.cajas.find((c) => c.id === id && c.b), b = c && c.b; if (!b) { console.log('sin botón', id); continue }
        const r = b.getBoundingClientRect(), o = document.createElement('i'); o.className = 'dedo'; o.style.left = r.x + r.width / 2 + 'px'; o.style.top = r.y + r.height / 2 + 'px'; o.t = PICOS.E.t; document.querySelector('#todo').append(o)
        b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); if (id === 'si') b.click()
      }
      for (const o of document.querySelectorAll('.dedo')) { const u = (PICOS.E.t - o.t) / 0.4; if (u > 1) o.remove(); else { o.style.scale = 1 - 0.3 * Math.sin(Math.min(1, u * 2) * Math.PI); o.style.opacity = 1 - u } }
    }, [1 / FPS, t, TOCA])
    if (n < +A * FPS) continue
    await p.screenshot({ path: path.join(S, String(n).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 })
  }
  await b.close(); s.close()
})
