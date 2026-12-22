import { store } from '../data/store.js'
import { archivos } from '../data/archivos.js'
import { sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { esc, plural, sinAcentos } from '../app/util.js'
import { zip } from '../app/zip.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { operacionDe, paraGuardar } from '../operacion/plantilla.js'
import { palabras } from '../operacion/palabras.js'
import { area, avisar, campo, GUARDAR } from './dialogos.js'
import { fotosDe, guardaFoto, pideFotos, tomarFoto, urlFoto } from './fotos.js'
import { faltaEnPropuesta } from './propuesta.js'
import { vigentes } from './servicios.js'
import { agregaA, dlgDominio } from './gastos.js'
import { mensaje } from './cobranza.js'
import { acuerdoDe, dlgAcuerdo, estadoAcuerdo } from './acuerdo.js'

// Lo que hace falta juntar de un negocio para construir lo suyo: su logotipo, sus colores, fotos, su
// carta, sus datos, su dominio y su correo. Cada cosa se marca sola en cuanto está, y lo que solo
// puede dar el cliente se le pide en un mensaje.

/** La marca de un negocio: { colores: [], horario, estilo }. Vive en `prospectos.datos.marca`. */
export const marcaDe = (p) => ({ colores: [], horario: '', estilo: '', ...(p?.datos?.marca || {}) })
const guardaMarca = (p, cambio) => {
  const f = store.uno('prospectos', p.id)
  return store.guardar('prospectos', { id: p.id, datos: { ...f.datos, marca: { ...marcaDe(f), ...cambio } } })
}

export const logoDe = (id) => fotosDe(id).filter((f) => f.tipo === 'logotipo').at(-1) || null

/** Lo que se junta, en orden. `pide`: cómo se le dice al cliente, si solo él lo tiene. */
export function materialDe(p, propuesta) {
  const n = nichoPorId(p.nicho)
  const L = palabras(n)
  const op = p.operacion || {}
  const marca = marcaDe(p)
  const fotos = fotosDe(p.id).filter((f) => f.tipo !== 'logotipo')
  const suyos = vigentes(p.id)
  const dominio = suyos.find((s) => s.tipo === 'dominio')
  const correo = suyos.find((s) => s.tipo === 'correo')
  const carta = op.carta?.length || 0
  const lista = L.Carta.toLowerCase()
  return [
    { id: 'logo', t: 'Su logotipo', ico: 'camara', listo: !!logoDe(p.id), d: logoDe(p.id) ? 'Guardado' : 'En el archivo que tenga, o una foto derecha', b: 'Subirlo', ya: 'Cambiar', pide: 'Su logotipo, en el archivo que tenga' },
    { id: 'colores', t: 'Sus colores', ico: 'lapiz', listo: marca.colores.length > 0, d: marca.colores.length ? '' : 'Salen de su logotipo, tú los confirmas', colores: marca.colores, b: 'Elegirlos', ya: 'Cambiar' },
    { id: 'fotos', t: 'Fotos del lugar y de lo que vende', ico: 'local', listo: fotos.length >= 3, d: fotos.length ? `Hay ${plural(fotos.length, 'foto', 'fotos')}${fotos.length < 3 ? ', con tres se arma bien' : ''}` : 'Con tres basta para que se sienta suyo', b: 'Agregar', ya: 'Agregar', pide: `Fotos de su local y de ${n?.familia === 'comida' ? 'sus platillos' : 'lo que ofrece'}` },
    { id: 'carta', t: L.comida ? 'Su menú con precios' : `Sus ${lista} con precios`, ico: 'recibo', listo: carta > 0, d: carta ? `${plural(carta, L.cosa, `${L.cosa}s`)} con precio` : 'Se pega de una lista y se acomoda solo', b: 'Cargarlo', ya: 'Revisar', pide: L.comida ? 'Su menú con precios, aunque sea en fotos' : `Su lista de ${lista} con precios, aunque sea en fotos` },
    ...(L.comida ? [{ id: 'mesas', t: 'Sus mesas y su gente', ico: 'persona', listo: !!(op.mesas?.length && op.equipo?.length), d: op.mesas?.length ? `${plural(op.mesas.length, 'mesa', 'mesas')} y ${plural(op.equipo?.length || 0, 'persona', 'personas')}` : 'Cuántas mesas son y quién atiende', b: 'Ponerlas', ya: 'Revisar', pide: 'Cuántas mesas tiene y los nombres de su equipo' }] : []),
    { id: 'datos', t: 'Dirección y horario', ico: 'pin', listo: !!(p.direccion && marca.horario), d: p.direccion && marca.horario ? marca.horario : 'Van en su página y en el pie de sus tickets', b: 'Anotarlos', ya: 'Editar', pide: 'Su dirección, su horario y sus redes' },
    { id: 'propuesta', t: 'Qué incluye y cuánto cuesta', ico: 'propuesta', listo: !faltaEnPropuesta(propuesta), d: faltaEnPropuesta(propuesta) || 'La propuesta está completa', b: 'Escribirlo', ya: 'Editar', luego: true },
    { id: 'acuerdo', t: 'Su acuerdo', ico: 'recibo', listo: !!acuerdoDe(p).aceptado, d: estadoAcuerdo(p), b: acuerdoDe(p).mandado ? 'Verlo' : 'Mandarlo', ya: 'Verlo', luego: true },
    { id: 'dominio', t: 'Su dominio', ico: 'dominio', listo: !!dominio, d: dominio?.nombre || 'Se compra cuando diga que sí', b: 'Anotarlo', ya: 'Editar', luego: true },
    { id: 'correo', t: 'Su correo', ico: 'correo', listo: !!correo, d: correo ? correo.nombre : 'Algo como hola@sunegocio.com, si lo quiere', b: 'Anotarlo', ya: 'Agregar', luego: true },
  ]
}

export const HAZ = {
  logo: subeLogo,
  colores: dlgColores,
  fotos: (p) => tomarFoto(p.id),
  carta: (p) => ir(`/crm/prospecto/${p.id}/operacion?t=carta`),
  mesas: (p) => ir(`/crm/prospecto/${p.id}/operacion?t=mesas`),
  datos: dlgDatos,
  acuerdo: (p) => dlgAcuerdo(p),
  dominio: (p) => dlgDominio(p, vigentes(p.id).find((s) => s.tipo === 'dominio') || null),
  correo: (p) => agregaA(p),
}

/** «Pedírselo»: un mensaje con la lista de lo que solo el cliente puede dar. */
export function pedirMaterial(p, faltan) {
  const lista = faltan.map((x, i) => `${i + 1}. ${x.pide}`).join('\n')
  return avisar({ prospecto: p, tipo: 'material', texto: mensaje('material', { prospecto: p, faltan: lista }) })
}

// ───────────────────────── Logotipo y colores ─────────────────────────

async function subeLogo(p) {
  const [a] = await pideFotos()
  if (!a) return
  try {
    const f = await logoLimpio(a)
    await guardaFoto(p.id, f, { tipo: 'logotipo', nota: a.name })
    store.anotar(p.id, 'foto', 'Se guardó su logotipo.', null, sesion.nombre)
    if (!marcaDe(store.uno('prospectos', p.id)).colores.length) guardaMarca(p, { colores: await coloresDe(f.blob) })
    aviso('Logotipo guardado, revisa si sus colores salieron bien.', { tipo: 'ok' })
  } catch {
    aviso('No se pudo leer ese archivo, prueba con una imagen.', { tipo: 'mal' })
  }
}

/** El logo se guarda con su transparencia: sobre blanco no serviría para nada. */
async function logoLimpio(archivo, lado = 1200) {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    // un SVG sin medidas propias se dibuja al tamaño máximo
    const w = img.naturalWidth || lado
    const h = img.naturalHeight || lado
    const k = /svg/.test(archivo.type) ? lado / Math.max(w, h) : Math.min(1, lado / Math.max(w, h))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(w * k))
    c.height = Math.max(1, Math.round(h * k))
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
    return { blob, ancho: c.width, alto: c.height, ext: 'png' }
  } finally {
    URL.revokeObjectURL(url)
  }
}

