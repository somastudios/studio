import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { dia, deDia, sumaDias, sumaMeses, diasPara, fecha, dinero, plantilla, telBonito } from '../app/util.js'
import { AJUSTES_BASE, MODALIDADES } from '../data/esquema.js'
import { PUBLICO } from '../config.js'
import { MESES, precioPlazo } from '../app/precios.js'

// Las reglas de membresías y cobros, en un solo lugar. El servidor aplica las mismas
// cuando un pago entra por Stripe (supabase/functions/stripe-webhook).

export const nombreModalidad = (id) => MODALIDADES.find((m) => m.id === id)?.nombre || '—'

/** Qué está pagando: su plan o, si ya compró su sistema, otro año de dominio, hospedaje y soporte. */
export const yaEsSuyo = (m) => m?.modalidad === 'contado' && m.estado === 'liquidada'
export const queVaAPagar = (m) => (yaEsSuyo(m) ? 'Renovación anual' : nombreModalidad(m.modalidad))

/** Estado real de una membresía hoy: { id, texto, chip, dias }. */
export function estadoMembresia(m) {
  const aviso = Number(store.ajuste('dias_aviso')) || 7
  if (!m) return { id: 'ninguna', texto: 'Sin membresía', chip: 'mudo' }
  if (m.estado === 'cancelada') return { id: 'cancelada', texto: 'Cancelada', chip: 'mudo' }
  if (m.estado === 'pausada') return { id: 'pausada', texto: 'En pausa', chip: 'mudo' }
  if (m.modalidad === 'contado') {
    if (m.estado !== 'liquidada') return { id: 'por_cobrar', texto: 'Pago único pendiente', chip: 'alerta' }
    // el sistema es suyo, pero el dominio, el hospedaje y el soporte se pagan cada año
    const d = m.vence ? diasPara(m.vence) : null
    if (d === null || d > 30) return { id: 'liquidada', texto: 'Pagado, es suyo', chip: 'ok' }
    return { id: 'por_renovar', texto: d < 0 ? `Su año terminó ${rel(d)}` : d === 0 ? 'Su año termina hoy' : `Su año termina en ${d} ${d === 1 ? 'día' : 'días'}`, chip: d < 0 ? 'mal' : 'alerta', dias: d }
  }
  if (!m.vence) return { id: 'sin_fecha', texto: 'Sin fecha de vencimiento', chip: 'alerta' }
  const d = diasPara(m.vence)
  if (m.modalidad === 'prueba')
    return d < 0
      ? { id: 'prueba_vencida', texto: `La prueba terminó ${rel(d)}`, chip: 'mal', dias: d }
      : { id: 'prueba', texto: d === 0 ? 'La prueba termina hoy' : d === 1 ? 'La prueba termina mañana' : `En prueba, ${d} días más`, chip: 'azul', dias: d }
  // recién activada vence el mismo día en que empieza: lo que falta es su primer pago, no renovar
  if (m.inicio && m.vence <= m.inicio) return { id: 'por_cobrar', texto: 'Falta su primer pago', chip: 'alerta', dias: d }
  if (d < 0) return { id: 'vencida', texto: `Venció ${rel(d)}`, chip: 'mal', dias: d }
  if (d <= aviso) return { id: 'por_vencer', texto: d === 0 ? 'Vence hoy' : `Vence en ${d} ${d === 1 ? 'día' : 'días'}`, chip: 'alerta', dias: d }
  return { id: 'al_corriente', texto: 'Al corriente', chip: 'ok', dias: d }
}
const rel = (d) => (d === -1 ? 'ayer' : `hace ${-d} días`)

/** ¿Se le acaba la prueba? Desde dos días antes hay que preguntarle si se queda. */
export const porDecidir = (m) => {
  const e = estadoMembresia(m)
  return e.id === 'prueba_vencida' || (e.id === 'prueba' && e.dias <= 2)
}

/** ¿Hay que cobrarle, avisarle o preguntarle? */
export const requiereAtencion = (m) => porDecidir(m) || ['por_vencer', 'vencida', 'por_cobrar', 'por_renovar', 'sin_fecha'].includes(estadoMembresia(m).id)

