// El expediente de quien visita. Es uno solo: lo que se marca con «Me pasa» en los lugares, el nombre y el WhatsApp que se
// dejan en el ticket, y lo que se contesta en el diagnóstico. Vive en este aparato (servidor.js) y se manda en cuanto hay
// a dónde contestar.
import { guardaMio, manda, mio } from './servidor.js'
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

/** Ya se sabe cómo se llama el negocio (y, con eso, de qué es). */
export function seLlama(negocio, giro) {
  const d = mio() || nuevo()
  if (d.negocio !== negocio) d.negocio = negocio
  if (giro && giro !== 'general' && !d.giro) d.giro = giro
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
