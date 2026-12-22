// «Por dentro» (src/visita1/local.js) cuadro por cuadro: una tira por escena, y la entrada.
//   node scripts/local.cjs <puerto> <carpeta> [qué, separado por comas] [--giro bar] [--n 10] [--tam lap] [--rapido]
// Qué: una escena (servicio-lento, cuenta-tarda…), ya:<escena> (cómo queda resuelta; «ya» son las
// siete), entrada, si, aveces, no, elige, quieto (con movimiento reducido), fps o todo.
// Las tiras de escenas recortan la mitad derecha, donde vive el dibujo. `fps` mide con el
// procesador frenado 4 veces, en tiempo de verdad: se corre solo, no junto con lo demás.
const fs = require('fs')
const path = require('path')
const { TAM, navegador, pagina, avanza, asentada, entra, siembra, hojaPorFilas, enTandas, servidor } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const op = (k, d) => {
  const i = args.indexOf('--' + k)
  return i < 0 ? d : args.splice(i, 2)[1]
}
const N = +op('n', 10)
const RAPIDO = args.includes('--rapido') && !!args.splice(args.indexOf('--rapido'), 1) // pocas fotos: solo para saber que nada truena
const tam = op('tam', 'lap')
const giro = op('giro', 'restaurante')
const [puerto = '5180', carpeta = '/tmp/local', cuales = 'todo'] = args

