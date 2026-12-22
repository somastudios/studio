import { huella } from './local-negocio-gente.js'
import Trazo from '../core/trazo-vivo.js'
import { alguien, aMedias, aparato, brazo, busto, caja, calvo, cara, celular, deCalle, dePie, deSalida, destello, duda, duermeZ, enFila, ensena, entre, esquinas, JUSTO, L, mano, ondas, PALMA, palomita, ponCelular, PUNO, raya, ruta, SENALA, tiembla, tubo, verBrazo, vive, zeta } from './local-piezas.js'
import { ANAQUEL, en, ponAnaquel, ponLuna, ponReloj, SILLA } from './local-negocio-cosas.js'
import { arana, arco, audifonos, chinos, clienta, cuelgan, delBrazo, escritorio, galan, globo, godin, hoja, letra, mosca, polvo, ponArana, ponMosca, ponPiernas, ponPolvo, ponSentado, ponSudor, regazo, rodadora, sentado, si, sudor, telarana } from './local-negocio-utiles.js'

// Lo que le pasa a un negocio, sea del giro que sea: no contesta a tiempo, el que cotizó no vuelve,
// el de la cita no llega, se acaba y nadie avisa… Cada escena es una función que recibe al giro ya
// vestido (`viste` en local-negocio-utiles.js) y devuelve lo mismo que las de `local-comida.js`,
// más dos cosas: `ya`, la misma escena resuelta, y `cabezas`, dónde está cada quien al empezar.
//
// Quién usa cuál está en `local-negocio-giros.js`.

const { P, D, T, G, mezcla, tramo, suave, frena, acelera, rebota, salto, golpe, pon, traza, ve, forma } = Trazo

