// Prueba a qué producto le toca qué foto (src/demos/fotos.js), sin abrir el navegador.
//   node scripts/fotos.mjs
// La regla: el nombre tiene que EMPEZAR con el platillo. Un ingrediente no decide la foto.
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const { clavesDe } = await import(pathToFileURL(join(raiz, 'demos/fotos.js')).href)

// [nombre, categoría, fotos que le tocan en orden]  ·  [] = se queda con su dibujo
const CASOS = [
  // lo que sí se reconoce
  ['Guacamole con totopos', 'Entradas', ['guacamole']],
  ['Queso fundido con chorizo', 'Entradas', ['queso-fundido']],
  ['Sopa de tortilla', 'Entradas', ['sopa-tortilla']],
  ['Enchiladas suizas', 'Fuertes', ['enchiladas']],
  ['Arrachera a la parrilla', 'Fuertes', ['arrachera']],
  ['Pechuga rellena', 'Fuertes', ['pechuga']],
  ['Filete de pescado al mojo', 'Fuertes', ['pescado']],
  ['Chiles en nogada', 'Fuertes', ['chiles-nogada']],
  ['Flan napolitano', 'Postres', ['flan']],
  ['Pastel de chocolate', 'Postres', ['postre']],
  ['Agua de jamaica', 'Bebidas', ['jamaica']],
  ['Limonada mineral', 'Bebidas', ['limonada']],
  ['Café de olla', 'Bebidas', ['cafe-olla']],
  ['Alitas (12 piezas)', 'Botanas', ['alitas']],
  ['Papas gajo', 'Botanas', ['papas']],
  ['Nachos con queso', 'Botanas', ['nachos']],
  ['Michelada', 'Cervezas', ['michelada']],
  ['Margarita', 'Cocteles', ['margarita']],
  // de lo específico a lo general, con repuesto
  ['Cerveza artesanal', 'Cervezas', ['cerveza-artesanal', 'cerveza']],
  ['Cerveza nacional', 'Cervezas', ['cerveza']],
  ['Cubeta de seis cervezas', 'Cervezas', ['cubeta', 'cerveza']],
  ['Taco de pastor', 'Tacos', ['tacos-pastor', 'tacos']],
  ['3 tacos de asada', 'Tacos', ['tacos-asada', 'tacos']],
  ['Taco de tripa', 'Tacos', ['tacos']],
  ['Botella de tequila reposado', 'Botellas', ['tequila']],
  ['Botella de whisky', 'Botellas', ['whisky']],
  ['Botella de vodka', 'Botellas', ['botellas']],
  ['Tequila reposado', 'Destilados', ['tequila']],
  // lo que va antes del platillo no estorba
  ['Orden de guacamole', '', ['guacamole']],
  ['1/2 orden de alitas', '', ['alitas']],
  // un ingrediente no decide la foto
  ['Hamburguesa con guacamole', 'Fuertes', []],
  ['Chilaquiles con pollo', 'Desayunos', ['chilaquiles']],
  ['Alitas de pollo', 'Botanas', ['alitas']],
  ['Ceviche de pescado', 'Entradas', []],
  ['Ensalada con pechuga', 'Ensaladas', []],
  ['Torta de pastor', 'Tortas', ['torta']],
  ['Gringa de pastor', 'Especialidades', ['gringa']],
  ['Sopa de fideo', 'Entradas', []],
  ['Pizza margarita', 'Pizzas', []],
  ['Tequila sunrise', 'Cocteles', []],
  ['Whisky sour', 'Cocteles', []],
  ['Ron con cola', 'Cocteles', []],
  ['Té verde', 'Bebidas', []],
  ['Tostada de ceviche', 'Entradas', []],
  ['Chile relleno', 'Fuertes', []],
  // la categoría no adivina: un postre desconocido no es pastel de chocolate
  ['Arroz con leche', 'Postres', []],
  ['Paloma', 'Cocteles', []],
  ['Pastel de tres leches', 'Postres', []],
  ['Panini de pavo', 'Pan y postres', ['panini']],
  // …salvo que la categoría sea una sola cosa y el nombre no diga nada
  ['Nacional', 'Cervezas', ['cerveza']],
  ['De pastor', 'Tacos', ['tacos']],
  ['Consomé', 'Tacos y más', []],
]

let mal = 0
for (const [nombre, categoria, espera] of CASOS) {
  const sale = clavesDe(nombre, categoria)
  if (JSON.stringify(sale) !== JSON.stringify(espera)) {
    mal++
    console.log(`✗ «${nombre}» (${categoria || 'sin categoría'}): salió ${JSON.stringify(sale)}, se esperaba ${JSON.stringify(espera)}`)
  }
}
console.log(`${CASOS.length - mal} de ${CASOS.length} pruebas`)
process.exit(mal ? 1 : 0)
