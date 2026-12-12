// La plantilla de operación de un negocio: sus mesas, su equipo, su carta y sus reglas.
// Es una sola forma de datos (`operacion`). Se guarda en el prospecto, la leen las demos y
// con ella arranca después el sistema real del cliente. Aquí no hay pantalla: solo datos.
//
//   zonas       ['Salón', 'Terraza']
//   mesas       [{ id, nombre, x, y, sillas, forma, zona, mesero }]   x, y de 0 a 100 en el mapa
//   equipo      [{ nombre, rol }]            rol: mesero, cocina, barra, ayudante, caja, encargado
//   estaciones  [{ id, nombre, aLaVez }]     dónde se prepara y cuántos pedidos a la vez
//   carta       [{ nombre, precio, categoria, estacion, minutos, lleva, adorno }]
//               lleva: insumos sin los que no se puede preparar; adorno: los que pueden faltar
//   insumos     [{ nombre, unidad, hay, minimo }]
//   reglas      { alertaMesa, propina, terminal, cierre, fondo, reconocimientos }

export const ROLES = [
  { id: 'mesero', nombre: 'Mesero', plural: 'Meseros' },
  { id: 'cocina', nombre: 'Cocina', plural: 'Cocina' },
  { id: 'barra', nombre: 'Barra', plural: 'Barra' },
  { id: 'ayudante', nombre: 'Ayudante', plural: 'Ayudantes' },
  { id: 'caja', nombre: 'Caja', plural: 'Caja' },
  { id: 'encargado', nombre: 'Encargado', plural: 'Encargados' },
]

export const FORMAS = ['cuadrada', 'redonda', 'larga']

export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()

const PALABRAS_BARRA = ['bebida', 'coctel', 'cocteler', 'trago', 'cerveza', 'vino', 'licor', 'destilado', 'mezcal', 'tequila', 'cafe', 'refresco', 'jugo', 'agua', 'barra', 'shot', 'michelada']
const MINUTOS = [
  [['entrada', 'botana', 'antojito', 'sopa', 'ensalada'], 10],
  [['fuerte', 'principal', 'parrilla', 'corte', 'hamburguesa', 'pizza', 'pasta'], 20],
  [['postre', 'pan'], 6],
  [['coctel', 'cocteler', 'trago', 'michelada'], 5],
  [['bebida', 'cerveza', 'vino', 'refresco', 'agua', 'jugo', 'cafe', 'shot'], 3],
]

// por palabra completa, con su plural: «cervezas» sí, «aguachile» no
const tiene = (texto, claves) => claves.some((k) => new RegExp(`(^|[^a-z])${k}(s|es|ia|ias)?([^a-z]|$)`).test(texto))
const DE_COCINA = MINUTOS.slice(0, 3).flatMap(([claves]) => claves)

/**
 * En qué estación se prepara algo: lo que se sirve en vaso va a barra. Manda la categoría
 * («Cocteles», «Entradas»); el nombre solo decide cuando la categoría no dice nada. Se
 * compara por palabra completa: un aguachile no es agua.
 */
export function estacionDe(categoria, nombre = '') {
  const c = norm(categoria)
  if (tiene(c, PALABRAS_BARRA)) return 'barra'
  if (tiene(c, DE_COCINA)) return 'cocina'
  return tiene(norm(nombre), PALABRAS_BARRA) ? 'barra' : 'cocina'
}

/** Cuántos minutos lleva preparar algo, por su categoría. Es un punto de partida: se corrige. */
export function minutosDe(categoria, nombre = '') {
  const c = norm(categoria)
  const n = norm(nombre)
  for (const [claves, min] of MINUTOS) if (tiene(c, claves)) return min
  for (const [claves, min] of MINUTOS) if (tiene(n, claves)) return min
  return 10
}

/**
 * Acomoda `n` mesas solas en el mapa, numeradas, en filas parejas. Sirve para empezar: luego
 * cada una se arrastra a su lugar. `zonas` reparte: la última zona se queda con la cuarta parte.
 */
