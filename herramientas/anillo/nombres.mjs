// Le pone a cada pantalla el nombre de su sistema, tal como está en el catálogo de Studio.
//   node herramientas/anillo/nombres.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { SOLUCIONES } from '../../src/content/soluciones.js'
const f = new URL('../../public/web/pantallas.json', import.meta.url)
const l = JSON.parse(readFileSync(f, 'utf8'))
const S = Array.isArray(SOLUCIONES) ? SOLUCIONES : Object.values(SOLUCIONES)
for (const p of l) {
  const s = S.find((x) => `${x.demo.modulo}/${x.demo.vista}` === p.ruta)
  if (!s) throw new Error(`sin sistema: ${p.ruta}`)
  p.t = s.nombre
}
writeFileSync(f, JSON.stringify(l))
console.log(l.length, 'nombres')
