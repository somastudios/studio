// El recibo que abre el cliente, de punta a punta, con un servidor de mentira.
//   node scripts/recibo.cjs <puerto> [carpeta para las capturas]
// Revisa que no truene, que quepa en cinco tamaños, que el sello quede puesto, y los casos raros:
// el pago que se confirma mientras espera, el que no existe, sin señal, el que se arrepintió.
const { chromium } = require('playwright')
const path = require('path')
const [, , puerto = '5180', dir = ''] = process.argv
const ID = '7c3f91ad-1b2c-4d3e-8f4a-5b6c7d8e9f00'
const BASE = { id: ID, pagado: true, fecha: '2026-12-22', monto: 1800, moneda: 'MXN', concepto: 'Membresía mensual', metodo: 'transferencia', cubre_hasta: '2027-01-22', recibio: 'Alex', negocio: 'La Casona', contacto: 'Rosa Pérez', soma: { whatsapp: '3411234567' } }
const TAM = { 'cel-chico': [360, 640], cel: [390, 844], 'tab-v': [820, 1180], lap: [1280, 720], 1920: [1920, 1080] }

// nombre, tamaño, lo que va después del #, lo que contesta el servidor (por turno), qué se espera
const CASOS = [
  ['pagado', 'cel', ID, [BASE], /^Gracias, Rosa$/],
  ['pagado', 'cel-chico', ID, [{ ...BASE, monto: 128500.5, concepto: 'Pago único del sistema de pedidos e inventario', cubre_hasta: null, negocio: 'Restaurante y Marisquería Los Girasoles de Ciudad Guzmán' }], /^Gracias, Rosa$/],
  ['pagado', 'lap', ID, [BASE], /^Gracias, Rosa$/],
  ['pagado', 'tab-v', ID, [{ ...BASE, contacto: null, soma: null, metodo: 'stripe', recibio: 'Stripe' }], /^Gracias$/],
  ['pagado', '1920', ID, [BASE], /^Gracias, Rosa$/],
  ['reducido', 'cel', ID, [BASE], /^Gracias, Rosa$/, { reducedMotion: 'reduce' }],
  ['confirmando', 'cel', ID, [{ ...BASE, pagado: false }, { ...BASE, pagado: false }, BASE], /^Gracias, Rosa$/],
  ['roto', 'cel', 'abc', [], /^No encontramos/],
  ['gracias', 'cel', 'gracias', [], /^Gracias por su pago$/],
  ['cancelado', 'lap', 'cancelado', [], /^No se hizo ningún cobro$/],
]

;(async () => {
  const b = await chromium.launch()
  const fallas = []
  const una = async ([nombre, tam, hash, contesta, titulo, extra = {}]) => {
    const [width, height] = TAM[tam]
    const c = await b.newContext({ viewport: { width, height }, hasTouch: width < 900, isMobile: width < 900, deviceScaleFactor: 2, ...extra })
    const p = await c.newPage()
    const mal = (t) => fallas.push(`${nombre} (${tam}): ${t}`)
    p.on('pageerror', (e) => mal('truena: ' + e.message))
    p.on('console', (m) => m.type() === 'error' && mal('consola: ' + m.text().slice(0, 160)))
    let turno = 0
    await p.route('**/rest/v1/rpc/recibo_ver', (r) => r.fulfill({ json: contesta[Math.min(turno++, contesta.length - 1)] ?? null }))
    await p.goto(`http://localhost:${puerto}/recibo/#${hash}`)
    await p.waitForSelector('.rc.ya', { timeout: 20000 })
    if (nombre === 'confirmando') {
      await p.waitForFunction(() => document.querySelector('.rc-t').textContent.startsWith('Confirmando'), null, { timeout: 5000 }).catch(() => mal('no avisa que está confirmando'))
      if (dir) await p.waitForTimeout(500), await p.screenshot({ path: path.join(dir, 'recibo-confirmando-espera.png') })
    }
    await p.waitForFunction((re) => new RegExp(re).test(document.querySelector('.rc-t').textContent), titulo.source, { timeout: 12000 }).catch(async () => mal('dice «' + (await p.textContent('.rc-t')) + '»'))
    if (dir && nombre === 'pagado' && (tam === 'cel' || tam === 'lap')) {
      for (const [i, ms] of [700, 700, 700, 350, 250, 200].entries()) await p.waitForTimeout(ms), await p.screenshot({ path: path.join(dir, `recibo-paso-${tam}-${i}.png`) })
    }
    await p.waitForTimeout(contesta.length ? 4200 : 700)
    const r = await p.evaluate(() => {
      const caja = (s) => document.querySelector(s)?.getBoundingClientRect().toJSON()
      const rc = document.querySelector('.rc')
      return { ancho: rc.scrollWidth - rc.clientWidth, papel: caja('.rc-papel'), acc: caja('.rc-acc'), sello: getComputedStyle(document.querySelector('.rc-sello') || document.body).opacity, t: caja('.rc-t'), alto: rc.scrollHeight, w: innerWidth, h: innerHeight }
    })
    if (r.ancho > 0) mal(`se sale ${r.ancho} px a lo ancho`)
    if (contesta.length) {
      if (r.sello !== '1') mal('el sello no quedó puesto')
      if (!r.papel?.height || r.papel.left < 0 || r.papel.right > r.w) mal('el papel no cabe')
      if (width > height && r.papel.bottom > r.h + 1) mal(`el papel se sale por abajo ${Math.round(r.papel.bottom - r.h)} px`)
    }
    if (dir) await p.screenshot({ path: path.join(dir, `recibo-${nombre}-${tam}.png`), fullPage: false })
    if (nombre === 'pagado' && tam === 'cel') {
      const [baja] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }).catch(() => null), p.click('[data-guarda]')])
      if (!baja) mal('«Guardar imagen» no baja nada')
      else if (!/^Recibo La Casona 7C3F-91AD\.png$/.test(baja.suggestedFilename())) mal('la imagen se llama ' + baja.suggestedFilename())
      else if (dir) await baja.saveAs(path.join(dir, 'recibo-imagen.png'))
    }
    await c.close()
  }
  for (let i = 0; i < CASOS.length; i += 4) await Promise.all(CASOS.slice(i, i + 4).map((c) => una(c).catch((e) => fallas.push(`${c[0]} (${c[1]}): ${e.message.split('\n')[0]}`))))
  await b.close()
  if (fallas.length) return console.error(fallas.join('\n')), process.exit(1)
  console.log(`el recibo, bien en ${CASOS.length} casos`)
})()
