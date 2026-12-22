import { dinero, fecha } from '../app/util.js'
import { RECIBO as T } from '../content/recibo.js'

// El recibo, dibujado. Es un solo dibujo para todo: lo que ve el cliente en su página
// (recibo/index.html), la vista previa del CRM y la imagen que se manda por WhatsApp. Se dibuja
// en un lienzo y no en HTML para que la imagen sea idéntica a lo que se vio.
//
// Las medidas están en unidades de papel: 360 de ancho, sin importar a qué tamaño se pinte.
//
//   r = { id, pagado, fecha, monto, concepto, metodo, cubre_hasta, recibio, negocio, contacto }

export const ANCHO = 360
const MARGEN = 28
const TINTA = '#101014'
const GRIS = '#77726a'
const PAPEL = '#f4f0e7'
const AZUL = '#216fff'
const DIENTE = 9 // el corte de arriba y de abajo, en zigzag

/** El folio sale del id del pago. No es un número de cuenta: así no dice cuántos recibos llevamos. */
export const folio = (id) => {
  const h = String(id || '').replace(/-/g, '').slice(0, 8).toUpperCase()
  return h ? `${h.slice(0, 4)}-${h.slice(4)}` : ''
}

const METODO = { stripe: 'Tarjeta', transferencia: 'Transferencia', efectivo: 'Efectivo' }

/** Los renglones del recibo. Lo que no se sabe no se inventa: no sale. */
export function renglones(r) {
  const quien = String(r.recibio || '').trim()
  return [
    [T.papel.negocio, r.negocio],
    [T.papel.fecha, fecha(r.fecha, 'completa')],
    [T.papel.metodo, METODO[r.metodo] || ''],
    [T.papel.cubre, r.cubre_hasta ? fecha(r.cubre_hasta, 'completa') : ''],
    [T.papel.recibio, /^stripe$/i.test(quien) ? '' : quien],
    [T.papel.folio, folio(r.id)],
  ].filter(([, v]) => v)
}

const letra = (ctx, px, peso, { angosta = false } = {}) => {
  ctx.font = `${peso} ${px}px Archivo, "Helvetica Neue", Arial, sans-serif`
  // donde el navegador no sabe angostar la letra, se queda normal: el ancho se mide igual
  if ('fontStretch' in ctx) ctx.fontStretch = angosta ? 'semi-condensed' : 'normal'
}

/** Parte un texto en renglones que quepan en `max`. */
function parte(ctx, texto, max) {
  const out = []
  let linea = ''
  for (const p of String(texto).split(/\s+/)) {
    const prueba = linea ? `${linea} ${p}` : p
    if (linea && ctx.measureText(prueba).width > max) {
      out.push(linea)
      linea = p
    } else linea = prueba
  }
  if (linea) out.push(linea)
  return out
}

/** Una línea hecha a mano: siempre igual para el mismo recibo. */
function trazo(ctx, x0, x1, y, semilla = 1) {
  ctx.beginPath()
  const n = 26
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const v = y + Math.sin(i * 1.9 + semilla * 7.3) * 0.55 + Math.sin(i * 0.63 + semilla * 3.1) * 0.7
    i ? ctx.lineTo(x, v) : ctx.moveTo(x, v)
  }
  ctx.stroke()
}

/** Acomoda todo sin pintar nada: { alto, y del monto, renglones ya partidos… }. */
export function mide(ctx, r) {
  const util = ANCHO - MARGEN * 2
  const texto = r.texto || dinero(r.monto || 0)
  let cuerpo = 74
  letra(ctx, cuerpo, 750, { angosta: true })
  const w = ctx.measureText(texto).width
  if (w > util) cuerpo = Math.floor((cuerpo * util) / w)
  let y = 62 + cuerpo * 0.92
  const m = { texto, cuerpo, yMonto: y }
  letra(ctx, 17, 600)
  m.concepto = parte(ctx, r.concepto || T.papel.pago, util * 0.72).slice(0, 2)
  m.yConcepto = y + 33
  y = m.yConcepto + (m.concepto.length - 1) * 21 + 31
  m.yLinea = y
  y += 33
  letra(ctx, 15, 600)
  m.filas = renglones(r).map(([k, v]) => {
    const partes = parte(ctx, v, util - 116)
    const fila = { k, partes, y }
    y += 21 * partes.length + 11
    return fila
  })
  m.yLinea2 = y - 8
  y += 21
  m.yNota = y
  m.alto = Math.round(y + 34)
  return m
}

