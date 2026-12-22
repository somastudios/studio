import Trazo from '../core/trazo-vivo.js'
import { AMIGOS, EN_MEDIO, PIDEN, SILLAS, VASOS, ponBotella, sopla } from './local-bar.js'
import { aparato, brazo, busto, cara, celular, chispas, comanda, dePie, destello, dobla, enMuneca, ensena, guarda, L, llena, mano, ondas, PALMA, palomita, ponCelular, PUNO, raya, sala, SENALA, traeCel, tubo, VA, vaso, vive } from './local-piezas.js'

// Las escenas del bar, ya resueltas. Se escriben igual que las del restaurante
// (`local-resuelto.js`): la misma gente, tres segundos, y al final alguien enseña el celular.

const { P, T, G, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, pon, traza, ve, forma } = Trazo

/** Un trago largo, con su popote y su limón. El origen es la base. */
const trago = (n) =>
  G(
    n,
    raya([L(2, -4, 7, -31, 3)], 'ln', 0.1) +
      T(P.poli([[-6.4, -21], [6.4, -21], [5.6, -1], [-5.6, -1]], true), { cls: 'lleno', amp: 0.15 }) +
      raya([P.poli([[-7.6, -26], [-6.2, 0], [6.2, 0], [7.6, -26]])], 'ln', 0.12) +
      T(P.circ(-7, -26, 4.4, 8), { cls: 'ln tapa', amp: 0.1 }) +
      raya([L(-10, -26, -4, -26, 2), L(-7, -29, -7, -23, 2)], 'ln fino', 0.05),
  )

/** 1 · Cada mesa pide desde su celular: las comandas caen formadas y él las saca en orden. */
const saturada = {
  celu: [396, 286, 26.6, 47.6],
  junto: [449, 326], // el celular lo alza un brazo de la barra: a quien se ve es al cantinero
  quita: ['mas', 'to', 'moja', 'b0a', 'b0m'],
  fin: 3.2,
  svg: (k) =>
    [0, 1, 2].map((i) => comanda(k + 'k' + i) + palomita(k + 'v' + i, 0.6) + vaso(k + 'g' + i)).join('') +
    [0, 1, 2].map((i) => ondas(k + 'o' + i)).join('') +
    celular(k + 'c1') +
    celular(k + 'c2') +
    aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const LLEGAN = [0.5, 0.64, 0.78] // cuándo cae cada pedido
    const SALEN = [1.2, 1.42, 1.64] // y cuándo sale
    const A = [404, 444, 536]
    const agita = tramo(t, 0.62, 0.7) * (1 - tramo(t, 1.02, 1.12))
    const f = t * 24
    PIDEN.forEach(([x, ax], i) => {
      // el de en medio baja el suyo antes de que el primero acerque el celular, para que no se encimen
      const guarda = i === 1 ? suave(tramo(t, 2.1, 2.5)) : 0
      const alza = suave(tramo(t, 0.02 + i * 0.07, 0.3 + i * 0.07)) * (1 - guarda)
      const gusto = 4 * Math.abs(Math.sin((t - SALEN[i]) * 9)) * tramo(t, SALEN[i] + 0.3, SALEN[i] + 0.4) * (1 - tramo(t, 2.2, 2.5))
      pon(s('n' + i), { x: x + 1.2 * Math.sin(t * 3 + i * 2), y: 371 - gusto, r: 3 * Math.sin(t * 2.6 + i) })
      const lado = ax > x ? 1 : -1
      const h = [ax, mezcla(390, 322, alza) - gusto + 60 * guarda]
      if (i) {
        const m = dobla(q, k + 'b' + i, [x + 17 * lado, 398], h, lado, 46, 10.5, PUNO)
        ponCelular(q, k + 'c' + i, { x: m[0] - 1, y: m[1] - 14, s: 0.72, r: 4 * lado, cara: 1, lado })
      }
      const [c0, c1] = [LLEGAN[i] - 0.22, LLEGAN[i] + 0.1]
      for (const j of [0, 1, 2]) {
        const c = tramo(t, c0 + j * 0.06, c1 + j * 0.06)
        pon(s('o' + i + j), { x: mezcla(ax, 463 + (i - 1) * 27, c * 0.8), y: mezcla(300, 258, c), r: (Math.atan2(-42, 463 + (i - 1) * 27 - ax) * 180) / Math.PI, sx: 1 + 0.5 * c, o: salto(c) })
      }
      // la comanda cae colgada de la repisa, y se palomea cuando sale
      const cae = rebota(tramo(t, LLEGAN[i], LLEGAN[i] + 0.22))
      pon(s('k' + i), { x: 463 + (i - 1) * 27, y: 244, sx: 1.15, sy: 1.15 * cae, r: 6 * Math.sin(t * 9 + i) * Math.exp(-3 * Math.max(0, t - LLEGAN[i])), o: t > LLEGAN[i] ? 1 : 0 })
      pon(s('v' + i), { x: 463 + (i - 1) * 27, y: 257 })
      traza(s('v' + i + 't'), suave(tramo(t, SALEN[i] + 0.12, SALEN[i] + 0.3)))
      // y el vaso se le va derechito
      const va = frena(tramo(t, SALEN[i], SALEN[i] + 0.36))
      pon(s('g' + i), { x: mezcla(462, A[i], va), y: 330, r: 7 * Math.sign(A[i] - 462) * salto(va), sx: 1.12, o: t > SALEN[i] - 0.1 ? 1 : 0 })
      llena(q, k + 'g' + i, 0.75)
    })
    const empuja = SALEN.reduce((m, x0, i) => (t > x0 - 0.12 ? i : m), 0)
    const e = salto(tramo(t, SALEN[empuja] - 0.12, SALEN[empuja] + 0.26))
    const a = busto(q, k + 'a', { x: 463, y: 345 - 2.4 * Math.abs(Math.sin(f)) * agita - 2 * e, r: 2 * Math.sign(A[empuja] - 463) * e }, {
      ...vive(t, 0),
      ...cara({ g: 1, abre: 0.18 * agita }),
      gira: 3 * Math.sin(f * 0.5) * agita + 5 * Math.sign(A[empuja] - 463) * e,
      mira: t < 0.95 ? [0, -3] : t < 2.1 ? [3.6 * Math.sign(A[empuja] - 463) * Math.min(1, e * 2), 1.6] : [-2.4, 0.6],
      feliz: t > 2.55 ? 1 : 0,
    }, true)
    const baja = suave(tramo(t, 1.05, 1.25))
    const c = [mezcla(487, 504, baja) + 5 * Math.sin(f) * agita, mezcla(302, 316, baja) + 6 * Math.sin(f) * agita]
    pon(s('co'), { x: c[0], y: c[1], r: mezcla(22, 0, baja) })
    pon(s('cp'), { x: c[0] + mezcla(1.9, 0, baja), y: c[1] - 4.8, r: mezcla(22, 0, baja), o: 1 })
    mano(q, k + 'd', a, 1, [c[0] + 5, c[1] - 5 + 6 * baja], PUNO)
    mano(q, k + 'i', a, -1, [mezcla(442, mezcla(462, A[empuja], 0.42), e), mezcla(327, 322, e)], PUNO, -1, mezcla(8, 22, e))
    // la de la orilla enseña su pantalla
    ensena(q, k + 'z', { x: 394, y: 420, s: 0.42, r: 0 }, -1, t, 2.3, [371, 308 - 0 * t, 0.72], [396, 286, 1.4], { desde: -1, largo: 46 })
    dobla(q, k + 'zpm', [377, 398], [mezcla(371, 397, suave(tramo(t, 2.3, 2.72))), mezcla(mezcla(390, 322, suave(tramo(t, 0.02, 0.3))), 307, suave(tramo(t, 2.3, 2.72)))], -1, 46, 10.5, PUNO)
  },
}

