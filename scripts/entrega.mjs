// La entrega en un solo comando: revisa, compila, guarda y sube.
//
//   node scripts/entrega.mjs <archivo-con-el-mensaje> [opciones]
//
// Hace, en orden, y se detiene en lo primero que falle:
//   1. Vuelve a escribir el mapa del código (docs/MAPA.md).
//   2. Corre `listo.mjs` con los grupos que tocan (lo que ya pasó con este mismo código no se repite).
//   3. Copia la app compilada (dist/index.html) a donde se le diga, para publicarla.
//   4. Guarda todo en un commit con el mensaje del archivo.
//   5. Sube la rama en la que se está y, después, ese mismo commit a `main` (de ahí sale el sitio).
//
// Opciones:
//   --grupos todo            qué revisar: todo, rapido o grupos separados por coma (si no, lo que toca)
//   --copia <ruta.html>      a dónde copiar la app compilada (o la variable SOMA_COPIA)
//   --sin-main               no sube a main
//   --ensayo                 hace 1 a 3 y dice qué guardaría y subiría, sin hacerlo
//   --aparte                 le toma una foto al código tal como está y hace todo desde otra
//                            carpeta: mientras se comprueba y se sube, aquí se puede seguir
//                            editando. Al terminar, este repo queda parado en lo entregado y lo
//                            que se haya editado después sigue sin guardar.
//
// Nunca fuerza una subida: si el servidor la rechaza, lo dice y se detiene.
import { spawnSync, execFileSync } from 'node:child_process'
import { existsSync, copyFileSync, readFileSync, mkdirSync, symlinkSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { tmpdir } from 'node:os'

const args = process.argv.slice(2)
const mensaje = args[0] && !args[0].startsWith('--') ? args.shift() : ''
const o = { grupos: '', copia: process.env.SOMA_COPIA || '', sinMain: false, ensayo: false, aparte: false, foto: '' }
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '')
  if (k === 'sin-main') o.sinMain = true
  else if (k === 'ensayo') o.ensayo = true
  else if (k === 'aparte') o.aparte = true
  else o[k] = args[++i]
}
if (!mensaje || !existsSync(mensaje) || !readFileSync(mensaje, 'utf8').trim()) {
  console.error('Falta el archivo con el mensaje del commit:  node scripts/entrega.mjs <archivo> [--grupos todo] [--copia ruta.html] [--sin-main] [--ensayo]')
  process.exit(2)
}

/** Nada que huela a llave o contraseña entra a un commit sin que alguien lo vea. */
function sinLlaves(lista) {
  const delicados = lista.split('\n').filter((l) => /(^|\/)\.env|credential|secret|\.pem$|\.key$|settings\.local\.json/i.test(l))
  if (!delicados.length) return
  console.log(`\nHay archivos que parecen llaves o contraseñas y no se suben solos:\n${delicados.join('\n')}`)
  process.exit(1)
}

if (o.aparte) {
  // la foto: un commit con todo lo que hay en la carpeta, hecho con un índice prestado para no
  // tocar ni la carpeta ni la rama
  const g = (a, mas = {}) => execFileSync('git', a, { encoding: 'utf8', ...mas }).trim()
  sinLlaves(g(['status', '--porcelain']))
  const rama = g(['rev-parse', '--abbrev-ref', 'HEAD'])
  const base = g(['rev-parse', 'HEAD'])
  const indice = join(tmpdir(), `soma-indice-${process.pid}`)
  const env = { ...process.env, GIT_INDEX_FILE: indice }
  g(['read-tree', 'HEAD'], { env })
  g(['add', '-A'], { env })
  const foto = g(['commit-tree', g(['write-tree'], { env }), '-p', base, '-F', resolve(mensaje)])
  rmSync(indice, { force: true })
  const dir = join(tmpdir(), `soma-entrega-${foto.slice(0, 10)}`)
  g(['worktree', 'add', '--detach', '-q', dir, foto])
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'dir')
  const sigue = ['scripts/entrega.mjs', resolve(mensaje), '--foto', rama]
  if (o.grupos) sigue.push('--grupos', o.grupos)
  if (o.copia) sigue.push('--copia', resolve(o.copia))
  if (o.sinMain) sigue.push('--sin-main')
  if (o.ensayo) sigue.push('--ensayo')
  const r = spawnSync('node', sigue, { cwd: dir, stdio: 'inherit', env: { ...process.env, SOMA_APARTE: '1' } })
  const sha = join(dir, '.entregado')
  if (r.status === 0 && existsSync(sha)) {
    const nuevo = readFileSync(sha, 'utf8').trim()
    // este repo avanza al commit entregado sin perder lo que se editó mientras tanto
    if (g(['rev-parse', 'HEAD']) === base) {
      g(['reset', '-q', nuevo])
      g(['checkout', nuevo, '--', 'dist', 'docs/MAPA.md'])
    } else console.log(`Aquí ya hubo otro commit: trae lo entregado con «git merge ${nuevo.slice(0, 7)}».`)
  }
  g(['worktree', 'remove', '--force', dir])
  process.exit(r.status ?? 1)
}

