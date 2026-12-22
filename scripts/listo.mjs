// ¿Está listo para subirse? Corre las comprobaciones que tocan, varias a la vez, y dice en una
// pantalla qué pasó y cuánto tardó cada una.
//
//   node scripts/listo.mjs            lo que toca según los archivos cambiados (git)
//   node scripts/listo.mjs todo       todo
//   node scripts/listo.mjs rapido     solo lo que no abre navegador (segundos)
//   node scripts/listo.mjs visita demos   los grupos que se pidan: datos, visita, visita2, para, demos, crm, intro
//   node scripts/listo.mjs todo --otra-vez   repite aunque ya haya pasado con este mismo código
//
// Lo que ya pasó no se repite: de cada grupo que pasa se guarda la huella del código (src,
// scripts, las dos páginas y dependencias). Si la huella no cambió, ese grupo sale con «ya pasó».
//
// Levanta su propio servidor de desarrollo en un puerto libre y lo apaga al terminar: así nunca
// corre contra un servidor viejo. Lo que abre navegador se reparte en tantos procesos como
// núcleos tenga la máquina.
import { spawn, execSync } from 'node:child_process'
import { cpus, tmpdir } from 'node:os'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import net from 'node:net'
import grupos_ from './lib/grupos.cjs'

const otraVez = process.argv.includes('--otra-vez')
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const NUCLEOS = Math.max(2, Math.min(cpus().length, 6))
const TAM = ['1280', '1440', '1920', 'tab-h', 'tab-v', 'cel', 'cel-chico']
const dir = mkdtempSync(join(tmpdir(), 'listo-'))

/** La huella del código que se prueba: cambia si cambia cualquier cosa que las comprobaciones miran. */
function huella() {
  const que = 'src scripts index.html para recibo propuesta package.json package-lock.json vite.config.js vite.para.config.js public'
  const h = createHash('sha1')
  try {
    h.update(execSync('git rev-parse HEAD', { encoding: 'utf8' }))
    h.update(execSync(`git diff HEAD -- ${que}`, { maxBuffer: 1 << 28 }))
    for (const f of execSync(`git ls-files -o --exclude-standard -- ${que}`, { encoding: 'utf8' }).split('\n').filter(Boolean)) h.update(f).update(readFileSync(f))
  } catch {
    return ''
  }
  return h.digest('hex')
}
const ARCHIVO_HUELLAS = 'node_modules/.cache/soma-listo.json'
const HUELLA = huella()
let pasaron = {}
try {
  pasaron = JSON.parse(readFileSync(ARCHIVO_HUELLAS, 'utf8'))
} catch {}

const TODOS = ['datos', 'visita', 'visita2', 'intro', 'para', 'demos', 'crm']
const pedidos = args.includes('todo') ? TODOS : args.includes('rapido') ? ['datos'] : args.length ? args : grupos_.gruposDeComprobar()
// lo que ya pasó con este mismo código no se repite (lo que no abre navegador sí: son segundos y compila)
const yaPasaron = otraVez || !HUELLA ? [] : pedidos.filter((g) => g !== 'datos' && pasaron[g] === HUELLA)
const grupos = pedidos.filter((g) => !yaPasaron.includes(g))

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
  () => corre('sonidos', 'node', ['scripts/sonidos.mjs']),
  () => corre('imports de las escenas', 'node', ['scripts/importa.mjs', '--revisa']),
  () => corre('compilar', 'npx', ['vite', 'build']),
]
resultados.push(...(await enTandas(sinNavegador, 4)))

