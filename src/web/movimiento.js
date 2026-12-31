// ¿La página se mueve o va quieta? Va quieta si el aparato pide menos movimiento (en muchos Android el ahorro de batería
// lo prende solo) o si ya se le acabó varias veces la memoria de video. A quien le toca quieta se le dice, y con «Ver con
// movimiento» la echa a andar: lo que elija manda. (La primera línea de web/index.html pregunta lo mismo.)
const lee = (donde, k) => {
  try {
    return donde.getItem(k)
  } catch {
    return null
  }
}
const pide = matchMedia('(prefers-reduced-motion: reduce)').matches
/** Ya dijo que la quiere ver moverse. */
export const MUEVE = !!lee(localStorage, 'soma-mueve')
/** Sin animaciones: lo pidió el aparato y nadie dijo lo contrario. */
export const CALMA = pide && !MUEVE
/** La página completa quieta, sin 3D. */
export const QUIETA = CALMA || (!MUEVE && !!lee(sessionStorage, 'soma-quieta'))

export function echaAAndar() {
  localStorage.setItem('soma-mueve', '1')
  for (const k of ['soma-quieta', 'soma-revive', 'soma-intro']) sessionStorage.removeItem(k)
  scrollTo(0, 0)
  location.reload()
}
/** No pudo: otra vez quieta, y ya no se insiste. */
export function detente() {
  try {
    localStorage.removeItem('soma-mueve')
  } catch {}
  sessionStorage.setItem('soma-quieta', '1')
}
