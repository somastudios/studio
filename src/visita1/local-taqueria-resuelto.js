import Trazo from '../core/trazo-vivo.js'
import { aparato, busto, cara, dePie, destello, ensena, entre, JUSTO, L, mano, ondas, palomita, PUNO, raya, ruta, sala, VA, vive } from './local-piezas.js'
import { ATIENDE, COBRA, COME, espatula, flota, FORMADOS, LETRERO, moneda, PLATOS, platito, ponOlor, ponPide, ponPrecio, silueta, taco, TORRE, TROMPO, VEN } from './local-taqueria.js'

// La taquería, ya resuelta. Se escribe igual que las otras (`local-resuelto.js`): la misma gente,
// tres segundos, y al final alguien enseña el celular.

const { P, D, T, G, tramo, mezcla, suave, acelera, rebota, salto, golpe, campana, pon, traza, ve, forma } = Trazo

const letrero = (texto, y, cuerpo, x = 0) => `<text class="lo-rotulo" x="${x}" y="${y}" style="font-size:${cuerpo}px">${texto}</text>`
/** La bolsa para llevar, con el nombre de quien la pidió. */
const bolsa = (n, nombre) =>
  G(
    n,
    raya([P.suave([[-5.4, -25], [-4.6, -32], [4.6, -32], [5.4, -25]])], 'ln', 0.1) +
      T(P.poli([[-12.4, 0], [-13.6, -26], [13.6, -26], [12.4, 0]], true), { cls: 'ln papel', amp: 0.12 }) +
      raya([L(-13.2, -19.6, 13.2, -19.6, 3)], 'ln tintero', 0.06) +
      letrero(nombre, -6.4, 9),
  )
/** Un plato con sus tres tacos. */
const orden = (n) => G(n, platito(n + 'p', 17) + [-9, 0, 9].map((x, i) => `<g class="ps" transform="translate(${x} ${i === 1 ? -4.4 : -3}) scale(0.8)">${taco(n + i, true)}</g>`).join(''))