export function llenarMesas(n, zonas = ['Salón'], meseros = [], prefijo = '') {
  n = Math.max(0, Math.min(60, Math.round(n) || 0))
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.5)))
  const filas = Math.max(1, Math.ceil(n / cols))
  const enUltima = zonas.length > 1 ? Math.round(n / 4) : 0
  return Array.from({ length: n }, (_, i) => {
    const c = i % cols
    const f = Math.floor(i / cols)
    const zona = zonas.length > 1 && i >= n - enUltima ? zonas[zonas.length - 1] : zonas[0]
    return {
      id: `m${i + 1}`,
      nombre: `${prefijo}${i + 1}`,
      x: Math.round(((c + 0.5) / cols) * 84 + 8),
      y: Math.round(((f + 0.5) / filas) * 76 + 12),
      sillas: 4,
      forma: 'cuadrada',
      zona,
      mesero: meseros.length ? meseros[Math.floor((i / Math.max(1, n)) * meseros.length)] : '',
    }
  })
}

/**
 * Lee un menú pegado como texto. Un renglón por platillo con su precio al final
 * («Enchiladas suizas 165» o «Enchiladas suizas ... $165.00»). Un renglón sin precio es el
 * nombre de la categoría de los que siguen.
 */
export function leerCarta(texto) {
  const carta = []
  let categoria = 'Carta'
  for (const crudo of String(texto || '').split(/\r?\n/)) {
    const linea = crudo.replace(/\s+/g, ' ').trim()
    if (!linea) continue
    const m = linea.match(/^(.*?)[\s.·…\-–—:|]*\$?\s*(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:mxn|pesos)?\.?$/i)
    if (!m || !m[1].trim()) {
      categoria = linea.replace(/[:.\-–—]+$/, '').trim() || categoria
      categoria = categoria.charAt(0).toUpperCase() + categoria.slice(1).toLowerCase()
      continue
    }
    const nombre = m[1].replace(/[\s.·…\-–—:|]+$/, '').trim()
    const precio = Math.round(parseFloat(m[2].replace(',', '.')))
    carta.push({ nombre, precio, categoria, estacion: estacionDe(categoria, nombre), minutos: minutosDe(categoria, nombre), lleva: [], adorno: [] })
  }
  return carta
}

const MOTIVOS = ['No traía efectivo', 'Se quejó del servicio', 'La comida tardó', 'Hubo un problema en la mesa', 'Otro']

const REGLAS = {
  alertaMesa: 10,
  // sugerida: lo que se le propone al comensal. aporta: el porcentaje de su venta que cada
  // mesero pone al fondo común, que se reparte entre quienes no reciben propina directa.
  propina: { sugerida: 10, aporta: 5, fondo: { cocina: 50, barra: 30, ayudante: 20 }, motivos: MOTIVOS },
  terminal: 'encargado',
  cierre: [
    { tarea: 'Barrer y trapear el salón', rol: 'mesero' },
    { tarea: 'Subir sillas y limpiar mesas', rol: 'mesero' },
    { tarea: 'Rellenar salseros y servilleteros', rol: 'mesero' },
    { tarea: 'Limpiar planchas y campana', rol: 'cocina' },
    { tarea: 'Guardar y etiquetar lo que sobró', rol: 'cocina' },
    { tarea: 'Lavar y secar la cristalería', rol: 'barra' },
    { tarea: 'Contar botellas abiertas', rol: 'barra' },
    { tarea: 'Baños limpios y surtidos', rol: 'ayudante' },
    { tarea: 'Sacar la basura', rol: 'ayudante' },
  ],
  fondo: ['Limpiar a fondo los refrigeradores', 'Acomodar y limpiar la cava de vinos', 'Revisar caducidades del almacén', 'Limpiar la barra por dentro'],
  reconocimientos: { puntualidad: true, apoyo: true, venta: true },
}

/** Qué insumos lleva un platillo, adivinado por el nombre: «Arrachera a la parrilla» lleva arrachera. */
function llevaDe(nombre, insumos) {
  const n = norm(nombre)
  return insumos.filter((i) => norm(i.nombre).split(' ')[0].length >= 4 && n.includes(norm(i.nombre).split(' ')[0])).map((i) => i.nombre)
}

