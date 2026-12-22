const { navegador, pagina, siembraMes, entra } = require('/home/user/studio/scripts/lib/soma.cjs')
;(async () => {
  const b = await navegador()
  const p = await pagina(b, {})
  await p.goto('http://localhost:5180/#/crm')
  await p.waitForTimeout(900)
  await siembraMes(p)
  await p.waitForTimeout(500)
  await p.reload()
  await p.waitForTimeout(900)
  const r = await p.evaluate(async () => {
    const { pendientes, yo, esMio } = await import('/src/crm/pendientes.js')
    const t0 = performance.now()
    const L = pendientes()
    const ms = performance.now() - t0
    return { ms, yo: yo(), L: L.map((x) => ({ n: x.nivel, que: x.que, t: x.t, d: x.d, acc: x.acc.t + (x.acc.ir ? ' → ' + x.acc.ir.slice(0, 26) : x.acc.url ? ' ↗' : ' · ' + x.acc.hace), otra: x.otra?.t || '', de: x.de.join('+'), mio: esMio(x, yo()) })) }
  })
  console.log(r.ms.toFixed(1), 'ms · soy', r.yo)
  console.table(r.L)
  console.log(p.errores)
  await b.close()
})()