/** 1 · Pidió desde su casa: pasa volando por encima de la fila, y su bolsa ya está ahí con su nombre. */
const fila = {
  foco: [168, 291, 238],
  celu: [157, 252, 26.6, 47.6],
  quita: ['oma', 'omm', 'pz0', 'pz1', 'pz2', 'es', 'bu'],
  svg: (k) => bolsa(k + 'bo', 'Toño') + palomita(k + 'ok', 0.8) + destello(k + 'tq', 19, 27, 10, 'ln fino ln-azul') + aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const BAJA = 0.92
    const gx = ruta(t, [[0, 34], [BAJA, 190]])
    const vuela = 1 - acelera(tramo(t, BAJA - 0.14, BAJA + 0.08))
    const toma = suave(tramo(t, 1.08, 1.26))
    const huele = entre(t, 1.36, 1.54, 1.98, 2.18)
    const h = flota(q, k + 'h', t, { x: gx, y: 240, p: vuela }, vuela > 0.3 ? {} : {
      ...cara({ g: 1, abre: 0.3 * campana(t, 2.24, 0.12) }),
      mira: toma < 1 ? [3.6, 1] : huele > 0.2 ? [2.4, 2] : t < 2.3 ? [3, 1] : [0, 0],
      gira: 6 * huele,
      dy: 8 * golpe(t, BAJA + 0.08, 0.25),
      feliz: huele > 0.4 || t > 2.6 ? 1 : 0,
    })
    // la bolsa: se la acercan, la agarra y le llega el olor
    const acerca = suave(tramo(t, 0.46, 0.74))
    const bx = mezcla(mezcla(250, 224, acerca), 211, huele)
    const by = 316 - 3 * salto(tramo(t, 1.1, 1.3)) + 5 * huele
    pon(s('bo'), { x: bx, y: by, r: -9 * huele, o: 1 })
    pon(s('ok'), { x: bx, y: by - 45 - 3 * salto(tramo(t, 0.86, 1.1)), o: 1 - tramo(t, 2.1, 2.3) })
    traza(s('okt'), suave(tramo(t, 0.8, 1.0)))
    pon(s('tq'), { x: bx, y: 300, sx: 0.8 + 0.4 * tramo(t, 0.76, 1.0), o: golpe(t, 0.76, 0.35) })
    const g = (76 * vuela * Math.PI) / 180
    const cuelga = (l) => [h.x + Math.sin(g) * 18 + l * 3, h.y + 23 + 2 * Math.sin(t * 6 + l)]
    const va = (l, b) => [0, 1].map((j) => mezcla(b[j], cuelga(l)[j], vuela))
    mano(q, k + 'hi', h, -1, va(-1, [h.x - 19, h.y - 5]), PUNO, -1, JUSTO)
    mano(q, k + 'hd', h, 1, va(1, [mezcla(h.x + 19, bx - 1, toma), mezcla(h.y - 5, by - 31, toma)]), PUNO, 1, JUSTO)
    // el olor sale de su bolsa y lo trae de la nariz
    ponOlor(q, k + 'ol', t, { de: [bx + 2, 288], a: [h.cabeza[0] + 21, h.cabeza[1] + 5], sube: 12, r: -78, pose: VEN(t), o: t < 0.86 ? 1 - tramo(t, 0.74, 0.86) : 0 })
    // los de la fila le hacen lugar y lo ven pasar por arriba
    FORMADOS.forEach(([x], i) => {
      const p = tramo(t, 0.05 + i * 0.05, 0.6 + i * 0.05)
      const yo = x - (46 - 8 * i) * suave(p)
      const arriba = 1 - tramo(t, 0.8, 0.94)
      const pasa = campana(gx + 30, x, 44) * arriba
      const gusto = tramo(t, 1.3 + i * 0.1, 1.5 + i * 0.1)
      dePie(q, k + 'a' + i, { x: yo, s: 0.4, r: -3 * pasa, f: -t * 15, a: 0.7 * salto(p) }, {
        ...vive(t, i),
        ...cara({ s: 0.8 * pasa + 0.4 * entre(t, 1.0, 1.1, 1.3, 1.45), g: gusto }),
        mira: [Math.max(-4, Math.min(4, (h.cabeza[0] - yo) / 9)), mezcla(gusto > 0.5 ? -0.4 : 0, -3.6, arriba)],
        gira: 4 * gusto * Math.sin(t * 3 + i),
      })
    })
    // el taquero sigue picando, y con la otra mano se la acerca
    const manda = suave(tramo(t, 0.3, 0.46)) * (1 - suave(tramo(t, 0.98, 1.2)))
    const pica = Math.max(0, Math.sin(t * 15)) * (1 - tramo(t, 1.9, 2.1))
    const X = ATIENDE + 24
    const c = busto(q, k + 'q', { x: X - 5 * manda, y: 331 - 1.4 * pica, r: -4 * manda }, { ...vive(t, 6), ...cara({ g: 1 }), mira: t < 1.9 ? (manda > 0.3 ? [-3.4, 0.6] : [1.4, 3]) : [-3.8, 0], gira: -3 * manda, feliz: t > 1.4 && t < 1.9 ? 1 : 0 }, true)
    pon(s('tb'), { x: X + 14, y: 316 })
    const pega = [X + 34, 305 - 8 * pica]
    pon(s('cu'), { x: pega[0], y: pega[1], r: 165 - 15 * pica, sx: 0.8, sy: 0.8 })
    mano(q, k + 'qi', c, -1, [mezcla(c.x - 14, bx + 13, manda), mezcla(311, 304, manda)], PUNO, -1, JUSTO)
    mano(q, k + 'qd', c, 1, pega, PUNO, 1, JUSTO)
    ensena(q, k + 'ze', h, -1, t, 2.3, [h.x - 19, h.y - 14, 0.5], [157, 252, 1.4], { desde: 1.3, largo: JUSTO, suple: k + 'hi' })
  },
}