const hex = (r, g, b) => `#${[r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`

/** Los colores que más pesan en una imagen, sin contar blancos, negros ni grises. Hasta tres. */
export async function coloresDe(blob) {
  const img = await createImageBitmap(blob)
  const c = document.createElement('canvas')
  const k = 72 / Math.max(img.width, img.height)
  c.width = Math.max(1, Math.round(img.width * k))
  c.height = Math.max(1, Math.round(img.height * k))
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(img, 0, 0, c.width, c.height)
  const d = x.getImageData(0, 0, c.width, c.height).data
  const grupos = new Map()
  let neutro = [0, 0, 0, 0]
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 160) continue
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]]
    const alto = Math.max(r, g, b)
    const bajo = Math.min(r, g, b)
    if (alto - bajo < 34) {
      if (alto < 200) neutro = [neutro[0] + r, neutro[1] + g, neutro[2] + b, neutro[3] + 1]
      continue
    }
    const tono = (((alto === r ? (g - b) / (alto - bajo) : alto === g ? 2 + (b - r) / (alto - bajo) : 4 + (r - g) / (alto - bajo)) + 6) % 6) * 2
    const id = `${Math.round(tono)}-${alto > 150 ? 1 : 0}`
    const q = grupos.get(id) || [0, 0, 0, 0]
    grupos.set(id, [q[0] + r, q[1] + g, q[2] + b, q[3] + 1])
  }
  const todos = [...grupos.values()].sort((a, b) => b[3] - a[3])
  const total = todos.reduce((s, q) => s + q[3], 0) + neutro[3]
  const L = todos.filter((q) => q[3] > total * 0.06).slice(0, 3)
  if (L.length < 3 && neutro[3] > total * 0.1) L.push(neutro)
  return L.map((q) => hex(q[0] / q[3], q[1] / q[3], q[2] / q[3]))
}

