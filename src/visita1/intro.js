import Trazo from '../core/trazo-vivo.js'
import { actua } from './reparto-trazo.js'
import { dueno } from './cortos-giro.js'

// La intro de Soma: «Lo que lo detiene». Un corto a pantalla completa que termina en el logo.
//
//   Espera  (bucle, 6.4 s)  Plano medio. Un dueño quiere avanzar y cuatro hilos lo jalan hacia
//                           atrás. Lo intenta tres veces, cada una más fuerte y más rápida. En
//                           la tercera tiembla y le escurre una gota. Se rinde, mira el nudo y
//                           voltea a ver a quien lo mira. Vuelve a la primera pose.
//   Detalle (1.9 s)         Al toque. El nudo llena el cuadro. Cae el punto azul: golpe en tres
//                           lugares (el punto se aplasta, saltan rayos, la cámara se sacude).
//                           Rebota, se hunde en el nudo y lo tuerce como resorte mientras la
//                           cámara se acerca. Se suelta: el nudo se abre en un aro, los hilos
//                           se enrollan en él y por eso engorda. Queda el logo, enorme.
//   Libre   (2.0 s)         Plano medio. Sin hilos, el dueño se va de frente y se endereza.
//                           Exhala, mira el aro, sonríe, le da un toquecito y por fin camina.
//                           El aro y el punto se quedan: de ahí los toma la portada.
//
// El punto azul es el de la presentación (no uno dibujado): `mueve(estado)` lo coloca en cada
// cuadro. Todo corre con el reloj del motor, así que se puede detener en cualquier instante
// con `Trazo.fija(s)` para revisarlo cuadro por cuadro (scripts/intro.cjs).

const { P, D, T, monta, madeja, circulo, forma, pon, camara, ve, agita, corona, tope, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, sacude, grados, TAU } = Trazo

export const ANCHO = 640
export const ALTO = 360
const CX = ANCHO / 2
const CY = ALTO / 2

// El logo, en proporciones: el aro mide 89.75 de radio en una caja de 200 y su línea 20.5; el
// punto, 72. Con el radio del aro se saca lo demás.
const GROSOR = 20.5 / 89.75
const PUNTO = 72 / 89.75

/** Una pista: [[t, valor, curva?], …]. Entre dos claves pasa suave; el valor puede ser una lista. */
function pista(t, claves) {
  if (t <= claves[0][0]) return claves[0][1]
  for (let i = 1; i < claves.length; i++) {
    const [t1, v1, curva = suave] = claves[i]
    if (t <= t1) {
      const [t0, v0] = claves[i - 1]
      const p = curva(tope((t - t0) / (t1 - t0)))
      return Array.isArray(v1) ? v1.map((x, k) => mezcla(v0[k], x, p)) : mezcla(v0, v1, p)
    }
  }
  return claves[claves.length - 1][1]
}
/**
 * La hora de ahora, en segundos. Quien monta el corto debería pasarle `t0` con la hora de un
 * cuadro (la que recibe requestAnimationFrame): es el reloj del motor. Esto es solo el respaldo.
 */
const ahora = () => performance.now() / 1000 - 0.034

/** Un golpe que vibra y se apaga: 1 en `c`, y de ahí oscila hasta quedarse quieto. */
const vibra = (t, c, apaga = 9, veces = 30) => (t < c ? 0 : Math.exp(-(t - c) * apaga) * Math.cos((t - c) * veces))

// ── El dueño en el cuadro ──
// Su dibujo vive en un cuadro de 320 × 200 con la cabeza en (150, 100). Aquí va al doble, con
// la cabeza en (404, 142) y la cadera (150, 214) como eje: se inclina desde ahí.
const S = 2
const CADERA = [404, 370]
const NUDO = [150, 178] // el nudo, en el pecho (en sus coordenadas)
/** Un punto del dueño, en el lienzo, cuando su cuerpo está corrido (bx, by) e inclinado r grados. */
function enLienzo([x, y], { bx = 0, by = 0, r = 0 } = {}) {
  const a = grados(r)
  const dx = (x - 150) * S
  const dy = (y - 214) * S
  return [CADERA[0] + bx + dx * Math.cos(a) - dy * Math.sin(a), CADERA[1] + by + dx * Math.sin(a) + dy * Math.cos(a)]
}
const ponCuerpo = (el, { bx = 0, by = 0, r = 0 }) => pon(el, { x: CADERA[0] + bx - 150, y: CADERA[1] + by - 214, r, sx: S, ox: 150, oy: 214 })
// El brazo, fuera de cuadro: la mano cuelga abajo y no se dibuja.
const BRAZO_ABAJO = [26, 118, 20]
const veBrazo = (q, k, o) => ['ante', 'manga', 'm'].forEach((n) => ve(q(k + n), o))