// 2. Lo que abre navegador, contra un servidor recién levantado.
const conNavegador = []
const puerto = await puertoLibre()
const P = String(puerto)
if (grupos.includes('visita')) for (const t of TAM) conNavegador.push(() => corre(`visita 1 · ${t}`, 'node', ['scripts/hoja.cjs', P, join(dir, 'h1-' + t), '1', t]))
if (grupos.includes('visita')) conNavegador.push(() => corre('visita 1 · recorrido', 'node', ['scripts/recorrido.cjs', P, join(dir, 'rec')]))
// «Por dentro»: que ninguna escena de ningún giro truene, y en unos cuantos, que se abra, que se
// amarre, que se vea completo y que cada problema se resuelva. Los 18 que comparten escenas van
// en dos: uno de cuidado y uno de tienda.
if (grupos.includes('visita')) conNavegador.push(() => corre('por dentro · los 22', 'node', ['scripts/locales.cjs', P]))
if (grupos.includes('visita')) for (const g of ['restaurante', 'bar', 'cafeteria', 'taqueria', 'barberia', 'abarrotes']) conNavegador.push(() => corre(`por dentro · ${g}`, 'node', ['scripts/local.cjs', P, join(dir, 'local-' + g), 'entrada,si,aveces,elige,ya', '--rapido', '--giro', g]))
if (grupos.includes('visita2')) conNavegador.push(() => corre('visita 2 · recorrido', 'node', ['scripts/visita2.cjs', P, join(dir, 'v2')]))
// «Su sistema», pieza por pieza: que el texto quepa y que el aparato salga, en los 22 giros y en el teléfono más chico
if (grupos.includes('visita2')) conNavegador.push(() => corre('visita 2 · su sistema, los 22', 'node', ['scripts/sistema.cjs', P]))
if (grupos.includes('visita2')) conNavegador.push(() => corre('visita 2 · su sistema, teléfono', 'node', ['scripts/sistema.cjs', P, '--giro', 'restaurante,hotel,bar,escuela', '--tam', 'cel-chico']))
if (grupos.includes('intro')) conNavegador.push(() => corre('intro', 'node', ['scripts/intro.cjs', P, join(dir, 'intro')]))
if (grupos.includes('para')) conNavegador.push(() => corre('página del dueño', 'node', ['scripts/para.cjs', P]))
if (grupos.includes('para')) conNavegador.push(() => corre('página del dueño · recibo', 'node', ['scripts/recibo.cjs', P]))
if (grupos.includes('para')) conNavegador.push(() => corre('página del dueño · propuesta', 'node', ['scripts/propuesta.cjs', P]))
if (grupos.includes('demos')) for (let k = 0; k < NUCLEOS; k++) conNavegador.push(() => corre(`demos y giros · ${k + 1}/${NUCLEOS}`, 'node', ['scripts/humo.cjs', P, String(k), String(NUCLEOS)]))
if (grupos.includes('crm')) conNavegador.push(() => corre('configurador', 'node', ['scripts/configurador.cjs', P, join(dir, 'conf')]))
// el CRM a clics, en teléfono y en laptop, y la copia que abre sin señal (usa lo recién compilado)
if (grupos.includes('crm')) for (const t of ['cel', 'lap']) conNavegador.push(() => corre(`crm · a clics, ${t}`, 'node', ['scripts/crm-flujo.cjs', P, '--tam', t, '--juntos', '2']))
if (grupos.includes('crm')) conNavegador.push(() => corre('crm · sin señal', 'node', ['scripts/sin-senal.cjs']))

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

// 3. El resumen. De cada grupo que pasó completo se guarda la huella.
const malas = resultados.filter(falla)
const GRUPO_DE = [[/^visita 1/, 'visita'], [/^visita 2/, 'visita2'], [/^intro/, 'intro'], [/^página del dueño/, 'para'], [/^demos/, 'demos'], [/^(configurador|crm)/, 'crm']]
if (HUELLA) {
  const conFalla = new Set(malas.map((r) => GRUPO_DE.find(([re]) => re.test(r.nombre))?.[1] || 'datos'))
  for (const g of grupos) if (g !== 'datos' && !conFalla.has(g) && !conFalla.has('datos')) pasaron[g] = HUELLA
  try {
    mkdirSync('node_modules/.cache', { recursive: true })
    writeFileSync(ARCHIVO_HUELLAS, JSON.stringify(pasaron))
  } catch {}
}
const ancho = Math.max(...resultados.map((r) => r.nombre.length))
for (const r of resultados.sort((a, b) => a.nombre.localeCompare(b.nombre))) console.log(`${falla(r) ? '✗' : '✓'} ${r.nombre.padEnd(ancho)}  ${r.seg.toFixed(1).padStart(6)} s`)
for (const g of yaPasaron) console.log(`✓ ${g.padEnd(ancho)}  ya pasó con este mismo código`)
// Si todo pasó, las capturas ya no hacen falta; si algo falló, se quedan para mirarlas.
if (!malas.length) rmSync(dir, { recursive: true, force: true })
console.log(`\n${malas.length ? `${malas.length} con fallas` : 'Todo pasó'} · grupos: ${pedidos.join(', ')} · ${((Date.now() - t0) / 1000).toFixed(0)} s en total${malas.length ? ` · capturas en ${dir}` : ''}`)
for (const r of malas) console.log(`\n── ${r.nombre} ──\n${r.salida.trim().split('\n').slice(-12).join('\n')}`)
process.exit(malas.length ? 1 : 0)
