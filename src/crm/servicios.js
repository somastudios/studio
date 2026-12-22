import { store } from '../data/store.js'
import { dia, diasPara, sinAcentos, sumaMeses } from '../app/util.js'
import { MESES } from '../app/precios.js'

// Lo que Soma paga para que los sistemas de sus clientes sigan abiertos: dominios, hospedaje, base de
// datos y correos. Sin negocio, el gasto es de todos (un solo hospedaje, una sola base); con negocio,
// es de ese cliente. De aquí salen los avisos para renovar y lo que le queda a Soma con cada quien.

export const TIPOS = [
  { id: 'dominio', nombre: 'Dominio', ico: 'dominio', color: 'azul' },
  { id: 'hospedaje', nombre: 'Hospedaje', ico: 'servidor', color: 'verde' },
  { id: 'base', nombre: 'Base de datos', ico: 'base', color: 'amarillo' },
  { id: 'correo', nombre: 'Correo', ico: 'correo', color: 'azul' },
  { id: 'otro', nombre: 'Otro gasto', ico: 'recibo', color: 'tinta' },
]
export const tipoDe = (s) => TIPOS.find((t) => t.id === s.tipo) || TIPOS[4]

/** Cada cuántos meses se paga, y cómo se dice. */
export const CADA = [
  [1, 'Cada mes', 'al mes'],
  [12, 'Cada año', 'al año'],
  [24, 'Cada 2 años', 'cada 2 años'],
  [48, 'Cada 4 años', 'cada 4 años'],
]
export const cadaCuanto = (s) => CADA.find(([n]) => n === Number(s.cada))?.[2] || `cada ${s.cada} meses`

// Lo que cobra Hostinger en México, en pesos, al 22 de diciembre de 2026: el primer año y cada año
// después. Solo sirve para llenar el campo; lo que de verdad se pague se corrige ahí mismo.
export const DOMINIOS = { 'com.mx': [204, 613], com: [177, 330], mx: [572, 817], store: [21, 1123], online: [21, 735], shop: [21, 817] }
export const CORREO = 336

export const limpiaDominio = (t) =>
  String(t || '')
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[/?#].*$/, '')
export const esDominio = (d) => /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d)

/** [primer año, cada renovación] de ese dominio, o null si no se conoce su terminación. */
export function precioDominio(d) {
  const t = Object.keys(DOMINIOS)
    .filter((x) => d.endsWith(`.${x}`))
    .sort((a, b) => b.length - a.length)[0]
  return t ? DOMINIOS[t] : null
}

/** «Fonda Doña Lupe» → «fondadonalupe.com» */
export const sugiereDominio = (negocio) => {
  const n = sinAcentos(negocio).replace(/&/g, 'y').replace(/[^a-z0-9]/g, '')
  return n ? `${n.slice(0, 40)}.com` : ''
}

// ───────────────────────── Cuánto y cuándo ─────────────────────────

export const dolar = () => Number(store.ajuste('gastos')?.dolar) || 20
export const enPesos = (s) => (Number(s.costo) || 0) * (s.moneda === 'USD' ? dolar() : 1)
export const alMes = (s) => enPesos(s) / (Number(s.cada) || 12)

/** Cuándo toca la siguiente. Lo que se cobra solo avanza solo: nadie tiene que venir a marcarlo. */
export function proxima(s) {
  if (!s.vence || !s.auto) return s.vence || null
  let v = s.vence
  for (let i = 0; v < dia() && i < 240; i++) v = dia(sumaMeses(v, Number(s.cada) || 12))
  return v
}
/** Hasta cuándo queda si se renueva hoy. */
export const siRenueva = (s) => dia(sumaMeses(s.vence || dia(), Number(s.cada) || 12))

const orden = (a, b) => (proxima(a) || '9').localeCompare(proxima(b) || '9')
export const vigentes = (de) => store.lista('servicios', (s) => s.estado !== 'baja' && (de === undefined || (s.prospecto_id || null) === de)).sort(orden)
export const deSoma = () => vigentes(null)

/** A quién se le mantiene un sistema: paga membresía, está a prueba o lo compró y sigue en su año. */
export const mantenidos = () => new Set(store.lista('membresias', (m) => !['cancelada', 'pausada'].includes(m.estado)).map((m) => m.prospecto_id))

/** Fue cliente y ya no: lo suyo no conviene renovarlo. */
export const yaNoPaga = (s) => !!s.prospecto_id && !mantenidos().has(s.prospecto_id) && store.lista('membresias', { prospecto_id: s.prospecto_id }).length > 0

const suma = (l) => l.reduce((t, s) => t + alMes(s), 0)

/** Lo que cuesta al mes mantener a un cliente: lo suyo y la parte que le toca de lo que es de todos. */
export function cuestaMantener(prospecto_id = null) {
  const cuantos = mantenidos()
  if (prospecto_id) cuantos.add(prospecto_id)
  const propios = prospecto_id ? vigentes(prospecto_id) : []
  const suyo = propios.some((s) => s.tipo === 'dominio') ? suma(propios) : suma(propios) + DOMINIOS.com[1] / 12
  const parte = suma(deSoma()) / Math.max(1, cuantos.size + (prospecto_id ? 0 : 1))
  return { suyo, parte, total: suyo + parte }
}

/** Lo que entra al mes por ese cliente. */
export const entraDe = (prospecto_id) =>
  store
    .lista('membresias', (m) => m.prospecto_id === prospecto_id && MESES[m.modalidad] && !['cancelada', 'pausada'].includes(m.estado))
    .reduce((t, m) => t + (Number(m.monto) || 0) / MESES[m.modalidad], 0)

export function resumenGastos() {
  const L = vigentes()
  const sale = suma(L)
  const entra = [...mantenidos()].reduce((t, id) => t + entraDe(id), 0)
  return { lista: L, sale, entra, queda: entra - sale }
}

/** Lo que hay que renovar pronto. Lo que se cobra solo avisa unos días antes, para que haya saldo. */
export const porRenovar = () =>
  vigentes()
    .filter((s) => s.vence)
    .map((s) => ({ s, dias: diasPara(proxima(s)) }))
    .filter(({ s, dias }) => dias <= (s.auto ? (Number(s.cada) > 1 ? 15 : 3) : 30))