/** 2 · La lista dice cuánta: el trompo sale justo de ese tamaño y se acaba con el último plato. */
const carne = {
  foco: [464, 290, 238],
  celu: [398, 281, 26.6, 47.6],
  quita: ['pi', 'mo0', 'mo1', 'gr', 'ti', 'r3', 'r4', 'r5'],
  svg: (k) =>
    G(k + 'me', T(D(silueta(1.06, 81)), { cls: 'ln ln-azul grueso punteada', amp: 0.2 })) +
    G(k + 'eq', T(P.rect(-21, -15, 42, 31, 2.4), { cls: 'ln papel', amp: 0.12 }) + letrero('Viernes', -4, 8.4) + letrero('8 kg', 10.6, 14)) +
    palomita(k + 'ok', 0.9) +
    G(k + 'tz', T(P.poli([[-5.4, 2.4], [0, -5], [5.4, 2.4]], true), { cls: 'ln papel', amp: 0.12 })) +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [TX, TY] = TROMPO
    const LISTO = 0.66
    const CORTA = [0.98, 1.24, 1.5]
    const quedan = 1 - CORTA.reduce((a, c) => a + suave(tramo(t, c, c + 0.14)), 0) / 3
    sala.carne = t < CORTA[0] ? mezcla(0.24, 1, rebota(tramo(t, 0.3, LISTO))) : quedan
    sala.trompo = { y: 0, r: 2 * Math.sin((t - LISTO) * 30) * golpe(t, LISTO, 0.3) }
    sala.pina = 1
    sala.sol = 1.42
    // la medida, en azul, y la carne crece justo hasta ahí
    pon(s('me'), { x: TX, y: TY + 1, sx: rebota(tramo(t, 0.02, 0.26)), o: 1 - tramo(t, 0.84, 0.98) })
    pon(s('eq'), { x: 553, y: 217, sx: rebota(tramo(t, 0.1, 0.34)), r: 2 * Math.sin(t * 2.2) })
    pon(s('ok'), { x: 571, y: 200 - 3 * salto(tramo(t, LISTO, LISTO + 0.3)) })
    traza(s('okt'), suave(tramo(t, LISTO, LISTO + 0.2)))
    // el taquero
    const X = 452
    const zas = CORTA.reduce((a, c) => Math.max(a, campana(t, c + 0.05, 0.12)), 0)
    const bravo = suave(tramo(t, 1.84, 2.0))
    const c = busto(q, k + 'q', { x: X, y: 345 - 4 * salto(tramo(t, LISTO, LISTO + 0.22)) - 3 * salto(tramo(t, 1.86, 2.1)), r: 3 * zas }, {
      ...vive(t, 0),
      ...cara({ g: 1, s: 0.4 * campana(t, 0.4, 0.16), abre: 0.35 * campana(t, 1.96, 0.16) }),
      mira: t < LISTO ? [3.6, -1.6] : t < 1.7 ? (zas > 0.35 ? [3.4, -1] : [-3, 1.4]) : t < 2.2 ? [-3, 1.4] : [0, 0],
      gira: 5 * zas,
      feliz: t > 2.6 || (t > 0.7 && t < 0.92) || (t > 1.9 && t < 2.2) ? 1 : 0,
    }, true)
    const baja = (() => {
      for (const c0 of CORTA) if (t < c0 + 0.14) return suave(tramo(t, c0, c0 + 0.14))
      return 1
    })()
    const conCuchillo = suave(tramo(t, 0.7, 0.86)) * (1 - tramo(t, 1.72, 1.86))
    const corta = [TX - 15 - 17 * quedan * (1 - 0.3 * baja), mezcla(286, 319, baja)]
    const mD = t < 1.75 ? [mezcla(X + 23, corta[0], conCuchillo), mezcla(326, corta[1], conCuchillo)] : [mezcla(corta[0], X + 28, bravo), mezcla(corta[1], 294, bravo)]
    mano(q, k + 'qd', c, 1, mD, bravo > 0.4 ? { ...VA, r: 24 } : PUNO, 1, JUSTO)
    pon(s('cu'), { x: mD[0], y: mD[1], r: -84 + 5 * baja, o: t < 1.78 ? 1 : 0 })
    mano(q, k + 'qi', c, -1, [X - 22, 326], PUNO, -1, JUSTO)
    // tres platos, tres tajos. El último lleva su piña
    CORTA.forEach((c0, i) => {
      const p = tramo(t, c0 + 0.06, c0 + 0.38)
      pon(s('r' + i), { x: mezcla(TX - 22, PLATOS[i], p), y: mezcla(300, 312, p) - 58 * salto(p), r: -460 * p, sx: 1.3, o: p > 0 && p < 1 ? 1 : 0 })
      const llega = c0 + 0.38
      const seVa = acelera(tramo(t, 1.98 + i * 0.07, 2.2 + i * 0.07))
      ponPide(q, k + 'y' + i, PLATOS[i], 312 + 74 * (1 - rebota(tramo(t, i * 0.06, 0.26 + i * 0.06))) + 4 * campana(t, llega + 0.05, 0.1) + 78 * seVa, t > llega ? 1 : 0, seVa < 1 ? 1 : 0)
    })
    const v = tramo(t, 1.6, 1.94)
    pon(s('tz'), { x: mezcla(TX - 4, PLATOS[2], v), y: mezcla(246, 306, v) - 30 * salto(v) + 78 * acelera(tramo(t, 2.12, 2.34)), r: -380 * v, sx: 1.1, o: t > 1.6 && t < 2.34 ? 1 : 0 })
    ensena(q, k + 'ze', c, -1, t, 2.3, [X - 24, 316, 0.55], [398, 281, 1.4], { desde: 2.05, largo: JUSTO, suple: k + 'qi' })
  },
}

