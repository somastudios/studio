// La intro de la portada («Cuesta arriba»), cuadro por cuadro. Detiene el reloj del motor de
// trazo en los instantes que se piden, así que cada foto es exactamente ese instante.
//   node scripts/intro.cjs <puerto> <carpeta-de-salida> [ancho] [alto] [--solo espera,corto,cartel,salta,fps] [--grande 0.62,1.3]
// Deja espera.png y corto.png (tiras de cuadros), cartel.png (del azul al logo, en tiempo real) y
// salta.png. Con --grande guarda además esos segundos del corto a tamaño completo. Al final dice
// cuánto tarda un cuadro con el procesador frenado.
const { chromium } = require('playwright')
const { avanza } = require('./lib/soma.cjs')
const fs = require('fs')
const path = require('path')
const args = process.argv.slice(2)
const opcion = (n) => { const i = args.indexOf(n); return i < 0 ? '' : args.splice(i, 2)[1] }
const solo = opcion('--solo').split(',').filter(Boolean)
const grande = opcion('--grande').split(',').filter(Boolean).map(Number)
const toca = (que) => !solo.length || solo.includes(que)
const [puerto, salida, ancho = '1440', alto = '810'] = args
const negocio = 'La Casona'

const ESPERA = [0.0, 0.34, 0.62, 1.0, 1.45, 1.8, 2.2, 2.6, 2.95, 3.3, 3.62, 3.85, 4.2, 4.5, 4.95, 5.2, 5.6, 6.0, 6.8, 7.2]
const CORTO = [0.04, 0.16, 0.3, 0.42, 0.52, 0.58, 0.625, 0.66, 0.74, 0.84, 0.94, 1.04, 1.14, 1.22, 1.3, 1.46, 1.6, 1.7, 1.76, 1.88, 2.0, 2.12, 2.24, 2.4, 2.55, 2.7, 2.9, 3.1, 3.3, 3.5, 3.7, 3.85]