/** 2 · Pagaron su anticipo, así que llegan todos y ahora sí suena el espantasuegras. */
const vacia = {
  celu: [268, 92, 26.6, 47.6],
  quita: ['pW', 'vu'],
  fin: 3.2,
  svg: (k) => palomita(k + 'ok') + destello(k + 'tq', 30, 40, 13, 'ln fino') + aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    guarda(s('inv'), false)
    sala.luna = 0.3 + 0.02 * t
    // el anticipo: palomita en el letrero
    pon(s('le'), { x: 138, y: 145 - 6 * salto(tramo(t, 0.12, 0.38)), sx: 1, sy: 1 })
    pon(s('ok'), { x: 161, y: 128, sx: 1.05 })
    traza(s('okt'), suave(tramo(t, 0.22, 0.45)))
    // se inflan los globos
    for (const i of [0, 1, 2]) {
      const aire = mezcla(0.4, 1, rebota(tramo(t, 0.3 + i * 0.09, 0.62 + i * 0.09)))
      const alto = [58, 78, 70][i]
      const x = 72 + i * 16 + 3 * Math.sin(t * 1.3 + i * 2)
      const y = mezcla(146 - alto * 0.12, 146 - alto, Math.min(1, (aire - 0.38) / 0.62)) + 2 * Math.sin(t * 1.7 + i)
      pon(s('g' + i), { x, y, r: 5 * Math.sin(t * 1.3 + i * 2) + (1 - aire) * (i - 1) * 50, sx: 0.95 * aire, o: 1 })
      forma(s('c' + i), Array.from({ length: 6 }, (_, j) => [mezcla(x, 88, j / 5) + 5 * Math.sin((j / 5) * 3.14 + i) * (1.4 - aire), mezcla(y, 146, j / 5)]))
    }
    // y van cayendo los invitados, uno por silla
    for (const i of [0, 1, 2, 3]) {
      const t0 = 0.56 + i * 0.17
      const p = tramo(t, t0, t0 + 0.19)
      const sienta = golpe(t, t0 + 0.19, 0.3)
      const fiesta = tramo(t, 1.5, 1.6)
      const y = mezcla(92, 158, acelera(p)) + 3 * sienta * Math.sin((t - t0) * 30) - 4 * Math.abs(Math.sin(t * 8 + i * 1.4)) * fiesta
      const x = SILLAS[i + 1] - 1
      const r = 4 * Math.sin(t * 8 + i) * fiesta
      busto(q, k + 'v' + i, { x, y, s: 0.36, lado: i % 2 ? 1 : -1, r, o: p > 0 ? 1 : 0 }, { ...vive(t, i), ...cara({ g: 1, abre: 0.7 * fiesta * Math.abs(Math.sin(t * 8 + i)) }), feliz: t > 1.55 ? 1 : 0, brazo: 0.9 * suave(tramo(t, t0 + 0.3, t0 + 0.5)), palma: 1, mano: [0, 4 * Math.sin(t * 16 + i), 12 * Math.sin(t * 16 + i)] })
      pon(s('h' + i), { x: x + 52 * Math.sin((r * Math.PI) / 180), y: y - 54, r: (i % 2 ? 8 : -8) + r, sx: 0.8, sy: 0.8 * (1 + 0.5 * (1 - p) + 0.3 * sienta), o: p > 0 ? 1 : 0 })
    }
    const pita = [1.5, 1.95].reduce((m, x0) => m + 44 * (rebota(tramo(t, x0, x0 + 0.14)) - suave(tramo(t, x0 + 0.24, x0 + 0.38))), 0)
    const a = dePie(q, k + 'a', { x: 232, piso: 186, s: 0.42, sube: 5 * salto(tramo(t, 1.5, 1.8)) + 5 * salto(tramo(t, 1.95, 2.25)) }, {
      ...vive(t, 1),
      ...cara({ g: 1, abre: pita > 3 ? 0.12 : 0.2 * golpe(t, 0.7, 0.8) }),
      gira: 5 * (pita / 44) - 4 * tramo(t, 0.5, 0.7) * (1 - tramo(t, 2.2, 2.4)),
      mira: t < 0.55 ? [-3.6, 2] : t < 2.2 ? [-3.8, 0.4] : [0, 0],
      rubor: pita > 6 ? 1 : 0,
      feliz: t > 2.6 ? 1 : 0,
    })
    sopla(q, k + 'es', 236, a.y - 39.5, Math.max(0, pita), 0, -1)
    pon(s('go'), { x: 232, y: a.y - 63, r: -8 + 3 * Math.sin(t * 2), sx: 0.9 })
    mano(q, k + 'i', a, -1, [mezcla(214, 222, tramo(t, 1.3, 1.5)), mezcla(132, a.y - 34, tramo(t, 1.3, 1.5))], PUNO, -1)
    ve(s('es'), tramo(t, 1.3, 1.45) * (1 - tramo(t, 2.35, 2.5)))
    mano(q, k + 'd', a, 1, [250, 134], PUNO, 1)
    ensena(q, k + 'z', a, 1, t, 2.3, [251, 127, 0.5], [268, 92, 1.4], { suple: k + 'd' })
    pon(s('tq'), { x: 138, y: 136, sx: 0.9 + 0.3 * tramo(t, 0.4, 0.7), sy: 0.62, o: golpe(t, 0.4, 0.4) })
  },
}