/** Lo que le toca pagar: su periodo, su compra o, si ya es suyo, otro año de dominio, hospedaje y soporte. */
export const debePagar = (m) => (yaEsSuyo(m) ? reglasCompra().renovacion : Number(m.monto) || 0)

/** Hasta cuándo queda cubierta una membresía si paga hoy. */
export function siguienteVencimiento(m, desde = dia()) {
  const n = yaEsSuyo(m) ? 12 : MESES[m.modalidad]
  if (!n) return null
  const base = m.vence && m.vence > desde ? m.vence : desde
  return dia(sumaMeses(base, n))
}

export function montoModalidad(p, modalidad) {
  if (modalidad === 'contado') return Number(p?.precio_contado) || 0
  if (modalidad === 'prueba') return 0
  return precioPlazo(p, MESES[modalidad] || 1).total
}

/**
 * Registra un pago. Si queda confirmado y pertenece a una membresía, la extiende.
 * Devuelve el pago guardado.
 */
export function registrarPago({ membresia, prospecto_id, monto, metodo, fecha: f = dia(), referencia = null, notas = null, concepto = null, estado = 'confirmado' }) {
  let cubre = null
  const que = membresia ? queVaAPagar(membresia) : 'Pago'
  if (membresia && estado === 'confirmado') cubre = aplicarPago(membresia, f)
  const pago = store.guardar('pagos', {
    prospecto_id: prospecto_id || membresia?.prospecto_id || null,
    membresia_id: membresia?.id || null,
    concepto: concepto || que,
    monto: Number(monto) || 0,
    moneda: 'MXN',
    metodo,
    estado,
    fecha: f,
    referencia,
    notas,
    cubre_hasta: cubre,
    registrado_por: sesion.nombre || null,
  })
  if (estado === 'confirmado') store.anotar(pago.prospecto_id, 'pago', `Pago registrado: ${dinero(pago.monto)} por ${metodo}.`, { pago_id: pago.id }, sesion.nombre)
  return pago
}

/** Marca como pagado un cobro que estaba pendiente (por ejemplo, un enlace de tarjeta). */
export function confirmarPago(pago, extra = {}) {
  const m = pago.membresia_id ? store.uno('membresias', pago.membresia_id) : null
  const cubre = m ? aplicarPago(m, extra.fecha || dia()) : null
  store.anotar(pago.prospecto_id, 'pago', `Pago confirmado: ${dinero(pago.monto)}.`, { pago_id: pago.id }, sesion.nombre)
  return store.guardar('pagos', { id: pago.id, estado: 'confirmado', fecha: extra.fecha || dia(), cubre_hasta: cubre, ...extra })
}

function aplicarPago(m, f) {
  if (m.modalidad === 'contado' && !yaEsSuyo(m)) {
    // al pagarlo ya es suyo, y desde ese día cuenta su año de dominio, hospedaje y soporte
    const { meses } = reglasCompra()
    store.guardar('membresias', { id: m.id, estado: 'liquidada', vence: m.vence || (meses ? dia(sumaMeses(f, meses)) : null) })
    return null
  }
  const vence = siguienteVencimiento(m, f)
  if (vence) store.guardar('membresias', { id: m.id, vence, estado: m.modalidad === 'contado' ? 'liquidada' : 'activa' })
  return vence
}

/** Crea la membresía que corresponde a lo que el cliente decidió en la segunda visita. */
export function activarMembresia({ prospecto, propuesta, modalidad, sistema_id = null }) {
  const hoy = dia()
  const m = store.guardar('membresias', {
    prospecto_id: prospecto.id,
    propuesta_id: propuesta?.id || null,
    sistema_id,
    modalidad,
    monto: montoModalidad(propuesta, modalidad),
    moneda: 'MXN',
    inicio: hoy,
    // Hasta el primer pago, vence hoy: así aparece de inmediato en "por cobrar".
    vence: modalidad === 'contado' ? null : modalidad === 'prueba' ? dia(sumaDias(hoy, Number(propuesta?.prueba_dias) || 7)) : hoy,
    estado: modalidad === 'prueba' ? 'prueba' : 'activa',
    auto: false,
  })
  store.guardar('prospectos', { id: prospecto.id, etapa: 'cliente' })
  store.anotar(prospecto.id, 'membresia', `Se activó: ${nombreModalidad(modalidad)}${m.monto ? `, ${dinero(m.monto)}` : ''}.`, { membresia_id: m.id }, sesion.nombre)
  return m
}

