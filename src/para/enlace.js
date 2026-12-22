// El enlace de la página del dueño (para/index.html). Todo lo que la página dice viaja en el propio
// enlace, después del #. Así abre al instante, sin cuentas y aunque el servidor esté dormido; y como
// lo que va después del # nunca sale del teléfono, esos datos no quedan guardados en ningún lado.
//
//   …/para/#La-Casona/Rosa/Dal.i-y-Alex/<código>          el problema viene en el código
//   …/para/#La-Casona/Rosa/Dal.i-y-Alex/<código>/<texto>  el problema lo escribió el equipo
//
// El código, letra por letra:
//   1        la versión del formato
//   2        el giro
//   3        el problema        (000 si lo escribió el equipo)
//   3        la solución        (000 si es a la medida)
//   1        en qué corre la solución: c celular, t tableta o computadora
//   1 + 3·n  cuántos problemas más marcó (0 a 3) y cuáles
//   1 o 6    la cita: n no hay, m por mensaje, o c + los minutos
//   1        la revisión, para notar un enlace cortado
//
// Los textos solo usan letras sin acento, números, guion y punto: con lo demás, WhatsApp corta el
// enlace a la mitad. Sin DOM: lo usan el CRM, la página y las pruebas.

const ACENTOS = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ñ: 'n', ü: 'w', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ñ: 'N', Ü: 'W' }
const LETRAS = Object.fromEntries(Object.entries(ACENTOS).map(([a, b]) => [b, a]))
const INICIO = Date.UTC(2025, 0, 1) / 6e4 // de aquí se cuentan los minutos de la cita

/** «Café Ñandú» → «Caf.e-.Nand.u». Un guion de verdad va doble; lo raro, .0 y su código. */
export const escribe = (texto, max = 40) =>
  String(texto ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, max)
    .trim()
    .replace(/[^A-Za-z0-9 ]/g, (c) => (c === '-' ? '--' : ACENTOS[c] ? '.' + ACENTOS[c] : '.0' + c.charCodeAt(0).toString(16).padStart(4, '0')))
    .replace(/ /g, '-')

export const lee = (codigo) =>
  String(codigo ?? '').replace(/--|-|\.0([0-9a-f]{4})|\.([A-Za-z])/g, (m, hex, letra) => (m === '--' ? '-' : m === '-' ? ' ' : hex ? String.fromCharCode(parseInt(hex, 16)) : LETRAS[letra] || ''))

/** Un id del contenido en `n` letras. Que no se repitan lo revisa validar.mjs. */
export function clave(id, n) {
  let h = 2166136261
  for (const c of 'soma ' + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15
  return ((h >>> 0) % 36 ** n).toString(36).padStart(n, '0')
}

// La hora de la cita va como la dice el reloj del negocio, no como un instante: «10 am» se lee
// «10 am» en cualquier teléfono, aunque traiga mal puesta la zona.
const minutos = (inicio) => {
  const d = new Date(inicio)
  return isNaN(d) ? null : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) / 6e4 - INICIO
}
const aFecha = (min) => {
  const d = new Date((min + INICIO) * 6e4)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes())
}

const revision = (s) => ([...s].reduce((a, c, i) => a + c.charCodeAt(0) * (i + 7), 0) % 36).toString(36)

/**
 * Arma lo que va después del #.
 * { negocio, contacto, quienes: 'Dalí y Alex', giro, problema, titulo, solucion, tableta, otros: [ids], cita: { inicio, por_mensaje } }
 * `titulo` solo se manda cuando el problema lo escribió el equipo: los del catálogo ya los sabe la página.
 */
export function arma({ negocio, contacto = '', quienes = '', giro, problema = null, titulo = '', solucion = null, tableta = false, otros = [], cita = null }) {
  const van = otros.slice(0, 3)
  const min = cita?.inicio && !cita.por_mensaje ? minutos(cita.inicio) : null
  const codigo =
    '1' +
    clave(giro, 2) +
    (problema ? clave(problema, 3) : '000') +
    (solucion ? clave(solucion, 3) : '000') +
    (tableta ? 't' : 'c') +
    van.length +
    van.map((id) => clave(id, 3)).join('') +
    (min != null && min >= 0 ? 'c' + min.toString(36).padStart(5, '0') : cita?.por_mensaje ? 'm' : 'n')
  return [escribe(negocio), escribe((contacto || '').trim().split(/\s+/)[0], 24), escribe(quienes, 60), codigo + revision(codigo), ...(problema ? [] : [escribe(titulo, 90)])].join('/')
}

/** Lo contrario. Devuelve null si el enlace llegó cortado o no es de aquí. */
export function desarma(texto) {
  let limpio = String(texto || '').replace(/^#/, '')
  try {
    limpio = decodeURIComponent(limpio)
  } catch {}
  const [negocio, contacto, quienes, codigo = '', titulo = ''] = limpio.split('/')
  const m = /^1([0-9a-z]{2})([0-9a-z]{3})([0-9a-z]{3})([ct])([0-3])(.*)$/.exec(codigo.slice(0, -1))
  if (!negocio || !m || revision(codigo.slice(0, -1)) !== codigo.slice(-1)) return null
  const n = +m[5] * 3
  const resto = m[6].slice(n)
  if (!/^(n|m|c[0-9a-z]{5})$/.test(resto)) return null
  return {
    negocio: lee(negocio),
    contacto: lee(contacto),
    quienes: lee(quienes),
    giro: m[1],
    problema: m[2] === '000' ? null : m[2],
    solucion: m[3] === '000' ? null : m[3],
    tableta: m[4] === 't',
    otros: m[6].slice(0, n).match(/.{3}/g) || [],
    cita: resto[0] === 'c' ? { inicio: aFecha(parseInt(resto.slice(1), 36)), por_mensaje: false } : resto[0] === 'm' ? { inicio: null, por_mensaje: true } : null,
    titulo: lee(titulo),
  }
}