async function dlgColores(p) {
  const marca = marcaDe(p)
  const logo = logoDe(p.id)
  const url = logo && (await urlFoto(logo))
  const propone = marca.colores.length ? marca.colores : url ? await fetch(url).then((r) => r.blob()).then(coloresDe).catch(() => []) : []
  const c = [0, 1, 2].map((i) => propone[i] || '')
  const uno = (i, t) => `<label class="mat-color"><input type="color" name="c${i}" value="${c[i] || '#1f1f1f'}" /><span>${t}</span></label>`
  const r = await dialogo({
    titulo: 'Sus colores',
    ancho: 520,
    html: `${url ? `<img class="mat-logo" src="${url}" alt="Su logotipo" />` : '<p class="dlg-texto">Con su logotipo guardado, los colores saldrían solos.</p>'}
      <div class="mat-colores">${uno(0, 'El principal')}${uno(1, 'El que acompaña')}${uno(2, 'Para textos')}</div>
      <div class="a-campos" style="margin-top:16px">${area('Cómo es su lugar', 'estilo', marca.estilo, 3, 'Azulejo verde, madera, letreros pintados a mano…')}</div>`,
    acciones: GUARDAR,
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      guardaMarca(p, { colores: [f.c0, f.c1, f.c2], estilo: f.estilo })
      aviso('Guardado.', { tipo: 'ok' })
      return 'ok'
    },
  })
  return r
}

async function dlgDatos(p) {
  const marca = marcaDe(p)
  return dialogo({
    titulo: 'Dirección y horario',
    ancho: 520,
    html: `<div class="a-campos">${campo('Dirección', 'direccion', p.direccion)}${campo('Horario', 'horario', marca.horario, 'placeholder="Martes a domingo, de 1 a 10 de la noche"')}${campo('Redes o página', 'redes', p.redes, 'placeholder="@sunegocio"')}</div>`,
    acciones: GUARDAR,
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      store.guardar('prospectos', { id: p.id, direccion: f.direccion, redes: f.redes || null })
      guardaMarca(p, { horario: f.horario })
      aviso('Guardado.', { tipo: 'ok' })
      return 'ok'
    },
  })
}