/**
 * Terminó su prueba y se queda: la misma membresía pasa al plan que eligió y falta su primer pago.
 * Así su sistema, su entrega y su historial siguen siendo los mismos.
 */
export function quedarse(m, propuesta, modalidad) {
  const hoy = dia()
  const g = store.guardar('membresias', {
    id: m.id,
    propuesta_id: propuesta?.id || m.propuesta_id || null,
    modalidad,
    monto: montoModalidad(propuesta, modalidad),
    inicio: hoy,
    vence: modalidad === 'contado' ? null : hoy,
    estado: 'activa',
  })
  store.anotar(m.prospecto_id, 'membresia', `Terminó su prueba y se queda: ${nombreModalidad(modalidad)}${g.monto ? `, ${dinero(g.monto)}` : ''}.`, { membresia_id: m.id }, sesion.nombre)
  return g
}

// ───────────────────────── Hacerlo suyo ─────────────────────────
// Quien paga membresía puede comprar el sistema cuando quiera. Parte de lo que lleva pagado se
// le toma a cuenta, con un tope, y la compra incluye unos meses de hospedaje y soporte. Los
// tres números se cambian en Ajustes, en «Reglas de cobro».

export function reglasCompra() {
  const r = store.ajuste('compra') || {}
  const num = (v, base) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : base)
  return { abono: num(r.abono, 50), tope: num(r.tope, 40), meses: num(r.meses, 12), renovacion: num(r.renovacion, 0) }
}

/** La cuenta de una compra: { contado, pagado, abono, total, topado, reglas }. */
export function calculaCompra(contado, pagado, reglas = reglasCompra()) {
  const c = Math.max(0, Number(contado) || 0)
  const p = Math.max(0, Number(pagado) || 0)
  const porPagos = Math.round((p * reglas.abono) / 100)
  const tope = Math.round((c * reglas.tope) / 100)
  const abono = Math.min(porPagos, tope)
  return { contado: c, pagado: p, abono, total: Math.max(0, c - abono), topado: porPagos > tope, reglas }
}

/** Lo que este cliente lleva pagado, confirmado, en una membresía. */
export const pagadoEn = (m) => store.lista('pagos', (p) => p.membresia_id === m.id && p.estado === 'confirmado').reduce((s, p) => s + (Number(p.monto) || 0), 0)

/** ¿Se le puede ofrecer comprarlo? Solo a quien paga una membresía que sigue viva. */
export const puedeComprar = (m) => !!m && ['mensual', 'semestral', 'anual'].includes(m.modalidad) && !['cancelada'].includes(m.estado)

/** Lo que le costaría hoy hacer suyo el sistema de esta membresía. */
export function precioCompra(m, contado = null) {
  const propuesta = m.propuesta_id ? store.uno('propuestas', m.propuesta_id) : null
  return calculaCompra(contado ?? propuesta?.precio_contado, pagadoEn(m))
}

/**
 * Convierte la membresía en compra: queda como pago único por cobrar, por el precio ya con el
 * abono, y con el hospedaje y soporte incluidos hasta `vence`. Al registrar ese pago queda
 * «Pagado, es suyo». Devuelve la membresía guardada.
 */
export function hacerloSuyo(m, cuenta) {
  const hasta = dia(sumaMeses(dia(), cuenta.reglas.meses))
  const nota = `Compra con abono: precio de contado ${dinero(cuenta.contado)}, se tomaron a cuenta ${dinero(cuenta.abono)} de ${dinero(cuenta.pagado)} pagados en membresía (${nombreModalidad(m.modalidad)}). Hospedaje y soporte incluidos hasta el ${fecha(hasta, 'completa')}.`
  const g = store.guardar('membresias', { id: m.id, modalidad: 'contado', monto: cuenta.total, vence: hasta, estado: 'activa', auto: false, notas: [m.notas, nota].filter(Boolean).join('\n') })
  store.anotar(m.prospecto_id, 'membresia', `Decidió hacerlo suyo por ${dinero(cuenta.total)} (abono de ${dinero(cuenta.abono)}).`, { membresia_id: m.id }, sesion.nombre)
  return g
}

