// Graba en video un pedazo de la presentación, cuadro por cuadro: sale parejo aunque la máquina
// vaya lenta, porque el reloj de la página se adelanta un cuadro y se toma la foto. Sirve para
// enseñar una animación por mensaje y para reels.
//
//   node scripts/video.cjs <estado> <salida.mp4> --dur 12 --pasos "0.5:ArrowRight, 9:s, 14:[data-basta]"
//
// <estado> es uno de los que entiende ojo.cjs. En --pasos, cada uno es segundo:tecla o
// segundo:selector (si empieza con [ . o #, hace clic). Opciones: --fps 30, --tam lap,
// --negocio "La Casona", --giro restaurante, --ancho 1920 (el del video), --puerto 5180.
//
// Con --sonido madera (o burbuja, cristal) lleva la pista de audio: la app apunta qué tocó y en
// qué segundo, y con eso se mezcla. La hoja de tiempos queda junto, en <salida>.json.
//
// Se reparte en varias páginas a la vez: cada una corre todo desde el principio y solo
// fotografía su pedazo. Necesita ffmpeg.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFileSync } = require('child_process')
const { TAM, navegador, pagina, ponEstado, asentada, estadoDe, enTandas, servidor } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const o = { dur: '10', pasos: '', fps: '30', tam: 'lap', negocio: 'La Casona', giro: 'restaurante', ancho: '1920', puerto: '5180' }
const sueltos = []
for (let i = 0; i < args.length; i++) args[i].startsWith('--') ? (o[args[i].slice(2)] = args[++i]) : sueltos.push(args[i])
const [que, salida] = sueltos
if (!que || !salida || !estadoDe(que, o)) {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'))
  process.exit(que ? 2 : 0)
}
const pasos = o.pasos.split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf(':'); return { t: +x.slice(0, i), que: x.slice(i + 1).trim() } })

;(async () => {
  const t0 = Date.now()
  await servidor(+o.puerto)
  const fps = +o.fps
  const total = Math.round(+o.dur * fps)
  const [ancho, alto] = TAM[o.tam]
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'))
  const b = await navegador()
  const errores = []
  let suena = []
  const K = 4
  await enTandas([...Array(K).keys()], K, async (k) => {
    const [desde, hasta] = [Math.floor((total * k) / K), Math.floor((total * (k + 1)) / K)]
    const p = await pagina(b, { ancho, alto, reloj: 'quieto', deviceScaleFactor: +o.ancho / ancho })
    if (o.sonido) await p.addInitScript(() => localStorage.setItem('soma-sonido', '1'))
    await ponEstado(p, +o.puerto, que, { giro: o.giro, negocio: o.negocio })
    const cero = await p.evaluate(() => ((window.__sonido = []), performance.now() / 1000))
    const faltan = [...pasos]
    let va = 0 // milisegundos ya corridos: se cuenta en enteros para que todas las páginas vayan igual
    for (let f = 0; f < hasta; f++) {
      const meta = Math.round((f * 1000) / fps)
      if (meta > va) await p.clock.runFor(meta - va)
      va = meta
      while (faltan.length && faltan[0].t * 1000 <= meta) {
        const x = faltan.shift().que
        if (/^[[.#]/.test(x)) await p.locator(x).first().click({ timeout: 4000 }).catch(() => errores.push(`no se pudo hacer clic en ${x}`))
        else await p.keyboard.press(x)
        await asentada(p)
      }
      if (f >= desde) await p.screenshot({ path: path.join(dir, `${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 })
    }
    if (k === K - 1) suena = (await p.evaluate(() => window.__sonido || [])).map((x) => ({ ...x, t: +(x.t - cero).toFixed(3) })).sort((a, b) => a.t - b.t)
    errores.push(...p.errores)
    await p.close()
  })
  await b.close()
  fs.mkdirSync(path.dirname(path.resolve(salida)), { recursive: true })
  let audio = []
  if (o.sonido) {
    const { mezcla } = await import('./lib/mezcla.mjs')
    fs.writeFileSync(path.join(dir, 'pista.wav'), mezcla(suena, total / fps, { juego: o.sonido }))
    fs.writeFileSync(salida.replace(/\.\w+$/, '') + '.json', JSON.stringify(suena, null, 1))
    audio = ['-i', path.join(dir, 'pista.wav'), '-c:a', 'aac', '-b:a', '192k']
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, '%05d.jpg'), ...audio, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-movflags', '+faststart', path.resolve(salida)])
  fs.rmSync(dir, { recursive: true, force: true })
  console.log(JSON.stringify({ video: path.resolve(salida), segundos: total / fps, mb: +(fs.statSync(salida).size / 1e6).toFixed(1), errores: [...new Set(errores)], ms: Date.now() - t0 }))
  process.exit(errores.length ? 1 : 0)
})()
