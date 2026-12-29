// Cómo prende y cómo se apaga una luz de verdad.
//
// Prende de golpe y se apaga despacio, porque se queda caliente. Eso separa un parpadeo bonito de un
// estrobo. De ahí salen todas las luces de la página: las letras que cargan, el punto azul, el letrero
// y las pantallas del anillo.
//
// Reglas: en cada letrero falla un solo tubo y los demás prenden bien; nadie prende más de dos veces
// seguidas; y entre una y otra no se llega a negro, que es lo que cansa la vista.
const SUBE = 0.02, BAJA = 0.1

/** Una luz a partir de sus golpes de corriente, [[segundo, nivel], …]. Devuelve cuánto alumbra en `t`. */
export const foco = (golpes, { de = 0, baja = BAJA } = {}) => (t) => {
  let luz = de
  for (let i = 0; i < golpes.length && t > golpes[i][0]; i++) {
    const [d, n] = golpes[i], hasta = Math.min(t, golpes[i + 1]?.[0] ?? t)
    luz = n + (luz - n) * Math.exp(-(hasta - d) / (n > luz ? SUBE : baja))
  }
  return luz
}

/** Prende bien: llega pasada y se asienta. */
export const prende = foco([[0, 1.5], [0.05, 1]])
/** La que falla: amaga, casi se le va, y a la segunda se queda. */
export const titubea = foco([[0, 0.72], [0.05, 0.06], [0.27, 1.45], [0.33, 0.5], [0.43, 1.08], [0.52, 1]])
/** Un falso contacto: baja tantito y regresa. */
export const amago = foco([[0, 0], [0.07, 1]], { de: 1 })
/** Se funde: un golpe de más y se queda en brasa. */
export const funde = foco([[0, 2.8], [0.035, 0]], { de: 1, baja: 0.115 })

// de qué color se ve algo según lo caliente que está
const CALOR = [[0, 0, 0, 0], [0.12, 74, 12, 0], [0.4, 190, 46, 8], [0.95, 255, 90, 31], [1.6, 255, 176, 120], [2.4, 255, 240, 226]]
export const brasa = (x) => {
  const i = Math.max(1, CALOR.findIndex((c) => c[0] >= x)), a = CALOR[i - 1], b = CALOR[i], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])))
  return x >= 2.4 ? 'rgb(255 240 226)' : `rgb(${[1, 2, 3].map((j) => Math.round(a[j] + (b[j] - a[j]) * k)).join(' ')})`
}
