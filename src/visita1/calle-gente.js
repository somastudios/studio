import Trazo from '../core/trazo-vivo.js'
import { PUNO, deCalle, hombro, joven, lim, mano, alguien, brazo, raya } from './local-piezas.js'
import { alex, dali } from './local-gente.js'

// La gente de la calle: los de Soma con su ropa de siempre y cómo se les mueven los brazos. La usan
// la llegada (llegada.js), el pago (visita2/pago.js) y la decisión (visita2/decision.js).

const { P, T, G, mezcla, tramo, forma } = Trazo

/** Cómo es cada quien de Soma: su cuerpo, la tela de su camisa y la de sus mangas. */
const DE_SOMA = {
  dali: { cuerpo: dali, tela: 'ln cabello', brazos: { manga: 'ln cabello' } },
  alex: { cuerpo: alex, tela: 'ln tela', brazos: { tela: 'ln tela' } },
}
const otro = { cuerpo: joven, tela: 'ln tapa', brazos: {} }
/** Los que van, uno o dos: [{ id, nombre }] → cómo se dibujan. Sin nadie apuntado, no sale ninguno. */
export const losDeSoma = (quienes = []) => quienes.slice(0, 2).map((x) => DE_SOMA[x.id] || otro)
/** Uno de ellos, de pie: se coloca con `dePie(q, k, …)`. Sus brazos van aparte. */
export const deSoma = (k, x) => alguien(k, deCalle(x.cuerpo, x.tela), 0.43)
export const brazosDe = (k, x) => brazo(k, 0.4, x.brazos)

/** Un brazo que se dobla como se dobla: con la mano abajo el codo sale hacia afuera, y al levantarla
 *  da la vuelta. Con la mano cerca del pecho se acorta, porque viene hacia la cámara. */
export function brazoA(q, n, de, lado, a, pose = PUNO, largo) {
  const h = hombro(de.x, de.y, de.s, de.r, lado)
  const cabe = Math.min(47 * de.s, Math.hypot(a[0] - h[0], a[1] - h[1]) * 0.6 + 4.4)
  return mano(q, n, de, lado, a, pose, lado * mezcla(-1, 1, tramo(h[1] - a[1], -3, 13)), largo || cabe)
}
/** Un brazo suelto: a un lado, con el codo apenas doblado. */
export const suelto = (de, lado) => [de.x + 20 * lado, -30]
/** Una boca hablando: 0 cuando se calla. */
export const habla = (t, si) => si * (0.12 + 0.34 * Math.abs(Math.sin(t * 8.3)) * (0.6 + 0.4 * Math.sin(t * 3.1)))
/** Hacia dónde ve alguien de pie para mirar ese punto. `lado` es −1 si va volteado. */
export const mirada = (de, [x, y], lado = 1) => [lado * 3.4 * lim((x - de.x) / 26), 3.2 * lim((y - de.y + 114 * de.s) / 26)]

/** Una taza que humea: el origen es su base. */
export const taza = (n) =>
  G(
    n,
    raya([P.suave([[4.2, -6.2], [8, -5.6], [7.2, -2.6], [3.8, -2.4]])], 'ln', 0.12) +
      T(P.poli([[-5, -8], [5, -8], [3.9, 0], [-3.9, 0]], true), { cls: 'ln papel', amp: 0.15 }) +
      [0, 1].map((i) => T(P.linea(i * 4 - 2, -10, i * 4 - 2, -20, 5), { cls: 'ln fino tenue', amp: 0.25, n: n + 'v' + i })).join(''),
  )
export const humea = (q, n, t) => [0, 1].forEach((i) => forma(q(n + 'v' + i), Array.from({ length: 5 }, (_, j) => [i * 4 - 2 + 1.5 * Math.sin(j * 1.5 - t * 3.4 + i * 2), -10.5 - j * 2.5])))