;(async () => {
  const dir = path.resolve(salida)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch()
  const errores = []
  // `reloj: false` deja el tiempo de verdad: hace falta para medir cuadros por segundo
  const abre = async ({ reloj = true, ...opciones } = {}) => {
    const p = await b.newPage({ viewport: { width: +ancho, height: +alto }, deviceScaleFactor: 1, ...opciones })
    p.conReloj = reloj
    if (reloj) {
      // detenido: solo corre cuando se le pide, así cada foto es exactamente ese instante
      const dia = new Date('2026-12-16T21:00:00').getTime()
      await p.clock.install({ time: dia })
      await p.clock.pauseAt(dia + 1000)
    }
    p.on('pageerror', (e) => errores.push(e.message))
    p.on('console', (m) => m.type() === 'error' && !/supabase|Failed to load|ERR_|net::/i.test(m.text()) && errores.push('consola: ' + m.text()))
    await p.addInitScript(() => {
      try {
        localStorage.setItem('soma.local', '1')
        localStorage.setItem('soma.nombre', 'Dalí')
      } catch {}
      Element.prototype.requestFullscreen = () => Promise.resolve() // en pantalla completa no deja cambiar de tamaño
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

  const cols = +ancho < +alto ? 8 : 4
  let p
  const dicho = {}
  // 1. La espera y el corto, detenidos en sus instantes.
  if (toca('espera') || toca('corto')) {
    p = await abre()
    if (toca('espera')) {
      await p.evaluate(() => window.__intro.espera())
      await tira(p, 'espera', ESPERA, cols)
    }
    if (toca('corto')) {
      await p.evaluate(() => { document.body.dataset.intro = 'corre'; document.querySelector('.s0-toca').style.visibility = 'hidden'; window.__intro.pelicula(3.35) })
      await avanza(p, 400)
      await tira(p, 'corto', CORTO, cols)
    }
    for (const t of grande) {
      await p.evaluate((x) => window.Trazo.fija(x), t)
      await p.screenshot({ path: `${dir}/a-${t.toFixed(2)}.png` })
    }
    await p.close()
  }

  // 2. El toque de verdad: del azul al logo y el cartel, con el reloj adelantado a mano.
  if (toca('cartel')) {
    p = await abre()
    const fotos = []
    await p.mouse.click(+ancho * 0.6, +alto * 0.3)
    let va = 0
    for (const ms of [60, 640, 3300, 3700, 3860, 3930, 3970, 4040, 4120, 4200, 4260, 4320, 4380, 4440, 4500, 4600, 4700, 4850, 5100, 5600]) {
      await avanza(p, ms - va, { fino: true }) // cuadro por cuadro: cada foto es exactamente ese instante
      va = ms
      const f = `${dir}/_cartel-${ms}.png`
      await p.screenshot({ path: f })
      fotos.push([f, `${ms} ms`])
    }
    await hoja('cartel', fotos, cols)
    dicho.final = await p.evaluate(() => ({ paso: window.__intro.paso, cta: !!document.querySelector('.is-on .s0-cta') && getComputedStyle(document.querySelector('.is-on .s0-cta')).visibility, lienzos: document.querySelectorAll('.s0-intro').length, azul: getComputedStyle(document.querySelector('.s0-azul')).visibility, intro: document.body.dataset.intro || 'no' }))
    await p.close()
  }

  // 3. Saltar a medio corto: queda el cartel completo.
  if (toca('salta')) {
    p = await abre()
    await p.mouse.click(+ancho * 0.5, +alto * 0.5)
    await avanza(p, 900)
    await p.mouse.click(+ancho * 0.5, +alto * 0.5)
    await avanza(p, 500)
    const f = `${dir}/_salta.png`
    await p.screenshot({ path: f })
    dicho.saltado = await p.evaluate(() => ({ paso: window.__intro.paso, lienzos: document.querySelectorAll('.s0-intro').length, azul: getComputedStyle(document.querySelector('.s0-azul')).visibility }))
    await hoja('salta', [[f, 'saltada a los 0.9 s']], 1)
    await p.close()
    // girar la tableta a media espera: se vuelve a dibujar para la otra forma, sin dejar dos lienzos
    p = await abre()
    await p.setViewportSize({ width: +alto, height: +ancho })
    await avanza(p, 600)
    dicho.girada = await p.evaluate(() => ({ lienzos: document.querySelectorAll('.s0-intro').length, caja: document.querySelector('.s0-intro .s0i-todo').getAttribute('viewBox') }))
    await p.mouse.click(60, 60)
    await avanza(p, 6500)
    dicho.girada.paso = await p.evaluate(() => window.__intro.paso)
    await p.close()
  }

  // 4. Con movimiento reducido no hay espera: sale el cartel.
  if (toca('salta')) {
  p = await abre({ reducedMotion: 'reduce' })
  dicho.reducido = await p.evaluate(() => ({ paso: window.__intro?.paso, lienzos: document.querySelectorAll('.s0-intro').length, aviso: !!document.querySelector('.s0-toca') }))
  await p.close()
  }

  // 5. Cuánto tarda un cuadro con el procesador frenado 4 veces (con el tiempo de verdad).
  if (toca('fps')) {
  p = await abre({ reloj: false })
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const medir = (segundos) =>
    p.evaluate(
      (seg) =>
        new Promise((listo) => {
          const t = []
          let antes = performance.now()
          const inicio = antes
          const paso = (ahora) => {
            t.push(ahora - antes)
            antes = ahora
            ahora - inicio < seg * 1000 ? requestAnimationFrame(paso) : listo(t.slice(4))
          }
          requestAnimationFrame(paso)
        }),
      segundos,
    )
  // Aquí no hay tarjeta de video: juntar las capas lo hace el procesador y eso limita los cuadros
  // por segundo más que en una tableta. Lo que sí se compara es el trabajo del hilo principal por
  // cuadro: tiene que caber en 16.7 ms.
  await cdp.send('Performance.enable')
  const trabajo = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const resumen = async (seg) => {
    const a = await trabajo()
    const t = await medir(seg)
    const d = await trabajo()
    const ms = (n) => ((d[n] - a[n]) * 1000) / t.length
    return `${ms('TaskDuration').toFixed(1)} ms de trabajo por cuadro (código ${ms('ScriptDuration').toFixed(1)}) · ${Math.round(1000 / (t.reduce((s, x) => s + x, 0) / t.length))} cuadros por segundo`
  }
  dicho.frenado4x = { espera: await resumen(4) }
  await p.mouse.click(+ancho * 0.5, +alto * 0.5)
  for (const [que, seg] of [['vuela', 0.6], ['devana', 1.1], ['carrito', 0.9], ['avanza', 0.9], ['azul', 1.2]]) dicho.frenado4x[que] = await resumen(seg)
  await p.close()
  }

  if (Object.keys(dicho).length) console.log(JSON.stringify(dicho, null, 1))
  console.log(errores.length ? errores.join('\n') : 'sin errores')
  await b.close()
})()
