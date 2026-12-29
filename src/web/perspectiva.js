// Pone algo plano de la página (un texto, una hoja) en un plano que se ve en perspectiva.

/** La matriz que lleva el rectángulo de `w` por `h` a esas cuatro esquinas: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda. */
export function homografia(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, D = dx1 * dy2 - dx2 * dy1 || 1e-9
  const g = (sx * dy2 - dx2 * sy) / D, i = (dx1 * sy - sx * dy1) / D
  return [(x1 - x0 + g * x1) / w, (x3 - x0 + i * x3) / h, x0, (y1 - y0 + g * y1) / w, (y3 - y0 + i * y3) / h, y0, g / w, i / h]
}
/** Dónde cae el punto (x, y) con esa matriz. */
export const cae = (m, x, y) => {
  const z = m[6] * x + m[7] * y + 1
  return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z]
}
/** La misma matriz, para el CSS (con el punto de giro en la esquina de arriba). */
export const enCss = (m) => `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map((v) => +v.toPrecision(7)).join(',')})`