/**
 * El dueño, de la cintura para abajo. Su dibujo se corta en la cintura (y = 214), y aquí se
 * inclina tanto que el corte se asomaría: esto lo tapa y sigue la ropa hasta fuera del cuadro.
 */
const FALDA = [[74, 205], [226, 205], [236, 330], [64, 330]]
const cintura = () =>
  T(P.poli(FALDA, true), { cls: 'tapa', amp: 0 }) + T(P.poli(FALDA, true), { cls: 'blq', amp: 0 }) + T([P.linea(78, 207, 66, 330, 7), P.linea(222, 207, 234, 330, 7)], { cls: 'ln', amp: 0.5 })
/** El dueño completo, en un grupo que se mueve entero. `encima` es lo que lleva sobre la ropa. */
const cuerpoSvg = (k, encima = '') => `<g data-n="${k}q" style="--z:${S}">${dueno(k)}${cintura()}${encima}</g>`

/** El dueño con sus amarres: dos vueltas de hilo sobre el pecho que se cruzan en el nudo. */
const atado = (k) =>
  cuerpoSvg(
    k,
    `${T([P.suave([[88, 188], [112, 177], [150, 178], [188, 176], [212, 190]]), P.suave([[92, 204], [122, 193], [150, 180], [180, 191], [208, 205]])], { cls: 'ln fino', amp: 0.4, n: k + 'vueltas' })}${T(D(madeja(NUDO[0], NUDO[1], 13, 1, 0, 70)), { cls: 'ln fino', amp: 0.5, n: k + 'nudo' })}`,
  )

// ── Los hilos ──
const N_HILO = 11
/**
 * Un hilo de `a` a `b`. `cuelga` lo comba hacia abajo (flojo) y `onda` lo hace vibrar de lado
 * (tenso, recién jalado). `fase` mueve la vibración.
 */
function hilo(a, b, { cuelga = 0, onda = 0, fase = 0, modos = 2 } = {}) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  const nx = -dy / l
  const ny = dx / l
  return Array.from({ length: N_HILO }, (_, i) => {
    const u = i / (N_HILO - 1)
    const panza = Math.sin(Math.PI * u)
    const lado = onda * Math.sin(Math.PI * modos * u) * Math.sin(fase) * panza ** 0.5
    return [a[0] + dx * u + nx * lado, a[1] + dy * u + ny * lado + cuelga * panza]
  })
}
const hiloSvg = (n) => T(D(hilo([0, 0], [10, 0]), false), { cls: 'ln fino', amp: 0.35, n })

// ═══════════════ La espera ═══════════════

// De dónde jalan los hilos (fuera del cuadro) y cuánto dan de sí antes de tensarse.
const ANCLAS = [[-260, -70], [-260, 96], [-260, 250], [-260, 420]]
const HOLGURA = 26
const JALONES = [0.86, 2.0] // cuándo lo regresan los hilos
const CEDE = 3.55 // cuándo se rinde
const DURA_ESPERA = 6.4