/** 3 · Él paga con el código, y el aviso le llega a ella. Con eso basta para servir. */
const codigo = (n) => {
  const ojo = (x, y) => P.rect(x, y, 7, 7, 0.8)
  return G(
    n,
    T(P.poli([[-9, 0], [9, 0], [7, -4], [-7, -4]], true), { cls: 'ln tapa', amp: 0.1 }) +
      T(P.rect(-14, -33, 28, 29, 2.4), { cls: 'ln papel', amp: 0.12 }) +
      raya([ojo(-10.4, -29.4), ojo(3.4, -29.4), ojo(-10.4, -15.6)], 'ln tintero', 0.04) +
      raya([[-7.6, -25.9], [6.2, -25.9], [-7.6, -12.1], [-0.6, -28], [-0.6, -23], [-9.4, -19], [-4, -19], [1.4, -18.4], [7, -18.8], [4.4, -14.6], [9, -13.4], [1, -10.4], [6.4, -9.4]].map(([x, y]) => L(x, y, x + 1.4, y, 2)), 'ln tintero', 0.04),
  )
}
const transferencia = {
  foco: [226, 291, 216],
  celu: [301, 280, 26.6, 47.6],
  quita: ['c0a', 'c0m', 'c1a', 'c1m', 'c2a', 'c2m', 'c3a', 'c3m', 'f0', 'f1', 'f2', 'f3', 'lu', 'mi', 'du'],
  svg: (k) =>
    codigo(k + 'qr') +
    T(L(-12, 0, 12, 0), { cls: 'ln ln-azul grueso', amp: 0.1, n: k + 'li' }) +
    ondas(k + 'on') +
    orden(k + 'or') +
    palomita(k + 'ok', 1.1) +
    destello(k + 'tq', 15, 23, 10, 'ln fino ln-azul') +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const AVISA = 0.92
    const QR = 218
    // él acerca su celular al código
    const apunta = suave(tramo(t, 0.04, 0.28)) * (1 - suave(tramo(t, 1.0, 1.2)))
    const recibe = suave(tramo(t, 1.5, 1.66))
    const contento = tramo(t, 1.56, 1.7)
    const a = dePie(q, k + 'a', { x: 172 - 4 * recibe, r: 3 * apunta, sube: 2 * salto(tramo(t, 1.62, 1.86)) }, { ...vive(t, 2), ...cara({ g: 1, abre: 0.35 * campana(t, 1.76, 0.16) }), mira: t < 1.05 ? [3.4, 2.4] : t < 1.6 ? [3.6, 0] : t < 2.2 ? [1.4, 3] : [3.6, -0.6], feliz: contento > 0.5 && t < 2.1 ? 1 : 0 })
    const fa = [mezcla(190, 197, apunta), mezcla(326, 298, apunta)]
    pon(s('fa'), { x: fa[0], y: fa[1], r: mezcla(0, 12, apunta), sx: mezcla(0.6, 0.94, apunta), o: 1 - tramo(t, 1.12, 1.24) })
    pon(s('qr'), { x: QR, y: 316, sx: rebota(tramo(t, 0, 0.22)) })
    const lee = tramo(t, 0.34, 0.66)
    pon(s('li'), { x: QR, y: mezcla(285, 310, suave(lee)), o: lee > 0 && lee < 1 ? 1 : 0 })
    // el aviso va del código al celular de ella, no al de él
    for (const j of [0, 1, 2]) {
      const c = tramo(t, 0.6 + j * 0.08, 0.92 + j * 0.08)
      pon(s('on' + j), { x: mezcla(QR + 14, 256, c), y: 290, sx: 0.8 + 0.4 * c, o: salto(c) })
    }
    const suena = tramo(t, AVISA, AVISA + 0.06) * (1 - tramo(t, 1.2, 1.3))
    const sirve = suave(tramo(t, 1.1, 1.26)) * (1 - suave(tramo(t, 1.62, 1.82)))
    const X = COBRA + 4
    const b = busto(q, k + 'b', { x: X - 9 * sirve, y: 331 - 3 * salto(tramo(t, AVISA, AVISA + 0.22)), r: -6 * sirve }, {
      ...vive(t, 0),
      ...cara({ g: 1, s: 0.4 * campana(t, AVISA + 0.06, 0.14), abre: 0.3 * campana(t, 1.04, 0.14) }),
      mira: t < AVISA ? [-3.4, 1.4] : t < 1.16 ? [3.2, 1.6] : t < 1.9 ? [-3.8, 0.6] : [0, 0],
      gira: 4 * entre(t, 0.94, 1.0, 1.1, 1.18) - 4 * sirve,
      feliz: t > 2.6 || (t > 1.02 && t < 1.2) ? 1 : 0,
    }, true)
    const gr = (b.r * Math.PI) / 180
    pon(s('gl'), { x: b.x + 47.9 * Math.sin(gr) + 0.5, y: b.y - 47.9 * Math.cos(gr) - 13, r: b.r * 1.4, sx: 0.44, sy: 0.44 })
    // los tacos cruzan por encima del código
    const cruza = tramo(t, 1.22, 1.54)
    const ox = mezcla(mezcla(248, 200, suave(cruza)), a.x + 15, recibe)
    const oy = mezcla(mezcla(316, 288, suave(cruza)), 316, recibe) - 26 * salto(cruza)
    pon(s('or'), { x: ox, y: oy, r: -8 * salto(cruza), sx: rebota(tramo(t, 1.02, 1.2)), o: t > 1.02 ? 1 : 0 })
    mano(q, k + 'bi', b, -1, sirve > 0 && t < 1.66 ? [ox + 14, oy - 1] : [mezcla(b.x - 20, ox + 14, sirve), mezcla(312, oy - 1, sirve)], PUNO, -1, JUSTO)
    const estira = suave(tramo(t, 1.3, 1.5))
    mano(q, k + 'ad', a, 1, estira > 0 ? [mezcla(fa[0], ox - 11, estira), mezcla(fa[1] + 8, oy, estira)] : [fa[0] - 1, fa[1] + 9], PUNO, 1, JUSTO)
    // y la palomita le sale a ella
    pon(s('ok'), { x: X + 23, y: 266 - 4 * salto(tramo(t, 1.0, 1.3)), o: 1 - tramo(t, 2.1, 2.3) })
    traza(s('okt'), suave(tramo(t, AVISA + 0.02, AVISA + 0.22)))
    pon(s('tq'), { x: X + 24, y: 296, sx: 0.8 + 0.5 * tramo(t, AVISA, AVISA + 0.25), o: golpe(t, AVISA, 0.35) })
    mano(q, k + 'bd', b, 1, [X + 21, 312], PUNO, 1, JUSTO)
    ensena(q, k + 'ze', b, 1, t, 2.3, [X + 24 + 1.4 * Math.sin(t * 80) * suena, 296, 0.62], [301, 280, 1.4], { desde: -1, largo: JUSTO, suple: k + 'bd' })
  },
}

