// El mapa del código: un solo archivo que dice qué hay y dónde, para no andar buscando.
// Lo escribe solo a partir del repo, así que nunca se queda atrás.
//
//   node scripts/mapa.mjs            escribe docs/MAPA.md
//   node scripts/mapa.mjs --revisa   no escribe: sale con 1 si el mapa está viejo
//
// `entrega.mjs` lo corre antes de cada commit.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs'
import { join, relative, extname, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const lee = (f) => readFileSync(join(RAIZ, f), 'utf8')
const lineas = (t) => t.split('\n').length
const corta = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t)

function archivos(dir, ext) {
  const out = []
  for (const n of readdirSync(join(RAIZ, dir)).sort()) {
    const f = join(dir, n)
    if (statSync(join(RAIZ, f)).isDirectory()) out.push(...archivos(f, ext))
    else if (!ext || ext.includes(extname(n))) out.push(f)
  }
  return out
}

/** La primera frase del primer comentario que explica el archivo (antes del código o tras los import). */
function queEs(t) {
  const cab = t.split('\n').slice(0, 40)
  let i = cab.findIndex((l) => /^\s*(\/\/|\/\*)/.test(l) && !/eslint|@ts-|prettier/.test(l))
  if (i < 0 || cab.slice(0, i).some((l) => l.trim() && !/^\s*(import|export \* from|['"]use)/.test(l) && !/^\s*[})\]]/.test(l) && !/^\s*[\w$, {}]+from /.test(l))) return ''
  const bloque = []
  for (; i < cab.length && /^\s*(\/\/|\/\*|\*)/.test(cab[i]); i++) {
    bloque.push(cab[i].replace(/^\s*(\/\/+|\/\*+|\*\/|\*)\s?/, '').replace(/\*\/\s*$/, '').trim())
    if (/\*\/\s*$/.test(cab[i])) break
  }
  const texto = bloque.join(' ').replace(/[─=]{3,}/g, '').replace(/\s+/g, ' ').trim()
  const frase = texto.match(/^(.+?\.)(\s|$)/)
  return corta((frase ? frase[1] : texto).replace(/[:.]$/, ''), 130).replace(/\|/g, '/')
}

const exporta = (t) => [...new Set([...t.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/gm)].map((m) => m[1]))]

const out = []
const p = (s = '') => out.push(s)
p('# Mapa del código')
p()
p('Lo escribe `node scripts/mapa.mjs` a partir del repo. No se edita a mano: se vuelve a generar.')
p()

// ── Rutas ──
p('## Rutas')
p()
p('| Ruta | Vista | Dónde se registra |')
p('|---|---|---|')
const js = archivos('src', ['.js'])
const textos = Object.fromEntries(js.map((f) => [f, lee(f)]))
for (const f of js) for (const m of textos[f].matchAll(/^\s*ruta\('([^']+)',\s*([^)\n]+?)\)\s*$/gm)) p(`| \`${m[1]}\` | \`${corta(m[2].replace(/\|/g, '/'), 50)}\` | ${f} |`)
p()

// ── Carpetas de src ──
p('## Código (`src/`)')
const carpetas = {}
for (const f of js) (carpetas[dirname(f)] ||= []).push(f)
for (const [dir, fs_] of Object.entries(carpetas)) {
  const total = fs_.reduce((s, f) => s + lineas(textos[f]), 0)
  p()
  p(`### ${dir} · ${fs_.length} archivos, ${total} líneas`)
  p()
  // las carpetas de puro contenido (un archivo por giro, por foto) van en un renglón
  if (/content\/nichos$|icons\/nichos$|demos\/fotos$/.test(dir)) {
    p(fs_.map((f) => `\`${relative(dir, f)}\``).join(' · '))
    continue
  }
  p('| Archivo | Líneas | Qué es | Exporta |')
  p('|---|---|---|---|')
  for (const f of fs_) {
    const ex = exporta(textos[f])
    p(`| \`${relative(dir, f)}\` | ${lineas(textos[f])} | ${queEs(textos[f])} | ${corta(ex.slice(0, 12).join(', ') + (ex.length > 12 ? `, … (${ex.length})` : ''), 150)} |`)
  }
}
p()

// ── Estilos ──
p('## Estilos (`src/styles/`)')
p()
p('Los prefijos dicen en qué hoja vive una clase: `.s0-…` es la portada, `.vk-…` las cartas, etcétera.')
p()
p('| Hoja | Líneas | Qué es | Prefijos de clase más usados |')
p('|---|---|---|---|')
for (const f of archivos('src/styles', ['.css'])) {
  const t = lee(f)
  const cuenta = {}
  for (const m of t.matchAll(/\.([a-z][a-z0-9]*)(?=[-_])[-\w]*/g)) cuenta[m[1]] = (cuenta[m[1]] || 0) + 1
  const top = Object.entries(cuenta).filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => `\`${k}-\``)
  p(`| \`${relative('src/styles', f)}\` | ${lineas(t)} | ${queEs(t)} | ${top.join(' ')} |`)
}
p()

// ── Guiones ──
p('## Guiones (`scripts/`)')
p()
const listo = lee('scripts/listo.mjs')
const dePlanta = (f) => listo.includes(f.replace('scripts/', '')) || /listo|ojo|cambio|entrega|mapa/.test(f)
p('| Guion | Qué hace | |')
p('|---|---|---|')
for (const f of archivos('scripts', ['.cjs', '.mjs'])) p(`| \`${relative('scripts', f)}\` | ${queEs(lee(f))} | ${f.includes('/lib/') ? 'biblioteca' : dePlanta(f) ? 'de planta' : 'suelto'} |`)
p()
p('«De planta» son los que se usan todos los días o corre `listo.mjs`. Los «sueltos» sirvieron para una revisión puntual.')
p()

// ── Skills ──
if (existsSync(join(RAIZ, '.claude/skills'))) {
  p('## Skills del repo (`.claude/skills/`)')
  p()
  p('| Skill | Para qué |')
  p('|---|---|')
  for (const n of readdirSync(join(RAIZ, '.claude/skills')).sort()) {
    const f = join('.claude/skills', n, 'SKILL.md')
    if (!existsSync(join(RAIZ, f))) continue
    const d = lee(f).match(/^description:\s*(.+)$/m)
    p(`| \`${n}\` | ${corta((d ? d[1] : '').replace(/^["']|["']$/g, '').replace(/\|/g, '/'), 170)} |`)
  }
  p()
}

const texto = out.join('\n')
const destino = join(RAIZ, 'docs/MAPA.md')
const actual = existsSync(destino) ? readFileSync(destino, 'utf8') : ''
if (process.argv.includes('--revisa')) {
  if (actual !== texto) {
    console.log('docs/MAPA.md está viejo: corre `node scripts/mapa.mjs`.')
    process.exit(1)
  }
  console.log('El mapa está al día.')
} else {
  mkdirSync(dirname(destino), { recursive: true })
  if (actual !== texto) writeFileSync(destino, texto)
  console.log(`docs/MAPA.md · ${out.length} líneas${actual === texto ? ' (sin cambios)' : ''}`)
}
