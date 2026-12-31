// Letras que se estiran: Archivo en seis versiones (angosta, normal y ancha, por delgada y gorda), con los
// mismos puntos en el mismo orden. Mezclándolas, cada letra tiene el ancho y el grueso que se le pida, y se
// dibuja en un lienzo sin que la página tenga que acomodar nada. Las saca herramientas/anillo/cinetica.py.
import { archivo } from './fila.js'
export const AMARILLO = '#ffc629', TINTA = '#17120a', AZUL = '#0a4bff'
/** El espacio entre letras y entre palabras, en tamaños de letra. */
export const AIRE = -0.035, ESPACIO = 0.24

/** Con qué versiones se hace el ancho `w` (62 a 125) y el grueso `g` (400 a 900). */
export const mezclas = (w, g) => {
  const i = w < 100 ? 0 : 1, t = i ? (w - 100) / 25 : (w - 62) / 38, q = (g - 400) / 500
  return [i, (1 - t) * (1 - q), t * (1 - q), (1 - t) * q, t * q]
}
export const media = mezclas(88, 680)
export const mide = (l, [i, a, b, c, d]) => l.an[i] * a + l.an[i + 1] * b + l.an[i + 3] * c + l.an[i + 4] * d

const P = new Float32Array(512) // los puntos de la letra que se está dibujando
/** Dibuja la letra en el trazo que ya se empezó. */
export function traza(x, l, [i, a, b, c, d], X, Y, sx, sy) {
  const A = l.m[i], B = l.m[i + 1], C = l.m[i + 3], D = l.m[i + 4], op = l.op, largo = A.length
  for (let n = 0; n < largo; n += 2) {
    P[n] = X + (A[n] * a + B[n] * b + C[n] * c + D[n] * d) * sx
    P[n + 1] = Y - (A[n + 1] * a + B[n + 1] * b + C[n + 1] * c + D[n + 1] * d) * sy
  }
  for (let k = 0, n = 0; k < op.length; k++) {
    const o = op[k]
    if (o === 2) x.quadraticCurveTo(P[n], P[n + 1], P[n + 2], P[n + 3]), (n += 4)
    else if (o === 1) x.lineTo(P[n], P[n + 1]), (n += 2)
    else if (o === 0) x.moveTo(P[n], P[n + 1]), (n += 2)
    else x.closePath()
  }
}

let ya
/** Baja las letras (una sola vez) y devuelve cómo pedirlas: la que no exista sale sin su acento, o no sale. */
export const traeLetras = (base) =>
  (ya ||= archivo(`${base}letras.json`)
    .then((b) => b.text())
    .then(JSON.parse)
    .then(({ em, l }) => {
      const G = {}
      for (const [c, [op, an, b, ...d]] of Object.entries(l)) {
        const suma = (q) => Float32Array.from(b, (v, i) => (v + (q ? q[i] : 0)) / em)
        G[c] = { op: Uint8Array.from(op, (o) => 'MLQZ'.indexOf(o)), an: an.map((v) => v / em), m: [suma(d[0]), suma(), suma(d[1]), suma(d[2]), suma(d[3]), suma(d[4])] }
      }
      return (c) => G[c] || G[c.normalize('NFD')[0]] || null
    })
    .catch((e) => ((ya = null), Promise.reject(e))))
