// vivo-mensajes.cjs [ancho] [alto] [si|no]   la historia completa cuadro por cuadro, como se ve en un teléfono: que la tarjeta no se queje y que no salga ni una mancha negra
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const [, , W = 390, H = 844, QUE = 'si'] = process.argv, D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json' }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: 0.75 }), err = []
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && err.push(m.text()))
  await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
  const TOCA = [[5.9, 'hola'], [8.9, 'info'], [20, 'papel'], [21, 'papel'], [QUE === 'si' ? 23.8 : 31, QUE], [39, 'gato'], [41.2, 'gato'], [43.5, 'gato']]
  const r = await p.evaluate(async (TOCA) => {
    const gl = document.querySelector('#lienzo').getContext('webgl2'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, u = new Uint8Array(w * h * 4), mal = [], F = 30
    for (let n = 1; n <= 47 * F; n++) {
      const t = n / F; PICOS.paso(1 / F, 60)
      for (const [q, id] of TOCA) if (Math.abs(t - q) < 0.5 / F) { const c = id === 'papel' ? PICOS.E.papel : id === 'gato' ? { b: [...document.querySelectorAll('#toca button')].find((b) => b.textContent === 'El gato') } : PICOS.cajas.find((c) => c.id === id && c.b), b = c && c.b; if (!b) { mal.push(`sin botón ${id} en ${t.toFixed(1)}`); continue } b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); if (id === 'si' || id === 'no') b.click() }
      if (n % 3) continue
      PICOS.pinta(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, u); let k = 0; for (let i = 0; i < u.length; i += 16) if (u[i] + u[i + 1] + u[i + 2] < 9) k++
      if (k > u.length / 16 * 0.0015) mal.push(`negro ${(k / (u.length / 16) * 100).toFixed(1)}% en ${t.toFixed(1)}`)
    }
    return { mal, modo: PICOS.estado().modo, error: gl.getError() }
  }, TOCA)
  console.log(`${W}×${H} «${QUE}» · acabó en ${r.modo} · quejas de la tarjeta: ${err.length ? [...new Set(err)].slice(0, 3).join(' | ') : 'ninguna'} · ${r.mal.length ? r.mal.length + ' cuadros mal: ' + r.mal.slice(0, 6).join(', ') : 'ni una mancha'}`); await b.close(); s.close()
})