const t0 = Date.now()
const pasos = []
const corre = (cmd, a, { callado = false } = {}) => {
  const r = spawnSync(cmd, a, { encoding: 'utf8', stdio: callado ? 'pipe' : 'inherit' })
  return { ok: r.status === 0, salida: ((r.stdout || '') + (r.stderr || '')).replace(/\s+$/, '') }
}
const git = (...a) => corre('git', a, { callado: true })
const paso = (nombre, fn) => {
  const t = Date.now()
  const r = fn()
  pasos.push(`${r === false ? '✗' : '✓'} ${nombre.padEnd(30)} ${((Date.now() - t) / 1000).toFixed(1).padStart(6)} s`)
  if (r === false) {
    console.log('\n' + pasos.join('\n') + `\n\nSe detuvo en: ${nombre}. No se guardó ni se subió nada después de ese paso.`)
    process.exit(1)
  }
  return r
}
const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
/** Sube con reintentos solo si falló la red; un rechazo del servidor no se reintenta ni se fuerza. */
function sube(...destino) {
  for (let k = 0; ; k++) {
    const r = git('push', ...destino)
    if (r.ok) return true
    const rechazo = /rejected|non-fast-forward|fetch first|protected branch|denied|403/i.test(r.salida)
    if (rechazo || k >= 4) {
      console.log(r.salida.split('\n').slice(-8).join('\n'))
      return false
    }
    dormir(2000 * 2 ** k)
  }
}

paso('mapa del código', () => corre('node', ['scripts/mapa.mjs'], { callado: true }).ok)
paso('comprobaciones', () => corre('node', ['scripts/listo.mjs', ...(o.grupos ? o.grupos.split(',') : [])]).ok)
if (o.copia)
  paso('copia para publicar', () => {
    mkdirSync(dirname(resolve(o.copia)), { recursive: true })
    copyFileSync('dist/index.html', o.copia)
  })

// en una foto el código ya va en el commit; solo falta sumarle lo que se generó (dist y el mapa)
const rama = o.foto || git('rev-parse', '--abbrev-ref', 'HEAD').salida
const cambios = git('status', '--porcelain').salida.split('\n').filter((l) => l && !/ node_modules$/.test(l)).join('\n')
if (!cambios && !o.foto) {
  console.log('\n' + pasos.join('\n') + '\n\nNo hay nada nuevo que guardar.')
  process.exit(0)
}
sinLlaves(cambios)
if (o.ensayo) {
  console.log('\n' + pasos.join('\n') + `\n\nEnsayo: se guardarían estos cambios en «${rama}»${o.sinMain || rama === 'main' ? '' : ' y en main'}:\n${cambios}`)
  process.exit(0)
}
if (o.foto) paso('commit', () => !cambios || (git('add', 'dist', 'docs').ok && git('commit', '--amend', '--no-edit').ok))
else paso('commit', () => git('add', '-A').ok && git('commit', '-F', mensaje).ok)
const sha = git('rev-parse', '--short', 'HEAD').salida
paso(`subir a ${rama}`, () => (o.foto ? sube('origin', `HEAD:refs/heads/${rama}`) : sube('-u', 'origin', rama)))
if (!o.sinMain && rama !== 'main') paso('subir a main', () => sube('origin', 'HEAD:main'))

if (o.foto) writeFileSync('.entregado', git('rev-parse', 'HEAD').salida)
console.log('\n' + pasos.join('\n'))
console.log(`\nEntregado: ${sha} en ${rama}${o.sinMain || rama === 'main' ? '' : ' y en main'} · ${((Date.now() - t0) / 1000).toFixed(0)} s en total`)
if (o.copia) console.log(`Falta publicar la copia: ${o.copia}`)
