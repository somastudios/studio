// PERFIL: a dónde se va el tiempo de una pantalla. Se usa cuando `fps.cjs` sale bajo.
//
//   node scripts/perfil.cjs v1:cartas --giro hotel
//   node scripts/perfil.cjs v1:cartas --giro hotel --tam cel --dentro ".vk-local svg.lo"
//   node scripts/perfil.cjs v2:decision --clic '[data-op="contado"] button' --espera 5000
//
// Dice cuántas piezas hay y cuántas se ven, cuántos atributos cambian por segundo (eso es lo que
// obliga a repintar) y qué funciones se llevan más tiempo. Se corre solo, igual que `fps.cjs`.
const { TAM, navegador, pagina, ponEstado } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const estado = args[0]
const o = { tam: 'lap', giro: 'restaurante', negocio: 'La Casona', puerto: '5180', dentro: 'svg', clic: '', espera: '1500' }
for (let i = 1; i < args.length; i++) if (args[i].startsWith('--')) o[args[i].slice(2)] = args[++i]

;(async () => {
  const b = await navegador()
  const [w, h] = TAM[o.tam] || o.tam.split('x').map(Number)
  const p = await pagina(b, { ancho: w, alto: h, reloj: false })
  await ponEstado(p, +o.puerto, estado, { giro: o.giro, negocio: o.negocio, pasos: [] })
  if (o.clic) await p.evaluate((c) => document.querySelector(c).click(), o.clic)
  await p.waitForTimeout(+o.espera)
  const piezas = await p.evaluate((sel) => {
    const svg = [...document.querySelectorAll(sel)].filter((x) => x.closest('svg') && x.getClientRects().length)
    const todas = svg.flatMap((s) => [...s.querySelectorAll('path')])
    window.__m = {}
    new MutationObserver((l) => l.forEach((x) => (window.__m[x.attributeName] = (window.__m[x.attributeName] || 0) + 1))).observe(document.body, { attributes: true, subtree: true })
    return [todas.length, todas.filter((x) => (x._v ? !x._v.duerme && !x._v.tapado : x.checkVisibility())).length]
  }, o.dentro)
  await p.waitForTimeout(1000)
  const cambios = await p.evaluate(() => window.__m)
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Performance.enable')
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 })
  const mide = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
  const antes = await mide()
  await cdp.send('Profiler.start')
  await p.waitForTimeout(3000)
  const { profile } = await cdp.send('Profiler.stop')
  const luego = await mide()
  const por = (n) => Math.round(((luego[n] - antes[n]) / 3) * 1000)
  const nodo = Object.fromEntries(profile.nodes.map((n) => [n.id, n.callFrame]))
  const propio = {}
  profile.samples.forEach((id, i) => {
    const f = nodo[id]
    const k = `${f.functionName || '(sin nombre)'} · ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`
    propio[k] = (propio[k] || 0) + profile.timeDeltas[i] / 3000
  })
  console.log(`${estado} · ${o.giro} · ${o.tam}: ${piezas[1]} piezas a la vista de ${piezas[0]}`)
  console.log(`cambios por segundo: ${Object.entries(cambios).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
  console.log(`ms de cada segundo: guiones ${por('ScriptDuration')} · estilos ${por('RecalcStyleDuration')} · acomodo ${por('LayoutDuration')} · en total ${por('TaskDuration')}`)
  for (const [k, v] of Object.entries(propio).sort((x, y) => y[1] - x[1]).slice(0, 14)) console.log(`${String(Math.round(v)).padStart(6)}  ${k}`)
  // y cuánto de cada segundo se va en pintar: lo que las funciones no dicen
  await b.startTracing(p, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] })
  await p.waitForTimeout(2000)
  const traza = JSON.parse((await b.stopTracing()).toString()).traceEvents.filter((x) => x.ph === 'X' && x.dur)
  const suma = {}
  for (const x of traza) suma[x.name] = (suma[x.name] || 0) + x.dur / 2000
  const interesa = ['FunctionCall', 'UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'RasterTask', 'GPUTask', 'CompositeLayers']
  console.log('ms de cada segundo, por etapa: ' + interesa.filter((n) => suma[n] > 0.5).map((n) => `${n} ${Math.round(suma[n])}`).join(' · '))
  if (p.errores.length) console.log(p.errores.join('\n'))
  await b.close()
})()
