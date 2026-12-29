// Deja al día los `import`: agrega lo que se usa y falta, quita lo que ya no se usa y avisa de los
// nombres que nadie declara. Vite no dice nada de eso: el error sale hasta abrir la pantalla.
//
//   node scripts/importa.mjs                                 todo src
//   node scripts/importa.mjs src/visita1/local-bar.js        solo ese
//   node scripts/importa.mjs --revisa                        no escribe: termina en 1 si algo falta
//
// Toca los `import { … } from './…'` (o '../…') y el `const { … } = Trazo` del archivo. Si un nombre
// se mudó de archivo, o falta y solo un archivo del proyecto lo exporta, pone el import él solo.
// Lee por alcance: un `const duda` dentro de una función no tapa el `duda()` que se usa en otra.
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { parseAst } from 'vite'

const carpetas = (d) => [d, ...readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory()).flatMap((x) => carpetas(join(d, x.name)))]
const DIRS = carpetas('src')
const args = process.argv.slice(2)
const REVISA = args.includes('--revisa')
const pide = args.filter((a) => !a.startsWith('--'))
const jsDe = (d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => join(d, f))
// el motor no se toca: lo que parece un import en él es su propia documentación
const archivos = pide.length ? pide : DIRS.flatMap(jsDe).filter((f) => f !== 'src/core/trazo.js')
const GLOBAL = new Set(Object.getOwnPropertyNames(globalThis).concat('window document navigator location requestAnimationFrame cancelAnimationFrame getComputedStyle matchMedia ResizeObserver MutationObserver IntersectionObserver innerWidth innerHeight scrollY devicePixelRatio arguments undefined localStorage sessionStorage history addEventListener removeEventListener dispatchEvent indexedDB IDBKeyRange createImageBitmap Image FileReader alert confirm scrollTo matchMedia DOMParser XMLSerializer Notification caches CSS Element HTMLElement MediaRecorder requestIdleCallback cancelIdleCallback AudioContext OfflineAudioContext SpeechRecognition screen self print open close focus'.split(' ')))

/** Los nombres que el archivo usa sin declararlos: los que tienen que venir de un import. */
function libresDe(codigo) {
  const libres = new Set()
  // los nombres que declara un patrón: `a`, `{ a, b: c = 1 }`, `[a, ...r]`
  const deja = (n, S) => {
    if (!n) return S
    if (n.type === 'Identifier') S.add(n.name)
    else if (n.type === 'ObjectPattern') n.properties.forEach((p) => deja(p.type === 'RestElement' ? p.argument : p.value, S))
    else if (n.type === 'ArrayPattern') n.elements.forEach((e) => deja(e, S))
    else if (n.type === 'AssignmentPattern') deja(n.left, S)
    else if (n.type === 'RestElement') deja(n.argument, S)
    return S
  }
  // lo que un patrón usa al declararse: sus valores por omisión y sus llaves calculadas
  const valores = (n, pila) => {
    if (!n) return
    if (n.type === 'ObjectPattern') n.properties.forEach((p) => (p.type === 'RestElement' ? valores(p.argument, pila) : (p.computed && ve(p.key, pila), valores(p.value, pila))))
    else if (n.type === 'ArrayPattern') n.elements.forEach((e) => valores(e, pila))
    else if (n.type === 'AssignmentPattern') (valores(n.left, pila), ve(n.right, pila))
    else if (n.type === 'RestElement') valores(n.argument, pila)
  }
  const deBloque = (cuerpo) => {
    const S = new Set()
    for (const n of cuerpo) {
      const d = /^Export(Named|Default)Declaration$/.test(n.type) ? n.declaration : n
      if (d?.type === 'VariableDeclaration') d.declarations.forEach((x) => deja(x.id, S))
      else if (/^(Function|Class)Declaration$/.test(d?.type) && d.id) S.add(d.id.name)
      else if (d?.type === 'ImportDeclaration') d.specifiers.forEach((x) => S.add(x.local.name))
    }
    return S
  }
  const ve = (n, pila) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach((x) => ve(x, pila))
    switch (n.type) {
      case 'Identifier':
        return pila.some((S) => S.has(n.name)) ? undefined : libres.add(n.name)
      case 'ImportDeclaration':
      case 'MetaProperty':
      case 'BreakStatement':
      case 'ContinueStatement':
        return
      case 'ExportNamedDeclaration':
        return n.source ? undefined : (ve(n.declaration, pila), n.specifiers.forEach((x) => ve(x.local, pila)))
      case 'Program':
      case 'BlockStatement':
      case 'StaticBlock':
        return ve(n.body, [...pila, deBloque(n.body)])
      case 'SwitchStatement':
        return ve(n.discriminant, pila), ve(n.cases, [...pila, deBloque(n.cases.flatMap((c) => c.consequent))])
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement': {
        const p = [...pila, deBloque([n.init || n.left].filter(Boolean))]
        return [n.init, n.left, n.test, n.update, n.right, n.body].forEach((x) => ve(x, p))
      }
      case 'VariableDeclarator':
        return valores(n.id, pila), ve(n.init, pila)
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        const S = new Set(['arguments'])
        if (n.id) S.add(n.id.name)
        n.params.forEach((x) => deja(x, S))
        const p = [...pila, S]
        return n.params.forEach((x) => valores(x, p)), ve(n.body, p)
      }
      case 'ClassDeclaration':
      case 'ClassExpression':
        return ve(n.superClass, pila), ve(n.body, n.id ? [...pila, new Set([n.id.name])] : pila)
      case 'CatchClause':
        return ve(n.body, [...pila, deja(n.param, new Set())])
      case 'MemberExpression':
        return ve(n.object, pila), n.computed && ve(n.property, pila)
      case 'Property':
      case 'MethodDefinition':
      case 'PropertyDefinition':
        return n.computed && ve(n.key, pila), ve(n.value, pila)
      case 'LabeledStatement':
        return ve(n.body, pila)
      default:
        for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') ve(n[k], pila)
    }
  }
  ve(parseAst(codigo), [])
  return libres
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
    for (const a of DIRS.flatMap(jsDe)) for (const x of exporta(resolve(a))) (duenos[x] ||= []).push(a)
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
  const usa = libresDe(sinListas)
  const tiene = new Set(listas.flatMap((m) => (m[3] ?? m[1]).split(',').map((x) => local(x.trim()))))
  const falta = new Set([...usa].filter((n) => !tiene.has(n) && !GLOBAL.has(n)))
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
    s = todos.length ? s.replace(m[0], () => (deTrazo ? `const { ${todos.join(', ')} } = Trazo` : `import { ${todos.join(', ')} } from '${m[2]}'`)) : s.replace(m[0] + '\n', '')
    cambios.push(...nuevos.map((n) => '+' + n), ...antes.filter((x) => !quedan.includes(x)).map((n) => '−' + n))
  }
  // lo que sigue faltando: si un solo archivo lo exporta, se importa de ahí
  for (const n of [...falta]) {
    const a = !/visita1\/local/.test(f) && deQuien(n, f)
    if (!a) continue
    const ruta = rutaA(f, a)
    const ya = s.match(new RegExp(`import \\{([^}]*)\\} from '${ruta.replace(/[.]/g, '\\.')}'`))
    // en función: como texto, un nombre `$$` se volvería `$`
    if (ya) s = s.replace(ya[0], () => `import { ${[...ya[1].split(',').map((x) => x.trim()).filter(Boolean), n].sort((x, y) => x.localeCompare(y, 'es', { sensitivity: 'base' })).join(', ')} } from '${ruta}'`)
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