// ───────────────────────── Lo que se lleva Claude ─────────────────────────

const NOMBRE = { fachada: 'fachada', menu: 'menu', logotipo: 'logotipo', local: 'por-dentro', otra: 'foto' }

/** Cada foto con un nombre que se entienda: logotipo.png, menu-1.jpg, menu-2.jpg… */
export function archivosDe(id) {
  const van = {}
  const L = fotosDe(id)
  return L.map((f) => {
    const n = NOMBRE[f.tipo] || 'foto'
    const solo = L.filter((x) => x.tipo === f.tipo).length === 1
    van[n] = (van[n] || 0) + 1
    return { f, nombre: `${n}${solo ? '' : `-${van[n]}`}.${f.ruta.split('.').pop()}`, nota: f.nota }
  })
}

/** Los archivos con un enlace que dura una semana, para que Claude los baje solo. Vacío sin conexión. */
export async function enlacesDe(id) {
  const L = await Promise.all(archivosDe(id).map(async (x) => ({ ...x, url: await archivos.enlace('fotos', x.f.ruta, 7 * 864e2).catch(() => null) })))
  return L.filter((x) => x.url)
}

export const carpeta = (p) => sinAcentos(p.negocio).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'negocio'

/** Todo su material en un .zip: el encargo, sus datos y sus fotos ya con nombre. */
export async function bajaMaterial(p, texto) {
  const n = nichoPorId(p.nicho)
  const partes = [
    { nombre: 'encargo.md', datos: texto },
    { nombre: 'datos.json', datos: JSON.stringify({ negocio: p.negocio, giro: p.nicho_otro || n.nombre, marca: marcaDe(p), operacion: paraGuardar(operacionDe(p, n)), operacion_propia: !!p.operacion }, null, 2) },
  ]
  let faltan = 0
  for (const x of archivosDe(p.id)) {
    const u = await urlFoto(x.f)
    const b = u && (await fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null))
    if (b) partes.push({ nombre: `fotos/${x.nombre}`, datos: new Uint8Array(b) })
    else faltan++
  }
  const url = URL.createObjectURL(zip(partes))
  const a = Object.assign(document.createElement('a'), { href: url, download: `${carpeta(p)}.zip` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  aviso(faltan ? `Se descargó, pero ${plural(faltan, 'foto todavía no sube', 'fotos todavía no suben')} desde el otro teléfono.` : 'Su material se descargó.', { tipo: faltan ? '' : 'ok' })
}

// ───────────────────────── La lista ─────────────────────────

const renglon = (x) => `<li class="mat ${x.listo ? 'es-listo' : ''}" data-material="${x.id}">
  <span class="mat-ico" aria-hidden="true"></span>
  <span class="mat-tx"><b>${esc(x.t)}</b>${x.colores?.length ? `<span class="mat-muestras">${x.colores.map((c) => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</span>` : `<span>${esc(x.d)}</span>`}</span>
  <button type="button" class="a-btn a-btn--ch ${x.listo ? 'a-btn--fantasma' : ''}" data-consigue="${x.id}">${x.listo ? x.ya : x.b}</button>
</li>`

/** La tarjeta «Lo que hay que conseguir». */
export function tarjetaMaterial(L) {
  const ya = L.filter((x) => !x.luego)
  const luego = L.filter((x) => x.luego)
  const pide = L.filter((x) => x.pide && !x.listo)
  const van = L.filter((x) => x.listo).length
  return `<div class="a-tarjeta mat-t">
    <div class="a-entre"><h3 class="a-h3">Lo que hay que conseguir</h3><span class="a-item-s a-num">${van} de ${L.length}</span></div>
    <ul class="mats">${ya.map(renglon).join('')}</ul>
    ${pide.length ? `<button type="button" class="a-btn mat-pide" data-pide-material>Pedírselo por WhatsApp</button>` : ''}
    <p class="a-k" style="margin-top:20px">Para entregarlo</p>
    <ul class="mats">${luego.map(renglon).join('')}</ul>
  </div>`
}