/** 3 · Todos los tragos salen iguales, y la botella se escanea al guardarla. */
const NIVEL = 0.62
const botellas = {
  celu: [534, 283, 26.6, 47.6],
  quita: ['fal', 'go', 'ch0', 'ch1'],
  fin: 3.2,
  svg: (k) =>
    T(L(368, 330 - 15.4 * NIVEL * 1.08, 500, 330 - 15.4 * NIVEL * 1.08), { cls: 'ln ln-azul tz grueso', amp: 0.15, n: k + 'raya' }) +
    palomita(k + 'ok') +
    destello(k + 'tq', 13, 21, 9, 'ln fino ln-azul') +
    aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const SIRVE = VASOS.map((_, i) => 0.12 + i * 0.27)
    const DURA = 0.19
    let x = VASOS[0]
    let chorro = 0
    let salio = 0
    let en = 0
    SIRVE.forEach((t0, i) => {
      if (i) x = mezcla(x, VASOS[i], suave(tramo(t, SIRVE[i - 1] + DURA, t0)))
      const p = tramo(t, t0, t0 + DURA)
      salio += p
      if (p > 0 && p < 1) [chorro, en] = [1, i]
      pon(s('v' + i), { x: VASOS[i], y: 330 - 5 * salto(tramo(t, t0 + DURA, t0 + DURA + 0.18)), sx: 1.08, sy: 1.08 })
      llena(q, k + 'v' + i, NIVEL * p)
    })
    const guarda_ = suave(tramo(t, 1.45, 1.75))
    const cx = mezcla(x + 44, 494, guarda_)
    const a = busto(q, k + 'a', { x: cx, y: 345 - 2 * chorro, r: -2 * chorro }, {
      ...vive(t, 0),
      ...cara({ g: 1, abre: 0.25 * golpe(t, 1.8, 0.4) }),
      gira: -4 * chorro + 4 * tramo(t, 1.8, 1.95) * (1 - tramo(t, 2.2, 2.4)),
      mira: t < 1.5 ? [-3.6, 2.4] : t < 2.2 ? [3.8, 1.4] : [0, 0],
      feliz: t > 2.6 ? 1 : 0,
    }, true)
    const boca = [x, 285]
    const g = (-128 * Math.PI) / 180
    const base = [boca[0] - 43.75 * Math.sin(g), boca[1] + 43.75 * Math.cos(g)]
    const de = [mezcla(base[0], 560, guarda_), mezcla(base[1], 330, guarda_) - 12 * salto(guarda_)]
    ponBotella(q, k + 'bo', { x: de[0], y: de[1], r: mezcla(-128, 0, guarda_), s: 1.25, nivel: 1 - (0.62 * salio) / 5 })
    const suelta = tramo(t, 1.72, 1.86)
    const agarre = [de[0] + 10 * Math.sin(g) * (1 - guarda_), de[1] - 10 * Math.cos(g) * (1 - guarda_) - 14 * guarda_]
    mano(q, k + 'i', a, -1, t < 1.45 ? agarre : [mezcla(agarre[0], 470, tramo(guarda_, 0, 0.3)), mezcla(agarre[1], 330, tramo(guarda_, 0, 0.3))], PUNO, -1, 29)
    mano(q, k + 'd', a, 1, t < 1.45 ? [cx + 21, 333] : [mezcla(agarre[0], cx + 24, suelta), mezcla(agarre[1], 330, suelta)], PUNO, 1, t < 1.45 ? 12 : mezcla(34, 14, suelta))
    forma(s('ch'), tubo(Array.from({ length: 5 }, (_, i) => [boca[0] + 0.6 * Math.sin(t * 30 + i * 2), mezcla(boca[1] + 1, 329.5 - 15 * NIVEL * tramo(t, SIRVE[en], SIRVE[en] + DURA), i / 4)]), 2.4))
    ve(s('ch'), chorro)
    // la raya: todos parejos
    traza(s('raya'), suave(tramo(t, 1.5, 1.78)))
    pon(s('ok'), { x: 434, y: 299 - 4 * salto(tramo(t, 1.7, 2)), sx: 1.15 })
    traza(s('okt'), suave(tramo(t, 1.72, 1.95)))
    // el compa brinda (y sí la paga)
    pon(s('n'), { x: 380, y: 371 - 2 * Math.abs(Math.sin(t * 6)), r: 3 * Math.sin(t * 3) })
    const alza = suave(tramo(t, 1.5, 1.75))
    dobla(q, k + 'b', [399, 396], [mezcla(408, 412, alza), mezcla(384, 334, alza)], 1, 40, 10.5, alza > 0.3 ? VA : PUNO)
    // escanea la botella y lo enseña
    pon(s('tq'), { x: 560, y: 316, sx: 0.8 + 0.4 * tramo(t, 2.02, 2.26), o: golpe(t, 2.02, 0.32) })
    ensena(q, k + 'z', a, 1, t, 2.3, [519, 322, 0.6], [534, 283, 1.4], { desde: 1.86, largo: [14, 25], suple: k + 'd' })
  },
}

