// ¿Está listo para subirse? Corre las comprobaciones que tocan, varias a la vez, y dice en una
// pantalla qué pasó y cuánto tardó cada una.
//
//   node scripts/listo.mjs            lo que toca según los archivos cambiados (git)
//   node scripts/listo.mjs todo       todo
//   node scripts/listo.mjs rapido     solo lo que no abre navegador (segundos)
//   node scripts/listo.mjs visita demos   los grupos que se pidan: datos, visita, visita2, demos, crm, intro
//
// Levanta su propio servidor de desarrollo en un puerto libre y lo apaga al terminar: así nunca
// corre contra un servidor viejo. Lo que abre navegador se reparte en tantos procesos como
// núcleos tenga la máquina.
import { spawn, execSync } from 'node:child_process'
import { cpus, tmpdir } from 'node:os'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import net from 'node:net'

const args = process.argv.slice(2)
const NUCLEOS = Math.max(2, Math.min(cpus().length, 6))
const TAM = ['1280', '1440', '1920', 'tab-h', 'tab-v', 'cel', 'cel-chico']
const dir = mkdtempSync(join(tmpdir(), 'listo-'))

/** Qué grupos toca revisar según qué archivos cambiaron. */
function gruposPorCambios() {
  let lista = ''
  try {
    lista = execSync('git status --porcelain && git diff --name-only HEAD~1 2>/dev/null', { encoding: 'utf8' })
  } catch {}
  const toca = (re) => re.test(lista)
  const g = new Set(['datos'])
  if (toca(/src\/(visita1|deck|core|scenes)\/|visita\.css|scenes\.css|main\.css|content\/visita/)) ['visita', 'visita2', 'intro'].forEach((x) => g.add(x))
  if (toca(/src\/visita2\//)) g.add('visita2')
  if (toca(/src\/(demos|operacion)\/|demo.*\.css|content\/(nichos|soluciones)/)) g.add('demos')
  if (toca(/src\/content\/nichos/)) g.add('visita')
  if (toca(/src\/(crm|interno|data|app)\/|crm.*\.css|hoy\.css|interno\.css|app\.css/)) ['crm', 'visita'].forEach((x) => g.add(x))
  return [...g]
}
const TODOS = ['datos', 'visita', 'visita2', 'intro', 'demos', 'crm']
const grupos = args.includes('todo') ? TODOS : args.includes('rapido') ? ['datos'] : args.length ? args : gruposPorCambios()

const puertoLibre = () =>
  new Promise((ok) => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address()
      s.close(() => ok(port))
    })
  })
const corre = (nombre, cmd, a) =>
  new Promise((ok) => {
    const t0 = Date.now()
    let salida = ''
    const p = spawn(cmd, a, { stdio: ['ignore', 'pipe', 'pipe'] })
    p.stdout.on('data', (d) => (salida += d))
    p.stderr.on('data', (d) => (salida += d))
    p.on('close', (code) => ok({ nombre, seg: (Date.now() - t0) / 1000, code, salida }))
  })
/** Corre las tareas de a `n` a la vez. */
async function enTandas(tareas, n) {
  const res = []
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(n, tareas.length) }, async () => {
      while (i < tareas.length) {
        const t = tareas[i++]
        res.push(await t())
      }
    }),
  )
  return res
}
/** Cómo se sabe si una comprobación falló, además de su código de salida. */
const falla = (r) => r.code !== 0 || /^(error|consola): |no se pudo|Timeout \d+ms|capturas, [1-9]\d* con fallas|errores de consola: [1-9]/m.test(r.salida)

const t0 = Date.now()
const resultados = []

// 1. Lo que no abre navegador, todo junto.
const sinNavegador = [
  () => corre('contenido', 'node', ['scripts/validar.mjs']),
  () => corre('reglas de piso', 'node', ['scripts/operacion.mjs']),
  () => corre('fotos', 'node', ['scripts/fotos.mjs']),
  () => corre('compilar', 'npx', ['vite', 'build']),
]
resultados.push(...(await enTandas(sinNavegador, 4)))

// 2. Lo que abre navegador, contra un servidor recién levantado.
const conNavegador = []
const puerto = await puertoLibre()
const P = String(puerto)
if (grupos.includes('visita')) for (const t of TAM) conNavegador.push(() => corre(`visita 1 · ${t}`, 'node', ['scripts/hoja.cjs', P, join(dir, 'h1-' + t), '1', t]))
if (grupos.includes('visita')) conNavegador.push(() => corre('visita 1 · recorrido', 'node', ['scripts/recorrido.cjs', P, join(dir, 'rec')]))
if (grupos.includes('visita2')) conNavegador.push(() => corre('visita 2 · recorrido', 'node', ['scripts/visita2.cjs', P, join(dir, 'v2')]))
if (grupos.includes('intro')) conNavegador.push(() => corre('intro', 'node', ['scripts/intro.cjs', P, join(dir, 'intro')]))
if (grupos.includes('demos')) for (let k = 0; k < NUCLEOS; k++) conNavegador.push(() => corre(`demos y giros · ${k + 1}/${NUCLEOS}`, 'node', ['scripts/humo.cjs', P, String(k), String(NUCLEOS)]))
if (grupos.includes('crm')) conNavegador.push(() => corre('configurador', 'node', ['scripts/configurador.cjs', P, join(dir, 'conf')]))

let servidor = null
if (conNavegador.length) {
  servidor = spawn('npx', ['vite', '--port', P, '--strictPort'], { stdio: 'ignore', detached: true })
  for (let k = 0; k < 60; k++) {
    try {
      if ((await fetch(`http://localhost:${puerto}/`)).ok) break
    } catch {}
    await new Promise((r) => setTimeout(r, 250))
  }
  resultados.push(...(await enTandas(conNavegador, NUCLEOS)))
  try {
    process.kill(-servidor.pid)
  } catch {}
}

// 3. El resumen.
const malas = resultados.filter(falla)
const ancho = Math.max(...resultados.map((r) => r.nombre.length))
for (const r of resultados.sort((a, b) => a.nombre.localeCompare(b.nombre))) console.log(`${falla(r) ? '✗' : '✓'} ${r.nombre.padEnd(ancho)}  ${r.seg.toFixed(1).padStart(6)} s`)
console.log(`\n${malas.length ? `${malas.length} con fallas` : 'Todo pasó'} · grupos: ${grupos.join(', ')} · ${((Date.now() - t0) / 1000).toFixed(0)} s en total · capturas en ${dir}`)
for (const r of malas) console.log(`\n── ${r.nombre} ──\n${r.salida.trim().split('\n').slice(-12).join('\n')}`)
process.exit(malas.length ? 1 : 0)
