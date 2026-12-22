// Deja al día los `import`: agrega lo que se usa y falta, quita lo que ya no se usa y avisa de los
// nombres que nadie declara. Vite no dice nada de eso: el error sale hasta abrir la pantalla.
//
//   node scripts/importa.mjs                                 las escenas y el CRM
//   node scripts/importa.mjs src/visita1/local-bar.js        solo ese
//   node scripts/importa.mjs --revisa                        no escribe: termina en 1 si algo falta
//
// Toca los `import { … } from './…'` (o '../…') y el `const { … } = Trazo` del archivo. Si un nombre
// se mudó de archivo, o falta y solo un archivo del proyecto lo exporta, pone el import él solo.
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { parseAst } from 'vite'

const DIRS = ['src/crm', 'src/app', 'src/data', 'src/interno']
const args = process.argv.slice(2)
const REVISA = args.includes('--revisa')
const pide = args.filter((a) => !a.startsWith('--'))
const jsDe = (d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => join(d, f))
const archivos = pide.length ? pide : [...jsDe('src/visita1').filter((f) => /\/local[^/]*$/.test(f)), ...DIRS.flatMap(jsDe)]
const GLOBAL = new Set(Object.getOwnPropertyNames(globalThis).concat('window document navigator location requestAnimationFrame cancelAnimationFrame getComputedStyle matchMedia ResizeObserver MutationObserver IntersectionObserver innerWidth innerHeight devicePixelRatio arguments undefined localStorage sessionStorage history addEventListener removeEventListener dispatchEvent indexedDB IDBKeyRange createImageBitmap Image FileReader alert confirm scrollTo matchMedia DOMParser XMLSerializer Notification caches'.split(' ')))