/** La dirección donde está publicada la app: de ahí salen los enlaces que se le mandan al cliente. */
export const base = () => (store.ajuste('url_publica') || PUBLICO).replace(/\/*$/, '/')

/** Los datos para que deposite, uno por renglón. Vacío mientras no se pongan en Ajustes. */
export function cuentaParaDepositar() {
  const b = store.ajuste('banco') || {}
  if (!b.clabe && !b.cuenta) return ''
  return [b.banco, b.titular && `A nombre de ${b.titular}`, b.clabe && `CLABE ${b.clabe}`, b.cuenta && `Cuenta o tarjeta ${b.cuenta}`].filter(Boolean).join('\n')
}

/** Mensaje listo para enviar, a partir de las plantillas de Ajustes. */
export function mensaje(tipo, { prospecto, membresia, pago, cita, enlace, demo, faltan } = {}) {
  const t = store.ajuste('plantillas')?.[tipo] ?? AJUSTES_BASE.plantillas[tipo] ?? ''
  return plantilla(t, {
    contacto: (prospecto?.contacto || '').split(' ')[0] || 'buen día',
    negocio: prospecto?.negocio || '',
    quien: sesion.nombre || 'el equipo',
    vence: membresia?.vence ? fecha(membresia.vence, 'larga') : '',
    monto: dinero(pago?.monto ?? (membresia ? debePagar(membresia) : 0)),
    fecha: cita?.inicio ? fecha(cita.inicio, 'larga') : '',
    hora: cita?.inicio ? fecha(cita.inicio, 'hora') : '',
    meses: reglasCompra().meses,
    // lo que gana con el pago: solo si de verdad cubre un periodo
    cobertura: pago?.cubre_hasta ? `Queda cubierto hasta el ${fecha(pago.cubre_hasta, 'completa')}. ` : '',
    cuenta: cuentaParaDepositar(),
    enlace: enlace || '',
    demo: demo || '',
    faltan: faltan || '',
  })
}

/** Los mensajes que cobran: con cualquiera de ellos ya se le avisó de ese pago. */
export const DE_COBRO = ['cobro', 'por_vencer', 'vencida', 'renovacion', 'transferencia']

/** El mensaje que le toca a una membresía. El primer pago y el pago único no «vencen», se cobran. */
export const tipoAviso = (m) => {
  const e = estadoMembresia(m).id
  if (m.modalidad === 'prueba') return 'prueba'
  return e === 'por_renovar' ? 'renovacion' : e === 'por_cobrar' || e === 'sin_fecha' ? 'cobro' : e === 'vencida' ? 'vencida' : 'por_vencer'
}

/** Resumen de cobranza para tableros. */
export function resumenCobranza() {
  const mes = dia().slice(0, 7)
  const pagos = store.lista('pagos', (p) => p.estado === 'confirmado')
  const membresias = store.lista('membresias')
  const con = (ids) => membresias.filter((m) => ids.includes(estadoMembresia(m).id))
  const suma = (l) => l.reduce((s, x) => s + (Number(x.monto) || 0), 0)
  return {
    cobradoMes: suma(pagos.filter((p) => (p.fecha || '').startsWith(mes))),
    porVencer: con(['por_vencer', 'por_renovar']),
    vencidas: con(['vencida', 'por_cobrar']),
    porDecidir: store.lista('membresias').filter(porDecidir),
    alCorriente: con(['al_corriente', 'liquidada']),
    enPrueba: con(['prueba']),
    mensualRecurrente: suma(con(['al_corriente', 'por_vencer']).map((m) => ({ monto: (Number(m.monto) || 0) / (MESES[m.modalidad] || 1) }))),
  }
}

export { telBonito, deDia, precioPlazo }
