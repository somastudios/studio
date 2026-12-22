// Dónde está cada negocio y cómo llegar. Las distancias se calculan aquí mismo: la ubicación de
// quien vende no sale de su teléfono.

const rad = (g) => (g * Math.PI) / 180

/** Metros en línea recta entre dos puntos { lat, lng }. */
export function distancia(a, b) {
  if (!a || !b) return Infinity
  const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(s))
}

/** «a 350 m», «a 1.2 km». */
export const metros = (n) => (!isFinite(n) ? '' : n < 1000 ? `a ${Math.max(10, Math.round(n / 10) * 10)} m` : `a ${(n / 1000).toFixed(n < 10000 ? 1 : 0)} km`)

export const tieneLugar = (p) => !!(p?.ubicacion?.lat || p?.direccion)
const punto = (p) => (p.ubicacion?.lat ? `${p.ubicacion.lat},${p.ubicacion.lng}` : [p.negocio, p.direccion].filter(Boolean).join(', '))

/** Abre Google Maps con la ruta a ese negocio. Devuelve '' si no se sabe dónde está. */
export const comoLlegar = (p) => (tieneLugar(p) ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(punto(p))}` : '')

/** La ruta a pie por varios. Maps acepta nueve paradas antes del destino. */
export function rutaPorVarios(lista) {
  const l = lista.filter(tieneLugar).slice(0, 10)
  if (!l.length) return ''
  const paradas = l.slice(0, -1).map(punto)
  return `https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${encodeURIComponent(punto(l.at(-1)))}${paradas.length ? `&waypoints=${encodeURIComponent(paradas.join('|'))}` : ''}`
}

/** Del más cercano al siguiente más cercano. Los que no tienen ubicación van al final. */
export function enOrden(lista, desde) {
  const con = lista.filter((p) => p.ubicacion?.lat)
  const orden = []
  let aqui = desde || con[0]?.ubicacion
  while (con.length) {
    let k = 0
    for (let i = 1; i < con.length; i++) if (distancia(aqui, con[i].ubicacion) < distancia(aqui, con[k].ubicacion)) k = i
    const [p] = con.splice(k, 1)
    orden.push(p)
    aqui = p.ubicacion
  }
  return [...orden, ...lista.filter((p) => !p.ubicacion?.lat)]
}

/** Si ya dio permiso, se puede pedir la ubicación sin que salga ninguna pregunta. */
export async function yaDioPermiso() {
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'
  } catch {
    return false
  }
}

/** { lat, lng, precision } o { error }: 'permiso', 'lento' o 'no'. */
export const dondeEstoy = ({ espera = 9000 } = {}) =>
  new Promise((ok) => {
    if (!navigator.geolocation) return ok({ error: 'no' })
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => ok({ lat: +c.latitude.toFixed(6), lng: +c.longitude.toFixed(6), precision: Math.round(c.accuracy) }),
      (e) => ok({ error: e.code === 1 ? 'permiso' : e.code === 3 ? 'lento' : 'no' }),
      { enableHighAccuracy: true, timeout: espera, maximumAge: 45000 },
    )
  })

export const PORQUE = {
  permiso: 'El navegador no tiene permiso para saber dónde estás, actívalo en sus ajustes.',
  lento: 'No se encontró tu ubicación, inténtalo otra vez al aire libre.',
  no: 'Este dispositivo no puede dar su ubicación.',
}
