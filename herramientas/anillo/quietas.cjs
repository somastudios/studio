// Las fotos de la página quieta (para quien no tiene 3D o pidió menos movimiento) y la tarjeta que sale al
// compartir el enlace. Salen de la misma escena, así que siempre se parecen.
//   node herramientas/anillo/quietas.cjs <puerto> <carpeta para los PNG>
//   python herramientas/anillo/quietas.py <esa carpeta> public/web
// También apunta en src/web/quietas.json qué hay en la mesa de cada foto acostada que le puede quedar debajo al texto.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [puerto, SALE] = process.argv.slice(2)
fs.mkdirSync(SALE, { recursive: true })
const ESCONDE = '.atras, main, .nav, .sigue, #etiqueta, #ticket, .papelito, .canto-m, .esquina, .luz-que-pasa { opacity: 0 !important } html, body { background: transparent !important }'
const TOMAS = [
  { n: 'h', w: 1296, h: 810, d: 1.5 },
  { n: 'v', w: 390, h: 844, d: 2 },
  { n: 'c', w: 390, h: 664, d: 2, solo: true }, // un teléfono con las barras del navegador: lo que llena la pantalla
  { n: 'a', w: 1536, h: 730, d: 1.25, nada: true }, // una laptop con las barras del navegador: nada más los lugares
]
const cuadro = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const abre = async (w, h, d) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d })).newPage()
    p.on('pageerror', (e) => console.log('error:', e.message.slice(0, 200)))
    await p.goto(`http://localhost:${puerto}/web/?cuadros`)
    await p.waitForFunction(() => document.title === 'listo', null, { timeout: 50000 })
    return p
  }
  const mesas = {}
  const fondos = async ({ n, w, h, d, solo, nada }) => {
    const p = await abre(w, h, d)
    await p.addStyleTag({ content: ESCONDE })
    for (const [cual, y] of nada ? [] : [['portada', 0], ['pie', 1e6]]) {
      await p.evaluate((y) => window.pon(30, Math.min(y, document.documentElement.scrollHeight - innerHeight)), y)
      await cuadro(p)
      await p.screenshot({ path: path.join(SALE, `${cual}-${n}.png`), omitBackground: true })
    }
    // la vitrina, con las cuatro páginas en su pantalla y el nombre de cada quien
    if (!nada) {
      const s = await p.addStyleTag({ content: 'main { opacity: 1 !important } main * { visibility: hidden !important } .vitrina, .vitrina * { visibility: visible !important }' })
      await p.evaluate(() => (window.pon(30, window.G.s.hechos.a), window.pon(30, window.G.s.hechos.a)))
      await cuadro(p)
      await p.screenshot({ path: path.join(SALE, `hechos-${n}.png`) })
      await s.evaluate((e) => e.remove())
    }
    // cada sistema en su lugar, con la pantalla ya completa
    for (let i = 0; !solo && i < (await p.evaluate(() => window.sistemas.length)); i++) {
      await p.evaluate((i) => {
        const y = window.G.paradas()[window.G.tramos()[`lugar${i}`][0]]
        window.pon(30, y)
        window.pon(30, y)
      }, i)
      await cuadro(p)
      await p.screenshot({ path: path.join(SALE, `lugar-${i}-${n}.png`) })
      const e = w > h && await p.evaluate((i) => {
        const { E, sistemas } = window, q = sistemas[i], v = q.lugares.ancha.estorbo, L = E.lugar
        return v && [q.lugar, v.map((k, j) => +((k * L.s + (j ? L.oy : L.ox)) / (j ? E.H : E.W)).toFixed(4))]
      }, i)
      if (e) ((mesas[n] ||= { tam: [w, h] })[e[0]] = e[1])
    }
    await p.context().close()
  }
  const tarjeta = async () => {
    const p = await abre(1200, 630, 1)
    await p.addStyleTag({ content: '.nav, .portada-pie, #etiqueta { opacity: 0 !important }' })
    await p.evaluate(() => window.pon(30, 0))
    await cuadro(p)
    await p.screenshot({ path: path.join(SALE, 'tarjeta.png') })
    await p.context().close()
  }
  const solo = process.env.SOLO // SOLO=c vuelve a tomar nada más esas
  await Promise.all([...TOMAS.filter((t) => !solo || t.n === solo).map(fondos), ...(solo ? [] : [tarjeta()])])
  await b.close()
  if (!solo) fs.writeFileSync(path.join(__dirname, '../../src/web/quietas.json'), JSON.stringify({ h: mesas.h, a: mesas.a }) + '\n')
})()
