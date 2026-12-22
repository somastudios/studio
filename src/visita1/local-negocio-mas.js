import Trazo from '../core/trazo-vivo.js'
import { alguien, aMedias, aparato, brazo, busto, caja, calvo, cara, celular, clienta, deCalle, dePie, destello, dobla, duda, duermeZ, ensena, entre, fino, joven, JUSTO, L, mano, ondas, PALMA, palomita, parado, ponCelular, PUNO, raya, ruta, tubo, verBrazo, vive, zeta } from './local-piezas.js'
import { ANAQUEL, cosa, en, ponAnaquel, ponReloj } from './local-negocio-cosas.js'
import { arana, arco, chinos, deSalida, escritorio, galan, globo, godin, letra, mosca, polvo, ponArana, ponMosca, ponPolvo, rodadora, si, telarana } from './local-negocio-utiles.js'

// Más de lo que le pasa a un negocio (la primera mitad está en `local-negocio.js`, con el mismo
// contrato): se cuela quien no pagó, el repartidor se pierde, se llevan cosas mientras cuentan, el
// dinero se va por todos lados, hay mercancía que nadie quiere, cotizar tarda una vida, lo que
// buscan no aparece y el que se va se lleva a los clientes.
//
// Quién usa cuál está en `local-negocio-giros.js`.

const { P, D, T, G, mezcla, tramo, suave, frena, acelera, rebota, salto, golpe, pon, traza, ve, forma } = Trazo

/** Quien atiende, detrás del mostrador. */
const ATIENDE = 240
/** Una mano que no es de nadie que se vea: entra desde `de` y llega hasta `a`. */
const ponAjeno = (q, n, de, a, pose = PUNO, codo = 1, w = 7.6) => dobla(q, n, de, a, codo, Math.hypot(a[0] - de[0], a[1] - de[1]) * 0.53 + 2, w, pose)
/** Un punto de ese mismo brazo: 0 es de donde sale y 1, la muñeca. */
function enBrazo(de, a, codo, p) {
  const [dx, dy] = [a[0] - de[0], a[1] - de[1]]
  const d = Math.hypot(dx, dy) || 0.01
  const h = Math.sqrt((d * 0.53 + 2) ** 2 - (d * d) / 4) * 1.7 * codo
  const c = [de[0] + dx / 2 - (dy / d) * h, de[1] + dy / 2 + (dx / d) * h]
  return [0, 1].map((j) => (1 - p) ** 2 * de[j] + 2 * p * (1 - p) * c[j] + p * p * a[j])
}

/** De canto y de regreso: lo que dura un letrero en voltearse, con el centro en `a`. */
const golpe2 = (t, a, dura = 0.28) => salto(tramo(t, a - dura / 2, a + dura / 2))

// ═══════════════ Se cuela quien no pagó ═══════════════
/** Una hoja de planta: sale de (0, −26), hacia `g` grados, y termina en punta. */
const hojaDe = (g, largo, ancho) => {
  const a = ((g - 90) * Math.PI) / 180
  const pt = (u, v) => [Math.cos(a) * u - Math.sin(a) * v, -26 + Math.sin(a) * u + Math.cos(a) * v]
  return T(P.suave([pt(0, -2), pt(largo * 0.36, -ancho), pt(largo * 0.74, -ancho * 0.74), pt(largo, 0), pt(largo, 0), pt(largo * 0.74, ancho * 0.74), pt(largo * 0.36, ancho), pt(0, 2)], true), { cls: 'ln cabello', amp: 0.4 }) + fino([P.suave([pt(4, 0), pt(largo * 0.5, 0.6), pt(largo * 0.86, 0)])], 'ln fino tenue')
}
/** La planta: (0, 0) es donde se apoya la maceta. Con `ojos` trae a alguien adentro. */
const planta = (n, ojos = true) =>
  (ojos ? [0, 1].map((i) => G(n + 'p' + i, T(P.rect(-3.8, -26, 7.6, 24, 3), { cls: 'ln tapa', amp: 0.2 }) + T(P.suave([[-5, 0], [-5, -4], [-1, -5.6], [5, -4.4], [9, -1.6], [9, 0]], true), { cls: 'ln cabello', amp: 0.15 }))).join('') : '') +
  G(
    n,
    G(n + 'h', [[-64, 47, 9], [64, 47, 9], [-40, 58, 11], [40, 58, 11], [-18, 68, 12], [18, 68, 12], [0, 76, 13]].map((h) => hojaDe(...h)).join('')) +
      G(n + 'fl', T([0, 72, 144, 216, 288].map((g) => P.circ(5.2 * Math.cos((g * Math.PI) / 180), 5.2 * Math.sin((g * Math.PI) / 180), 3.4, 8)), { cls: 'ln fino papel', amp: 0.15 }) + T(P.circ(0, 0, 2.6, 8), { cls: 'ln tapa', amp: 0.1 })) +
      (ojos ? G(n + 'an', T(P.elipse(0, -62, 14.5, 7.4, 14), { cls: 'ln tapa', amp: 0.25 }) + G(n + 'oj', '<ellipse class="lleno" cx="-5.4" cy="0" rx="1.9" ry="2.5"/><ellipse class="lleno" cx="5.4" cy="0" rx="1.9" ry="2.5"/>')) : '') +
      T(P.poli([[-15.5, -22], [15.5, -22], [12, 0], [-12, 0]], true), { cls: 'ln papel', amp: 0.25 }) + T(P.rect(-18.5, -28.5, 37, 7.5, 1.4), { cls: 'ln papel', amp: 0.2 }),
  )
/** `anda` (0 a 1) la levanta y le saca los pies. `mira` va de −1 a 1 y `abre` son sus ojos. */
function ponPlanta(q, n, t, { x, y = 380, anda = 0, mira = 0, abre = 1, r = 0, flor = 0, o = 1, s = 1, ojos = true }) {
  const brinca = 2.4 * Math.abs(Math.sin(t * 13)) * anda
  pon(q(n), { x, y: y - 12 * anda - brinca, r: r + 4 * Math.sin(t * 13) * anda, sx: s, o })
  pon(q(n + 'h'), { r: 1.1 * Math.sin(t * 2.1), ox: 0, oy: -26 })
  pon(q(n + 'fl'), { x: 0, y: -105, sx: rebota(flor), r: 9 * Math.sin(t * 3), o: flor > 0 ? 1 : 0 })
  if (!ojos) return
  const cierra = 1 - 0.92 * Math.max(0, 1 - Math.abs(((t + 0.6) % 2.7) - 1.3) / 0.09)
  pon(q(n + 'oj'), { x: 3.4 * mira, y: -62, sx: 1, sy: Math.max(0.1, abre * cierra) })
  for (const i of [0, 1]) {
    const f = t * 13 + i * Math.PI
    pon(q(n + 'p' + i), { x: x + (i ? 6 : -6) + 6 * Math.sin(f) * anda, y: y - 4 * Math.max(0, Math.cos(f)) * anda, r: -9 * Math.sin(f) * anda, o: anda > 0.25 ? o : 0 })
  }
}
/** La regadera: (0, 0) es de donde se agarra y el pico sale a la izquierda. */
const regadera = (n) =>
  G(n, T(P.poli([[-22, 6], [-43, -7], [-40, -10], [-22, -1]], true), { cls: 'ln tapa', amp: 0.2 }) + T(P.poli([[-46, -4.6], [-39, -14.6]]), { cls: 'ln', amp: 0.15 }) + T(P.poli([[-24, -9], [-3, -9], [-1, 13], [-26, 13]], true), { cls: 'ln tapa', amp: 0.25 }) + raya([P.suave([[-5, -8], [2, -13], [5, -3], [-1, 8]])], 'ln', 0.15))
/** Gotas que caen de (0, 0): `n0`… */
const gotas = (n, k = 4) => Array.from({ length: k }, (_, i) => G(n + i, T(P.suave([[0, -3.4], [1.9, 0.6], [0, 2.4], [-1.9, 0.6]], true), { cls: 'lleno', amp: 0.08 }))).join('')

/** Una planta entra caminando cada vez que nadie la ve. Hasta la riegan. Y pasa. */
export const cuela = (g) => {
  const hotel = g.giro === 'hotel'
  return {
    cuartos: ['frente'],
    foco: [156, 291, 262],
    dur: 9.5,
    cartel: 4.9,
    nudo: [240, 340],
    amarre: [286, 338],
    lazo: [48, 8],
    ata: [240, 336],
    cabezas: [[ATIENDE, 262]],
    svg: (k) => alguien(k + 'a', g.quien),
    encima: (k) =>
      G(k + 'li', T(P.poli([[-15, 0], [-12, -5], [0, -3.4], [12, -5], [15, 0]], true), { cls: 'ln papel', amp: 0.15 }) + raya([L(0, -3.4, 0, 0, 2), L(-9, -2.4, -3, -1.8, 2), L(4, -1.8, 9, -2.4, 2)], 'ln tintero', 0.05)) +
      brazo(k + 'ad') + G(k + 'lp', T(P.poli([[-1.2, 0], [1.2, 0], [1.2, -13], [-1.2, -13]], true), { cls: 'ln fino papel', amp: 0.08 })) +
      planta(k + 'pl') + gotas(k + 'go') + regadera(k + 're') + brazo(k + 'ai'),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponReloj(q, 0)
      const riega = entre(t, 4.15, 4.4, 5.55, 5.8)
      const trae = entre(t, 3.8, 4.05, 5.8, 6.05) // la regadera en la mano
      const alza = Math.max(si(t, 1.42, 2.25), si(t, 3.5, 6.0), si(t, 8.2, 9.3)) // ya no está escribiendo
      const px = ruta(t, [[0, -62], [1.4, 66, (x) => x], [2.45, 66], [3.5, 152, (x) => x], [6.2, 152], [8.1, 372, (x) => x]])
      const anda = Math.max(si(t, 0, 1.4), si(t, 2.45, 3.5), si(t, 6.2, 8.1))
      const flor = tramo(t, 5.35, 5.7)
      ponPlanta(q, k + 'pl', t, {
        x: px,
        anda: t < 1.4 ? 1 - tramo(t, 1.34, 1.4) : t < 3.5 ? tramo(t, 2.45, 2.55) * (1 - tramo(t, 3.44, 3.5)) : tramo(t, 6.2, 6.32),
        mira: t < 1.4 ? 0.9 : t < 2.45 ? (t > 2 ? Math.sin(t * 9) : 0.9) : t < 6 ? 0.9 : t < 6.2 ? -0.9 : 0.9,
        abre: t > 1.4 && t < 1.95 ? 0.06 : riega > 0.4 ? 0.35 : t > 3.5 && t < 4.1 ? 1.25 : 1,
        r: 1.6 * Math.sin(t * 22) * entre(t, 3.5, 3.55, 3.8, 3.95),
        flor,
        o: px > -60 && px < 366 ? 1 : 0,
      })
      const escribe = 1 - alza
      const extrana = si(t, 8.2, 9.3)
      const a = busto(q, k + 'a', { x: ATIENDE, y: 331, r: -4 * riega + 1.2 * Math.sin(t * 6) * extrana }, {
        ...vive(t, 5, 1 - 0.25 * escribe),
        ...cara({ g: Math.max(riega, trae) + 0.3 * tramo(t, 5.4, 5.6) * (1 - tramo(t, 6, 6.2)), e: 0.4 * entre(t, 1.5, 1.7, 2.1, 2.3) + 0.3 * extrana, abre: 0.4 * entre(t, 3.52, 3.62, 3.8, 3.95) }),
        mira: escribe ? [1.6, 3.4] : extrana ? [t < 8.7 ? -3.8 : 3.8, 1.4] : [-3.9, t < 3 ? 0.6 : 1.2],
        gira: escribe ? 4 : -4 * (1 - extrana),
        feliz: t > 5.4 && t < 6 ? 1 : 0,
      }, true)
      // escribe en su cuaderno
      const traza1 = Math.sin(t * 15) * escribe
      const md = [a.x + 18 + 4 * traza1, 309 - 1.4 * Math.abs(Math.sin(t * 30)) * escribe]
      mano(q, k + 'ad', a, 1, md, PUNO, 1, JUSTO)
      pon(s('li'), { x: ATIENDE + 10, y: 316 })
      pon(s('lp'), { x: md[0] - 5, y: 315, r: 26, o: 1 })
      // la regadera sale de abajo del mostrador
      const mi = [mezcla(a.x - 21, a.x - 29, trae), mezcla(mezcla(312, 330, entre(t, 3.6, 3.75, 3.8, 3.95)), 283 - 5 * riega, trae)]
      mano(q, k + 'ai', a, -1, mi, PUNO, -1, JUSTO)
      pon(s('re'), { x: mi[0], y: mi[1] - 3, r: -33 * riega + 1.5 * Math.sin(t * 9) * riega, sx: rebota(tramo(t, 3.84, 4.05)), o: trae > 0.12 ? 1 : 0 })
      for (let i = 0; i < 4; i++) {
        const p = (t * 1.9 + i / 4) % 1
        pon(s('go' + i), { x: mi[0] - 43 - 5 * p, y: mi[1] + 17 + 26 * p * p, o: riega > 0.8 ? 1 - tramo(p, 0.8, 1) : 0 })
      }
    },
    ya: {
      foco: [158, 291, 256],
      celu: [204, 252, 26.6, 47.6],
      quita: ['li', 'lp', 're', 'go0', 'go1', 'go2', 'go3', 'pl', 'plp0', 'plp1'],
      svg: (k) => ondas(k + 'on') + planta(k + 'mt', false) + alguien(k + 'c', deCalle(hotel ? deSalida : joven), 0.4) + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) + planta(k + 'px') + G(k + 'mo', T(P.circ(0, 0, 5.6, 10), { cls: 'ln papel', amp: 0.15 }) + letra('$', 0, 2.6, 7.4)) + globo(k + 'g0', letra(hotel ? 'Sin registro' : 'Venció ayer', 0, 2.5, 7), 54, 17, 1) + globo(k + 'g1', letra(hotel ? 'Registrada' : 'Al día', -6, 2.5, 7) + G(k + 'gk', palomita(k + 'gq', 0.42)), hotel ? 58 : 46, 17, 1) + celular(k + 'cp') + brazo(k + 'cb') + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponReloj(q, 0)
        const suena = 0.28 // suena el celular y ya sabe quién es
        const cae = tramo(t, 0.72, 0.98) // se quita la planta de encima
        const px = ruta(t, [[0, -40], [0.55, 112, frena]])
        ponPlanta(q, k + 'px', t, { x: px, anda: Math.max(1 - tramo(t, 0.5, 0.56), 0.9 * si(t, 0.5, 0.8)), mira: 0.9, abre: t > suena + 0.1 ? 1.35 : 1, r: 2.4 * Math.sin(t * 40) * si(t, 0.42, 0.74), o: cae < 0.4 ? 1 : 0 })
        const c = dePie(q, k + 'c', { x: 112 + 4 * cae, s: 0.4, o: cae >= 0.4 ? 1 : 0, sube: 3 * salto(cae) }, { ...vive(t, 2), ...cara({ g: tramo(t, 1.75, 1.95), p: 0.7 * (1 - tramo(t, 1.7, 1.9)), s: 0.5 * entre(t, 0.8, 0.9, 1.1, 1.2) }), mira: [3.7, t < 1.2 ? 0.4 : -0.6], feliz: t > 1.95 && t < 2.5 ? 1 : 0 })
        const baja = suave(tramo(t, 0.9, 1.15))
        const mx = mezcla(112, 76, baja)
        ponPlanta(q, k + 'mt', t, { x: mx, y: mezcla(372, 380, baja) - 5 * salto(baja), anda: 0, o: cae >= 0.4 ? 1 : 0, s: 0.86, ojos: false })
        mano(q, k + 'ci', c, -1, [c.x - 22, c.y - 6 + 4 * (1 - baja)], PUNO, -1)
        const paga = entre(t, 1.25, 1.42, 1.65, 1.85)
        mano(q, k + 'cd', c, 1, [mezcla(c.x + 19, c.x + 32, paga), mezcla(c.y - 4, c.y - 24, paga)], aMedias(PALMA, paga), 1)
        if (cae < 0.4) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
        // él: lo ve en su celular
        const a = busto(q, k + 'a', { x: ATIENDE, y: 331 }, { ...vive(t, 5), ...cara({ g: 0.35 + 0.65 * tramo(t, 1.7, 1.9), s: 0.4 * golpe(t, suena, 0.4) }), mira: t < suena + 0.25 ? [-1.6, 3.2] : t < 2.3 ? [-3.8, 0.6] : [0, 0], gira: -4 * tramo(t, 0.5, 0.65) * (1 - tramo(t, 2.3, 2.5)) }, true)
        const cel = [a.x - 21 + 1.6 * Math.sin(t * 70) * golpe(t, suena, 0.4), a.y - 28]
        mano(q, k + 'cb', a, -1, [cel[0], cel[1] + 7], PUNO, -1)
        ponCelular(q, k + 'cp', { x: cel[0], y: cel[1], s: 0.5, r: -8, cara: 0, lado: -1, o: t < 2.2 ? 1 : 0 })
        verBrazo(q, k + 'ai', 0)
        mano(q, k + 'ad', a, 1, [a.x + 21, 312], PUNO, 1, JUSTO)
        for (const i of [0, 1, 2]) {
          const p = tramo(t, suena + i * 0.09, suena + 0.5 + i * 0.09)
          pon(s('on' + i), { x: cel[0] - 7 - 26 * p, y: cel[1] - 3, r: 180, sx: 0.7 + 1.1 * p, o: p > 0 && p < 1 ? 1 - p * p : 0 })
        }
        // la cuenta: vencía ayer, paga ahí mismo y queda al día
        const va = tramo(t, 1.42, 1.78)
        const [bx, by] = arco(suave(va), [c.x + 32, c.y - 30], [cel[0] - 2, cel[1] - 5], 26)
        pon(s('mo'), { x: bx, y: by, r: 300 * va, o: va > 0 && va < 1 ? 1 : 0 })
        const cambia = tramo(t, 1.78, 1.9)
        const gx = 104
        pon(s('g0'), { x: gx, y: 246, sx: rebota(tramo(t, 0.62, 0.86)) * (1 - 0.4 * cambia), o: t > 0.62 ? 1 - cambia : 0 })
        pon(s('g1'), { x: gx, y: 246 - 3 * salto(tramo(t, 1.84, 2.1)), sx: rebota(tramo(t, 1.84, 2.06)), o: t > 1.84 ? 1 : 0 })
        pon(s('gk'), { x: hotel ? 20 : 14, y: 0.6 })
        traza(s('gqt'), suave(tramo(t, 1.98, 2.18)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [cel[0], cel[1], 0.5], [204, 252, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'cb' })
      },
    },
  }
}