const esperaPlano = {
  nombre: 'Atorado',
  dur: DURA_ESPERA,
  svg: () => `<g data-n="Emundo">${atado('E')}${ANCLAS.map((_, i) => hiloSvg('Eh' + i)).join('')}</g>`,
  paso(q, t) {
    const aguanta = tramo(t, 2.92, 3.0) * (1 - tramo(t, CEDE, CEDE + 0.06)) // el tercer intento: se queda jalando
    const tiembla = aguanta * 1.6 * Math.sin(t * 58)
    const cuerpo = {
      bx:
        pista(t, [[0, 0], [0.25, 0], [0.52, -8], [0.82, 30, frena], [0.86, 30], [1.0, -12, frena], [1.3, 0], [1.55, 0], [1.74, -12], [1.97, 52, frena], [2.0, 52], [2.14, -18, frena], [2.45, 0], [2.6, 0], [2.74, -16], [2.92, 76, frena], [CEDE, 76], [3.8, -20, frena], [4.15, 0], [DURA_ESPERA, 0]]) + tiembla,
      by: pista(t, [[0, 0], [3.8, 0], [4.15, 5], [6.1, 5], [DURA_ESPERA, 0]]) + 3 * golpe(t, JALONES[0], 0.24) + 4 * golpe(t, JALONES[1], 0.26) + 4 * golpe(t, CEDE, 0.3),
      r: pista(t, [[0, 0], [0.52, -3], [0.82, 7], [1.0, -4], [1.3, 0], [1.74, -4], [1.97, 11], [2.14, -5], [2.45, 0], [2.74, -5], [2.92, 15], [CEDE, 15], [3.8, -5], [4.15, 1.5], [6.1, 1.5], [DURA_ESPERA, 0]]),
    }
    ponCuerpo(q('Eq'), cuerpo)
    const esfuerzo = Math.max(campana(t, 0.82, 0.2), campana(t, 1.97, 0.2), aguanta)
    actua(q, 'E', {
      gira: pista(t, [[0, 0], [0.82, 4], [1.0, -5], [1.3, 0], [1.97, 6], [2.14, -7], [2.45, 0], [2.92, 8], [CEDE, 8], [3.8, -6], [4.15, 3], [4.25, 3], [4.5, 8], [4.9, 8], [5.15, -5], [6.1, -5], [DURA_ESPERA, 0]]),
      dy: 2.5 * golpe(t, JALONES[0], 0.22) + 3.5 * golpe(t, JALONES[1], 0.25) + 4 * golpe(t, CEDE, 0.3),
      sy: 1 - 0.05 * golpe(t, JALONES[0], 0.2) - 0.06 * golpe(t, JALONES[1], 0.2) - 0.06 * golpe(t, CEDE, 0.22),
      mira: pista(t, [[0, [2.6, 0]], [CEDE, [2.6, 0.3]], [3.8, [0, 0]], [4.25, [0, 0.5]], [4.5, [-0.6, 3]], [4.9, [-0.6, 3]], [5.15, [0, 0]], [6.1, [0, 0]], [DURA_ESPERA, [2.6, 0]]]),
      abre:
        pista(t, [[0, 1], [2.85, 1], [2.95, 0.35], [CEDE, 0.35], [3.75, 0.9], [DURA_ESPERA, 1]]) * (1 - 0.8 * campana(t, 0.88, 0.09)) * (1 - 0.8 * campana(t, 2.03, 0.09)) * (1 - 0.92 * campana(t, 5.55, 0.07)),
      cejas: pista(t, [[0, [0, 4, 0, -4]], [0.82, [1, 12, 1, -12]], [1.3, [0, 5, 0, -5]], [1.97, [1.5, 15, 1.5, -15]], [2.45, [0.5, 7, 0.5, -7]], [2.92, [2, 18, 2, -18]], [CEDE, [2, 18, 2, -18]], [3.9, [0, -4, 0, 4]], [4.9, [0, -4, 0, 4]], [5.2, [-2.5, -12, -2.5, 12]], [6.1, [-2.5, -12, -2.5, 12]], [DURA_ESPERA, [0, 4, 0, -4]]]),
      boca: pista(t, [[0, [0, -0.2, 0]], [0.82, [0, -0.7, 0.2]], [1.3, [0, -0.3, 0]], [1.97, [0, -0.9, 0.3]], [2.45, [0, -0.4, 0]], [2.92, [0, -1, 0.45]], [CEDE, [0, -1, 0.45]], [3.85, [0, 0, 0.6]], [4.2, [0.5, -0.5, 0]], [5.2, [0, -0.35, 0.12]], [6.1, [0, -0.35, 0.12]], [DURA_ESPERA, [0, -0.2, 0]]]),
      rubor: pista(t, [[0, 0], [2.9, 0], [3.2, 0.9], [3.9, 0.9], [4.6, 0], [DURA_ESPERA, 0]]),
      gota: t < 2.98 ? -1 : tramo(t, 2.98, 3.95),
      resp: 0.008 * Math.sin(t * 2.2) + 0.022 * Math.sin((t - 3.8) * 7.5) * tramo(t, 3.8, 4.0) * (1 - tramo(t, 4.6, 5.4)),
      mano: BRAZO_ABAJO,
    })
    veBrazo(q, 'E', 0)
    // el nudo se aprieta con cada jalón y se afloja cuando él cede
    const aprieta = 0.5 * (suave(tramo(t, 0.8, 0.9)) - suave(tramo(t, 1.0, 1.5))) + 0.7 * (suave(tramo(t, 1.95, 2.05)) - suave(tramo(t, 2.14, 2.6))) + 1.3 * (suave(tramo(t, 2.9, 3.05)) - suave(tramo(t, CEDE, 4.3)))
    const radio = pista(t, [[0, 13], [0.86, 12.4], [1.3, 13], [2.0, 11.8], [2.5, 13], [2.95, 10.6], [CEDE, 10.6], [4.2, 13], [DURA_ESPERA, 13]])
    forma(q('Enudo'), madeja(NUDO[0], NUDO[1], radio, 1, 0.5 * Math.sin((t * TAU) / DURA_ESPERA) + aprieta, 70))
    agita(q('Enudo'), 1 + 2.2 * esfuerzo)
    // los hilos: flojos cuelgan; cuando él se lanza se tensan, y al regresarlo vibran
    const k = enLienzo(NUDO, cuerpo)
    const k0 = enLienzo(NUDO)
    const recien = Math.max(vibra(t, JALONES[0], 7, 44), vibra(t, JALONES[1], 6, 44), vibra(t, CEDE, 5, 40))
    ANCLAS.forEach((a, i) => {
      const largo = Math.hypot(k0[0] - a[0], k0[1] - a[1]) + HOLGURA
      const d = Math.hypot(k[0] - a[0], k[1] - a[1])
      const flojo = tope((largo - d) / HOLGURA)
      forma(q('Eh' + i), hilo(a, k, { cuelga: [34, 46, 40, 26][i] * flojo ** 0.7, onda: 9 * Math.abs(recien) * (1 - flojo * 0.5) + 2.4 * aguanta, fase: t * (52 + i * 7) + i, modos: 2 + (i % 2) }))
    })
    const s = sacude(t, JALONES[0], 1.6, 0.25) + sacude(t, JALONES[1], 2.4, 0.28) + sacude(t, CEDE, 2.2, 0.3) + aguanta * 0.6 * Math.sin(t * 61)
    camara(q('Emundo'), CX + s, CY - s * 0.4, 1, CX, CY)
  },
}