/** 4 · Los pedidos se cuelgan solos, con su hora, y él tiene las dos manos en la plancha. */
const HORAS = [[428, '8:00'], [454, '8:15'], [480, '8:30']]
const pedido = (n, hora) =>
  G(
    n,
    T(P.poli([[-11.4, 0], [11.4, 0], [11.4, 27], [7.6, 24.8], [3.8, 27.2], [0, 24.8], [-3.8, 27.2], [-7.6, 24.8], [-11.4, 27]], true), { cls: 'ln papel', amp: 0.2 }) +
      letrero(hora, 11, 9) +
      raya([L(-7.4, 15.6, 7.4, 15.6, 2), L(-7.4, 19.8, 3, 19.8, 2)], 'ln tintero', 0.05),
  )
const mensajes = {
  foco: [446, 290, 226],
  celu: [390, 280, 26.6, 47.6],
  quita: ['te', 'de', 'ri', 'cr'],
  svg: (k) =>
    HORAS.map(([, hora], i) => pedido(k + 'pe' + i, hora) + T(P.circ(0, 0, 3.4, 9), { cls: 'azul', amp: 0.1, n: k + 'pi' + i })).join('') +
    espatula(k + 'e2') +
    orden(k + 'or') +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const X = 438
    sala.carne = 1
    sala.trompo = null
    sala.pina = 1
    sala.sol = 1.42
    // entran solos: pum, pum, pum
    HORAS.forEach(([x], i) => {
      const c = 0.12 + i * 0.24
      const cae = tramo(t, c, c + 0.2)
      pon(s('pe' + i), { x, y: 222 - 20 * (1 - rebota(cae)), r: 9 * Math.exp(-3 * Math.max(0, t - c - 0.12)) * Math.sin((t - c) * 13), o: cae > 0 ? 1 : 0 })
      pon(s('pi' + i), { x, y: 222, sx: rebota(tramo(t, c + 0.12, c + 0.3)) * (1 + 0.5 * golpe(t, c + 0.12, 0.25)), o: t > c + 0.12 ? 1 : 0 })
    })
    const cuantos = HORAS.filter((_, i) => t > 0.2 + i * 0.24).length
    // las dos manos en lo suyo: la carne brinca parejita
    const trabaja = 1 - tramo(t, 1.98, 2.1)
    const salta = (i) => salto(tramo((t * 1.55 - i * 0.16 + 1) % 1, 0.12, 0.7)) * trabaja
    ;[400, 438, 472].forEach((x, i) => {
      const p = tramo((t * 1.55 - i * 0.16 + 1) % 1, 0.12, 0.7)
      const fuera = i === 0 && t > 1.36
      pon(s('m' + i), { x, y: 323 - (i === 1 ? 9 : 34) * salta(i), r: (i === 1 ? 0 : 360) * suave(p) * trabaja, sx: 1, o: fuera ? 0 : 1 })
      forma(s('hu' + i), Array.from({ length: 6 }, (_, j) => [x + 4 * Math.sin(j * 1.1 - t * 4 + i * 2) * (j / 5), 316 - j * 7]))
      ve(s('hu' + i), 0.4)
    })
    const mira = entre(t, 0.2, 0.3, 0.86, 1.0)
    const c = busto(q, k + 'q', { x: X, y: 345 - 1.6 * Math.abs(Math.sin(t * 9.7)) * trabaja, r: 2 * Math.sin(t * 4.9) * trabaja }, {
      ...vive(t, 0),
      ...cara({ g: 1, abre: 0.25 * campana(t, 1.5, 0.14) }),
      mira: mira > 0.3 ? [HORAS[Math.max(0, cuantos - 1)][0] < 440 ? -1.4 : cuantos === 2 ? 1.6 : 3.6, -3.8] : t < 1.3 ? [Math.sin(t * 9.7) * 2, 2.8] : t < 2.1 ? [-3.4, 1.6] : [0, 0],
      gira: 3 * Math.sin(t * 4.9) * trabaja,
      feliz: t > 2.6 || (t > 1.0 && t < 1.3) ? 1 : 0,
    }, true)
    const izq = [X - 27, 312 - 5 * salta(0)]
    const der = [X + 27, 312 - 5 * salta(2)]
    const suelta = tramo(t, 2.0, 2.12)
    pon(s('es'), { x: izq[0], y: izq[1], r: 196 - 16 * salta(0), o: 1 - suelta })
    pon(s('e2'), { x: der[0], y: der[1], r: 164 + 16 * salta(2) })
    mano(q, k + 'qi', c, -1, izq, PUNO, -1, JUSTO)
    mano(q, k + 'qd', c, 1, der, PUNO, 1, JUSTO)
    // el de la barra ya tiene lo suyo
    const sale = tramo(t, 1.36, 1.7)
    pon(s('or'), { x: mezcla(424, 411, suave(sale)), y: 331 - 5 * salto(sale), sx: rebota(tramo(t, 1.34, 1.54)), r: -6 * salto(sale), o: t > 1.34 ? 1 - tramo(t, 2.12, 2.3) : 0 })
    busto(q, k + 'c', { x: 376, y: 402 - 4 * Math.abs(Math.sin(t * 6)) * tramo(t, 1.66, 1.8), r: 3 }, { ...vive(t, 3), ...cara({ g: 0.6 + 0.4 * tramo(t, 1.4, 1.6), abre: 0.35 * campana(t, 1.76, 0.18) }), mira: t < 1.3 ? [3.2, -3.4] : t < 2.2 ? [1.6, -3] : [2, -3.4], gira: 4, feliz: t > 1.8 ? 1 : 0, brazo: 0 })
    ensena(q, k + 'ze', c, -1, t, 2.3, [X - 24, 318, 0.55], [390, 280, 1.4], { desde: 2.1, largo: JUSTO, suple: k + 'qi' })
  },
}

