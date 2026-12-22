// Las escenas de «Por dentro», en tiras: un renglón por escena, de izquierda a derecha en el
// tiempo. Monta nada más el local (sin la presentación), detiene el reloj y lo adelanta a mano,
// así que un giro completo sale en unos 10 segundos.
//
//   node scripts/escenas.cjs <puerto> <carpeta> --giro bar                 todos los problemas
//   node scripts/escenas.cjs <puerto> <carpeta> --giro bar ya              todos, ya resueltos
//   node scripts/escenas.cjs <puerto> <carpeta> --giro bar cuentas-abiertas corte-de-madrugada:ya
//
//   --n 12            cuántos cuadros por escena
//   --t 1.2,1.6,2     justo esos segundos
//   --ancho 300       qué tan ancho sale cada cuadro en la hoja
//   --tema paper      en claro
//   --fase 3          en qué segundo del problema se suelta el hilo (para las resueltas)
//   --sin-hilo        sin el último cuadro, que es el que enseña el hilo amarrado
//
// Deja `<giro>.png` (o `<giro>-ya.png`) en la carpeta y avisa de cualquier error de consola.
const fs = require('fs')
const path = require('path')
const { navegador, pagina, hojaPorFilas, enTandas, servidor } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const saca = (n, x) => {
  const i = args.indexOf('--' + n)
  if (i < 0) return x
  const [, v] = args.splice(i, 2)
  return v
}
const bandera = (n) => {
  const i = args.indexOf('--' + n)
  if (i >= 0) args.splice(i, 1)
  return i >= 0
}
const giro = saca('giro', 'restaurante')
const N = +saca('n', 12)
const TS = saca('t', '')
const ANCHO = +saca('ancho', 250)
const TEMA = saca('tema', 'ink')
const FASE = +saca('fase', 0.4)
const SIN = bandera('sin-hilo')
const [puerto = '5180', dir = 'tiras', ...pedidas] = args
const pide = pedidas.flatMap((x) => x.split(',')).filter(Boolean) // separadas por espacio o por coma
const [W, H, PISO] = [560, 600, 540]
const RECORTE = { x: 0, y: Math.round(H * 0.062), width: W, height: PISO - Math.round(H * 0.062) }

;(async () => {
  fs.mkdirSync(dir, { recursive: true })
  await servidor(+puerto)
  const b = await navegador()
  const abre = async () => {
    const p = await pagina(b, { ancho: W, alto: H, reloj: false, hasTouch: false })
    await p.goto(`http://localhost:${puerto}/`)
    await p.waitForFunction(() => document.querySelector('style[data-trazo]') || document.body.children.length > 1)
    await p.evaluate(async (tema) => {
      const m = await import('/src/visita1/local.js')
      const g = await import('/src/visita1/local-giros.js')
      const Trazo = (await import('/src/core/trazo-vivo.js')).default
      document.body.innerHTML = `<div class="lamina" data-theme="${tema}" style="position:fixed;inset:0;background:var(--bg);color:var(--fg)"><div class="vk-local" style="position:absolute;inset:0"></div></div>`
      const st = document.createElement('style')
      st.textContent = '.lo-velo{display:none!important}'
      document.head.appendChild(st)
      window.X = { ...m, ...g, Trazo, cont: document.querySelector('.vk-local') }
    }, TEMA)
    return p
  }
  const p0 = await abre()
  const lista = await p0.evaluate((giro) => {
    const l = X.LOCALES[giro]
    return { ids: Object.keys(l.ESCENAS), ya: Object.keys(l.RESUELTAS) }
  }, giro)
  const soloYa = pide.length === 1 && pide[0] === 'ya'
  const trabajos = (soloYa ? lista.ya.map((id) => id + ':ya') : pide.length ? pide : lista.ids).map((x) => {
    const [id, ya] = x.split(':')
    if (!lista.ids.includes(id) || (ya && !lista.ya.includes(id))) throw new Error(`${giro} no tiene «${x}». Tiene: ${lista.ids.join(', ')}. Resueltas: ${lista.ya.join(', ') || 'ninguna'}`)
    return { id, ya: !!ya }
  })
  const filas = []
  const errores = []
  await enTandas(trabajos, 4, async ({ id, ya }, i) => {
    const p = i ? await abre() : p0
    const info = await p.evaluate(
      ({ giro, id, ya, PISO, FASE }) => {
        const l = X.LOCALES[giro]
        X.Trazo.fija(50)
        const a = (X.local = X.montaLocal(X.cont, { giro, negocio: 'La Cueva', solo: [id], resueltas: ya, respuestas: ya ? { [id]: 'si' } : {} }))
        a.piso(PISO)
        a.encuadra()
        X.Trazo.fija(50)
        a.ve(id, { seco: true })
        X.ahora = 50
        X.va = (t) => {
          while (X.ahora < t - 1e-6) X.Trazo.fija((X.ahora = Math.min(t, X.ahora + 0.05)))
        }
        X.va(50.05)
        // dos piezas con el mismo nombre: la segunda se queda sin mover y no se ve por qué
        const nombres = {}
        for (const el of X.cont.querySelectorAll('.lo [data-n]')) nombres[el.dataset.n] = (nombres[el.dataset.n] || 0) + 1
        const dobles = Object.keys(nombres).filter((n) => nombres[n] > 1)
        if (dobles.length) console.error('nombres repetidos: ' + dobles.join(', '))
        if (ya) {
          X.va(50 + FASE)
          a.suelta(id)
          X.cero = X.ahora + 0.3
          return { dur: l.RESUELTAS[id].fin + 0.5, cartel: 0 }
        }
        X.cero = 50
        return { dur: l.ESCENAS[id].dur, cartel: l.ESCENAS[id].cartel }
      },
      { giro, id, ya, PISO, FASE },
    )
    const ts = TS ? TS.split(',').map(Number) : Array.from({ length: N }, (_, k) => (ya ? (k / (N - 1)) * info.dur : ((k + 0.5) / N) * info.dur))
    const fotos = []
    const toma = async (t, rotulo) => {
      await p.evaluate((t) => X.va(X.cero + t), t)
      const f = path.join(dir, `${giro}-${id}${ya ? '-ya' : ''}-${fotos.length}.png`)
      await p.screenshot({ path: f, clip: RECORTE })
      fotos.push({ f, rotulo })
    }
    for (const t of ts) await toma(t, `${t.toFixed(2)} s`)
    if (!ya && !SIN && !TS) {
      await p.evaluate((t) => X.va(X.cero + t), info.dur + info.cartel - 0.6)
      await p.evaluate((id) => X.local.contesta(id, 'si'), id)
      await toma(info.dur + info.cartel, `cartel ${info.cartel} s, amarrado`)
    }
    filas[i] = { rotulo: `${id}${ya ? ' · resuelto' : ''}  (${info.dur} s)`, fotos }
    errores.push(...p.errores.map((e) => `${id}: ${e}`))
    await p.close()
  })
  const salida = path.join(dir, `${giro}${soloYa ? '-ya' : pide.length ? '-parte' : ''}.png`)
  await hojaPorFilas(b, filas, salida, { alto: Math.round((ANCHO * RECORTE.height) / RECORTE.width), ancho: 1880 })
  for (const f of filas) for (const x of f.fotos) fs.rmSync(x.f, { force: true })
  await b.close()
  console.log(salida)
  console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores')
  process.exit(errores.length ? 1 : 0)
})()
