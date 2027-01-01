// foto.cjs <archivo.html> <salida.png> <ancho> <alto> [densidad] [selector]
const { chromium } = require('playwright')
const [, , html, sale, w, h, d = '1', sel] = process.argv
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +d })
  p.on('pageerror', (e) => console.log('error', e.message))
  await p.goto('file://' + require('path').resolve(html))
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(150)
  if (sel) await (await p.$(sel)).screenshot({ path: sale, omitBackground: true })
  else await p.screenshot({ path: sale, omitBackground: true })
  await b.close()
})()
