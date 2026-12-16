// La intro de la portada («Lo que lo detiene»), cuadro por cuadro. Detiene el reloj del motor
// de trazo en los instantes que se piden, así que cada foto es exactamente ese instante.
//   node scripts/intro.cjs <puerto> <carpeta-de-salida> [ancho] [alto] [negocio]
// Deja espera.png, detalle.png y libre.png (tiras de cuadros), cartel.png (el paso al logo, en
// tiempo real) y salta.png. Al final dice cuánto tarda un cuadro con el procesador frenado.
const { chromium } = require('playwright')
const { avanza } = require('./lib/soma.cjs')
const fs = require('fs')
const path = require('path')
const [, , puerto, salida, ancho = '1440', alto = '810', negocio = 'La Casona'] = process.argv

const ESPERA = [0.0, 0.55, 0.84, 0.95, 1.3, 1.97, 2.1, 2.92, 3.3, 3.55, 3.8, 4.2, 4.7, 5.3, 5.8, 6.3]
const DETALLE = [0.0, 0.2, 0.34, 0.4, 0.44, 0.53, 0.66, 0.74, 0.9, 1.02, 1.08, 1.12, 1.2, 1.3, 1.45, 1.85]
const LIBRE = [1.9, 2.0, 2.12, 2.3, 2.5, 2.66, 2.78, 2.82, 2.9, 3.0, 3.12, 3.3, 3.45, 3.56, 3.75, 3.95]

;(async () => {
  const dir = path.resolve(salida)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch()
  const errores = []
  // `reloj: false` deja el tiempo de verdad: hace falta para medir cuadros por segundo
  const abre = async ({ reloj = true, ...opciones } = {}) => {
    const p = await b.newPage({ viewport: { width: +ancho, height: +alto }, deviceScaleFactor: 1, ...opciones })
    p.conReloj = reloj
    if (reloj) await p.clock.install()
    p.on('pageerror', (e) => errores.push(e.message))
    p.on('console', (m) => m.type() === 'error' && !/supabase|Failed to load|ERR_|net::/i.test(m.text()) && errores.push('consola: ' + m.text()))
    await p.addInitScript(() => {
      try {
        localStorage.setItem('soma.local', '1')
        localStorage.setItem('soma.nombre', 'Dalí')
      } catch {}
    })
    await p.goto(`http://localhost:${puerto}/#/presala`)
    await avanza(p, 1000)
    await p.fill('#ps-negocio', negocio)
    await p.locator('[data-nicho="restaurante"]').click()
    await p.locator('[data-empezar]').click()
    await avanza(p, 1600)
    return p
  }
  // una tira: cada instante, su foto; todas en una hoja
  const tira = async (p, nombre, instantes, cols = 4) => {
    const fotos = []
    for (const s of instantes) {
      await p.evaluate((x) => window.Trazo.fija(x), s)
      const f = `${dir}/_${nombre}-${s.toFixed(2)}.png`
      await p.screenshot({ path: f })
      fotos.push([f, s])
    }
    await hoja(nombre, fotos, cols)
  }
  const hoja = async (nombre, fotos, cols = 4) => {
    const h = await b.newPage({ viewport: { width: cols * 372 + 12, height: 400 }, deviceScaleFactor: 1 })
    const html = `<body style="margin:0;background:#222;font:12px system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},360px);gap:12px;padding:12px">${fotos
      .map(([f, s]) => `<figure style="margin:0"><img src="${path.basename(f)}" style="width:100%;display:block"><figcaption style="padding:3px 0">${typeof s === 'number' ? s.toFixed(2) + ' s' : s}</figcaption></figure>`)
      .join('')}</div></body>`
    fs.writeFileSync(`${dir}/_hoja.html`, html)
    await h.goto(`file://${dir}/_hoja.html`)
    await h.waitForTimeout(500)
    await h.screenshot({ path: `${dir}/${nombre}.png`, fullPage: true })
    await h.close()
    for (const [f] of fotos) fs.rmSync(f, { force: true })
  }

  // 1. La espera, detenida en sus instantes.
  let p = await abre()
  await tira(p, 'espera', ESPERA)
  // 2. El corto, con su reloj en cero: el detalle y el dueño libre.
  await p.evaluate(() => window.__intro.pelicula())
  await avanza(p, 200)
  await tira(p, 'detalle', DETALLE)
  await tira(p, 'libre', LIBRE)
  await p.close()

  // 3. El toque de verdad: el paso del corto al logo y el cartel, con el reloj adelantado a mano.
  p = await abre()
  const fotos = []
  await p.mouse.click(+ancho * 0.6, +alto * 0.5)
  let va = 0
  for (const ms of [60, 500, 1200, 1700, 2100, 2500, 2900, 3250, 3600, 3800, 4000, 4250, 4500, 4900, 5400, 6200]) {
    await avanza(p, ms - va, { fino: true }) // cuadro por cuadro: cada foto es exactamente ese instante
    va = ms
    const f = `${dir}/_cartel-${ms}.png`
    await p.screenshot({ path: f })
    fotos.push([f, `${ms} ms`])
  }
  await hoja('cartel', fotos)
  const final = await p.evaluate(() => ({ paso: window.__intro.paso, cta: !!document.querySelector('.is-on .s0-cta') && getComputedStyle(document.querySelector('.is-on .s0-cta')).visibility, lienzos: document.querySelectorAll('.s0-intro').length }))
  await p.close()

  // 4. Saltar a medio corto: queda el cartel completo.
  p = await abre()
  await p.mouse.click(+ancho * 0.5, +alto * 0.5)
  await avanza(p, 900)
  await p.mouse.click(+ancho * 0.5, +alto * 0.5)
  await avanza(p, 500)
  const f = `${dir}/_salta.png`
  await p.screenshot({ path: f })
  const saltado = await p.evaluate(() => ({ paso: window.__intro.paso, lienzos: document.querySelectorAll('.s0-intro').length }))
  await hoja('salta', [[f, 'saltada a los 0.9 s']], 1)
  await p.close()

  // 5. Con movimiento reducido no hay espera: sale el cartel.
  p = await abre({ reducedMotion: 'reduce' })
  const reducido = await p.evaluate(() => ({ paso: window.__intro?.paso, lienzos: document.querySelectorAll('.s0-intro').length, aviso: !!document.querySelector('.s0-toca') }))
  await p.close()

  // 6. Cuánto tarda un cuadro con el procesador frenado 4 veces (con el tiempo de verdad).
  p = await abre({ reloj: false })
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const medir = () =>
    p.evaluate(
      () =>
        new Promise((listo) => {
          const t = []
          let antes = performance.now()
          const paso = (ahora) => {
            t.push(ahora - antes)
            antes = ahora
            t.length < 150 ? requestAnimationFrame(paso) : listo(t.slice(10))
          }
          requestAnimationFrame(paso)
        }),
    )
  const resumen = (t) => {
    const o = [...t].sort((a, b) => a - b)
    return `mediana ${o[Math.floor(o.length / 2)].toFixed(1)} ms, peor ${o[o.length - 1].toFixed(1)} ms, ${Math.round(1000 / (t.reduce((s, x) => s + x, 0) / t.length))} cuadros por segundo`
  }
  const enEspera = resumen(await medir())
  await p.mouse.click(+ancho * 0.5, +alto * 0.5)
  await p.waitForTimeout(150)
  const enCorto = resumen(await medir())
  await p.close()

  console.log(JSON.stringify({ final, saltado, reducido, frenado4x: { espera: enEspera, corto: enCorto } }, null, 1))
  console.log(errores.length ? errores.join('\n') : 'sin errores')
  await b.close()
})()
