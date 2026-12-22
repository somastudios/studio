import Trazo from '../core/trazo-vivo.js'
import { act, alguien, aparato, bola, brazo, busto, caja, calvo, cara, deCalle, dePie, destello, dobla, dueno, duermeZ, enFila, ensena, entre, joven, JUSTO, L, lim, mano, palomita, celular, presenta, PUNO, raya, ruta, SENALA, tiembla, tubo, verBrazo, vive, zeta as zz } from './local-piezas.js'
import { chinos, coletas, godin, jefa } from './local-gente.js'

// Las escenas que le pasan igual a varios giros: la fila que no avanza y la caja que no cuadra.
// Cada quien pone a su gente; lo demás es lo mismo. Aquí mismo está cómo quedan ya resueltas.

const { P, D, T, G, tope, tramo, mezcla, suave, frena, acelera, rebota, salto, golpe, campana, pon, traza, ve, forma } = Trazo
const S = 0.4

/** La fila · El bostezo recorre la fila; uno se asoma y se arrepiente, y al de la oficina ya se le hizo tarde. */
export const FORMADOS = [[182, jefa], [143, chinos], [104, calvo]]
const PRISA = 62 // dónde se forma el de la oficina
export const ATIENDE = 238 // y dónde está la que atiende
/** `cuarto` es dónde se forman y `atiende`, quien no se da abasto. */
export const haceFila = (cuarto = 'mostrador', atiende = coletas, formados = FORMADOS) => ({
  cuartos: [cuarto],
  foco: [130, 291, 250],
  dur: 8.4,
  cartel: 4.05,
  nudo: [120, 350],
  amarre: [210, 348],
  lazo: [92, 8.5],
  ata: [122, 344],
  svg: (k) =>
    alguien(k + 'q', atiende) +
    brazo(k + 'qi') +
    brazo(k + 'qd') +
    alguien(k + 'n', deCalle(joven), S) +
    brazo(k + 'nb', 0.38) +
    formados.map(([, c], i) => alguien(k + 'a' + i, enFila(c), S)).join('') +
    [0, 1, 2].map((i) => zz(k + 'z' + i)).join('') +
    brazo(k + 'gi', 0.38) +
    alguien(k + 'g', deCalle(godin), S) +
    brazo(k + 'gd', 0.38) +
    G(k + 're', T(P.circ(0, 0, 4, 9), { cls: 'ln fino papel', amp: 0.1 })) +
    [0, 1, 2].map((i) => bola(k + 'p' + i, 4.4)).join(''),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const EN = [0.9, 1.4, 1.9, 2.4]
    const bosteza = (i) => entre(t, EN[i], EN[i] + 0.28, EN[i] + 0.52, EN[i] + 0.78)
    const seVa = entre(t, 5.95, 6.1, 7.1, 7.5)
    FORMADOS.forEach(([x], i) => {
      const b = bosteza(i)
      const sueno = (1 - b) * (1 - seVa) * (0.5 + 0.5 * Math.sin(t * 1.5 + i * 2.1))
      dePie(q, k + 'a' + i, { x, s: S, r: 1.6 * Math.sin(t * 1.5 + i * 2.1) - 4 * b, sube: 2.4 * b }, {
        ...vive(t, i, mezcla(0.42, 1.1, seVa) * (1 - 0.85 * b)),
        ...cara({ e: 0.4 * (1 - b), s: 0.4 * seVa, p: 0.3 * b, abre: 1.05 * b }),
        gira: -9 * b + 7 * sueno,
        dy: 4 * sueno - 4 * b,
        mira: seVa > 0.5 ? [-4, 0.4] : [2.6, 1.6],
      })
    })
    duermeZ(q, k + 'z', t, FORMADOS[2][0] + 9, 268, entre(t, 3.1, 3.5, 5.8, 6))
    // la única que atiende no se da abasto
    const w = t * 11
    const c = busto(q, k + 'q', { x: ATIENDE + 4 * Math.sin(t * 2.6), y: 331 - 2 * Math.abs(Math.sin(w)), r: 3 * Math.sin(t * 2.6) }, { ...vive(t, 6, 1.1), ...cara({ p: 0.6, s: 0.4 }), mira: t % 2 < 1.3 ? [1.6 * Math.sin(w), 3] : [-4, 0], gota: 1 }, true)
    mano(q, k + 'qi', c, -1, [c.x - 23, 311 - 8 * Math.max(0, Math.sin(w))], PUNO, -1, JUSTO)
    mano(q, k + 'qd', c, 1, [c.x + 23, 311 - 8 * Math.max(0, -Math.sin(w))], PUNO, 1, JUSTO)
    // el que se asoma, ve la fila y se va de reversa
    const nx = ruta(t, [[3.35, -34], [3.75, 24, rebota], [4.3, 24], [5.15, -40, acelera]])
    const reversa = tramo(t, 4.3, 4.4)
    const cuenta = tramo(t, 3.7, 3.8) * (1 - reversa)
    const n = dePie(q, k + 'n', { x: nx, s: S, r: 9 * cuenta - 7 * reversa, f: -t * 13, a: 0.8 * reversa + 0.8 * (1 - tramo(t, 3.6, 3.75)), o: t > 3.3 && t < 5.2 ? 1 : 0 }, { ...vive(t, 5, 1 + 0.3 * cuenta), ...cara({ s: cuenta, e: 0.2, abre: 0.25 * reversa }), mira: [4, reversa ? -2 : 0], gira: 3 * Math.sin(t * 16) * cuenta })
    mano(q, k + 'nb', n, 1, [mezcla(nx + 20, nx + 27, cuenta), mezcla(n.y - 4, n.y - 34 + 3 * Math.sin(t * 16), cuenta)], cuenta > 0.4 ? { ...SENALA, r: 20 } : PUNO, 1)
    if (t < 3.3 || t > 5.2) verBrazo(q, k + 'nb', 0)
    // el de la oficina: llega corriendo, ve el reloj, brinca para ver qué pasa adelante, y se va
    const gx = ruta(t, [[0, -36], [0.6, PRISA, frena], [6, PRISA], [6.12, PRISA + 6], [6.75, -46, acelera]])
    const corre = (1 - tramo(t, 0.42, 0.6)) + tramo(t, 6.1, 6.16)
    const da = t > 6.05 ? -1 : 1
    const b = bosteza(3)
    const ve1 = Math.max(entre(t, 3.25, 3.45, 4.05, 4.25), entre(t, 5.05, 5.2, 5.9, 6))
    const puntas = entre(t, 4.4, 4.5, 4.95, 5.05)
    const nervio = tramo(t, 5.2, 5.3) * (1 - tramo(t, 6, 6.05))
    const g = dePie(q, k + 'g', { x: gx, s: S, lado: 1, r: 9 * corre * da - 4 * b - 7 * golpe(t, 0.6, 0.3), f: t * 21, a: Math.max(corre, 0.22 * nervio), sube: 3 * corre * Math.abs(Math.sin(t * 21)) + 6 * puntas + 2.4 * nervio * Math.abs(Math.sin(t * 25)) + 2.4 * b }, {
      ...vive(t, 3, 1 + 0.25 * nervio - 0.85 * b),
      ...cara({ e: 0.3 + 0.4 * ve1, p: 0.5 * nervio, s: 0.7 * nervio, abre: 1.1 * b + 0.3 * nervio }),
      gira: -9 * b + 6 * ve1,
      dy: 3 * ve1 - 4 * b,
      mira: ve1 > 0.4 ? [2.6, 3.6] : corre > 0.3 ? [4 * da, 0] : [3.4, -0.4],
      gota: tramo(t, 3.4, 5.9),
      pelo: 0.6 * corre,
    })
    const sacude = tiembla(t, 5.3, 5.95, 7)
    const muneca = [mezcla(gx + 20, gx + 4 + 2 * sacude, ve1), mezcla(g.y - 3, g.y - 23 + 2 * sacude, ve1)]
    const zancada = 13 * Math.sin(t * 21) * corre
    const m = mano(q, k + 'gd', g, 1, [muneca[0] + zancada, muneca[1] - 8 * corre], PUNO, 1)
    pon(s('re'), { x: m[0] + 5 - 1.4 * ve1, y: m[1] + 2.4, sx: 1 + 0.35 * ve1 })
    mano(q, k + 'gi', g, -1, [gx - 20 - zancada, g.y - 3 - 8 * corre], PUNO, -1)
    for (const i of [0, 1, 2]) {
      const p = tramo(t, 6.2 + i * 0.1, 6.75 + i * 0.1)
      pon(s('p' + i), { x: 58 - i * 18 - 8 * p, y: 374 - 9 * p, sx: 0.4 + 0.9 * p, o: salto(p) })
    }
  },
})

