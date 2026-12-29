// Las fotos de la página quieta (para quien no tiene 3D o pidió menos movimiento) y la tarjeta que sale al
// compartir el enlace. Salen de la misma escena, así que siempre se parecen.
//   node herramientas/anillo/quietas.cjs <puerto> <carpeta para los PNG>
//   python herramientas/anillo/quietas.py <esa carpeta> public/web
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const [puerto, SALE] = process.argv.slice(2)
fs.mkdirSync(SALE, { recursive: true })
const ESCONDE = '.atras, main, .nav, #etiqueta, #ticket { opacity: 0 !important } html, body { background: transparent !important }'
const TOMAS = [
  { n: 'h', w: 1296, h: 810, d: 1.5 },
  { n: 'v', w: 390, h: 844, d: 2 },
]
const cuadro = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))

/** Un sistema solo, en su celular y con luz de estudio. Corre dentro de la página. */
function retrata(i) {
  const { E, sistemas } = window, s = sistemas[i], c = E.P.find((q) => q.ruta === s.ruta)
  s.viva.pinta(0.97)
  E.pinta(30, 0, {
    sinCielo: true,
    vineta: 0,
    brillo: 0.02,
    pared: [0.02, 0.03, 0.06],
    sol: [0.62, -0.62, 0.48],
    placas: (P) =>
      P.forEach((q) => {
        q.alfa = q === c ? 1 : 0
        if (q === c) Object.assign(q, { pos: [0, -4, 0], R: [[0.94, 0.34, 0], [-0.34, 0.94, 0], [0, 0, 1]], propia: s.tex, pix: s.pix, mez: 1, esc: 1 })
      }),
    camara: () => ({ lejos: (c.h * 1000) / (0.86 * E.H), rumbo: 0, alza: 3, rueda: 4, f: 1000, cx: 0, cy: 0, mira: [0, -4, 0] }),
  })
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const abre = async (w, h, d) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d })).newPage()
    p.on('pageerror', (e) => console.log('error:', e.message.slice(0, 200)))
    await p.goto(`http://localhost:${puerto}/web/?cuadros`)
    await p.waitForFunction(() => document.title === 'listo', null, { timeout: 50000 })
    return p
  }
  const fondos = async ({ n, w, h, d }) => {
    const p = await abre(w, h, d)
    await p.addStyleTag({ content: ESCONDE })
    for (const [cual, y] of [['portada', 0], ['pie', 1e6]]) {
      await p.evaluate((y) => window.pon(30, Math.min(y, document.documentElement.scrollHeight - innerHeight)), y)
      await cuadro(p)
      await p.screenshot({ path: path.join(SALE, `${cual}-${n}.png`), omitBackground: true })
    }
    await p.context().close()
  }
  const sistemas = async () => {
    const p = await abre(420, 860, 1.4)
    await p.addStyleTag({ content: ESCONDE })
    const n = await p.evaluate(() => window.sistemas.length)
    for (let i = 0; i < n; i++) {
      await p.evaluate(retrata, i)
      await p.screenshot({ path: path.join(SALE, `sistema-${i}.png`), omitBackground: true })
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
  await Promise.all([...TOMAS.map(fondos), sistemas(), tarjeta()])
  await b.close()
})()
