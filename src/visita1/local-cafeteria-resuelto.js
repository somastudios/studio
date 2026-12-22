import Trazo from '../core/trazo-vivo.js'
import { alguien, brazo, busto, cara, deCalle, dePie, destello, ensena, entre, JUSTO, L, mano, ondas, PALMA, palomita, aparato, PUNO, raya, ruta, sala, tubo, verBrazo, vive } from './local-piezas.js'
import { ATIENDE, estrella, FORMADOS, jarra, moneda, PATO, PIVOTE, ponBalanza, ponCarton, TAZAS, VIVE } from './local-cafeteria.js'
import { audifonos } from './local-gente.js'

// La cafetería, ya resuelta. Se escribe igual que las otras (`local-resuelto.js`): la misma gente,
// tres segundos, y al final alguien enseña el celular.

const { P, D, T, G, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, pon, traza, ve, forma } = Trazo

const letrero = (texto, y, cuerpo) => `<text class="lo-rotulo" y="${y}" style="font-size:${cuerpo}px">${texto}</text>`
/** El vaso para llevar, con el nombre de quien lo pidió. Mide 22 × 31. */
const conNombre = (n, nombre) =>
  G(
    n,
    T(P.poli([[-7.4, 0], [-9.6, -25], [9.6, -25], [7.4, 0]], true), { cls: 'ln tapa', amp: 0.12 }) +
      T(P.poli([[-8.4, -6], [-9.4, -18.4], [9.4, -18.4], [8.4, -6]], true), { cls: 'ln fino papel', amp: 0.1 }) +
      letrero(nombre, -9.6, 7.2) +
      T(P.poli([[-10.8, -25], [-9.2, -30], [9.2, -30], [10.8, -25]], true), { cls: 'ln papel', amp: 0.1 }),
  )
const CORAZON = (e = 1) => P.suave([[0, 5], [-6.4, -1.4], [-4.6, -6.4], [0, -3.4], [4.6, -6.4], [6.4, -1.4]].map(([x, y]) => [x * e, y * e]), true)
const corazon = (n, e = 1) => G(n, T(CORAZON(e), { cls: 'lleno', amp: 0.2 }))

/** 1 · Pidió desde el coche: pasa junto a la fila, y su vaso ya está ahí con su nombre. */
const fila = {
  foco: [168, 291, 238],
  celu: [157, 252, 26.6, 47.6],
  quita: ['nW', 'nba', 'nbm', 'z0', 'z1', 'z2', 'p0', 'p1', 'p2', 're', 'gia', 'gim'],
  svg: (k) => conNombre(k + 'va', 'Beto') + palomita(k + 'ok', 0.8) + destello(k + 'tq', 17, 25, 10, 'ln fino ln-azul') + aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const gx = ruta(t, [[0, 62], [0.86, 190, frena]])
    const anda = 1 - tramo(t, 0.66, 0.86)
    // los de la fila le hacen lugar y lo siguen con la mirada
    FORMADOS.forEach(([x], i) => {
      const pasa = campana(gx, x + 10, 34)
      const gusto = tramo(t, 1.3 + i * 0.1, 1.5 + i * 0.1)
      const p = tramo(t, 0.05 + i * 0.05, 0.6 + i * 0.05)
      dePie(q, k + 'a' + i, { x: x - 46 * suave(p) + 8 * i * suave(p), s: 0.4, r: -3 * pasa, f: -t * 15, a: 0.7 * salto(p) }, {
        ...vive(t, i),
        ...cara({ s: 0.7 * pasa + 0.4 * entre(t, 1.0, 1.1, 1.3, 1.45), g: gusto }),
        mira: [Math.max(-4, Math.min(4, (gx - (x - 42)) / 9)), gusto > 0.5 ? -0.4 : 0],
        gira: 4 * gusto * Math.sin(t * 3 + i),
      })
    })
    // la que atiende, tranquila: lo manda por la barra
    const manda = suave(tramo(t, 0.55, 0.72)) * (1 - suave(tramo(t, 1.02, 1.25)))
    const vx = ruta(t, [[0.3, ATIENDE + 2], [0.72, ATIENDE - 4], [1.0, 216, frena]])
    const c = busto(q, k + 'q', { x: ATIENDE + 12 - 5 * manda, y: 331, r: -4 * manda }, { ...vive(t, 6), ...cara({ g: 1 }), mira: [-3.8, manda > 0.4 ? 1.8 : 0], gira: -3 * manda, feliz: t > 1.5 && t < 2.3 ? 1 : 0 }, true)
    mano(q, k + 'qi', c, -1, [mezcla(c.x - 21, vx + 10, manda), mezcla(312, 306, manda)], PUNO, -1, JUSTO)
    mano(q, k + 'qd', c, 1, [c.x + 21, 312], PUNO, 1, JUSTO)
    // él: ni se detuvo
    const toma = suave(tramo(t, 1.05, 1.24))
    const brinda = entre(t, 1.3, 1.5, 1.85, 2.05)
    const g = dePie(q, k + 'g', { x: gx, s: 0.4, lado: 1, r: 4 * anda, f: t * 17, a: anda, sube: 2 * anda * Math.abs(Math.sin(t * 17)) }, {
      ...vive(t, 3),
      ...cara({ g: 1, abre: 0.25 * brinda }),
      mira: t < 0.86 ? [3.6, 0] : toma < 1 ? [3.4, 2.4] : brinda > 0.3 ? [-3.8, 0] : [0, 0],
      gira: -6 * brinda,
      feliz: t > 2.5 ? 1 : 0,
      gota: 0,
    })
    const zancada = 11 * Math.sin(t * 17) * anda
    const vaso = [mezcla(vx, 221, toma), mezcla(316, 306, toma) - 20 * brinda]
    pon(s('va'), { x: vaso[0], y: vaso[1], r: 5 * brinda, o: t > 0.28 ? 1 : 0, sx: rebota(tramo(t, 0.28, 0.5)) })
    const agarra = suave(tramo(t, 0.9, 1.06))
    mano(q, k + 'gd', g, 1, [mezcla(gx + 19 + zancada, vaso[0] - 8, agarra), mezcla(g.y - 4, vaso[1] - 11, agarra)], PUNO, 1, JUSTO)
    pon(s('ok'), { x: 220, y: 270 - 3 * salto(tramo(t, 1.02, 1.3)) - 18 * brinda, o: 1 - tramo(t, 2.1, 2.3) })
    traza(s('okt'), suave(tramo(t, 1.0, 1.2)))
    pon(s('tq'), { x: 217, y: 302, sx: 0.8 + 0.4 * tramo(t, 1.0, 1.25), o: golpe(t, 1.0, 0.35) })
    ensena(q, k + 'ze', g, -1, t, 2.3, [gx - 18 - zancada, g.y - 14, 0.5], [157, 252, 1.4], { desde: -1, largo: JUSTO })
  },
}

