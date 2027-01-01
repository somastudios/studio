// graba la página cuadro por cuadro, como si alguien le jalara. graba-manana.cjs <carpeta> <parte> <de cuántas> [ancho alto dpr]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/manana'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const [sale, parte, de, w = 390, h = 844, dpr = 2] = process.argv.slice(2)
fs.mkdirSync(sale, { recursive: true })
;(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(D, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0)
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr })
  p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 400)))
  // el mismo azar y los mismos relojes en todas las partes, para que peguen
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; const c = []; let now = 0; window.setTimeout = (f, ms = 0) => { c.push([now + ms, f]); return c.length }; window.__reloj = (d) => { now += d; for (let i = 0; i < c.length; i++) if (c[i] && c[i][0] <= now) { const f = c[i][1]; c[i] = null; f() } } })
  await p.goto('http://localhost:' + s.address().port + '/#pasos'); await p.waitForFunction(() => window.MANANA, null, { timeout: 20000 })
  await p.addStyleTag({ content: '*{transition:none!important;animation:none!important}#mano{position:absolute;width:46px;height:46px;border-radius:50%;background:rgb(255 255 255/.42);border:2px solid rgb(255 255 255/.85);translate:-50% -50%;pointer-events:none;opacity:0}#b-otra{display:none!important}#todo:has(#b-otra:not([hidden])) #dice{opacity:1!important;transform:none!important}' })
  await p.evaluate(() => { const m = document.createElement('i'); m.id = 'mano'; document.querySelector('#todo').append(m) })
  // el guion del dedo: [cuadro en que baja, cuadro en que suelta, cuánto jala]
  const FPS = 30, N = 330, J = [[48, 70, 175], [82, 104, 175], [114, 140, 175]]
  for (let f = 0; f < N; f++) {
    const toca = f % +de === +parte && !fs.existsSync(path.join(sale, String(f).padStart(4, '0') + '.jpg'))
    await p.evaluate(({ f, FPS, J, toca }) => {
      const M = window.MANANA, c = document.querySelector('#lienzo'), m = document.querySelector('#mano'), sx = M.L.ox + M.se.x * M.L.S, sy = M.L.oy + (M.se.y + 90) * M.L.S
      const ev = (t, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: window.__x, clientY: y, bubbles: true, pointerType: 'touch' }))
      c.setPointerCapture = () => {}
      let ve = 0
      for (const [a, b, px] of J) {
        const q = Math.min(1, Math.max(0, (f - a) / (b - a))), e = q * q * (3 - 2 * q)
        if (f === a) { window.__x = sx; window.__y = sy; ev('pointerdown', sy) }
        if (f > a && f <= b) ev('pointermove', window.__y + px * e)
        if (f === b) ev('pointerup', window.__y + px)
        if (f >= a - 8 && f <= b + 6) { ve = Math.min(1, (f - a + 8) / 6, (b + 6 - f) / 5); const k = f < a ? 1.35 - 0.35 * (f - a + 8) / 8 : 1; m.style.left = (f < a ? sx : window.__x) + 'px'; m.style.top = (f < a ? sy : window.__y + px * e) + 'px'; m.style.scale = k }
      }
      m.style.opacity = ve
      for (let i = 0; i < 120 / FPS; i++) M.paso(1 / 120)
      if (!(f >= J[0][0] && f < J[2][1])) { M.luz.x = 1000 + 900 * Math.cos(M.E.t * 0.42); M.luz.y = 1300 + 1300 * Math.sin(M.E.t * 0.42); M.luz.k = 0.34 } else M.luz.k = 0.8
      window.__reloj(1000 / FPS)
      if (toca) M.dibuja()
    }, { f, FPS, J, toca })
    if (toca) await p.screenshot({ path: path.join(sale, String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 95 })
  }
  await b.close(); s.close(); console.log('parte', parte, 'lista')
})().catch((e) => { console.log('ERROR', e.message.slice(0, 500)); process.exit(1) })
