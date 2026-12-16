// Cambio: qué pantallas se ven distinto ahora que en el último commit. Es un «git diff» de lo
// que se ve: fotografía las pantallas con el código de ahora y con el de antes, las compara
// pixel por pixel y enseña solo las que cambiaron, antes y después, con el cambio marcado.
//
//   node scripts/cambio.cjs                 las pantallas que tocan según los archivos cambiados
//   node scripts/cambio.cjs visita crm      los grupos que se pidan: visita, crm, demos
//   node scripts/cambio.cjs todo
//   node scripts/cambio.cjs v1:trato crm    o pantallas sueltas (las mismas que entiende ojo.cjs)
//
// Opciones:
//   --contra main        contra qué se compara (HEAD si no se dice): una rama, un commit o una etiqueta
//   --tam lap,cel        tamaños (si no, lap y cel; las demos solo en cel)
//   --umbral 12          cuánto tiene que cambiar un pixel para contar (0 a 255)
//   --salida hoja.png    dónde dejar la hoja de antes y después
//   --puerto 5180        el servidor de desarrollo (si no está arriba, lo levanta)
//   --prueba             no compara con git: fotografía lo de ahora dos veces y dice qué pantallas
//                        no salen iguales (algo se mueve solo y hay que fijarlo)
//
// Las fotos de «antes» se guardan por commit en node_modules/.cache/soma-cambio: la segunda vez
// solo se fotografía lo de ahora. Para que dos fotos de lo mismo salgan idénticas, la página
// corre con el reloj detenido en una fecha fija (ver `pagina` y `fotoFija` en lib/soma.cjs).
const fs = require('fs')
const os = require('os')
const net = require('net')
const path = require('path')
const crypto = require('crypto')
const { spawn, execSync } = require('child_process')
const { TAM, ESTADOS, navegador, pagina, ponEstado, estadoDe, listaDemos, fotoFija, hojaPorFilas, enTandas, entra, servidor } = require('./lib/soma.cjs')
const { compara } = require('./lib/png.cjs')
const { cambiados, gruposDePantallas, git } = require('./lib/grupos.cjs')

const RAIZ = path.resolve(__dirname, '..')
const GRUPOS = {
  visita: ['presala', 'general', ...Object.keys(ESTADOS).filter((k) => /^v[12]:/.test(k))],
  crm: Object.keys(ESTADOS).filter((k) => k === 'crm' || k.startsWith('crm:')),
  demos: null, // se le preguntan a la app
}

const args = process.argv.slice(2)
const pedidos = []
while (args.length && !args[0].startsWith('--')) pedidos.push(args.shift())
const o = { contra: 'HEAD', tam: '', umbral: '12', salida: '', puerto: '5180', prueba: false }
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '')
  if (k === 'prueba') o.prueba = true
  else o[k] = args[++i]
}
if (pedidos[0] === 'ayuda') {
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'))
  process.exit(0)
}

const nombre = (que, tam) => `${que.replace(/[^\w.-]+/g, '_')}@${tam}.png`
const puertoLibre = () =>
  new Promise((ok) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address()
      s.close(() => ok(port))
    })
  })

/** Levanta la app tal como estaba en ese commit, en una carpeta aparte, y devuelve { puerto, cierra }. */
async function appDeAntes(sha) {
  const arbol = path.join(os.tmpdir(), `soma-antes-${sha.slice(0, 12)}`)
  if (!fs.existsSync(path.join(arbol, 'package.json'))) {
    fs.mkdirSync(arbol, { recursive: true })
    execSync(`git archive ${sha} | tar -x -C "${arbol}"`, { cwd: RAIZ, stdio: 'ignore', shell: '/bin/bash' })
    fs.symlinkSync(path.join(RAIZ, 'node_modules'), path.join(arbol, 'node_modules'), 'dir')
  }
  const puerto = await puertoLibre()
  // con la API de Vite para darle su propia caché y dejarlo leer node_modules por el enlace
  const guion = `import('vite').then(async (v) => { const s = await v.createServer({ root: process.cwd(), cacheDir: ${JSON.stringify(path.join(os.tmpdir(), 'soma-antes-vite'))}, logLevel: 'silent', server: { port: ${puerto}, strictPort: true, fs: { strict: false } } }); await s.listen() })`
  const proc = spawn('node', ['-e', guion], { cwd: arbol, stdio: 'ignore', detached: true })
  for (let k = 0; k < 120; k++) {
    try {
      if ((await fetch(`http://localhost:${puerto}/`)).ok) break
    } catch {}
    await new Promise((r) => setTimeout(r, 150))
  }
  return {
    puerto,
    cierra() {
      try {
        process.kill(-proc.pid)
      } catch {}
      fs.rmSync(arbol, { recursive: true, force: true })
    },
  }
}

