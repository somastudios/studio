// ¿Está listo para subirse? Corre las comprobaciones que tocan, varias a la vez, y dice en una
// pantalla qué pasó y cuánto tardó cada una.
//
//   node scripts/listo.mjs            lo que toca según los archivos cambiados (git)
//   node scripts/listo.mjs todo       todo
//   node scripts/listo.mjs rapido     solo lo que no abre navegador (segundos)
//   node scripts/listo.mjs visita demos   los grupos que se pidan: datos, visita, visita2, para, demos, crm, intro
//   node scripts/listo.mjs todo --otra-vez   repite aunque ya haya pasado con este mismo código
//   node scripts/listo.mjs crm --aparte      comprueba una foto del código desde otra carpeta: mientras
//                                            corre, aquí se puede seguir editando sin ensuciar el resultado
//
// Lo que ya pasó no se repite: de cada grupo que pasa se guarda la huella del código (src,
// scripts, las dos páginas y dependencias). Si la huella no cambió, ese grupo sale con «ya pasó».
//
// Levanta su propio servidor de desarrollo en un puerto libre y lo apaga al terminar: así nunca
// corre contra un servidor viejo. Lo que abre navegador se reparte en tantos procesos como
// núcleos tenga la máquina.
import { spawn, spawnSync, execSync, execFileSync } from 'node:child_process'
import { cpus, tmpdir } from 'node:os'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import net from 'node:net'
import grupos_ from './lib/grupos.cjs'

if (process.argv.includes('--aparte')) {
  // la foto es un commit suelto hecho con un índice prestado: no toca ni la carpeta ni la rama
  const g = (a, env) => execFileSync('git', a, { encoding: 'utf8', env: { ...process.env, ...env } }).trim()
  const env = { GIT_INDEX_FILE: join(tmpdir(), `soma-indice-${process.pid}`) }
  g(['read-tree', 'HEAD'], env)
  g(['add', '-A'], env)
  const foto = g(['commit-tree', g(['write-tree'], env), '-p', 'HEAD', '-m', 'Foto para comprobar'])
  rmSync(env.GIT_INDEX_FILE, { force: true })
  const lugar = join(tmpdir(), `soma-listo-${foto.slice(0, 10)}`)
  g(['worktree', 'add', '--detach', '-q', lugar, foto])
  symlinkSync(resolve('node_modules'), join(lugar, 'node_modules'), 'dir')
  const r = spawnSync('node', ['scripts/listo.mjs', ...process.argv.slice(2).filter((a) => a !== '--aparte')], { cwd: lugar, stdio: 'inherit', env: { ...process.env, SOMA_APARTE: '1' } }) // sin esto el servidor no puede leer las letras y todo se mide con otra
  g(['worktree', 'remove', '--force', lugar])
  process.exit(r.status ?? 1)
}

const otraVez = process.argv.includes('--otra-vez')
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const NUCLEOS = Math.max(2, Math.min(cpus().length, 6))
const TAM = ['1280', '1440', '1920', 'tab-h', 'tab-v', 'cel', 'cel-chico']
const dir = mkdtempSync(join(tmpdir(), 'listo-'))

/**
 * La huella del código que se prueba: cambia si cambia cualquier cosa que las comprobaciones miran.
 * Sale del contenido y no del commit: lo que pasó en una foto o antes de guardar sigue valiendo.
 */
function huella() {
  const que = 'src scripts supabase index.html para recibo propuesta package.json package-lock.json vite.config.js vite.para.config.js vite.web.config.js web public'
  const como = { env: { ...process.env, GIT_INDEX_FILE: join(dir, 'indice') }, maxBuffer: 1 << 28 }
  try {
    execSync('git read-tree HEAD', como)
    execSync(`git add -A -- ${que}`, como)
    return createHash('sha1').update(execSync(`git ls-files -s -- ${que}`, como)).digest('hex')
  } catch {
    return ''
  }
}
const ARCHIVO_HUELLAS = 'node_modules/.cache/soma-listo.json'
const HUELLA = huella()
let pasaron = {}
try {
  pasaron = JSON.parse(readFileSync(ARCHIVO_HUELLAS, 'utf8'))
} catch {}

const TODOS = ['datos', 'visita', 'visita2', 'intro', 'para', 'demos', 'crm', 'web']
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
// las escenas en 3D, tocando lo que piden hasta el final: en laptop, en teléfono y sin movimiento
if (grupos.includes('demos')) for (const s of ['cocina', 'pizarron', 'salon', 'monedas']) conNavegador.push(() => corre(`demos · en 3D, ${s}`, 'node', ['scripts/tresd.cjs', P, '--solo', s]))
if (grupos.includes('crm')) conNavegador.push(() => corre('configurador', 'node', ['scripts/configurador.cjs', P, join(dir, 'conf')]))
// el CRM a clics, en teléfono y en laptop, y la copia que abre sin señal (usa lo recién compilado)
if (grupos.includes('crm')) for (const t of ['cel', 'lap']) conNavegador.push(() => corre(`crm · a clics, ${t}`, 'node', ['scripts/crm-flujo.cjs', P, '--tam', t, '--juntos', '2']))
if (grupos.includes('crm')) conNavegador.push(() => corre('crm · sin señal', 'node', ['scripts/sin-senal.cjs']))
// dos personas con cuenta contra un Postgres de verdad (el del repo, no el de producción)
if (grupos.includes('crm')) conNavegador.push(() => corre('crm · dos dispositivos', 'node', ['scripts/sincroniza.mjs', P]))
if (grupos.includes('crm')) conNavegador.push(() => corre('crm · sin almacén', 'node', ['scripts/sin-almacen.cjs']))
// las funciones de Supabase, las de verdad, con esa misma base y un Stripe de mentira
if (grupos.includes('crm') || grupos.includes('web')) conNavegador.push(() => corre('crm · servidor', 'node', ['scripts/funciones.mjs']))
// la página pública, como la usa la gente, y el camino completo de ahí al CRM
if (grupos.includes('web')) for (const t of ['laptop', 'telefono', 'quieta', 'scroll', 'compu', 'senal', 'recado', 'cuadros']) conNavegador.push(() => corre(`web · la página, ${t}`, 'node', ['scripts/pagina.cjs', P, t]))
if (grupos.includes('web')) conNavegador.push(() => corre('web · de la página al CRM', 'node', ['scripts/cajon.mjs', P]))
if (grupos.includes('web')) conNavegador.push(() => corre('web · ya compilada', 'node', ['scripts/compilada.cjs', P]))
if (grupos.includes('web')) conNavegador.push(() => corre('web · el buzón', 'node', ['scripts/web.mjs']))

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
const GRUPO_DE = [[/^visita 1/, 'visita'], [/^visita 2/, 'visita2'], [/^intro/, 'intro'], [/^página del dueño/, 'para'], [/^demos/, 'demos'], [/^web/, 'web'], [/^(configurador|crm)/, 'crm']]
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
// de lo que falló, primero lo que dice qué falló; si no lo dice, el final de lo que imprimió
const detalle = (salida) => {
  const l = salida.trim().split('\n')
  const mal = l.flatMap((x, i) => (/^\s*✗/.test(x) ? [x, ...(/^\s{4}/.test(l[i + 1] || '') ? [l[i + 1]] : [])] : []))
  return (mal.length ? [...mal.slice(0, 20), l.at(-1)] : l.slice(-24)).join('\n')
}
for (const r of malas) console.log(`\n── ${r.nombre} ──\n${detalle(r.salida)}`)
process.exit(malas.length ? 1 : 0)