/** 2 · Una sola receta, a la vista: los dos sirven igual y sale el mismo corazón. */
const distinto = {
  foco: [470, 292, 236],
  celu: [560, 284, 26.6, 47.6],
  quita: ['go', 'g0', 'ja', 'ch', 'e0', 'e1', 'e2', 'e3', 'e4', 'e5', 'pu', 'gr'],
  svg: (k) =>
    G(
      k + 'rc',
      T(P.rect(-21, -19, 42, 38, 2), { cls: 'ln papel', amp: 0.15 }) +
        raya([L(-13, -13, 13, -13, 2)], 'ln tintero', 0.08) +
        T(P.elipse(-12, -3.4, 3.4, 4.4, 9), { cls: 'ln tintero', amp: 0.08 }) +
        raya([P.suave([[-12.6, -7.4], [-10.6, -4], [-13.2, -1.8], [-11.6, 0.6]])], 'ln tintero', 0.05) +
        `<text class="lo-rotulo" x="6" y="0" style="font-size:8.6px">18 g</text>` +
        T(P.suave([[-12, 5], [-15, 10], [-12, 13.4], [-9, 10]], true), { cls: 'ln tintero', amp: 0.08 }) +
        `<text class="lo-rotulo" x="6" y="13" style="font-size:8.6px">240 ml</text>`,
    ) +
    [0, 1].map((i) => T(D(tubo([[0, 0], [0, 4], [0, 8]], 2.4)), { cls: 'lleno', amp: 0.2, n: k + 'h' + i }) + jarra(k + 'j' + i) + corazon(k + 'co' + i)).join('') +
    destello(k + 'pa', 9, 17, 9) +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const sirve = entre(t, 0.12, 0.34, 0.98, 1.18)
    const cinco = entre(t, 1.86, 2.0, 2.16, 2.34)
    const eco = Math.sin(t * 5)
    pon(s('rc'), { x: 463, y: 291, sx: rebota(tramo(t, 0, 0.26)), r: 1.4 * Math.sin(t * 2) })
    ;[['a', 403, 1], ['b', 523, -1]].forEach(([n, x, lado], i) => {
      const X = TAZAS[i]
      const j = [mezcla(X - 47 * lado, X - 14.6 * lado, sirve), mezcla(330, 287 + 1.5 * eco, sirve)]
      pon(s('j' + i), { x: j[0], y: j[1], r: 60 * lado * sirve, sx: -lado, sy: 1 })
      const chorro = t > 0.34 && t < 0.98
      forma(s('h' + i), tubo([0, 0.5, 1].map((v) => [X - 0.6 * lado, mezcla(j[1] - 1, 320, v)]), 2.8))
      ve(s('h' + i), chorro ? 1 : 0)
      pon(s('t' + i), { x: X, y: 330 - 4 * salto(tramo(t, 1.0, 1.2)), r: 0, sx: 1 })
      const sube = frena(tramo(t, 1.02 + i * 0.02, 1.5 + i * 0.02))
      pon(s('co' + i), { x: X, y: 314 - 15 * sube - 1.4 * Math.sin(t * 4), sx: 1.15 * rebota(tramo(t, 1.02, 1.34)), o: t > 1.02 ? 1 : 0 })
      const p = busto(q, k + n, { x: x + 9 * lado * cinco, y: 345 - 3 * salto(tramo(t, 1.86, 2.2)), r: lado * (3 * sirve + 4 * cinco) }, {
        ...vive(t, i),
        ...cara({ g: 1, abre: 0.5 * cinco }),
        mira: t < 0.3 ? [3.8 * lado, -1] : sirve > 0.4 ? [3.2 * lado, 2.6] : t < 2.3 ? [3.6 * lado, 0] : [0, 0],
        gira: 4 * lado * sirve,
        feliz: (t > 1.15 && t < 1.8) || (n === 'b' && t > 2.6) ? 1 : 0,
        rubor: 0,
      }, true)
      const enJarra = [j[0] - 4 * lado * sirve - 6 * lado * (1 - sirve), j[1] - 6]
      const choca = [463 - 4.5 * lado, 262]
      const junto = [x + 22 * lado, 326]
      const h = cinco > 0.01 ? [mezcla(junto[0], choca[0], cinco), mezcla(junto[1], choca[1], cinco)] : t < 1.3 ? [mezcla(enJarra[0], junto[0], tramo(t, 1.12, 1.3)), mezcla(enJarra[1], junto[1], tramo(t, 1.12, 1.3))] : junto
      mano(q, k + n + (i ? 'i' : 'd'), p, lado, h, cinco > 0.3 ? PALMA : PUNO, lado, JUSTO)
      mano(q, k + n + (i ? 'd' : 'i'), p, -lado, [x - 21 * lado, 326], PUNO, -lado, JUSTO)
      if (i) ensena(q, k + 'ze', p, 1, t, 2.3, [544, 317, 0.55], [560, 284, 1.4], { desde: 1.7, largo: JUSTO, suple: k + 'bd' })
    })
    pon(s('pa'), { x: 463, y: 252, sx: 0.8 + 0.5 * tramo(t, 1.98, 2.2), o: golpe(t, 1.98, 0.3) })
    // el cliente prueba uno, prueba el otro: iguales
    const mueve = t < 1.2 ? 0 : 3.6 * Math.sin((t - 1.2) * 7) * (1 - tramo(t, 1.9, 2.05))
    busto(q, k + 'c', { x: 463, y: 400 - 3 * Math.abs(Math.sin(t * 5)) * tramo(t, 1.5, 1.7) }, { ...vive(t, 2), ...cara({ g: tramo(t, 0.9, 1.2), s: 0.4 * campana(t, 1.1, 0.2), abre: 0.2 * tramo(t, 1.9, 2.1) }), mira: [mueve, -2.8], feliz: t > 2.0 ? 1 : 0, gira: mueve }, true)
    verBrazo(q, k + 'ci', 0)
    verBrazo(q, k + 'cd', 0)
  },
}