/** Fotografía cada toma ({ que, tam }) en `dir` y devuelve lo que falló. */
async function fotografia(b, puerto, tomas, dir) {
  const notas = []
  await enTandas(tomas, 4, async (t) => {
    const [ancho, alto] = TAM[t.tam]
    const p = await pagina(b, { ancho, alto, reloj: 'quieto' })
    try {
      const fallas = await ponEstado(p, puerto, t.que)
      await fotoFija(p, path.join(dir, nombre(t.que, t.tam)))
      for (const f of [...fallas, ...p.errores]) notas.push(`${t.que} · ${t.tam}: ${f}`)
    } catch (e) {
      notas.push(`${t.que} · ${t.tam}: ${String(e.message).split('\n')[0]}`)
    }
    await p.close()
  })
  return notas
}

;(async () => {
  const t0 = Date.now()
  const sha = git(`git rev-parse --verify ${o.contra}^{commit}`).trim()
  if (!sha) {
    console.error(`No encuentro «${o.contra}» en git.`)
    process.exit(2)
  }
  // qué pantallas
  const sueltas = pedidos.filter((x) => estadoDe(x) && !GRUPOS[x] && x !== 'todo')
  let grupos = pedidos.includes('todo') ? Object.keys(GRUPOS) : pedidos.filter((x) => x in GRUPOS)
  const raros = pedidos.filter((x) => x !== 'todo' && !(x in GRUPOS) && !estadoDe(x))
  if (raros.length) {
    console.error(`No conozco «${raros.join('», «')}». Grupos: visita, crm, demos, todo. Pantallas: ${Object.keys(ESTADOS).join(' · ')} · demo:<módulo>/<vista>`)
    process.exit(2)
  }
  if (!pedidos.length) grupos = o.prueba ? Object.keys(GRUPOS) : gruposDePantallas(cambiados({ contra: sha }))
  if (!grupos.length && !sueltas.length) {
    console.log(JSON.stringify({ contra: `${o.contra} ${sha.slice(0, 7)}`, revisadas: 0, nota: 'Ningún archivo cambiado toca una pantalla. Pide un grupo (visita, crm, demos, todo) si quieres comparar de todos modos.' }))
    process.exit(0)
  }

  const puerto = await servidor(+o.puerto)
  const b = await navegador({ fijo: true })
  const tomas = []
  const agrega = (que, tams) => tams.forEach((tam) => TAM[tam] && !tomas.some((t) => t.que === que && t.tam === tam) && tomas.push({ que, tam }))
  const tams = o.tam ? o.tam.split(',') : null
  for (const g of grupos) {
    let ques = GRUPOS[g]
    if (!ques) {
      const p = await pagina(b, {})
      await entra(p, puerto, '/crm/ajustes')
      ques = await listaDemos(p)
      await p.close()
    }
    for (const q of ques) agrega(q, tams || (g === 'demos' ? ['cel'] : ['lap', 'cel']))
  }
  for (const q of sueltas) agrega(q, tams || ['lap', 'cel'])

  // las de antes: guardadas por commit y por receta (si cambia cómo se fotografía, se rehacen)
  const receta = crypto.createHash('md5').update(fs.readFileSync(path.join(__dirname, 'lib/soma.cjs'))).digest('hex').slice(0, 8)
  const dirAntes = o.prueba ? fs.mkdtempSync(path.join(os.tmpdir(), 'cambio-prueba-')) : path.join(RAIZ, 'node_modules/.cache/soma-cambio', `${sha.slice(0, 12)}-${receta}`)
  fs.mkdirSync(dirAntes, { recursive: true })
  const faltan = tomas.filter((t) => !fs.existsSync(path.join(dirAntes, nombre(t.que, t.tam))))
  const notas = []
  let antesNuevas = 0
  if (o.prueba) await fotografia(b, puerto, tomas, dirAntes)
  else if (faltan.length) {
    const antes = await appDeAntes(sha)
    try {
      await fotografia(b, antes.puerto, faltan, dirAntes)
      antesNuevas = faltan.length
    } finally {
      antes.cierra()
    }
  }
  // las de ahora
  const dirAhora = fs.mkdtempSync(path.join(os.tmpdir(), 'cambio-'))
  notas.push(...(await fotografia(b, puerto, tomas, dirAhora)))

  // comparar
  const cambiaron = []
  const sinBase = []
  for (const t of tomas) {
    const a = path.join(dirAntes, nombre(t.que, t.tam))
    const d = path.join(dirAhora, nombre(t.que, t.tam))
    if (!fs.existsSync(a) || !fs.existsSync(d)) {
      sinBase.push(`${t.que} · ${t.tam}`)
      continue
    }
    const c = compara(a, d, { umbral: +o.umbral })
    if (c) cambiaron.push({ que: t.que, tam: t.tam, ...c, antes: a, ahora: d })
  }
  cambiaron.sort((x, y) => y.pct - x.pct)

  let hoja = ''
  if (cambiaron.length) {
    hoja = path.resolve(o.salida || path.join(dirAhora, 'cambio.png'))
    fs.mkdirSync(path.dirname(hoja), { recursive: true })
    // la hoja lee las fotos por ruta relativa: se copian junto a ella
    const junto = fs.mkdtempSync(path.join(path.dirname(hoja), '.cambio-'))
    const filas = cambiaron.slice(0, 14).map((c, i) => {
      const fa = path.join(junto, `${i}-antes.png`)
      const fd = path.join(junto, `${i}-ahora.png`)
      fs.copyFileSync(c.antes, fa)
      fs.copyFileSync(c.ahora, fd)
      return { rotulo: `${c.que} · ${c.tam} · cambió ${c.pct} %`, fotos: [{ f: fa, rotulo: o.prueba ? 'primera vez' : `antes (${o.contra})` }, { f: fd, rotulo: o.prueba ? 'segunda vez' : 'ahora', caja: c.caja }] }
    })
    await hojaPorFilas(b, filas, hoja, { alto: 380 })
    fs.rmSync(junto, { recursive: true, force: true })
  }
  await b.close()
  // No se deja basura: de lo de ahora solo queda la hoja; de lo de antes, los tres commits más recientes.
  for (const f of fs.readdirSync(dirAhora)) if (path.join(dirAhora, f) !== hoja) fs.rmSync(path.join(dirAhora, f), { recursive: true, force: true })
  if (!fs.readdirSync(dirAhora).length) fs.rmSync(dirAhora, { recursive: true, force: true })
  if (o.prueba) fs.rmSync(dirAntes, { recursive: true, force: true })
  else {
    const cache = path.dirname(dirAntes)
    const viejas = fs
      .readdirSync(cache)
      .map((n) => ({ n, t: fs.statSync(path.join(cache, n)).mtimeMs }))
      .sort((x, y) => y.t - x.t)
      .slice(3)
    for (const v of viejas) fs.rmSync(path.join(cache, v.n), { recursive: true, force: true })
  }
  console.log(
    JSON.stringify({
      contra: o.prueba ? 'la misma app, dos veces' : `${o.contra} ${sha.slice(0, 7)}`,
      revisadas: tomas.length,
      iguales: tomas.length - cambiaron.length - sinBase.length,
      cambiaron: cambiaron.map(({ que, tam, pct, caja }) => ({ que, tam, pct, caja })),
      ...(sinBase.length ? { sinComparar: sinBase } : {}),
      ...(notas.length ? { notas: notas.slice(0, 12) } : {}),
      antesNuevas,
      ms: Date.now() - t0,
      ...(hoja ? { hoja } : {}),
    }),
  )
  process.exit(0)
})()
