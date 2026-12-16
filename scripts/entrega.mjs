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
//
// Nunca fuerza una subida: si el servidor la rechaza, lo dice y se detiene.
import { spawnSync } from 'node:child_process'
import { existsSync, copyFileSync, readFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const args = process.argv.slice(2)
const mensaje = args[0] && !args[0].startsWith('--') ? args.shift() : ''
const o = { grupos: '', copia: process.env.SOMA_COPIA || '', sinMain: false, ensayo: false }
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '')
  if (k === 'sin-main') o.sinMain = true
  else if (k === 'ensayo') o.ensayo = true
  else o[k] = args[++i]
}
if (!mensaje || !existsSync(mensaje) || !readFileSync(mensaje, 'utf8').trim()) {
  console.error('Falta el archivo con el mensaje del commit:  node scripts/entrega.mjs <archivo> [--grupos todo] [--copia ruta.html] [--sin-main] [--ensayo]')
  process.exit(2)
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

const rama = git('rev-parse', '--abbrev-ref', 'HEAD').salida
const cambios = git('status', '--porcelain').salida
if (!cambios) {
  console.log('\n' + pasos.join('\n') + '\n\nNo hay nada nuevo que guardar.')
  process.exit(0)
}
// nada que huela a llave o contraseña entra a un commit sin que alguien lo vea
const delicados = cambios.split('\n').filter((l) => /(^|\/)\.env|credential|secret|\.pem$|\.key$|settings\.local\.json/i.test(l))
if (delicados.length) {
  console.log(`\nHay archivos que parecen llaves o contraseñas y no se suben solos:\n${delicados.join('\n')}`)
  process.exit(1)
}
if (o.ensayo) {
  console.log('\n' + pasos.join('\n') + `\n\nEnsayo: se guardarían estos cambios en «${rama}»${o.sinMain || rama === 'main' ? '' : ' y en main'}:\n${cambios}`)
  process.exit(0)
}
paso('commit', () => git('add', '-A').ok && git('commit', '-F', mensaje).ok)
const sha = git('rev-parse', '--short', 'HEAD').salida
paso(`subir a ${rama}`, () => sube('-u', 'origin', rama))
if (!o.sinMain && rama !== 'main') paso('subir a main', () => sube('origin', 'HEAD:main'))

console.log('\n' + pasos.join('\n'))
console.log(`\nEntregado: ${sha} en ${rama}${o.sinMain || rama === 'main' ? '' : ' y en main'} · ${((Date.now() - t0) / 1000).toFixed(0)} s en total`)
if (o.copia) console.log(`Falta publicar la copia: ${o.copia}`)