/** 4 · La ronda se cobra al servirla: el mesero ya está ahí con la terminal, y la lámpara paga. */
const abiertas = {
  celu: [165, 266, 26.6, 47.6],
  quita: ['cu', 'li'],
  fin: 3.2,
  svg: (k) =>
    G(k + 'rc', T(P.poli([[-3.6, 0], [3.6, 0], [3.6, -17], [1.2, -15.4], [-1.2, -17], [-3.6, -15.4]], true), { cls: 'ln papel', amp: 0.15 })) +
    G(k + 'te', T(P.rect(-6.4, -10, 12.8, 21, 2.4), { cls: 'ln tapa', amp: 0.15 }) + T(P.rect(-4, -7.4, 8, 6, 0.8), { cls: 'ln fino', amp: 0.08 }) + raya([0, 1, 2].map((j) => L(-3.6 + j * 3, 3, -2.6 + j * 3, 3, 2)), 'ln fino', 0.05)) +
    palomita(k + 'ok') +
    destello(k + 'tq', 12, 19, 9, 'ln fino') +
    aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const llega = rebota(tramo(t, 0.06, 0.42))
    const corre = 1 - tramo(t, 0.28, 0.42)
    const TOCA = [0.6, 0.76]
    const toc = TOCA.reduce((m, x0) => m + golpe(t, x0, 0.12), 0)
    const PAGA = 1.62
    const dio = golpe(t, PAGA, 0.35)
    const alza = rebota(tramo(t, 0.98, 1.22))
    // el mesero
    const wx = mezcla(150, 200, llega)
    const w = dePie(q, k + 'w', { x: wx, r: 6 * corre, f: t * 20, a: corre, sube: 2 * corre * Math.abs(Math.sin(t * 20)) }, { ...vive(t, 2), ...cara({ g: 0.85, abre: 0.2 * dio }), gira: 3 * toc, mira: t < 2.2 ? [3.8, -0.4] : [0, 0], feliz: t > 2.6 ? 1 : 0 })
    const saca = suave(tramo(t, 1.0, 1.24)) * (1 - suave(tramo(t, 2.05, 2.25)))
    const brazoD = [mezcla(mezcla(220, 228 + 3 * toc, tramo(t, 0.46, 0.58)), 221, saca), mezcla(mezcla(318, 281, tramo(t, 0.46, 0.58)), 312, Math.max(saca, tramo(t, 2.05, 2.25)))]
    const m = mano(q, k + 'wd', w, 1, brazoD, t > 0.46 && t < 0.98 ? { ...SENALA, r: 30 } : PUNO, 1, 22)
    pon(s('te'), { x: m[0] + 1, y: m[1] - 12 + 1.4 * dio, r: 6, o: t > 1.0 ? 1 : 0 })
    pon(s('rc'), { x: m[0] + 2, y: m[1] - 22, r: 6, sx: 1, sy: frena(tramo(t, PAGA + 0.1, PAGA + 0.45)), o: t > PAGA + 0.08 ? 1 : 0 })
    pon(s('tq'), { x: m[0] + 1, y: m[1] - 14, sx: 0.8 + 0.4 * tramo(t, PAGA, PAGA + 0.25), o: dio })
    pon(s('ok'), { x: 218, y: 262 - 4 * salto(tramo(t, PAGA + 0.1, PAGA + 0.4)), sx: 1.1 })
    traza(s('okt'), suave(tramo(t, PAGA + 0.08, PAGA + 0.32)))
    mano(q, k + 'wi', w, -1, [wx - 19, w.y - 4], PUNO, -1)
    // la lámpara: tiesa, le tocan, y se levanta la pantalla con pena
    const tieso = 1 - tramo(t, 0.95, 1.05)
    const tiembla = 0.9 * Math.sin(t * 44) * tieso
    const a = dePie(q, k + 'a', { x: 250 + tiembla + 2 * toc, r: 2.4 * toc }, {
      ...vive(t, 1),
      ...cara({ g: 0.8, p: 0.7 * (1 - tramo(t, PAGA, PAGA + 0.2)), abre: 0.15 }),
      gira: -5 * alza,
      mira: t < 1.45 ? [-3.4, 0.6] : t < 2 ? [-3.4, 2.4] : [0, 0],
      rubor: alza,
      feliz: t > PAGA + 0.15 ? 1 : 0,
    })
    const cy = a.y - 48
    pon(s('pa'), { x: 250 + tiembla + 2 * toc + 7 * alza, y: cy - 5 - 22 * alza, r: 16 * alza + 7 * toc * Math.sin(t * 60), sx: 1.12, o: 1 })
    ve(s('luz'), tieso)
    mano(q, k + 'ad', a, 1, [mezcla(265, 273, alza), mezcla(cy + 38, cy - 20, alza)], PUNO, 1, 24)
    const paga = suave(tramo(t, 1.3, PAGA)) * (1 - suave(tramo(t, 1.9, 2.15)))
    mano(q, k + 'ai', a, -1, [mezcla(235, m[0] + 9, paga), mezcla(cy + 38, m[1] - 12, paga)], paga > 0.2 ? { ...SENALA, r: -40 } : PUNO, -1)
    // su compa se muere de risa
    busto(q, k + 'b', { x: 78, y: 357 - 3 * Math.abs(Math.sin(t * 9)) * tramo(t, 1, 1.1), s: 0.4, r: 2.4 * Math.sin(t * 6.6) }, { ...vive(t, 0), ...cara({ g: 1, abre: 0.7 * tramo(t, 1, 1.1) * Math.abs(Math.sin(t * 9)) }), mira: [4, -0.4], gira: 4 * Math.sin(t * 6.6), feliz: t > 1.02 ? 1 : 0, brazo: 0 })
    ensena(q, k + 'z', w, -1, t, 2.3, [180, 313, 0.5], [165, 266, 1.4], { largo: [13, 20], suple: k + 'wi' })
  },
}