/** La fila, ya resuelta: pidió desde el coche, pasa junto a los demás y lo suyo ya está ahí con su nombre (`suyo(n)`). */
export const sinFila = (suyo) => ({
  foco: [168, 291, 238],
  celu: [157, 252, 26.6, 47.6],
  quita: ['nW', 'nba', 'nbm', 'z0', 'z1', 'z2', 'p0', 'p1', 'p2', 're', 'gia', 'gim'],
  svg: (k) => suyo(k + 'va') + palomita(k + 'ok', 0.8) + destello(k + 'tq', 17, 25, 10, 'ln fino ln-azul') + aparato(k + 'ze'),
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
})

const MONEDAS = 7
/** La caja no cuadra al cerrar: cuenta, le falta una, vuelve a contar… y la que falta se va rodando. */
export const noCuadra = (cuerpo = dueno) => ({
  ata: [474, 138],
  cuartos: ['oficina'],
  foco: [478, 104, 200],
  dur: 8,
  cartel: 3.4,
  nudo: [474, 150],
  amarre: [383, 150],
  lazo: [92, 8],
  svg: (k) =>
    alguien(k + 'a', cuerpo) +
    brazo(k + 'd') +
    // el escritorio
    caja(388, 139, 172, 7.5, 1.5) +
    caja(440, 146.5, 68, 28, 1) +
    caja(396, 146.5, 44, 39.5, 1.5) +
    caja(508, 146.5, 44, 39.5, 1.5) +
    raya([L(396, 166, 440, 166), L(508, 166, 552, 166), L(414, 156, 422, 156, 2), L(414, 176, 422, 176, 2), L(526, 156, 534, 156, 2), L(526, 176, 534, 176, 2)], 'ln fino tenue') +
    // la sumadora y su tira
    T(D(Array.from({ length: 24 }, (_, i) => [540, 120 - i])), { cls: 'ln papel', amp: 0.3, n: k + 'ti' }) +
    G(k + 'su', T(P.poli([[-16, 0], [16, 0], [13, -17], [-13, -17]], true), { cls: 'ln tapa', amp: 0.2 }) + raya([0, 1].flatMap((i) => [0, 1, 2, 3].map((j) => L(-8.6 + j * 5.2, -11 + i * 5, -6.6 + j * 5.2, -11 + i * 5, 2))), 'ln fino', 0.08)) +
    // las dos pilas: lo vendido y lo que hay
    raya([L(410, 138, 436, 138, 3), L(490, 138, 516, 138, 3)], 'ln') +
    Array.from({ length: MONEDAS * 2 - 1 }, (_, i) => G(k + 'm' + i, T(P.elipse(0, 0, 10.5, 3.1, 12), { cls: 'ln tapa', amp: 0.12 }))).join('') +
    G(k + 'fa', T(P.elipse(0, 0, 11.5, 3.6, 12), { cls: 'ln ln-rojo punteada', amp: 0.1 })) +
    G(k + 'ex', T(L(0, -9, 0, 0, 3), { cls: 'ln ln-rojo', amp: 0.15 }) + '<circle class="rojo" cx="0" cy="5" r="1.5"/>') +
    destello(k + 'pu', 16, 25, 9) +
    G(k + 'ro', T([P.circ(0, 0, 6.4, 10), P.circ(0, 0, 3.4, 8)], { cls: 'ln tapa', amp: 0.12 })),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const fin = suave(tramo(t, 7.35, 7.85))
    const PILA = [423, 503] // dónde va cada una
    const y0 = 136
    const golpeMesa = 5.35
    // cuenta dos veces, la segunda más rápido: toca cada moneda y la moneda brinca
    const cuenta1 = tramo(t, 0.35, 1.85) * (MONEDAS - 1)
    const cuenta2 = tramo(t, 2.75, 3.6) * (MONEDAS - 1)
    const va = t < 2.3 ? cuenta1 : cuenta2
    const contando = (t > 0.35 && t < 1.9) || (t > 2.75 && t < 3.65)
    const tumba = tramo(t, golpeMesa, golpeMesa + 0.5)
    for (let i = 0; i < MONEDAS * 2 - 1; i++) {
      const pila = i < MONEDAS ? 0 : 1
      const n = pila ? i - MONEDAS : i
      const toque = contando ? campana(va, n, 0.55) : 0
      const brinca = golpe(t, golpeMesa, 0.42) * Math.abs(Math.sin((t - golpeMesa) * 11)) * (3 + n * 2.6)
      const ladea = tumba * (1 - fin) * Math.sin(n * 2.3 + pila) * (2 + n * 0.9)
      pon(s('m' + i), { x: PILA[pila] + 0.8 * Math.sin(n * 2.1) + ladea + (pila ? 2.6 : -2.6) * toque, y: y0 - n * 4.9 - 1.6 * toque - brinca, r: ladea * 1.3 })
    }
    // falta una: el hueco en rojo
    const falta = (suave(tramo(t, 1.85, 2.0)) - suave(tramo(t, 2.6, 2.75)) + suave(tramo(t, 3.6, 3.7))) * (1 - suave(tramo(t, golpeMesa, golpeMesa + 0.1)))
    const late = 1 + 0.1 * Math.sin(t * 14)
    pon(s('fa'), { x: 503, y: y0 - (MONEDAS - 1) * 4.9, sx: rebota(tope(falta)) * late, sy: rebota(tope(falta)) * late, o: tope(falta) })
    pon(s('ex'), { x: 503, y: y0 - (MONEDAS - 1) * 4.9 - 14 - 2 * Math.abs(Math.sin(t * 7)), sx: rebota(tope(falta)), o: tope(falta) })
    // la sumadora escupe tira y tira
    const tecla = (t > 1.95 && t < 2.6) || (t > 3.7 && t < 5.1)
    const largo = 9 + 26 * tramo(t, 1.95, 2.6) + 98 * tramo(t, 3.7, 5.1)
    const queda = largo * (1 - fin) + 9 * fin
    pon(s('su'), { x: 541, y: 139 - (tecla ? 1.2 * Math.abs(Math.sin(t * 38)) : 0), sx: 1, sy: tecla ? 1 - 0.05 * Math.abs(Math.sin(t * 38)) : 1 })
    // la tira sube, se enrosca hacia afuera y cae por la orilla del escritorio hasta el piso
    const enTira = (p) => {
      if (p < 16) return [541, 122 - p]
      const g = (p - 16) / 13
      if (g < Math.PI * 0.9) return [554 - 13 * Math.cos(g), 106 - 13 * Math.sin(g)]
      const cae = p - 16 - 13 * Math.PI * 0.9
      return [566.4 + 2.4 * Math.sin(cae * 0.1 + t * 1.6), 102 + cae]
    }
    forma(s('ti'), tubo(Array.from({ length: 12 }, (_, i) => enTira((i / 11) * Math.min(queda, 134))), 11))
    // él
    const mareo = suave(tramo(t, 3.7, 5.1))
    const cabezazo = acelera(tramo(t, golpeMesa - 0.22, golpeMesa)) * (1 - suave(tramo(t, 6.15, 6.45)))
    const busca = suave(tramo(t, 6.2, 6.4)) * (1 - fin)
    const rueda = tramo(t, 6.0, 7.5)
    const rx = mezcla(452, 604, frena(rueda) * 0.4 + rueda * 0.6)
    pon(s('aW'), { x: 463, y: 158 + 2 * cabezazo, r: 0.8 * Math.sin(t * 1.9) })
    act(q, k + 'a', {
      gira: 3 * Math.sin(t * 2) + 6 * tope(falta) + 2 * cabezazo,
      dy: 27 * cabezazo + 2 * mareo,
      sy: 1 - 0.06 * golpe(t, golpeMesa, 0.2),
      mira: contando ? [3.4 * Math.sin(va * 3.14) * 0.4 + 1.4, 3.2 - va * 0.45] : busca ? [lim((rx - 463) / 34) * 4.4, 1.2] : [3 * tope(falta), 1.4 * tope(falta)],
      abre: (1 + 0.4 * golpe(t, 1.9, 0.6) + 0.35 * golpe(t, 3.62, 0.5) - 0.45 * mareo * (1 - busca) + 0.25 * busca) * (1 - 0.95 * cabezazo) * (1 - 0.9 * campana(t, 2.45, 0.08)),
      cejas: [-4 * golpe(t, 1.9, 0.6) + 3 * mareo * (1 - busca) - 4 * busca, 8 * mareo * (1 - busca), -4 * golpe(t, 1.9, 0.6) + 3 * mareo * (1 - busca) - 4 * busca, -8 * mareo * (1 - busca)],
      boca: [0, contando ? 0.1 : -0.5 * tope(falta) - 0.3 * mareo, contando ? 0.22 * Math.abs(Math.sin(va * 3.14)) : 0.3 * golpe(t, 1.9, 0.5) + 0.25 * busca],
      brazo: 0,
      mano: [0, 30 * cabezazo, 0],
      gota: mareo > 0.2 && cabezazo < 0.2 && !busca ? (t * 1.1) % 1 : -1,
      resp: 0.012 * Math.sin(t * 2.2),
    })
    // el dedo que cuenta
    const cuentaYa = suave(tramo(t, 0.1, 0.35)) * (1 - suave(tramo(t, 1.9, 2.1))) + suave(tramo(t, 2.5, 2.75)) * (1 - suave(tramo(t, 3.65, 3.85)))
    dobla(q, k + 'd', [444, 141], [mezcla(446, 441, cuentaYa), mezcla(152, y0 - va * 4.9 + 5 - 1.5 * Math.abs(Math.sin(va * 3.14)), cuentaYa)], 1, 14, 7.6, { ...SENALA, r: -74 })
    verBrazo(q, k + 'd', tramo(cuentaYa, 0.05, 0.3))
    pon(s('pu'), { x: 463, y: 134, sx: 1.2, sy: 0.7, o: golpe(t, golpeMesa, 0.3) })
    // ahí va la que faltaba
    const y = rx < 562 ? 131 : 131 + 49 * acelera(tramo(rx, 562, 590))
    pon(s('ro'), { x: rx, y: y - 7 * Math.abs(Math.sin(rueda * 9)) * (1 - rueda), r: rx * 9, o: rueda > 0 && rueda < 1 ? 1 : 0 })
  },
})