/** 3 · Quedan seis y el celular ya avisó: el refri está lleno y el latte sale con todo y corazón. */
const LITROS = [0, 1, 2, 3, 4, 5]
const leche = {
  foco: [474, 290, 226],
  celu: [502, 284, 26.6, 47.6],
  quita: ['pa', 'g0', 'pl', 'f0', 'f1'],
  svg: (k) =>
    LITROS.map((i) => G(k + 'li' + i, T(P.poli([[-6, 0], [-6, -19], [-4.6, -22], [-4.6, -25.4], [4.6, -25.4], [4.6, -22], [6, -19], [6, 0]], true), { cls: 'ln papel', amp: 0.1 }) + raya([P.suave([[0, -3], [-3, -7], [0, -14], [3, -7]], true)], 'ln tintero', 0.06))).join('') +
    ondas(k + 'on') +
    G(k + 'nu', T(P.circ(0, 0, 10.4, 14), { cls: 'azul', amp: 0.15 }) + `<text class="lo-rotulo lo-seis" y="4.4" style="font-size:12.6px;fill:#fff">6</text><text class="lo-rotulo lo-cinco" y="4.4" style="font-size:12.6px;fill:#fff;display:none">5</text>`) +
    T(D(tubo([[0, 0], [0, 4], [0, 8]], 3)), { cls: 'lleno', amp: 0.3, n: k + 'cho' }) +
    corazon(k + 'co') +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const abierto = suave(tramo(t, 0.04, 0.26))
    pon(s('pt'), { x: 590, y: 224, sx: 1 - 0.88 * abierto })
    ve(s('lz'), abierto)
    const TOMA = 0.92
    LITROS.forEach((i) => {
      const nace = rebota(tramo(t, 0.12 + i * 0.05, 0.34 + i * 0.05))
      const fuera = i === 3 && t > TOMA
      pon(s('li' + i), { x: 551 + (i % 3) * 13.4, y: i < 3 ? 261.4 : 303.4, sx: 0.94, sy: 0.94 * nace, o: nace > 0 && !fuera ? 1 : 0 })
    })
    // el contador, en azul: seis; agarra uno, cinco
    const cuenta = golpe(t, TOMA, 0.3)
    pon(s('nu'), { x: 536, y: 226, sx: rebota(tramo(t, 0.24, 0.46)) * (1 + 0.24 * cuenta), o: t > 0.24 ? 1 : 0 })
    const [seis, cinco] = s('nu')._textos || (s('nu')._textos = [...s('nu').querySelectorAll('text')])
    if (seis._ya !== t > TOMA) {
      seis._ya = t > TOMA
      seis.style.display = t > TOMA ? 'none' : ''
      cinco.style.display = t > TOMA ? '' : 'none'
    }
    for (const j of [0, 1, 2]) {
      const c = tramo(t, 0.3 + j * 0.09, 0.66 + j * 0.09)
      pon(s('on' + j), { x: 524 - 14 * c, y: 230, r: 180, sx: 0.8 + 0.5 * c, o: salto(c) })
    }
    // agarra uno y sirve hasta arriba
    const [cx, cy, cr] = ruta(t, [[TOMA, [551, 303, 0]], [1.16, [444, 262, -138]], [1.7, [444, 262, -138]], [1.98, [524, 330, 0]]])
    ponCarton(q, k + 'c', { x: cx, y: cy - 16 * salto(tramo(t, 1.7, 1.98)), r: cr, s: 1.06, o: t > TOMA ? 1 : 0 })
    const alcanza = entre(t, 0.66, 0.9, 0.94, 1.14)
    const a = busto(q, k + 'a', { x: 462 + 10 * alcanza, y: 345 }, {
      ...vive(t, 0),
      ...cara({ g: 1, abre: 0.25 * campana(t, 0.5, 0.2) }),
      mira: t < 1.12 ? [4, t < 0.64 ? -2 : 0.4] : t < 1.8 ? [-3.2, 2.4] : t < 2.3 ? [-3.6, 1.6] : [0, 0],
      gira: 5 * alcanza - 4 * entre(t, 1.16, 1.26, 1.7, 1.85),
      feliz: t > 2.6 || (t > 1.3 && t < 1.64) ? 1 : 0,
    }, true)
    const g = (cr * Math.PI) / 180
    const agarre = [cx + 9 * Math.sin(g), cy - 9 * Math.cos(g) - 16 * salto(tramo(t, 1.7, 1.98))]
    const va = suave(tramo(t, 0.62, TOMA))
    mano(q, k + 'ed', a, 1, t < TOMA ? [mezcla(486, 551, va), mezcla(326, 294, va)] : t < 2.0 ? agarre : [mezcla(524, 486, suave(tramo(t, 2.0, 2.14))), mezcla(321, 326, suave(tramo(t, 2.0, 2.14)))], PUNO, 1, JUSTO)
    mano(q, k + 'ei', a, -1, [438, 326], PUNO, -1, JUSTO)
    const chorro = t > 1.18 && t < 1.68
    forma(s('cho'), tubo(Array.from({ length: 3 }, (_, i) => [419 + 0.7 * Math.sin(t * 30 + i * 2), mezcla(290, 320, i / 2)]), 3.4))
    ve(s('cho'), chorro ? 1 : 0)
    pon(s('ta'), { x: 418, y: 330 - 4 * salto(tramo(t, 1.7, 1.92)), sx: 1.1 })
    pon(s('co'), { x: 418, y: 313 - 15 * frena(tramo(t, 1.72, 2.16)) - 1.4 * Math.sin(t * 4), sx: 1.15 * rebota(tramo(t, 1.72, 2.02)), o: t > 1.72 ? 1 : 0 })
    busto(q, k + 'b', { x: 394, y: 400 - 4 * Math.abs(Math.sin(t * 6)) * tramo(t, 1.7, 1.85), r: -2 }, { ...vive(t, 3), ...cara({ g: 0.5 + 0.5 * tramo(t, 1.1, 1.3), abre: 0.35 * tramo(t, 1.7, 1.9) }), mira: [2.8, -3.2], gira: 3, feliz: t > 2.0 ? 1 : 0, brazo: 0 })
    ensena(q, k + 'ze', a, 1, t, 2.3, [490, 316, 0.55], [502, 284, 1.4], { desde: 2.12, largo: JUSTO, suple: k + 'ed' })
  },
}