;(async () => {
  const t0 = Date.now()
  await servidor(+puerto)
  const dir = path.resolve(carpeta)
  fs.mkdirSync(dir, { recursive: true })
  const b = await navegador()
  const errores = []
  const [ancho, alto] = TAM[tam]
  const abre = async (datos = {}, reloj = 'quieto', mas = {}) => {
    const p = await pagina(b, { ancho, alto, reloj, ...mas }) // quieto: el tiempo solo corre cuando se pide, cada cuadro cae en su segundo
    await entra(p, +puerto, '/crm')
    const x = await siembra(p, { escena: 2, negocio: 'La Casona', nicho: giro, ...datos })
    await entra(p, +puerto, `/visita/${x.visita}`)
    await p.waitForFunction(() => window.__local)
    return p
  }
  const p0 = await abre()
  const lista = await p0.evaluate(async (g) => {
    const { LOCALES } = await import('/src/visita1/local-giros.js')
    return Object.entries(LOCALES[g].ESCENAS).map(([id, e]) => [id, e.dur])
  }, giro)
  await p0.close()
  if (cuales === 'fps') {
    // cuadros por segundo de verdad: la entrada, una escena, el viaje entre dos y todo el local
    const p = await abre({ marcados: 5, cartas: 'todas' }, false)
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const mide = (que, ms) =>
      p.evaluate(
        ([q, m, ids]) =>
          new Promise((ok) => {
            const L = window.__local
            let i = 0
            if (ids.includes(q)) L.ve(q, { seco: true })
            if (q === 'general') L.general({ seco: true })
            const viaja = q === 'viajes' ? setInterval(() => L.ve(ids[i++ % ids.length]), 900) : 0
            let n = 0
            let peor = 0
            let antes = performance.now()
            const t0 = antes
            const f = (t) => {
              n++
              peor = Math.max(peor, t - antes)
              antes = t
              if (t - t0 < m) requestAnimationFrame(f)
              else (clearInterval(viaja), ok(`${q}: ${((n * 1000) / (t - t0)).toFixed(0)} cuadros por segundo, el más lento ${peor.toFixed(0)} ms`))
            }
            requestAnimationFrame(f)
          }),
        [que, ms, lista.map(([id]) => id)],
      )
    await new Promise((r) => setTimeout(r, 1500))
    for (const [q, ms] of [...lista.map(([id]) => [id, 1800]), ['viajes', 4500], ['general', 3000]]) console.log(await mide(q, ms))
    // y la película de la propuesta, de que se toca a que queda el sistema en su lugar
    await entra(p, +puerto, '/crm')
    const x = await siembra(p, { escena: 3, negocio: 'La Casona', nicho: giro, marcados: 1, urgente: true })
    await entra(p, +puerto, `/visita/${x.visita}`)
    await new Promise((r) => setTimeout(r, 3500))
    await p.keyboard.press('ArrowRight')
    console.log(await mide('película', 5200))
    await b.close()
    process.exit(0)
  }
  const RESPUESTAS = { si: 's', aveces: 'a', no: 'n' }
  const YA = lista.map(([id]) => 'ya:' + id)
  const pide = cuales === 'todo' ? ['entrada', ...lista.map(([id]) => id), ...YA, 'si', 'aveces', 'no', 'elige', 'quieto'] : cuales.split(',').flatMap((x) => (x === 'ya' ? YA : [x]))
  const recorte = ancho > alto ? { x: Math.round(ancho * 0.44), y: 0, width: Math.round(ancho * 0.56), height: alto } : undefined
  const filas = {}
  /** El local solo, sin lámina, del golpe del punto a que enseñan el celular. */
  const resuelta = async (que) => {
    const id = que.slice(3)
    const p = await pagina(b, { ancho, alto, reloj: 'quieto' })
    await entra(p, +puerto, '/crm')
    const fin = await p.evaluate(async ([i, giro]) => {
      const { montaLocal } = await import('/src/visita1/local.js')
      const caja = document.createElement('div')
      caja.dataset.theme = 'paper'
      caja.style.cssText = 'position:fixed;inset:0;z-index:999;background:var(--bg);color:var(--fg)'
      caja.innerHTML = '<div class="vk-local"></div>'
      document.body.append(caja)
      window.Trazo.fija(50)
      const L = (window.__local = montaLocal(caja.firstChild, { giro, negocio: 'La Casona', respuestas: { [i]: 'si' }, solo: [i], resueltas: true }))
      L.ve(i, { seco: true })
      window.Trazo.fija(53)
      return L.suelta(i)
    }, [id, giro])
    const fotos = []
    const n = RAPIDO ? 2 : N
    for (let i = 0; i < n; i++) {
      const t = RAPIDO ? [0.12, fin][i] : 0.02 + ((fin + 0.12) * i) / (n - 1)
      // de poco en poco, como corre de verdad: hay cosas que dependen del cuadro anterior
      await p.evaluate(([a, z]) => { for (let x = a; x < z; x += 0.05) window.Trazo.fija(x); window.Trazo.fija(z) }, [53 + (i ? fotos.at(-1).t : 0), 53 + t])
      const f = path.join(dir, `${que.replace(':', '-')}-${String(i).padStart(2, '0')}.png`)
      await p.screenshot({ path: f, clip: recorte })
      fotos.push({ f, t, rotulo: `${t.toFixed(2)} s` })
    }
    errores.push(...p.errores.map((e) => `${que}: ${e}`))
    await p.close()
    filas[que] = fotos
  }
  await enTandas(pide, RAPIDO ? 2 : 4, async (id) => {
    if (id.startsWith('ya:')) return resuelta(id)
    const p = await abre(id === 'elige' ? { marcados: 5, cartas: 'todas' } : {}, 'quieto', id === 'quieto' ? { reducedMotion: 'reduce' } : {})
    const fotos = []
    const foto = async (rotulo, clip) => {
      const f = path.join(dir, `${id}-${String(fotos.length).padStart(2, '0')}.png`)
      await p.screenshot({ path: f, clip })
      fotos.push({ f, rotulo })
    }
    if (id === 'entrada') {
      // la entrada de verdad: desde la lámina de antes, con su iris
      await avanza(p, 4200)
      await p.keyboard.press('ArrowLeft')
      await avanza(p, 1800)
      await p.evaluate(() => location.reload())
      await p.waitForFunction(() => window.__local || document.querySelector('.vt'))
      await avanza(p, 1500)
      if (!(await p.evaluate(() => !!document.querySelector('.is-on .vt')))) {
        await p.keyboard.press('ArrowLeft')
        await avanza(p, 1800)
      }
      await p.keyboard.press('ArrowRight')
      let va = 0
      for (const t of RAPIDO ? [1.4, 2.3, 3.8] : [0.35, 0.6, 0.85, 1.12, 1.25, 1.45, 1.6, 1.75, 1.9, 2.05, 2.2, 2.4, 2.6, 2.8, 3.1, 3.6]) {
        await avanza(p, Math.round((t - va) * 1000), { fino: !RAPIDO })
        va = t
        await foto(`${t.toFixed(2)} s`)
      }
    } else if (id === 'quieto') {
      // sin movimiento no hay fachada ni viajes: cada paso sale ya hecho
      for (const [tecla, rotulo] of [['', 'carta'], ['s', 'sí'], ['a', 'a veces'], ['s', 'sí'], ['s', 'sí']]) {
        if (tecla) await p.keyboard.press(tecla)
        await avanza(p, 1600)
        await foto(rotulo)
      }
      await p.locator('[data-basta]').click()
      await avanza(p, 1200)
      await foto('algo más')
      await p.keyboard.press('ArrowRight')
      await avanza(p, 1200)
      await foto('cuál le pesa más')
    } else if (RESPUESTAS[id] || id === 'elige') {
      await avanza(p, 4600)
      if (id === 'elige') {
        await p.keyboard.press('ArrowRight')
        await asentada(p)
        await avanza(p, 1600)
        await p.locator('[data-urge]').nth(3).click()
      } else await p.keyboard.press(RESPUESTAS[id])
      let va = 0
      for (const t of RAPIDO ? [0.3, 1.9] : [0.05, 0.12, 0.18, 0.24, 0.32, 0.45, 0.6, 0.75, 0.9, 1.1, 1.35, 1.9]) {
        await avanza(p, Math.round((t - va) * 1000), { fino: !RAPIDO })
        va = t
        await foto(`${t.toFixed(2)} s`)
      }
    } else {
      // una escena es una función del tiempo: no se corre, se congela en cada segundo
      const dur = lista.find(([x]) => x === id)[1]
      await avanza(p, 4200)
      await p.evaluate((i) => {
        window.__local.yaAbierto()
        window.Trazo.fija(50)
        window.__local.ve(i, { seco: true })
      }, id)
      for (let i = 0; i < N; i++) {
        const t = (dur * (i + 0.5)) / N
        await p.evaluate((x) => window.Trazo.fija(x), 50 + t)
        await foto(`${t.toFixed(2)} s`, recorte)
      }
    }
    errores.push(...p.errores.map((e) => `${id}: ${e}`))
    await p.close()
    filas[id] = fotos
  })
  const fotos_ = (f) => !!f && !lista.some(([id]) => f[0]?.f.includes(`/${id}-`))
  for (const id of pide) await hojaPorFilas(b, [{ rotulo: id, fotos: filas[id] }], path.join(dir, `_${id.replace(':', '-')}.png`), { alto: fotos_(filas[id]) ? 210 : 300, ancho: 1560 })
  await b.close()
  for (const id of pide) for (const x of filas[id]) fs.rmSync(x.f, { force: true })
  console.log(errores.length ? [...new Set(errores)].slice(0, 12).join('\n') : 'sin errores')
  console.log(`${pide.length} tiras en ${dir} · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  process.exit(errores.length ? 1 : 0)
})()