// ═══════════════ El pedido anda perdido ═══════════════
/** El mapa del repartidor: cuatro dobleces, la ruta y la cruz. (0, 0) es su centro. */
const mapa = (n) =>
  G(
    n,
    T(P.poli([[-32, -17], [-16, -21], [0, -17], [16, -21], [32, -17], [32, 17], [16, 21], [0, 17], [-16, 21], [-32, 17]], true), { cls: 'ln papel', amp: 0.35 }) +
      raya([L(-16, -21, -16, 21), L(0, -17, 0, 17), L(16, -21, 16, 21)], 'ln tintero tenue', 0.12) +
      T(P.suave([[-27, 9], [-20, 2], [-12, 8], [-5, -4], [4, 3], [10, -7], [17, -5]]), { cls: 'ln tintero punteada', amp: 0.15 }) +
      T([L(19, -11, 27, -3), L(27, -11, 19, -3)], { cls: 'ln ln-rojo', amp: 0.15 }),
  )
/** La mochila cuadrada de los repartidores, a la espalda; (0, 0) es la cintura de quien la trae. */
const mochila = (n) => G(n, T(P.rect(-23, -36, 46, 41, 4), { cls: 'ln cabello', amp: 0.3 }) + raya([L(-23, -26, 23, -26)], 'ln fino tenue'))
/** Una paloma parada; (0, 0) son sus patas. */
const paloma = (n) =>
  G(
    n,
    raya([L(-1.5, 0, -1.5, -4, 2), L(2, 0, 2, -4, 2)], 'ln fino', 0.06) +
      T(P.suave([[-13, -7], [-19, -9], [-10, -4], [1, -3.4], [8, -7], [8, -13], [2, -14.4], [-6, -11]], true), { cls: 'ln papel', amp: 0.2 }) +
      raya([P.suave([[-9, -8], [-2, -7], [2, -10]])], 'ln tintero', 0.08) +
      G(n + 'c', T(P.circ(0, 0, 4.6, 10), { cls: 'ln papel', amp: 0.15 }) + T(P.poli([[4, -1], [9, 0.8], [4, 2]], true), { cls: 'ln fino tapa', amp: 0.08 }) + `<circle class="tinta" cx="1.4" cy="-1" r="0.9"/>`),
  )
/** `picotea` le mueve la cabeza como a todas. */
const ponPaloma = (q, n, t, { x, y, r = 0, lado = 1, o = 1, s = 1 }) => {
  pon(q(n), { x, y, r, sx: lado * s, sy: s, o })
  pon(q(n + 'c'), { x: 7.4 + 1.8 * Math.sign(Math.sin(t * 7)), y: -16.4 + 0.6 * Math.sin(t * 14) })
}

/** Lo mandan para allá, regresa, lo mandan para allá, regresa. La segunda vez, con una paloma. */
export const entregas = (g) => ({
  cuartos: ['frente'],
  foco: [152, 291, 262],
  dur: 10,
  cartel: 6.9,
  nudo: [240, 340],
  amarre: [286, 338],
  lazo: [48, 8],
  ata: [240, 336],
  cabezas: [[ATIENDE, 262], [106, 262]],
  svg: (k) => alguien(k + 'a', g.quien),
  encima: (k) => brazo(k + 'ad') + brazo(k + 'ai') + mochila(k + 'mc') + alguien(k + 'c', deCalle(joven), 0.4) + mapa(k + 'ma') + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) + paloma(k + 'pa') + globo(k + 'gl', letra('¿Aquí es?', 0, 2.6, 7.4), 50, 18, 1),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    ponReloj(q, ruta(t, [[0.8, 0], [2.5, 3.1], [4.6, 3.1], [6.1, 7.4], [8.6, 7.4], [9.8, 12]]))
    const cx = ruta(t, [[0.75, 104], [1.55, -48, acelera], [2.15, -48], [2.95, 122, frena], [4.2, 122], [5, -48, acelera], [5.5, -48], [6.35, 108, frena], [7.85, 108], [8.6, -48, acelera], [9.1, -48], [9.95, 104, frena]])
    const sale = Math.max(si(t, 0.75, 1.5), si(t, 4.2, 5), si(t, 7.85, 8.6))
    const entra = Math.max(si(t, 2.15, 2.85), si(t, 5.5, 6.25), si(t, 9.1, 9.85))
    const pregunta = Math.max(entre(t, 2.95, 3.15, 3.9, 4.05), entre(t, 6.4, 6.6, 7.55, 7.7))
    const terco = tramo(t, 5.4, 5.5) * (1 - tramo(t, 8.6, 8.7)) // la segunda vez ya viene desarreglado
    const anda = Math.max(sale, entra)
    const o = cx > -47 ? 1 : 0
    const c = dePie(q, k + 'c', { x: cx, s: 0.4, r: (entra ? 4 : -4) * anda, f: t * 15 * (entra ? 1 : -1), a: 0.8 * anda, o }, {
      ...vive(t, 2),
      ...cara({ g: 0.2 * (1 - terco), p: 0.5 * pregunta + 0.4 * terco, abre: 0.4 * pregunta * Math.abs(Math.sin(t * 9)) }),
      mira: pregunta > 0.3 ? [3.8, 0] : [1.2 * Math.sin(t * 3), 3.2],
      gira: 4 * pregunta,
      gota: terco && pregunta > 0.4 ? (t * 1.1) % 1 : -1,
    })
    pon(s('mc'), { x: cx - 1, y: c.y - 9 + 1.5 * Math.abs(Math.sin(t * 15)) * anda, r: c.r, o })
    // el mapa: en la cara mientras camina y abajo cuando pregunta
    const tapa = 1 - pregunta
    const gira = terco * (t > 6.4 && t < 7.8 ? 13 : -4) + 3 * Math.sin(t * 5)
    const [mx, my] = [cx + 2, mezcla(c.y - 14, c.y - 33, tapa)]
    pon(s('ma'), { x: mx, y: my, r: gira, o })
    const gr = (gira * Math.PI) / 180
    const orilla = (l) => [mx + l * 32 * Math.cos(gr), my + 8 + l * 32 * Math.sin(gr)]
    mano(q, k + 'ci', c, -1, orilla(-1), PUNO, -1, JUSTO)
    mano(q, k + 'cd', c, 1, orilla(1), PUNO, 1, JUSTO)
    if (!o) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
    // la paloma se le subió en el camino
    const vuela = tramo(t, 8.05, 8.6)
    ponPaloma(q, k + 'pa', t, { x: mezcla(cx - 3, cx + 60, vuela), y: mezcla(c.y - 61, 210, vuela) - 1.2 * Math.abs(Math.sin(t * 15)) * anda, r: 5 * Math.sin(t * 15) * anda, lado: 1, o: terco && o && vuela < 1 ? 1 : 0 })
    const g1 = Math.max(rebota(tramo(t, 3, 3.2)) * (1 - tramo(t, 3.95, 4.05)), rebota(tramo(t, 6.45, 6.65)) * (1 - tramo(t, 7.6, 7.7)))
    pon(s('gl'), { x: cx + (terco ? 8 : -2), y: terco ? 224 : 246, r: -2, sx: g1, o: g1 > 0.05 ? 1 : 0 })
    // quien atiende: le explica una y otra vez
    const senala = Math.max(1 - tramo(t, 1.1, 1.35), entre(t, 3.85, 4.05, 4.7, 4.95), entre(t, 7.65, 7.9, 8.4, 8.65), tramo(t, 9.85, 10))
    const palma = entre(t, 6.65, 6.85, 7.45, 7.65)
    const a = busto(q, k + 'a', { x: ATIENDE, y: 331, r: -3 * senala - 3 * palma }, {
      ...vive(t, 5, 1 - 0.5 * palma),
      ...cara({ g: 0.7 * (1 - tramo(t, 1.4, 2.4)) + 0.6 * tramo(t, 9.2, 9.6) * 0, e: 0.75 * tramo(t, 3.1, 3.4) * (1 - tramo(t, 8.9, 9.6)), p: 0.5 * palma, abre: 0.35 * senala * Math.abs(Math.sin(t * 10)) }),
      mira: t > 1.6 && t < 2.3 ? [-3.4, -3.4] : t > 5 && t < 5.6 ? [-3.4, -3.4] : palma > 0.4 ? [-1, 3] : [-3.9, 0.2],
      gira: 7 * palma - 3 * senala,
      dy: 4 * palma,
    }, true)
    let mi = [mezcla(a.x - 21, a.x - 40, senala), mezcla(312, 298 + 2.5 * Math.sin(t * 13), senala)]
    if (palma > 0) mi = [mezcla(a.x - 21, a.x - 5, palma), mezcla(312, a.y - 47, palma)]
    mano(q, k + 'ai', a, -1, mi, palma > 0.3 ? aMedias(PALMA, palma) : aMedias({ i: 1, r: -8 }, senala), -1, JUSTO)
    mano(q, k + 'ad', a, 1, [a.x + 21, 312], PUNO, 1, JUSTO)
  },
  ya: {
    foco: [156, 291, 256],
    celu: [204, 252, 26.6, 47.6],
    quita: ['ma', 'pa', 'gl'],
    svg: (k) => Array.from({ length: 6 }, (_, i) => G(k + 'u' + i, T(P.circ(0, 0, 2.6, 8), { cls: 'azul', amp: 0.1 }))).join('') + celular(k + 'cp') + globo(k + 'ge', letra('Entregado', -7, 2.6, 7.4) + G(k + 'gk', palomita(k + 'gq', 0.45)), 66, 18, 1) + aparato(k + 'ze'),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponReloj(q, ruta(t, [[0.8, 0], [1.4, 0.5]]))
      const cx = ruta(t, [[0.42, 104], [0.92, -48, acelera], [1.25, -48], [1.85, 122, frena]])
      const sale = si(t, 0.42, 0.92)
      const entra = si(t, 1.25, 1.8)
      const anda = Math.max(sale, entra)
      const o = cx > -47 ? 1 : 0
      const llego = tramo(t, 1.8, 1.95)
      const c = dePie(q, k + 'c', { x: cx, s: 0.4, r: (entra ? 4 : -4) * anda, f: t * 17 * (entra ? 1 : -1), a: 0.85 * anda, o }, { ...vive(t, 2), ...cara({ g: 1 }), mira: t < 1 ? [-1.6, 3.2] : [3.7, 0], feliz: t > 1.95 && t < 2.6 ? 1 : 0, gira: 4 * llego * Math.sin(t * 5) })
      pon(s('mc'), { x: cx - 1, y: c.y - 9, r: c.r, o })
      const cel = [cx + 12, c.y - 20]
      const saluda = llego
      mano(q, k + 'ci', c, -1, [cx - 20 - 7 * Math.sin(t * 17) * anda, c.y - 4], PUNO, -1)
      const md = [mezcla(cel[0], cx + 25 + 3 * Math.sin(t * 13), saluda), mezcla(cel[1] + 5, c.y - 40, saluda)]
      mano(q, k + 'cd', c, 1, md, aMedias(PALMA, saluda), 1)
      if (!o) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      ponCelular(q, k + 'cp', { x: cel[0], y: cel[1] - 3, s: 0.46, r: 8, cara: 0, lado: 1, o: o && t < 1 ? 1 : 0 })
      // el camino se le pinta en el piso
      for (let i = 0; i < 6; i++) {
        const x = 88 - i * 17
        const nace = tramo(t, 0.06 + i * 0.05, 0.22 + i * 0.05)
        const borra = tramo(cx, x - 6, x + 6) * (t > 1.2 ? 1 : 0)
        pon(s('u' + i), { x, y: 375, sx: rebota(nace) * (1 - borra), o: nace > 0 && borra < 1 ? 1 : 0 })
      }
      pon(s('ge'), { x: 112, y: 243 - 3 * salto(tramo(t, 1.9, 2.2)), sx: rebota(tramo(t, 1.9, 2.12)), o: t > 1.9 ? 1 : 0 })
      pon(s('gk'), { x: 23, y: 0.4 })
      traza(s('gqt'), suave(tramo(t, 2.05, 2.25)))
      const a = busto(q, k + 'a', { x: ATIENDE, y: 331 }, { ...vive(t, 5), ...cara({ g: 0.5 + 0.5 * tramo(t, 1.8, 2) }), mira: t < 2.3 ? [-3.8, 0.4] : [0, 0], gira: -3 * (1 - tramo(t, 2.3, 2.5)), feliz: t > 1.95 && t < 2.3 ? 1 : 0 }, true)
      const senala = 1 - tramo(t, 0.05, 0.3)
      mano(q, k + 'ai', a, -1, [mezcla(a.x - 21, a.x - 40, senala), mezcla(312, 298, senala)], aMedias({ i: 1, r: -8 }, senala), -1, JUSTO)
      mano(q, k + 'ad', a, 1, [a.x + 21, 312], PUNO, 1, JUSTO)
      ensena(q, k + 'ze', a, -1, t, 2.3, [a.x - 20, 306, 0.5], [204, 252, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
    },
  },
})

