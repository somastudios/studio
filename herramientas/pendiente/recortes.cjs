// recortes.cjs: cada letra del titular, cortada de un periódico distinto
const { chromium } = require('playwright')
const path = require('path')
const D = __dirname
const U = 200 // pixeles por unidad (10 cm)
const H = {
  N: { u: [6.1, 9.9], palabra: 'NADIE', f: 'Anton', alto: 0.72, x: 0.075, y: 0.085, ancho: 0.82, texto: 25, cols: 3, s: 3, fotos: 0.9 },
  O: { u: [6.9, 10.2], palabra: 'OCHO', f: 'Abril', alto: 0.7, x: 0.06, y: 0.09, ancho: 0.86, texto: 24, cols: 3, s: 7, fotos: 0.6 },
  C: { u: [2.5, 4.5], palabra: 'CAJA', f: 'Gothic', alto: 0.66, x: 0.14, y: 0.13, ancho: 0.7, texto: 15, cols: 2, s: 11 },
  U: { u: [2.6, 4.4], palabra: 'URGE', f: 'Abril', alto: 0.6, x: 0.08, y: 0.17, ancho: 0.84, texto: 14, cols: 2, s: 13, neg: true },
  A: { u: [2.5, 4.7], palabra: 'AGOSTO', f: 'Anton', alto: 0.64, x: 0.08, y: 0.1, ancho: 0.84, texto: 15, cols: 2, s: 17 },
  D: { u: [2.5, 4.3], palabra: 'DEBE', f: 'Alfa', alto: 0.6, x: 0.07, y: 0.15, ancho: 0.84, texto: 14, cols: 2, s: 19 },
  R: { u: [2.6, 4.6], palabra: 'RENTA', f: 'Playfair', alto: 0.58, x: 0.07, y: 0.14, ancho: 0.88, texto: 14, cols: 2, s: 23, neg: true },
  A2: { u: [2.6, 4.5], palabra: 'ABRE', f: 'Bowlby', alto: 0.58, x: 0.05, y: 0.15, ancho: 0.9, texto: 15, cols: 2, s: 29 },
}
;(async () => {
  const b = await chromium.launch()
  const c = await b.newContext({ viewport: { width: 1500, height: 2100 } })
  await Promise.all(Object.entries(H).map(async ([n, o]) => {
    const p = await c.newPage()
    p.on('pageerror', (e) => console.log(n, 'error', e.message))
    await p.goto('file://' + path.join(D, 'recortes.html'))
    const k = n === 'N' || n === 'O' ? U : U * 1.4
    await p.evaluate((o) => pinta(o), { ...o, w: Math.round(o.u[0] * k), h: Math.round(o.u[1] * k) })
    await (await p.$('#r')).screenshot({ path: path.join(D, 'sale', `rec-${n}.png`) })
  }))
  const p = await c.newPage()
  await p.goto('file://' + path.join(D, 'recortes.html'))
  await p.evaluate(() => mano({ w: 1500, h: 1100, t: 'ya', fs: 760, x: 150, y: -40, r: -6, g: 10 }))
  await p.waitForTimeout(200)
  await (await p.$('#r')).screenshot({ path: path.join(D, 'sale', 'rec-ya.png') })
  await b.close()
  console.log('recortes', Object.keys(H).length)
})()
