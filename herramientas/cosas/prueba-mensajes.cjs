// prueba-mensajes.cjs <ancho> <alto> [carpeta]   recorre la escena completa y revisa que todo pase
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }, W = +(process.argv[2] || 390), H = +(process.argv[3] || 844), S = process.argv[4]
let mal = 0
const ok = (q, t) => { console.log((q ? '✓ ' : '✗ ') + t); if (!q) mal++ }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), err = []
  const abre = async (mas = {}) => { const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...mas }), p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text())); p.on('response', (r) => r.status() >= 400 && !/favicon/.test(r.url()) && err.push(r.status() + ' ' + r.url())); await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 }); return p }
  const p = await abre(), e = () => p.evaluate(() => PICOS.estado()), anda = (t) => p.evaluate((t) => PICOS.paso(t), t), foto = async (n) => { if (S) { await p.waitForTimeout(200); await p.evaluate(() => PICOS.paso(0)); await p.screenshot({ path: path.join(S, n + '.png') }) } }, botones = () => p.evaluate(() => [...document.querySelectorAll('#toca button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height } }))
  await p.evaluate(() => { window.OIDO = []; addEventListener('picos', (e) => OIDO.push(e.detail.que)) })
  ok((await e()).pendientes.length === 0 && (await e()).dicho === 'Ya te ibas.', 'empieza en calma')
  await anda(2.6); ok((await e()).pendientes[0] === 'hola0', 'llega «¿hola?»')
  await anda(1.9); ok((await e()).pendientes[0] === 'hola1' && (await e()).dicho === 'Tócalo y contéstale.', 'si no contestas, le salen picos y te dice qué hacer')
  let q = await botones(); ok(q.length >= 1 && q.every((b) => b.w >= 44 && b.h >= 44), 'cada mensaje es un botón del tamaño de un dedo')
  const h = q.find((b) => /HOLA/i.test(b.t)); await p.mouse.click(h.x, h.y); await anda(0.1)
  ok(!(await e()).pendientes.some((x) => x.startsWith('hola')), 'lo tocas y se contesta'); await anda(0.55); await foto('1-contestado')
  await anda(6.2); q = (await e()).pendientes; ok(q.includes('nina0'), 'la niña no grita'); await foto('2-se-juntan')
  const n = (await botones()).find((b) => /cartulina/.test(b.t)); await p.evaluate(() => [...document.querySelectorAll('#toca button')].find((b) => /cartulina/.test(b.textContent)).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await anda(0.8); ok(!(await e()).pendientes.includes('nina0'), 'a la niña también se le contesta'); await foto('3-nina')
  for (let i = 0; i < 40 && (await e()).modo !== 'pregunta'; i++) await anda(0.5)
  const fin = await e(); await anda(1.6); ok(fin.modo === 'pregunta' && (await e()).pendientes.length >= 6 && (await e()).cuenta === 23, `aunque contestes, se te juntan: ${(await e()).pendientes.length} y el 23`); ok((await e()).senor[0] === 'd', 'el señor acaba escondido'); await foto('4-pregunta')
  q = await botones(); ok(q.length === 2 && q.every((b) => b.h >= 44 && b.x - b.w / 2 >= 0 && b.x + b.w / 2 <= W && b.y + b.h / 2 <= H + 4), 'la pregunta y sus dos botones caben')
  ok(await p.evaluate(() => { const c = PICOS.cajas.find((c) => c.id === 'pregunta'), m = PICOS.cajas.find((c) => c.id === 'si'); return c.y - c.K.h / 2 * c.base > innerHeight * 0.3 && m.y + m.K.h / 2 * m.base < innerHeight }), 'no se sale de la pantalla')
  await p.focus('#toca button:last-child'); await p.keyboard.press('Enter'); await anda(0.9); ok((await e()).modo === 'resuelve', 'con el teclado también se contesta'); await anda(1.1); await foto('5-canica')
  await anda(4.5); ok((await e()).modo === 'final' && (await e()).pendientes.length === 0 && (await e()).cuenta === 0, 'la canica contesta todos'); await p.waitForTimeout(900); await anda(0.3); ok(await p.isVisible('#cierre h2'), 'sale el cierre'); await foto('6-final')
  const o = await p.evaluate(() => [...new Set(OIDO)]); ok(['llega', 'pega', 'pico', 'dobla', 'pregunta', 'si', 'canica', 'punto', 'final'].every((x) => o.includes(x)), 'avisa para el sonido: ' + o.join(', '))
  await p.click('#otra'); await anda(0.3); ok((await e()).pendientes.length === 0 && (await e()).dicho === 'Ya te ibas.' && !(await p.isVisible('#cierre')), 'otra vez, desde el principio')
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1), 'no empuja la página')
  const z = await abre({ reducedMotion: 'reduce' }); await z.waitForTimeout(400); ok((await z.evaluate(() => PICOS.estado().modo)) === 'pregunta', 'sin movimiento: ya está la pregunta'); await z.locator('#toca button', { hasText: 'No' }).click({ force: true }); await z.waitForTimeout(500); ok((await z.evaluate(() => PICOS.estado().modo)) === 'final' && await z.isVisible('#cierre'), 'sin movimiento: se contesta de un toque'); if (S) await z.screenshot({ path: path.join(S, '7-quieta.png') })
  console.log(err.length ? 'ERRORES: ' + [...new Set(err)].join(' | ').slice(0, 600) : 'sin errores', '·', mal, 'fallas'); await b.close(); s.close()
})
