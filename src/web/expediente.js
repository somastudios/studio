// El expediente de quien visita. Es uno solo: lo que se marca con «Me pasa» en los lugares, el nombre y el WhatsApp que se
// dejan en el ticket, y lo que se contesta en el diagnóstico. Vive en este aparato (servidor.js) y se manda en cuanto hay
// a dónde contestar.
import { aparta, guardaMio, manda, mio } from './servidor.js'
import { DE_CERCA } from './textos.js'

export const nuevo = (negocio) => ({ id: crypto.randomUUID(), fecha: Date.now(), negocio: negocio || '', giro: '', giroOtro: '', respuestas: {}, propias: [], pesa: '', frecuencia: '', tel: '', contacto: '', matices: {}, extras: {}, pasa: [], puestas: {}, paso: 0, avance: 0, completo: false, v: 0, subido: 0, de: new URLSearchParams(location.search).get('de') || document.referrer.replace(/^https?:\/\//, '').split('/')[0] })

/** Las quejas de los lugares que ya dijo que le pasan. */
export const anotadas = () => DE_CERCA.filter((q) => mio()?.pasa?.includes(q.lugar))

/**
 * Pone cada queja donde le toca: en su pregunta del banco, si ese giro la tiene; si no, como algo que dijo con sus
 * palabras. Si el giro cambia, se vuelven a acomodar.
 */
export function acomoda(d) {
  d.respuestas ||= {}
  d.propias ||= []
  for (const { id, t } of Object.values(d.puestas || {})) id ? delete d.respuestas[id] : (d.propias = d.propias.filter((q) => q !== t))
  d.puestas = {}
  const giro = d.giro || 'general'
  for (const q of DE_CERCA) {
    if (!d.pasa?.includes(q.lugar)) continue
    const id = q.de[0] === giro ? q.de[1] : q.igual?.[giro]
    if (id) d.respuestas[id] = 'si'
    else d.propias.push(q.queja)
    d.puestas[q.lugar] = id ? { id } : { t: q.queja }
  }
  return d
}

/** Marca o quita una queja. Si ya se sabe a dónde contestar, se avisa de una vez. */
export function anota(lugar, si) {
  const d = mio() || nuevo(), l = new Set(d.pasa || [])
  si ? l.add(lugar) : l.delete(lugar)
  d.pasa = [...l]
  acomoda(d)
  guardaMio(d)
  if (d.tel) manda(titulos(d))
  return d.pasa.length
}

/** Lo que se lee en el CRM sin abrir el banco de preguntas. */
export const titulos = (d) => ((d.marcados = [...(d.marcados || []).filter((t) => !DE_CERCA.some((q) => q.queja === t)), ...DE_CERCA.filter((q) => d.pasa?.includes(q.lugar)).map((q) => q.queja)]), d)

/** ¿Es el mismo nombre, nada más con un dedazo corregido? */
function casi(a, b) {
  const l = (s) => s.normalize('NFD').replace(/[^\p{L}\d]/gu, '').toLowerCase(), x = l(a), y = l(b)
  if (x.startsWith(y) || y.startsWith(x)) return true
  let f = [...Array(y.length + 1).keys()]
  for (let i = 1; i <= x.length; i++) {
    const g = [i]
    for (let k = 1; k <= y.length; k++) g[k] = Math.min(f[k] + 1, g[k - 1] + 1, f[k - 1] + (x[i - 1] !== y[k - 1]))
    f = g
  }
  return f[y.length] <= 2
}
/** Un expediente es de un solo negocio. Si el de antes ya tiene a dónde contestar, el otro nombre abre uno nuevo. */
export function deOtro(d, negocio) {
  if (!d.negocio || !d.tel || casi(d.negocio, negocio)) return d
  aparta(d)
  return { ...nuevo(negocio), pasa: d.pasa || [] }
}

/** Ya se sabe cómo se llama el negocio (y, con eso, de qué es). */
export function seLlama(negocio, giro) {
  const antes = mio() || nuevo(), d = deOtro(antes, negocio), otro = d === antes && d.negocio && d.negocio !== negocio
  d.negocio = negocio
  // con otro nombre puede ser de otra cosa: lo que se contestó de la anterior ya no cuenta
  if (otro && d.giro && (giro === 'general' ? d.porNombre : giro !== d.giro)) Object.assign(d, { giro: '', respuestas: {}, matices: {}, propias: [], puestas: {}, pesa: '', vio: false, completo: false, paso: 0, marcados: [] })
  if (giro && giro !== 'general' && !d.giro) (d.giro = giro), (d.porNombre = true)
  acomoda(d)
  guardaMio(d)
  if (d.tel) manda(titulos(d))
  return d
}

/** Los diez números, escríbanse como se escriban. */
export const digitos = (s) => String(s).replace(/\D/g, '').replace(/^(52)?1?(?=\d{10}$)/, '')

/** Con el WhatsApp ya hay expediente: se manda. Resuelve en `true` cuando de veras llegó; `alTardar`, si a la primera no se pudo. */
export function dejaWhatsApp(tel, alTardar) {
  const d = mio() || nuevo()
  d.tel = tel
  acomoda(d)
  return manda(titulos(d), { alTardar })
}
