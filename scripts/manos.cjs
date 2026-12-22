// De cerca: el final de cada escena resuelta, recortado alrededor del aparato que enseñan. Sirve
// para revisar la mano que lo sostiene en todos los giros de una sola mirada.
//
//   node scripts/manos.cjs <puerto> <salida.png> [giro …]   sin giro: los del reparto propio y tres de negocio
//
//   --t 2.95        en qué segundo de la resuelta (varios, separados por coma)
//   --tableta       como si la solución corriera en tableta
//   --lado 96       cuánto se ve alrededor del aparato, en unidades del dibujo
//   --tema paper    en claro
//   --alto 250      qué tan alto sale cada recorte en la hoja
const fs = require('fs')
const path = require('path')
const { navegador, pagina, hojaPorFilas, enTandas, servidor } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const saca = (n, x) => {
  const i = args.indexOf('--' + n)
  return i < 0 ? x : args.splice(i, 2)[1]
}
const TS = saca('t', '2.95').split(',').map(Number)
const LADO = +saca('lado', 96)
const TEMA = saca('tema', 'ink')
const ALTO = +saca('alto', 250)
const iT = args.indexOf('--tableta')
const TABLETA = iT >= 0 && !!args.splice(iT, 1)
const [puerto = '5180', salida = 'manos.png', ...giros] = args
const GIROS = giros.length ? giros : ['restaurante', 'bar', 'cafeteria', 'taqueria', 'hotel', 'barberia', 'abarrotes']

;(async () => {
  await servidor(+puerto)
  const b = await navegador()
  const filas = []
  const errores = []
  await enTandas(GIROS, 4, async (giro, i) => {
    const p = await pagina(b, { ancho: 760, alto: 700, reloj: false, hasTouch: false, deviceScaleFactor: 2 })
    await p.goto(`http://localhost:${puerto}/`)
    await p.waitForFunction(() => document.querySelector('style[data-trazo]') || document.body.children.length > 1)
    const ids = await p.evaluate(
      async ({ giro, TEMA }) => {
        const m = await import('/src/visita1/local.js')
        const g = await import('/src/visita1/local-giros.js')
        const Trazo = (await import('/src/core/trazo-vivo.js')).default
        document.body.innerHTML = `<div class="lamina" data-theme="${TEMA}" style="position:fixed;inset:0;background:var(--bg);color:var(--fg)"><div class="vk-local" style="position:absolute;inset:0"></div></div>`
        const st = document.createElement('style')
        st.textContent = '.lo-velo{display:none!important}'
        document.head.appendChild(st)
        window.X = { ...m, ...g, Trazo, cont: document.querySelector('.vk-local') }
        return Object.keys(X.LOCALES[giro]?.RESUELTAS || {})
      },
      { giro, TEMA },
    )
    if (!ids.length) throw new Error(`no hay local para «${giro}»`)
    const fotos = []
    for (const id of ids) {
      await p.evaluate(
        ({ giro, id, TABLETA }) => {
          X.cont.innerHTML = ''
          X.Trazo.fija(50)
          const a = (X.local = X.montaLocal(X.cont, { giro, negocio: 'La Cueva', solo: [id], resueltas: true, respuestas: { [id]: 'si' } }))
          a.piso(640)
          a.encuadra()
          X.Trazo.fija(50)
          a.ve(id, { seco: true })
          X.ahora = 50
          X.va = (t) => {
            while (X.ahora < t - 1e-6) X.Trazo.fija((X.ahora = Math.min(t, X.ahora + 0.05)))
          }
          X.va(50.4)
          a.suelta(id, TABLETA ? { tableta: true } : undefined)
          X.cero = X.ahora + 0.3
        },
        { giro, id, TABLETA },
      )
      for (const t of TS) {
        await p.evaluate((t) => X.va(X.cero + t), t)
        const c = await p.evaluate(() => {
          const c = X.local.celular()
          return c && { ...c, z: Math.abs(X.cont.querySelector('[data-n="mundo"]').getScreenCTM().a) }
        })
        const l = c ? LADO * c.z : 300
        const cx = c ? c.x : 380
        const cy = c ? c.y + l * 0.1 : 300
        const f = path.join(path.dirname(salida), `_m-${giro}-${id}-${t}.png`)
        await p.screenshot({ path: f, clip: { x: Math.max(0, cx - l / 2), y: Math.max(0, cy - l / 2), width: Math.min(760, l), height: Math.min(700, l) } })
        fotos.push({ f, rotulo: `${id}${TS.length > 1 ? ' ' + t : ''}` })
      }
    }
    filas[i] = { rotulo: giro, fotos }
    errores.push(...p.errores.map((e) => `${giro}: ${e}`))
    await p.close()
  })
  await hojaPorFilas(b, filas, salida, { alto: ALTO, ancho: 1880 })
  for (const f of filas) for (const x of f.fotos) fs.rmSync(x.f, { force: true })
  await b.close()
  console.log(salida, errores.length ? '\n' + [...new Set(errores)].join('\n') : 'sin errores')
  process.exit(errores.length ? 1 : 0)
})()