/** Recorre el árbol y junta lo que se declara y lo que se usa. */
function nombres(codigo) {
  const declara = new Set()
  const usa = new Set()
  const patron = (n) => {
    if (!n) return
    if (n.type === 'Identifier') declara.add(n.name)
    else if (n.type === 'ObjectPattern') n.properties.forEach((p) => (p.type === 'RestElement' ? patron(p.argument) : (patron(p.value), p.computed && ve(p.key))))
    else if (n.type === 'ArrayPattern') n.elements.forEach(patron)
    else if (n.type === 'AssignmentPattern') (patron(n.left), ve(n.right))
    else if (n.type === 'RestElement') patron(n.argument)
  }
  const ve = (n) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach(ve)
    switch (n.type) {
      case 'Identifier':
        return usa.add(n.name)
      case 'ImportDeclaration':
        return n.specifiers.forEach((x) => declara.add(x.local.name))
      case 'ExportNamedDeclaration':
        return n.source ? undefined : (ve(n.declaration), n.specifiers.forEach((x) => usa.add(x.local.name)))
      case 'VariableDeclarator':
        return patron(n.id), ve(n.init)
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        if (n.id) declara.add(n.id.name)
        n.params.forEach(patron)
        return ve(n.body)
      case 'ClassDeclaration':
        declara.add(n.id.name)
        return ve(n.body)
      case 'CatchClause':
        return patron(n.param), ve(n.body)
      case 'MemberExpression':
        return ve(n.object), n.computed && ve(n.property)
      case 'Property':
      case 'MethodDefinition':
      case 'PropertyDefinition':
        return n.computed && ve(n.key), ve(n.value)
      case 'LabeledStatement':
        return ve(n.body)
      case 'BreakStatement':
      case 'ContinueStatement':
        return
      default:
        for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') ve(n[k])
    }
  }
  ve(parseAst(codigo).body)
  return { declara, usa }
}
const yaVistos = {}
function exporta(f) {
  if (yaVistos[f]) return yaVistos[f]
  const r = new Set()
  for (const n of parseAst(readFileSync(f, 'utf8')).body) {
    if (n.type !== 'ExportNamedDeclaration') continue
    n.specifiers.forEach((x) => r.add(x.exported.name))
    if (n.declaration?.id) r.add(n.declaration.id.name)
    n.declaration?.declarations?.forEach((d) => (d.id.type === 'Identifier' ? r.add(d.id.name) : d.id.properties?.forEach((p) => r.add(p.value.name))))
  }
  return (yaVistos[f] = r)
}
// quién exporta cada nombre, para encontrar el que falta (solo si no hay duda: un único archivo)
let duenos = null
const deQuien = (n, f) => {
  if (!duenos) {
    duenos = {}
    for (const a of [...DIRS, 'src/content', 'src/core'].flatMap(jsDe)) for (const x of exporta(resolve(a))) (duenos[x] ||= []).push(a)
  }
  const de = (duenos[n] || []).filter((a) => resolve(a) !== resolve(f))
  return de.length === 1 ? de[0] : null
}
const rutaA = (f, a) => ((x) => (x.startsWith('.') ? x : './' + x))(relative(dirname(f), a))
const TRAZO = new Set(readFileSync('src/core/trazo.js', 'utf8').split('global.Trazo = {')[1].match(/^\s{4}([\w$]+)(?=[,:( ])|(?<=, )[\w$]+(?=,)/gm)?.map((x) => x.trim()))

let mal = 0
for (const f of archivos) {
  let s = readFileSync(f, 'utf8')
  const listas = [...s.matchAll(/import \{([^}]*)\} from '(\.\.?\/[^']+\.js)'|const \{([^}]*)\} = Trazo\b/g)]
  const local = (x) => x.split(/\s+as\s+|\s*:\s*/).pop()
  const sinListas = listas.reduce((r, m) => r.replace(m[0], ''), s)
  const { declara, usa } = nombres(sinListas)
  const tiene = new Set(listas.flatMap((m) => (m[3] ?? m[1]).split(',').map((x) => local(x.trim()))))
  const falta = new Set([...usa].filter((n) => !declara.has(n) && !tiene.has(n) && !GLOBAL.has(n)))
  const cambios = []
  for (const m of listas) {
    const deTrazo = m[3] !== undefined
    if (!deTrazo && !existsSync(resolve(dirname(f), m[2]))) {
      console.log(`${f}  ✗ no existe ${m[2]}`)
      mal++
      // se quita esa línea: sus nombres vuelven a faltar y abajo se busca de dónde salen
      s = s.replace(new RegExp(`${m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n`), '')
      m[1].split(',').map((x) => local(x.trim())).filter((n) => n && usa.has(n)).forEach((n) => falta.add(n))
      cambios.push(`−${m[2]}`)
      continue
    }
    const de = deTrazo ? TRAZO : exporta(resolve(dirname(f), m[2]))
    const antes = (deTrazo ? m[3] : m[1]).split(',').map((x) => x.trim()).filter(Boolean)
    // se queda lo que se usa y sigue existiendo allá; lo que se mudó vuelve a faltar y se busca abajo
    const quedan = antes.filter((x) => usa.has(local(x)) && (deTrazo || de.has(x.split(/\s+as\s+/)[0]) || (x === local(x) && falta.add(x), false)))
    const nuevos = [...falta].filter((n) => de.has(n))
    nuevos.forEach((n) => falta.delete(n))
    if (quedan.length === antes.length && !nuevos.length) continue
    const todos = [...quedan, ...nuevos]
    if (!deTrazo) todos.sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
    s = todos.length ? s.replace(m[0], deTrazo ? `const { ${todos.join(', ')} } = Trazo` : `import { ${todos.join(', ')} } from '${m[2]}'`) : s.replace(m[0] + '\n', '')
    cambios.push(...nuevos.map((n) => '+' + n), ...antes.filter((x) => !quedan.includes(x)).map((n) => '−' + n))
  }
  // lo que sigue faltando: si un solo archivo lo exporta, se importa de ahí
  for (const n of [...falta]) {
    const a = !/visita1\/local/.test(f) && deQuien(n, f)
    if (!a) continue
    const ruta = rutaA(f, a)
    const ya = s.match(new RegExp(`import \\{([^}]*)\\} from '${ruta.replace(/[.]/g, '\\.')}'`))
    if (ya) s = s.replace(ya[0], `import { ${[...ya[1].split(',').map((x) => x.trim()).filter(Boolean), n].sort((x, y) => x.localeCompare(y, 'es', { sensitivity: 'base' })).join(', ')} } from '${ruta}'`)
    else {
      const ult = [...s.matchAll(/^import .*$/gm)].pop()
      s = ult ? s.slice(0, ult.index + ult[0].length) + `\nimport { ${n} } from '${ruta}'` + s.slice(ult.index + ult[0].length) : `import { ${n} } from '${ruta}'\n` + s
    }
    falta.delete(n)
    cambios.push(`+${n} (${ruta})`)
  }
  if (cambios.length && !REVISA) writeFileSync(f, s)
  if (falta.size || (REVISA && cambios.length)) mal++
  if (cambios.length) console.log(`${f}  ${cambios.join(' ')}`)
  if (falta.size) console.log(`${f}  ✗ nadie declara: ${[...falta].join(', ')}`)
}
if (!mal) console.log('imports al día')
process.exit(mal ? 1 : 0)