/** Monta la espera en un <svg viewBox="0 0 640 360"> vacío. Corre en bucle hasta que se quite. */
export function montaEspera(svg) {
  monta(svg, { planos: [esperaPlano] })
  return {
    destruir() {
      svg.innerHTML = ''
      svg.remove()
    },
  }
}

// ═══════════════ El corto ═══════════════

const R = 92 // el aro, en el detalle
const CAE = 0.4 // el punto pega en el nudo
const REBOTE = 0.66
const HUNDE = [0.74, 1.02]
const SUELTA = 1.08
const DURA_DETALLE = 1.9
// El punto descansa sobre el nudo antes de hundirse.
const ENCIMA = 108
// Por dónde salen los hilos del nudo y de dónde jalan.
const SALIDAS = [[-0.9, -0.42], [-0.8, 0.6], [0.78, -0.62], [0.92, 0.38]]
const LEJOS = [[-120, 30], [-120, 400], [760, -60], [760, 300]]

// En el plano «Libre» el aro empieza donde estaba el nudo. Con el toquecito sale volando
// hasta el centro del cuadro y crece: ya no es un botón en la camisa, es el logo.
const R_CHICO = 27
const R_FLOTA = 46
const AQUI = enLienzo(NUDO)
const ALLA = [224, 190]
const TOQUE = 0.92 // el dedo toca el aro
const VUELA = 0.5 // lo que tarda el aro en llegar a su sitio
const ANDA = 1.24 // empieza a caminar
const ENTREGA = 1.66 // la portada toma el aro y el punto
const FIN = 2.15 // el dueño ya salió de cuadro
const DURA_LIBRE = 2.7

