// hojas.cjs: imprime las hojas de El Pendiente, en tinta negra sobre blanco
const { chromium } = require('playwright')
const path = require('path')
const D = __dirname
const H = [
  ['p1', 'portada', 3, 'NO CUADRA', 'Faltan 300 pesos y en la caja nada más estuvo la sobrina. La familia pide no sacar conclusiones antes de la cena.'],
  ['p2', 'portada', 5, 'NO CONTESTA', 'Preguntaron a las 6:40 si había. A las 7:15 ya habían comprado en otro lado.', 'fila'],
  ['p3', 'portada', 8, 'NO ARRANCA', 'Cumple un año la idea que todos dijeron que estaba buenísima.', 'fila'],
  ['p4', 'portada', 11, 'NO LLEGÓ', 'La cita de las cinco no llegó. El que sí venía se fue, porque le dijeron que estaba lleno.'],
  ['i1', 'interior', 3], ['i2', 'interior', 4], ['i3', 'interior', 9], ['i4', 'interior', 14],
  ['c1', 'clasif', 2], ['c2', 'clasif', 7],
]
;(async () => {
  const b = await chromium.launch()
  const c = await b.newContext({ viewport: { width: 1800, height: 2440 } })
  await Promise.all(H.map(async ([n, tipo, s, t = '', d = '', l = '']) => {
    const p = await c.newPage()
    p.on('pageerror', (e) => console.log(n, 'error', e.message))
    await p.goto('file://' + path.join(D, 'hojas.html') + '?' + new URLSearchParams({ tipo, s, ...(t && { t }), ...(d && { d }), ...(l && { l }) }))
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(250)
    await p.screenshot({ path: path.join(D, 'sale', `hoja-${n}.png`) })
  }))
  await b.close()
  console.log('listas', H.length)
})()