/** 5 · Los cuatro dineros caen en la misma cuenta y llegan justo a la raya. */
const madrugada = {
  celu: [441, 92, 26.6, 47.6],
  quita: ['mo', 'pu', 'z0', 'z1', 'z2'],
  fin: 3.2,
  svg: (k) =>
    Array.from({ length: 10 }, (_, i) => G(k + 'm' + i, T(P.elipse(0, 0, 10.5, 3.1, 12), { cls: 'ln tapa', amp: 0.12 }))).join('') +
    T(L(490, 91, 522, 91, 4), { cls: 'ln ln-azul tz grueso', amp: 0.15, n: k + 'raya' }) +
    palomita(k + 'ok') +
    destello(k + 'tq', 13, 21, 9, 'ln fino') +
    brazo(k + 'i') +
    aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const X = [398, 424, 536, 558]
    const CADA = (i) => 0.26 + i * 0.095
    let ultima = 0
    for (let i = 0; i < 10; i++) {
      const p = tramo(t, CADA(i), CADA(i) + 0.26)
      const de = X[i % 4]
      const y = 136 - i * 4.7
      if (p > 0) ultima = i
      pon(s('m' + i), { x: mezcla(de, 506, suave(p)), y: mezcla(114, y, acelera(p)) - 44 * salto(p), r: 360 * (1 - suave(p)) * Math.sign(506 - de), sx: 1 + 0.2 * golpe(t, CADA(i) + 0.26, 0.14), o: p > 0 ? 1 : 0 })
    }
    X.forEach((x, i) => {
      const echa = Array.from({ length: 10 }, (_, j) => (j % 4 === i ? golpe(t, CADA(j), 0.16) : 0)).reduce((a, b) => a + b, 0)
      pon(s('c' + i), { x, y: 139, sx: 1 + 0.1 * echa, sy: 1 - 0.14 * echa, r: 3 * echa * Math.sign(x - 506), o: 1 })
    })
    pon(s('ta'), {})
    const LISTO = 1.52
    traza(s('raya'), suave(tramo(t, 0.05, 0.3)))
    pon(s('tq'), { x: 506, y: 92, sx: 0.9 + 0.5 * tramo(t, LISTO, LISTO + 0.25), sy: 0.7, o: golpe(t, LISTO, 0.32) })
    pon(s('ok'), { x: 506, y: 74 - 4 * salto(tramo(t, LISTO + 0.05, LISTO + 0.4)), sx: 1.2 })
    traza(s('okt'), suave(tramo(t, LISTO + 0.05, LISTO + 0.3)))
    // ella: las sigue con la mirada, no se la cree y levanta los brazos
    const gana = suave(tramo(t, LISTO + 0.05, LISTO + 0.25)) * (1 - suave(tramo(t, 2.1, 2.3)))
    const y = 159 - 5 * salto(tramo(t, LISTO + 0.05, LISTO + 0.35))
    const de = X[ultima % 4]
    const a = busto(q, k + 'a', { x: 474, y }, {
      ...vive(t, 1),
      ...cara({ g: 0.4 + 0.6 * tramo(t, LISTO, LISTO + 0.2), s: 0.5 * golpe(t, LISTO, 0.5), abre: 0.8 * gana }),
      gira: t < LISTO ? 5 * Math.max(-1, Math.min(1, (de - 474) / 60)) : 3 * Math.sin(t * 10) * gana,
      mira: t < LISTO ? [t % 0.19 < 0.09 ? 4 * Math.sign(de - 474) : 3.4, 1.4] : t < 2.2 ? [3, -1.6] : [0, 0],
      feliz: gana > 0.6 || t > 2.6 ? 1 : 0,
    }, true)
    mano(q, k + 'd', a, 1, [mezcla(494, 497, gana), mezcla(134, 88, gana)], PUNO, 1, mezcla(7, 26, gana))
    mano(q, k + 'i', a, -1, [mezcla(454, 451, gana), mezcla(134, 88, gana)], PUNO, -1, mezcla(7, 26, gana))
    // el cucú se asoma nomás a felicitarla
    const sale = salto(tramo(t, 1.62, 2.1))
    pon(s('cu'), { x: 549 - 22 * Math.min(1, sale * 1.3), y: 29, sx: sale > 0.02 ? 1.05 : 0, r: -8 * Math.sin(t * 20) * sale, o: sale > 0.02 ? 1 : 0 })
    sala.hora = -20
    ensena(q, k + 'z', a, -1, t, 2.3, [453, 125, 0.5], [441, 92, 1.4], { largo: [7, 21], suple: k + 'i' })
  },
}