/** 5 · Pagó al pedir: cada plato se cuenta cuando sale, y nadie le pregunta nada. */
const cuantos = {
  foco: [156, 101, 234],
  celu: [255, 90, 26.6, 47.6],
  quita: ['tr', 'du', 'ru', 'rv', 'nt', 'no'],
  svg: (k) =>
    G(k + 'tk', T(P.poli([[-17, 0], [17, 0], [17, -29], [-17, -29]], true), { cls: 'ln papel', amp: 0.12 }) + letrero('12 tacos', -17.4, 7.6) + letrero('Pagado', -6.8, 7.6)) +
    palomita(k + 'ok', 0.8) +
    moneda(k + 'mo', 5) +
    G(k + 'nu', T(P.circ(0, 0, 11.4, 14), { cls: 'azul', amp: 0.15 }) + '<text class="lo-rotulo" y="4.7" style="font-size:13px;fill:#fff">1</text>') +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [X, Y] = COME
    const PAGA = 0.36
    const nace = (i) => 0.56 + i * 0.086
    const van = Math.min(TORRE, Math.max(0, Math.floor((t - nace(0) - 0.1) / 0.086) + 1))
    // primero paga: la cuenta la trae ella, y ya dice cuántos
    const vuela = tramo(t, 0.08, PAGA)
    pon(s('mo'), { x: mezcla(X + 24, 197, vuela), y: mezcla(118, 122, vuela) - 28 * salto(vuela), r: 420 * vuela, o: vuela > 0 && vuela < 1 ? 1 : 0 })
    pon(s('tk'), { x: 184, y: 128 - 2 * salto(tramo(t, 1.62, 1.84)), sx: rebota(tramo(t, PAGA, PAGA + 0.24)), r: -4 + Math.sin(t * 2), o: t > PAGA ? 1 : 0 })
    pon(s('ok'), { x: 190, y: 90 - 3 * salto(tramo(t, 1.62, 1.9)) })
    traza(s('okt'), suave(tramo(t, 1.62, 1.82)))
    // sale uno, se cuenta uno
    for (let i = 0; i < TORRE; i++) {
      const p = tramo(t, nace(i), nace(i) + 0.1)
      const mece = i * 0.3 * Math.sin(t * 5 - i * 0.18)
      pon(s('p' + i), { x: 146 + mece, y: Y - i * 3.7 - 20 * (1 - acelera(p)), r: mece * 0.6, o: p > 0 ? 1 : 0 })
    }
    const nu = s('nu')
    const tx = nu._texto || (nu._texto = nu.querySelector('text'))
    if (van && tx._ya !== van) tx.textContent = tx._ya = van
    const ultimo = nace(TORRE - 1) + 0.1
    pon(nu, { x: 146 + 3 * Math.sin(t * 5 - 2), y: Y - van * 3.7 - 17 - 2 * Math.sin(t * 3), sx: rebota(tramo(t, nace(0) + 0.08, nace(0) + 0.26)) * (1 + 0.1 * (van < TORRE ? Math.abs(Math.sin((t * Math.PI) / 0.086)) : 0) + 0.35 * golpe(t, ultimo, 0.3)), o: van ? 1 : 0 })
    // come sin esconder nada
    const come = tramo(t, 0.5, 0.6) * (1 - tramo(t, 1.62, 1.72))
    const mord = Math.abs(Math.sin(t * 15)) * come
    const llena = entre(t, 1.68, 1.84, 2.5, 2.8)
    const a = busto(q, k + 'a', { x: X - 3 * llena, y: 163 - 1.6 * mord, r: -4 * llena }, {
      ...vive(t, 1),
      ...cara({ g: 1, abre: 0.75 * mord + 0.3 * campana(t, 1.76, 0.12) }),
      mira: t < 0.5 ? [3.8, -0.6] : come > 0.5 ? [1, 2.8] : t < 2.3 ? [3.4, -1.6] : [3.6, 0],
      gira: 4 * mord - 3 * llena,
      feliz: llena > 0.4 || (come > 0.5 && t % 0.5 < 0.2) ? 1 : 0,
    }, true)
    const tac = [mezcla(X - 14, X + 2, mord), mezcla(140, 129, mord)]
    pon(s('ta'), { x: tac[0], y: tac[1], r: -20 * mord, sx: 0.8, o: come > 0.3 ? 1 : 0 })
    mano(q, k + 'ai', a, -1, [mezcla(X - 20, tac[0] - 6, come), mezcla(143, tac[1] + 3, come)], PUNO, -1, JUSTO)
    const da = 1 - tramo(t, 0.14, 0.34)
    mano(q, k + 'ad', a, 1, come > 0 ? [mezcla(X + 21, tac[0] + 8, come), mezcla(143, tac[1] + 3, come)] : t < 0.5 ? [X + 24, mezcla(143, 124, da)] : [mezcla(X + 21, X + 10, llena), mezcla(143, 145, llena)], PUNO, 1, JUSTO)
    // ella recibe la moneda y ya: no tiene que preguntar
    const cobra = 1 - suave(tramo(t, PAGA + 0.06, PAGA + 0.3))
    const w = dePie(q, k + 'w', { x: 214, piso: 186, s: 0.4, lado: -1, sube: 2 * salto(tramo(t, 1.62, 1.84)) }, {
      ...vive(t, 2),
      ...cara({ g: 1, abre: 0.25 * campana(t, 1.72, 0.14) }),
      mira: t < 0.5 ? [3.4, -1] : t < 1.7 ? [3.4, 0.4 - 0.16 * van] : t < 2.2 ? [3.6, 0] : [0, 0],
      gira: -3 * cobra,
      feliz: t > 2.6 || (t > 1.66 && t < 1.9) ? 1 : 0,
    })
    mano(q, k + 'wd', w, -1, [mezcla(192, 197, cobra), 125 - 2 * salto(tramo(t, 1.62, 1.84))], PUNO, -1, JUSTO)
    mano(q, k + 'wi', w, 1, [w.x + 18, w.y - 5], PUNO, 1, JUSTO)
    ensena(q, k + 'ze', w, 1, t, 2.3, [w.x + 19, w.y - 13, 0.55], [255, 90, 1.4], { desde: 1.9, largo: JUSTO, suple: k + 'wi' })
  },
}