/** El contorno del papel, con sus dos cortes en zigzag. */
function contorno(ctx, alto) {
  const n = 30
  const p = ANCHO / n
  ctx.beginPath()
  ctx.moveTo(0, DIENTE)
  for (let i = 0; i < n; i++) (ctx.lineTo((i + 0.5) * p, 0), ctx.lineTo((i + 1) * p, DIENTE * 0.72))
  ctx.lineTo(ANCHO, alto - DIENTE)
  for (let i = n; i > 0; i--) (ctx.lineTo((i - 0.5) * p, alto), ctx.lineTo((i - 1) * p, alto - DIENTE * 0.72))
  ctx.closePath()
}

/** Dónde pega el sello, en unidades de papel. */
export const sitioSello = (m) => ({ x: ANCHO - MARGEN - 40, y: m.yLinea - 31 })

/** El sello: un aro de tinta azul, dado con ganas y tantito chueco. */
export function sello(ctx, x, y, { cuando = '' } = {}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.2)
  ctx.globalAlpha *= 0.92
  ctx.strokeStyle = ctx.fillStyle = AZUL
  ctx.lineWidth = 3.4
  ctx.beginPath()
  ctx.arc(0, 0, 46, 0, 7)
  ctx.stroke()
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, 0, 39.5, 0, 7)
  ctx.stroke()
  ctx.textAlign = 'center'
  letra(ctx, 20, 800, { angosta: true })
  ctx.fillText(T.papel.pagado, 0, 6.5)
  letra(ctx, 9.5, 650)
  ctx.fillText(cuando, 0, 21.5)
  ctx.beginPath()
  ctx.arc(0, -21, 3.6, 0, 7)
  ctx.fill()
  // la tinta no agarra pareja: unas motas de papel, siempre en el mismo lugar
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-out'
  let s = 7
  const azar = () => ((s = (s * 16807) % 2147483647), s / 2147483647)
  for (let i = 0; i < 90; i++) {
    const a = azar() * 6.283
    const d = 20 + azar() * 29
    ctx.beginPath()
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 0.25 + azar() * 0.75, 0, 7)
    ctx.fill()
  }
  ctx.restore()
}

/** Un sello suelto, en su propio lienzo: la página lo hace caer sobre el papel. */
export function lienzoSello(r, escala) {
  const c = document.createElement('canvas')
  c.width = c.height = Math.ceil(104 * escala)
  const x = c.getContext('2d')
  x.scale(escala, escala)
  sello(x, 52, 52, { cuando: fecha(r.fecha, 'corta') })
  return c
}

