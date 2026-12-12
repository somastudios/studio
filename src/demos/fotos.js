// Fotos de muestra para las demos que ve el cliente del negocio (menú, tienda, catálogo,
// pedido desde la mesa, página y ficha de Google). Solo para los giros de comida: ahí una foto
// vende; en lo demás se queda el dibujo abstracto.
//
// Las fotos viven en ./fotos/*.webp y vienen de Wikimedia Commons, con licencia libre. El autor
// y la licencia de cada una están en ./fotos/creditos.json (se ven en #/creditos).
//
// Una foto se elige por cómo empieza el nombre del producto, no por el giro: así también le
// toca foto a la carta que se configura para un negocio en el CRM. Si el nombre no se reconoce
// no hay foto: es preferible el dibujo de siempre a una foto que no es de ese platillo.

// Vite resuelve estas dos listas al compilar. Fuera de Vite (el validador corre en Node) no
// hay fotos y todo sale con su dibujo.
const enVite = Boolean(import.meta.env)
const archivos = enVite ? import.meta.glob('./fotos/*.webp', { eager: true, import: 'default' }) : {}
const creditos = enVite
  ? Object.values(import.meta.glob('./fotos/creditos.json', { eager: true, import: 'default' }))[0] || []
  : []
const FOTO = Object.fromEntries(Object.entries(archivos).map(([ruta, url]) => [ruta.match(/([^/]+)\.webp$/)[1], url]))

const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9/ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// Lo que va antes del platillo y no dice qué es: «2 tacos…», «Orden de guacamole».
const sinEntrada = (t) => t.replace(/^\d[\d/ x]*(?=[a-z])/, '').replace(/^(media |1\/2 )?(orden|porcion|racion|plato|platillo) de /, '')

// Cada regla: [foto, cómo empieza el nombre, foto de repuesto].
// El nombre tiene que EMPEZAR así. Lo que viene después de «con» o «de» es un ingrediente y no
// decide: una «Hamburguesa con guacamole» no es guacamole y unos «Chilaquiles con pollo» no son
// una pechuga. La primera regla que reconoce el nombre decide; si su foto todavía no existe se
// usa la de repuesto (la misma cosa, más general), y si tampoco, el producto se queda sin foto.
const REGLAS = [
  ['guacamole', 'guacamole'],
  ['queso-fundido', 'queso fundido|choriqueso'],
  ['sopa-tortilla', 'sopa (de tortilla|azteca)'],
  ['chilaquiles', 'chilaquiles'],
  ['enchiladas', 'enchiladas?'],
  ['chiles-nogada', 'chiles? en nogada'],
  ['gringa', 'gringas?'],
  ['volcan', 'volcan(es)?'],
  ['quesadilla', 'quesadillas?|sincronizadas?'],
  ['torta', 'tortas?|lonches?'],
  ['tacos-pastor', 'tacos? (de |al )?(pastor|adobada)', 'tacos'],
  ['tacos-asada', 'tacos? de (asada|bistec|arrachera|res)', 'tacos'],
  ['tacos', 'tacos?'],
  ['arrachera', 'arrachera|carne asada|rib ?eye|sirloin|bistec'],
  ['pollo-asado', 'pollo (asado|rostizado|entero)'],
  ['pechuga', 'pechuga'],
  ['pescado', '(filete de )?pescado|mojarra|tilapia'],
  ['comida-corrida', 'comida corrida|menu del dia|guisado'],
  ['alitas', 'alitas|boneless|wings'],
  ['papas', 'papas'],
  ['nachos', 'nachos'],
  ['panini', 'panini|sandwich'],
  ['flan', 'flan\\b'],
  ['pastel-zanahoria', '(pastel|rebanada|pan) de zanahoria'],
  ['pastel-elote', '(pastel|pan) de elote'],
  ['postre', '(pastel|rebanada|tarta) de chocolate'],
  ['rol-canela', 'rol(es|lo|los)? de canela'],
  ['galleta', 'galletas?'],
  ['cuernito', 'cuernitos?|croissant|cruasan'],
  ['michelada', 'micheladas?'],
  ['cubeta', 'cubetas?|cubetazo', 'cerveza'],
  ['cantarito', 'cantaritos?'],
  ['margarita', 'margaritas?'],
  ['mojito', 'mojitos?'],
  ['carajillo', 'carajillos?'],
  // un «Tequila sunrise» o un «Whisky sour» son cocteles: solo la botella, la copa o el trago solo
  ['tequila', '(botella|copa|shot|caballito) de (tequila|mezcal)|(tequila|mezcal)( (blanco|reposado|anejo|joven|derecho|doble))*$'],
  ['whisky', '(botella|copa|shot|vaso) de whisk|whisk\\w*( (en las rocas|derecho|doble))*$'],
  ['botellas', 'botellas?\\b'],
  ['cerveza-artesanal', 'cerveza (artesanal|de barril|ipa|stout|porter)', 'cerveza'],
  ['cerveza', 'cervezas?|tarro|pinta\\b'],
  ['jamaica', '(agua( fresca)? de )?jamaica'],
  ['horchata', '(agua( fresca)? de )?horchata'],
  ['limonada', 'limonada'],
  ['agua-mineral', 'agua mineral|mineral preparada'],
  ['refresco', 'refrescos?|soda\\b'],
  ['cafe-olla', 'cafe de olla'],
  ['cafe-grano', 'cafe (en grano|molido)'],
  ['espresso', 'espresso|expreso'],
  ['capuchino', 'capuchino|cappuccino'],
  ['latte', 'latte|moka|mocha'],
  ['frappe', 'frappe|frape'],
  ['cafe-frio', 'cold brew|cafe (frio|helado)'],
  ['chai', '(te )?chai'],
  ['americano', '(cafe )?americano'],
].map(([clave, patron, repuesto]) => [clave, new RegExp(`^(?:${patron})`), repuesto])

