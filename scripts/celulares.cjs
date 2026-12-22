// De cerca, toda mano que sostiene un celular: en los problemas y en los resueltos de «Por dentro»,
// en los 22 giros. Cada escena sale una sola vez aunque la compartan varios. Encuentra los celulares
// solo (son los que dibuja `celular`), así que uno nuevo aparece aquí sin anotarlo en ningún lado.
//
//   node scripts/celulares.cjs <puerto> <salida.png> [giro …]
//
//   --lado 74       cuánto se ve alrededor del celular, en unidades del dibujo
//   --alto 250      qué tan alto sale cada recorte en la hoja
//   --final         también el final de las resueltas, donde lo acercan a la cámara (ese es de manos.cjs)
const fs = require('fs')
const path = require('path')
const { navegador, pagina, hojaPorFilas, enTandas, servidor } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const saca = (n, x) => {
  const i = args.indexOf('--' + n)
  return i < 0 ? x : args.splice(i, 2)[1]
}
const LADO = +saca('lado', 74)
const ALTO = +saca('alto', 250)
const iF = args.indexOf('--final')
const FINAL = iF >= 0 && !!args.splice(iF, 1)
const [puerto = '5180', salida = 'celulares.png', ...giros] = args

;(async () => {
  await servidor(+puerto)
  const b = await navegador()
  const errores = []
  const abre = async () => {
    const p = await pagina(b, { ancho: 760, alto: 700, reloj: false, hasTouch: false, deviceScaleFactor: 3 })
    await p.goto(`http://localhost:${puerto}/`)
    await p.waitForFunction(() => document.querySelector('style[data-trazo]') || document.body.children.length > 1)
    await p.evaluate(async () => {
      const [m, g, t] = await Promise.all(['/src/visita1/local.js', '/src/visita1/local-giros.js', '/src/core/trazo-vivo.js'].map((x) => import(x)))
      document.body.innerHTML = '<div class="lamina" data-theme="ink" style="position:fixed;inset:0;background:var(--bg);color:var(--fg)"><div class="vk-local" style="position:absolute;inset:0"></div></div>'
      document.head.append(Object.assign(document.createElement('style'), { textContent: '.lo-velo{display:none!important}' }))
      const X = (window.X = { ...m, ...g, Trazo: t.default, cont: document.querySelector('.vk-local') })
      /** Monta una escena sola y deja el reloj en su segundo cero. */
      X.abre = ({ giro, id, ya }) => {
        X.cont.innerHTML = ''
        X.Trazo.fija(50)
        const a = (X.local = X.montaLocal(X.cont, { giro, negocio: 'La Cueva', solo: [id], resueltas: ya, respuestas: ya ? { [id]: 'si' } : {} }))
        a.piso(640)
        a.encuadra()
        X.Trazo.fija(50)
        a.ve(id, { seco: true })
        X.ahora = 50
        X.va(50.05)
        if (ya) {
          X.va(50.4)
          a.suelta(id)
        }
        X.cero = ya ? X.ahora + 0.3 : 50
      }
      X.va = (t) => {
        while (X.ahora < t - 1e-6) X.Trazo.fija((X.ahora = Math.min(t, X.ahora + 0.05)))
      }
      /** Los celulares que se ven ahorita: { nombre: [x, y] } */
      X.cels = (final) => {
        const o = {}
        for (const el of X.cont.querySelectorAll('.lo [data-n]')) {
          const n = el.dataset.n
          const hijo = (x) => el.querySelector(`:scope > [data-n="${n}${x}"]`)
          if (!hijo('f') || !hijo('o') || !hijo('d') || (hijo('b') && !final)) continue
          const r = hijo('f').getBoundingClientRect()
          let op = 1
          for (let e = el; e && e !== X.cont; e = e.parentElement) op *= +getComputedStyle(e).opacity * (getComputedStyle(e).display === 'none' ? 0 : 1)
          // cada montaje numera sus piezas (lo2-, lo3-…): el nombre va sin eso
          if (r.width > 3 && op > 0.9) o[n.replace(/^lo\d+-/, '')] = [r.x + r.width / 2, r.y + r.height / 2]
        }
        return o
      }
    })
    return p
  }
  const p0 = await abre()
  const trabajos = await p0.evaluate((giros) => {
    const vistas = new Set()
    const out = []
    for (const giro of giros.length ? giros : Object.keys(X.LOCALES))
      for (const ya of [false, true])
        for (const [id, e] of Object.entries(X.LOCALES[giro][ya ? 'RESUELTAS' : 'ESCENAS'])) {
          const clave = ya + String(e.paso)
          if (vistas.has(clave)) continue
          vistas.add(clave)
          out.push({ giro, id, ya, dur: ya ? e.fin : e.dur })
        }
    return out
  }, giros)
  await p0.close()

  const hechas = []
  const cola = trabajos.map((x, i) => ({ ...x, i }))
  await enTandas([0, 1, 2, 3], 4, async () => {
    const p = await abre()
    for (let x; (x = cola.shift()); ) {
      // primera pasada: cuándo se ve cada uno
      const ventanas = await p.evaluate(
        ({ x, FINAL }) => {
          X.abre(x)
          const v = {}
          for (let t = 0; t <= x.dur; t += 0.1) {
            X.va(X.cero + t)
            for (const n of Object.keys(X.cels(FINAL))) (v[n] ||= []).push(t)
          }
          return v
        },
        { x, FINAL },
      )
      const tomas = Object.entries(ventanas).flatMap(([n, ts]) => (ts.length < 3 ? [] : [0.3, 0.75].map((k) => ({ n, t: ts[Math.floor(k * (ts.length - 1))] }))))
      if (!tomas.length) continue
      tomas.sort((a, b) => a.t - b.t)
      await p.evaluate((x) => X.abre(x), x)
      const fotos = []
      for (const { n, t } of tomas) {
        const c = await p.evaluate(
          ({ n, t, FINAL }) => {
            X.va(X.cero + t)
            const c = X.cels(FINAL)[n]
            return c && { x: c[0], y: c[1], z: Math.abs(X.cont.querySelector('[data-n="mundo"]').getScreenCTM().a) }
          },
          { n, t, FINAL },
        )
        if (!c) continue
        const l = Math.min(690, LADO * c.z)
        const f = path.join(path.dirname(path.resolve(salida)), `_c-${x.i}-${fotos.length}.png`)
        await p.screenshot({ path: f, clip: { x: Math.min(760 - l, Math.max(0, c.x - l / 2)), y: Math.min(700 - l, Math.max(0, c.y - l / 2)), width: l, height: l } })
        fotos.push({ f, rotulo: `${x.giro} · ${x.id}${x.ya ? ' ·ya' : ''} ${t.toFixed(1)}` })
      }
      hechas.push({ i: x.i, fotos })
    }
    errores.push(...p.errores)
    await p.close()
  })
  hechas.sort((a, b) => a.i - b.i)
  const fotos = hechas.flatMap((h) => h.fotos)
  await hojaPorFilas(b, [{ rotulo: `${fotos.length} recortes de ${hechas.length} escenas`, fotos }], salida, { alto: ALTO, ancho: 1880 })
  for (const x of fotos) fs.rmSync(x.f, { force: true })
  await b.close()
  console.log(salida, `${trabajos.length} escenas distintas, ${hechas.length} con celular`, errores.length ? '\n' + [...new Set(errores)].join('\n') : 'sin errores')
  process.exit(errores.length ? 1 : 0)
})()
