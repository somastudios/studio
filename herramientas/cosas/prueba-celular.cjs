// celu-w.cjs carpeta   el que nomás se quiere ir: pica «Irme» hasta que lo dejan, y de paso abre todo lo demás
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const sal = process.argv[2], D = path.join(__dirname, '..', '..', 'docs', 'web', 'rediseno', 'celular'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2' }
;(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(D, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0)
  const b = await chromium.launch(), err = [], ok = []; fs.mkdirSync(sal, { recursive: true }); for (const f of fs.readdirSync(sal)) fs.unlinkSync(path.join(sal, f))
  const nueva = async (n, w, h, m) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: m, isMobile: m }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', (e) => err.push(n + ' ' + e.message)); p.on('response', (r) => { if (r.status() >= 400) err.push(n + ' falta ' + r.url().split('/').pop()) }); await p.goto('http://localhost:' + s.address().port); await p.evaluate(() => document.fonts.ready); return p }
  const todo = async (n, w, h, m) => {
    const p = await nueva(n, w, h, m); let k = 0; const foto = (t) => p.screenshot({ path: `${sal}/${n}-${String(k++).padStart(2, '0')}-${t}.png` }), ve = (q, t) => ok.push((q ? '✓ ' : '✗ ') + n + ' ' + t)
    const toca = async (q) => { const r = await p.locator(q).first().boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; m ? await p.touchscreen.tap(x, y) : await p.mouse.click(x, y) }
    try {
      await p.waitForTimeout(600); await foto('entero'); await p.waitForTimeout(2500); await foto('cerca'); await toca('#bloqueo'); await p.waitForTimeout(600); await foto('inicio')
      await toca('.cena .irme'); await p.waitForSelector('.chiste.on'); await p.waitForTimeout(700); await foto('uno'); ve((await p.locator('#chiste').innerText()) === 'Pero te escribieron.', 'primer intento, a las ' + await p.locator('#hm').innerText()); await p.waitForTimeout(1500)
      for (const [t, q] of [['dos', 'Pero no cuadró la caja.'], ['tres', 'Pero llegó alguien.']]) { await toca('.irme.pildora'); await p.waitForFunction((q) => document.querySelector('#chiste.on')?.textContent === q, q); await p.waitForTimeout(600); await foto(t); ve(true, q + ' ' + await p.locator('#hm').innerText()); await p.waitForTimeout(400) }
      await toca('.visita .bo button'); await p.waitForTimeout(300); ve(/Es rapidito/.test(await p.locator('.visita .que').innerText()), 'a la señora se le contesta')
      await toca('.irme.pildora'); await p.waitForSelector('#soma.cayo'); await p.waitForTimeout(900); await foto('cayo'); ve(true, 'cae Soma, a las ' + await p.locator('#hm').innerText())
      await toca('.cena .irme'); await p.waitForSelector('.som button.on'); await p.waitForTimeout(500); await foto('quedo'); ve(await p.evaluate(() => [...document.querySelectorAll('.som li')].every((l) => l.classList.contains('on'))), 'dice lo que resolvió')
      await toca('.som button'); await p.waitForTimeout(2300); await foto('cena'); ve(await p.evaluate(() => document.querySelector('#bloqueo').classList.contains('ya') && !document.querySelector('#bloqueo').classList.contains('ido') && !document.querySelector('.ap')), 'acaba en su mesa, a las ' + await p.locator('#bloqueo .hora').innerText())
    } catch (e) { err.push(n + ' ' + e.message.split('\n')[0]); await foto('trono') }
    await p.context().close()
  }
  const apps = async (L) => { const p = await nueva('apps', 420, 840, false); await p.evaluate(() => { document.querySelector('#todo').classList.add('ya'); CELU.acerca(true); CELU.desbloquea() }); await p.waitForTimeout(900)
    for (const a of L) { await p.evaluate((a) => CELU.abre(a), a); await p.waitForTimeout(420); const r = await p.evaluate(() => { const v = document.querySelector('.ap.on'), q = document.querySelector('.irme.pildora'), on = getComputedStyle(q).pointerEvents !== 'none', R = q.getBoundingClientRect(); const t = [...v.querySelectorAll('button')].filter((b) => !b.closest('.rol')).filter((b) => { const s = b.getBoundingClientRect(); return on && s.bottom > R.top + 1 && s.top < R.bottom - 1 && s.right > R.left && s.left < R.right }); return [v.scrollWidth - v.clientWidth, t.map((b) => b.textContent)] }); ok.push((r[0] <= 0 && !r[1].length ? '✓ ' : '✗ ') + 'app ' + a + (r[1].length ? ' tapa ' + r[1] : '')); await p.locator('#celu').screenshot({ path: `${sal}/z-${a}.png` }) } await p.context().close() }
  await Promise.all([todo('tel', 390, 760, true), todo('compu', 1280, 760, false), apps(['mensajes', 'caja', 'fiados', 'notas', 'calcu', 'reloj', 'mapa', 'fotos', 'llamadas', 'camara', 'entra'])])
  console.log(ok.sort().join('\n')); console.log(err.length ? [...new Set(err)].slice(0, 8) : 'sin errores'); await b.close(); s.close()
})()