/** 4 · Terminal y cajón quedan parejos a la primera, y cada quien tiene su sobre de propina. */
const SOBRES = [[409, 'Ana'], [467, 'Luis'], [524, 'Sol']]
const cierre = {
  foco: [455, 101, 224],
  celu: [365, 92, 26.6, 47.6],
  quita: ['m0', 'm1', 'm2', 'm3', 'm4', 'mi', 'pu', 'ta'],
  svg: (k) =>
    T(L(436, PIVOTE[1], 564, PIVOTE[1]), { cls: 'ln ln-azul tz grueso', amp: 0.15, n: k + 'raya' }) +
    palomita(k + 'ok', 1.1) +
    SOBRES.map(
      ([, nombre], i) =>
        moneda(k + 'mo' + i, 5.4) +
        G(k + 'so' + i, T(P.poli([[-18, -11], [18, -11], [18, 12], [-18, 12]], true), { cls: 'ln papel', amp: 0.15 }) + raya([P.poli([[-18, -11], [0, 0.5], [18, -11]])], 'ln tintero', 0.1) + `<text class="lo-rotulo" y="9.4" style="font-size:8.4px">${nombre}</text>`),
    ).join('') +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [A, B] = [0.32, 0.62]
    const g = t < A ? 0 : t < B ? -13 * (1 - Math.exp(-14 * (t - A)) * Math.cos(16 * (t - A))) : -13 * Math.exp(-6 * (t - B)) * Math.cos(12 * (t - B))
    const platos = ponBalanza(q, k, g)
    const pone = (n, x0, de, [px, py]) => {
      const p = suave(tramo(t, x0 - 0.26, x0))
      pon(s(n), { x: mezcla(de[0], px, p), y: mezcla(de[1], py, p) - 26 * salto(p), r: -14 * salto(p), o: t > x0 - 0.28 ? 1 : 0 })
      return p
    }
    pone('te', A, [430, 128], platos[0])
    pone('cj', B, [436, 128], platos[1])
    // la raya azul: parejos
    traza(s('raya'), suave(tramo(t, 1.0, 1.24)))
    pon(s('ok'), { x: 500, y: 58 - 4 * salto(tramo(t, 1.16, 1.5)) })
    traza(s('okt'), suave(tramo(t, 1.14, 1.34)))
    // los sobres, y a cada uno le cae lo suyo
    SOBRES.forEach(([x], i) => {
      const nace = rebota(tramo(t, 0.86 + i * 0.09, 1.12 + i * 0.09))
      const cae = acelera(tramo(t, 1.4 + i * 0.16, 1.62 + i * 0.16))
      const pega = golpe(t, 1.62 + i * 0.16, 0.24)
      pon(s('so' + i), { x, y: 166 + 1.6 * pega, sx: nace * (1 + 0.07 * pega), sy: nace * (1 - 0.08 * pega), o: nace > 0 ? 1 : 0 })
      pon(s('mo' + i), { x, y: mezcla(118, 158, cae), r: 260 * cae, o: t > 1.38 + i * 0.16 && cae < 1 ? 1 : 0 })
    })
    const canta = entre(t, 1.1, 1.25, 2.1, 2.3)
    const a = busto(q, k + 'a', { x: 404, y: 157 - 2 * Math.abs(Math.sin(t * 7)) * canta, r: 3 * Math.sin(t * 7) * canta }, {
      ...vive(t, 1),
      ...cara({ g: 1, s: 0.3 * campana(t, 1.05, 0.15), abre: 0.3 * canta }),
      mira: t < 1.36 ? [3.8, -0.4] : t < 2.2 ? [2.6, 3.4] : [0, 0],
      gira: 4 * Math.sin(t * 7) * canta,
      feliz: t > 2.6 || (t > 1.14 && t < 1.4) ? 1 : 0,
    }, true)
    const m = ruta(t, [[0, [428, 130]], [0.14, [446, 104]], [A, [458, 100]], [0.42, [440, 122]], [B, [500, 100]], [0.9, [428, 130]]])
    mano(q, k + 'd', a, 1, m, PUNO, 1, JUSTO)
    mano(q, k + 'i', a, -1, [381, 130], PUNO, -1, JUSTO)
    ensena(q, k + 'ze', a, -1, t, 2.3, [377, 122, 0.5], [365, 92, 1.4], { desde: 1.9, largo: JUSTO, suple: k + 'i' })
  },
}