// ═══════════════ No contesta a tiempo ═══════════════
/** Los mensajes salen del celular uno tras otro hasta que lo tapan. Solo se le ve la mano. */
export const mensajes = (g) => {
  const X = 258
  const MONTON = [[206, 178], [233, 178], [286, 178], [308, 177], [259, 178], [219, 164], [298, 163], [246, 164], [273, 163], [212, 150], [304, 149], [240, 150], [277, 149], [226, 136], [291, 135], [259, 136], [240, 122], [278, 121], [259, 121], [247, 108], [271, 107], [259, 94]]
  const N = MONTON.length
  const DICE = ['¿Precio?', '¿Hola?', '¿Abren?', '¿Hay?', 'Info', '¿Sigue ahí?', '??', '¿A qué hora?']
  const sale = (i) => 1.95 + 3.7 * Math.pow(i / (N - 1), 0.62)
  const SE_CAE = 7.3
  return {
    cuartos: ['casa'],
    foco: [250, 106, 186],
    dur: 8.8,
    cartel: 4.75,
    nudo: [258, 160],
    amarre: [306, 158],
    lazo: [50, 8],
    ata: [258, 132],
    cabezas: [[X, 78]],
    svg: (k) => alguien(k + 'a', g.quien) + brazo(k + 'ad') + G(k + 'tz', caja(-5.4, -10, 10.8, 10.4, 2, 'ln papel', 0.12) + raya([P.arco(6, -5, 3.4, -80, 80, 5)], 'ln', 0.1)),
    encima: (k) => cuelgan(k) + brazo(k + 'ai') + celular(k + 'ph') + destello(k + 'ti', 13, 20, 8) + MONTON.map((_, i) => globo(k + 'b' + i, letra(DICE[i % DICE.length], 0, 2.4, 5.8), DICE[i % DICE.length].length > 8 ? 36 : 29, 16, i % 2 ? 1 : -1)).join(''),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      const lleno = tramo(t, 2.2, sale(N - 1) + 0.3)
      const cae = tramo(t, SE_CAE, SE_CAE + 0.5)
      const tapa = suave(lleno) * (1 - suave(cae))
      ponLuna(q, 0.12 + 0.72 * tramo(t, 1.6, 7.2))
      const suena = Math.max(golpe(t, 0.8, 0.3), ...MONTON.map((_, i) => golpe(t, sale(i), 0.2)), golpe(t, 6.75, 0.35))
      const c = busto(q, k + 'a', { x: X + 1.4 * tiembla(t, 3.6, 7.2, 5) * tapa, y: 152 + 3 * tapa - 4 * golpe(t, SE_CAE, 0.4) }, {
        ...vive(t, 1, 1 + 0.35 * tapa),
        ...cara({ g: (1 - tramo(t, 1.9, 2.4)) * 0.9 + 0.5 * tramo(t, 8.2, 8.6), s: tapa, p: tramo(t, 2.6, 3.6) * (1 - cae), abre: 0.8 * tapa + 0.5 * golpe(t, SE_CAE + 0.1, 0.8) }),
        mira: t < 0.8 || t > 8.4 ? [2.4, 1.6] : [-3.4, 2.4 - 3 * tapa],
        gira: -4 * tramo(t, 0.8, 1) + 4 * tramo(t, 8.3, 8.7),
        gota: tapa > 0.2 && tapa < 0.98 ? 1 : 0,
        pelo: 0.5 * cae * (1 - tramo(t, 8.2, 8.6)),
      }, true)
      // la mano del celular sube conforme lo van tapando
      const m = ruta(t, [[0, [234, 142]], [2.3, [234, 142]], [4.2, [218, 116]], [5.6, [214, 82]], [SE_CAE, [214, 82]], [SE_CAE + 0.45, [234, 142]]])
      const [hx, hy] = [m[0] + 1.6 * suena * Math.sin(t * 70), m[1]]
      mano(q, k + 'ai', c, -1, [hx, hy + 5], PUNO, -1, JUSTO)
      ponCelular(q, k + 'ph', { x: hx, y: hy - 5, s: 0.62, r: -8 + 9 * suena * Math.sin(t * 60), cara: 0, lado: -1 })
      pon(s('ti'), { x: hx, y: hy - 6, sx: 0.8 + 0.4 * suena, o: suena })
      // y en la otra, un café que ya no se va a tomar
      const sorbo = entre(t, 0.1, 0.35, 0.5, 0.75)
      const [tx, ty] = [mezcla(287, 266, sorbo), mezcla(133, 115, sorbo) + 2 * tapa]
      mano(q, k + 'ad', c, 1, [tx + 4, ty - 2], PUNO, 1)
      pon(s('tz'), { x: tx - 4, y: ty, r: -14 * sorbo })
      ponPiernas(q, k, t, { x: X, y: 152, alto: 0.8, mueve: (1 - tramo(t, 2, 2.4)) * 0.7 + 0.7 * tramo(t, 8.3, 8.7) })
      MONTON.forEach(([fx, fy], i) => {
        const p = tramo(t, sale(i), sale(i) + 0.42)
        const d = acelera(tramo(t, SE_CAE + (N - i) * 0.012, SE_CAE + 0.5 + (N - i) * 0.012))
        const [x, y] = arco(p, [hx, hy - 10], [fx, fy], 20)
        const gira = ((i * 37) % 13) - 6
        pon(s('b' + i), { x: x + (fx - X) * 1.1 * d, y: y + 90 * d, r: gira + (i % 2 ? 40 : -40) * (1 - p) + gira * 9 * d, sx: Math.min(1, 0.2 + 1.2 * p) + 0.12 * golpe(t, sale(i) + 0.4, 0.2), sy: Math.min(1, 0.2 + 1.2 * p) - 0.14 * golpe(t, sale(i) + 0.4, 0.2), o: t > sale(i) && d < 1 ? 1 : 0 })
      })
      // y todavía llega uno más
      if (t > 6.7 && t < SE_CAE) pon(s('b' + (N - 1)), { x: 259 + 3 * Math.sin(t * 40) * golpe(t, 6.75, 0.5), y: 94 - 16 * salto(tramo(t, 6.75, 7.2)), sx: 1 })
    },
    ya: {
      foco: [244, 106, 186],
      celu: [206, 96, 26.6, 47.6],
      quita: ['ti'],
      svg: (k) => palomita(k + 'ok', 0.9) + destello(k + 'tq', 15, 24, 10, 'ln fino ln-azul') + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponLuna(q, 0.45)
        const c = busto(q, k + 'a', { x: X, y: 152 - 3 * golpe(t, 1.05, 0.4) }, { ...vive(t, 1, 1 + 0.3 * (1 - tramo(t, 0.9, 1.1))), ...cara({ s: 0.8 * (1 - tramo(t, 0.7, 1)), g: tramo(t, 0.8, 1.1) }), mira: t < 1.05 ? [-3.4, 0.6] : t < 2.3 ? [3, 1] : [0, 0], gira: 5 * tramo(t, 1.2, 1.5) - 7 * tramo(t, 2.2, 2.5), feliz: t > 1.3 && t < 2.1 ? 1 : 0 }, true)
        // el celular se los traga, ya contestados
        const traga = tramo(t, 0, 0.95)
        const [hx, hy] = [mezcla(214, 226, suave(tramo(t, 1, 1.3))), mezcla(88, 128, suave(tramo(t, 1, 1.3)))]
        MONTON.forEach(([fx, fy], i) => {
          const p = acelera(tramo(t, (N - 1 - i) * 0.036, 0.24 + (N - 1 - i) * 0.036))
          pon(s('b' + i), { x: mezcla(fx, hx, p), y: mezcla(fy, hy - 6, p) - 10 * salto(p), r: 30 * p * (i % 2 ? 1 : -1), sx: 1 - 0.85 * p, o: p < 1 ? 1 : 0 })
        })
        mano(q, k + 'ai', c, -1, [hx, hy + 5], PUNO, -1, JUSTO)
        ponCelular(q, k + 'ph', { x: hx, y: hy - 5, s: 0.62 + 0.1 * salto(traga), r: -8 + 6 * Math.sin(t * 50) * (1 - tramo(t, 0.9, 1)), cara: 0, lado: -1 })
        pon(s('ok'), { x: hx - 4, y: hy - 34 - 4 * salto(tramo(t, 1.0, 1.35)), o: 1 - tramo(t, 2.1, 2.3) })
        traza(s('okt'), suave(tramo(t, 1.0, 1.22)))
        pon(s('tq'), { x: hx, y: hy - 6, sx: 0.8 + 0.4 * tramo(t, 0.98, 1.2), o: golpe(t, 0.98, 0.35) })
        const sorbo = entre(t, 1.35, 1.6, 1.95, 2.2)
        mano(q, k + 'ad', c, 1, [mezcla(291, 270, sorbo), mezcla(131, 113, sorbo)], PUNO, 1)
        pon(s('tz'), { x: mezcla(283, 262, sorbo), y: mezcla(133, 115, sorbo), r: -14 * sorbo })
        ponPiernas(q, k, t, { x: X, y: 152, alto: 0.8, mueve: 0.8 * tramo(t, 1.1, 1.4) })
        ve(s('ph'), 1 - tramo(t, 2.18, 2.22))
        ensena(q, k + 'ze', c, -1, t, 2.3, [226, 124, 0.62], [206, 96, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Pregunta y ya no vuelve ═══════════════
/** «Ahorita vuelvo.» Pasan las horas con la mano arriba, le sale telaraña… y vuelve, por su paraguas. */
export const novuelven = (g) => {
  const ATIENDE = 238
  const MANO = [262, 286] // la que se queda saludando
  return {
    cuartos: ['frente'],
    foco: [158, 291, 262],
    dur: 9.2,
    cartel: 4.7,
    nudo: [238, 340],
    amarre: [284, 338],
    lazo: [48, 8],
    ata: [238, 336],
    cabezas: [[ATIENDE, 256], [150, 262]],
    svg: (k) =>
      // el paragüero
      T(P.poli([[62, 350], [82, 350], [80, 379], [64, 379]], true), { cls: 'ln tapa', amp: 0.2 }) +
      alguien(k + 'a', g.quien) + brazo(k + 'ai') + brazo(k + 'ad') + telarana(k + 'te') +
      G(k + 'pa', T(P.poli([[-3.4, -4], [3.4, -4], [1, 24], [-1, 24]], true), { cls: 'ln cabello', amp: 0.2 }) + raya([L(0, -4, 0, -13, 3), P.arco(3, -13, 3, 180, 350, 5)], 'ln', 0.1)) +
      alguien(k + 'c', deCalle(clienta), 0.4) + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) +
      globo(k + 'gl', letra('Ahorita vuelvo', 0, 2.4, 6.8), 58, 17, -1),
    encima: (k) => g.cosa(k + 'co') + T(P.poli([[206, 317], [240, 317], [240, 320], [206, 320]], true), { cls: 'ln fino tenue', amp: 0.1 }),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponReloj(q, ruta(t, [[1.5, 0], [5.2, 7.6, (x) => suave(x)]]))
      // ella: se va, vuelve por el paraguas y luego llega otro día
      const vx = ruta(t, [[0.25, 150], [1.45, -40, acelera], [5.25, -40], [5.85, 82, frena], [6.75, 82], [7.6, -40, acelera], [8.2, -40], [9.15, 150, frena]])
      const anda = Math.max(si(t, 0.3, 1.45), si(t, 5.25, 5.8), si(t, 6.8, 7.6), si(t, 8.2, 9.05))
      const busca = entre(t, 5.85, 6.05, 6.2, 6.4)
      const lo = entre(t, 6.2, 6.4, 6.6, 6.8) // «aquí estaba»
      const c = dePie(q, k + 'c', { x: vx, s: 0.4, r: (t < 2 || (t > 6.7 && t < 8) ? -5 : 4) * anda + 14 * busca, f: t * 15 * (t < 2 || (t > 6.7 && t < 8) ? -1 : 1), a: 0.8 * anda, o: vx > -39 ? 1 : 0 }, { ...vive(t, 2), ...cara({ g: 0.8, abre: 0.4 * entre(t, 0, 0.1, 0.8, 1) + 0.4 * lo }), mira: t < 0.3 ? [3.6, 0] : busca > 0.3 ? [-2, 3.6] : lo > 0.3 ? [2, -2] : [anda ? (t < 2 || t > 6.7 ? -3.6 : 3.6) : 3.6, 0], gira: 4 * lo })
      const zan = 9 * Math.sin(t * 15) * anda
      const saluda = Math.max(entre(t, 0, 0.15, 1.1, 1.3), entre(t, 6.7, 6.85, 7.4, 7.5))
      mano(q, k + 'ci', c, -1, [vx - 19 - zan, c.y - 4], PUNO, -1)
      mano(q, k + 'cd', c, 1, [mezcla(mezcla(vx + 19 + zan, vx - 8, busca), vx + 27, saluda) + 3 * Math.sin(t * 16) * saluda + 5 * lo, mezcla(mezcla(c.y - 4, 345, busca), c.y - 34, Math.max(saluda, lo))], aMedias(PALMA, saluda), 1)
      if (vx < -39) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      // el paraguas: en su mano cuando se va y cuando llega; si no, en su lugar
      const lleva = Math.max(si(t, 6.2, 7.7), si(t, 8.2, 8.62))
      const deja = tramo(t, 8.62, 8.8)
      pon(s('pa'), lleva ? { x: vx + mezcla(20, 26, lo), y: mezcla(c.y - 2, c.y - 40, lo), r: 8 - 30 * lo } : { x: 72, y: 350 - 12 * salto(deja), r: 8 * Math.sin(t * 20) * golpe(t, 8.8, 0.3), o: t > 7.7 && t < 8.62 ? 0 : 1 })
      pon(s('gl'), { x: Math.max(34, vx + 6), y: 250, sx: rebota(tramo(t, 0.05, 0.3)), r: -3, o: 1 - tramo(t, 1.15, 1.35) })
      // quien atiende: sonríe, espera, se cansa, se ilusiona y se queda igual
      const espera = suave(tramo(t, 1.9, 4.4)) * (1 - tramo(t, 5.28, 5.36))
      const gozo = tramo(t, 5.3, 5.45) * (1 - tramo(t, 6.5, 6.9))
      const vacio = suave(tramo(t, 6.7, 7.4)) * (1 - tramo(t, 8.3, 8.5))
      const brinca = Math.abs(Math.sin(t * 13)) * gozo * (1 - tramo(t, 6, 6.2))
      const a = busto(q, k + 'a', { x: ATIENDE, y: 331 + 5 * espera + 13 * vacio - 5 * brinca, r: 5 * espera - 4 * vacio }, {
        ...vive(t, 5, mezcla(1, 0.42, espera) * (1 - 0.3 * vacio)),
        ...cara({ g: Math.max(1 - tramo(t, 1.8, 3), gozo, tramo(t, 8.4, 8.7)), e: 0.35 * espera, p: vacio, abre: 0.5 * gozo }),
        mira: [-3.8, 0.4 + 1.6 * vacio],
        gira: 7 * espera * (0.6 + 0.4 * Math.sin(t * 1.3)) - 8 * vacio,
        feliz: gozo > 0.6 && t < 6.2 ? 1 : 0,
      }, true)
      const agita = ruta(t, [[0, 14], [1.4, 12], [3.2, 2.5], [4.2, 0], [5.3, 0], [5.4, 16], [6.4, 12], [6.9, 0], [8.3, 0], [8.5, 12]])
      const alto = 1 - 0.36 * espera - vacio
      mano(q, k + 'ad', a, 1, [mezcla(a.x + 24, MANO[0] + 4, alto) + agita * 0.5 * Math.sin(t * 13), mezcla(313, MANO[1], alto) + 10 * espera], aMedias(PALMA, 1 - vacio), 1)
      pon(s('te'), { x: ATIENDE + 27, y: 303, sx: suave(tramo(t, 2.9, 3.8)), r: 4 * Math.sin(t * 2), o: 1 - tramo(t, 5.28, 5.4) })
      // y lo que había escogido, ahí apartado
      const alza = gozo * (1 - tramo(t, 6.1, 6.4))
      mano(q, k + 'ai', a, -1, [a.x - 21, mezcla(313, 296, alza)], PUNO, -1)
      pon(s('co'), { x: 217 - 1 * alza, y: 317 - 27 * alza, r: 8 * Math.sin(t * 14) * alza, sx: 1.05 })
    },
    ya: {
      foco: [170, 291, 240],
      celu: [203, 254, 26.6, 47.6],
      quita: ['gl', 'te', 'pa'],
      svg: (k) =>
        alguien(k + 'n', enFila(chinos), 0.4) +
        G(k + 'av', T(P.poli([[-13, -1], [12, -8], [-3, 7]], true), { cls: 'ln papel', amp: 0.15 }) + raya([L(12, -8, -5, 1, 3)], 'ln tintero', 0.08)) +
        T(D(Array.from({ length: 9 }, (_, i) => [i, 0]), false), { cls: 'ln fino punteada', amp: 0.2, n: k + 'es' }) +
        palomita(k + 'ok', 0.8) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponReloj(q, 0)
        // el mensaje sale volando por la puerta…
        const v = tramo(t, 0.05, 0.75)
        const ruta1 = (p) => [mezcla(222, -30, p), mezcla(292, 268, p) - 26 * Math.sin(p * Math.PI * 1.6)]
        const [ax, ay] = ruta1(acelera(v) * 0.5 + v * 0.5)
        const [bx, by] = ruta1(Math.min(1, acelera(v) * 0.5 + v * 0.5 + 0.03))
        pon(s('av'), { x: ax, y: ay, r: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI - 180, sx: 1, sy: -1, o: v < 1 ? 1 : 0 })
        forma(s('es'), Array.from({ length: 9 }, (_, i) => ruta1(Math.max(0, (acelera(v) * 0.5 + v * 0.5) * (i / 8)))))
        ve(s('es'), v > 0.05 ? 0.7 * (1 - tramo(t, 0.75, 1)) : 0)
        // …y vuelve, con alguien más
        const cx = ruta(t, [[0.8, -40], [1.65, 158, frena]])
        const nx = ruta(t, [[0.95, -46], [1.85, 108, frena]])
        const anda = si(t, 0.8, 1.6)
        const c = dePie(q, k + 'c', { x: cx, s: 0.4, r: 4 * anda, f: t * 16, a: 0.8 * anda, o: cx > -39 ? 1 : 0 }, { ...vive(t, 2), ...cara({ g: 1, abre: 0.4 * entre(t, 1.5, 1.7, 2, 2.2) }), mira: [3.6, 0], feliz: t > 2.2 ? 1 : 0 })
        const toma = suave(tramo(t, 1.75, 2.0))
        const co = [mezcla(217, cx + 27, toma), mezcla(317, 326, toma) - 12 * salto(toma)]
        const zan = 9 * Math.sin(t * 16) * anda
        mano(q, k + 'ci', c, -1, [cx - 19 - zan, c.y - 4], PUNO, -1)
        mano(q, k + 'cd', c, 1, [mezcla(cx + 19 + zan, co[0] - 7, tramo(t, 1.6, 1.8)), mezcla(c.y - 4, co[1] - 8, tramo(t, 1.6, 1.8))], PUNO, 1, JUSTO)
        if (cx < -39) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
        dePie(q, k + 'n', { x: nx, s: 0.4, r: 4 * si(t, 0.95, 1.8), f: t * 15, a: 0.7 * si(t, 0.95, 1.8), o: nx > -45 ? 1 : 0 }, { ...vive(t, 4), ...cara({ g: 1 }), mira: [3.4, 0], gira: 4 * Math.sin(t * 3) })
        const gozo = tramo(t, 0.9, 1.1)
        const a = busto(q, k + 'a', { x: ATIENDE + 8, y: 331 - 3 * Math.abs(Math.sin(t * 11)) * entre(t, 0.9, 1, 1.5, 1.7) }, { ...vive(t, 5), ...cara({ g: 0.5 + 0.5 * gozo, abre: 0.5 * entre(t, 0.95, 1.1, 1.6, 1.8) }), mira: t < 2.3 ? [-3.8, 0] : [0, 0], gira: -4 * gozo + 5 * tramo(t, 2.3, 2.6), feliz: t > 1.1 && t < 1.7 ? 1 : 0 }, true)
        mano(q, k + 'ad', a, 1, [a.x + 23, mezcla(313, 288 + 4 * Math.sin(t * 14), entre(t, 0.9, 1.1, 1.6, 1.8))], aMedias(PALMA, entre(t, 0.9, 1.1, 1.6, 1.8)), 1)
        mano(q, k + 'ai', a, -1, [mezcla(a.x - 21, co[0] + 7, entre(t, 1.6, 1.75, 1.95, 2.1)), 311], PUNO, -1, JUSTO)
        pon(s('co'), { x: co[0], y: co[1], sx: 1.05 })
        pon(s('ok'), { x: cx + 6, y: 256 - 4 * salto(tramo(t, 1.95, 2.25)), o: 1 - tramo(t, 2.9, 3.1) })
        traza(s('okt'), suave(tramo(t, 1.95, 2.15)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [a.x - 20, 304, 0.5], [203, 254, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Aparta y no llega ═══════════════
/** Deja lista la silla y nadie llega. Se sienta una araña: pues a ella la atiende. */
export const planton = (g) => {
  const { posa, y: Y } = g.asiento
  const DUENO = 462
  const trapo = (n) => G(n, T(D([[-9, -5], [0, -7], [9, -5], [10, 5], [2, 9], [-9, 6]]), { cls: 'ln papel', amp: 0.3, n: n + 'f' }))
  return {
    cuartos: ['trabajo'],
    foco: [426, 290, 200],
    dur: 9,
    cartel: 6.5,
    nudo: [462, 352],
    amarre: [434, 350],
    lazo: [30, 7],
    ata: [462, 344],
    cabezas: [[DUENO, 256]],
    svg: (k) =>
      T(P.circ(467, 221, 13, 12), { cls: 'ln tapa', amp: 0.2 }) + G(k + 'rh', T(L(0, 0, 0, -5.6, 2), { cls: 'ln', amp: 0.04 })) + G(k + 'rm', T(L(0, 0, 0, -9, 2), { cls: 'ln fino', amp: 0.04 })) +
      arana(k + 'ar') + G(k + 'ba', T(P.suave([[-7, 1], [0, 3.4], [7, 1], [9, 12], [0, 15], [-9, 12]], true), { cls: 'ln papel', amp: 0.25 })) +
      alguien(k + 'a', g.dePie) + brazo(k + 'ad'),
    encima: (k) => brazo(k + 'ai') + trapo(k + 'tr') + g.cosa(k + 'co') + polvo(k + 'po', 3, 3.4),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      const horas = ruta(t, [[2.7, 0], [6.2, 5.2]])
      pon(s('rh'), { x: 467, y: 221, r: (4 + horas) * 30 })
      pon(s('rm'), { x: 467, y: 221, r: horas * 360 })
      const limpia = 1 - tramo(t, 1.5, 1.65) + tramo(t, 8.7, 8.9)
      const invita = entre(t, 1.6, 1.8, 2.5, 2.7)
      const harto = suave(tramo(t, 3.2, 4.2)) * (1 - tramo(t, 4.95, 5.05))
      const susto = golpe(t, 4.98, 0.6)
      const viste = tramo(t, 5.75, 6.05)
      const rocia = entre(t, 6.4, 6.55, 7.3, 7.45)
      const zapatea = Math.max(0, Math.sin(t * 15)) * entre(t, 2.8, 2.9, 4.6, 4.8)
      const bosteza = entre(t, 3.7, 3.95, 4.25, 4.5)
      const a = dePie(q, k + 'a', { x: DUENO - 4 * limpia, s: 0.42, r: -7 * limpia + 4 * harto - 5 * rocia, f: 1.2 * zapatea, a: 0.35 * zapatea, sube: 6 * susto }, {
        ...vive(t, 3, mezcla(1, 0.5, harto) * (1 - 0.8 * bosteza)),
        ...cara({ g: Math.max(0.7 * limpia, invita, 0.8 * rocia), e: 0.8 * harto + 0.5 * entre(t, 5.2, 5.4, 5.7, 5.9), s: susto, abre: 1.05 * bosteza }),
        mira: limpia > 0.5 ? [-3.4, 3.4] : invita > 0.4 ? [-4.2, 0] : t < 3.4 ? [0.6, -4] : t < 4.95 ? [-3.8, 0.5] : t < 5.25 ? [-3.8, 1.4] : t < 5.7 ? [0, 0] : t < 8.2 ? [-3.8, 2 - 3 * tramo(t, 7.6, 8)] : [-3, 1.5],
        gira: 5 * harto - 5 * bosteza,
      })
      // el trapo: sacude, invita a pasar y acaba de babero de la araña
      const m = ruta(t, [[1.5, [SILLA + 28, posa - 2]], [1.75, [DUENO - 33, 306]], [2.5, [DUENO - 33, 306]], [2.75, [DUENO - 17, 330]], [5.45, [DUENO - 17, 330]], [5.85, [SILLA + 16, posa - 2]], [6.2, [SILLA + 24, posa - 10]], [6.45, [SILLA + 26, posa - 14]], [7.4, [SILLA + 26, posa - 14]], [7.7, [DUENO - 18, 328]], [8.5, [DUENO - 18, 328]], [8.8, [SILLA + 28, posa - 2]]])
      const talla = limpia * Math.sin(t * 17)
      const h = mano(q, k + 'ai', a, -1, [m[0] + 9 * talla, m[1] + 2 * Math.abs(talla)], invita > 0.4 ? PALMA : PUNO, -1, JUSTO)
      const conTrapo = t < 5.85 || t > 7.7
      pon(s('tr'), { x: h[0] - 4, y: h[1] + 6, r: 24 * talla + 8 * Math.sin(t * 3), sx: 0.85, o: conTrapo ? 1 : 0 })
      mano(q, k + 'ad', a, 1, [a.x + mezcla(20, 11, harto), a.y - mezcla(3, 16, harto)], PUNO, 1)
      ponPolvo(q, k + 'po', 3, tramo((t % 0.55) / 0.55, 0, 1) * (limpia > 0.6 ? 1 : 0), SILLA, posa - 2, 20)
      // la única que sí llegó
      const ay = ruta(t, [[3.5, 180], [4.9, posa - 5, (x) => suave(x)], [7.55, posa - 5], [8.3, 170, acelera]])
      const baila = Math.abs(Math.sin(t * 12)) * rocia
      ponArana(q, k + 'ar', t, { x: SILLA, y: ay - 3 * baila + 1.4 * Math.sin(t * 5) * (1 - tramo(t, 4.8, 4.95)), r: 6 * Math.sin(t * 12) * rocia, s: 1.25, o: t > 3.45 && t < 8.3 ? 1 : 0, camina: Math.max(si(t, 3.5, 4.8), si(t, 7.55, 8.3)) })
      pon(s('ba'), { x: SILLA, y: ay + 3 - 3 * baila, sx: rebota(viste) * 1.05, r: 6 * Math.sin(t * 12) * rocia, o: t > 5.75 && t < 8.3 ? 1 : 0 })
      // la atiende como a cualquiera
      pon(s('co'), { x: SILLA + 25, y: posa - 6 + 2 * Math.sin(t * 22) * rocia, r: -14, sx: 0.8, o: t > 6.3 && t < 7.6 ? 1 : 0 })
    },
    ya: {
      foco: [424, 290, 200],
      celu: [434, 252, 26.6, 47.6],
      quita: ['ba', 'co', 'po0', 'po1', 'po2'],
      svg: (k) => sentado(g, k + 'c') + regazo(g, k + 'c') + alguien(k + 'e', deCalle(g.patas ? clienta : g.sienta[0]), 0.4) + brazo(k + 'ei', 0.38) + brazo(k + 'ed', 0.38) + palomita(k + 'ok', 0.85) + destello(k + 'tq', 17, 26, 10, 'ln fino ln-azul') + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        pon(s('rh'), { x: 467, y: 221, r: 120 })
        pon(s('rm'), { x: 467, y: 221, r: 0, sx: 1 + 0.25 * golpe(t, 0.95, 0.4) })
        // la araña ya no tiene lugar
        ponArana(q, k + 'ar', t, { x: SILLA, y: mezcla(posa - 5, 160, acelera(tramo(t, 0.05, 0.5))), s: 1.25, o: t < 0.5 ? 1 : 0, camina: 1 })
        const queda = g.patas
        const ex = ruta(t, [[0.15, 312], [0.8, queda ? 350 : 372, frena]])
        const b = tramo(t, 0.8, 1.05)
        const anda = si(t, 0.15, 0.78)
        const e = dePie(q, k + 'e', { x: queda ? ex : mezcla(ex, SILLA, b), s: 0.4, r: 4 * anda, f: t * 16, a: 0.8 * anda, sube: queda ? 0 : 20 * salto(b), o: queda || b < 0.55 ? 1 : 0 }, { ...vive(t, 2), ...cara({ g: 1 }), mira: [3.6, 0], feliz: queda && t > 1.4 ? 1 : 0 })
        const zan = 9 * Math.sin(t * 16) * anda
        const saluda = entre(t, 0.35, 0.5, 0.7, 0.82)
        mano(q, k + 'ei', e, -1, [e.x - 19 - zan, e.y - 4], PUNO, -1)
        mano(q, k + 'ed', e, 1, [e.x + mezcla(19 + zan, 25, saluda), e.y - mezcla(4, 32, saluda)], aMedias(PALMA, saluda), 1)
        const yaSentado = b >= 0.55 ? 1 : 0
        ponSentado(q, g, k + 'c', t, { x: SILLA, y: Y - 10 * salto(tramo(b, 0.5, 1)) + 3 * golpe(t, 1.05, 0.25), o: yaSentado, mueve: 0.5 }, { ...vive(t, 2), ...cara({ g: 1 }), mira: t < 2.2 ? [3, -0.6] : [0, 0], gira: 4 * Math.sin(t * 2.4), feliz: t > 1.5 && t < 2.2 ? 1 : 0 })
        const listo = tramo(t, 1.05, 1.25)
        const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: -3 * listo }, { ...vive(t, 3), ...cara({ g: 0.4 + 0.6 * tramo(t, 0.3, 0.5) }), mira: t < 2.3 ? [-3.8, 0.6] : [0, 0], gira: -4 * listo })
        mano(q, k + 'ad', a, 1, [a.x + 20, a.y - 3], PUNO, 1)
        const mm = ruta(t, [[0.3, [DUENO - 17, 330]], [0.6, [DUENO - 31, 304]], [1.0, [DUENO - 31, 304]], [1.35, [SILLA + 34, 300]], [2.1, [SILLA + 34, 300]]])
        mano(q, k + 'ai', a, -1, mm, t < 1.05 ? PALMA : PUNO, -1, JUSTO)
        pon(s('tr'), { x: mm[0] - 4, y: mm[1] + 6 + 1.5 * Math.sin(t * 15), r: 14 * Math.sin(t * 15), sx: 0.85, o: t > 1.2 && t < 2.2 ? 1 : 0 })
        pon(s('ok'), { x: SILLA, y: 250 - 4 * salto(tramo(t, 1.15, 1.5)), o: 1 - tramo(t, 2.15, 2.35) })
        traza(s('okt'), suave(tramo(t, 1.15, 1.35)))
        pon(s('tq'), { x: SILLA, y: Y - 28, sx: 0.9 + 0.4 * tramo(t, 1.05, 1.3), o: golpe(t, 1.05, 0.35) })
        ensena(q, k + 'ze', a, -1, t, 2.3, [DUENO - 20, 320, 0.5], [434, 252, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Le quedan a deber ═══════════════
/** Abre la libreta y la lista llega al piso y sigue. Llega uno más: «me lo apunta». */
export const fiado = (g) => {
  const DEBEN = ['Toño  $60', 'Lupe  $85', 'Memo  $300', 'Chelo  $45', 'Güero  $210', 'Mary  $130']
  const [CX, Y0, PISO] = [470, 139, 183]
  const CAE = PISO - Y0
  /** La tira de papel: cuelga del escritorio y se va por el piso. `largo` en unidades. */
  function tira(q, k, t, largo, jala = 0) {
    const baja = Math.min(CAE, largo)
    const corre = Math.max(0, largo - CAE)
    const onda = (y) => 0.9 * Math.sin(y * 0.16 + t * 2)
    const lado = (x) => Array.from({ length: 6 }, (_, i) => [CX + x + onda((baja * i) / 5), Y0 - 1 + (baja * i) / 5])
    forma(q(k + 'ti'), [...lado(-22), ...lado(22).reverse()])
    ve(q(k + 'ti'), largo > 2 ? 1 : 0)
    forma(q(k + 'su'), tubo([0, 0.25, 0.5, 0.75, 1].map((p) => [CX + corre * p, 182 - 1.6 * Math.sin(p * 9 - t * 2) * p]), 5))
    ve(q(k + 'su'), corre > 3 ? 1 : 0)
    pon(q(k + 'rv'), { x: CX, y: Y0 + baja, o: largo > 1 && corre < 1 ? 1 : 0 })
    pon(q(k + 'rs'), { x: CX + corre, y: 178, r: corre * 9, sx: 1 - 0.35 * Math.min(1, corre / 130), o: corre >= 1 ? 1 : 0 })
    DEBEN.forEach((_, i) => {
      const y = Y0 + 7.4 + (i - 1 + jala) * 8.5
      pon(q(k + 'r' + i), { x: CX + onda(y - Y0), y, o: y > Y0 + 4 && y + 3.4 < Y0 + baja ? 1 : 0 })
    })
  }
  return {
    cuartos: ['oficina'],
    foco: [460, 106, 232],
    dur: 9.2,
    cartel: 4.45,
    nudo: [474, 160],
    amarre: [386, 158],
    lazo: [90, 8],
    ata: [474, 138],
    cabezas: [[474, 84]],
    svg: (k) =>
      alguien(k + 'c', deCalle(galan), 0.4) + brazo(k + 'ci', 0.38) + g.cosa(k + 'co') + brazo(k + 'cd', 0.38, { tela: 'ln cabello' }) +
      alguien(k + 'a', g.quien) + escritorio() +
      T(D(Array.from({ length: 12 }, (_, i) => [CX + i, Y0])), { cls: 'ln papel', amp: 0.2, n: k + 'ti' }) +
      DEBEN.map((s, i) => G(k + 'r' + i, letra(s, 0, 2, 5.8))).join('') +
      T(D(Array.from({ length: 10 }, (_, i) => [CX + i, 182])), { cls: 'ln papel', amp: 0.2, n: k + 'su' }) +
      G(k + 'rv', T(P.rect(-24, -4.5, 48, 9, 4), { cls: 'ln papel', amp: 0.15 })) +
      G(k + 'rs', T(P.circ(0, 0, 7, 11), { cls: 'ln papel', amp: 0.15 }) + T(P.suave([[4, 0], [2, 3.4], [-2.4, 2.8], [-3, -0.8], [0, -2.6], [1.6, -0.4]]), { cls: 'ln fino tintero', amp: 0.08 })) +
      G(k + 'ta', T(P.poli([[-24, 0], [24, 0], [23, -10], [-23, -10]], true), { cls: 'ln cabello', amp: 0.2 })) +
      T(P.rect(CX - 25, Y0 - 7, 50, 7.4, 1.5), { cls: 'ln cabello', amp: 0.2 }) +
      brazo(k + 'ad') + G(k + 'pl', T(P.poli([[-1.6, 0], [1.6, 0], [1.6, -15], [-1.6, -15]], true), { cls: 'ln papel', amp: 0.08 }) + T(P.poli([[-1.6, 0], [1.6, 0], [0, 4.4]], true), { cls: 'ln tapa', amp: 0.08 })) +
      destello(k + 'pu', 17, 26, 9) +
      globo(k + 'gl', letra('Me lo apunta', 0, 2.4, 6.6), 52, 17, -1),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      const abre = suave(tramo(t, 0.45, 0.65)) * (1 - suave(tramo(t, 8.3, 8.45)))
      const jala = rebota(tramo(t, 5.55, 5.85))
      const enrolla = suave(tramo(t, 7.6, 8.35))
      tira(q, k, t, (CAE * acelera(tramo(t, 0.6, 0.95)) + 140 * frena(tramo(t, 0.95, 2.1))) * (1 - enrolla) + 4 * golpe(t, 5.55, 0.4), jala)
      pon(s('ta'), { x: CX, y: Y0 - 5, sy: Math.max(0.05, abre), sx: 1 })
      // llega uno más y se lo lleva
      const cx = ruta(t, [[2.75, 306], [3.4, 368, frena], [5, 368], [5.75, 304, acelera]])
      const anda = Math.max(si(t, 2.75, 3.35), si(t, 5, 5.75))
      const pide = entre(t, 3.5, 3.65, 4.6, 4.8)
      const c = dePie(q, k + 'c', { x: cx, piso: 186, s: 0.4, r: 4 * anda * (t < 4 ? 1 : -1) + 4 * pide, f: t * 15 * (t < 4 ? 1 : -1), a: 0.7 * anda, o: cx > 306 ? 1 : 0 }, { ...vive(t, 2), ...cara({ g: 0.9, abre: 0.35 * pide * Math.abs(Math.sin(t * 9)) }), mira: [t < 5 ? 3.8 : -3.6, 0], gira: 5 * pide, feliz: t > 4.7 ? 1 : 0 })
      const [px, py] = [cx - 20, c.y - 22]
      mano(q, k + 'ci', c, -1, [px, py + 6], PUNO, -1)
      pon(s('co'), { x: px - 1, y: py + 3, r: -8, sx: 0.9 })
      mano(q, k + 'cd', c, 1, [mezcla(cx + 19, cx + 32, pide), mezcla(c.y - 4, c.y - 25 + 2 * Math.sin(t * 12), pide)], aMedias(SENALA, pide), 1, JUSTO)
      ve(s('co'), cx > 306 ? 1 : 0)
      if (cx <= 306) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      pon(s('gl'), { x: 396, y: 66, sx: rebota(tramo(t, 3.5, 3.75)), r: -2 + 1.5 * Math.sin(t * 6), o: t > 3.5 ? 1 - tramo(t, 4.8, 5) : 0 })
      // quien lleva la libreta: se asoma a ver hasta dónde llega, lo apunta, hace cuentas y se rinde
      const asoma = entre(t, 1.2, 1.5, 2.5, 2.75)
      const oye = entre(t, 3.3, 3.5, 4.7, 4.9)
      const apunta = entre(t, 4.85, 5.0, 5.5, 5.65)
      const suma = entre(t, 5.9, 6.1, 6.7, 6.8)
      const cabezazo = acelera(tramo(t, 6.75, 6.95)) * (1 - suave(tramo(t, 8.5, 8.8)))
      const a = busto(q, k + 'a', { x: 474 + 5 * asoma, y: 158 + 2 * cabezazo, r: 5 * asoma }, { ...vive(t, 4, (1 + 0.35 * asoma) * (1 - 0.95 * cabezazo)), ...cara({ g: 0.4 * (1 - tramo(t, 0.7, 1)) + 0.4 * tramo(t, 8.8, 9), s: asoma, e: 0.7 * oye + 0.8 * apunta, p: Math.max(suma, cabezazo, 0.4 * tramo(t, 2.5, 2.8)), abre: 0.4 * asoma + 0.3 * suma * Math.abs(Math.sin(t * 8)) }), mira: asoma > 0.4 ? [4, 3] : oye > 0.4 ? [-4.2, -0.5] : [0.4, 3.4], gira: 8 * asoma - 5 * oye + 4 * Math.sin(t * 9) * suma, dy: 26 * cabezazo + 4 * asoma, gota: suma > 0.3 ? 1 : 0 }, true)
      const escribe = Math.max(apunta, 0.9 * suma)
      const w = [mezcla(502, 483, escribe) + 4 * Math.sin(t * 24) * escribe, 134 - 2 * Math.abs(Math.sin(t * 12)) * escribe - 6 * entre(t, 0.4, 0.5, 0.65, 0.8)]
      const m = mano(q, k + 'ad', a, 1, w, PUNO, 1, JUSTO)
      pon(s('pl'), { x: m[0] - 5, y: m[1] + 0.5, r: 26 + 8 * Math.sin(t * 24) * escribe, o: 1 - 0.99 * tramo(cabezazo, 0.5, 0.9) })
      pon(s('pu'), { x: 474, y: 132, sx: 1.2, sy: 0.7, o: golpe(t, 6.95, 0.3) })
    },
    ya: {
      celu: [424, 92, 26.6, 47.6],
      foco: [468, 104, 216],
      quita: ['pu', 'gl', 'cW', 'cia', 'cim', 'cda', 'cdm', 'co'],
      svg: (k) =>
        ['Lupe', 'Memo', 'Beto'].map((x, i) => globo(k + 'pg' + i, letra(x + ' pagó', 0, 2.2, 6.2), 42, 15, 1)).join('') +
        [0, 1, 2].map((i) => G(k + 'mo' + i, T(P.elipse(0, 0, 9, 3, 11), { cls: 'ln papel', amp: 0.12 }))).join('') +
        palomita(k + 'ok', 0.9) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        // la lista se enrolla sola y la libreta se guarda
        tira(q, k, t, 184 * (1 - suave(tramo(t, 0, 0.62))), 1)
        pon(s('ta'), { x: CX, y: Y0 - 5, sy: Math.max(0.05, 1 - suave(tramo(t, 0.6, 0.72))), sx: 1 })
        const cobra = [1.0, 1.3, 1.6]
        const gusto = tramo(t, 0.95, 1.2)
        const a = busto(q, k + 'a', { x: 474, y: 158 - 2 * entre(t, 1, 1.2, 1.8, 2.1) }, { ...vive(t, 4, 1 + 0.25 * entre(t, 0, 0.1, 0.7, 0.9)), ...cara({ s: 0.6 * (1 - tramo(t, 0.6, 0.8)), g: gusto, abre: 0.35 * entre(t, 1, 1.1, 1.6, 1.8) }), mira: t < 0.7 ? [2, 3] : t < 2.2 ? [3.6, -0.6 + 2 * tramo(t % 0.3, 0, 0.3)] : [0, 0], gira: 4 * gusto * Math.sin(t * 4), feliz: t > 1.7 && t < 2.3 ? 1 : 0 }, true)
        mano(q, k + 'ad', a, 1, [mezcla(502, 499, gusto), 134], PUNO, 1, JUSTO)
        ve(s('pl'), 1 - tramo(t, 0.6, 0.7))
        cobra.forEach((ya, i) => {
          pon(s('pg' + i), { x: 536 + (i % 2 ? 6 : 0), y: 74 + i * 18 - 5 * (1 - tramo(t, ya - 0.15, ya + 0.1)), sx: rebota(tramo(t, ya - 0.15, ya + 0.1)), o: t > ya - 0.15 ? 1 - tramo(t, 2.5, 2.7) : 0 })
          const p = tramo(t, ya, ya + 0.34)
          const [x, y] = arco(p, [536, 76 + i * 18], [526, 135 - i * 5], 14)
          pon(s('mo' + i), { x, y: y - 2 * golpe(t, ya + 0.34, 0.2), sx: 1 + 0.2 * golpe(t, ya + 0.34, 0.2), o: t > ya ? 1 : 0 })
        })
        pon(s('ok'), { x: 474, y: 66 - 4 * salto(tramo(t, 1.9, 2.2)), sx: 1.15, o: 1 - tramo(t, 2.7, 2.9) })
        traza(s('okt'), suave(tramo(t, 1.9, 2.1)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [452, 130, 0.5], [424, 92, 1.4], { desde: 2.2, largo: JUSTO })
      },
    },
  }
}

// ═══════════════ Se acaba y nadie avisa ═══════════════
/** Baja la última caja con mucho orgullo: sale una polilla. Mete la cabeza a buscar y se atora. */
export const seacabo = (g) => {
  const DUENO = 526
  const CLIENTE = 448
  const LUGAR = [566, 252] // la repisa de hasta arriba
  return {
    cuartos: ['trabajo'],
    foco: [496, 288, 206],
    dur: 9.4,
    cartel: 3.5,
    nudo: [526, 352],
    amarre: [492, 350],
    lazo: [36, 7],
    ata: [526, 344],
    cabezas: [[DUENO, 256], [CLIENTE, 260]],
    svg: (k) =>
      G(k + 'fa', T(ANAQUEL.map((x) => P.rect(x - 9, 271, 18, 20, 2)), { cls: 'ln ln-rojo punteada', amp: 0.15 })) +
      [292, 332].flatMap((y, j) => ANAQUEL.map((x, i) => en(x, y, g.cosa(k + 'r' + (j * 3 + i))))).join('') +
      alguien(k + 'a', g.dePie),
    encima: (k) =>
      alguien(k + 'c', deCalle(clienta), 0.4) + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) +
      G(k + 'cj', caja(-19, -26, 38, 26, 1.5) + raya([L(-19, -17, 19, -17), L(0, -17, 0, 0, 3)], 'ln fino') + G(k + 'cf0', T(P.poli([[0, 0], [17, 0], [15, -7], [-1, -7]], true), { cls: 'ln tapa', amp: 0.15 })) + G(k + 'cf1', T(P.poli([[0, 0], [-17, 0], [-15, -7], [1, -7]], true), { cls: 'ln tapa', amp: 0.15 }))) +
      brazo(k + 'ai') + brazo(k + 'ad') + polvo(k + 'po', 4, 3.6) +
      G(k + 'pz', G(k + 'pz0', T(P.suave([[0, 0], [7, -7], [11, -2], [6, 3]], true), { cls: 'ln papel', amp: 0.2 })) + G(k + 'pz1', T(P.suave([[0, 0], [-7, -7], [-11, -2], [-6, 3]], true), { cls: 'ln papel', amp: 0.2 })) + T(P.elipse(0, 0, 1.6, 4.4, 8), { cls: 'ln cabello', amp: 0.1 })) +
      globo(k + 'gl', G(k + 'gc', en(0, 9.4, g.cosa(k + 'gx'), 0.82)), 34, 28, 1),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponAnaquel(q, false)
      for (let i = 0; i < 6; i++) ve(s('r' + i), 0)
      // quien vino por algo
      const cx = ruta(t, [[6.1, CLIENTE], [7.1, 308, acelera], [8.4, 308], [9.3, CLIENTE, frena]])
      const anda = Math.max(si(t, 6.1, 7.1), si(t, 8.4, 9.2))
      const mudo = tramo(t, 3, 3.2) // ya vio que no hay
      const reloj = entre(t, 5.15, 5.35, 5.9, 6.05)
      const c = dePie(q, k + 'c', { x: cx, s: 0.4, r: (t < 8 ? -4 : 4) * anda, f: t * 15 * (t < 8 ? -1 : 1), a: 0.8 * anda, o: cx > 309 ? 1 : 0 }, { ...vive(t, 2, 1 + 0.2 * mudo * (1 - tramo(t, 4, 4.5))), ...cara({ g: 1 - mudo + tramo(t, 8.4, 8.6), e: 0.8 * tramo(t, 4.6, 5), s: 0.5 * entre(t, 2.95, 3.05, 3.8, 4.2) }), mira: reloj > 0.4 ? [-2.6, 3.6] : t > 6.1 && t < 8.3 ? [-3.8, 0] : t > 2.95 && t < 3.6 ? [3.4, -3] : [3.8, t > 1.1 && t < 2 ? -2.4 : 0.4], gira: 3 * reloj })
      const zan = 9 * Math.sin(t * 15) * anda
      const pide = entre(t, 0.05, 0.25, 0.9, 1.1)
      mano(q, k + 'ci', c, -1, [mezcla(cx - 19 - zan, cx - 4, reloj), mezcla(c.y - 4, c.y - 21, reloj)], PUNO, -1)
      mano(q, k + 'cd', c, 1, [mezcla(cx + 19 + zan, cx + 29, pide), mezcla(c.y - 4, c.y - 24, pide)], aMedias(SENALA, pide), 1)
      if (cx <= 309) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      const g1 = rebota(tramo(t, 0.05, 0.3)) * (t < 6 ? 1 : 0)
      pon(s('gl'), { x: 436, y: 244 + 5 * tramo(t, 5.2, 6), sx: g1 * (1 - 0.6 * suave(tramo(t, 5.3, 6))), r: 14 * tramo(t, 5.3, 6), o: 1 - tramo(t, 5.7, 6) })
      // la caja: de la repisa a sus manos, luego de cabeza y luego en su cabeza
      const baja = suave(tramo(t, 1.75, 2.35))
      const abre = rebota(tramo(t, 2.65, 2.9)) * (1 - tramo(t, 8.05, 8.2))
      const voltea = suave(tramo(t, 3.6, 3.85))
      const sacudeC = tiembla(t, 3.8, 4.5, 5)
      const mete = suave(tramo(t, 4.85, 5.1))
      const suelta = tramo(t, 7.45, 7.6)
      const guarda = suave(tramo(t, 8.1, 8.6))
      const jalon = tiembla(t, 5.4, 7.45, 3.2)
      const estira = entre(t, 1.3, 1.6, 1.8, 2.2) + entre(t, 8.2, 8.45, 8.6, 8.9)
      const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: 7 * estira + 3 * sacudeC + 6 * jalon, sube: 6 * estira, f: 1.5 * jalon, a: 0.4 * Math.abs(jalon) }, {
        ...vive(t, 3, 1 + 0.35 * golpe(t, 2.95, 0.7)),
        ...cara({ g: 1 - tramo(t, 2.95, 3.05) + 0.6 * entre(t, 4.35, 4.5, 4.8, 4.95), s: entre(t, 2.95, 3.05, 3.7, 4), p: tramo(t, 4, 4.3) * (1 - tramo(t, 8.6, 8.9)) + 0, abre: 0.3 * pide }),
        mira: t < 1.2 ? [-3.8, 0.4] : estira > 0.3 ? [3, -4] : t < 2.95 ? [-1, 3.4] : t < 3.6 ? [-2, -4] : t < 4.35 ? [-1, 3.4] : t < 4.9 ? [-4, 0] : t < 8 ? [-4, 0.6] : [0, 0],
        gira: 4 * sacudeC,
        gota: t > 3.6 && t < 4.9 ? 1 : 0,
      })
      const cab = [a.x + 3 * jalon, a.y - 46] // dónde le queda puesta
      const frente = [a.x - 6, 331]
      const enAire = [a.x - 2 + 6 * sacudeC, 314 + 3 * Math.abs(sacudeC)]
      let [x, y, r] = [mezcla(LUGAR[0], frente[0], baja), mezcla(LUGAR[1], frente[1], baja), 0]
      if (t > 3.6) [x, y, r] = [mezcla(x, enAire[0], voltea), mezcla(y, enAire[1] - 14, voltea), 180 * voltea]
      if (t > 4.8) [x, y] = [mezcla(x, cab[0], mete), mezcla(y, cab[1] - 21, mete)]
      if (t > 4.8) r = 180 + 9 * jalon
      if (t > 7.45) {
        const [bx, by] = arco(suelta, [cab[0], cab[1] - 21], [a.x - 6, 331], 16)
        ;[x, y, r] = [bx, by, 180 + 180 * suelta]
      }
      if (t > 8.05) [x, y, r] = [mezcla(a.x - 6, LUGAR[0], guarda), mezcla(331, LUGAR[1], guarda), 0]
      pon(s('cj'), { x, y, r })
      pon(s('cf0'), { x: -19, y: -26, r: -118 * abre })
      pon(s('cf1'), { x: 19, y: -26, r: 118 * abre })
      // sus manos van donde esté la caja
      const agarra = tramo(t, 1.5, 1.7) * (1 - tramo(t, 8.75, 8.95))
      const claro = entre(t, 0.5, 0.65, 1.1, 1.3)
      const lados = t > 3.6 && t < 7.6 ? 19 : 18
      const my = t > 3.72 && t < 7.55 ? y + 14 : y - 12
      mano(q, k + 'ad', a, 1, [mezcla(a.x + 20, x + lados, agarra), mezcla(a.y - 3, my, agarra)], PUNO, 1, JUSTO)
      const agarraI = Math.max(tramo(t, 2.2, 2.4), 0) * (1 - tramo(t, 8.05, 8.25))
      mano(q, k + 'ai', a, -1, [mezcla(mezcla(a.x - 20, a.x - 7, claro), x - lados, agarraI), mezcla(mezcla(a.y - 3, a.y - 24, claro), my, agarraI)], PUNO, -1, JUSTO)
      // lo único que había
      const v = tramo(t, 2.9, 6.6)
      pon(s('pz'), { x: mezcla(a.x - 6, 470, v) + 24 * Math.sin(v * 11), y: mezcla(300, 204, suave(v)) + 9 * Math.sin(v * 17), r: 18 * Math.sin(v * 13), sx: rebota(tramo(v, 0, 0.08)), o: v > 0 && v < 1 ? 1 - tramo(v, 0.92, 1) : 0 })
      for (const i of [0, 1]) pon(s('pz' + i), { sx: 0.35 + 0.65 * Math.abs(Math.sin(t * 24)) })
      ponPolvo(q, k + 'po', 4, tramo(t, 3.95, 4.7), a.x - 2, 352, 22)
    },
    ya: {
      foco: [486, 288, 212],
      celu: [488, 250, 26.6, 47.6],
      quita: ['fa', 'cW', 'pz', 'po0', 'po1', 'po2', 'po3', 'gl', 'cj', 'cia', 'cim', 'cda', 'cdm'],
      svg: (k) =>
        alguien(k + 'v', deCalle(clienta), 0.4) + brazo(k + 'vi', 0.38) + brazo(k + 'vd', 0.38) + g.cosa(k + 'co') +
        palomita(k + 'ok', 0.85) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponAnaquel(q, false)
        // llega el pedido solo, antes de que falte
        for (let i = 0; i < 6; i++) {
          const p = tramo(t, 0.1 + i * 0.11, 0.38 + i * 0.11)
          pon(s('r' + i), { y: -16 * (1 - acelera(p)), sx: 1 + 0.18 * golpe(t, 0.38 + i * 0.11, 0.2), sy: 1 - 0.2 * golpe(t, 0.38 + i * 0.11, 0.2), o: p > 0 ? 1 : 0 })
        }
        const da = suave(tramo(t, 1.3, 1.75))
        const cx = CLIENTE - 4
        const c = dePie(q, k + 'v', { x: cx, s: 0.4 }, { ...vive(t, 2), ...cara({ g: 1, s: 0.4 * entre(t, 0.2, 0.4, 0.9, 1.1), abre: 0.4 * entre(t, 1.5, 1.7, 2, 2.2) }), mira: t < 1.3 ? [3.8, -1] : t < 2.3 ? [2.4, 2.6] : [3.4, -1.6], feliz: t > 1.8 && t < 2.4 ? 1 : 0 })
        const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: -4 * da * (1 - tramo(t, 2, 2.2)) }, { ...vive(t, 3), ...cara({ g: 0.5 + 0.5 * tramo(t, 0.4, 0.7) }), mira: t < 1.05 ? [3.4, -1] : t < 2.3 ? [-3.8, 0.4] : [0, 0], gira: t < 1.05 ? 4 : -3 })
        const toma = suave(tramo(t, 0.95, 1.2))
        const p0 = [mezcla(a.x - 14, mezcla(a.x - 32, cx + 26, da), toma), mezcla(334, 318, toma)]
        pon(s('co'), { x: p0[0], y: p0[1] + 9, r: 5 * Math.sin(t * 9) * da, o: tramo(t, 1.0, 1.1) })
        mano(q, k + 'ai', a, -1, [mezcla(mezcla(a.x - 20, p0[0] + 8, toma), a.x - 20, tramo(t, 1.8, 2)), mezcla(mezcla(a.y - 3, p0[1], toma), a.y - 3, tramo(t, 1.8, 2))], PUNO, -1, JUSTO)
        mano(q, k + 'ad', a, 1, [a.x + 20, a.y - 3], PUNO, 1)
        mano(q, k + 'vi', c, -1, [cx - 19, c.y - 4], PUNO, -1)
        const pesca = tramo(t, 1.4, 1.7)
        mano(q, k + 'vd', c, 1, [mezcla(cx + 19, p0[0] - 7, pesca), mezcla(c.y - 4, p0[1] + 2, pesca)], PUNO, 1, JUSTO)
        pon(s('ok'), { x: 534, y: 234 - 4 * salto(tramo(t, 0.85, 1.2)), o: 1 - tramo(t, 2.1, 2.3) })
        traza(s('okt'), suave(tramo(t, 0.85, 1.05)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [a.x - 20, 322, 0.5], [488, 250, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ No entra nadie ═══════════════
/** Dormita con una mosca de compañía y cruza una bola de pasto seco. Por fin entra alguien… a preguntar otra cosa. */
export const vacio = (g) => {
  const ATIENDE = 240
  const RADIO = 15
  /** La bola rueda: `x` es dónde va y `bota`, qué tan alto brinca. */
  const rueda = (q, k, t, x, bota = 1, o = 1) => pon(q(k + 'ro'), { x, y: 379 - RADIO - 22 * bota * Math.abs(Math.sin(x * 0.034)), r: (x / RADIO) * 57, sx: 1, sy: 1 - 0.14 * bota * Math.max(0, 1 - 5 * Math.abs(Math.sin(x * 0.034))), o })
  return {
    cuartos: ['frente'],
    foco: [156, 291, 262],
    dur: 9.4,
    cartel: 3.75,
    nudo: [240, 340],
    amarre: [286, 338],
    lazo: [48, 8],
    ata: [240, 336],
    cabezas: [[ATIENDE, 262]],
    svg: (k) => alguien(k + 'a', g.quien) + [0, 1, 2].map((i) => zeta(k + 'z' + i)).join(''),
    encima: (k) => brazo(k + 'ai') + brazo(k + 'ad') + mosca(k + 'mo') + rodadora(k + 'ro', RADIO) + alguien(k + 'c', deCalle(deSalida), 0.4) + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) + globo(k + 'gl', letra('¿Hay un cajero?', 0, 2.4, 6.4), 60, 17, -1),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponReloj(q, ruta(t, [[0, 0], [5.4, 3.4]]))
      const despierta = tramo(t, 5.75, 5.9)
      const gozo = despierta * (1 - tramo(t, 7.05, 7.25))
      const hiela = entre(t, 7.05, 7.2, 8, 8.4)
      const duerme = 1 - Math.max(despierta * (1 - suave(tramo(t, 8.5, 9.2))), entre(t, 2.5, 2.6, 3.3, 3.6))
      const cachetada = golpe(t, 2.66, 0.4)
      // entra: solo quiere saber dónde hay un cajero
      const cx = ruta(t, [[5.35, -40], [6.35, 132, frena], [7.75, 132], [8.75, -42, acelera]])
      const anda = Math.max(si(t, 5.35, 6.25), si(t, 7.75, 8.75))
      const pide = entre(t, 6.5, 6.7, 7.4, 7.6)
      const c = dePie(q, k + 'c', { x: cx, s: 0.4, r: (t < 7 ? 4 : -5) * anda + 4 * pide, f: t * 15 * (t < 7 ? 1 : -1), a: 0.8 * anda, o: cx > -39 ? 1 : 0 }, { ...vive(t, 2), ...cara({ g: 0.6, abre: 0.35 * pide * Math.abs(Math.sin(t * 9)) }), mira: [t > 7.7 ? -3.6 : pide > 0.4 && t % 0.6 < 0.25 ? -3.6 : 3.7, 0], gira: 4 * pide })
      const zan = 9 * Math.sin(t * 15) * anda
      mano(q, k + 'ci', c, -1, [mezcla(cx - 19 - zan, cx - 34, pide), mezcla(c.y - 4, c.y - 26 + 2 * Math.sin(t * 11), pide)], aMedias({ i: 1, r: -14 }, pide), -1, JUSTO)
      mano(q, k + 'cd', c, 1, [cx + 19 + zan, c.y - 4], PUNO, 1)
      if (cx < -39) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      pon(s('gl'), { x: 142, y: 246, sx: rebota(tramo(t, 6.5, 6.75)), r: -2, o: t > 6.5 ? 1 - tramo(t, 7.7, 7.9) : 0 })
      // quien atiende
      const brinca = Math.abs(Math.sin(t * 13)) * entre(t, 5.85, 5.95, 6.4, 6.6)
      const ronca = Math.sin(t * 2.1)
      const senala = entre(t, 7.35, 7.55, 8.1, 8.35)
      const a = busto(q, k + 'a', { x: ATIENDE, y: 331 + 7 * duerme - 6 * brinca + (1.6 * ronca * duerme), r: -6 * duerme - 5 * cachetada }, {
        ...vive(t, 5, 1 - 0.9 * duerme + 0.2 * gozo),
        ...cara({ g: gozo, e: 0.5 * hiela + 0.6 * entre(t, 2.5, 2.6, 3.3, 3.6), p: hiela + 0.4 * tramo(t, 8.3, 8.6), abre: 0.45 * gozo * (1 - tramo(t, 6.4, 6.6)) + 0.28 * duerme * (0.5 + 0.5 * ronca) }),
        mira: t < 3.8 ? [2, -1] : [-3.9, 0.4],
        gira: -9 * duerme + 8 * tiembla(t, 2.62, 3, 6),
        feliz: gozo > 0.7 && t < 6.5 ? 1 : 0,
        dy: 3 * duerme,
      }, true)
      // la barbilla en la mano; con la otra, le tira a la mosca
      const apoya = duerme
      mano(q, k + 'ai', a, -1, [mezcla(a.x - 21, a.x - 11, apoya), mezcla(312, a.y - 33, apoya)], PUNO, -1, (justo) => mezcla(justo, 19.7, apoya))
      const abre = Math.max(gozo * (1 - tramo(t, 6.6, 6.9)), 0)
      const pega = entre(t, 2.5, 2.64, 2.8, 3.1)
      let d = [a.x + 22, 312, PUNO]
      if (pega > 0) d = [mezcla(a.x + 22, a.x + 7, pega), mezcla(312, a.y - 47, pega), aMedias(PALMA, pega)]
      if (abre > 0) d = [mezcla(a.x + 22, a.x + 27, abre) + 3 * Math.sin(t * 15) * abre, mezcla(312, 287, abre), aMedias(PALMA, abre)]
      if (senala > 0) d = [mezcla(a.x + 22, a.x - 30, senala), mezcla(312, 300, senala), aMedias({ i: 1 }, senala)]
      mano(q, k + 'ad', a, 1, d, d[2], senala > 0.3 ? -1 : 1, JUSTO)
      duermeZ(q, k + 'z', t, a.x + 12, a.y - 66, duerme > 0.6 && t < 2.4 ? 1 : 0)
      // la mosca: da vueltas, se le para en la nariz y se salva
      const nariz = [a.x - 1, a.y - 46]
      const posa = entre(t, 1.7, 1.95, 2.58, 2.66)
      const vuelta = [a.x + 24 * Math.sin(t * 3.4), a.y - 58 + 9 * Math.sin(t * 6.8)]
      const lejos = tramo(t, 2.66, 3.7)
      ponMosca(q, k + 'mo', t, { x: mezcla(mezcla(vuelta[0], nariz[0], posa), 150, acelera(lejos)), y: mezcla(mezcla(vuelta[1], nariz[1], posa), 226, lejos) + 9 * Math.sin(t * 13) * lejos, vuela: 1 - posa, o: t < 3.7 ? 1 : tramo(t, 9, 9.3) })
      // y cruza la bola
      const rx = ruta(t, [[2.9, -26], [4.55, 188, frena], [5.7, -30, acelera]])
      rueda(q, k, t, rx, t < 4.55 ? 1 : 0.5, t > 2.9 && t < 5.7 ? 1 : 0)
    },
    ya: {
      foco: [168, 291, 246],
      celu: [204, 252, 26.6, 47.6],
      quita: ['cW', 'cia', 'cim', 'cda', 'cdm', 'gl', 'mo', 'z0', 'z1', 'z2'],
      svg: (k) => [chinos, clienta, godin].map((c, i) => alguien(k + 'n' + i, enFila(c), 0.4)).join('') + destello(k + 'tq', 12, 21, 9) + palomita(k + 'ok', 0.9) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponReloj(q, 0)
        // la bola entra otra vez, choca con los que llegan y sale rodando
        const rx = ruta(t, [[0, 40], [0.42, 96, frena], [0.95, -40, acelera]])
        rueda(q, k, t, rx, 0.7, t < 0.95 ? 1 : 0)
        pon(s('tq'), { x: 90, y: 352, o: golpe(t, 0.42, 0.3), sx: 1 })
        const LUGAR = [166, 118, 70]
        LUGAR.forEach((x, i) => {
          const llega = ruta(t, [[0.22 + i * 0.2, -40 - i * 12], [1.05 + i * 0.22, x, frena]])
          const anda = si(t, 0.22 + i * 0.2, 1 + i * 0.22)
          dePie(q, k + 'n' + i, { x: llega, s: 0.4, r: 4 * anda, f: t * 15 + i, a: 0.75 * anda, o: llega > -39 ? 1 : 0 }, { ...vive(t, i + 1), ...cara({ g: 1, abre: 0.3 * entre(t, 1.3 + i * 0.2, 1.4 + i * 0.2, 1.7 + i * 0.2, 1.9 + i * 0.2) }), mira: [3.6, 0], gira: 4 * Math.sin(t * 2.6 + i * 2), feliz: t > 2 + i * 0.2 ? 1 : 0 })
        })
        const ve1 = tramo(t, 0.4, 0.55)
        const a = busto(q, k + 'a', { x: ATIENDE + 6, y: 331 + 6 * (1 - ve1) - 6 * Math.abs(Math.sin(t * 12)) * entre(t, 0.5, 0.6, 1.3, 1.5) }, { ...vive(t, 5, 0.4 + 0.75 * ve1), ...cara({ g: ve1, s: 0.6 * entre(t, 0.4, 0.5, 0.7, 0.9), abre: 0.5 * entre(t, 0.5, 0.6, 1.4, 1.7) }), mira: t < 2.3 ? [-3.9, 0] : [0, 0], gira: -4 * ve1 + 6 * tramo(t, 2.3, 2.6), feliz: t > 0.9 && t < 1.9 ? 1 : 0 }, true)
        const abre = entre(t, 0.5, 0.7, 1.6, 1.9)
        mano(q, k + 'ai', a, -1, [mezcla(a.x - 21, a.x - 25, abre) - 2 * Math.sin(t * 15) * abre, mezcla(312, 288, abre)], aMedias(PALMA, abre), -1, JUSTO)
        mano(q, k + 'ad', a, 1, [mezcla(a.x + 21, a.x + 25, abre) + 2 * Math.sin(t * 15) * abre, mezcla(312, 288, abre)], aMedias(PALMA, abre), 1, JUSTO)
        pon(s('ok'), { x: 118, y: 250 - 4 * salto(tramo(t, 1.5, 1.85)), sx: 1.1, o: 1 - tramo(t, 2.6, 2.8) })
        traza(s('okt'), suave(tramo(t, 1.5, 1.72)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [a.x - 20, 306, 0.5], [204, 252, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Avisa y nadie se entera ═══════════════
/** Pega el aviso con mucho orgullo. Se cae, alguien lo pisa y se lo lleva en el zapato. */
export const aviso = (g) => {
  const DUENO = 512
  const TABLA = 452
  const papel = (n) => G(n, T(P.poli([[-13, -15], [13, -15], [13, 15], [-13, 15]], true), { cls: 'ln papel', amp: 0.25 }) + letra('¡OJO!', 0, -4, 8) + raya([L(-8.5, 1, 8.5, 1, 2), L(-8.5, 5.4, 8.5, 5.4, 2), L(-8.5, 9.8, 3, 9.8, 2)], 'ln tintero', 0.06))
  return {
    cuartos: ['trabajo'],
    foco: [446, 290, 212],
    dur: 9.4,
    cartel: 6.75,
    nudo: [452, 316],
    amarre: [422, 314],
    lazo: [31, 7],
    ata: [452, 306],
    cabezas: [[DUENO, 256]],
    svg: () => '',
    encima: (k) =>
      // el pizarrón de avisos
      raya([L(TABLA - 20, 306, TABLA - 28, 379), L(TABLA + 20, 306, TABLA + 28, 379), L(TABLA, 306, TABLA, 372)], 'ln') + caja(TABLA - 30, 252, 60, 52, 2) + caja(TABLA - 26, 256, 52, 44, 1, 'ln fino') + caja(TABLA - 32, 303, 64, 5, 1) +
      G(k + 'hu', T(P.rect(TABLA - 13, 262, 26, 30, 1), { cls: 'ln ln-rojo punteada', amp: 0.12 })) +
      alguien(k + 'a', g.dePie) + brazo(k + 'ai') + brazo(k + 'ad') +
      alguien(k + 'b', deCalle(audifonos), 0.4) + brazo(k + 'bi', 0.38) + celular(k + 'bp') + brazo(k + 'bd', 0.38) +
      alguien(k + 'c', deCalle(calvo), 0.4) + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) +
      papel(k + 'pa') + destello(k + 'pu', 17, 26, 10) + duda(k + 'du'),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      const pega = golpe(t, 0.62, 0.35) + golpe(t, 0.95, 0.3)
      const orgullo = suave(tramo(t, 1.2, 1.45)) * (1 - tramo(t, 5.9, 6.0))
      const nota = tramo(t, 6.0, 6.12) * (1 - tramo(t, 7.9, 8.2))
      // el que trae audífonos: pasa, se para enfrente y no ve nada
      const bx = ruta(t, [[1.3, 308], [2.4, 392, frena], [3.75, 392], [5.2, 306, acelera]])
      const andaB = Math.max(si(t, 1.3, 2.3), si(t, 3.75, 5.2))
      const b = dePie(q, k + 'b', { x: bx, s: 0.4, r: (t < 3 ? 4 : -4) * andaB, f: t * 13 * (t < 3 ? 1 : -1), a: 0.7 * andaB, sube: 1.4 * Math.abs(Math.sin(t * 6)) * (1 - andaB), o: bx > 307 ? 1 : 0 }, { ...vive(t, 2, 0.8), ...cara({ g: 0.5 }), mira: [-2, 3.4], gira: 5 * Math.sin(t * 6) })
      const cel = [bx - 13, b.y - 19]
      mano(q, k + 'bi', b, -1, [cel[0], cel[1] + 5], PUNO, -1)
      ponCelular(q, k + 'bp', { x: cel[0], y: cel[1] - 3, s: 0.46, r: -10, cara: 0, lado: -1, o: bx > 307 ? 1 : 0 })
      mano(q, k + 'bd', b, 1, [bx + 19 + 8 * Math.sin(t * 13) * andaB, b.y - 4], PUNO, 1)
      if (bx <= 307) (verBrazo(q, k + 'bi', 0), verBrazo(q, k + 'bd', 0))
      // el que sí pregunta
      const cx = ruta(t, [[4.5, 306], [5.5, 396, frena], [7.6, 396], [8.7, 304, acelera]])
      const andaC = Math.max(si(t, 4.5, 5.4), si(t, 7.6, 8.7))
      const busca = entre(t, 5.7, 5.85, 7, 7.2)
      const c = dePie(q, k + 'c', { x: cx, s: 0.4, r: (t < 6 ? 4 : -4) * andaC + 5 * busca, f: t * 14 * (t < 6 ? 1 : -1), a: 0.75 * andaC, o: cx > 306 ? 1 : 0 }, { ...vive(t, 4), ...cara({ e: 0.5 * busca, p: 0.7 * tramo(t, 7, 7.3), abre: 0.3 * entre(t, 5.4, 5.5, 5.7, 5.8) }), mira: t > 7.5 ? [-3.7, 0.5] : busca > 0.4 ? [3.8, -1.6] : [3.8, 0], gira: 5 * busca * Math.sin(t * 5) })
      const rasca = entre(t, 6.3, 6.5, 7.2, 7.4)
      mano(q, k + 'ci', c, -1, [cx - 19 - 8 * Math.sin(t * 14) * andaC, c.y - 4], PUNO, -1)
      mano(q, k + 'cd', c, 1, [mezcla(cx + 19 + 8 * Math.sin(t * 14) * andaC, cx + 14 + 2 * Math.sin(t * 22), rasca), mezcla(c.y - 4, c.y - 55, rasca)], PUNO, 1)
      if (cx <= 306) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      pon(s('du'), { x: 398, y: 254 - 2 * Math.sin(t * 5), sx: 1.15 * rebota(tramo(t, 5.75, 5.95)), o: t > 5.75 ? 1 - tramo(t, 7.4, 7.6) : 0 })
      // quien avisa: pega, presume, enseña… el pizarrón vacío
      const presenta = entre(t, 5.2, 5.4, 6.0, 6.1)
      const a = dePie(q, k + 'a', { x: DUENO - 6 * (1 - tramo(t, 1.1, 1.4)), s: 0.42, r: -5 * (1 - tramo(t, 1.1, 1.3)) - 3 * presenta, sube: 5 * golpe(t, 6.05, 0.4) }, {
        ...vive(t, 5, mezcla(1, 0.12, orgullo * (1 - presenta * 0)) + 0.35 * nota),
        ...cara({ g: 1 - tramo(t, 5.95, 6.05) + 0.4 * tramo(t, 9, 9.3), s: nota, p: 0.9 * tramo(t, 7.2, 7.7) * (1 - tramo(t, 8.9, 9.2)), abre: 0.5 * nota }),
        mira: t < 1.2 ? [-3.8, -0.6] : nota > 0.3 ? [-4, t < 7 ? -0.4 : 1.4] : [0, 0],
        gira: 5 * orgullo + 3 * Math.sin(t * 2) * orgullo - 6 * nota,
      })
      const saca = tramo(t, 8.5, 8.85) // ahí va otro
      const enTabla = [TABLA, 277]
      const golpea = [TABLA + 6 + 9 * (1 - pega), 276]
      const cadera = [a.x - 15, a.y - 2]
      const cabeza = [a.x - 14, a.y - 47]
      let mi = t < 1.1 ? golpea : cadera
      if (t >= 1.1) mi = [mezcla(golpea[0], cadera[0], orgullo || tramo(t, 1.1, 1.4)), mezcla(golpea[1], cadera[1], orgullo || tramo(t, 1.1, 1.4))]
      if (presenta > 0) mi = [mezcla(cadera[0], TABLA + 38, presenta), mezcla(cadera[1], 284, presenta)]
      if (nota > 0) mi = [mezcla(TABLA + 38, cabeza[0], nota), mezcla(284, cabeza[1], nota)]
      if (t > 7.9) mi = [mezcla(cabeza[0], TABLA + 7, tramo(t, 7.9, 8.9)), mezcla(cabeza[1], 280, tramo(t, 7.9, 8.9))]
      mano(q, k + 'ai', a, -1, mi, t < 1.2 || presenta > 0.4 || nota > 0.4 ? PALMA : PUNO, -1, JUSTO)
      mano(q, k + 'ad', a, 1, [mezcla(a.x + 15, a.x + 14, nota), mezcla(a.y - 2, cabeza[1], nota)], nota > 0.4 ? PALMA : PUNO, 1, JUSTO)
      // el aviso: se le va una tachuela, cae planeando y se pega al zapato
      const suelta = rebota(tramo(t, 2.35, 2.6))
      const cae = tramo(t, 2.75, 3.65)
      const pisa = tramo(t, 3.75, 3.85)
      const pie = Math.max(0, Math.sin(t * 13))
      let [x, y, r, sy] = [enTabla[0], enTabla[1], 24 * suelta, 1]
      if (cae > 0) [x, y, r, sy] = [mezcla(enTabla[0], 398, suave(cae)) + 17 * Math.sin(cae * 9), mezcla(enTabla[1], 375, cae), 24 + 30 * Math.sin(cae * 9), mezcla(1, 0.3, tramo(cae, 0.8, 1))]
      if (pisa > 0) [x, y, r, sy] = [bx + 9 - 6 * pie, 374 - 7 * pie, 16 * pie - 6, 0.42]
      if (t > 8.45) [x, y, r, sy] = [mezcla(a.x - 6, enTabla[0], saca), mezcla(330, enTabla[1], saca), 0, 1]
      pon(s('pa'), { x, y, r, sx: t > 8.45 ? 0.3 + 0.7 * saca : 1, sy: t > 8.45 ? 0.3 + 0.7 * saca : sy, o: (t < 5.2 && x > 318) || t > 8.45 ? 1 : 0 })
      pon(s('pu'), { x: TABLA, y: 277, o: Math.min(1, pega), sx: 1.05 })
      ve(s('hu'), t > 2.8 && t < 8.7 ? 0.35 + 0.65 * nota : 0)
    },
    ya: {
      foco: [438, 290, 222],
      celu: [476, 250, 26.6, 47.6],
      quita: ['pa', 'hu', 'du', 'bW', 'bia', 'bim', 'bda', 'bdm', 'bp', 'cW', 'cia', 'cim', 'cda', 'cdm', 'pu'],
      svg: (k) =>
        ondas(k + 'on') + [clienta, audifonos, calvo].map((c, i) => alguien(k + 'n' + i, deCalle(c), 0.4) + brazo(k + 'n' + i + 'i', 0.38) + celular(k + 'p' + i) + brazo(k + 'n' + i + 'd', 0.38) + globo(k + 'g' + i, letra('¡OJO!', 0, 2.8, 7.4), 32, 17, i === 0 ? 1 : -1) + G(k + 'k' + i, palomita(k + 'q' + i, 0.45))).join('') + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        const toca = 0.45
        const a = dePie(q, k + 'a', { x: DUENO + 8, s: 0.42, r: -3 * golpe(t, toca, 0.4) }, { ...vive(t, 5), ...cara({ g: 0.4 + 0.6 * tramo(t, 0.9, 1.2) }), mira: t < 0.7 ? [-2, 3] : t < 2.3 ? [-3.9, 0.4] : [0, 0], gira: -4 * tramo(t, 0.7, 0.9) })
        const cel = [a.x - 17, a.y - 20]
        mano(q, k + 'ad', a, 1, [mezcla(a.x + 20, cel[0] + 9, entre(t, 0.05, 0.3, 0.6, 0.85)), mezcla(a.y - 3, cel[1] - 1, entre(t, 0.05, 0.3, 0.6, 0.85))], entre(t, 0.05, 0.3, 0.6, 0.85) > 0.4 ? { i: 1, r: -60 } : PUNO, 1, JUSTO)
        // un toque y les llega a todos
        for (const i of [0, 1, 2]) {
          const p = tramo(t, toca + i * 0.08, toca + 0.5 + i * 0.08)
          pon(s('on' + i), { x: a.x - 26 - 60 * p, y: a.y - 26, r: 180, sx: 0.8 + 1.6 * p, o: p > 0 && p < 1 ? 1 - p * p : 0 })
        }
        const LUGAR = [436, 394, 352]
        LUGAR.forEach((x, i) => {
          const llega = 0.78 + i * 0.13
          const ve1 = tramo(t, llega, llega + 0.12)
          const lee = ve1 * (1 - tramo(t, llega + 0.95, llega + 1.1))
          const n = dePie(q, k + 'n' + i, { x, s: 0.4, sube: 4 * golpe(t, llega, 0.3) }, { ...vive(t, i + 1), ...cara({ s: 0.4 * golpe(t, llega, 0.4), g: tramo(t, llega + 0.3, llega + 0.6) }), mira: lee > 0.5 ? [-2, 3.4] : t < llega ? [-2, 3.4] : [3.8, 0], gira: 5 * Math.sin(t * 9) * entre(t, llega + 0.9, llega + 1, llega + 1.5, llega + 1.7), feliz: t > llega + 1 ? 1 : 0 })
          const p = [x - 12, n.y - 20]
          mano(q, k + 'n' + i + 'i', n, -1, [p[0], p[1] + 5], PUNO, -1)
          ponCelular(q, k + 'p' + i, { x: p[0] + 1.5 * Math.sin(t * 60) * golpe(t, llega, 0.3), y: p[1] - 3, s: 0.46, r: -8, cara: 0, lado: -1 })
          mano(q, k + 'n' + i + 'd', n, 1, [x + 19, n.y - 4], PUNO, 1)
          pon(s('g' + i), { x: x + (i === 0 ? -4 : 5), y: 251 - 4 * salto(tramo(t, llega, llega + 0.4)), sx: rebota(tramo(t, llega, llega + 0.22)), o: ve1 })
          pon(s('k' + i), { x: x + (i === 0 ? 11 : 20), y: 243 })
          traza(s('q' + i + 't'), suave(tramo(t, llega + 0.5, llega + 0.7)))
        })
        ensena(q, k + 'ze', a, -1, t, 2.3, [cel[0], cel[1], 0.5], [476, 250, 1.4], { desde: -1, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Todo anda en papeles ═══════════════
/** Jala un expediente de en medio: no era. Otro: tampoco. Al tercero se le viene la torre encima. */
export const papeles = (g) => {
  const X = 456
  const TORRE = 526
  const N = 13
  const SACA = [[5, 0.65], [3, 2.6], [1, 4.4]] // cuál jala y cuándo
  // dónde queda cada quien cuando se cae: lo tapan hasta la nariz
  const CAE = { 0: [527, 135.5, 0], 2: [502, 134.5, -5], 4: [430, 135.5, 3], 6: [470, 135, -3], 7: [446, 129, 7], 8: [488, 128, -9], 9: [421, 128, 13], 10: [467, 122.4, 4], 11: [438, 121.6, -9], 12: [455, 115.8, 5] }
  const SE_VIENE = 5.42
  return {
    cuartos: ['oficina'],
    foco: [462, 104, 226],
    dur: 9,
    cartel: 6.75,
    nudo: [474, 160],
    amarre: [386, 158],
    lazo: [90, 8],
    ata: [474, 138],
    cabezas: [[X, 84]],
    svg: (k) =>
      alguien(k + 'a', g.quien) + escritorio() + brazo(k + 'ai') + brazo(k + 'ad') +
      Array.from({ length: N }, (_, i) => G(k + 'h' + i, T(P.rect(-23, -3.1, 46, 6.2, 1), { cls: i % 3 === 1 ? 'ln cabello' : 'ln papel', amp: 0.18 }) + raya([L(-19, 0, i % 2 ? 6 : 12, 0, 2)], i % 3 === 1 ? 'ln fino' : 'ln tintero', 0.08) + T(P.rect(13, -5.2, 7.4, 3, 0.8), { cls: i % 3 === 1 ? 'ln fino papel' : 'ln fino cabello', amp: 0.08 }))).join('') +
      hoja(k + 'ho', 22, 28, 4) + destello(k + 'pu', 30, 44, 11) + polvo(k + 'po', 4, 4),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      const tumba = tramo(t, SE_VIENE, SE_VIENE + 0.3)
      const alza = suave(tramo(t, 7.85, 8.5)) // y al otro día, otra vez apilada
      // la torre se tambalea más cada vez
      const vaiven = (1 - alza) * (0.5 * golpe(t, 0.95, 1.6) * Math.sin(t * 9) + 0.95 * golpe(t, 2.9, 1.5) * Math.sin(t * 9) + 1.3 * golpe(t, 4.7, 0.8) * Math.sin(t * 9) - 5 * acelera(tramo(t, 4.95, SE_VIENE + 0.05)))
      const jalando = SACA.findIndex(([, a]) => t >= a && t < a + 1.55)
      const [cual, desde] = SACA[Math.max(0, jalando)]
      const u = jalando < 0 ? -1 : t - desde
      const lee = [472, 128]
      const quieta = (i) => {
        const hueco = SACA.reduce((n, [j, a]) => n + (j < i ? acelera(tramo(t, a + 0.42, a + 0.56)) : 0), 0) * (1 - alza)
        const alto = i - hueco
        return [TORRE + (((i * 29) % 7) - 3) * 1.1 + vaiven * alto * alto * 0.055, 135.5 - alto * 6.3, vaiven * alto * 0.35]
      }
      for (let i = 0; i < N; i++) {
        let [x, y, r] = quieta(i)
        const jalada = SACA.find(([j]) => j === i)
        if (jalada && t < 7.85) {
          const v = t - jalada[1]
          const jala = rebota(tramo(v, 0.3, 0.55))
          const tira = tramo(v, 1.12, 1.55)
          if (v > 0.3) [x, y, r] = [mezcla(x, lee[0], jala), mezcla(y, lee[1], jala) + 2 * golpe(v, 0.5, 0.2), -7 * jala]
          if (tira > 0) {
            const [ax, ay] = arco(tira, lee, [326, 62], 44)
            ;[x, y, r] = [ax, ay, -7 - 420 * tira]
          }
        } else if (tumba > 0 && t < 7.85) {
          const p = tramo(t, SE_VIENE + (N - 1 - i) * 0.02, SE_VIENE + 0.3 + (N - 1 - i) * 0.03)
          const [cx, cy, cr] = CAE[i]
          const [ax, ay] = arco(acelera(p), [x, y], [cx, cy], i * 1.6)
          ;[x, y, r] = [ax, ay, mezcla(r, cr, p) + 60 * Math.sin(Math.PI * p) * (i % 2 ? 1 : -1)]
        } else if (alza > 0 && alza < 1) {
          const [cx, cy, cr] = CAE[i] || [500, 40, 200]
          const p = suave(tramo(t, 7.85 + i * 0.02, 8.25 + i * 0.02))
          const [ax, ay] = arco(p, [cx, cy], [x, y], 20)
          ;[x, y, r] = [ax, ay, mezcla(cr, r, p)]
        }
        pon(s('h' + i), { x, y, r, o: jalada && t > jalada[1] + 1.52 && t < 7.86 ? 0 : 1 })
      }
      pon(s('pu'), { x: 456, y: 126, sy: 0.7, o: golpe(t, SE_VIENE + 0.34, 0.3) })
      ponPolvo(q, k + 'po', 4, tramo(t, SE_VIENE + 0.34, SE_VIENE + 1), 456, 128, 46)
      // quien busca
      const mira = jalando >= 0 ? (u < 0.55 ? [4, (95 - quieta(cual)[1]) * -0.06] : u < 1.1 ? [1, 3.4] : [-3.6, -1]) : [t < 0.65 ? 3.4 : 2.6, t < 5 ? -1 : 0]
      const noEs = jalando >= 0 ? entre(u, 0.75, 0.85, 1.05, 1.15) : 0
      const ay = entre(t, 4.98, 5.12, SE_VIENE + 0.1, SE_VIENE + 0.3)
      const enterrado = tramo(t, SE_VIENE + 0.2, SE_VIENE + 0.4) * (1 - tramo(t, 7.9, 8.1))
      const sopla = entre(t, 7.15, 7.25, 7.5, 7.65)
      const a = busto(q, k + 'a', { x: X + 2 * noEs * Math.sin(t * 26), y: 158 + 3 * enterrado, r: jalando >= 0 ? 4 * entre(u, 0.05, 0.3, 0.5, 0.6) : 0 }, {
        ...vive(t, 4, (1 + 0.35 * ay) * (1 - 0.35 * enterrado * (1 - tramo(t, 6.9, 7.1)))),
        ...cara({ g: 0.5 * (1 - tramo(t, 0.9, 1.4)) + 0.5 * tramo(t, 8.5, 8.8), e: (0.3 + 0.35 * Math.max(0, jalando)) * (jalando >= 0 ? 1 : 0), s: ay, p: enterrado, abre: 0.5 * ay + 0.5 * sopla }),
        mira: ay > 0.4 ? [4, -3.6] : enterrado > 0.4 ? [0, t > 6.35 && t < 7.7 ? -4.2 : 0] : mira,
        gira: 7 * noEs * Math.sin(t * 22),
        dy: 0,
      }, true)
      // la derecha jala, la izquierda descansa… y al final las dos quieren parar la torre
      let d = [500, 134]
      if (jalando >= 0) {
        const [tx, ty] = quieta(cual)
        const llega = suave(tramo(u, 0.05, 0.3))
        const trae = rebota(tramo(u, 0.3, 0.55))
        const tira = tramo(u, 1.12, 1.35)
        d = [mezcla(500, tx - 25, llega), mezcla(134, ty + 1, llega)]
        if (trae > 0) d = [mezcla(tx - 25, lee[0] + 20, trae), mezcla(ty + 1, lee[1] + 3, trae)]
        if (tira > 0) d = [mezcla(lee[0] + 20, 446, tira), mezcla(lee[1] + 3, 74, suave(tira))]
        if (u > 1.35) d = [mezcla(446, 500, suave(tramo(u, 1.35, 1.55))), mezcla(74, 134, suave(tramo(u, 1.35, 1.55)))]
      }
      const para = ay
      mano(q, k + 'ad', a, 1, [mezcla(d[0], 496, para), mezcla(d[1], 92, para)], aMedias(PALMA, para), 1, JUSTO)
      mano(q, k + 'ai', a, -1, [mezcla(424, 470, para), mezcla(134, 86, para)], aMedias(PALMA, para), -1, JUSTO)
      // la última hoja, en la cabeza; la sopla y se va
      const baja = tramo(t, 6.0, 6.75)
      const vuela = tramo(t, 7.3, 7.85)
      const sobre = tramo(baja, 0.8, 1)
      pon(s('ho'), {
        x: mezcla(478, X, suave(baja)) + 13 * Math.sin(baja * 9) * (1 - baja) + 30 * vuela * Math.sin(vuela * 5),
        y: mezcla(20, 89, baja) - 82 * frena(vuela),
        r: 26 * Math.sin(baja * 9) * (1 - baja) + 5 + 130 * vuela,
        sy: mezcla(1, 0.42, sobre * (1 - vuela)),
        o: baja > 0 ? 1 - tramo(vuela, 0.7, 1) : 0,
      })
    },
    ya: {
      foco: [464, 104, 218],
      celu: [424, 92, 26.6, 47.6],
      quita: ['pu', 'ho', 'po0', 'po1', 'po2', 'po3'],
      svg: (k) =>
        celular(k + 'ph') + destello(k + 'tq', 15, 24, 10, 'ln fino ln-azul') +
        G(k + 'fi', T(P.poli([[-25, -30], [25, -30], [25, 30], [-25, 30]], true), { cls: 'ln papel', amp: 0.25 }) + (g.giro === 'veterinaria' ? T(huella(-14, -11, 1.5), { cls: 'ln tintero', amp: 0.08 }) + letra('Canela', 9, -12, 8) : T([P.circ(-13, -17, 5, 9), P.arco(-13, -4, 8, 200, 340, 7)], { cls: 'ln tintero', amp: 0.08 }) + letra('Beto', 9, -13, 9)) + raya([L(-18, 3, 18, 3, 2), L(-18, 11, 12, 11, 2), L(-18, 19, 16, 19, 2)], 'ln tintero', 0.08)) +
        palomita(k + 'ok', 0.95) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        const cel = [mezcla(420, 428, suave(tramo(t, 1.1, 1.35))), mezcla(94, 116, suave(tramo(t, 1.1, 1.35)))]
        // los papeles se meten al celular…
        const orden = [12, 11, 10, 9, 8, 7, 6, 4, 2, 0]
        orden.forEach((i, j) => {
          const [cx, cy, cr] = CAE[i]
          const p = acelera(tramo(t, 0.05 + j * 0.075, 0.35 + j * 0.075))
          const [x, y] = arco(p, [cx, cy], [cel[0], cel[1] - 4], 16)
          pon(s('h' + i), { x, y, r: cr * (1 - p) - 40 * p, sx: 1 - 0.8 * p, o: p < 1 ? 1 : 0 })
        })
        for (const i of [1, 3, 5]) ve(s('h' + i), 0)
        const come = si(t, 0.3, 1.1)
        const busca = entre(t, 1.15, 1.3, 1.42, 1.6)
        const gusto = tramo(t, 1.0, 1.25)
        const a = busto(q, k + 'a', { x: X + 4, y: 158 }, { ...vive(t, 4, 1 + 0.3 * (1 - gusto)), ...cara({ s: 0.7 * (1 - tramo(t, 0.8, 1.1)), g: gusto, abre: 0.35 * entre(t, 1.55, 1.65, 1.9, 2.1) }), mira: t < 1.4 ? [-3.8, 1] : t < 2.25 ? [3.6, -2] : [0, 0], gira: 3 * gusto, feliz: t > 1.7 && t < 2.2 ? 1 : 0 }, true)
        mano(q, k + 'ai', a, -1, [cel[0], cel[1] + 6], PUNO, -1, JUSTO)
        ponCelular(q, k + 'ph', { x: cel[0] + 1.2 * come * Math.sin(t * 50), y: cel[1] - 3, s: 0.62 * (1 + 0.1 * come * Math.abs(Math.sin(t * 22))), r: -8, cara: 0, lado: -1 })
        mano(q, k + 'ad', a, 1, [mezcla(mezcla(498, 438, busca), 488, tramo(t, 1.6, 1.8)), mezcla(134, 112, busca)], busca > 0.4 ? { i: 1, r: -60 } : PUNO, 1, JUSTO)
        pon(s('tq'), { x: cel[0], y: cel[1] - 4, sx: 0.8 + 0.4 * tramo(t, 1.4, 1.6), o: golpe(t, 1.4, 0.35) })
        // …y sale el que era
        const sale = rebota(tramo(t, 1.46, 1.8))
        pon(s('fi'), { x: mezcla(cel[0], 520, suave(tramo(t, 1.46, 1.74))), y: mezcla(cel[1], 92, suave(tramo(t, 1.46, 1.74))) - 14 * salto(tramo(t, 1.46, 1.74)) + 1.2 * Math.sin(t * 2.2), r: 4 - 20 * (1 - sale), sx: Math.max(0.05, sale), o: t > 1.46 ? 1 : 0 })
        pon(s('ok'), { x: 540, y: 66, sx: 1.1 })
        traza(s('okt'), suave(tramo(t, 1.8, 2.0)))
        ve(s('ph'), 1 - tramo(t, 2.18, 2.22))
        ensena(q, k + 'ze', a, -1, t, 2.3, [428, 113, 0.62], [424, 92, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Si no está, no sale nada ═══════════════
/** Se acuesta y le marcan. Contesta, se acuesta y le marcan otra vez. Se tapa con todo y cobija. */
export const todoyo = (g) => {
  const X = 121
  const BURO = [186, 146]
  const LLAMA = [1.35, 4.25, 5.35] // cuándo suena
  /** La cobija: `h` es qué tanto la jala hacia arriba y `b` si algo se mueve abajo. */
  function cobija(q, k, h, b = 0) {
    const borde = Array.from({ length: 13 }, (_, i) => {
      const x = 27 + i * 11.5
      const c = Math.exp(-(((x - X) / 25) ** 2))
      return [x, 137 - h * c - b * c * (i % 2 ? 1 : -0.6)]
    })
    forma(q(k + 'co'), [borde[0], ...borde, borde[12], ...esquinas([[168, 180], [24, 180]])])
    forma(q(k + 'cv'), tubo(borde, 9.5))
    return [137 - h * 0.86, 137 - h * 0.86]
  }
  return {
    cuartos: ['casa'],
    foco: [116, 106, 208],
    dur: 9,
    cartel: 6.7,
    nudo: [121, 160],
    amarre: [152, 158],
    lazo: [36, 8],
    ata: [121, 152],
    cabezas: [[X, 96]],
    svg: (k) =>
      alguien(k + 'a', g.quien) +
      T(D(Array.from({ length: 16 }, (_, i) => [i * 9 + 27, 140])), { cls: 'ln tapa', amp: 0.3, n: k + 'co' }) + raya([L(62, 152, 58, 178), L(100, 154, 99, 178), L(138, 152, 141, 178)], 'ln fino tenue') +
      T(D(Array.from({ length: 20 }, (_, i) => [i * 6 + 27, 137])), { cls: 'ln papel', amp: 0.25, n: k + 'cv' }) +
      brazo(k + 'ai') + brazo(k + 'ad') + celular(k + 'ph') + destello(k + 'ti', 14, 22, 9) + [0, 1, 2].map((i) => zeta(k + 'z' + i)).join('') +
      ['¿Dónde está?', '¿Cuánto es?', '¿Abrimos?'].map((x, i) => globo(k + 'g' + i, letra(x, 0, 2.4, 6.6), 48, 17, -1)).join(''),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponLuna(q, 0.12 + 0.76 * tramo(t, 0.4, 8.4))
      // la primera la contesta; a la segunda se tapa; a la tercera, ni así
      const suena = (i, dura) => (t >= LLAMA[i] && t < LLAMA[i] + dura ? 1 : 0)
      const timbre = Math.max(suena(0, 0.6), suena(1, 0.95), suena(2, 1.0))
      const fuerte = suena(2, 1.0)
      const sentado = entre(t, 1.75, 2.0, 3.35, 3.65)
      const harto = entre(t, 6.3, 6.45, 7.5, 7.8)
      const tapado = entre(t, 4.65, 4.9, 6.28, 6.36)
      const habla = entre(t, 2.15, 2.3, 3.0, 3.15)
      const arriba = Math.max(sentado, harto)
      const cansado = tramo(t, 1.4, 1.7) * (1 - tramo(t, 7.9, 8.4))
      const abre = Math.max(entre(t, LLAMA[0], LLAMA[0] + 0.1, 3.4, 3.75), entre(t, LLAMA[1], LLAMA[1] + 0.08, 4.8, 4.95), harto)
      const a = busto(q, k + 'a', { x: X, y: 160 - 13 * arriba + 0.7 * Math.sin(t * 2) + 3 * golpe(t, 3.66, 0.3) + 4 * golpe(t, 7.8, 0.3), r: 3 * habla }, {
        ...vive(t, 3, abre * (1 - 0.42 * cansado * (1 - golpe(t, LLAMA[0], 0.4)))),
        ...cara({ g: 0.55 * (1 - tramo(t, 1.3, 1.5)) + 0.55 * tramo(t, 8.2, 8.6), e: 0.8 * entre(t, 1.5, 1.7, 7.4, 8), s: golpe(t, LLAMA[0], 0.4), p: harto, abre: 0.42 * habla * Math.abs(Math.sin(t * 9)) + 0.16 * (1 - abre) * (0.5 + 0.5 * Math.sin(t * 2)) }),
        mira: harto > 0.3 ? [0, 0.6] : [3.6, 1.4],
        gira: 5 * habla - 3 * (1 - abre) + 3 * harto * Math.sin(t * 2),
        pelo: 0.6 * arriba,
      }, true)
      const lomo = 1.6 * fuerte * Math.sin(t * 60) + 1.2 * tapado * Math.sin(t * 5)
      const [bi] = cobija(q, k, 46 * tapado, lomo)
      duermeZ(q, k + 'z', t, X + 18, 92, (t < 1.3 || (t > 3.8 && t < 4.2) || t > 8.2 ? 1 : 0))
      // el celular en el buró: brinca con cada llamada
      const toma = suave(tramo(t, 1.75, 2.1)) * (1 - suave(tramo(t, 3.05, 3.35)))
      const oreja = [a.x + 20, a.y - 44]
      const enBuro = [BURO[0] + (fuerte ? 7 * tramo(t, LLAMA[2], LLAMA[2] + 1) : t > 6.3 && t < 8.4 ? 7 : 0), BURO[1] - 11 - 5 * timbre * Math.abs(Math.sin(t * 26)) * (1 + 0.6 * fuerte)]
      const [cx, cy] = [mezcla(enBuro[0], oreja[0], toma), mezcla(enBuro[1], oreja[1], toma)]
      ponCelular(q, k + 'ph', { x: cx, y: cy, s: 0.6, r: mezcla(8 * timbre * Math.sin(t * 60), 14, toma), cara: 0, lado: toma > 0.02 ? 1 : 0 })
      pon(s('ti'), { x: cx, y: cy, sx: 0.85 + 0.3 * fuerte + 0.12 * Math.sin(t * 40), o: timbre * (1 - toma) })
      for (const i of [0, 1, 2]) {
        const dice = i === 0 ? entre(t, LLAMA[0] + 0.15, LLAMA[0] + 0.3, 2.95, 3.1) : entre(t, LLAMA[i] + 0.1, LLAMA[i] + 0.25, LLAMA[i] + 0.85, LLAMA[i] + 1)
        pon(s('g' + i), { x: 178 + 2 * i, y: 104 - 8 * i + 1.5 * Math.sin(t * 7), sx: rebota(tramo(t, LLAMA[i] + 0.12, LLAMA[i] + 0.36)), r: 2, o: dice })
      }
      const d = [mezcla(mezcla(150, BURO[0] - 5, suave(tramo(t, 1.6, 1.78))), cx + 1, tramo(t, 1.74, 1.78)), mezcla(mezcla(142, 140, suave(tramo(t, 1.6, 1.78))), cy + 6, tramo(t, 1.74, 1.78))]
      const suelta = suave(tramo(t, 3.35, 3.6))
      const agarra = Math.max(tapado, entre(t, 4.5, 4.62, 6.28, 6.4))
      const der = t < 3.35 ? d : [mezcla(enBuro[0] - 4, 150, suelta), mezcla(enBuro[1] + 6, 142, suelta)]
      mano(q, k + 'ad', a, 1, [mezcla(der[0], X + 19, agarra), mezcla(der[1], bi, agarra)], PUNO, 1, JUSTO)
      mano(q, k + 'ai', a, -1, [mezcla(mezcla(92, X - 19, agarra), X - 14, harto * 0.9), mezcla(mezcla(142, bi, agarra), 108, harto * 0.9)], aMedias(PALMA, 0.6 * harto), -1, JUSTO)
    },
    ya: {
      foco: [122, 104, 206],
      celu: [198, 98, 26.6, 47.6],
      quita: ['ti', 'g0', 'g1', 'g2'],
      svg: (k) => ['¿Abrimos?', '¿Cuánto es?'].map((x, i) => globo(k + 'r' + i, letra(x, -3, 2.4, 6.6) + G(k + 'k' + i, palomita(k + 'q' + i, 0.42)), 54, 17, -1)).join('') + destello(k + 'tq', 13, 20, 9, 'ln fino ln-azul') + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponLuna(q, 0.3 + 0.3 * tramo(t, 0, 3))
        const guino = tramo(t, 2.05, 2.2)
        const a = busto(q, k + 'a', { x: X, y: 160 - 9 * suave(tramo(t, 2.05, 2.35)) + 0.8 * Math.sin(t * 2) }, { ...vive(t, 3, guino), ...cara({ g: 0.5 + 0.5 * tramo(t, 0.7, 1), abre: 0.12 * (1 - guino) * (0.5 + 0.5 * Math.sin(t * 2)) }), mira: t < 2.5 ? [3.4, 0] : [0, 0], gira: -4 * (1 - guino) }, true)
        cobija(q, k, 0, 0)
        duermeZ(q, k + 'z', t + 0.4, X + 18, 92, t < 2 ? 1 : 0)
        // le marcan dos veces y se contesta solo
        const TIMBRA = [0.35, 1.15]
        const suena = TIMBRA.some((a0) => t > a0 && t < a0 + 0.25) ? 1 : 0
        ponCelular(q, k + 'ph', { x: BURO[0], y: BURO[1] - 11 - 3 * suena * Math.abs(Math.sin(t * 26)), s: 0.6, r: 5 * suena * Math.sin(t * 60), cara: 1, lado: 0 })
        TIMBRA.forEach((a0, i) => {
          pon(s('r' + i), { x: 190 - 4 * i, y: 108 - i * 21, sx: rebota(tramo(t, a0 + 0.1, a0 + 0.34)), o: t > a0 + 0.1 ? 1 - tramo(t, 2.35, 2.5) : 0 })
          pon(s('k' + i), { x: 21, y: -0.5 })
          traza(s('q' + i + 't'), suave(tramo(t, a0 + 0.42, a0 + 0.6)))
        })
        pon(s('tq'), { x: BURO[0], y: BURO[1] - 11, o: Math.max(golpe(t, TIMBRA[0] + 0.42, 0.35), golpe(t, TIMBRA[1] + 0.42, 0.35)) })
        const va = suave(tramo(t, 1.95, 2.2))
        mano(q, k + 'ad', a, 1, [mezcla(150, BURO[0], va), mezcla(142, BURO[1] - 5, va)], PUNO, 1, JUSTO)
        mano(q, k + 'ai', a, -1, [92, 142], PUNO, -1, JUSTO)
        ve(s('ph'), 1 - tramo(t, 2.18, 2.22))
        ensena(q, k + 'ze', a, 1, t, 2.3, [BURO[0], BURO[1] - 11, 0.6], [198, 98, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ad' })
      },
    },
  }
}

// ═══════════════ Dos para el mismo lugar ═══════════════
/** Llegan dos a la misma hora y ninguno se baja. Los dos voltean a ver a quien les dio la cita. */
export const doble = (g) => {
  const DUENO = 510
  const Y = g.asiento?.y ?? 0
  // las tiendas no tienen en dónde sentarse: ahí jalan los dos la misma playera o el mismo paquete
  const deTienda = !g.asiento
  const ropa = g.giro === 'ropa'
  const [UNO, OTRO] = { hotel: ['Cuarto 5', 'Cuarto 6'], eventos: ['Sábado', 'Domingo'], veterinaria: ['Lugar 5', 'Lugar 6'], ropa: ['¡Es mía!', '¡Es mía!'] }[g.giro] || (deTienda ? ['¡Es mío!', '¡Es mío!'] : ['5:00', '6:00'])
  const w = Math.max(30, UNO.length * 5.4 + 8)
  const D0 = { hotel: 25, eventos: 17 }[g.giro] || 15 // qué tan pegados quedan
  const agenda = (n) => G(n, T(P.rect(-15, -19, 30, 38, 2), { cls: 'ln cabello', amp: 0.2 }) + T(P.rect(-12, -16, 24, 32, 1), { cls: 'ln fino papel', amp: 0.12 }) + raya([L(-8, -9, 8, -9, 2), L(-8, -2, 5, -2, 2), L(-8, 5, 8, 5, 2), L(-8, 11, 3, 11, 2)], 'ln tintero', 0.06))
  const quienes = [0, 1]
  return {
    cuartos: ['trabajo'],
    foco: [434, 290, 216],
    dur: 9,
    cartel: 5.75,
    nudo: deTienda ? [400, 356] : [400, 352],
    amarre: deTienda ? [364, 354] : [370, 350],
    lazo: [36, 8],
    ata: [400, 344],
    cabezas: [[DUENO, 256], [350, 262], [450, 262]],
    svg: (k) =>
      alguien(k + 'a', g.dePie) + brazo(k + 'ai') + brazo(k + 'ad') + agenda(k + 'ag') +
      // de pie, mientras llegan; y luego los mismos, ya sentados
      (deTienda ? '' : quienes.map((i) => sentado(g, k + 's' + i, i)).join('')),
    encima: (k) =>
      quienes.map((i) => (g.patas ? '' : alguien(k + 'p' + i, deCalle(g.sienta[i]), 0.4) + brazo(k + 'p' + i + 'i', 0.38) + brazo(k + 'p' + i + 'd', 0.38))).join('') +
      (deTienda ? G(k + 'pl', T(D(Array.from({ length: 12 }, (_, i) => [i, 0])), { cls: 'ln papel', amp: 0.3, n: k + 'plf' }) + (ropa ? '' : G(k + 'ci', raya([L(-3, -14, -3, 14), L(3, -14, 3, 14), L(8, 6, 14, 6, 2), L(8, 9, 12, 9, 2)], 'ln tintero', 0.08)))) : quienes.map((i) => regazo(g, k + 's' + i)).join('')) +
      quienes.map((i) => globo(k + 'g' + i, letra(UNO, 0, 2.6, 7.4), w, 18, i ? -1 : 1)).join('') + destello(k + 'tq', 10, 19, 8) + sudor(k + 'su'),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      // llegan al mismo tiempo, uno por cada lado
      const llega = suave(tramo(t, 0, 0.55)) * (1 - suave(tramo(t, 8.35, 8.95)))
      const sube = deTienda ? 0 : tramo(t, 0.6, 0.95) * (1 - tramo(t, 8.0, 8.3))
      const arriba = sube >= 0.55
      const pleito = entre(t, 1.05, 1.3, 7.7, 7.95) * (1 - entre(t, 5.1, 5.2, 6.9, 7.1)) // se detienen a verlo
      const juzga = entre(t, 5.1, 5.25, 6.9, 7.1)
      // empujones: uno gana terreno y luego el otro
      const empuja = 7 * Math.sin((t - 1.1) * 3.6) * pleito + 1.4 * Math.sin(t * 34) * pleito
      const enoja = tramo(t, 1.0, 1.25) * (1 - tramo(t, 7.9, 8.2))
      const caraDe = (i) => ({
        ...vive(t, i + 1, 1 - 0.15 * juzga),
        ...cara({ g: 1 - tramo(t, 0.95, 1.1) + tramo(t, 8.4, 8.7), e: 0.95 * enoja, s: 0.7 * golpe(t, 0.98, 0.5), abre: 0.4 * pleito * Math.abs(Math.sin(t * 8 + i * 1.6)) }),
        mira: juzga > 0.4 ? [4, -0.4] : t > 0.95 && t < 8 ? [i ? -3.8 : 3.8, 0] : [i ? -3 : 3, 0.6],
        gira: (i ? -5 : 5) * pleito * (0.6 + 0.4 * Math.sin(t * 7 + i)) + 4 * juzga,
      })
      for (const i of quienes) {
        const l = i ? 1 : -1
        const fuera = 400 + l * (deTienda ? 46 : mezcla(64, 40, llega))
        if (!g.patas) {
          const anda = Math.max(si(t, 0, 0.5), si(t, 8.35, 8.95))
          const jala = deTienda ? empuja * 0.9 : 0
          const [bx, by] = arco(sube, [fuera, 0], [400 + l * D0, 0], 34)
          const p = dePie(q, k + 'p' + i, { x: bx + jala, s: 0.4, sube: -by + (deTienda ? 0 : 14 * sube), r: l * (deTienda ? 7 * pleito + 0.6 * jala * l : 0), f: t * 14 * -l, a: 0.6 * anda, o: arriba ? 0 : 1 }, caraDe(i))
          if (arriba) (verBrazo(q, k + 'p' + i + 'i', 0), verBrazo(q, k + 'p' + i + 'd', 0))
          else if (deTienda) {
            const orilla = 400 + jala + l * 19
            const dentro = i ? 'i' : 'd'
            const afuera = i ? 'd' : 'i'
            const toma = tramo(t, 0.55, 0.8) * (1 - tramo(t, 8.1, 8.3))
            mano(q, k + 'p' + i + dentro, p, -l, [mezcla(p.x - l * 19, orilla, toma), mezcla(p.y - 4, 322, toma)], PUNO, -l, JUSTO)
            mano(q, k + 'p' + i + afuera, p, l, [mezcla(p.x + l * 19, orilla + l * 3, toma), mezcla(p.y - 4, 331, toma)], PUNO, l, JUSTO)
          } else {
            mano(q, k + 'p' + i + 'i', p, -1, [p.x - 19 - 7 * Math.sin(t * 14) * anda, p.y - 4], PUNO, -1)
            mano(q, k + 'p' + i + 'd', p, 1, [p.x + 19 + 7 * Math.sin(t * 14) * anda, p.y - 4], PUNO, 1)
          }
        }
        if (!deTienda) {
          const x = 400 + l * D0 + empuja
          const codo = 400 + l * D0 * 0.3 + empuja
          // con el codo de adentro se hacen campo; el otro se agarra de donde puede
          const adentro = [codo, Y - 17, PUNO, l]
          const [dx, my] = g.asiento.manos
          const afuera = [x + l * dx * 0.7, my]
          const seSube = g.patas ? tramo(t, 0.5, 0.8) * (1 - tramo(t, 8.0, 8.3)) : 1
          ponSentado(q, g, k + 's' + i, t, { x: g.patas ? mezcla(400 + l * 64, x, seSube) : x, y: Y - 3 * Math.abs(Math.sin(t * 7 + i * 1.5)) * pleito - (g.patas ? 26 * salto(seSube) : 0), r: l * (3 + 3 * pleito) - empuja * 0.6, o: g.patas ? tramo(t, 0.45, 0.55) * (1 - tramo(t, 8.2, 8.3)) : arriba ? 1 : 0, mueve: 0.5 * pleito, suelta: i ? [adentro, afuera] : [afuera, adentro] }, caraDe(i))
        }
        const salta = rebota(tramo(t, 1.05 + i * 0.12, 1.3 + i * 0.12))
        pon(s('g' + i), { x: 400 + l * Math.max(w * 0.56, D0 + 9) + empuja * 0.5, y: (deTienda ? 252 : Y - 84) - 3 * Math.abs(Math.sin(t * 7 + i * 1.5)) * pleito, sx: Math.max(0.05, salta), r: l * 3, o: t > 1.05 + i * 0.12 ? 1 - tramo(t, 7.8, 8.0) : 0 })
      }
      if (deTienda) {
        const est = 0.5 + 0.5 * pleito + 0.12 * Math.sin(t * 34) * pleito
        const c = 400 + empuja * 0.9
        const m = mezcla(12, 22, est)
        if (ropa) forma(s('plf'), [[c - 5, 318], [c - m, 319], [c - m - 1, 334], [c - m + 5, 336 - 3 * est], [c - 7 + est, 334], [c - 7 + 2 * est, 350 - 6 * est], [c + 7 - 2 * est, 350 - 6 * est], [c + 7 - est, 334], [c + m - 5, 336 - 3 * est], [c + m + 1, 334], [c + m, 319], [c + 5, 318]])
        else {
          // el paquete se ladea para el lado del que va ganando
          const [y, ladeo] = [327, 0.16 * empuja * pleito]
          forma(s('plf'), [[-19, -13], [-19, -13], [0, -13], [19, -13], [19, -13], [19, 0], [19, 13], [19, 13], [0, 13], [-19, 13], [-19, 13], [-19, 0]].map(([dx, dy]) => [c + dx, y + dy + (ladeo * dx) / 12]))
          pon(s('ci'), { x: c, y, r: ladeo * 4 })
        }
        ve(s('pl'), tramo(t, 0.5, 0.6) * (1 - tramo(t, 8.2, 8.3)))
      }
      pon(s('tq'), { x: 400, y: (deTienda ? 326 : Y - 40), o: golpe(t, 0.96, 0.3) })
      // a quien se le juntaron: revisa su libreta, los ve, y mejor se esconde
      const nota = golpe(t, 1.15, 0.6)
      const vaYviene = pleito * Math.sin((t - 1.1) * 3.6)
      const esconde = entre(t, 5.7, 5.95, 7.5, 7.8)
      const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: 2 * esconde, sube: 3 * nota }, {
        ...vive(t, 5, 1 + 0.3 * Math.max(nota, juzga)),
        ...cara({ g: 0.8 * (1 - tramo(t, 1.05, 1.2)) + 0.5 * entre(t, 5.2, 5.35, 5.7, 5.8) + 0.8 * tramo(t, 8.4, 8.7), s: Math.max(nota, 0.3 * juzga), p: 0.8 * entre(t, 1.4, 1.8, 8, 8.4), abre: 0.4 * nota }),
        mira: juzga > 0.4 ? [-3.9, -0.4] : t < 1 || t > 8.3 ? [-3.6, 0.4] : [-3.2 + 1.6 * vaYviene, 0.4],
        gira: 5 * vaYviene,
        gota: t > 1.6 && t < 7.8 ? 1 : 0,
      })
      const ag = [mezcla(a.x - 6, a.x, esconde), mezcla(a.y - 16, a.y - 44, esconde)]
      pon(s('ag'), { x: ag[0], y: ag[1] + 1.5 * Math.sin(t * 40) * esconde, r: mezcla(-6, 0, esconde), sx: mezcla(0.8, 1, esconde) })
      mano(q, k + 'ai', a, -1, [ag[0] - 14, ag[1] + 8], PUNO, -1, JUSTO)
      mano(q, k + 'ad', a, 1, [ag[0] + 14, ag[1] + 8], PUNO, 1, JUSTO)
      ponSudor(q, k + 'su', tramo(t, 1.15, 1.65), a.x, a.y - 62)
    },
    ya: {
      foco: [424, 290, 226],
      celu: [476, 250, 26.6, 47.6],
      quita: ['ag', 'g0', 'g1', 'tq', 'su0', 'su1', 'su2', ...(deTienda ? ['pl'] : ['s1W', ...(g.asiento.pies ? ['s1p0', 's1p1'] : []), ...(g.capa || g.patas ? [] : [...delBrazo('s1i'), ...delBrazo('s1d')])]), ...(g.patas ? [] : ['p0', 'p1'].flatMap((n) => [n + 'W', ...delBrazo(n + 'i'), ...delBrazo(n + 'd')]))],
      svg: (k) =>
        alguien(k + 'e', deCalle(g.patas ? clienta : g.sienta[1]), 0.4) + brazo(k + 'ei', 0.38) + brazo(k + 'ed', 0.38) +
        (deTienda ? alguien(k + 'f', deCalle(g.sienta[0]), 0.4) + brazo(k + 'fi', 0.38) + brazo(k + 'fd', 0.38) + g.cosa(k + 'c0') + g.cosa(k + 'c1') : '') +
        [UNO, OTRO].map((x, i) => globo(k + 'h' + i, letra(ropa ? 'La mía' : deTienda ? 'El mío' : x, -4, 2.6, 7.4) + G(k + 'kk' + i, palomita(k + 'q' + i, 0.45)), (deTienda ? 40 : Math.max(30, x.length * 5.4 + 8)) + 14, 18, i ? 1 : -1)).join('') +
        aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        const orden = suave(tramo(t, 0.15, 0.6)) // cada quien a su hora
        const gusto = tramo(t, 0.5, 0.8)
        const contento = (i) => ({ ...vive(t, i + 1), ...cara({ g: gusto, e: 0.7 * (1 - tramo(t, 0.1, 0.4)), abre: 0.35 * entre(t, 0.9 + i * 0.2, 1 + i * 0.2, 1.3 + i * 0.2, 1.5 + i * 0.2) }), feliz: t > 1.2 && t < 2.1 ? 1 : 0, gira: 4 * gusto * Math.sin(t * 2.6 + i * 2) })
        const [xa, xb] = deTienda ? [362, 424] : [400, 350]
        if (deTienda) {
          for (const [n, x, i] of [['f', xa, 0], ['e', xb, 1]]) {
            const p = dePie(q, k + n, { x: mezcla(400 + (i ? 30 : -30), x, orden), s: 0.4 }, { ...contento(i), mira: [1.4, t < 1.4 ? 2 : 0] })
            const [mx, my] = [p.x + 1, p.y - 14]
            pon(s('c' + i), { x: mx, y: my + 8 - 14 * salto(tramo(t, 0.35 + i * 0.12, 0.75 + i * 0.12)), sx: 1.1 * rebota(tramo(t, 0.35 + i * 0.12, 0.7 + i * 0.12)) })
            mano(q, k + n + 'i', p, -1, [mx - 11, my - 8], PUNO, -1)
            mano(q, k + n + 'd', p, 1, [mx + 11, my - 8], PUNO, 1)
          }
        } else {
          ponSentado(q, g, k + 's0', t, { x: mezcla(400 - D0, xa, orden), mueve: 0.6 * gusto }, { ...contento(0), mira: [2.4, 0] })
          const [bx, by] = arco(orden, [400 + D0, 14], [xb, 0], 40)
          const p = dePie(q, k + 'e', { x: bx, s: 0.4, sube: -by, lado: 1 }, { ...contento(1), mira: [3.6, 0] })
          mano(q, k + 'ei', p, -1, [p.x - 19, p.y - 4], PUNO, -1)
          mano(q, k + 'ed', p, 1, [p.x + 19, p.y - 4], PUNO, 1)
        }
        for (const i of quienes) {
          const x = i ? xb : xa
          pon(s('h' + i), { x: x + (i ? -2 : deTienda ? 0 : 6), y: (deTienda ? 250 : i ? 250 : Y - 82) - 4 * salto(tramo(t, 0.7 + i * 0.25, 1.1 + i * 0.25)), sx: Math.max(0.05, rebota(tramo(t, 0.7 + i * 0.25, 0.94 + i * 0.25))), o: t > 0.7 + i * 0.25 ? 1 : 0 })
          pon(s('kk' + i), { x: (deTienda ? 40 : Math.max(30, (i ? OTRO : UNO).length * 5.4 + 8)) / 2 - 2, y: -0.5 })
          traza(s('q' + i + 't'), suave(tramo(t, 1.0 + i * 0.25, 1.18 + i * 0.25)))
        }
        const a = dePie(q, k + 'a', { x: DUENO, s: 0.42 }, { ...vive(t, 5), ...cara({ g: gusto, p: 0.6 * (1 - tramo(t, 0.2, 0.5)) }), mira: t < 2.3 ? [-3.8, 0.2] : [0, 0], gira: -4 * gusto + 5 * tramo(t, 2.3, 2.5), feliz: t > 1.4 && t < 2.1 ? 1 : 0 })
        mano(q, k + 'ai', a, -1, [a.x - 20, a.y - 3], PUNO, -1)
        mano(q, k + 'ad', a, 1, [a.x + 20, a.y - 3], PUNO, 1)
        ensena(q, k + 'ze', a, -1, t, 2.3, [a.x - 18, 318, 0.5], [476, 250, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}