/** 6 · Se acabó el ron, y ya sale tachado: le ofrecen otro y ese sí llega. */
const sinInsumo = {
  celu: [174, 270, 26.6, 47.6],
  quita: ['c', 'so', 'nu', 'll0', 'll1', 'll2', 'll3', 'll4', 'ch', 'pf', 'nc'],
  fin: 3.2,
  svg: (k) =>
    G(k + 'x', T(P.poli([[-12, -20], [12, -20], [0, -8]], true), { cls: 'lleno', amp: 0.15 }) + raya([P.poli([[-15, -23], [0, -8.4], [15, -23]]), L(0, -8.4, 0, 0, 2), L(-6, 0, 6, 0, 2)], 'ln', 0.15)) +
    T(L(-23, 9, 23, -24, 6), { cls: 'ln tz gordo', amp: 0.4, n: k + 'ta' }) +
    G(k + 'n2', trago(k + 'n3')) +
    trago(k + 'tr') +
    destello(k + 'tq', 17, 25, 10, 'ln fino') +
    celular(k + 'ce') +
    aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const HX = 104
    const TACHA = 0.42
    const OTRO = 0.78
    const LLEGA = 1.5
    // lo que se está imaginando: primero el que no hay, tachado; luego el que sí
    const golpeN = golpe(t, TACHA + 0.1, 0.2) + golpe(t, OTRO, 0.24)
    const seVa = tramo(t, LLEGA, LLEGA + 0.12)
    const cx = HX + 4
    const cy = 246 + 1.6 * Math.sin(t * 2)
    pon(s('n'), { x: cx, y: cy, sx: (1 + 0.1 * golpeN) * (1 + 0.2 * seVa), o: 1 - seVa })
    for (const i of [0, 1]) pon(s('o' + i), { x: HX + 3, y: 287 - i * 8, sx: 1, o: 1 - seVa })
    const sale = tramo(t, OTRO - 0.08, OTRO)
    pon(s('x'), { x: cx, y: cy + 14, sx: 0.98 * (1 - 0.4 * sale), o: 1 - sale })
    pon(s('ta'), { x: cx, y: cy + 5, o: 1 - sale })
    traza(s('ta'), suave(tramo(t, TACHA, TACHA + 0.16)))
    pon(s('n2'), { x: cx, y: cy + 15, sx: 1.15 * rebota(tramo(t, OTRO, OTRO + 0.24)), o: t > OTRO ? 1 - seVa : 0 })
    // llega a la mesa y se lo empieza a tomar
    const viene = frena(tramo(t, LLEGA - 0.38, LLEGA))
    const frenon = golpe(t, LLEGA, 0.2)
    pon(s('tr'), { x: mezcla(196, 132, viene), y: 342 - 24 * salto(viene) * (1 - viene), r: -9 * salto(viene), sx: 1.15 + 0.08 * frenon, sy: 1.15 - 0.12 * frenon, o: t > LLEGA - 0.38 ? 1 : 0 })
    pon(s('tq'), { x: 132, y: 326, sx: 0.9 + 0.4 * tramo(t, LLEGA, LLEGA + 0.25), o: golpe(t, LLEGA, 0.3) })
    const bebe = suave(tramo(t, 1.72, 1.92)) * (1 - suave(tramo(t, 2.35, 2.55)))
    const antoja = tramo(t, 0, 0.1) * (1 - tramo(t, TACHA, TACHA + 0.1)) + tramo(t, OTRO, OTRO + 0.12) * (1 - tramo(t, LLEGA, LLEGA + 0.1))
    const brinca = antoja * Math.abs(Math.sin(t * 9)) * 3
    const a = busto(q, k + 'a', { x: HX, y: 359 - brinca, r: 5 * bebe }, {
      ...vive(t, 0),
      ...cara({ g: 1 - 0.6 * golpe(t, TACHA, 0.4), p: 0.6 * golpe(t, TACHA, 0.4), abre: 0.12 * bebe + 0.4 * antoja * Math.abs(Math.sin(t * 9)) }),
      gira: 4 * Math.sin(t * 4.5) * antoja + 8 * bebe,
      dy: 3 * bebe,
      mira: t < LLEGA - 0.4 ? [2.4, -3] : t < 1.75 ? [3.6, 2] : [2, 1],
      feliz: bebe > 0.5 || t > 2.6 || (antoja > 0.8 && t > OTRO + 0.1) ? 1 : 0,
      rubor: Math.max(antoja, tramo(t, 1.8, 1.95)),
    }, true)
    mano(q, k + 'ad', a, 1, [mezcla(HX + 25, HX + 17, antoja), mezcla(334, 309 - brinca, antoja)], PUNO, 1, mezcla(13, 17, antoja))
    mano(q, k + 'ai', a, -1, [mezcla(HX - 24, HX - 17, antoja), mezcla(334, 309 - brinca, antoja)], PUNO, -1, mezcla(13, 17, antoja))
    // ella lo vio en su celular antes de decir que sí
    const teclea = tramo(t, 0.1, 0.16) * (1 - tramo(t, 0.86, 0.92))
    const x = mezcla(222, 216, tramo(t, 0.9, 1.2))
    const w = dePie(q, k + 'w', { x, lado: -1 }, { ...vive(t, 1), ...cara({ g: 0.9, abre: 0.25 * campana(t, 1.02, 0.14) }), gira: 3 * teclea, mira: t < 0.9 ? [2.4, 3] : t < 2.2 ? [3.6, 0.6] : [0, 0], feliz: t > 2.6 ? 1 : 0 })
    pon(s('di'), { x: x + 7, y: w.y - 9, sx: 1, o: 1 })
    const empuja = suave(tramo(t, 1.02, 1.16)) * (1 - suave(tramo(t, LLEGA, LLEGA + 0.25)))
    const suCel = { x: x - 18, y: w.y - 27, s: 0.55, r: -10 }
    const mu = enMuneca(suCel.x, suCel.y, suCel.s, suCel.r)
    if (t < 1.02) traeCel(q, k + 'wi', k + 'ce', w, -1, suCel)
    else (mano(q, k + 'wi', w, -1, [mezcla(mu[0], x - 34, empuja), mezcla(mu[1], w.y - 12, empuja)], PUNO, mezcla(1, -1, empuja), mezcla(9, 21, empuja)), ve(s('ce'), 0))
    mano(q, k + 'wd', w, 1, [x + 15, w.y - 3], PUNO, 1)
    ensena(q, k + 'z', w, -1, t, 2.3, [198, 306, 0.5], [174, 270, 1.4], { largo: [14, 21], suple: k + 'wi' })
  },
}