/** Qué suena en el corto y en qué segundo: [sonido, segundo, cómo]. */
export const SUENA = [
  ['golpe', CAE],
  ['golpe', REBOTE, { vol: 0.32, tono: 5 }],
  ['tuerce', HUNDE[0]],
  ['suelta', SUELTA],
  ['aro', DURA_DETALLE + TOQUE],
]

/**
 * Monta el corto en un <svg viewBox="0 0 640 360"> vacío y lo echa a andar.
 *  · `mueve(estado)` coloca el punto azul: { x, y, d, r, sx, sy } en pixeles de pantalla.
 *  · `alEntregar({ x, y, r })` avisa dónde quedó el aro (centro y radio, en pixeles) para que
 *    la portada ponga el suyo encima y siga ella.
 *  · `alAcabar()` avisa que ya no queda nada en el cuadro.
 *  · `t0` es el segundo del reloj en que empieza (para revisarlo cuadro por cuadro).
 */
export function montaCorto(svg, { mueve, alEntregar, alAcabar, t0 = ahora() } = {}) {
  let entregado = false
  let acabado = false
  // El final no puede llegar antes de que haya pasado el tiempo de verdad: así, aunque el reloj
  // del motor diera un brinco, el corto no se entrega a medio camino.
  const nacio = performance.now()
  const yaPaso = (seg) => performance.now() - nacio > (seg - 0.25) * 1000
  // Del lienzo a la pantalla, pasando por la cámara del plano.
  let cam = { x: CX, y: CY, z: 1 }
  const aPantalla = ([x, y], largo = 0) => {
    const m = svg.getScreenCTM()
    if (!m) return { x: 0, y: 0, k: 1, largo: 0 }
    const lx = CX + cam.z * (x - cam.x)
    const ly = CY + cam.z * (y - cam.y)
    return { x: m.a * lx + m.c * ly + m.e, y: m.b * lx + m.d * ly + m.f, largo: largo * cam.z * m.a }
  }
  const punto = (c, d, { sx = 1, sy = 1 } = {}) => {
    if (entregado) return
    const p = aPantalla(c, d)
    mueve?.({ x: p.x, y: p.y, d: p.largo, r: 0, sx, sy })
  }

  const detalle = {
    nombre: 'Se suelta',
    dur: DURA_DETALLE,
    svg: () =>
      `<g data-n="Dmundo">${LEJOS.map((_, i) => hiloSvg('Dh' + i)).join('')}${T(D(madeja(CX, CY, R, 1, 0, 110)), { cls: 'ln', amp: 0.9, n: 'Dnudo' })}<g data-n="Dr1">${corona('Dr1c', 8, 50, 68)}</g><g data-n="Dr2">${corona('Dr2c', 12, 118, 150)}</g></g><rect data-n="Ddestello" class="lleno" x="-600" y="-600" width="1840" height="1560" style="opacity:0"/>`,
    paso(q, t) {
      // ── la cámara: se acerca mientras el nudo se tuerce y regresa de golpe al soltarse ──
      const z = t < SUELTA ? mezcla(1, 1.07, acelera(tramo(t, HUNDE[0], SUELTA - 0.02))) : mezcla(1.07, 1, elastico(tramo(t, SUELTA, SUELTA + 0.5)))
      const s = sacude(t, CAE, 5, 0.3) + sacude(t, REBOTE, 2, 0.2) + sacude(t, SUELTA, 6, 0.32) + 0.8 * campana(t, SUELTA - 0.03, 0.04) * Math.sin(t * 90)
      cam = { x: CX + s, y: CY - s * 0.5, z }
      camara(q('Dmundo'), cam.x, cam.y, z, CX, CY)

      // ── el nudo, que acaba siendo el aro ──
      const tuerce = suave(tramo(t, HUNDE[0], HUNDE[1]))
      const abre = tramo(t, SUELTA, SUELTA + 0.22)
      const e = 1 - frena(abre)
      const radio = t < SUELTA ? mezcla(R, R * 0.87, tuerce) : mezcla(R * 0.87, R, elastico(tramo(t, SUELTA, SUELTA + 0.55)))
      const fase = 0.16 * Math.sin(t * 40) * (1 - tramo(t, 0.1, 0.16)) + 0.5 * golpe(t, CAE, 0.3) + 3.2 * tuerce - 5 * frena(abre)
      forma(q('Dnudo'), madeja(CX, CY, radio, e, fase, 110))
      // se aplasta con el golpe, gira al soltarse y engorda cuando se enrolla los hilos
      const aplasta = 0.14 * vibra(t, CAE, 8, 26) + 0.05 * vibra(t, REBOTE, 9, 26)
      pon(q('Dnudo'), { ox: CX, oy: CY, r: -110 * (1 - frena(abre)) * (t >= SUELTA ? 1 : 0), sx: 1 + aplasta * 0.6, sy: 1 - aplasta })
      const enrolla = rebota(tramo(t, SUELTA + 0.14, SUELTA + 0.5))
      q('Dnudo').style.strokeWidth = `${mezcla(2.7, GROSOR * R, enrolla).toFixed(2)}px`
      agita(q('Dnudo'), mezcla(1.7, 0.47, tramo(t, SUELTA, SUELTA + 0.18)))

      // ── los hilos: tensos y vibrando; al soltarse, cada uno se enrolla en el aro ──
      LEJOS.forEach((lejos, i) => {
        const sale = [CX + SALIDAS[i][0] * radio * 0.92, CY + SALIDAS[i][1] * radio * 0.92]
        const cuando = SUELTA + 0.05 + i * 0.045
        const recoge = acelera(tramo(t, cuando, cuando + 0.28))
        const punta = [mezcla(lejos[0], sale[0], recoge), mezcla(lejos[1], sale[1], recoge)]
        const latigo = t >= cuando ? 16 * (1 - recoge) : 0
        const tenso = 1.2 + 7 * Math.abs(vibra(t, CAE, 6, 40)) + 2.4 * tuerce
        forma(q('Dh' + i), hilo(sale, punta, { onda: t >= cuando ? latigo : tenso, fase: t * (46 + i * 6) + i * 1.7, modos: t >= cuando ? 3 : 2 }))
        ve(q('Dh' + i), recoge >= 1 ? 0 : 1)
      })

      // ── los rayos de cada golpe y el destello ──
      const r1 = golpe(t, CAE, 0.22)
      const k1 = mezcla(1.45, 0.9, r1)
      pon(q('Dr1'), { x: CX, y: ENCIMA - 6, sx: k1, o: r1 })
      q('Dr1').style.setProperty('--z', k1)
      const r2 = golpe(t, SUELTA, 0.28)
      const k2 = mezcla(1.35, 0.92, r2)
      pon(q('Dr2'), { x: CX, y: CY, sx: k2, o: r2 })
      q('Dr2').style.setProperty('--z', k2)
      ve(q('Ddestello'), 0.1 * golpe(t, SUELTA, 0.07))

      // ── el punto: cae, rebota, se hunde, tuerce y late ──
      const d = PUNTO * R
      let y = -80
      let sx = 1
      let sy = 1
      if (t >= 0.12 && t < CAE) {
        const u = tramo(t, 0.12, CAE)
        y = mezcla(-80, ENCIMA, acelera(u))
        sy = 1 + 0.3 * u
        sx = 1 / sy
      } else if (t >= CAE) {
        y = ENCIMA - (t < REBOTE ? 34 * salto(tramo(t, CAE, REBOTE)) : 0)
        y = mezcla(y, CY, suave(tramo(t, HUNDE[0], HUNDE[1])))
        const aire = t < REBOTE ? 0.12 * salto(tramo(t, CAE, REBOTE)) : 0
        const q1 = 0.27 * vibra(t, CAE, 9, 30) * (1 - tramo(t, CAE + 0.02, CAE + 0.2)) + 0.14 * vibra(t, REBOTE, 9, 30)
        sy = (1 - q1) * (1 + aire)
        sx = 1 / sy
        y += (d / 2) * (1 - sy) * (t < HUNDE[0] ? 1 : 0) // mientras está encima, la base no se despega
      }
      const late = 1 - 0.12 * tuerce * (t < SUELTA ? 1 : 0) + 0.3 * vibra(t, SUELTA, 7, 18) + 0.08 * vibra(t, SUELTA + 0.44, 8, 20)
      punto([CX, y], t < 0.12 ? 0 : d * late, { sx, sy }) // antes de caer no se ve
    },
  }

  // Dónde está el aro del plano «Libre» y cuánto mide, en el instante t.
  const aroLibre = (t) => {
    const toque = vibra(t, TOQUE, 9, 28)
    const va = tramo(t, TOQUE, TOQUE + VUELA)
    const p = frena(va)
    const radio = mezcla(R_CHICO, R_FLOTA, rebota(tramo(t, TOQUE + 0.02, TOQUE + VUELA))) * (1 + 0.1 * toque * (1 - va))
    return {
      c: [mezcla(AQUI[0], ALLA[0], p) - 5 * toque * (1 - va), mezcla(AQUI[1], ALLA[1], p) - 22 * salto(va) + 1.6 * Math.sin(t * 2.4) * (va >= 1 ? 1 : 1 - va)],
      radio,
      toque,
    }
  }

  const libre = {
    nombre: 'Libre',
    dur: DURA_LIBRE,
    svg: () =>
      `<g data-n="Lmundo">${cuerpoSvg('L')}${T(D(circulo(AQUI[0], AQUI[1], R_CHICO, 40)), { cls: 'ln', amp: 0.6, n: 'Laro' })}<g data-n="Lr">${corona('Lrc', 5, 9, 17)}</g></g>`,
    paso(q, t) {
      const s = sacude(t, 0.02, 3, 0.25) + sacude(t, TOQUE, 1.4, 0.18)
      cam = { x: CX + s, y: CY, z: 1 }
      camara(q('Lmundo'), cam.x, cam.y, 1, CX, CY)

      // ── el dueño: se va de frente, se endereza, respira, da el toquecito, lo ve irse y camina ──
      const anda = tramo(t, ANDA + 0.1, ANDA + 0.7)
      const cuerpo = {
        bx: pista(t, [[0, 0], [0.14, 24, frena], [0.34, 6], [0.7, 0], [ANDA, 0], [ANDA + 0.1, -8], [ANDA + 0.72, 480, acelera], [DURA_LIBRE, 480]]),
        by: pista(t, [[0, 0], [0.3, -5], [0.66, 0], [DURA_LIBRE, 0]]) + 5 * Math.abs(Math.sin((t - ANDA) * TAU * 1.7)) * anda * (1 - tramo(t, ANDA + 0.72, ANDA + 0.8)),
        r: pista(t, [[0, 7], [0.2, -3], [0.45, 0], [ANDA, 0], [ANDA + 0.1, -4], [ANDA + 0.3, 6], [DURA_LIBRE, 6]]),
      }
      ponCuerpo(q('Lq'), cuerpo)
      actua(q, 'L', {
        gira: pista(t, [[0, 5], [0.2, -4], [0.46, 0], [0.58, 6], [TOQUE, 6], [TOQUE + 0.2, -6], [ANDA - 0.06, -6], [ANDA + 0.12, 2], [DURA_LIBRE, 2]]),
        // mira el aro en su pecho, lo sigue cuando sale volando y luego ve hacia donde va
        mira: pista(t, [[0, [0, 0]], [0.12, [0, -1.5]], [0.44, [0, 0.5]], [0.58, [-0.3, 3.2]], [TOQUE, [-0.3, 3.2]], [TOQUE + 0.22, [-2.8, 0.8]], [ANDA - 0.06, [-2.8, 0.6]], [ANDA + 0.12, [2.8, 0]], [DURA_LIBRE, [2.8, 0]]]),
        abre: pista(t, [[0, 1.55], [0.3, 1.5], [0.52, 1], [TOQUE + 0.04, 1.3], [TOQUE + 0.3, 1], [DURA_LIBRE, 1]]) * (1 - 0.92 * campana(t, 0.46, 0.07)),
        feliz: pista(t, [[0, 0], [ANDA - 0.2, 0], [ANDA - 0.14, 1], [ANDA + 0.02, 1], [ANDA + 0.1, 0], [DURA_LIBRE, 0]]),
        cejas: pista(t, [[0, [-4.5, 0, -4.5, 0]], [0.3, [-4, 0, -4, 0]], [0.58, [-1, -5, -1, 5]], [TOQUE + 0.06, [-3.5, -2, -3.5, 2]], [ANDA, [-1.5, -6, -1.5, 6]], [ANDA + 0.14, [0, 3, 0, -3]], [DURA_LIBRE, [0, 3, 0, -3]]]),
        boca: pista(t, [[0, [0, 0, 0.55]], [0.3, [0, 0, 0.6]], [0.52, [0, 0.3, 0.25]], [0.76, [0, 1, 0]], [TOQUE + 0.06, [0, 0.8, 0.45]], [ANDA - 0.14, [0, 1.25, 0.15]], [ANDA + 0.14, [0, 0.8, 0]], [DURA_LIBRE, [0, 0.8, 0]]]),
        rubor: pista(t, [[0, 0.9], [0.76, 0.5], [ANDA - 0.14, 0.85], [DURA_LIBRE, 0.3]]),
        gota: 0.55 + 0.45 * tramo(t, 0, 0.4),
        resp: pista(t, [[0, 0.03], [0.3, 0.045], [0.7, 0], [DURA_LIBRE, 0]]),
        // la mano sube, apunta al aro, lo toca y baja
        mano: pista(t, [[0, BRAZO_ABAJO], [0.64, BRAZO_ABAJO], [0.85, [34, 0, -71]], [TOQUE, [27, 3, -71], acelera], [TOQUE + 0.08, [33, 1, -71]], [TOQUE + 0.34, BRAZO_ABAJO, acelera], [DURA_LIBRE, BRAZO_ABAJO]]),
        dedo: pista(t, [[0, 0], [0.72, 0], [0.86, 1], [TOQUE + 0.1, 1], [TOQUE + 0.24, 0], [DURA_LIBRE, 0]]),
      })
      veBrazo(q, 'L', tramo(t, 0.64, 0.7) * (1 - tramo(t, TOQUE + 0.28, TOQUE + 0.34)))

      // ── el aro: con el toquecito tiembla, sale volando al centro y crece ──
      const aro = aroLibre(t)
      forma(q('Laro'), circulo(aro.c[0], aro.c[1], aro.radio, 40))
      q('Laro').style.strokeWidth = `${(GROSOR * aro.radio).toFixed(2)}px`
      agita(q('Laro'), 0.6)
      const chispa = golpe(t, TOQUE, 0.2)
      const kc = mezcla(1.5, 0.9, chispa)
      pon(q('Lr'), { x: AQUI[0] + R_CHICO + 4, y: AQUI[1] - 3, sx: kc, o: chispa })
      q('Lr').style.setProperty('--z', kc)
      punto(aro.c, PUNTO * aro.radio * (1 + 0.3 * aro.toque))

      // ── la entrega: la portada pone su aro encima del nuestro y sigue ella ──
      if (t >= ENTREGA && !entregado && alEntregar && yaPaso(DURA_DETALLE + ENTREGA)) {
        const c = aPantalla(aro.c, aro.radio)
        entregado = true
        ve(q('Laro'), 0)
        alEntregar?.({ x: c.x, y: c.y, r: c.largo })
      }
      if (entregado) ve(q('Laro'), 0)
      if (t >= FIN && !acabado && alAcabar && yaPaso(DURA_DETALLE + FIN)) {
        acabado = true
        queueMicrotask(() => alAcabar?.())
      }
    },
  }

  const corto = { planos: [detalle, libre], t0 }
  const lienzo = monta(svg, corto)
  lienzo.grupos.forEach((g, i) => (g.style.display = i ? 'none' : ''))
  lienzo.plano = 0
  detalle.paso(lienzo.q, 0)
  return {
    /** Lo que dura hasta que entrega el aro, en segundos. */
    entrega: DURA_DETALLE + ENTREGA,
    desde(t) {
      corto.t0 = t
      entregado = false
      acabado = false
    },
    destruir() {
      entregado = true
      svg.innerHTML = ''
      svg.remove()
    },
  }
}

/** Cómo se acomoda el lienzo en la pantalla: llena a lo ancho; en vertical va en una franja. */
export function encuadra(svg) {
  const { width, height } = svg.getBoundingClientRect()
  const forma = width / Math.max(1, height)
  svg.setAttribute('preserveAspectRatio', forma >= ANCHO / ALTO || forma < 1.2 ? 'xMidYMid meet' : 'xMidYMid slice')
  // en vertical va en una franja: lo que se sale de ella no se dibuja
  svg.classList.toggle('en-franja', forma < 1.2)
}