/** Pinta el recibo en `ctx`, ya escalado a unidades de papel. Devuelve sus medidas. */
export function pinta(ctx, r, { conSello = !!r.pagado } = {}) {
  const m = mide(ctx, r)
  ctx.save()
  contorno(ctx, m.alto)
  ctx.fillStyle = PAPEL
  ctx.fill()
  ctx.clip()

  // la marca, y qué papel es
  ctx.strokeStyle = TINTA
  ctx.lineWidth = 2.7
  ctx.beginPath()
  ctx.arc(MARGEN + 11, 40, 11, 0, 7)
  ctx.stroke()
  ctx.fillStyle = AZUL
  ctx.beginPath()
  ctx.arc(MARGEN + 11, 40, 4.3, 0, 7)
  ctx.fill()
  ctx.fillStyle = TINTA
  letra(ctx, 18, 700, { angosta: true })
  ctx.textAlign = 'left'
  ctx.fillText('Soma', MARGEN + 31, 46.4)
  ctx.textAlign = 'right'
  ctx.fillStyle = GRIS
  letra(ctx, 14, 500)
  ctx.fillText(T.papel.titulo, ANCHO - MARGEN, 45)

  // cuánto y de qué
  ctx.textAlign = 'left'
  ctx.fillStyle = TINTA
  letra(ctx, m.cuerpo, 750, { angosta: true })
  ctx.fillText(m.texto, MARGEN - m.cuerpo * 0.045, m.yMonto)
  letra(ctx, 17, 600)
  m.concepto.forEach((t, i) => ctx.fillText(t, MARGEN, m.yConcepto + i * 21))

  ctx.strokeStyle = 'rgb(16 16 20 / 0.34)'
  ctx.lineWidth = 1.2
  trazo(ctx, MARGEN, ANCHO - MARGEN, m.yLinea, 1)
  for (const f of m.filas) {
    ctx.textAlign = 'left'
    ctx.fillStyle = GRIS
    letra(ctx, 14, 500)
    ctx.fillText(f.k, MARGEN, f.y)
    ctx.textAlign = 'right'
    ctx.fillStyle = TINTA
    letra(ctx, 15, 600)
    f.partes.forEach((t, i) => ctx.fillText(t, ANCHO - MARGEN, f.y + i * 21))
  }
  trazo(ctx, MARGEN, ANCHO - MARGEN, m.yLinea2, 2)
  ctx.textAlign = 'left'
  ctx.fillStyle = GRIS
  letra(ctx, 12, 500)
  ctx.fillText(T.papel.nota, MARGEN, m.yNota)
  ctx.restore()

  if (conSello) {
    const escala = ctx.getTransform().a
    const s = lienzoSello(r, escala)
    const p = sitioSello(m)
    ctx.save()
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(s, p.x - 52, p.y - 52, 104, 104)
    ctx.restore()
  }
  return m
}

/** La letra tiene que estar cargada antes de pintar: en un lienzo no se corrige sola después. */
export const letrasListas = () =>
  Promise.all(['500 14px Archivo', '600 15px Archivo', '750 74px Archivo', '800 22px Archivo'].map((f) => document.fonts?.load(f).catch(() => {})))

/** El papel solo, en un lienzo de `ancho` puntos de pantalla. */
export async function lienzo(r, ancho = ANCHO, opciones) {
  await letrasListas()
  const c = document.createElement('canvas')
  const x = c.getContext('2d')
  const k = ancho / ANCHO
  const { alto } = mide(x, r)
  c.width = Math.round(ANCHO * k)
  c.height = Math.round(alto * k)
  x.scale(k, k)
  const m = pinta(x, r, opciones)
  return { c, m }
}

/** La imagen para mandar: el papel sobre negro, 1080 de ancho. */
export async function imagen(r) {
  const { c: papel } = await lienzo(r, 872)
  const c = document.createElement('canvas')
  const borde = 104
  c.width = 1080
  c.height = papel.height + borde * 2
  const x = c.getContext('2d')
  x.fillStyle = '#0b0b0f'
  x.fillRect(0, 0, c.width, c.height)
  x.shadowColor = 'rgb(0 0 0 / 0.6)'
  x.shadowBlur = 46
  x.shadowOffsetY = 18
  x.drawImage(papel, borde, borde)
  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}

/** Cómo se llama el archivo: «Recibo La Casona 7K3F-91QD.png». */
export const nombreArchivo = (r) => `${T.papel.archivo} ${String(r.negocio || 'Soma').replace(/[\\/:*?"<>|]+/g, ' ').trim()} ${folio(r.id)}.png`
