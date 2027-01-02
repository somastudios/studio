// hoja-mensajes.cjs <sale.png>   la hoja de la interfaz, armada con las mismas piezas de la página
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 1850 }, deviceScaleFactor: 2 })
  p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
  const jost = [path.join(D, '../../manana/web/l/jost.woff2'), path.join(D, '../manana/l/jost.woff2')].find((q) => fs.existsSync(q))
  if (jost) { await p.addStyleTag({ content: `@font-face{font-family:Jost;src:url(data:font/woff2;base64,${fs.readFileSync(jost).toString('base64')})}` }); await p.evaluate(() => document.fonts.load('500 23px Jost')) }
  await p.evaluate(() => {
    const { Caja, corta, hoja, hornea } = Cajas, { cajas, V, E, L, textura, respuesta, TINTA, AZUL, PLUMA } = PICOS, B = 0.43
    cajas.length = 0; E.modo = 'nada'; V.solo = [0.205, 0.075, 0.185]; V.k = 0.5
    const pon = (t, x, y, w, h, n, abre, alto, color, mas = {}) => {
      const K = mas.hoja ? hoja({ w, h, semilla: 18 }) : corta({ w, h, n, semilla: mas.s || 3, largo: mas.largo ?? 1 }), r = hornea(Array.isArray(t) ? t : [t], K, { alto, res: 1.3, semilla: mas.s || 3, seco: mas.seco || 0, cabe: mas.cabe || 0.84, redonda: mas.hoja, entra: mas.entra, guias: mas.guias ?? !mas.hoja, baila: mas.baila ?? 1, margen: mas.margen || 0, punto: mas.punto || 0, punta: mas.punta || 17 })
      const c = new Caja({ id: 'x', pantalla: true, base: mas.base || B, color, orilla: 6.6, niveles: [{ K, abre, tex: textura(r.c) }], g: (mas.g || 0) * Math.PI / 180, semilla: mas.s || 3, tinta: mas.tinta || TINTA, hoja: mas.hoja ? 1 : 0, cinta: mas.cinta || 0 })
      c.x = x; c.y = y; c.pon(0, 99); if (mas.punto) { c.punto = mas.punto; c.fin = r.fin; c.pt = { p: 1, v: 0, a: 1 } }
      cajas.push(c); return c
    }
    const A = [['¿hola?', 400, 205, 10, 0, 100, 0], ['¿HOLA?', 452, 226, 13, 6, 118, 0], ['¿HOOOLA?', 548, 236, 17, 12, 136, 0.1], ['¿HOOOOOOLA?', 632, 240, 21, 21, 146, 0.25]]
    ;[[146, 0], [386, 1], [676, 2], [1014, 3]].forEach(([x, i]) => { const q = A[i]; pon(q[0], x, 300, q[1], q[2], q[3], q[4], q[5], 'rosa', { s: 3 + i, seco: q[6], g: [-4, 3, -3, 3][i], cinta: 1 }) })
    const M = [0.17, 0.335, 2].map((t, i) => { const c = pon(A[3][0], [232, 604, 980][i], 612, 632, 240, 21, 21, 146, 'rosa', { s: 6, seco: 0.25, g: [-3, 2, -2][i] }), r = respuesta('¡Hola!', c.K, { soma: true, semilla: 5 }); c.punto = r.punto; c.fin = r.fin; c.contesta(r.tex, { color: AZUL }); for (let k = 0; k < t * 240; k++) c.paso(1 / 240); return c })
    pon('¿ME FÍA?', 166, 912, 404, 190, 13, 7, 98, 'amarillo', { s: 23, g: -4, cinta: 1 })
    pon([{ t: '¿tiene', alto: 58 }, { t: 'cartulina?', alto: 58 }, { t: 'es para mañana', alto: 34 }], 424, 914, 458, 290, 0, 0, 58, 'papel', { hoja: true, tinta: PLUMA, entra: true, cabe: 0.74, margen: 104, baila: 1.5, g: 4, cinta: 2 })
    pon('Mande', 656, 912, 380, 176, 12, 0, 88, 'papel', { s: 12, guias: false, g: -3, cinta: 1 })
    pon('Mañana sí', 874, 912, 430, 176, 13, 0, 78, 'papel', { s: 14, guias: false, tinta: AZUL, punto: 11, entra: true, baila: 0.5, g: 3, cinta: 1 })
    pon('7', 1076, 912, 138, 128, 9, 0, 92, 'rojo', { s: 4, largo: 0, guias: false, tinta: [1, 0.96, 0.88], punta: 19, g: 7 })
    // el papelito: doblado, a medias y abierto, con sus botones
    const K = { w: 458, h: 290 }, [fr, at] = Papelito.textos(K, 1.9), tF = textura(fr), tB = textura(at)
    const papel = (x, y, a, b_, e, g) => { const n = new Papelito({ tF, tB, tinta: PLUMA, tintaB: PLUMA }); n.x = x; n.y = y; n.A.p = n.A.a = a; n.B.p = n.B.a = b_; n.esc.p = n.esc.a = e; n.giro.p = n.giro.a = g; cajas.push(n); return n }
    papel(160, 1620, Math.PI, Math.PI, 0.72, -0.06); papel(434, 1620, Math.PI, 0.9, 0.72, 0.03)
    papel(930, 1616, 0, 0, 1.0, -0.012)
    const n = pon('No', 800, 1732, 98, 60, 8, 0, 30, 'amarillo', { s: 5, largo: 0, base: 1.24, guias: false, baila: 0.7, g: 3 }), si = pon('Sí, me pasa', 1002, 1734, 190, 66, 16, 16, 31, 'rosa', { s: 11, largo: 0.64, base: 1.24, guias: false, entra: true, baila: 0.7, g: -2 })
    for (const c of [n, si]) c.orilla = 2.7
    for (const c of cajas) { if (!M.includes(c)) c.paso(0.02); c.aire = 0.6 }
    // el gato que cuenta: cada frase con su tira, y sus caras
    const dice = (x, y, t, cara, k) => { const g = new Narrador({ textura, res: 2.2, suena: () => {}, quieto: true }); g.caras = PICOS.CARAS; g.di(t, { cara }); return { g, x, y, k } }
    const D = [dice(36, 1112, 'Ya te ibas.', 'ojo', 0.60), dice(436, 1112, '*Pero* te escribieron.', 'lado', 0.60), dice(36, 1256, 'Estoy dormido.', 'duerme', 0.60), dice(560, 1256, 'Pero _sí contestamos._', 'ojo', 0.60)]
    V.tambien = () => { for (const { g, x, y, k } of D) { const v = { k, x: x, y: y - 1548 * k }; V.k = k; PICOS.una(g.renglon, v); PICOS.una(g.pico, v); PICOS.retrata(g, v) } V.k = 0.5 }
    document.querySelector('#toca').remove()
    const h = document.createElement('div'); h.style.cssText = 'position:absolute;inset:0;color:#f8ecd2;font:500 23px/1.3 Jost,Futura,system-ui'
    h.innerHTML = [[148, 'Nadie contesta. En cada jalón le salen más picos y la letra ya no le cabe.'], [466, 'Alguien contesta. Los mismos picos se doblan, la caja se voltea y queda la respuesta.'], [778, 'Quién habla: el que apura, la que no grita, tú, Soma y los que te faltan.'], [1006, 'Quién cuenta. Sale, lo dice y se quita. Nunca abre más de un ojo.'], [1424, 'Quién pregunta. Lo abres tú, de a un doblez.']].map(([y, t]) => `<p style="position:absolute;left:58px;top:${y}px;margin:0">${t}</p>`).join('')
    const t = document.createElement('canvas'), g = t.getContext('2d'); t.width = 2000; t.height = 220; t.style.cssText = 'position:absolute;left:52px;top:36px;width:1000px;height:110px'; const r = Letra.renglon('Cajas de muchos lados', { alto: 128, semilla: 5, baila: 0.5, aire: 20 }); g.translate(10, 40); Letra.pinta(g, r.trazos, { punta: 21, canto: 11, angulo: -0.32, color: '#f8ecd2', semilla: 3 }); h.append(t)
    document.querySelector('#todo').append(h); PICOS.pinta()
  })
  await p.evaluate(() => PICOS.pinta()); await p.screenshot({ path: process.argv[2] }); await b.close(); s.close()
})