// ═══════════════ Vende y no le queda ═══════════════
// En qué se le va a cada quien. Las cuatro manos entran en ese orden; la última se lleva lo que quedaba.
const GASTOS = {
  abarrotes: ['Proveedor', 'Renta', 'Luz', 'Flete'],
  barberia: ['Comisiones', 'Renta', 'Luz', 'Material'],
  carniceria: ['Rastro', 'Luz', 'Sueldos', 'Merma'],
  consultorio: ['Renta', 'Sueldos', 'Material', 'Luz'],
  dentista: ['Laboratorio', 'Material', 'Renta', 'Luz'],
  escuela: ['Maestros', 'Renta', 'Luz', 'Copias'],
  eventos: ['Carne', 'Meseros', 'Hielo', 'Flete'],
  farmacia: ['Mayorista', 'Renta', 'Sueldos', 'Luz'],
  general: ['Proveedor', 'Renta', 'Sueldos', 'Luz'],
  gimnasio: ['Renta', 'Instructores', 'Luz', 'Agua'],
  hotel: ['Plataforma', 'Limpieza', 'Luz', 'Comisión'],
  optica: ['Laboratorio', 'Renta', 'Terminal', 'Descuento'],
  papeleria: ['Proveedor', 'Renta', 'Tinta', 'Luz'],
  ropa: ['Proveedor', 'Flete', 'Terminal', 'Descuento'],
  salon: ['Tintes', 'Renta', 'Comisiones', 'Luz'],
  spa: ['Terapeuta', 'Renta', 'Productos', 'Luz'],
  veterinaria: ['Bultos', 'Renta', 'Sueldos', 'Flete'],
}
const moneda = (n) => G(n, T(P.elipse(0, 0, 11, 3.3, 13), { cls: 'ln papel', amp: 0.12 }))
/** Una etiqueta colgada de su hilo; (0, 0) es de donde cuelga. */
const etiqueta = (n, s, cls = 'ln papel') => {
  const w = Math.max(24, 9 + s.length * 3.5)
  return G(n, T(L(0, 0, 0, 5, 2), { cls: 'ln fino', amp: 0.06 }) + T(P.rect(-w / 2, 4.6, w, 13, 2.4), { cls, amp: 0.2 }) + letra(s, 0, 13.7, 7.2))
}

