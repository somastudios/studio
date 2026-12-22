// Los locales de «Por dentro», todos de corrido y sin tomar fotos: monta cada giro, pasa por cada
// escena (con el problema y ya resuelta) y avisa si algo truena, si dos piezas se llaman igual, si
// una cuenta sale mal (NaN) o si en un cuarto nunca pasa nada. Aparte, cuenta los problemas que
// todavía no tienen escena: ahí la cámara se queda viendo el local completo.
//
//   node scripts/locales.cjs <puerto> [giro…]
//
// Dice que no truena; si se ve bien, eso lo dicen las tiras (`escenas.cjs`) y la app (`local.cjs`).
const { navegador, pagina, enTandas, servidor } = require('./lib/soma.cjs')

const [puerto = '5180', ...pedidos] = process.argv.slice(2)

;(async () => {
  const t0 = Date.now()
  await servidor(+puerto)
  const b = await navegador()
  const abre = async () => {
    const p = await pagina(b, { ancho: 560, alto: 600, reloj: false, hasTouch: false })
    await p.goto(`http://localhost:${puerto}/`)
    await p.waitForFunction(() => document.body.children.length > 1)
    await p.evaluate(async () => {
      const m = await import('/src/visita1/local.js')
      const g = await import('/src/visita1/local-giros.js')
      const n = await import('/src/content/nichos/index.js')
      const Trazo = (await import('/src/core/trazo-vivo.js')).default
      document.body.innerHTML = '<div class="lamina" data-theme="ink" style="position:fixed;inset:0"><div class="vk-local" style="position:absolute;inset:0"></div></div>'
      window.X = { ...m, ...g, Trazo, nicho: n.nicho, cont: document.querySelector('.vk-local') }
    })
    return p
  }
  const primera = await abre()
  const giros = pedidos.length ? pedidos : await primera.evaluate(() => Object.keys(X.LOCALES))
  const libres = [primera]
  const res = []
  await enTandas(giros, 2, async (giro) => {
    const p = libres.pop() || (await abre())
    const r = await p.evaluate((giro) => {
      const mal = []
      const faltan = []
      const l = X.LOCALES[giro]
      const ids = Object.keys(l.ESCENAS)
      let t = (X.t = (X.t || 50) + 5)
      const va = (dt) => X.Trazo.fija((t = X.t = t + dt))
      const cuentas = (donde) => {
        const m = X.cont.innerHTML.match(/[^"<>]{0,40}(?:NaN|undefined|Infinity)[^"<>]{0,20}/)
        if (m) mal.push(`${donde}: una cuenta sale mal («${m[0].trim()}»)`)
      }
      const corre = (donde, f) => {
        try {
          f()
        } catch (e) {
          mal.push(`${donde}: ${e.message}`)
        }
      }
      let a = null
      corre('al montar', () => {
        X.cont.innerHTML = ''
        X.Trazo.fija(t)
        a = X.montaLocal(X.cont, { giro, negocio: 'La Cueva', resueltas: true })
        a.piso(540)
        a.encuadra()
        va(0.05)
      })
      if (!a) return { mal, faltan, escenas: 0 }
      const nombres = {}
      for (const x of X.cont.querySelectorAll('.lo [data-n]')) nombres[x.dataset.n] = (nombres[x.dataset.n] || 0) + 1
      const dobles = Object.keys(nombres).filter((n) => nombres[n] > 1)
      if (dobles.length) mal.push('nombres repetidos: ' + dobles.join(', '))
      for (const c of Object.keys(l.CUARTOS)) if (!l.DIA[c]) mal.push(`en ${c} no pasa nada un día cualquiera`)
      for (const id of ids) {
        const e = l.ESCENAS[id]
        if (!(e.cartel < e.dur)) mal.push(`${id}: su cartel (${e.cartel}) queda fuera de la escena (${e.dur})`)
        corre(id, () => {
          a.ve(id, { seco: true })
          for (let k = 0; k < 9; k++) va(e.dur / 9)
          a.contesta(id, 'si')
          for (let k = 0; k < 3; k++) va(0.25)
          cuentas(id)
        })
        if (!l.RESUELTAS[id]) mal.push(`${id}: no se ve resuelto`)
        else
          corre(id + ', ya resuelto', () => {
            a.suelta(id)
            for (let k = 0; k < 8; k++) va((l.RESUELTAS[id].fin + 1) / 8)
            cuentas(id + ', ya resuelto')
          })
      }
      // los que comparten escenas traen todos sus problemas; los cuatro de comida, los de las cartas
      const problemas = X.nicho(giro).problemas
      const propio = ['restaurante', 'bar', 'cafeteria', 'taqueria'].includes(giro)
      for (const x of problemas) if (!l.ESCENAS[x.id] && (!propio || x.frecuente)) faltan.push(x.id)
      for (const id of ids) if (id[0] !== '_' && !problemas.some((x) => x.id === id)) mal.push(`«${id}» ya no es un problema de ${giro}`)
      return { mal, faltan, escenas: ids.length }
    }, giro)
    libres.push(p)
    res.push({ giro, ...r })
  })
  const errores = [...res.flatMap((r) => r.mal.map((m) => `error: ${r.giro}, ${m}`)), ...libres.flatMap((p) => p.errores)]
  await b.close()
  console.log(`${res.length} locales · ${res.reduce((s, r) => s + r.escenas, 0)} escenas, con problema y resueltas · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  const faltan = res.filter((r) => r.faltan.length)
  if (faltan.length) console.log(`sin escena todavía: ${faltan.reduce((s, r) => s + r.faltan.length, 0)} problemas de ${faltan.length} giros\n${faltan.map((r) => `  ${r.giro}: ${r.faltan.join(', ')}`).join('\n')}`)
  console.log(errores.length ? [...new Set(errores)].join('\n') : 'ninguna truena')
  process.exit(errores.length ? 1 : 0)
})()
