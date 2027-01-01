// carteles.cjs <densidad> <1:archivo> <2:archivo> <3:archivo>: cada póster con su cabecera, su texto y su botón
const { chromium } = require('playwright'), path = require('path'), fs = require('fs')
const [, , d, ...l] = process.argv, logo = fs.readFileSync(path.join(__dirname, 'logo.svg'), 'utf8').trim()
;(async () => {
  const b = await chromium.launch()
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +d })
  await Promise.all(l.map(async (x) => {
    const [n, f] = x.split(':'), p = await c.newPage()
    p.on('pageerror', (e) => console.log(n, e.message))
    await p.goto('file://' + path.join(__dirname, 'cartel.html') + '?' + new URLSearchParams({ p: n, f, logo }))
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300)
    await p.screenshot({ path: path.join(__dirname, 'sale', `cartel-${n}.png`) })
  }))
  await b.close()
})()