/** Ya cuadró · Regresa la moneda que faltaba, las dos pilas quedan iguales y él se estira en la silla. */
export const cuadra = {
  celu: [424, 92, 26.6, 47.6],
  quita: ['fa', 'ex', 'pu'],
  fin: 3.2,
  svg: (k) => G(k + 'mx', T(P.elipse(0, 0, 10.5, 3.1, 12), { cls: 'ln tapa', amp: 0.12 })) + raya([L(410, 101, 436, 101, 3), L(490, 101, 516, 101, 3)], 'ln ln-azul pareja', 0.1) + palomita(k + 'ok') + destello(k + 'tq', 13, 20, 9, 'ln fino') + celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    const y0 = 136
    // regresa rodando y brinca hasta arriba de su pila
    const rueda = suave(tramo(t, 0.05, 0.72))
    const brinca = tramo(t, 0.72, 0.96)
    const rx = mezcla(mezcla(606, 524, rueda), 503, brinca)
    pon(s('ro'), { x: rx, y: mezcla(mezcla(174, 131, tramo(rueda, 0.05, 0.42)), y0 - 6 * 4.9, brinca) - 30 * salto(brinca), r: -rx * 9, o: t < 0.95 ? 1 : 0 })
    const cae = golpe(t, 0.95, 0.3)
    pon(s('mx'), { x: 503, y: y0 - 6 * 4.9 - 3 * salto(tramo(t, 0.95, 1.15)), sx: 1 + 0.2 * cae, sy: 1 - 0.2 * cae, o: t >= 0.95 ? 1 : 0 })
    for (let i = 0; i < 13; i++) {
      const pila = i < 7 ? 0 : 1
      const n = pila ? i - 7 : i
      pon(s('m' + i), { x: [423, 503][pila] + 0.8 * Math.sin(n * 2.1) * (1 - tramo(t, 0, 0.4)), y: y0 - n * 4.9 + 1.2 * cae, sx: 1 + 0.05 * cae })
    }
    pon(s('tq'), { x: 503, y: y0 - 31, sx: 0.9 + 0.5 * tramo(t, 0.95, 1.2), o: cae })
    pon(s('ok'), { x: 463, y: 70 - 4 * salto(tramo(t, 1.05, 1.4)), sx: 1.25 })
    traza(s('okt'), suave(tramo(t, 1.05, 1.32)))
    ve(s('ok'), 1 - tramo(t, 2.2, 2.35))
    // la tira se guarda sola
    const queda = mezcla(110, 9, suave(tramo(t, 0, 0.6)))
    pon(s('su'), { x: 541, y: 139 })
    forma(s('ti'), [...Array(12)].map((_, i) => [535.5, 122 - (Math.min(16, queda) * i) / 11]).concat([...Array(12)].map((_, i) => [546.5, 122 - (Math.min(16, queda) * (11 - i)) / 11])))
    // él: no lo cree, sonríe y se estira
    const descansa = suave(tramo(t, 1.35, 1.7))
    pon(s('aW'), { x: 463 + 4 * descansa, y: 158 - 2 * descansa, r: 3 * descansa })
    act(q, k + 'a', { gira: 6 * descansa + 2 * Math.sin(t * 3) * descansa, mira: t < 1 ? [Math.max(-4, Math.min(4, (rx - 463) / 12)), 0.6 + 1.2 * (1 - rueda)] : t < 2.2 ? [2, -2] : [0, 0], abre: 1 + 0.4 * golpe(t, 0.95, 0.5), cejas: [-4 * tramo(t, 0.1, 0.3), 0, -4 * tramo(t, 0.1, 0.3), 0], boca: [0, 0.2 + 0.7 * tramo(t, 0.9, 1.1), 0.3 * golpe(t, 0.95, 0.4)], feliz: t > 1.4 ? 1 : 0, brazo: 0.3 * descansa, va: descansa })
    const [px, py, p] = presenta(q, k + 'ph', t, 2.3, [438, 130, 0.5], [424, 92, 1.4], -6)
    ve(s('ph'), tramo(t, 2.2, 2.3))
    dobla(q, k + 'd', [446, 140], [px + 2, py + mezcla(8, 21, p)], -1, 18)
    verBrazo(q, k + 'd', tramo(t, 2.2, 2.35))
  },
}