/** 5 · Sin tarjeta: el aviso le llega a ella, su café la está esperando y el sello se lo gana el pato. */
const sellos = {
  foco: [204, 291, 222],
  celu: [136, 256, 26.6, 47.6],
  quita: ['bo', 'es', 'w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'v0', 'v1', 'v2', 'cr', 'pu', 'ta', 'aia', 'aim'],
  svg: (k) =>
    conNombre(k + 'va', 'Sofi') +
    corazon(k + 'co') +
    G(k + 'ed', T(estrella(5.4), { cls: 'azul', amp: 0.1 })) +
    destello(k + 'tq', 11, 19, 9) +
    ondas(k + 'on') +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const PAM = 1.72
    const x = 170
    const suena = tramo(t, 0.05, 0.12) * (1 - tramo(t, 0.5, 0.6))
    const sorbe = entre(t, 1.12, 1.3, 1.56, 1.74)
    const rie = tramo(t, PAM + 0.05, PAM + 0.15) * (1 - tramo(t, 2.25, 2.4))
    const a = dePie(q, k + 'a', { x, sube: 3 * salto(tramo(t, 0.3, 0.55)) + 2.4 * Math.abs(Math.sin(t * 11)) * rie, r: -4 * sorbe }, {
      ...vive(t, 1),
      ...cara({ g: 1, s: 0.5 * campana(t, 0.2, 0.14), abre: 0.5 * rie + 0.2 * campana(t, 0.45, 0.15) }),
      mira: t < 0.5 ? [-3, 3] : t < 1.1 ? [3.8, 1.6] : t < 2.3 ? [3.6, 1] : [0, 0],
      gira: -5 * sorbe,
      feliz: (sorbe > 0.7 ? 1 : 0) || rie > 0.5 || t > 2.6 ? 1 : 0,
    })
    // el café llega solo hasta la orilla
    const vx = ruta(t, [[0.45, 268], [0.92, 216, frena]])
    const toma = suave(tramo(t, 0.98, 1.14))
    const vaso = [mezcla(vx, x + 11, sorbe), mezcla(316, a.y - 34, sorbe)]
    pon(s('va'), { x: vaso[0], y: vaso[1], r: -40 * sorbe, sx: 0.96 * rebota(tramo(t, 0.4, 0.62)), o: t > 0.4 ? 1 : 0 })
    pon(s('co'), { x: vx, y: 280 - 12 * frena(tramo(t, 0.9, 1.3)), sx: rebota(tramo(t, 0.86, 1.08)) * (1 - tramo(t, 1.2, 1.4)), o: t > 0.86 && t < 1.4 ? 1 : 0 })
    mano(q, k + 'ad', a, 1, [mezcla(x + 20, vaso[0] - 2, toma), mezcla(a.y - 4, vaso[1] - 11, toma)], PUNO, 1, JUSTO)
    // la barista se quedó con el sello en la mano: ve al pato
    const alza = suave(tramo(t, 1.02, 1.24))
    const pega = acelera(tramo(t, 1.56, PAM))
    const vuelve = suave(tramo(t, PAM + 0.14, PAM + 0.42))
    const b = busto(q, k + 'b', { x: 288 - 5 * pega * (1 - vuelve), y: 331 - 2 * Math.abs(Math.sin(t * 11)) * rie, r: -5 * pega * (1 - vuelve) }, {
      ...vive(t, 0),
      ...cara({ g: 0.9, s: 0.35 * campana(t, 1.35, 0.14), abre: 0.6 * rie }),
      mira: t < 0.95 ? [-3.6, 0.4] : t < 1.3 ? [-1.6, -1.4] : [-2.4, 3.2],
      gira: -3 * entre(t, 1.25, 1.4, 1.6, 1.7),
      feliz: rie > 0.5 ? 1 : 0,
    }, true)
    const aplasta = golpe(t, PAM, 0.26)
    pon(s('pa'), { x: PATO, y: 316, sx: 1 + 0.22 * aplasta, sy: 1 - 0.3 * aplasta, o: 1 })
    const sx = mezcla(mezcla(281, 270, alza), mezcla(PATO + 4, 281, vuelve), pega)
    const sy = mezcla(mezcla(316, 280, alza), mezcla(296, 316, vuelve), pega) - 14 * salto(vuelve)
    pon(s('se'), { x: sx, y: sy, r: 0, sx: 1.1 })
    mano(q, k + 'bs', b, -1, [sx, sy - 14], PUNO, -1, JUSTO)
    mano(q, k + 'bd', b, 1, [305, 312], PUNO, 1, JUSTO)
    pon(s('ed'), { x: PATO + 3.6, y: 316 - 19.4 * (1 - 0.3 * aplasta), sx: 1.05 + 0.3 * aplasta, o: t > PAM + 0.1 ? 1 : 0 })
    pon(s('tq'), { x: PATO + 4, y: 294, sx: 0.8 + 0.5 * tramo(t, PAM, PAM + 0.22), o: golpe(t, PAM, 0.32) })
    for (const j of [0, 1, 2]) {
      const c = tramo(t, 0.06 + j * 0.09, 0.44 + j * 0.09)
      pon(s('on' + j), { x: x - 24, y: a.y - 24, r: -110, sx: 0.8 + 0.5 * c, o: salto(c) })
    }
    ensena(q, k + 'ze', a, -1, t, 2.3, [x - 21 + 1.2 * Math.sin(t * 70) * suena, a.y - 13, 0.55], [136, 256, 1.4], { desde: -1, largo: JUSTO })
  },
}

