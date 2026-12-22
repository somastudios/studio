import { ROLES } from './plantilla.js'

// Cómo se le dice a cada cosa según el giro: un restaurante tiene mesas, meseros y carta; una
// barbería, lugares, quien atiende y servicios. Van con su género para que la frase concuerde:
// `Arrastra ${L.un} ${L.una} para mover${L.lo}` sirve igual para una mesa que para un lugar.

const MESA = { una: 'mesa', unas: 'mesas', Una: 'Mesa', Unas: 'Mesas', un: 'una', Un: 'Una', la: 'la', las: 'las', al: 'a la', lo: 'la', los: 'las', Lo: 'La', o: 'a', esa: 'esa', Esta: 'Esta', ninguna: 'Ninguna mesa' }
const LUGAR = { una: 'lugar', unas: 'lugares', Una: 'Lugar', Unas: 'Lugares', un: 'un', Un: 'Un', la: 'el', las: 'los', al: 'al', lo: 'lo', los: 'los', Lo: 'Lo', o: 'o', esa: 'ese', Esta: 'Este', ninguna: 'Ningún lugar' }
const LISTA = { cuidado: ['Servicios', 'servicio'], salud: ['Servicios', 'servicio'], estancia: ['Precios', 'concepto'] }

export function palabras(nicho) {
  const f = nicho?.familia
  if (f === 'comida') return { ...MESA, comida: true, Carta: 'Carta', cosa: 'platillo', quien: 'El mesero' }
  const [Carta, cosa] = LISTA[f] || ['Productos', 'producto']
  return { ...LUGAR, comida: false, Carta, cosa, quien: 'Quien atiende' }
}

// Fuera de la comida no hay cocina ni barra, y «mesero» es quien atiende.
const FUERA = { mesero: { nombre: 'Atiende', plural: 'Quienes atienden' } }

/** Los puestos que tienen sentido en ese giro, con su nombre. `tiene` conserva los que ya se usan. */
export const puestos = (nicho, tiene = []) =>
  nicho?.familia === 'comida' ? ROLES : ROLES.filter((r) => !['cocina', 'barra'].includes(r.id) || tiene.includes(r.id)).map((r) => ({ ...r, ...FUERA[r.id] }))

/** ¿En este giro se acostumbra la propina? */
export const conPropina = (nicho) => ['comida', 'cuidado', 'estancia'].includes(nicho?.familia)
