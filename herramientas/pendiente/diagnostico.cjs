const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process')
const arriba = 'linear-gradient(180deg,rgb(24 4 2/.94),rgb(24 4 2/.86) 15%,rgb(24 4 2/.0) 30%)'
const P = {
  1: { f: 'k-lejos', velo: 'linear-gradient(180deg,rgb(24 4 2/.62),rgb(24 4 2/0) 28%)', t: '¿Qué tienes?', e: [[112, 628, 'Un negocio', '', -2], [+process.env.IX || 34, +process.env.IY || 372, 'Una idea', '', 3]], q: 'Toca lo tuyo.<br>No hay que escribir nada.', qe: 'height:58px', alto: 142 },
  2: { f: 'k-no-mensajes', velo: arriba, t: '¿Se te juntan<br>los mensajes?', dos: 1, alto: 158 },
  3: { f: 'k-ya-todo', est: 'transform:translateY(30px) scale(1.04)', velo: 'linear-gradient(180deg,rgb(18 50 150/.96),rgb(18 50 150/.84) 15%,rgb(18 50 150/0) 30%)', t: 'Ya hay solución.', e: [], q: 'Lo que siempre preguntan <b>se contesta solo</b>, y a ti te llega lo que sí te necesita.', b: 'Lo quiero para mi negocio' },
}
;(async () => { const b = await chromium.launch(), c = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage(); c.on('pageerror', (e) => console.log(e.message)); const logo = fs.readFileSync(path.join(__dirname, 'logo.svg'), 'utf8').trim()
  for (const n of (process.argv[2] || '1,2,3').split(',')) { await c.goto('file://' + path.join(__dirname, 'diagnostico.html') + '?' + new URLSearchParams({ p: JSON.stringify(P[n]), logo })); await c.evaluate(() => document.fonts.ready); await c.waitForTimeout(200); await c.screenshot({ path: path.join(__dirname, 'sale', `diagnostico-${n}.png`) }) } await b.close() })()