/** 6 · La mesa se aparta por hora: suena, brinca, les deja el lugar y se sientan los que siguen. */
const altillo = {
  foco: [150, 100, 240],
  celu: [246, 92, 26.6, 47.6],
  quita: ['al', 'go', 'cu', 'la', 'pl', 'd0', 'd1', 'd2', 'z0', 'z1', 'z2'],
  svg: (k) =>
    G(k + 'le', T(P.poli([[-17, 0], [17, 0], [14.6, -17], [-14.6, -17]], true), { cls: 'ln papel', amp: 0.15 }) + `<text class="lo-rotulo" y="-4.6" style="font-size:11px">4–6</text><text class="lo-rotulo" y="-4.6" style="font-size:11px;display:none">6–8</text>`) +
    ondas(k + 'on') +
    alguien(k + 'j', deCalle(audifonos)) +
    G(k + 'lp', T(P.rect(-15, -10, 30, 20, 2), { cls: 'ln tapa', amp: 0.15 }) + T(P.circ(0, 0, 2.6, 8), { cls: 'ln fino', amp: 0.08 })) +
    brazo(k + 'ji') +
    brazo(k + 'jd') +
    corazon(k + 'cz', 0.8) +
    aparato(k + 'ze'),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const [X, Y] = VIVE
    sala.sol = 0.34 + 0.02 * t
    const SALTA = 0.8 // de aquí en adelante ya es el de cuerpo completo
    const LLEGA = 1.2
    // suena su hora, junto al letrero
    for (const j of [0, 1, 2]) {
      const c = tramo(t, 0.12 + j * 0.09, 0.5 + j * 0.09)
      pon(s('on' + j), { x: X - 50, y: Y - 22, r: -90, sx: 0.9 + 0.5 * c, o: salto(c) })
    }
    const cambia = tramo(t, 1.56, 1.8)
    pon(s('le'), { x: X - 50, y: Y, sx: Math.max(0.05, Math.abs(1 - 2 * cambia)) * (1 + 0.08 * golpe(t, 0.12, 0.4)), sy: 1, r: 4 * Math.sin(t * 40) * golpe(t, 0.12, 0.4) })
    const [cuatro, seis] = s('le')._textos || (s('le')._textos = [...s('le').querySelectorAll('text')])
    if (cuatro._ya !== cambia > 0.5) {
      cuatro._ya = cambia > 0.5
      cuatro.style.display = cambia > 0.5 ? 'none' : ''
      seis.style.display = cambia > 0.5 ? '' : 'none'
    }
    // cierra la compu y brinca por encima de la mesa
    const sale = t >= SALTA
    const sube = acelera(tramo(t, 0.7, SALTA))
    const cierra = suave(tramo(t, 0.42, 0.6))
    pon(s('co'), { x: X + 1, y: Y, sy: Math.max(0.12, 1 - cierra), sx: 1, o: sale ? 0 : 1 })
    if (!sale) {
      const a = busto(q, k + 'a', { x: X, y: mezcla(163, 140.6, sube) + 2 * campana(t, 0.66, 0.06) }, { ...vive(t, 0), ...cara({ g: 0.9, s: 0.5 * campana(t, 0.3, 0.12), abre: 0.4 * sube }), mira: t < 0.4 ? [-3.6, 2] : [2, 1.6], feliz: 0 }, true)
      mano(q, k + 'ad', a, 1, [X + 17, Y - 4 - 8 * (1 - cierra)], PUNO, 1, JUSTO)
      mano(q, k + 'ai', a, -1, [X - 17, Y - 4 - 8 * (1 - cierra)], PUNO, -1, JUSTO)
    } else {
      ve(s('aW'), 0)
      verBrazo(q, k + 'ad', 0)
      verBrazo(q, k + 'ai', 0)
    }
    const v = tramo(t, SALTA, LLEGA)
    const cae = golpe(t, LLEGA, 0.24)
    const invita = entre(t, 1.26, 1.42, 1.9, 2.1)
    const j = dePie(q, k + 'j', { x: mezcla(X, 208, v), piso: 186, sube: 46 * salto(v), r: 10 * salto(v) - 5 * invita, f: 1.2 + 2 * v, a: 0.9 * salto(v), o: sale ? 1 : 0 }, {
      ...vive(t, 0),
      ...cara({ g: 1, abre: 0.6 * salto(v) + 0.25 * invita }),
      mira: v < 1 ? [3.6, 1] : invita > 0.3 ? [-3.6, 0.6] : [0, 0],
      gira: -5 * invita,
      dy: 5 * cae,
      feliz: t > 2.6 ? 1 : 0,
    })
    const bajo = [j.x - 21, j.y - 12]
    pon(s('lp'), { x: bajo[0] + 3, y: bajo[1], r: -72 + 14 * salto(v), sx: 0.95, o: sale ? 1 : 0 })
    mano(q, k + 'ji', j, -1, [bajo[0] - 1, bajo[1] + 8], PUNO, -1, JUSTO)
    mano(q, k + 'jd', j, 1, [j.x + mezcla(20, 22, salto(v)), j.y - 4 - 34 * salto(v)], PUNO, 1, JUSTO)
    if (!sale) (verBrazo(q, k + 'ji', 0), verBrazo(q, k + 'jd', 0))
    // los que siguen pasan por atrás de la mesa y se sientan
    ;[['b', 209, X - 12, 1.0], ['c', 246, X + 38, 1.12]].forEach(([n, de, a, t0], i) => {
      const p = tramo(t, t0, t0 + 0.72)
      const sienta = suave(tramo(t, t0 + 0.72, t0 + 0.94))
      dePie(q, k + n, { x: mezcla(de, a, suave(p)), piso: 186 + 21 * sienta - 3 * salto(sienta), s: 0.4, r: -4 * salto(p), f: -t * 16, a: 0.8 * salto(p) }, {
        ...vive(t, i + 1),
        ...cara({ g: 0.4 + 0.6 * p, s: 0.5 * campana(t, 0.95, 0.15), abre: 0.3 * campana(t, 2.1, 0.2) }),
        mira: p > 0 && p < 1 ? [-3.6, 0.6] : p === 1 ? [i ? -3 : 3, 0.6] : [-3.6, 0],
        gira: 0,
        feliz: t > 2.2 ? 1 : 0,
      })
    })
    // y su café ya venía apartado
    pon(s('ta'), { x: X + 14, y: Y, sx: 0.95 * rebota(tramo(t, 1.9, 2.15)) + 0.72 * (1 - tramo(t, 1.5, 1.6)), o: t < 1.55 || t > 1.9 ? 1 : 0 })
    pon(s('cz'), { x: X + 13, y: Y - 17 - 9 * frena(tramo(t, 2.1, 2.5)) - Math.sin(t * 4), sx: rebota(tramo(t, 2.08, 2.34)), o: t > 2.08 ? 1 : 0 })
    ensena(q, k + 'ze', j, 1, t, 2.3, [229, 128, 0.55], [246, 92, 1.4], { desde: 1.98, largo: JUSTO, suple: k + 'jd' })
  },
}

export const RESUELTAS = {
  'fila-de-la-manana': fila,
  'cada-barista-distinto': distinto,
  'se-acaba-la-leche': leche,
  'cierre-no-cuadra': cierre,
  'tarjetas-de-sellos': sellos,
  'mesa-toda-la-tarde': altillo,
}
for (const r of Object.values(RESUELTAS)) r.fin ??= 3.2