/** La plantilla de arranque de un giro, armada con los datos de muestra de ese giro. */
export function plantilla(nicho) {
  const m = nicho?.muestra || {}
  const comida = nicho?.familia === 'comida'
  const nombres = m.personal?.length ? m.personal : ['Lupita', 'Chuy', 'Mariana', 'Toño']
  const insumos = (m.insumos || []).map((i) => ({ ...i }))
  const rolesBase = comida ? ['mesero', 'mesero', 'cocina', 'barra'] : ['mesero', 'mesero', 'mesero', 'caja']
  const equipo = [...nombres.map((nombre, i) => ({ nombre, rol: rolesBase[i % rolesBase.length] })), ...(comida ? [{ nombre: 'Rosa', rol: 'ayudante' }] : []), { nombre: 'Don Memo', rol: 'encargado' }]
  const meseros = equipo.filter((p) => p.rol === 'mesero').map((p) => p.nombre)
  const zonas = comida ? ['Salón', 'Terraza'] : ['Piso']
  const base = m.productos?.length ? m.productos : (m.servicios || []).map((s) => ({ nombre: s.nombre, precio: s.precio, categoria: 'Servicios', minutos: s.minutos }))
  const carta = base.map((p) => ({
    nombre: p.nombre,
    precio: p.precio || 0,
    categoria: p.categoria || 'Carta',
    estacion: comida ? p.estacion || estacionDe(p.categoria, p.nombre) : 'cocina',
    minutos: p.minutos || minutosDe(p.categoria, p.nombre),
    lleva: p.lleva || llevaDe(p.nombre, insumos),
    adorno: p.adorno || [],
  }))
  return {
    v: 1,
    zonas,
    mesas: llenarMesas(8, zonas, meseros),
    equipo,
    estaciones: comida
      ? [
          { id: 'cocina', nombre: 'Cocina', aLaVez: 3 },
          { id: 'barra', nombre: 'Barra', aLaVez: 2 },
        ]
      : [{ id: 'cocina', nombre: 'Preparación', aLaVez: 2 }],
    carta,
    insumos,
    reglas: JSON.parse(JSON.stringify(REGLAS)),
  }
}

const esLista = (x) => Array.isArray(x) && x.length > 0

/**
 * La operación de un prospecto: lo que tenga guardado encima de la plantilla de su giro.
 * Cada parte se toma completa de lo guardado si existe; las reglas se mezclan una por una.
 */
export function operacionDe(prospecto, nicho) {
  const p = plantilla(nicho)
  const g = prospecto?.operacion
  if (!g || typeof g !== 'object') return { ...p, propia: false }
  const reglas = { ...p.reglas, ...(g.reglas || {}) }
  reglas.propina = { ...p.reglas.propina, ...(g.reglas?.propina || {}) }
  reglas.propina.fondo = { ...p.reglas.propina.fondo, ...(g.reglas?.propina?.fondo || {}) }
  reglas.reconocimientos = { ...p.reglas.reconocimientos, ...(g.reglas?.reconocimientos || {}) }
  const op = {
    v: 1,
    zonas: esLista(g.zonas) ? g.zonas : p.zonas,
    mesas: esLista(g.mesas) ? g.mesas : p.mesas,
    equipo: esLista(g.equipo) ? g.equipo : p.equipo,
    estaciones: esLista(g.estaciones) ? g.estaciones : p.estaciones,
    carta: esLista(g.carta) ? g.carta : p.carta,
    insumos: esLista(g.insumos) ? g.insumos : p.insumos,
    reglas,
    propia: true,
  }
  // un mesero que ya no está en el equipo no puede seguir siendo dueño de una mesa
  const hay = new Set(op.equipo.map((e) => e.nombre))
  op.mesas = op.mesas.map((x) => (x.mesero && !hay.has(x.mesero) ? { ...x, mesero: '' } : x))
  return op
}

/** Lo que se guarda: la operación sin la marca `propia`. */
export const paraGuardar = ({ propia, ...op }) => op

/** Los nombres del equipo con cierto rol, en el orden en que están. */
export const conRol = (op, rol) => op.equipo.filter((p) => p.rol === rol).map((p) => p.nombre)

/**
 * Los datos de muestra de una demo, tomados de la operación del negocio: su carta, su gente y
 * sus insumos. Lo que la operación no trae (clientes, servicios) se queda de la muestra.
 */
export function muestraDe(op, m) {
  const meseros = conRol(op, 'mesero')
  const otros = op.equipo.filter((p) => p.rol !== 'mesero' && p.rol !== 'encargado').map((p) => p.nombre)
  const personal = [...meseros, ...otros]
  return {
    ...m,
    productos: op.carta.length ? op.carta.map((c) => ({ nombre: c.nombre, precio: c.precio, categoria: c.categoria })) : m.productos,
    personal: personal.length >= 2 ? personal : m.personal,
    insumos: op.insumos.length ? op.insumos : m.insumos,
  }
}
