// La cámara, con las mismas cuentas que en Blender (herramientas/anillo/escena.py): el planeta está en
// el centro del mundo y mide 1; el anillo gira en el plano XY y Z es para arriba.
const { sin, cos, PI } = Math
export const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const suma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const norma = (a) => ((n) => [a[0] / n, a[1] / n, a[2] / n])(Math.hypot(...a) || 1)
const rad = PI / 180

/**
 * `c`: lejos, rumbo, alza y rueda (en grados), f (cuántas veces cabe el foco en el ancho `M`), mira (a qué
 * punto ve) y cx, cy (cuánto se recorre el encuadre, en pixeles).
 * Devuelve ojo y base: derecha, arriba y atrás.
 */
export function camara(c, W, H) {
  const a = c.rumbo * rad, b = c.alza * rad, m = c.mira || [0, 0, 0]
  const atras = [sin(a) * cos(b), -cos(a) * cos(b), sin(b)]
  const ojo = suma(m, atras, c.lejos)
  let der = norma(cruz([0, 0, 1], atras))
  if (Math.abs(atras[2]) > 0.99999) der = [cos(a), sin(a), 0]
  let arr = cruz(atras, der)
  const r = c.rueda * rad, cr = cos(r), sr = sin(r)
  const d2 = [0, 1, 2].map((i) => der[i] * cr + arr[i] * sr)
  arr = [0, 1, 2].map((i) => arr[i] * cr - der[i] * sr)
  der = d2
  return { ojo, der, arr, atras, f: c.f, cx: c.cx || 0, cy: c.cy || 0, W, H }
}
/** De un punto del mundo a la pantalla (en pixeles) y a qué distancia está. */
export function proyecta(k, p) {
  const v = resta(p, k.ojo), z = -punto(v, k.atras)
  return { x: k.W / 2 + k.cx + (punto(v, k.der) / z) * k.f, y: k.H / 2 + k.cy - (punto(v, k.arr) / z) * k.f, z }
}
