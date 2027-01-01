// con dedo de a de veras y en tiempo real: jala, suelta, jala, y mide los cuadros. manana-prueba.cjs <ancho> <alto> <sale> [frenado]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/manana'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const [W, H, sale, K] = process.argv.slice(2), ok = (c, t, x = '') => console.log(c ? '✓' : '✗', t, x)
;(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(D, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0)
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1 })
  let mal = 0
  p.on('console', (m) => m.type() === 'error' && (mal++, console.log('ERROR', m.text()))); p.on('pageerror', (e) => { mal++; console.log('ERROR', e.message.slice(0, 500)) })
  await p.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.__c = []; window.requestAnimationFrame = (f) => r((t) => { const a = performance.now(); f(t); window.__c.push([t, performance.now() - a]) }) })
  await p.goto('http://localhost:' + s.address().port); await p.waitForFunction(() => window.MANANA, null, { timeout: 15000 }); await p.waitForTimeout(700)
  const E = (k) => p.evaluate((k) => window.MANANA.E[k], k), x = W / 2, y0 = H * 0.5
  ok((await E('modo')) === 'atorado', 'empieza atorado')
  if (K) { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: +K }) }
  const mide = async (n) => { await p.evaluate(() => { window.__c = [] }); await p.waitForTimeout(1800); const r = await p.evaluate(() => { const c = window.__c, j = c.map((v) => v[1]).sort((a, b) => a - b); return { fps: +(1000 * (c.length - 1) / (c.at(-1)[0] - c[0][0])).toFixed(1), js: +j[j.length >> 1].toFixed(2), js95: +j[Math.floor(j.length * .95)].toFixed(2), fino: +window.MANANA.fino.toFixed(2) } }); console.log('  ', n, JSON.stringify(r)) }
  await mide('quieto')
  const jala = async (px) => { await p.mouse.move(x, y0); await p.mouse.down(); for (let i = 1; i <= 14; i++) { await p.mouse.move(x + 6 * Math.sin(i), y0 + px * i / 14); await p.waitForTimeout(18) } await p.mouse.up(); await p.waitForTimeout(260) }
  await jala(170); const a = await E('p'); ok(a > 0.3 && a < 0.5, 'un jalón desteje un pedazo', a.toFixed(2)); await p.screenshot({ path: sale + '-1.png' })
  await p.waitForTimeout(500); ok(Math.abs((await E('p')) - a) < 1e-6, 'y no se vuelve a tejer solo')
  await jala(170); await jala(170)
  await p.waitForFunction(() => window.MANANA.E.modo === 'libre', null, { timeout: 5000 }).catch(() => {}); ok((await E('modo')) === 'libre', 'al tercero truena')
  ok((await p.textContent('#dice span')).includes('hoy') || (await p.waitForTimeout(400), (await p.textContent('#dice span')).includes('hoy')), 'dice «Ya es hoy.»')
  await p.waitForTimeout(1900); await mide('ya libre, con flores'); await p.screenshot({ path: sale + '-2.png' })
  await p.waitForSelector('#b-otra:not([hidden])', { timeout: 6000 }); await p.click('#b-otra'); await p.waitForTimeout(400); ok((await E('modo')) === 'atorado' && (await E('p')) === 0, '«Otra vez» lo regresa')
  await p.focus('#b-jala'); for (let i = 0; i < 5 && (await E('modo')) !== 'libre'; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(600) } await p.waitForTimeout(300); ok((await E('modo')) === 'libre', 'también se puede con teclado')
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no se sale de la pantalla')
  console.log(mal ? 'CON ERRORES' : 'sin errores'); await b.close(); s.close()
})().catch((e) => { console.log('ERROR', e.message.slice(0, 500)); process.exit(1) })
