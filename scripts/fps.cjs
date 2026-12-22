// FPS: qué tan fluida corre una pantalla con el procesador frenado, como si fuera una tableta
// modesta. Se corre solo: si hay otra cosa trabajando en la máquina, el número sale mal.
//
//   node scripts/fps.cjs v1:negocio --tecla ArrowRight           la entrada a la lámina que sigue
//   node scripts/fps.cjs v1:cartas --tecla s                     lo que pasa al contestar
//   node scripts/fps.cjs v1:gracias                              ya quieta
//
// Opciones:
//   --tam lap,cel        tamaños (lap y cel si no se dice)
//   --frena 4            cuántas veces más lento va el procesador
//   --tramos 0-2,2-5     en qué segundos medir, después de la tecla
//   --giro barberia      y --negocio "…": de quién es la visita
//   --van dali,alex      quiénes presentan
//   --clic '[data-op]'    en vez de una tecla, tocar eso
//
// La vara: 45 cuadros por segundo o más con `--frena 4`, y ningún cuadro de más de 100 ms.
const { TAM, navegador, pagina, ponEstado } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const estado = args[0]
const o = { tam: 'lap,cel', frena: '4', tramos: '0-2,2-5,5-9', tecla: '', clic: '', giro: 'restaurante', negocio: 'La Casona', van: '', puerto: '5180' }
for (let i = 1; i < args.length; i++) if (args[i].startsWith('--')) o[args[i].slice(2)] = args[++i]
if (!estado || estado.startsWith('--')) {
  console.log('Falta la pantalla. Ejemplo: node scripts/fps.cjs v1:negocio --tecla ArrowRight')
  process.exit(1)
}

;(async () => {
  const b = await navegador()
  const tramos = o.tramos.split(',').map((x) => x.split('-').map(Number))
  const hasta = Math.max(...tramos.map((x) => x[1]))
  const sale = []
  for (const tam of o.tam.split(',')) {
    const [w, h] = TAM[tam] || tam.split('x').map(Number)
    const p = await pagina(b, { ancho: w, alto: h, reloj: false })
    if (o.van) process.env.SOMA_VAN = o.van
    await ponEstado(p, +o.puerto, estado, { giro: o.giro, negocio: o.negocio, pasos: [] })
    await p.waitForTimeout(1500)
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +o.frena })
    await p.evaluate(() => {
      window.__d = []
      let a = performance.now()
      const f = (t) => (window.__d.push([t, t - a]), (a = t), requestAnimationFrame(f))
      requestAnimationFrame(f)
    })
    const t0 = await p.evaluate(() => performance.now())
    if (o.tecla) await p.keyboard.press(o.tecla)
    if (o.clic) await p.evaluate((c) => document.querySelector(c).click(), o.clic)
    await p.waitForTimeout(hasta * 1000 + 200)
    const d = await p.evaluate(() => window.__d)
    for (const [a, z] of tramos) {
      const x = d.filter(([t]) => t - t0 >= a * 1000 && t - t0 < z * 1000).map(([, v]) => v)
      const orden = [...x].sort((m, n) => m - n)
      sale.push({ tam, segundos: `${a}-${z}`, cps: Math.round(1000 / (x.reduce((m, n) => m + n, 0) / x.length)), p95: Math.round(orden[Math.floor(orden.length * 0.95)]), peor: Math.round(orden.at(-1)) })
    }
    if (p.errores.length) console.log(p.errores.join('\n'))
    await p.close()
  }
  await b.close()
  console.table(sale)
})()
