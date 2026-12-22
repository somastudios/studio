// «Su sistema» (segunda visita), paso por paso y ya asentada: una foto de cada pieza y qué se sale.
//
//   node scripts/sistema.cjs 5180                               los 22 giros en laptop (45 s)
//   node scripts/sistema.cjs 5180 --giro bar,hotel --tam cel    unos cuantos, en teléfono
//   node scripts/sistema.cjs 5180 --giro bar --estado v2:sistema --propuesta '{"demo_url":"https://…"}'
//
// Opciones:
//   --tam lap,cel        tamaños (lap si no se dice)
//   --estado             `v2:sistema-todas` siembra siete problemas; `v2:sistema`, tres
//   --propuesta          lo que cambia de la propuesta sembrada, en JSON (incluye, demo_url…)
//   --salida hoja.png    dónde dejar la hoja; sin esto solo revisa
//
// Truena si el texto no cabe, si algo tapa el pie, si el aparato no salió o si la página da un error.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { TAM, navegador, pagina, ponEstado, avanza, medir, hojaPorFilas, enTandas } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const puerto = /^\d+$/.test(args[0]) ? args.shift() : '5180'
const o = { giro: '', tam: 'lap', estado: 'v2:sistema-todas', propuesta: '', salida: '' }
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) o[args[i].slice(2)] = args[++i]
if (o.propuesta) process.env.SOMA_PROPUESTA = o.propuesta

/** Lo que hay a la vista en este paso; null si ya es otra lámina. */
const mira = () => {
  const l = document.querySelector('.is-on .ws')
  if (!l) return null
  const ve = (x) => !!x && getComputedStyle(x).visibility === 'visible' && +getComputedStyle(x).opacity > 0.95
  const paso = [...l.querySelectorAll('.ws-paso')].find(ve)
  const caja = document.querySelector('.is-on .ws-ap')
  const zona = l.querySelector('.vk-zona')
  return {
    paso: paso?.querySelector('h2')?.textContent.trim() || '',
    todo: !!paso?.matches('.ws-paso--todo'),
    aparato: ve(caja) ? `${caja.dataset.ap}${caja.hasAttribute('data-chico') ? ', chico' : ''}` : '',
    boton: ve(paso?.querySelector('.ws-acc')),
    sobra: zona.scrollHeight - zona.clientHeight,
  }
}

;(async () => {
  const t0 = Date.now()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sistema-'))
  const b = await navegador()
  const giros = o.giro
    ? o.giro.split(',')
    : fs.readdirSync(path.join(__dirname, '../src/content/nichos')).filter((x) => x.endsWith('.js') && x !== 'index.js').map((x) => x.slice(0, -3))
  const filas = [] // un renglón de la hoja por giro y tamaño
  const fallas = []
  let pasos = 0
  const tareas = o.tam.split(',').flatMap((tam) =>
    giros.map((giro) => async () => {
      const [ancho, alto] = TAM[tam] || tam.split('x').map(Number)
      const p = await pagina(b, { ancho, alto })
      const mal = (k, x) => fallas.push(`error: ${giro}, ${tam}, paso ${k + 1}: ${x}`)
      const fila = { rotulo: `${giro} · ${tam}`, fotos: [] }
      filas.push(fila)
      await ponEstado(p, +puerto, o.estado, { giro, negocio: 'La Casona' })
      for (let k = 0; k < 12; k++) {
        await avanza(p, 4300)
        const hay = await p.evaluate(mira)
        if (!hay) break
        pasos++
        if (!hay.paso) mal(k, 'no hay ningún texto a la vista')
        if (hay.sobra > 1) mal(k, `el texto se pasa ${hay.sobra} px`)
        if (!hay.todo && !hay.aparato) mal(k, 'el aparato no salió')
        if (!hay.todo && !hay.boton) mal(k, 'no se ve «Verlo en grande»')
        for (const x of (await p.evaluate(medir)).fallas) mal(k, x)
        if (o.salida) {
          const foto = path.join(dir, `${tam}-${giro}-${k}.png`)
          await p.screenshot({ path: foto })
          fila.fotos.push({ f: foto, rotulo: `${k + 1} · ${hay.aparato || 'lo que incluye'}` })
        }
        await p.keyboard.press('ArrowRight')
      }
      for (const e of p.errores) fallas.push(e)
      await p.close()
    }),
  )
  await enTandas(tareas, 4, (t) => t())
  if (o.salida) await hojaPorFilas(b, filas.sort((x, y) => (x.rotulo < y.rotulo ? -1 : 1)), path.resolve(o.salida), { alto: 300 })
  await b.close()
  fs.rmSync(dir, { recursive: true, force: true })
  console.log(`${giros.length} giros · ${pasos} pasos de «Su sistema» · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  console.log(fallas.length ? [...new Set(fallas)].join('\n') : 'todo cabe')
  process.exit(fallas.length ? 1 : 0)
})()
