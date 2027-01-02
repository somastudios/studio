// hoja-mensajes.cjs <sale.png>   la hoja de la interfaz, armada con las mismas cajas de la página
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: 2 })
  p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
  await p.evaluate(() => {
    const { Caja, corta, hoja, hornea } = Cajas, { cajas, V, E, textura, respuesta, TINTA, AZUL, PLUMA } = PICOS, B = 0.43
    cajas.length = 0; E.modo = 'nada'; V.solo = [0.205, 0.075, 0.185]
    const pon = (t, x, y, w, h, n, abre, alto, color, mas = {}) => {
      const K = mas.hoja ? hoja({ w, h, semilla: 18 }) : corta({ w, h, n, semilla: mas.s || 3, largo: mas.largo ?? 1 }), r = hornea(Array.isArray(t) ? t : [t], K, { alto, res: 1.3, semilla: mas.s || 3, seco: mas.seco || 0, cabe: mas.cabe || 0.84, redonda: mas.hoja, entra: mas.entra, guias: mas.guias ?? !mas.hoja, baila: mas.baila ?? 1, margen: mas.margen || 0, punto: mas.punto || 0, punta: mas.punta || 17 })
      const c = new Caja({ id: 'x', ui: true, pantalla: true, base: mas.base || B, color, orilla: 6.6, niveles: [{ K, abre, tex: textura(r.c) }], g: (mas.g || 0) * Math.PI / 180, semilla: mas.s || 3, tinta: mas.tinta || TINTA, hoja: !!mas.hoja })
      c.x = x; c.y = y; c.pon(0, 99); if (mas.punto) { c.punto = mas.punto; c.fin = r.fin; c.pt = { p: 1, v: 0, a: 1 } }
      cajas.push(c); return c
    }
    // sin contestar
    const A = [['¿hola?', 400, 205, 10, 0, 100, 0], ['¿HOLA?', 452, 226, 13, 6, 118, 0], ['¿HOOOLA?', 548, 236, 17, 12, 136, 0.1], ['¿HOOOOOOLA?', 632, 240, 21, 21, 146, 0.25]]
    ;[[146, 0], [386, 1], [676, 2], [1014, 3]].forEach(([x, i]) => { const q = A[i]; pon(q[0], x, 300, q[1], q[2], q[3], q[4], q[5], 'rosa', { s: 3 + i, seco: q[6], g: [-4, 3, -3, 3][i] }) })
    // contestado: doblándose, volteándose y ya
    const M = [0.17, 0.335, 2].map((t, i) => { const c = pon(A[3][0], [232, 604, 980][i], 622, 632, 240, 21, 21, 146, 'rosa', { s: 6, seco: 0.25, g: [-3, 2, -2][i] }), r = respuesta('¡Hola!', c.K, { soma: true, semilla: 5 }); c.punto = r.punto; c.fin = r.fin; c.contesta(r.tex, { color: AZUL }); for (let k = 0; k < t * 240; k++) c.paso(1 / 240); return c })
    // quién habla
    pon('¿ME FÍA?', 160, 934, 404, 190, 13, 7, 98, 'amarillo', { s: 23, g: -4 })
    pon([{ t: '¿tiene', alto: 58 }, { t: 'cartulina?', alto: 58 }, { t: 'es para mañana', alto: 34 }], 414, 936, 458, 290, 0, 0, 58, 'papel', { hoja: true, tinta: PLUMA, entra: true, cabe: 0.74, margen: 104, baila: 1.5, g: 4 })
    pon('Mande', 650, 934, 380, 176, 12, 0, 88, 'papel', { s: 12, guias: false, g: -3 })
    pon('Mañana sí', 872, 934, 430, 176, 13, 0, 78, 'papel', { s: 14, guias: false, tinta: AZUL, punto: 11, entra: true, baila: 0.5, g: 3 })
    pon('23', 1086, 934, 150, 138, 9, 0, 88, 'rojo', { s: 4, largo: 0, guias: false, tinta: [1, 0.96, 0.88], punta: 19, g: 7 })
    // la pregunta y sus botones
    const q = pon(['¿Se te juntan', 'los mensajes?'], 276, 1262, 346, 124, 13, 0, 39, 'papel', { s: 8, largo: 0, base: 1.18, entra: true, baila: 0.7, g: -1 }), n = pon('No', 648, 1262, 98, 60, 8, 0, 30, 'papel', { s: 5, largo: 0, base: 1.18, guias: false, baila: 0.7, g: 2 }), si = pon('Sí, me pasa', 946, 1262, 188, 64, 16, 16, 31, 'rosa', { s: 11, largo: 0.62, base: 1.18, guias: false, entra: true, baila: 0.7, g: -2 })
    for (const c of [q, n, si]) c.orilla = 2.7
    for (const c of cajas) if (!M.includes(c)) c.paso(0.02)
    for (const c of cajas) { c.aire = 0.6 }
    document.querySelector('#dice').remove(); document.querySelector('#toca').remove()
    const h = document.createElement('div'); h.style.cssText = 'position:absolute;inset:0;color:#f8ecd2;font:500 23px/1.3 Jost'
    h.innerHTML = '<h2 style="font:400 62px/1 Abril;margin:0;position:absolute;left:56px;top:48px">Cajas de muchos lados</h2>' + [[148, 'Nadie contesta. En cada jalón le salen más picos y la letra ya no le cabe.'], [474, 'Alguien contesta. Los mismos picos se doblan, la caja se voltea y queda la respuesta.'], [796, 'Quién habla: el que apura, la que no grita, tú, Soma y los que te faltan.'], [1096, 'La pregunta y sus botones son las mismas cajas.']].map(([y, t]) => `<p style="position:absolute;left:58px;top:${y}px;margin:0">${t}</p>`).join('')
    document.querySelector('#todo').append(h); PICOS.pinta()
  })
  await p.waitForTimeout(200); await p.evaluate(() => PICOS.pinta()); await p.screenshot({ path: process.argv[2] }); await b.close(); s.close()
})