/** 7 · La mesa se apartó con consumo: hay botella con bengala y a todos les toca vaso. */
const llenos = {
  celu: [224, 80, 26.6, 47.6],
  quita: ['p0', 'p1', 'p2', 'p3', 'ot', 'bo'],
  fin: 3.2,
  svg: (k) =>
    AMIGOS.map((_, i) => vaso(k + 'g' + i) + brazo(k + 'b' + i)).join('') +
    G(
      k + 'cha',
      T(P.poli([[-8, 0], [-8, -23], [-3, -33], [-3, -43], [3, -43], [3, -33], [8, -23], [8, 0]], true), { cls: 'ln tapa', amp: 0.2 }) +
        T(P.poli([[-3.4, -34], [-3.4, -45], [3.4, -45], [3.4, -34]], true), { cls: 'ln fino cabello', amp: 0.1 }) +
        T(P.rect(-8, -18, 16, 11, 0.6), { cls: 'ln papel', amp: 0.12 }) +
        raya([L(0, -45, 0, -55, 2)], 'ln', 0.05),
    ) +
    destello(k + 'be', 4, 13, 11, 'ln') +
    chispas(k + 'c', 7) +
    destello(k + 'tq', 9, 17, 9, 'ln fino') +
    aparato(k + 'z'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    sala.luna = 0.42 + 0.02 * t
    const PONE = 0.86
    const llega = frena(tramo(t, 0.0, 0.42))
    const desliza = suave(tramo(t, 0.46, PONE))
    const anda = 1 - tramo(t, 0.3, 0.42)
    const x = mezcla(330, 256, llega)
    const w = dePie(q, k + 'w', { x, piso: 186, lado: -1, r: -6 * anda, sube: 2 * anda * Math.abs(Math.sin(t * 19)), f: t * 19, a: anda, o: 1 }, { ...vive(t, 3), ...cara({ g: 1, abre: 0.3 * golpe(t, PONE, 0.6) }), mira: t < 2.2 ? [3.6, 0.6] : [0, 0], feliz: t > 1.2 ? 1 : 0 })
    // la botella: de sus manos al centro, con su bengala
    const enMano = [x - 26, w.y - 14]
    const b = [mezcla(enMano[0], EN_MEDIO, desliza), mezcla(enMano[1], 145, desliza) - 26 * salto(desliza)]
    const pega = golpe(t, PONE, 0.22)
    pon(s('cha'), { x: b[0], y: b[1], r: -7 * salto(desliza), sx: 1 + 0.08 * pega, sy: 1 - 0.12 * pega })
    pon(s('cu'), { x: EN_MEDIO, y: 147, o: tramo(t, PONE - 0.12, PONE) })
    const fuego = 1 + 0.35 * Math.sin(t * 37) * Math.sin(t * 23)
    pon(s('be'), { x: b[0], y: b[1] - 57, r: t * 190, sx: fuego, o: 1 })
    for (let i = 0; i < 7; i++) {
      const p = (t * 1.9 + i / 7) % 1
      const g = i * 2.4 + Math.floor(t * 1.9 + i / 7) * 1.7
      pon(s('c' + i), { x: b[0] + Math.cos(g) * 26 * p, y: b[1] - 57 - 12 * salto(p) + 26 * p * p, sx: 0.8, o: 1 - p })
    }
    mano(q, k + 'wi', w, -1, [mezcla(enMano[0], x - 30, desliza) + 4, mezcla(enMano[1] - 8, w.y - 4, desliza)], t > 0.7 ? PALMA : PUNO, -1, 22)
    mano(q, k + 'wd', w, 1, [x + 19, w.y - 2], PUNO, 1)
    // brindan: todos al centro, dos veces
    const CHOCA = [1.42, 1.86]
    const junta = Math.max(...CHOCA.map((x0) => suave(tramo(t, x0 - 0.2, x0)) * (1 - suave(tramo(t, x0 + 0.06, x0 + 0.24)))))
    const choca = CHOCA.reduce((m, x0) => m + golpe(t, x0, 0.26), 0)
    AMIGOS.forEach(([ax], i) => {
      const hacia = Math.sign(EN_MEDIO - ax)
      const lejos = i === 0 || i === 3
      const y = 163 - 3 * Math.abs(Math.sin(t * 8 + i)) * tramo(t, 1, 1.1)
      const quien = busto(q, k + 'a' + i, { x: ax, y, s: 0.38, r: 4 * hacia * junta }, { ...vive(t, i), ...cara({ g: 1, s: 0.5 * golpe(t, PONE - 0.2, 0.5), abre: 0.75 * junta + 0.25 * tramo(t, PONE - 0.1, PONE) * Math.abs(Math.sin(t * 8 + i)) }), gira: 4 * Math.sin(t * 8 + i) * tramo(t, 1, 1.1), mira: t < PONE ? [Math.max(-4, Math.min(4, (b[0] - ax) / 14)) * 1, -1.4] : [3.4 * hacia, -2], feliz: t > 1.1 ? 1 : 0, brazo: 0 })
      const hay = suave(tramo(t, 0.95 + i * 0.05, 1.12 + i * 0.05))
      const h = mano(q, k + 'b' + i, { ...quien, o: hay }, hacia, [ax + hacia * mezcla(19, lejos ? 20 : 15, junta), mezcla(138, 97, junta)], PUNO, hacia, mezcla(11, 24, junta))
      pon(s('g' + i), { x: h[0] + 2.5 * hacia, y: h[1] + 3, r: 9 * hacia * junta, sx: 1.05, o: hay })
      llena(q, k + 'g' + i, 0.7)
    })
    pon(s('tq'), { x: EN_MEDIO, y: 92, sx: 1 + 0.6 * choca, o: choca * 0.9 })
    ensena(q, k + 'z', w, -1, t, 2.3, [229, 129, 0.5], [224, 80, 1.4], { largo: [18, 21], suple: k + 'wi' })
  },
}

export const RESUELTAS = {
  'barra-saturada': saturada,
  'apartan-y-no-llegan': vacia,
  'botellas-rinden-menos': botellas,
  'cuentas-abiertas': abiertas,
  'corte-de-madrugada': madrugada,
  'coctel-sin-insumo': sinInsumo,
  'lleno-sin-venta': llenos,
}