// Cuando el nombre solo no dice qué es («Nacional», «De pastor») vale la categoría, pero
// únicamente si la categoría es una sola cosa. Una foto genérica por «Postres» o «Cocteles»
// pondría un pastel de chocolate donde va un arroz con leche.
const POR_CATEGORIA = [
  ['cerveza', /^cervezas?$/],
  ['tacos', /^tacos$/],
]

/**
 * Qué fotos le tocarían a un producto, en orden de preferencia, sin mirar cuáles existen.
 * (Va aparte para poder probarlo sin las fotos: node scripts/fotos.mjs).
 */
export function clavesDe(nombre, categoria = '') {
  const t = sinEntrada(norm(nombre))
  if (t) for (const [clave, re, repuesto] of REGLAS) if (re.test(t)) return repuesto ? [clave, repuesto] : [clave]
  const c = norm(categoria)
  for (const [clave, re] of POR_CATEGORIA) if (re.test(c)) return [clave]
  return []
}

/** La foto de un producto, o null. Solo en giros de comida. */
export function fotoDe(nombre, nicho, categoria = '') {
  if (nicho?.familia !== 'comida') return null
  for (const clave of clavesDe(nombre, categoria)) if (FOTO[clave]) return FOTO[clave]
  return null
}

/**
 * Las fotos de una lista de productos, todas o ninguna: si a más de la tercera parte no le
 * toca foto, la pantalla se queda con sus dibujos, para que no salga mitad y mitad.
 * Devuelve una función: foto(producto) → dirección o null.
 */
export function fotosPara(productos, nicho) {
  const lista = productos || []
  const por = new Map(lista.map((p) => [p.nombre, fotoDe(p.nombre, nicho, p.categoria)]))
  const con = [...por.values()].filter(Boolean).length
  if (!lista.length || con / lista.length < 0.67) return () => null
  return (p) => por.get(p?.nombre ?? p) || null
}

/** La foto del lugar (para la portada de la tienda o de la página), o null si ese giro no tiene. */
export function fotoLugar(nicho) {
  if (nicho?.familia !== 'comida') return null
  return FOTO[`lugar-${nicho.id}`] || null
}

/** La etiqueta <img> de una foto, lista para meterse en un recuadro que recorta. */
export const img = (url) => `<img src="${url}" alt="" loading="lazy" decoding="async" draggable="false" />`

/** Cuántas fotos hay y de quién son. */
export const CREDITOS = creditos
export const hayFotos = Object.keys(FOTO).length > 0