/** 6 · Ahora los globos están amarrados al letrero: sube la carne, sube el precio, y él con los pies en el piso. */
const sube = {
  foco: [450, 97, 222],
  celu: [508, 98, 26.6, 47.6],
  quita: ['gr0', 'gr1', 'gr2', 'pu', 'ta', 'mo1', 'mo2', 'mo3'],
  svg: (k) => T(D([[0, 0], [0, -4], [0, -8]], false), { cls: 'ln grueso', amp: 0.1, n: k + 'po' }) + palomita(k + 'ok', 1.1) + destello(k + 'tq', 30, 40, 13, 'ln fino ln-azul') + destello(k + 'cl', 7, 13, 8) + aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [LX, LY] = LETRERO
    const CAMBIA = 0.86
    const infla = rebota(tramo(t, 0.06, 0.34))
    const alza = suave(tramo(t, 0.5, CAMBIA)) + 0.12 * Math.sin((t - CAMBIA) * 16) * golpe(t, CAMBIA, 0.5)
    const rise = 17 * alza
    pon(s('le'), { x: LX, y: LY, r: 1.2 * Math.sin((t - CAMBIA) * 24) * golpe(t, CAMBIA, 0.5) })
    // la tabla sube con ellos y, al llegar, se voltea con el precio de hoy
    const gira = tramo(t, CAMBIA - 0.1, CAMBIA + 0.1)
    pon(s('leb'), { y: -rise, sx: Math.max(0.06, Math.abs(1 - 2 * gira)), oy: -66 })
    ponPrecio(q, k + 'le', gira > 0.5 ? '$23' : '$20')
    forma(s('po'), [[LX, LY - 45], [LX, LY - 46 - rise / 2], [LX, LY - 46 - rise]])
    const punta = [LX, LY - 87 - rise]
    ;[[-20, -13], [1, -21], [21, -12]].forEach(([dx, dy], i) => {
      const mece = 2 * Math.sin(t * 2.3 + i * 2)
      const g = [punta[0] + dx * mezcla(0.6, 1.05, infla) + mece, punta[1] + dy * mezcla(0.4, 1, infla)]
      pon(s('gb' + i), { x: g[0], y: g[1], r: dx * 0.6 + mece * 2, sx: mezcla(0.5, i ? 1 : 1.08, infla) })
      forma(s('hi' + i), Array.from({ length: 4 }, (_, j) => [mezcla(punta[0], g[0], j / 3) + Math.sin(j * 2 + t * 5) * (j % 3 ? 0.6 : 0), mezcla(punta[1], g[1] + 1, j / 3)]))
      ve(s('hi' + i), 1)
    })
    pon(s('ok'), { x: LX + 46, y: LY - 108 - rise - 3 * salto(tramo(t, 1.04, 1.3)) })
    traza(s('okt'), suave(tramo(t, 1.0, 1.2)))
    pon(s('tq'), { x: LX, y: LY - 66 - rise, sx: 0.9 + 0.3 * tramo(t, CAMBIA, CAMBIA + 0.26), o: golpe(t, CAMBIA, 0.36) })
    // y a él le cae lo que le toca
    const CAE = 1.62
    const v = tramo(t, 1.24, CAE)
    const palma = [482, 126]
    pon(s('mo0'), { x: mezcla(LX + 14, palma[0], v), y: mezcla(LY - 70 - rise, palma[1] - 5, v) - 54 * salto(v) - 5 * salto(tramo(t, CAE, CAE + 0.2)), r: 540 * v, o: v > 0 && t < 2.2 ? 1 : 0 })
    pon(s('cl'), { x: palma[0], y: palma[1] - 5, sx: 0.8 + 0.5 * tramo(t, CAE, CAE + 0.2), o: golpe(t, CAE, 0.3) })
    const recibe = suave(tramo(t, 1.24, 1.5)) * (1 - suave(tramo(t, 2.12, 2.3)))
    const a = dePie(q, k + 'a', { x: 460, piso: 186, s: 0.4, r: 0, sube: 2.4 * salto(tramo(t, CAE + 0.04, CAE + 0.26)) }, {
      ...vive(t, 0),
      ...cara({ g: 0.5 + 0.5 * tramo(t, 0.9, 1.1), s: 0.5 * campana(t, 0.6, 0.24), abre: 0.3 * campana(t, CAE + 0.1, 0.16) }),
      mira: t < 1.24 ? [-3.6, mezcla(-1, -2.6, alza)] : t < CAE ? [mezcla(-3, 3, v), -3.4] : t < 2.2 ? [3.4, 1.6] : [0, 0],
      gira: t < 1.2 ? -5 * tramo(t, 0.3, 0.6) : 4 * recibe,
      feliz: t > 2.6 || (t > CAE + 0.06 && t < 2.1) ? 1 : 0,
    })
    mano(q, k + 'ai', a, -1, [a.x - 11, a.y - 3], PUNO, -1, JUSTO)
    mano(q, k + 'ad', a, 1, [mezcla(a.x + 18, palma[0], recibe), mezcla(a.y - 5, palma[1] + 3 * golpe(t, CAE, 0.2), recibe)], recibe > 0.5 ? { i: 1, m: 1, a: 1, g: 1, r: 50 } : PUNO, 1, JUSTO)
    ensena(q, k + 'ze', a, 1, t, 2.3, [a.x + 21, a.y - 14, 0.55], [508, 98, 1.4], { desde: 2.24, largo: JUSTO, suple: k + 'ad' })
  },
}

export const RESUELTAS = {
  'fila-hora-fuerte': fila,
  'carne-sobra-o-falta': carne,
  'transferencia-sin-confirmar': transferencia,
  'pedidos-por-mensaje': mensajes,
  'cuantos-fueron': cuantos,
  'sube-la-carne': sube,
}
for (const r of Object.values(RESUELTAS)) r.fin ??= 3.2