/** Todavía está acomodando lo que vendió y ya entran por su parte. Le queda una, la esconde… y también. */
export const quedapoco = (g) => {
  const [X, Y0, N, ALTO] = [506, 136, 9, 4.9]
  const quienes = GASTOS[g.giro] || GASTOS.general
  // de dónde sale cada mano, cuándo toca la pila y cuántas se lleva
  const MANOS = [
    { de: [622, 74], toca: 1.85, lleva: [6, 7, 8], a: [14, -2], codo: -1 },
    { de: [548, -30], toca: 2.8, lleva: [4, 5], a: [3, -13], codo: 1 },
    { de: [612, 176], toca: 3.7, lleva: [1, 2, 3], a: [14, 2], codo: 1 },
    { de: [372, 196], toca: 6.75, lleva: [0], a: [-9, 4], codo: -1 },
  ]
  const alto = (i) => Y0 - i * ALTO
  return {
    cuartos: ['oficina'],
    foco: [478, 104, 200],
    dur: 9.4,
    cartel: 2.95,
    nudo: [474, 150],
    amarre: [383, 150],
    lazo: [92, 8],
    ata: [474, 138],
    cabezas: [[463, 84]],
    svg: (k) =>
      alguien(k + 'a', g.quien) +
      escritorio() +
      Array.from({ length: N }, (_, i) => moneda(k + 'm' + i)).join('') +
      destello(k + 'br', 13, 18, 8) +
      brazo(k + 'ai') + brazo(k + 'ad') +
      MANOS.map((_, i) => brazo(k + 'x' + i, 0.4, { tela: 'ln cabello' }) + etiqueta(k + 'e' + i, quienes[i])).join('') +
      mosca(k + 'mo'),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      const esconde = suave(tramo(t, 4.35, 4.75)) // la última se la trae al pecho
      const suya = [mezcla(X, 463, esconde), mezcla(Y0, 131, esconde)]
      const vuelve = t > 8.2 // otro día de ventas
      const donde = []
      MANOS.forEach((m, j) => {
        const meta = j === 3 ? [463 + m.a[0], 131 + m.a[1]] : [X + m.a[0], alto(m.lleva[0] + (m.lleva.length - 1) / 2) + m.a[1]]
        const p = ruta(t, [[m.toca - 0.5, 0], [m.toca, 1, frena], [m.toca + 0.18, 1], [m.toca + 0.72, 0, acelera]])
        const h = ponAjeno(q, k + 'x' + j, m.de, [mezcla(m.de[0], meta[0], p), mezcla(m.de[1], meta[1], p)], aMedias(PALMA, t < m.toca ? 0.8 : 0), m.codo)
        const o = p > 0.02 ? 1 : 0
        verBrazo(q, k + 'x' + j, o)
        const [ex, ey] = enBrazo(m.de, h, m.codo, 1 - 30 / Math.max(40, Math.hypot(h[0] - m.de[0], h[1] - m.de[1])))
        pon(s('e' + j), { x: ex, y: ey, r: 13 * Math.sin(t * 9 + j) * (1 - Math.abs(p - 0.5)), o })
        donde[j] = [h[0] - m.a[0], h[1] - m.a[1]]
      })
      for (let i = 0; i < N; i++) {
        const j = MANOS.findIndex((m) => m.lleva.includes(i))
        const m = MANOS[j]
        const enMano = t > m.toca + 0.1
        let [x, y, o] = [X, alto(i), 1]
        if (i === 0) [x, y] = suya
        if (i === 8 && t < 0.5) y = alto(8) - 22 * (1 - acelera(tramo(t, 0.22, 0.42))) // la que faltaba
        if (enMano) {
          const n = m.lleva.indexOf(i) - (m.lleva.length - 1) / 2
          ;[x, y] = [donde[j][0], donde[j][1] - n * ALTO]
          if (t > m.toca + 0.72) o = 0
        }
        if (vuelve) {
          const cae = tramo(t, 8.25 + i * 0.1, 8.42 + i * 0.1)
          ;[x, y, o] = [X, alto(i) - 46 * (1 - acelera(cae)), cae > 0 && i < 8 ? 1 : 0]
          if (i === 8) [y, o] = [alto(8) - 22, tramo(t, 9.2, 9.35)]
        }
        const pega = vuelve ? golpe(t, 8.42 + i * 0.1, 0.18) : i === 8 ? golpe(t, 0.42, 0.25) : 0
        pon(s('m' + i), { x: x + 0.7 * Math.sin(i * 2.1), y, sx: 1 + 0.14 * pega, sy: 1 - 0.25 * pega, o })
      }
      const cuida = esconde * (1 - tramo(t, 5.75, 5.95))
      const mira = tramo(t, 5.75, 5.95) * (1 - tramo(t, 6.55, 6.65)) // la destapa para verla
      const nada = tramo(t, 6.95, 7.05) * (1 - tramo(t, 8.2, 8.35))
      const cae = acelera(tramo(t, 7.65, 7.85)) * (1 - suave(tramo(t, 8.2, 8.5)))
      const frota = entre(t, 0.6, 0.75, 1.3, 1.45)
      pon(s('br'), { x: 463, y: 131, sx: 0.9 + 0.1 * Math.sin(t * 9), o: mira * 0.9 })
      const sospecha = cuida > 0.6 ? Math.sin(t * 4.6) : 0
      const a = busto(q, k + 'a', { x: 463, y: 158 + 2 * cae, r: 3 * entre(t, 1.75, 1.95, 4.1, 4.3) }, {
        ...vive(t, 5, (1 + 0.35 * golpe(t, 1.98, 0.5) + 0.3 * golpe(t, 6.85, 0.5) - 0.35 * cuida) * (1 - 0.95 * cae)),
        ...cara({ g: (t < 1.8 ? 1 : 0) + mira + tramo(t, 8.6, 9), p: 0.8 * tramo(t, 2.1, 2.5) * (1 - tramo(t, 4.2, 4.4)) + 0.9 * nada, s: golpe(t, 1.95, 0.5) + golpe(t, 2.9, 0.45) + golpe(t, 3.8, 0.45) + 1.1 * golpe(t, 6.85, 0.6), e: 0.8 * cuida }),
        mira: t < 0.55 ? [3.6, 0.6] : t < 1.4 ? [0.8, 1.6] : t < 4.3 ? [3.9, t < 2.4 ? -0.8 : t < 3.3 ? -2.4 : 1.6] : cuida > 0.6 ? [4.3 * Math.sign(sospecha), 0] : mira > 0.4 ? [0, 3.6] : t < 7 ? [-3.6, 2.6] : t < 8.3 ? [0, 0] : [3.6, 1],
        gira: 5 * sospecha + 4 * cae - 4 * golpe(t, 6.85, 0.5),
        dy: 27 * cae,
        feliz: t > 0.62 && t < 1.35 ? 1 : 0,
        gota: t > 2.2 && t < 4.3 ? (t * 1.1) % 1 : -1,
      }, true)
      // sus manos: acomoda, se las frota, protege la última
      const roce = 3 * Math.sin(t * 26) * frota
      const tapa = Math.max(cuida, 0)
      const pone = Math.max(1 - tramo(t, 0.45, 0.62), tramo(t, 9.05, 9.35))
      const toma = entre(t, 4.12, 4.3, 4.72, 4.78)
      let d = [mezcla(486, X + 4, pone), mezcla(133, alto(8) - 20 + 20 * tramo(t, 0.22, 0.42), pone)]
      if (frota > 0) d = [mezcla(d[0], 468, frota), mezcla(d[1], 122 + roce, frota)]
      if (toma > 0 && tapa < 0.98) d = [mezcla(486, suya[0] + 9, toma), mezcla(133, suya[1] - 3, toma)]
      if (tapa > 0.5 || mira > 0) d = [mezcla(470, 482, mira), mezcla(129, 132, mira)]
      if (nada > 0) d = [mezcla(482, 486, nada), 133]
      let i = [mezcla(440, 458, frota), mezcla(133, 122 - roce, frota)]
      if (t > 4.4) i = [mezcla(440, mezcla(456, 443, mira), Math.max(tapa, mira)), mezcla(133, mezcla(129, 132, mira), Math.max(tapa, mira))]
      mano(q, k + 'ai', a, -1, i, frota > 0.4 ? PALMA : PUNO, -1, JUSTO)
      mano(q, k + 'ad', a, 1, d, frota > 0.4 ? PALMA : PUNO, 1, JUSTO)
      // donde había una pila, una mosca
      const vuela = tramo(t, 7.1, 8.3)
      ponMosca(q, k + 'mo', t, { x: mezcla(X, 590, acelera(vuela)) + 10 * Math.sin(t * 5), y: mezcla(118, 40, vuela) + 7 * Math.sin(t * 9), o: vuela > 0 && vuela < 1 ? 1 : 0 })
    },
    ya: {
      foco: [478, 100, 200],
      celu: [424, 84, 26.6, 47.6],
      quita: ['br', 'mo', ...[0, 1, 2, 3].flatMap((i) => ['x' + i + 'a', 'x' + i + 'm', 'e' + i])],
      svg: (k) => etiqueta(k + 't0', 'Gastos') + etiqueta(k + 't1', 'Ganancia', 'ln papel') + [0, 1].map((i) => brazo(k + 'y' + i, 0.4, { tela: 'ln cabello' })).join('') + G(k + 'az', raya([L(493, 139.4, 519, 139.4, 3)], 'ln ln-azul pareja', 0.1)) + palomita(k + 'ok', 0.95) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        // se reparte solo: esto es de los gastos y esto es suyo
        const PILA = [420, X]
        const nivel = (i) => Y0 - Math.floor(i / 2) * ALTO
        const lleva = [[1.02, [8, 6]], [1.42, [4, 2]]]
        const pos = []
        lleva.forEach(([toca], j) => {
          const p = ruta(t, [[toca - 0.3, 0], [toca, 1, frena], [toca + 0.08, 1], [toca + 0.42, 0, acelera]])
          const de = [356, 210]
          const h = ponAjeno(q, k + 'y' + j, de, [mezcla(de[0], PILA[0] - 10, p), mezcla(de[1], nivel(lleva[j][1][1]) + 2, p)], PUNO, -1)
          verBrazo(q, k + 'y' + j, p > 0.02 ? 1 : 0)
          pos[j] = [h[0] + 10, h[1] - 2]
        })
        for (let i = 0; i < N; i++) {
          const cae = tramo(t, 0.05 + i * 0.06, 0.24 + i * 0.06)
          const pila = i % 2 // los pares, a los gastos
          let [x, y, o] = [PILA[pila], nivel(i) - 40 * (1 - acelera(cae)), cae > 0 ? 1 : 0]
          const j = lleva.findIndex(([, l]) => l.includes(i))
          if (!pila && j >= 0 && t > lleva[j][0] + 0.05) {
            ;[x, y] = [pos[j][0], pos[j][1] - lleva[j][1].indexOf(i) * -ALTO]
            if (t > lleva[j][0] + 0.42) o = 0
          }
          if (i === 0) o = Math.min(o, 1 - tramo(t, 1.5, 1.7))
          pon(s('m' + i), { x: x + 0.7 * Math.sin(i * 2.1), y, o })
        }
        pon(s('t0'), { x: PILA[0], y: 141, r: 6 * Math.sin(t * 7) * (1 - tramo(t, 0.7, 1.4)), sx: rebota(tramo(t, 0.55, 0.78)), o: tramo(t, 0.55, 0.6) })
        pon(s('t1'), { x: PILA[1], y: 141, r: 6 * Math.sin(t * 7 + 1) * (1 - tramo(t, 0.8, 1.5)), sx: rebota(tramo(t, 0.65, 0.88)), o: tramo(t, 0.65, 0.7) })
        pon(s('az'), { x: X, y: 139.4, ox: X, oy: 139.4, sx: 1, o: tramo(t, 1.55, 1.7) })
        pon(s('ok'), { x: X, y: 98 - 4 * salto(tramo(t, 1.65, 2)), o: 1 })
        traza(s('okt'), suave(tramo(t, 1.65, 1.88)))
        const gozo = tramo(t, 1.6, 1.8)
        const a = busto(q, k + 'a', { x: 463, y: 158 }, { ...vive(t, 5), ...cara({ g: 0.4 + 0.6 * gozo, s: 0.3 * golpe(t, 0.6, 0.4) }), mira: t < 0.6 ? [0, 3] : t < 1.55 ? [-3.8, 1.6] : t < 2.3 ? [3.8, 1.4] : [0, 0], gira: 4 * gozo * (1 - tramo(t, 2.3, 2.5)), feliz: t > 1.75 && t < 2.35 ? 1 : 0 }, true)
        mano(q, k + 'ad', a, 1, [mezcla(486, X - 13, gozo), mezcla(133, 128, gozo)], aMedias(PALMA, gozo), 1, JUSTO)
        mano(q, k + 'ai', a, -1, [440, 133], PUNO, -1, JUSTO)
        ensena(q, k + 'ze', a, -1, t, 2.3, [444, 126, 0.5], [424, 84, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Nadie la quiere ═══════════════
/** El plumero: (0, 0) es de donde se agarra; las plumas van arriba a la izquierda. */
const plumero = (n) => G(n, T(L(0, 0, -15, -15, 4), { cls: 'ln', amp: 0.15 }) + T(P.suave([[-12, -13], [-9, -20], [-14, -23], [-11, -30], [-18, -31], [-19, -38], [-26, -35], [-32, -40], [-34, -33], [-40, -30], [-35, -25], [-37, -18], [-30, -17], [-28, -11], [-22, -13], [-18, -9]], true), { cls: 'ln papel', amp: 0.9 }) + fino([L(-16, -17, -29, -30, 3), L(-15, -21, -20, -30, 3), L(-20, -16, -30, -21, 3)], 'ln tintero tenue'))

/** Le quita el polvo, le baja el precio, la regala. Y todavía le traen otra. */
export const sobra = (g) => {
  const [X, TAPA, DUENO, LLEGA] = [498, 352, 566, 432]
  const PILA = [[-22, 0], [0, 0], [22, 0], [-11, -21], [11, -21], [0, -42]]
  const LETREROS = ['2 x 1', '3 x 1', 'Gratis']
  return {
    cuartos: ['trabajo'],
    foco: [488, 290, 208],
    dur: 9.8,
    cartel: 5.55,
    nudo: [DUENO, 352],
    amarre: [538, 350],
    lazo: [30, 7],
    ata: [DUENO, 344],
    cabezas: [[DUENO, 256]],
    svg: (k) => alguien(k + 'a', g.dePie) + brazo(k + 'ad'),
    encima: (k) =>
      // el tarimón con lo que no sale, su telaraña y su letrero
      caja(X - 40, TAPA, 80, 28, 1.5) + raya([L(X - 40, TAPA + 7, X + 40, TAPA + 7)], 'ln fino tenue') +
      PILA.map(([x, y], i) => G(k + 'r' + i, g.cosa(k + 'rc' + i))).join('') +
      en(X - 33, TAPA - 26, telarana(k + 'te'), 0.9) +
      G(k + 'le', T(P.rect(-25, -8.5, 50, 17, 2), { cls: 'ln papel', amp: 0.25 }) + LETREROS.map((x, i) => G(k + 'l' + i, letra(x, 0, 3.8, 10.5))).join('')) +
      alguien(k + 'c', deCalle(clienta), 0.4) + brazo(k + 'ci', 0.38) + g.cosa(k + 'ot') + brazo(k + 'cd', 0.38) +
      alguien(k + 'd', deCalle(calvo), 0.4) + brazo(k + 'di', 0.38) + brazo(k + 'dd', 0.38) +
      plumero(k + 'pl') + brazo(k + 'ai') + polvo(k + 'po', 6, 5),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponAnaquel(q, false) // que nada compita con la pila
      const sacude = Math.max(1 - tramo(t, 1.05, 1.2), tramo(t, 9.6, 9.75))
      const ritmo = Math.sin(t * 16)
      // la pila
      PILA.forEach(([x, y], i) => pon(s('r' + i), { x: X + x, y: TAPA + y, r: 1.6 * Math.sin(t * 16 + i) * sacude * (i === 5 ? 1 : 0.3) }))
      // el letrero va bajando
      const cual = t < 4.05 ? 0 : t < 6.75 ? 1 : t < 9.45 ? 2 : 0
      const voltea = Math.max(golpe2(t, 4.05), golpe2(t, 6.75), golpe2(t, 9.45))
      pon(s('le'), { x: X, y: TAPA + 17.5, r: -3 + 2 * Math.sin(t * 2), sx: 1 - 0.95 * voltea, sy: 1 + 0.1 * voltea })
      LETREROS.forEach((_, i) => ve(s('l' + i), i === cual ? 1 : 0))
      // viene, la ve y se va
      const viene = (n, de, para, ve1, sale) => {
        const x = ruta(t, [[de, 306], [para, LLEGA, frena], [sale, LLEGA], [sale + 0.95, 304, acelera]])
        const anda = Math.max(si(t, de, para - 0.08), si(t, sale, sale + 0.95))
        const no = entre(t, ve1, ve1 + 0.15, sale - 0.15, sale)
        const o = x > 307 ? 1 : 0
        const c = dePie(q, k + n, { x, s: 0.4, r: (t < sale ? 4 : -4) * anda + 6 * entre(t, para, para + 0.2, ve1 - 0.1, ve1), f: t * 15 * (t < sale ? 1 : -1), a: 0.8 * anda, o }, { ...vive(t, n === 'c' ? 2 : 4), ...cara({ g: 0.3 * (1 - no), e: 0.7 * no, abre: 0.15 * no }), mira: t > sale ? [-3.8, 0] : [3.8, 1.4], gira: 9 * Math.sin(t * 13) * no })
        const zan = 9 * Math.sin(t * 15) * anda
        mano(q, k + n + 'i', c, -1, [x - 19 - zan, c.y - 4], PUNO, -1)
        mano(q, k + n + 'd', c, 1, [mezcla(x + 19 + zan, x + 25 + 3 * Math.sin(t * 13), no), mezcla(c.y - 4, c.y - 28, no)], aMedias(PALMA, no), 1)
        if (!o) (verBrazo(q, k + n + 'i', 0), verBrazo(q, k + n + 'd', 0))
        return c
      }
      viene('d', 4.35, 5.15, 5.4, 6.1)
      let c
      if (t < 6.9) c = viene('c', 1.5, 2.35, 2.65, 3.3)
      else {
        // regresa… a dejar la suya
        const x = ruta(t, [[7.0, 306], [7.75, LLEGA + 4, frena], [8.3, LLEGA + 4], [8.95, 302, acelera]])
        const corre = Math.max(si(t, 7.0, 7.68), si(t, 8.3, 8.95))
        const o = x > 307 ? 1 : 0
        c = dePie(q, k + 'c', { x, s: 0.4, r: (t < 8 ? 5 : -8) * corre, f: t * (t < 8 ? 15 : -22), a: 0.9 * corre, o }, { ...vive(t, 2), ...cara({ g: 1 }), mira: t < 8.2 ? [3.8, 0] : [-3.8, 0], feliz: t > 7.9 && t < 8.35 ? 1 : 0 })
        const pone = suave(tramo(t, 7.8, 8.1))
        const zan = 9 * Math.sin(t * 20) * corre * tramo(t, 8.2, 8.3)
        const h = [mezcla(x + 15, X - 9, pone) , mezcla(c.y - 20, TAPA - 71, pone)]
        const suelta = tramo(t, 8.1, 8.25)
        mano(q, k + 'cd', c, 1, [mezcla(h[0], x + 19 + zan, suelta), mezcla(h[1], c.y - 4, suelta)], PUNO, 1, JUSTO)
        mano(q, k + 'ci', c, -1, [x - 19 - zan, c.y - 4], PUNO, -1)
        if (!o) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
        const guarda = suave(tramo(t, 9.05, 9.4))
        pon(s('ot'), { x: t < 8.1 ? h[0] + 9 * pone + 6 * (1 - pone) : mezcla(X, DUENO - 4, guarda), y: t < 8.1 ? h[1] + 8 : mezcla(TAPA - 63, 330, guarda), sx: 1 - 0.4 * guarda, r: 8 * golpe(t, 8.12, 0.3), o: o || t > 8 ? 1 - tramo(t, 9.35, 9.42) : 0 })
      }
      if (t < 6.9) ve(s('ot'), 0)
      // él
      const estornuda = golpe(t, 1.12, 0.4)
      const invita = Math.max(entre(t, 1.75, 1.95, 2.8, 3), entre(t, 4.6, 4.8, 5.6, 5.8))
      const cambia = Math.max(entre(t, 3.7, 3.92, 4.15, 4.35), entre(t, 6.4, 6.62, 6.85, 7.05), entre(t, 9.2, 9.36, 9.46, 9.6))
      const helado = entre(t, 8.12, 8.2, 8.95, 9.1)
      const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: -7 * sacude * (1 - tramo(t, 9, 9.1) * 0) - 5 * estornuda - 9 * cambia, sube: 4 * estornuda }, {
        ...vive(t, 3, (1 - 0.85 * tramo(t, 0.95, 1.1) * (1 - tramo(t, 1.3, 1.4))) + 0.35 * helado),
        ...cara({ g: Math.max(0.5 * sacude, invita), e: 0.7 * entre(t, 5.7, 5.9, 6.9, 7.1), p: 0.7 * entre(t, 2.9, 3.1, 3.9, 4.2) + 0.7 * tramo(t, 8.4, 8.8) * (1 - tramo(t, 9.5, 9.7)), s: helado, abre: 0.7 * entre(t, 0.98, 1.08, 1.12, 1.3) }),
        mira: cambia > 0.4 ? [-3, 3.6] : sacude > 0.5 ? [-3.8, 1.6] : t > 8.1 && t < 8.6 ? [-3.8, -0.6] : t > 8.6 && t < 9 ? [0, 0] : [-3.9, 0.4],
        gira: 9 * estornuda - 4 * invita,
      })
      const enPila = [X + 28 + 8 * ritmo, 300 + 5 * Math.cos(t * 16)]
      let m = [mezcla(a.x - 20, enPila[0], sacude), mezcla(a.y - 3, enPila[1], sacude)]
      if (invita > 0) m = [mezcla(m[0], X + 40, invita), mezcla(m[1], 316, invita)]
      if (cambia > 0) m = [mezcla(m[0], X + 24, cambia), mezcla(m[1], TAPA + 14, cambia)]
      mano(q, k + 'ai', a, -1, m, invita > 0.4 ? PALMA : PUNO, -1, JUSTO)
      mano(q, k + 'ad', a, 1, [mezcla(a.x + 20, a.x + 12, estornuda), mezcla(a.y - 3, a.y - 40, estornuda)], PUNO, 1)
      const guarda = tramo(t, 1.25, 1.5)
      pon(s('pl'), { x: mezcla(m[0], a.x + 22, guarda), y: mezcla(m[1], 336, guarda), r: 12 * ritmo * sacude + 150 * guarda, o: sacude > 0.3 || t < 1.45 ? 1 - tramo(guarda, 0.6, 1) : 0 })
      // el polvo
      ponPolvo(q, k + 'po', 3, tramo((t % 0.6) / 0.6, 0, 1) * (sacude > 0.5 ? 1 : 0), X - 4, TAPA - 40, 26)
      const nube = tramo(t, 1.1, 1.8)
      ;[3, 4, 5].forEach((i) => pon(s('po' + i), { x: mezcla(DUENO - 22, DUENO - 58 - 12 * (i - 3), frena(nube)), y: 292 - 16 * (i - 4) * nube, sx: 0.5 + 1.5 * nube, o: nube > 0 && nube < 1 ? 1 - nube : 0 }))
      pon(s('te'), { r: 1.4 * ritmo * sacude })
    },
    ya: {
      foco: [470, 290, 236],
      celu: [527, 250, 26.6, 47.6],
      quita: ['te', 'pl', 'ot', 'po0', 'po1', 'po2', 'po3', 'po4', 'po5', 'dW', 'dia', 'dim', 'dda', 'ddm', 'cW', 'cia', 'cim', 'cda', 'cdm'],
      svg: (k) => ondas(k + 'on') + [clienta, calvo, chinos].map((c, i) => alguien(k + 'n' + i, deCalle(c), 0.4) + brazo(k + 'n' + i + 'i', 0.38) + brazo(k + 'n' + i + 'd', 0.38)).join('') + [0, 1, 2, 3, 4, 5].map((i) => g.cosa(k + 'v' + i)).join('') + G(k + 'lz', letra('Agotado', 0, 3.8, 10)) + palomita(k + 'ok', 1) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponAnaquel(q, false)
        const toca = 0.16
        const LUGAR = [440, 403, 366]
        const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: -3 * golpe(t, toca, 0.4) }, { ...vive(t, 3), ...cara({ g: 0.4 + 0.6 * tramo(t, 0.6, 0.9), s: 0.3 * entre(t, 0.7, 0.8, 1.2, 1.3) }), mira: t < 0.35 ? [-2, 3] : t < 2.3 ? [-3.9, 0.5] : [0, 0], gira: -4 * tramo(t, 0.4, 0.6) * (1 - tramo(t, 2.3, 2.5)), feliz: t > 1.75 && t < 2.3 ? 1 : 0 })
        const cel = [a.x - 17, a.y - 20]
        const pica = entre(t, 0, 0.12, 0.24, 0.45)
        mano(q, k + 'ad', a, 1, [mezcla(a.x + 20, cel[0] + 9, pica), mezcla(a.y - 3, cel[1] - 1, pica)], pica > 0.4 ? { i: 1, r: -60 } : PUNO, 1, JUSTO)
        for (const i of [0, 1, 2]) {
          const p = tramo(t, toca + i * 0.08, toca + 0.5 + i * 0.08)
          pon(s('on' + i), { x: a.x - 26 - 60 * p, y: a.y - 24, r: 180, sx: 0.8 + 1.6 * p, o: p > 0 && p < 1 ? 1 - p * p : 0 })
        }
        // les avisó a quienes sí les interesa
        const manosDe = []
        LUGAR.forEach((x, i) => {
          const [de, llega] = [0.3 + i * 0.13, 0.86 + i * 0.16]
          const cx = ruta(t, [[de, 304 - i * 8], [llega, x, frena]])
          const anda = si(t, de, llega - 0.05)
          const o = cx > 307 ? 1 : 0
          const toma = tramo(t, llega + 0.12, llega + 0.4)
          const n = dePie(q, k + 'n' + i, { x: cx, s: 0.4, r: 4 * anda, f: t * 17 + i, a: 0.8 * anda, o, sube: 3 * golpe(t, llega + 0.4, 0.3) }, { ...vive(t, i + 1), ...cara({ g: 1, abre: 0.3 * golpe(t, llega + 0.4, 0.4) }), mira: toma < 1 ? [3.8, 0.6] : [1.6, 2.6], feliz: t > llega + 0.6 ? 1 : 0, gira: 4 * Math.sin(t * 3 + i * 2) })
          const zan = 9 * Math.sin(t * 17 + i) * anda
          const alza = tramo(t, llega, llega + 0.2)
          const [hi, hd] = [[mezcla(cx - 19 - zan, cx - 14, alza), mezcla(n.y - 4, n.y - 18, alza)], [mezcla(cx + 19 + zan, cx + 14, alza), mezcla(n.y - 4, n.y - 18, alza)]]
          mano(q, k + 'n' + i + 'i', n, -1, hi, PUNO, -1)
          mano(q, k + 'n' + i + 'd', n, 1, hd, PUNO, 1)
          if (!o) (verBrazo(q, k + 'n' + i + 'i', 0), verBrazo(q, k + 'n' + i + 'd', 0))
          manosDe[i] = [hi, hd]
        })
        ;[5, 4, 2, 3, 1, 0].forEach((cual1, n) => {
          const i = Math.floor(n / 2)
          const [px, py] = PILA[cual1]
          const llega = 0.86 + i * 0.16
          const p = tramo(t, llega + 0.1 + (n % 2) * 0.09, llega + 0.38 + (n % 2) * 0.09)
          const meta = manosDe[i][n % 2]
          const [x, y] = arco(suave(p), [X + px, TAPA + py], [meta[0], meta[1] - 6], 34)
          ve(s('r' + cual1), 0)
          pon(s('v' + cual1), { x, y, r: -14 * salto(p), sx: mezcla(1, 0.86, p) })
        })
        const listo = tramo(t, 1.68, 1.82)
        const vira = golpe2(t, 1.74)
        pon(s('le'), { x: X, y: TAPA + 17.5, r: -2, sx: 1 - 0.95 * vira })
        LETREROS.forEach((_, i) => ve(s('l' + i), i === 0 && listo < 0.5 ? 1 : 0))
        pon(s('lz'), { x: X, y: TAPA + 17.5, sx: 1 - 0.95 * vira, r: -2, o: listo >= 0.5 ? 1 : 0 })
        pon(s('ok'), { x: X, y: TAPA - 24 - 5 * salto(tramo(t, 1.8, 2.15)), sx: 1.15 })
        traza(s('okt'), suave(tramo(t, 1.8, 2.02)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [cel[0], cel[1], 0.5], [527, 250, 1.4], { desde: -1, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Se lo llevan mientras cuenta ═══════════════
/** La tabla para apuntar: (0, 0) es de donde se agarra. Cada cifra se prende aparte: `nc0`, `nc1`… */
const tablita = (n, cifras) =>
  G(n, T(P.rect(-13, -34, 26, 36, 2), { cls: 'ln cabello', amp: 0.2 }) + T(P.rect(-10.4, -29, 20.8, 28, 1), { cls: 'ln papel', amp: 0.15 }) + caja(-5, -36.6, 10, 5, 1.4) + cifras.map((c, i) => G(n + 'c' + i, letra(c, 0, -8.4, 19))).join(''))
const lapiz = (n) => G(n, T(P.poli([[-1.2, 0], [1.2, 0], [1.2, -14], [-1.2, -14]], true), { cls: 'ln fino papel', amp: 0.08 }))

/** Cuenta, voltea a apuntar y ya falta una. La tercera vez cacha la mano. Y la mano saluda. */
export const falta = (g) => {
  const DUENO = 442
  const lugar = (i) => [ANAQUEL[i % 3], i < 3 ? 292 : 332]
  // qué se lleva cada mano, de dónde sale y cuándo la agarra
  const MANOS = [
    { i: 2, de: [632, 250], toca: 2.05, codo: 1 },
    { i: 5, de: [632, 356], toca: 4.75, codo: -1 },
    { i: 1, de: [632, 244], toca: 6.85, codo: 1 },
  ]
  const SALUDA = [576, 252]
  const CAJON = [512, 346] // de ahí repone
  // las dos veces que cuenta: a qué hora le toca a cada cosa
  const CUENTA = [[0, 1, 2, 3, 4, 5].map((i) => [i, 0.25 + i * 0.17]), [0, 1, 3, 4, 5].map((i, j) => [i, 2.95 + j * 0.16])].flat()
  return {
    cuartos: ['trabajo'],
    foco: [496, 290, 208],
    dur: 10.4,
    cartel: 7.35,
    nudo: [DUENO, 352],
    amarre: [410, 350],
    lazo: [32, 7],
    ata: [DUENO, 344],
    cabezas: [[DUENO, 256]],
    svg: () => '',
    encima: (k) =>
      Array.from({ length: 6 }, (_, i) => g.cosa(k + 'r' + i)).join('') +
      [0, 1, 2, 3].map((i) => brazo(k + 'x' + i, 0.4, { tela: 'ln cabello' })).join('') +
      alguien(k + 'a', g.dePie) + tablita(k + 'tb', ['6', '5']) + brazo(k + 'ai') + lapiz(k + 'lp') + brazo(k + 'ad') + duda(k + 'du'),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponAnaquel(q, false)
      const cacha = tramo(t, 7.05, 7.13) // ¡ajá!
      // las manos: dos se la llevan limpia y la tercera se queda a medio camino
      const donde = MANOS.map((m, j) => {
        const [mx, my] = lugar(m.i)
        const meta = [mx + 13, my - 11]
        const p =
          j < 2
            ? ruta(t, [[m.toca - 0.45, 0], [m.toca, 1, frena], [m.toca + 0.14, 1], [m.toca + 0.62, 0, acelera]])
            : ruta(t, [[5.95, 0], [6.35, 0.55], [6.5, 0.5], [m.toca, 1], [m.toca + 0.1, 1], [7.05, 0.8, acelera], [8.75, 0.8], [9.1, 0, acelera]])
        const tiembla1 = j === 2 ? 0.9 * Math.sin(t * 60) * cacha * (1 - tramo(t, 7.7, 7.8)) : 0
        const h = ponAjeno(q, k + 'x' + j, m.de, [mezcla(m.de[0], meta[0], p) + tiembla1, mezcla(m.de[1], meta[1], p)], aMedias(PALMA, t < m.toca ? 0.8 : 0), m.codo)
        verBrazo(q, k + 'x' + j, p > 0.02 ? 1 : 0)
        return [h[0] - 13, h[1] + 11]
      })
      // la otra mano sale nomás a saludar
      const hola = ruta(t, [[7.65, 0], [7.95, 1, frena], [8.7, 1], [9.0, 0, acelera]])
      const mueve = 9 * Math.sin(t * 15) * hola
      ponAjeno(q, k + 'x3', [632, 300], [mezcla(632, SALUDA[0], hola) + mueve * 0.4, mezcla(300, SALUDA[1], hola)], { ...PALMA, r: mueve }, -1)
      verBrazo(q, k + 'x3', hola > 0.02 ? 1 : 0)
      // lo del anaquel
      for (let i = 0; i < 6; i++) {
        let [x, y] = lugar(i)
        let [r, o] = [0, 1]
        const j = MANOS.findIndex((m) => m.i === i)
        if (j >= 0 && t > MANOS[j].toca + 0.08) {
          ;[x, y] = donde[j]
          r = -5
          if (t > (j < 2 ? MANOS[j].toca + 0.62 : 9.1)) o = 0
          const repone = tramo(t, 9.6 + j * 0.16, 9.98 + j * 0.16)
          if (repone > 0) [[x, y], r, o] = [arco(suave(repone), CAJON, lugar(i), 26), 0, 1]
        }
        const cuenta = CUENTA.filter((c) => c[0] === i).reduce((m, c) => Math.max(m, golpe(t, c[1], 0.2)), 0)
        pon(s('r' + i), { x, y: y - 4.5 * salto(cuenta), r, sx: 1 + 0.12 * cuenta, sy: 1 + 0.06 * cuenta, o })
      }
      // él
      const apunta = Math.max(1 - tramo(t, 1.25, 1.4), entre(t, 2.75, 2.9, 3.62, 3.75), tramo(t, 10.15, 10.35))
      const escribe = Math.max(entre(t, 1.3, 1.45, 2.45, 2.6), entre(t, 4.25, 4.4, 4.95, 5.1), entre(t, 5.75, 5.9, 6.95, 7.03))
      const finge = si(t, 5.75, 7.03) // hace como que apunta
      const saluda = entre(t, 8.05, 8.25, 8.75, 9)
      const nota = entre(t, 5.2, 5.28, 5.6, 5.75)
      const cae = tramo(t, 9.05, 9.3) * (1 - tramo(t, 9.6, 9.75)) // le cae el veinte
      const cual = t < 1.2 ? Math.min(5, Math.floor((t - 0.16) / 0.17)) : [0, 1, 3, 4, 5][Math.min(4, Math.max(0, Math.floor((t - 2.86) / 0.16)))]
      const abajo = cual > 2 ? 1 : 0
      const a = dePie(q, k + 'a', { x: DUENO, s: 0.42, r: 4 * apunta - 2 * escribe + 5 * cacha * (1 - tramo(t, 7.9, 8.1)), sube: 6 * golpe(t, 7.1, 0.35) }, {
        ...vive(t, 3, (1 + 0.4 * cacha * (1 - tramo(t, 7.9, 8.2)) + 0.3 * nota) * (1 - 0.35 * finge)),
        ...cara({
          g: Math.max(0.6 * (1 - tramo(t, 3.55, 3.7)), saluda, 0.7 * tramo(t, 10, 10.2), 0.5 * finge),
          p: 0.6 * entre(t, 3.7, 3.8, 4.4, 4.6) + 0.9 * cae,
          s: cacha * (1 - tramo(t, 7.9, 8.1)) + 0.8 * nota,
          e: 0.5 * finge,
          abre: 0.35 * apunta * Math.abs(Math.sin(t * 18)) + 0.25 * cacha * (1 - tramo(t, 7.9, 8.1)),
        }),
        mira: cae > 0.4 ? [0, 0] : finge ? [3.9, 0.6] : escribe > 0.4 ? [-3.2, 3] : t > 3.7 && t < 4.25 ? [t < 3.95 ? 3.8 : -3.2, t < 3.95 ? -1 : 2.6] : [3.9, abajo && apunta > 0.4 ? 1.8 : -0.8],
        gira: 5 * apunta - 6 * escribe + 3 * saluda * Math.sin(t * 9),
        feliz: saluda > 0.8 ? 1 : 0,
      })
      const tb = [a.x - 25, a.y - 14]
      pon(s('tb'), { x: tb[0], y: tb[1], r: -4 })
      ve(s('tbc0'), t > 1.75 && t < 4.6 ? 1 : 0)
      ve(s('tbc1'), t > 4.6 && t < 9.7 ? 1 : 0)
      mano(q, k + 'ai', a, -1, tb, PUNO, -1, JUSTO)
      const raya1 = 2.4 * Math.sin(t * 24) * escribe
      const rasca = entre(t, 3.72, 3.86, 4.1, 4.25)
      let md = [mezcla(a.x + 20, a.x + 41, apunta), mezcla(a.y - 3, mezcla(296, 318, abajo) + 2.4 * Math.sin(t * 37), apunta)]
      if (escribe > 0) md = [mezcla(md[0], tb[0] + 6 + raya1, escribe), mezcla(md[1], tb[1] - 13, escribe)]
      if (rasca > 0) md = [mezcla(md[0], a.x + 19 + 1.6 * Math.sin(t * 40), rasca), mezcla(md[1], a.y - 66, rasca)]
      if (saluda > 0) md = [mezcla(md[0], a.x + 35 + 3 * Math.sin(t * 15), saluda), mezcla(md[1], a.y - 38, saluda)]
      mano(q, k + 'ad', a, 1, md, saluda > 0.3 ? aMedias(PALMA, saluda) : PUNO, 1, JUSTO)
      pon(s('lp'), { x: md[0], y: md[1], r: mezcla(mezcla(18, 82, apunta), -38, escribe), o: saluda > 0.2 ? 0 : 1 })
      pon(s('du'), { x: a.x + 3, y: a.y - 86 - 2 * Math.sin(t * 5), sx: rebota(tramo(t, 3.72, 3.95)), o: si(t, 3.72, 4.3) })
    },
    ya: {
      foco: [489, 290, 218],
      celu: [402, 250, 26.6, 47.6],
      quita: ['tb', 'lp', 'du', 'x1a', 'x1m', 'x2a', 'x2m', 'x3a', 'x3m'],
      svg: (k) => ondas(k + 'on') + etiqueta(k + 'et', 'Anotado') + celular(k + 'cp') + globo(k + 'ge', letra('Cuadra', -7, 2.6, 7.6) + G(k + 'gk', palomita(k + 'gq', 0.45)), 52, 18, 1) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponAnaquel(q, false)
        const m = MANOS[0]
        const [mx, my] = lugar(m.i)
        const p = ruta(t, [[0.12, 0], [0.5, 1, frena], [1.05, 1], [1.5, 0, acelera]])
        const h = ponAjeno(q, k + 'x0', m.de, [mezcla(m.de[0], mx + 13, p), mezcla(m.de[1], my - 11, p)], aMedias(PALMA, t < 0.5 ? 0.8 : 0), m.codo)
        verBrazo(q, k + 'x0', p > 0.02 ? 1 : 0)
        const jala = 7 * suave(tramo(t, 0.55, 0.7)) // la alza y ya quedó apuntada
        for (let i = 0; i < 6; i++) {
          let [x, y] = lugar(i)
          let o = 1
          if (i === m.i && t > 0.52) [x, y, o] = [h[0] - 13, h[1] + 11 - jala, t > 1.5 ? 0 : 1]
          const orden = [0, 1, 3, 4, 5].indexOf(i)
          const cuenta = orden < 0 ? 0 : golpe(t, 1.5 + orden * 0.08, 0.2)
          pon(s('r' + i), { x, y: y - 5 * salto(cuenta), sx: 1 + 0.12 * cuenta, o })
        }
        pon(s('et'), { x: h[0] - 13, y: h[1] + 9 - jala, sx: rebota(tramo(t, 0.72, 0.95)), r: 7 * Math.sin(t * 9) * (1 - p * 0.5), o: t > 0.72 && t < 1.5 ? 1 : 0 })
        const gozo = tramo(t, 1.75, 1.95)
        const a = dePie(q, k + 'a', { x: DUENO, s: 0.42 }, { ...vive(t, 3), ...cara({ g: 0.4 + 0.6 * gozo }), mira: t < 0.35 ? [2, 3] : t < 2.3 ? [3.9, -0.6] : [0, 0], gira: 4 * (1 - tramo(t, 2.3, 2.5)), feliz: t > 1.95 && t < 2.3 ? 1 : 0 })
        const cel = [a.x + 17, a.y - 21]
        mano(q, k + 'ad', a, 1, t < 2.2 ? [cel[0] + 1, cel[1] + 6] : [a.x + 20, a.y - 3], PUNO, 1, JUSTO)
        ponCelular(q, k + 'cp', { x: cel[0], y: cel[1], s: 0.48, r: 8, cara: 0, lado: 1, o: t < 2.2 ? 1 : 0 })
        for (const i of [0, 1, 2]) {
          const w = tramo(t, 0.55 + i * 0.09, 1.0 + i * 0.09)
          pon(s('on' + i), { x: cel[0] + 8 + 34 * w, y: cel[1] - 4, sx: 0.7 + 1.2 * w, o: w > 0 && w < 1 ? 1 - w * w : 0 })
        }
        mano(q, k + 'ai', a, -1, [a.x - 20, a.y - 3], PUNO, -1)
        pon(s('ge'), { x: a.x + 2, y: 245 - 3 * salto(tramo(t, 1.94, 2.2)), sx: rebota(tramo(t, 1.94, 2.16)), o: t > 1.94 ? 1 : 0 })
        pon(s('gk'), { x: 17, y: 0.4 })
        traza(s('gqt'), suave(tramo(t, 2.05, 2.25)))
        ensena(q, k + 'ze', a, -1, t, 2.4, [a.x - 20, 322, 0.5], [402, 250, 1.4], { desde: 2.3, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Cotizar tarda una vida ═══════════════
/** Una barba de largo `h`; (0, 0) es la barbilla. `v` la mece. */
const barba = (h, v = 0) => {
  const b = Math.min(1, h / 40)
  return [[-13.4, -12], [-13.2, -4], [-10.6 - 1.6 * b + v * 0.2, h * 0.34], [-7.4 - 2.6 * b + v * 0.6, h * 0.7], [-2.4 + v, h], [2.4 + v, h + 1.4], [7.4 + 2.6 * b + v * 0.6, h * 0.7], [10.6 + 1.6 * b + v * 0.2, h * 0.34], [13.2, -4], [13.4, -12], [8.4, -5], [0, -3.4], [-8.4, -5]]
}
const mechon = (h, l, v = 0) => [0, 0.3, 0.6, 0.86].map((p) => [l * (4.6 - 1.4 * p) + v * p, 2 + (h - 3) * p])
/** La cotización: una hoja con su total. (0, 0) es su centro. */
const cotizacion = (n) => G(n, T(P.rect(-14, -18, 28, 36, 1.4), { cls: 'ln papel', amp: 0.2 }) + raya([L(-9.5, -12, 9.5, -12), L(-9.5, -7, 5, -7), L(-9.5, -2, 7.6, -2)], 'ln tintero tenue', 0.08) + letra('$', 0, 13.6, 16))

/** Pregunta cuánto sale. Para cuando ya le tienen el precio, trae la barba en el piso. */
export const cotiza = (g) => {
  const CLIENTE = 150
  const LISTO = 5.6 // ya le tiene su precio
  const CAJA = [222, 316] // la calculadora
  // la tira de la calculadora: por el mostrador y luego colgando. `l` es cuánto lleva
  const tira = (l, v) => Array.from({ length: 9 }, (_, i) => ((d) => (d < 24 ? [CAJA[0] - 4 - d, 311 - 3 * Math.sin((d / 24) * Math.PI)] : [197 - 2 * Math.min(1, (d - 24) / 8) + v * Math.max(0, (d - 34) / 50), 311 + (d - 24)]))((l * i) / 8))
  return {
    cuartos: ['frente'],
    foco: [156, 291, 262],
    dur: 10.4,
    cartel: 6.35,
    nudo: [240, 340],
    amarre: [286, 338],
    lazo: [48, 8],
    ata: [240, 336],
    cabezas: [[ATIENDE, 262], [CLIENTE, 262]],
    svg: (k) => arana(k + 'ar') + alguien(k + 'a', g.quien),
    encima: (k) =>
      T(D(tubo(tira(20, 0), 10)), { cls: 'ln papel', amp: 0.2, n: k + 'ti' }) +
      G(k + 'ca', T(P.poli([[-9, 0], [9, 0], [7.4, -9], [-7.4, -9]], true), { cls: 'ln tapa', amp: 0.15 }) + raya([L(-4.6, -6, 4.6, -6, 2), L(-5.4, -3, 5.4, -3, 2)], 'ln fino', 0.06)) +
      en(205, 323, telarana(k + 'te')) +
      brazo(k + 'ai') + lapiz(k + 'lp') + brazo(k + 'ad') + cotizacion(k + 'co') + destello(k + 'br', 24, 31, 11) +
      alguien(k + 'c', deCalle(joven), 0.4) + brazo(k + 'ci', 0.38) +
      T(D(barba(4)), { cls: 'ln papel', amp: 0.3, n: k + 'ba' }) + [-1, 0, 1].map((l) => T(D(mechon(4, l), false), { cls: 'ln tintero tenue', amp: 0.15, n: k + 'me' + (l + 1) })).join('') +
      G(k + 'bi', T(P.suave([[-8.6, 1.6], [-5, -1.8], [0, -0.6], [5, -1.8], [8.6, 1.6], [4.6, 1.8], [0, 0.8], [-4.6, 1.8]], true), { cls: 'ln papel', amp: 0.12 })) +
      G(k + 'bs', raya([P.suave([[-3, -39], [-2, -45], [3, -46.4], [6.4, -42], [5.4, 0]])], 'ln grueso', 0.12)) + brazo(k + 'cd', 0.38) +
      [0, 1, 2].map((i) => zeta(k + 'z' + i)).join('') + globo(k + 'gl', letra('¿Cuánto sale?', 0, 2.6, 7.4), 62, 18, 1),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponReloj(q, ruta(t, [[1.3, 0], [LISTO, 36, (x) => x * x * (3 - 2 * x)]]))
      const teclea = entre(t, 1.25, 1.5, 5.3, 5.45)
      // el cliente: joven, viejo y otra vez joven, porque ya es otro
      const viejo = t < 9.1 ? suave(tramo(t, 1.9, 5.2)) : 0
      const cx = ruta(t, [[7.35, CLIENTE], [9.05, -34, (x) => x * (0.6 + 0.4 * x)], [9.3, -34], [10.2, CLIENTE, frena]])
      const sale = si(t, 7.35, 9.05)
      const entra = si(t, 9.3, 10.1)
      const o = cx > -33 ? 1 : 0
      const duerme = entre(t, 3.5, 3.8, LISTO - 0.02, LISTO + 0.06)
      const lee = entre(t, 6.0, 6.3, 7.2, 7.35)
      const paso1 = sale ? -t * 9 : t * 15
      const c = dePie(q, k + 'c', { x: cx, s: mezcla(0.4, 0.375, viejo), r: 9 * viejo * (sale ? -1 : 1) + 4 * entra + 3 * duerme * Math.sin(t * 1.8), f: paso1, a: sale ? 0.32 : 0.8 * entra, o }, {
        ...vive(t, 2, (1 - 0.35 * viejo) * (1 - 0.92 * duerme) + 0.6 * golpe(t, LISTO + 0.1, 0.5)),
        ...cara({ g: 0.8 * (1 - tramo(t, 1.4, 2.2)) + 0.8 * tramo(t, 9.3, 9.5), e: 0.7 * entre(t, 2, 2.5, 3.4, 3.7), p: 0.5 * tramo(t, 6.6, 6.9) * (1 - tramo(t, 9, 9.1)), s: 0.8 * golpe(t, LISTO + 0.1, 0.5) }),
        mira: sale ? [-3.8, 0.6] : t > 1.5 && t < 2.6 ? [-3.2, -3.4] : [3.8, lee > 0.4 ? -1.4 : 0.2],
      })
      // la barba le sale de la barbilla y arrastra al irse
      const largo = 1 + 70 * viejo
      const grado = (c.r * Math.PI) / 180
      const [bx, by] = [c.x + 82 * c.s * Math.sin(grado), c.y - 82 * c.s * Math.cos(grado)]
      const vuela = (sale ? 7 : 0) + 1.6 * Math.sin(t * 2.2)
      const conBarba = viejo > 0.015 && o ? 1 : 0
      const topa = Math.min(largo, 379 - by)
      forma(s('ba'), barba(topa, vuela * viejo))
      pon(s('ba'), { x: bx, y: by, o: conBarba })
      ;[-1, 0, 1].forEach((l) => {
        const el = s('me' + (l + 1))
        forma(el, mechon(topa, l, vuela * viejo))
        pon(el, { x: bx, y: by, o: conBarba && topa > 16 ? 1 : 0 })
      })
      pon(s('bi'), { x: bx - (sale ? 1.4 : -1.4), y: by - 11.4, sx: rebota(tramo(viejo, 0.25, 0.5)), o: viejo > 0.25 && o ? 1 : 0 })
      // el bastón le llega con los años
      const conBaston = rebota(tramo(t, 4.7, 4.95)) * (t < 9.1 ? 1 : 0)
      const golpea = sale ? 7 * Math.sin(t * 9) : 0
      const puno = [cx + (sale ? -24 : 24) + golpea, 336]
      pon(s('bs'), { x: puno[0], y: 379, sx: sale ? -1 : 1, sy: conBaston, r: golpea * 0.6, o: conBaston > 0.05 && o ? 1 : 0 })
      const zan = 9 * Math.sin(t * 15) * entra
      const apoya = conBaston > 0.4 ? 1 : 0
      // al darse la vuelta, el bastón queda del otro lado
      const manoB = sale ? 'ci' : 'cd'
      const manoL = sale ? 'cd' : 'ci'
      mano(q, k + manoB, c, sale ? -1 : 1, [mezcla(cx + 19 * (sale ? -1 : 1) + zan, puno[0] + (sale ? 2 : -2), apoya), mezcla(c.y - 4, puno[1], apoya)], PUNO, sale ? -1 : 1, apoya ? JUSTO : undefined)
      mano(q, k + manoL, c, sale ? 1 : -1, [cx - 19 * (sale ? -1 : 1) - zan, c.y - 4], PUNO, sale ? 1 : -1)
      if (!o) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      duermeZ(q, k + 'z', t, cx + 12, c.y - 62, duerme > 0.6 ? 1 : 0)
      const g1 = rebota(tramo(t, 0.1, 0.35)) * (1 - tramo(t, 1.1, 1.22))
      pon(s('gl'), { x: 128, y: 246, sx: g1, o: g1 > 0.05 ? 1 : 0 })
      // la araña y su telaraña también tuvieron tiempo
      const teje = rebota(tramo(t, 3, 3.5)) * (1 - tramo(t, 9.1, 9.3))
      pon(s('te'), { sx: teje, o: teje > 0.03 ? 1 : 0 })
      const baja = suave(tramo(t, 2.6, 4.4)) * (1 - suave(tramo(t, LISTO, LISTO + 0.5)))
      ponArana(q, k + 'ar', t, { x: 190, y: mezcla(180, 262, baja) + 2 * Math.sin(t * 2.4), camina: baja < 0.98 ? 1 : 0, o: baja > 0.01 ? 1 : 0 })
      // él: suma, suma, suma… y la alza como si acabara de empezar
      const espera = entre(t, 0.7, 0.9, 1.15, 1.3)
      const alza = rebota(tramo(t, LISTO, LISTO + 0.28)) * (1 - suave(tramo(t, 7.5, 8.1)))
      const guarda = suave(tramo(t, 8.7, 9))
      const triste = tramo(t, 7.4, 7.8) * (1 - tramo(t, 9.2, 9.5))
      const a = busto(q, k + 'a', { x: ATIENDE, y: 331, r: 4 * teclea - 3 * alza * (1 - triste) }, {
        ...vive(t, 5, 1 - 0.2 * teclea),
        ...cara({ g: Math.max(0.7 * (1 - tramo(t, 1.3, 1.6)), entre(t, LISTO, LISTO + 0.1, 7.3, 7.5), 0.7 * tramo(t, 9.4, 9.7)), p: 0.9 * triste, e: 0.3 * teclea, abre: 0.4 * entre(t, LISTO, LISTO + 0.1, 6.2, 6.5) }),
        mira: teclea > 0.4 ? [Math.sin(t * 5) > 0 ? -2.4 : 1.6, 3.4] : [-3.8, t > 7.3 && t < 9.2 ? 1 : 0.2],
        gira: 3 * teclea * Math.sin(t * 5),
        feliz: t > LISTO + 0.05 && t < LISTO + 0.75 ? 1 : 0,
        gota: teclea > 0.6 && t > 3 ? (t * 1.2) % 1 : -1,
      }, true)
      const pica = Math.abs(Math.sin(t * 21)) * teclea
      const hojaEn = [a.x - 41 + 3 * triste, mezcla(308, 279, alza)]
      let mi = [mezcla(a.x - 21, CAJA[0] + 3 * Math.sin(t * 13), teclea), mezcla(312, 308 - 5 * pica, teclea)]
      const conHoja = t > LISTO - 0.02 && t < 9
      if (conHoja) mi = [mezcla(hojaEn[0] + 3, a.x - 21, guarda), mezcla(hojaEn[1] + 17, 312, guarda)]
      mano(q, k + 'ai', a, -1, mi, PUNO, -1, JUSTO)
      const escribe = 3 * Math.sin(t * 17) * teclea
      mano(q, k + 'ad', a, 1, [mezcla(mezcla(a.x + 21, a.x + 14 + escribe, teclea), a.x + 27, espera), mezcla(mezcla(312, 309, teclea), a.y - 44, espera)], aMedias({ i: 1 }, espera), 1, JUSTO)
      pon(s('lp'), { x: a.x + 12 + escribe, y: 313, r: 28, o: teclea > 0.4 ? 1 : 0 })
      pon(s('ca'), { x: CAJA[0], y: CAJA[1], sy: 1 - 0.12 * pica })
      pon(s('co'), { x: hojaEn[0], y: hojaEn[1] + 40 * guarda, r: mezcla(-7, 12, triste) + 2 * Math.sin(t * 8) * alza, sx: rebota(tramo(t, LISTO, LISTO + 0.25)) * (1 - guarda), o: conHoja && guarda < 0.95 ? 1 : 0 })
      pon(s('br'), { x: hojaEn[0], y: hojaEn[1], r: 6 * Math.sin(t * 7), sx: 0.9 + 0.12 * Math.sin(t * 10), o: entre(t, LISTO + 0.12, LISTO + 0.3, 6.8, 7.1) })
      const cuelga = 76 * suave(tramo(t, 1.5, 5.4)) * (1 - acelera(tramo(t, 8.9, 9.4)))
      forma(s('ti'), tubo(tira(Math.max(4, cuelga), 2.4 * Math.sin(t * 2.6)), 10))
      ve(s('ti'), cuelga > 3 ? 1 : 0)
    },
    ya: {
      foco: [158, 291, 256],
      celu: [204, 252, 26.6, 47.6],
      quita: ['ti', 'ca', 'te', 'lp', 'br', 'ba', 'me0', 'me1', 'me2', 'bi', 'bs', 'z0', 'z1', 'z2', 'ar'],
      svg: (k) => ondas(k + 'on') + brazo(k + 'cb') + celular(k + 'cp') + globo(k + 'ge', letra('Cotizado', -7, 2.6, 7.4) + G(k + 'gk', palomita(k + 'gq', 0.45)), 62, 18, 1) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponReloj(q, 0)
        const toca = 0.42 // lo pide y ya
        const va = suave(tramo(t, toca + 0.2, toca + 0.66))
        const llego = tramo(t, toca + 0.62, toca + 0.72)
        const gozo = tramo(t, 1.5, 1.7)
        const c = dePie(q, k + 'c', { x: 142, s: 0.4, sube: 3 * golpe(t, 1.62, 0.3) }, { ...vive(t, 2), ...cara({ g: 0.6 + 0.4 * gozo, s: 0.5 * golpe(t, toca + 0.7, 0.5) }), mira: llego > 0.5 && t < 1.7 ? [2.6, 2.4] : [3.8, 0], feliz: t > 1.62 && t < 2.5 ? 1 : 0 })
        const m0 = [c.x + 27, c.y - 21]
        mano(q, k + 'ci', c, -1, [c.x - 19, c.y - 4], PUNO, -1)
        const recibe = entre(t, toca + 0.35, toca + 0.6, 9, 9.1)
        mano(q, k + 'cd', c, 1, [mezcla(c.x + 19, m0[0], recibe), mezcla(c.y - 4, m0[1], recibe)], PUNO, 1, JUSTO)
        const a = busto(q, k + 'a', { x: ATIENDE, y: 331 }, { ...vive(t, 5), ...cara({ g: 0.5 + 0.5 * gozo }), mira: t < toca + 0.15 ? [-1.8, 3.2] : t < 2.3 ? [-3.8, 0.4] : [0, 0], gira: -3 * tramo(t, 0.6, 0.8) * (1 - tramo(t, 2.3, 2.5)), feliz: t > 1.7 && t < 2.3 ? 1 : 0 }, true)
        const cel = [a.x - 19, a.y - 26]
        mano(q, k + 'cb', a, -1, [cel[0], cel[1] + 7], PUNO, -1, JUSTO)
        ponCelular(q, k + 'cp', { x: cel[0], y: cel[1], s: 0.5, r: -8, cara: 0, lado: -1, o: t < 2.2 ? 1 : 0 })
        verBrazo(q, k + 'ai', 0)
        const pica = entre(t, 0.2, 0.36, toca + 0.04, toca + 0.25)
        mano(q, k + 'ad', a, 1, [mezcla(a.x + 21, cel[0] + 9, pica), mezcla(312, cel[1] - 1, pica)], pica > 0.4 ? { i: 1, r: -60 } : PUNO, 1, JUSTO)
        for (const i of [0, 1, 2]) {
          const w = tramo(t, toca + i * 0.08, toca + 0.45 + i * 0.08)
          pon(s('on' + i), { x: cel[0] - 7 - 24 * w, y: cel[1] - 3, r: 180, sx: 0.7 + 1.1 * w, o: w > 0 && w < 1 ? 1 - w * w : 0 })
        }
        const [hx, hy] = arco(va, [cel[0], cel[1]], [m0[0] + 1, m0[1] - 17], 26)
        pon(s('co'), { x: hx, y: hy, r: -16 * salto(va) + 3, sx: mezcla(0.3, 0.86, va), o: va > 0 ? 1 : 0 })
        const g0 = rebota(tramo(t, 0.02, 0.2)) * (1 - tramo(t, toca + 0.1, toca + 0.2))
        pon(s('gl'), { x: 122, y: 246, sx: g0, o: g0 > 0.05 ? 1 : 0 })
        pon(s('ge'), { x: 122, y: 243 - 3 * salto(tramo(t, 1.62, 1.9)), sx: rebota(tramo(t, 1.62, 1.84)), o: t > 1.62 ? 1 : 0 })
        pon(s('gk'), { x: 21, y: 0.4 })
        traza(s('gqt'), suave(tramo(t, 1.76, 1.96)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [cel[0], cel[1], 0.5], [204, 252, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'cb' })
      },
    },
  }
}

// ═══════════════ Sí hay, nomás que no aparece ═══════════════
// Lo que sale de una caja sin nombre. Cada cosa se apoya en (0, 0).
const TILICHES = {
  pato: () => T(P.suave([[-8, 0], [-12.4, -4], [-12, -8], [-6, -7], [0, -8.4], [-0.6, -13], [3, -17], [8, -15.4], [8.8, -10.6], [6.6, -8], [9, -4], [6, 0]], true), { cls: 'ln papel', amp: 0.15 }) + T(P.poli([[8.4, -13.6], [13.6, -12.4], [8.6, -10.6]], true), { cls: 'ln fino tapa', amp: 0.08 }) + '<circle class="tinta" cx="5" cy="-13" r="1.1"/>' + raya([P.suave([[-7, -5], [-3, -3.4], [1, -5]])], 'ln tintero', 0.06),
  bota: () => T(P.suave([[-7, -21], [-7, -21], [2.4, -21], [2.4, -21], [2.6, -10], [10.6, -6.6], [12, -1], [12, 0], [12, 0], [-7, 0], [-7, 0]], true), { cls: 'ln papel', amp: 0.15 }) + raya([L(-7, -16.6, 2.4, -16.6, 2), L(-7, -2.8, 12, -2.8, 3), L(2.6, -10, -0.6, -8.6, 2)], 'ln tintero', 0.06),
  espina: () => T(P.suave([[8, -10], [15, -6], [8, -2], [5, -6]], true), { cls: 'ln papel', amp: 0.12 }) + raya([L(5, -6, -13, -6, 3), L(0, -11, 0, -1, 2), L(-4.4, -10, -4.4, -2, 2), L(-8.8, -9, -8.8, -3, 2), P.poli([[-17, -11], [-13, -6], [-17, -1]])], 'ln', 0.12) + '<circle class="tinta" cx="10" cy="-6.6" r="1"/>',
  trompeta: () => T(P.poli([[-15, -8.4], [5, -8.4], [14, -15], [14, 1.6], [5, -5], [-15, -5]], true), { cls: 'ln papel', amp: 0.15 }) + raya([L(-6, -8.4, -6, -13, 2), L(-2, -8.4, -2, -13, 2), L(2, -8.4, 2, -13, 2), P.suave([[-9, -5], [-8, 0], [2, 0], [3.4, -5]])], 'ln', 0.1),
}
/** Un clavado a la caja y salen mil cosas, menos lo que pidieron. Estaba en el anaquel. */
export const busca = (g) => {
  const [CLIENTE, X, DUENO, TAPA] = [414, 482, 548, 338]
  const AHI = [562, 252] // ahí estuvo siempre
  // qué sale volando, cuándo y dónde cae
  const VUELA = [
    { n: 'bota', en: 1.95, a: [448, 379], h: 74, g: -340 },
    { n: 'pato', en: 2.45, a: [CLIENTE, 269], h: 58, g: -360 },
    { n: 'eventos', en: 2.95, a: [532, 379], h: 92, g: 360 },
    { n: 'espina', en: 5.65, a: [452, 360], h: 88, g: -372 },
    { n: 'spa', en: 6.05, a: [586, 379], h: 74, g: 340 },
    { n: 'gimnasio', en: 6.45, a: [556, 379], h: 96, g: 720 },
  ]
  return {
    cuartos: ['trabajo'],
    foco: [488, 290, 214],
    dur: 11,
    cartel: 2.75,
    nudo: [X, 356],
    amarre: [446, 354],
    lazo: [38, 7],
    ata: [X, 348],
    cabezas: [[CLIENTE, 260]],
    svg: (k) =>
      // cajas y más cajas, ninguna con nombre
      [[500, 292, 28, 21], [535, 292, 30, 25], [571, 292, 26, 18], [503, 332, 32, 24], [540, 332, 26, 18], [573, 332, 26, 25]].map(([x, y, w, h]) => en(x, y, caja(-w / 2, -h, w, h, 1.4) + raya([L(-w / 2, -h + 6.4, w / 2, -h + 6.4), L(0, -h, 0, -h + 6.4, 2)], 'ln fino', 0.08))).join('') +
      g.cosa(k + 'ob') + destello(k + 'br', 15, 21, 9),
    encima: (k) =>
      alguien(k + 'c', deCalle(clienta), 0.4) + brazo(k + 'ci', 0.38) + brazo(k + 'cd', 0.38) +
      G(k + 'c0', T(P.poli([[-37, 0], [37, 0], [34, -7], [-34, -7]], true), { cls: 'blq', amp: 0.1 }) + raya([L(-37, 0, -34, -7, 2), L(37, 0, 34, -7, 2), L(-34, -7, 34, -7)], 'ln fino', 0.1)) +
      VUELA.map((v, i) => G(k + 'v' + i, TILICHES[v.n]?.() || cosa(v.n, k + 'vc' + i))).join('') +
      alguien(k + 'a', g.dePie) + en(0, 0, G(k + 'tm', TILICHES.trompeta())) + brazo(k + 'ai') + brazo(k + 'ad') + telarana(k + 'te') +
      G(k + 'c1', caja(-37, 0, 74, 42, 1.5) + raya([L(-37, 8, 37, 8), L(0, 0, 0, 8, 2)], 'ln fino tenue') + letra('Varios', 0, 28, 13, ' lo-claro')) +
      [0, 1].map((i) => G(k + 'cf' + i, T(P.poli([[0, 0], [i ? 19 : -19, 0], [i ? 17 : -17, 8], [i ? -2 : 2, 8]], true), { cls: 'ln tapa', amp: 0.15 }))).join('') +
      polvo(k + 'po', 5, 4) + globo(k + 'g0', en(0, 9.6, g.cosa(k + 'gx'), 0.86), 36, 30, -1) + globo(k + 'g1', letra('Sí hay', 0, 2.8, 8), 36, 18, 1) + globo(k + 'g2', letra('No hay', 0, 2.8, 8), 38, 18, 1),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponAnaquel(q, false)
      pon(s('ob'), { x: AHI[0], y: AHI[1], sy: 1 + 0.1 * golpe(t, 9, 0.4) })
      // ─── él: brinca, sale, se vuelve a meter
      const ADENTRO = 1.45
      const brinca = tramo(t, 1.05, ADENTRO)
      const sale1 = tramo(t, 3.75, 3.95)
      const mete2 = tramo(t, 5.05, 5.35)
      const sale2 = tramo(t, 7.15, 7.35)
      const baja = tramo(t, 10.1, 10.5) // y ya se sale de la caja
      const volteado = t < 3.75 ? suave(brinca) : t < 5.05 ? 1 - suave(sale1) : t < 7.15 ? suave(mete2) : 1 - suave(sale2)
      const patalea = si(t, ADENTRO, 3.75) || si(t, 5.35, 7.15) ? 1 : 0
      const afuera = 1 - volteado
      let [x, sube] = [mezcla(DUENO, X, suave(brinca)), mezcla(0, 24, suave(brinca)) + 34 * salto(brinca)]
      if (t > 3.75) sube = mezcla(24, 6, afuera) + 12 * salto(t < 5 ? sale1 : t < 7 ? mete2 : sale2)
      if (t > 10) [x, sube] = [mezcla(X, DUENO, suave(baja)), mezcla(6, 0, suave(baja)) + 30 * salto(baja)]
      const presume = entre(t, 3.95, 4.1, 4.75, 4.95)
      const encoge = entre(t, 7.4, 7.6, 8.5, 8.7)
      const lave = tramo(t, 9.15, 9.3) * (1 - tramo(t, 9.95, 10.1)) // la ve
      const frente = entre(t, 9.5, 9.66, 9.95, 10.1)
      const a = dePie(q, k + 'a', { x: x + 1.4 * Math.sin(t * 23) * patalea, s: 0.42, r: -180 * volteado + 5 * Math.sin(t * 19) * patalea, sube, f: patalea ? t * 24 : 0, a: 0.75 * patalea + 0.5 * salto(brinca) }, {
        ...vive(t, 3, 1 + 0.4 * lave * (1 - frente)),
        ...cara({ g: Math.max(0.8 * (1 - tramo(t, 5, 5.1)), presume, 0.8 * tramo(t, 10.2, 10.5)), p: 0.7 * encoge + 0.8 * frente, s: lave * (1 - frente), abre: 0.4 * presume + 0.35 * si(t, 0.55, 0.95) }),
        mira: lave > 0.4 ? [3.8, -3.6] : [-3.8, 0.4],
        gira: 4 * presume * Math.sin(t * 11) + 6 * lave * (1 - frente),
        feliz: t > 4 && t < 4.7 ? 1 : 0,
      })
      // sus manos: solo se ven cuando no está de cabeza
      const visibles = volteado < 0.45 ? 1 : 0
      const claro = entre(t, 0.45, 0.6, 0.9, 1.05)
      const tm = [a.x - 21, a.y - 58]
      let mi = [a.x - 20, a.y - 3]
      let md = [a.x + 20, a.y - 3]
      if (claro > 0) mi = [mezcla(mi[0], a.x - 5, claro), mezcla(mi[1], a.y - 22, claro)]
      if (t > 3.75 && t < 5.05) [mi, md] = [[mezcla(a.x - 18, tm[0], presume), mezcla(a.y - 8, tm[1], presume)], [a.x + 19, a.y - 9]]
      if (t > 7.15) [mi, md] = [[mezcla(a.x - 19, a.x - 30, encoge), mezcla(a.y - 7, a.y - 27, encoge)], [mezcla(a.x + 19, a.x + 30, encoge), mezcla(a.y - 7, a.y - 27, encoge)]]
      if (frente > 0) mi = [mezcla(mi[0], a.x - 3, frente), mezcla(mi[1], a.y - 55, frente)]
      mano(q, k + 'ai', a, -1, mi, frente > 0.3 ? aMedias(PALMA, frente) : aMedias(PALMA, encoge), -1, JUSTO)
      mano(q, k + 'ad', a, 1, md, aMedias(PALMA, encoge), 1, JUSTO)
      if (!visibles) (verBrazo(q, k + 'ai', 0), verBrazo(q, k + 'ad', 0))
      // lo primero que sacó: una trompeta, muy orgulloso
      const tira1 = tramo(t, 4.8, 5.35)
      const [tx, ty] = arco(tira1, [tm[0] - 6, tm[1] + 4], [566, 372], 46)
      const regresa = (i) => tramo(t, 9.75 + i * 0.07, 10.15 + i * 0.07)
      const rt = regresa(6)
      const [rx, ry] = arco(suave(rt), [566, 372], [X, 352], 60)
      pon(s('tm'), { x: rt > 0 ? rx : tx, y: rt > 0 ? ry : ty, r: rt > 0 ? -200 * rt : -12 + 372 * tira1, o: t > 3.82 && rt < 0.95 ? 1 : 0 })
      // ─── la caja
      const tiembla1 = 2.2 * Math.sin(t * 31) * patalea + 3 * golpe(t, ADENTRO, 0.3)
      pon(s('c0'), { x: X + tiembla1 * 0.5, y: TAPA })
      pon(s('c1'), { x: X + tiembla1 * 0.5, y: TAPA, r: 0.5 * tiembla1 })
      for (const i of [0, 1]) pon(s('cf' + i), { x: X + (i ? 37 : -37) + tiembla1 * 0.5, y: TAPA, r: (i ? -1 : 1) * (6 + 14 * Math.abs(Math.sin(t * 15)) * patalea) })
      // ─── lo que sale volando
      VUELA.forEach((v, i) => {
        const p = tramo(t, v.en, v.en + 0.62)
        const r1 = regresa(i)
        const enCabeza = v.n === 'pato'
        let [vx, vy] = arco(p, [X, TAPA - 4], v.a, v.h)
        let r = v.g * p
        if (enCabeza && p === 1) [vx, vy, r] = [cx() - 1, cy() - 66 + 3 * golpe(t, v.en + 0.62, 0.3), 5 * Math.sin(t * 3)]
        else if (p === 1) vy -= 5 * salto(tramo(t, v.en + 0.62, v.en + 0.82))
        if (r1 > 0 && !enCabeza) {
          ;[vx, vy] = arco(suave(r1), v.a, [X, 352], 66)
          r = v.g - 260 * r1
        }
        pon(s('v' + i), { x: vx, y: vy, r, o: p > 0 && (enCabeza ? t < 9.35 : r1 < 0.95) ? 1 : 0 })
      })
      ponPolvo(q, k + 'po', 5, Math.max(tramo(t, ADENTRO, ADENTRO + 0.55) % 1, tramo(t, 5.35, 5.9) % 1, tramo(t, 7.2, 7.75) % 1), X, TAPA, 44)
      // salió con todo y telaraña
      const conTela = t > 7.2 && t < 10.1 ? 1 : 0
      pon(s('te'), { x: a.x - 14, y: a.y - 69, r: 8, sx: 0.95, o: conTela * tramo(t, 7.24, 7.34) })
      // ─── quien espera
      function cx() {
        return ruta(t, [[8.55, CLIENTE], [9.3, 300, acelera], [9.95, 300], [10.75, CLIENTE, frena]])
      }
      const seVa = si(t, 8.55, 9.3)
      const llega = si(t, 9.95, 10.65)
      const anda = Math.max(seVa, llega)
      const x1 = cx()
      const no = entre(t, 4.2, 4.35, 4.8, 4.95)
      const cayo = golpe(t, 3.07, 0.5)
      const c = dePie(q, k + 'c', { x: x1, s: 0.4, r: (seVa ? -4 : 4) * anda, f: t * 15 * (seVa ? -1 : 1), a: 0.8 * anda, o: x1 > 306 ? 1 : 0, sube: -3 * cayo }, {
        ...vive(t, 2, 1 + 0.4 * cayo),
        ...cara({ g: 0.8 * (1 - tramo(t, 1.5, 1.9)) + 0.8 * tramo(t, 9.95, 10.2), s: 0.7 * entre(t, 1.5, 1.6, 2.3, 2.6) + cayo, e: 0.8 * tramo(t, 3.4, 3.6) * (1 - tramo(t, 9.2, 9.3)) }),
        mira: seVa ? [-3.8, 0] : t > 3.05 && t < 3.6 ? [0, -4] : [3.8, t > 1.4 && t < 7.2 ? 0.8 : 0],
        gira: 9 * Math.sin(t * 13) * no,
      })
      function cy() {
        return 380 - 108 * 0.4 + 3 * golpe(t, 3.07, 0.5)
      }
      const zan = 9 * Math.sin(t * 15) * anda
      const pide = entre(t, 0.05, 0.25, 0.95, 1.15)
      mano(q, k + 'ci', c, -1, [x1 - 19 - zan, c.y - 4], PUNO, -1)
      mano(q, k + 'cd', c, 1, [mezcla(x1 + 19 + zan, x1 + 28, pide), mezcla(c.y - 4, c.y - 24, pide)], aMedias({ i: 1 }, pide), 1)
      if (x1 <= 306) (verBrazo(q, k + 'ci', 0), verBrazo(q, k + 'cd', 0))
      const crece = (a0, b0) => rebota(tramo(t, a0, a0 + 0.24)) * (1 - tramo(t, b0, b0 + 0.12))
      const [p0, p1, p2] = [crece(0.06, 1.05), crece(0.5, 1), crece(7.45, 8.5)]
      pon(s('g0'), { x: 444, y: 243, sx: p0, o: p0 > 0.05 ? 1 : 0 })
      pon(s('g1'), { x: 512, y: 250, sx: p1, o: p1 > 0.05 ? 1 : 0 })
      pon(s('g2'), { x: 452, y: 246, sx: p2, o: p2 > 0.05 ? 1 : 0 })
      pon(s('br'), { x: AHI[0], y: AHI[1] - 11, r: 8 * Math.sin(t * 5), sx: 0.92 + 0.12 * Math.sin(t * 9), o: entre(t, 8.95, 9.1, 9.9, 10.1) })
    },
    ya: {
      foco: [484, 288, 212],
      celu: [486, 250, 26.6, 47.6],
      quita: ['br', 'c0', 'c1', 'cf0', 'cf1', 'tm', 'te', 'g1', 'g2', ...VUELA.map((_, i) => 'v' + i), 'po0', 'po1', 'po2', 'po3', 'po4'],
      svg: (k) => G(k + 'pi', T(P.suave([[0, 0], [0, 0], [-8, -11], [-9.6, -19], [0, -27], [9.6, -19], [8, -11]], true), { cls: 'azul', amp: 0.2 }) + T(P.circ(0, -17.4, 3.4, 9), { cls: 'ln tapa', amp: 0.1 })) + celular(k + 'cp') + g.cosa(k + 'co') + globo(k + 'ok', palomita(k + 'okp', 0.62), 25, 19, -1) + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponAnaquel(q, false)
        const [cx, X1] = [440, 528]
        const [toca, da] = [suave(tramo(t, 0.78, 1.08)), suave(tramo(t, 1.25, 1.65))]
        const c = dePie(q, k + 'c', { x: cx, s: 0.4 }, { ...vive(t, 2), ...cara({ g: 0.6 + 0.4 * tramo(t, 1.6, 1.8) }), mira: t < 1.25 ? [3.8, -0.6] : t < 2.3 ? [2.4, 2.4] : [3.6, -1], feliz: t > 1.75 && t < 2.5 ? 1 : 0 })
        const a = dePie(q, k + 'a', { x: X1, s: 0.42, r: 5 * toca * (1 - da) - 4 * da * (1 - tramo(t, 1.95, 2.15)), sube: 4 * toca * (1 - da) }, { ...vive(t, 3), ...cara({ g: 0.5 + 0.5 * tramo(t, 0.6, 0.8) }), mira: t < 0.4 ? [-2, 3] : t < 1.2 ? [3.6, -3.6] : t < 2.3 ? [-3.8, 0.4] : [0, 0], gira: t > 0.4 && t < 1.2 ? 5 : -2 })
        // el celular le dice dónde
        const cel = [a.x - 18, a.y - 22]
        ponCelular(q, k + 'cp', { x: cel[0], y: cel[1], s: 0.48, r: -8, cara: 0, lado: -1, o: t < 1.2 ? 1 : 0 })
        const cae = acelera(tramo(t, 0.34, 0.56))
        pon(s('pi'), { x: AHI[0], y: AHI[1] - 25 - 26 * (1 - cae), sx: 1 + 0.2 * golpe(t, 0.56, 0.25), sy: 1 - 0.24 * golpe(t, 0.56, 0.25), o: t > 0.34 ? 1 - tramo(t, 1.05, 1.2) : 0 })
        // la toma y se la da
        const lleva = tramo(t, 1.02, 1.06)
        const enMano = [mezcla(AHI[0], cx + 30, da), mezcla(AHI[1], c.y - 12, da) - 14 * salto(da)]
        ve(s('ob'), lleva > 0.5 ? 0 : 1)
        pon(s('co'), { x: enMano[0], y: enMano[1], o: lleva > 0.5 ? 1 : 0 })
        const suelta = tramo(t, 1.72, 1.92)
        // la alcanza con la derecha y se la pasa a la izquierda para darla
        const conD = Math.min(toca, 1 - tramo(t, 1.25, 1.4))
        mano(q, k + 'ad', a, 1, [mezcla(a.x + 20, enMano[0] - 4, conD), mezcla(a.y - 3, enMano[1] - 7, conD)], PUNO, 1, JUSTO)
        const conI = tramo(t, 1.25, 1.4) * (1 - suelta)
        const baseI = t < 1.2 ? [cel[0], cel[1] + 7] : [a.x - 20, a.y - 3]
        mano(q, k + 'ai', a, -1, [mezcla(baseI[0], enMano[0] + 9, conI), mezcla(baseI[1], enMano[1] - 7, conI)], PUNO, -1, JUSTO)
        mano(q, k + 'ci', c, -1, [cx - 19, c.y - 4], PUNO, -1)
        const pesca = tramo(t, 1.35, 1.65)
        mano(q, k + 'cd', c, 1, [mezcla(cx + 19, cx + 23, pesca), mezcla(c.y - 4, c.y - 17, pesca)], PUNO, 1, JUSTO)
        const g0 = rebota(tramo(t, 0.02, 0.2)) * (1 - tramo(t, 1.1, 1.2))
        pon(s('g0'), { x: 466, y: 243, sx: g0, o: g0 > 0.05 ? 1 : 0 })
        pon(s('ok'), { x: cx + 10, y: 243 - 3 * salto(tramo(t, 1.72, 2)), sx: rebota(tramo(t, 1.66, 1.88)), o: t > 1.66 ? 1 : 0 })
        traza(s('okpt'), suave(tramo(t, 1.8, 2)))
        ensena(q, k + 'ze', a, -1, t, 2.3, [a.x - 20, 322, 0.5], [486, 250, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}

// ═══════════════ Se va y se los lleva ═══════════════
/** Alguien a medio rasurar: la capa puesta y la barba de espuma. */
const aMedioCorte = (cuerpo) => (k) =>
  deCalle(cuerpo)(k) +
  T(P.suave([[131, 147], [169, 147], [188, 160], [200, 200], [212, 262], [180, 268], [150, 270], [120, 268], [88, 262], [100, 200], [112, 160]], true), { cls: 'ln papel', amp: 0.5 }) +
  raya([P.suave([[150, 152], [148, 200], [152, 262]]), P.suave([[122, 172], [114, 214], [112, 258]]), P.suave([[178, 172], [186, 214], [188, 258]])], 'ln tintero tenue', 0.3) +
  T(P.suave([[116, 100], [113, 116], [120, 122], [122, 134], [133, 134], [140, 142], [150, 138], [160, 142], [167, 134], [178, 134], [180, 122], [187, 116], [184, 100], [176, 108], [168, 117], [150, 119], [132, 117], [124, 108]], true), { cls: 'ln papel', amp: 0.6 })
/** El maletín de quien se va; (0, 0) es de donde se agarra. */
const maletin = (n) => G(n, raya([P.suave([[-5, 5], [-4.6, 0], [0, -1.4], [4.6, 0], [5, 5]])], 'ln', 0.1) + T(P.rect(-14, 4, 28, 19, 2.4), { cls: 'ln papel', amp: 0.2 }) + raya([L(-14, 11, 14, 11), P.circ(-3, 17.6, 1.8, 7), P.circ(3, 17.6, 1.8, 7), L(-1.8, 16.2, 3.6, 8.6, 2), L(1.8, 16.2, -3.6, 8.6, 2)], 'ln tintero', 0.08))

/** Se despide el barbero… y detrás de él se va toda la fila. El último, a medio rasurar. */
export const selleva = (g) => {
  const RADIO = 15
  const VAN = [chinos, calvo, godin]
  return {
    cuartos: ['frente'],
    foco: [156, 291, 262],
    dur: 10.6,
    cartel: 3.05,
    nudo: [240, 340],
    amarre: [286, 338],
    lazo: [48, 8],
    ata: [240, 336],
    cabezas: [[ATIENDE, 262]],
    svg: (k) => alguien(k + 'a', g.quien),
    encima: (k) =>
      brazo(k + 'ai') + brazo(k + 'ad') + rodadora(k + 'ro', RADIO) +
      VAN.map((c, i) => alguien(k + 'n' + i, deCalle(c), 0.4) + brazo(k + 'n' + i + 'i', 0.38) + brazo(k + 'n' + i + 'd', 0.38)).join('') +
      alguien(k + 'u', aMedioCorte(galan), 0.4) +
      alguien(k + 'b', parado(joven), 0.4) + brazo(k + 'bi', 0.38) + maletin(k + 'ml') + brazo(k + 'bd', 0.38) +
      globo(k + 'gl', letra('Ya me voy', 0, 2.6, 7.4), 50, 18, 1),
    paso(q, t, k) {
      const s = (n) => q(k + n)
      ponReloj(q, 0)
      // el que se va, con su maletín
      const bx = ruta(t, [[1.05, 160], [2.05, -40, acelera], [9.55, -40], [10.45, 160, frena]])
      const sale = si(t, 1.05, 2.05)
      const llega = si(t, 9.55, 10.35)
      const anda = Math.max(sale, llega)
      const o = bx > -39 ? 1 : 0
      const adios = entre(t, 0.1, 0.3, 0.85, 1.05)
      const b = dePie(q, k + 'b', { x: bx, s: 0.4, r: (sale ? -4 : 4) * anda, f: t * 15 * (sale ? -1 : 1), a: 0.8 * anda, o }, { ...vive(t, 1), ...cara({ g: 0.8, abre: 0.3 * adios * Math.abs(Math.sin(t * 12)) }), mira: sale ? [-3.8, 0] : [3.8, 0], gira: 3 * adios })
      const zan = 8 * Math.sin(t * 15) * anda
      const ml = [bx - 21 - zan, b.y - 5]
      mano(q, k + 'bi', b, -1, ml, PUNO, -1)
      pon(s('ml'), { x: ml[0], y: ml[1], r: 7 * Math.sin(t * 15) * anda, o })
      mano(q, k + 'bd', b, 1, [mezcla(bx + 19 + zan, bx + 35 + 3 * Math.sin(t * 15), adios), mezcla(b.y - 4, b.y - 38, adios)], aMedias(PALMA, adios), 1)
      if (!o) (verBrazo(q, k + 'bi', 0), verBrazo(q, k + 'bd', 0))
      const g1 = rebota(tramo(t, 0.12, 0.36)) * (1 - tramo(t, 0.95, 1.07))
      pon(s('gl'), { x: 134, y: 243, sx: g1, o: g1 > 0.05 ? 1 : 0 })
      // y todos los demás, al mismo paso
      VAN.forEach((_, i) => {
        const x = 350 + i * 46 - 148 * Math.max(0, t - 1.35)
        const v = x > -26 && x < 348 ? 1 : 0
        const n = dePie(q, k + 'n' + i, { x, s: 0.4, r: -4, f: -t * 13, a: 0.8, o: v, sube: 1.5 * Math.abs(Math.sin(t * 13)) }, { ...vive(t, i + 2), ...cara({ g: 0.6 }), mira: [-3.8, 0] })
        const z = 9 * Math.sin(t * 13)
        mano(q, k + 'n' + i + 'i', n, -1, [x - 19 - z, n.y - 4], PUNO, -1)
        mano(q, k + 'n' + i + 'd', n, 1, [x + 19 + z, n.y - 4], PUNO, 1)
        if (!v) (verBrazo(q, k + 'n' + i + 'i', 0), verBrazo(q, k + 'n' + i + 'd', 0))
      })
      // el último iba a la mitad
      const ux = ruta(t, [[3.9, 350], [5.05, 158, frena], [6.15, 158], [6.95, -40, acelera]])
      const corre = Math.max(si(t, 3.9, 4.95), si(t, 6.15, 6.95))
      const penoso = si(t, 5.05, 6.15)
      dePie(q, k + 'u', { x: ux, s: 0.4, r: -5 * corre, f: -t * 21, a: 0.7 * corre, o: ux > -39 && ux < 348 ? 1 : 0, sube: 3 * entre(t, 5.45, 5.6, 5.85, 6) + 2 * Math.abs(Math.sin(t * 21)) * corre }, { ...vive(t, 6, 1 + 0.25 * penoso), ...cara({ p: 0.7 * penoso }), mira: penoso ? [t < 5.8 ? 3.9 : -3.9, 0] : [-3.8, 0] })
      // y ya no quedó nadie
      const rx = mezcla(352, -34, tramo(t, 7.05, 9.0))
      const topa = Math.abs(Math.sin(rx * 0.034))
      pon(s('ro'), { x: rx, y: 379 - RADIO - 22 * topa, r: (rx / RADIO) * 57, sx: 1, sy: 1 - 0.14 * Math.max(0, 1 - 5 * topa), o: t > 7.05 && t < 9 ? 1 : 0 })
      // él se queda viendo
      const saluda = entre(t, 0.35, 0.55, 1.2, 1.4)
      const detiene = entre(t, 5.05, 5.25, 6.2, 6.4) // al menos este…
      const solo = tramo(t, 6.9, 7.2) * (1 - tramo(t, 9.7, 9.9))
      const recarga = entre(t, 8.1, 8.4, 9.5, 9.75)
      const pasa = t > 1.6 && t < 4.6 ? -3.8 * Math.sin((t - 1.6) * 4.2) : null
      const a = busto(q, k + 'a', { x: ATIENDE, y: 331 + 3 * recarga, r: -3 * detiene - 4 * recarga }, {
        ...vive(t, 5, 1 + 0.3 * entre(t, 1.9, 2.1, 4.4, 4.8) - 0.3 * recarga),
        ...cara({ g: 0.8 * (1 - tramo(t, 1.5, 1.8)) + 0.8 * tramo(t, 9.8, 10), s: 0.7 * entre(t, 1.8, 2, 4.2, 4.8), p: 0.6 * detiene + 0.8 * solo, abre: 0.35 * detiene * Math.abs(Math.sin(t * 10)) }),
        mira: pasa !== null ? [pasa, 0.6] : t > 7.05 && t < 9 ? [Math.max(-3.8, Math.min(3.8, (rx - 240) / 26)), 2.4] : [-3.8, 0.4],
        gira: pasa !== null ? pasa * 0.9 : -5 * recarga,
      }, true)
      let mi = [mezcla(a.x - 21, a.x - 34 + 3 * Math.sin(t * 15), Math.max(saluda, detiene)), mezcla(312, a.y - 42, Math.max(saluda, detiene))]
      if (recarga > 0) mi = [mezcla(mi[0], a.x - 13, recarga), mezcla(mi[1], a.y - 37, recarga)]
      mano(q, k + 'ai', a, -1, mi, aMedias(PALMA, Math.max(saluda, detiene)), -1, JUSTO)
      mano(q, k + 'ad', a, 1, [a.x + 21, 312], PUNO, 1, JUSTO)
    },
    ya: {
      foco: [152, 291, 262],
      celu: [206, 252, 26.6, 47.6],
      quita: ['ro', 'uW', 'bW', 'bia', 'bim', 'bda', 'bdm', 'ml', 'gl'],
      svg: (k) => ondas(k + 'on') + celular(k + 'cp') + [0, 1, 2].map((i) => globo(k + 'q' + i, palomita(k + 'qp' + i, 0.62), 25, 19, -1)).join('') + aparato(k + 'ze'),
      paso(q, t, k) {
        const s = (n) => q(k + n)
        ponReloj(q, 0)
        const toca = 0.2
        const LUGAR = [172, 126, 80]
        VAN.forEach((_, i) => {
          const [de, llega] = [0.45 + i * 0.16, 1.05 + i * 0.16]
          const x = ruta(t, [[de, -30], [llega, LUGAR[i], frena]])
          const anda = si(t, de, llega - 0.06)
          const v = x > -29 ? 1 : 0
          const alegre = tramo(t, llega + 0.1, llega + 0.3)
          const n = dePie(q, k + 'n' + i, { x, s: 0.4, r: 4 * anda, f: t * 17 + i, a: 0.8 * anda, o: v, sube: 4 * golpe(t, llega + 0.32, 0.3) }, { ...vive(t, i + 2), ...cara({ g: 1 }), mira: [3.8, 0], feliz: alegre > 0.6 && t < 3 ? 1 : 0 })
          const z = 9 * Math.sin(t * 17 + i) * anda
          mano(q, k + 'n' + i + 'i', n, -1, [x - 19 - z, n.y - 4], PUNO, -1)
          mano(q, k + 'n' + i + 'd', n, 1, [x + 19 + z, n.y - 4], PUNO, 1)
          if (!v) (verBrazo(q, k + 'n' + i + 'i', 0), verBrazo(q, k + 'n' + i + 'd', 0))
          pon(s('q' + i), { x: x + 9, y: 251 - 3 * salto(tramo(t, llega + 0.2, llega + 0.5)), sx: rebota(tramo(t, llega + 0.14, llega + 0.36)), o: t > llega + 0.14 ? 1 : 0 })
          traza(s('qp' + i + 't'), suave(tramo(t, llega + 0.28, llega + 0.48)))
        })
        // les escribe la barbería: el contacto es suyo
        const a = busto(q, k + 'a', { x: ATIENDE, y: 331 }, { ...vive(t, 5), ...cara({ g: 0.5 + 0.5 * tramo(t, 1.1, 1.3) }), mira: t < toca + 0.15 ? [-1.8, 3.2] : t < 2.3 ? [-3.8, 0.4] : [0, 0], gira: -3 * tramo(t, 0.6, 0.8) * (1 - tramo(t, 2.3, 2.5)), feliz: t > 1.6 && t < 2.3 ? 1 : 0 }, true)
        const cel = [a.x - 19, a.y - 26]
        mano(q, k + 'ai', a, -1, [cel[0], cel[1] + 7], PUNO, -1, JUSTO)
        ponCelular(q, k + 'cp', { x: cel[0], y: cel[1], s: 0.5, r: -8, cara: 0, lado: -1, o: t < 2.2 ? 1 : 0 })
        const pica = entre(t, 0.02, 0.15, toca + 0.04, toca + 0.25)
        mano(q, k + 'ad', a, 1, [mezcla(a.x + 21, cel[0] + 9, pica), mezcla(312, cel[1] - 1, pica)], pica > 0.4 ? { i: 1, r: -60 } : PUNO, 1, JUSTO)
        for (const i of [0, 1, 2]) {
          const w = tramo(t, toca + i * 0.08, toca + 0.5 + i * 0.08)
          pon(s('on' + i), { x: cel[0] - 7 - 40 * w, y: cel[1] - 3, r: 180, sx: 0.8 + 1.4 * w, o: w > 0 && w < 1 ? 1 - w * w : 0 })
        }
        ensena(q, k + 'ze', a, -1, t, 2.3, [cel[0], cel[1], 0.5], [206, 252, 1.4], { desde: 2.2, largo: JUSTO, suple: k + 'ai' })
      },
    },
  }
}
