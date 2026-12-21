import Trazo from '../core/trazo-vivo.js'
import { act, brazo, camina, celular, destello, dobla, hombro, L, manco, ondas, palomita, PALMA, PIE, ponCelular, ponServido, PUNO, raya, sala, SENALA, servido, VA, verBrazo } from './local-piezas.js'

// Las mismas escenas de `local-comida.js`, ya resueltas. Es la misma gente, en el mismo cuarto:
// el punto suelta el hilo y ahora todo corre bien. Duran unos tres segundos, enseñan la solución
// que se propone para ese problema y siempre acaban igual: alguien le enseña el celular (o la
// pantalla) a la cámara, y la cámara entra a él. Ahí empieza la demostración de verdad.
//
// Cada una es { celu: [x, y, ancho, alto], quita, fin, foco?, svg(k), paso(q, t, k) }. `svg` son las
// cosas que se agregan (viven dormidas mientras hay problema), `quita` las que solo salían con el
// problema, `foco` hacia dónde se corre la cámara y `celu` dónde queda el celular al final.

const { P, T, G, tramo, mezcla, suave, frena, rebota, salto, golpe, campana, pon, traza, ve, forma } = Trazo

/** El final de todas: el celular pasa de la mano a la cámara, dándose la vuelta. */
function presenta(q, n, t, t0, de, a, r = 0) {
  const p = suave(tramo(t, t0, t0 + 0.42))
  const x = mezcla(de[0], a[0], p)
  const y = mezcla(de[1], a[1], p) - 10 * salto(p) + (p === 1 ? 0.8 * Math.sin(t * 2.4) : 0)
  ponCelular(q, n, { x, y, s: mezcla(de[2], a[2], rebota(tramo(t, t0, t0 + 0.55))), r: mezcla(r, 0, p) + 5 * salto(p), cara: tramo(t, t0 + 0.08, t0 + 0.34) })
  return [x, y, p]
}

/** 1 · Levanta la mano, el mesero ya está ahí con el celular, y el plato llega antes de que
 *  termine de hablar. La araña hace sus maletas. */
const servicio = {
  celu: [203, 250, 27.5, 49.3],
  quita: ['t', 'z0', 'z1', 'z2', 'v', 'c'],
  fin: 3.2,
  svg: (k) =>
    ondas(k + 'on') +
    servido(k + 'pl') +
    // la maleta de la araña
    G(k + 'ma', T(P.rect(-4.4, -1, 8.8, 6.4, 1.2), { cls: 'ln tapa', amp: 0.1 }) + raya([P.suave([[-1.8, -1], [-1.6, -3.2], [1.6, -3.2], [1.8, -1]])], 'ln fino', 0.05)) +
    destello(k + 'tq', 4, 9, 7, 'ln fino') +
    celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    sala.lampara = 0
    const llega = rebota(tramo(t, 0.22, 0.6))
    const corre = 1 - tramo(t, 0.45, 0.6)
    const wx = mezcla(340, 172, llega)
    const wy = 376 - PIE * 0.37 - 2 * corre * Math.abs(Math.sin(t * 20))
    const teclea = tramo(t, 0.78, 0.84) * (1 - tramo(t, 1.5, 1.56))
    const tap = Math.max(0, Math.sin((t - 0.78) * 22)) * teclea
    const feliz = t > 2.12 ? 1 : 0
    pon(s('wW'), { x: wx, y: wy, sx: -1, sy: 1, r: -7 * corre, o: 1 })
    camina(q, k + 'w', t * 20, corre)
    act(q, k + 'w', { mira: t < 1.55 ? [-1.4, 2.6 * teclea] : [0, 0], gira: 3 * Math.sin(t * 5) * teclea, cejas: [-2, 0, -2, 0], boca: [0, 0.8, 0.25 * campana(t, 0.72, 0.12)], feliz: t > 2.6 ? 1 : 0 })
    // el pedido: teclea, sale la señal y el plato ya viene
    const [px, py, p] = presenta(q, k + 'ph', t, 2.3, [186, 309, 0.66], [203, 250, 1.45], -8)
    dobla(q, k + 'wd', hombro(wx, wy, 0.37, 0, 1), [px + mezcla(2, 1, p), py + mezcla(9, 21, p)], 1, 16, 7)
    dobla(q, k + 'wi', hombro(wx, wy, 0.37, 0, -1), t < 1.7 ? [176, 312 - 3.4 * tap] : [mezcla(176, 152, suave(tramo(t, 1.7, 2))), 322], -1, 16, 7, t < 1.7 ? { ...SENALA, r: 24 } : PUNO)
    for (const n of ['wi', 'wd']) verBrazo(q, k + n, 1)
    pon(s('tq'), { x: 184, y: 300, sx: 0.8 + 0.4 * tap, o: tap * 0.9 })
    for (const i of [0, 1, 2]) {
      const c = tramo(t, 1.42 + i * 0.09, 1.85 + i * 0.09)
      pon(s('on' + i), { x: 192 + 30 * c, y: 288 - 26 * c, r: -42, sx: 1.2 + 0.7 * c, o: salto(c) })
    }
    const viene = frena(tramo(t, 1.62, 2.02))
    const frenon = golpe(t, 2.0, 0.22)
    ponServido(q, k + 'pl', { x: mezcla(330, 166, viene), y: 339, s: 1.1 + 0.08 * frenon, sy: 1.1 - 0.12 * frenon, abre: rebota(tramo(t, 2.12, 2.4)), t, o: t > 1.62 ? 1 : 0 })
    const pide = suave(tramo(t, 0, 0.22)) * (1 - suave(tramo(t, 0.62, 0.85)))
    const habla = tramo(t, 0.78, 0.86) * (1 - tramo(t, 1.45, 1.55))
    pon(s('aW'), { x: 130, y: 355 - 3 * salto(tramo(t, 2.12, 2.4)), sx: -1, sy: 1 })
    act(q, k + 'a', { gira: -5 * tramo(t, 0.4, 0.7) + 3 * Math.sin(t * 7) * habla + 4 * Math.sin(t * 4) * feliz, mira: [-3.6 * tramo(t, 0.3, 0.6) * (1 - feliz), -1 * (1 - feliz)], cejas: [-3, 0, -3, 0], boca: [0, 0.8, 0.4 * habla * Math.abs(Math.sin(t * 11)) + 0.35 * feliz], brazo: Math.max(pide, 0.42 * feliz), palma: pide, va: feliz, feliz, rubor: feliz })
    pon(s('bW'), { x: 214, y: 355 - 3 * salto(tramo(t, 2.2, 2.48)) })
    act(q, k + 'b', { gira: -4 * tramo(t, 0.5, 0.8) + 4 * Math.sin(t * 4 + 1) * feliz, mira: [-3.4 * tramo(t, 0.4, 0.7) * (1 - feliz), 0.6], cejas: [-3 * tramo(t, 0.3, 0.5), 0, -3 * tramo(t, 0.3, 0.5), 0], boca: [0, 0.7, 0.3 * feliz], feliz, brazo: 0 })
    // la araña se muda
    const sube = suave(tramo(t, 0.25, 1.7))
    const ay = mezcla(292, 184, sube) + 1.6 * Math.sin(t * 16) * (1 - tramo(sube, 0.95, 1))
    pon(s('r'), { x: 92, y: ay, r: 6 * Math.sin(t * 14), o: sube < 1 ? 1 : 0 })
    pon(s('ma'), { x: 101, y: ay + 4, r: 9 * Math.sin(t * 9), o: sube < 1 ? tramo(t, 0.15, 0.25) : 0 })
    forma(s('h'), Array.from({ length: 7 }, (_, i) => [92, mezcla(194, Math.max(195, ay - 3), i / 6)]))
    ve(s('h'), sube < 1 ? 0.8 : 0)
  },
}

/** 2 · Pide la cuenta y ella ya trae la terminal en la mano. Se quita el sombrero. */
const cuenta = {
  celu: [262, 92, 26.6, 47.6],
  foco: [192, 104, 206],
  quita: ['d', 'pw', 'pv', 'wW', 'h0', 'h1'],
  fin: 3.2,
  svg: (k) => palomita(k + 'ok') + destello(k + 'tq', 13, 20, 9, 'ln fino') + G(k + 'rc', T(P.poli([[-3.4, 0], [3.4, 0], [3.4, -17], [1.2, -15.4], [-1.2, -17], [-3.4, -15.4]], true), { cls: 'ln papel', amp: 0.15 })) + brazo(k + 'x2') + celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    for (const n of ['wi', 'wd']) verBrazo(q, k + n, 0)
    pon(s('l'), { x: 96, y: 60 })
    // la vela casi ni se gastó
    forma(s('c'), [[196, 124], [203, 124], [203, 143], [196, 143]].flatMap((p) => [p, p]))
    pon(s('f'), { x: 199.5, y: 123, r: 6 * Math.sin(t * 7), sx: 1, sy: 1 + 0.14 * Math.sin(t * 15) })
    const firma = tramo(t, 0.08, 0.14) * (1 - tramo(t, 0.55, 0.62))
    traza(s('g'), suave(tramo(t, 0.1, 0.55)))
    ve(s('g'), 1 - suave(tramo(t, 0.7, 0.95)))
    const llega = rebota(tramo(t, 0.32, 0.68))
    const corre = 1 - tramo(t, 0.52, 0.68)
    const vx = mezcla(350, 240, llega)
    const vy = 182 - PIE * 0.37 - 2 * corre * Math.abs(Math.sin(t * 20))
    const cobra = 1.28
    const dio = golpe(t, cobra, 0.35)
    pon(s('vW'), { x: vx, y: vy, sx: -1, sy: 1, r: -7 * corre, o: 1 })
    camina(q, k + 'v', t * 20, corre)
    act(q, k + 'v', { mira: t < 2.2 ? [3, 1] : [0, 0], gira: 4 * campana(t, 1.5, 0.2), cejas: [-2, 0, -2, 0], boca: [0, 0.85, 0.2 * dio], feliz: t > 2.6 ? 1 : 0 })
    // la terminal se la acerca, él pone el dedo y sale el recibo
    const acerca = suave(tramo(t, 0.75, 1.02)) * (1 - suave(tramo(t, 2.0, 2.3)))
    const m = dobla(q, k + 'vd', hombro(vx, vy, 0.37, -7 * corre, -1), [mezcla(vx - 22, 214, acerca), mezcla(vy - 8, 125, acerca)], -1, 17, 7)
    pon(s('x'), { x: m[0] - 3, y: m[1] - 12 + 1.4 * dio, r: -8, sx: 1.2, o: 1 })
    pon(s('rc'), { x: m[0] - 5, y: m[1] - 24, r: -8, sx: 1, sy: frena(tramo(t, cobra + 0.12, cobra + 0.5)), o: t > cobra + 0.1 ? 1 : 0 })
    pon(s('tq'), { x: m[0] - 3, y: m[1] - 14, sx: 0.8 + 0.4 * tramo(t, cobra, cobra + 0.25), o: dio })
    pon(s('ok'), { x: 211, y: 82 - 4 * salto(tramo(t, cobra + 0.1, cobra + 0.4)), sx: 1.15 })
    traza(s('okt'), suave(tramo(t, cobra + 0.08, cobra + 0.34)))
    ve(s('ok'), 1 - tramo(t, 2.25, 2.4))
    // él: escribe, paga con un toque y se quita el sombrero
    const toca = suave(tramo(t, 1.02, cobra)) * (1 - suave(tramo(t, 1.45, 1.7)))
    const saluda = salto(tramo(t, 1.72, 2.36))
    const alza = Math.max(suave(tramo(t, 0, 0.12)) * (1 - suave(tramo(t, 0.62, 0.85))), 0.72 * toca, 0.9 * tramo(t, 1.6, 1.75) * (1 - tramo(t, 2.35, 2.55)))
    pon(s('aW'), { x: 146, y: 162 - 2 * saluda })
    act(q, k + 'a', { gira: 4 * toca - 7 * saluda, dy: 5 * saluda, mira: [3.4 * (1 - tramo(t, 1.7, 1.8)), 0], cejas: [-2, 0, -2, 0], boca: [0, 0.8, 0], feliz: t > 1.75 ? 1 : 0, brazo: alza, dedo: t < 1.6 ? 1 : 0, mano: [9 * Math.sin(t * 15) * firma + 8 * toca, 5 * Math.sin(t * 30) * firma, 7 * Math.sin(t * 15) * firma] })
    pon(s('apelo'), { ox: 176, oy: 78, x: 12 * saluda, y: -30 * saluda, r: 24 * saluda })
    // ella enseña el celular con la otra mano
    const [px, py, p] = presenta(q, k + 'ph', t, 2.3, [262, 134, 0.5], [262, 92, 1.4], 0)
    ve(s('ph'), tramo(t, 2.2, 2.3))
    dobla(q, k + 'x2', hombro(vx, vy, 0.37, 0, 1), [px + 1, py + mezcla(8, 21, p)], 1, 16, 7)
    dobla(q, k + 'vi', hombro(vx, vy, 0.37, 0, 1), [vx + 21, vy + 4], 1, 16, 7)
    verBrazo(q, k + 'x2', t > 2.2 ? 1 : 0)
    verBrazo(q, k + 'vi', t > 2.2 ? 0 : 1)
    verBrazo(q, k + 'vd', 1)
  },
}

/** 3 · La mesa tiene dueño: sale su letrero, ella le dice que va y él la atiende. */
const mesas = {
  celu: [106, 266, 26.6, 47.6],
  quita: ['b', 'e0', 'e1', 'e2', 'h0', 'h1', 'h2', 'h3'],
  fin: 3.2,
  svg: (k) =>
    G(k + 'le', T(P.poli([[-15, 0], [-11, -18], [11, -18], [15, 0]], true), { cls: 'ln papel', amp: 0.2 }) + T(P.circ(-6, -9, 3, 8), { cls: 'azul', amp: 0.1 }) + raya([P.suave([[-0.5, -11], [2, -13], [4, -10.6], [6.4, -12.6], [8.6, -11]]), L(-0.5, -6, 6.5, -6, 2)], 'ln tintero', 0.1)) +
    destello(k + 'tq', 17, 25, 9, 'ln fino') +
    servido(k + 'pl') +
    celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    sala.lampara = 0
    pon(s('m'), { x: 0, y: 0, ox: 160, oy: 380 })
    pon(s('p'), { x: 0, y: 0 })
    pon(s('q'), { ox: 186, oy: 338 })
    const y = 380 - PIE * 0.4
    const sale = suave(tramo(t, 0.55, 0.62)) // aparece de quién es la mesa
    pon(s('le'), { x: 128, y: 339 - 10 * salto(tramo(t, 0.55, 0.85)), sx: rebota(tramo(t, 0.55, 0.85)) * 1.1, o: sale })
    pon(s('tq'), { x: 128, y: 330, sx: 0.8 + 0.5 * tramo(t, 0.62, 0.9), o: golpe(t, 0.62, 0.34) })
    // él: revisa el celular, asiente y sirve
    const asiente = campana(t, 0.98, 0.12) + campana(t, 1.2, 0.12)
    pon(s('wW'), { x: 76, y, sx: 1, sy: 1 })
    camina(q, k + 'w', 0, 0)
    act(q, k + 'w', { mira: t < 0.6 ? [2, 2.4] : t < 2.2 ? [3.6, 0.6] : [0, 0], gira: 5 * asiente, dy: 3 * asiente, cejas: [-2, 0, -2, 0], boca: [0, 0.85, 0], feliz: t > 2.6 ? 1 : 0 })
    const [px, py, p] = presenta(q, k + 'ph', t, 2.3, [91, 313, 0.6], [106, 266, 1.4], 8)
    dobla(q, k + 'wd', hombro(76, y, 0.4, 0, 1), [px - 1, py + mezcla(9, 21, p)], 1, 18)
    const sirve = suave(tramo(t, 1.45, 1.7)) * (1 - suave(tramo(t, 1.95, 2.15)))
    dobla(q, k + 'wi', hombro(76, y, 0.4, 0, -1), [mezcla(54, 96, sirve), mezcla(y - 2, 330, sirve)], -1, 21, 7.6, sirve > 0.3 ? PALMA : PUNO)
    ponServido(q, k + 'pl', { x: mezcla(70, 168, frena(tramo(t, 1.5, 1.95))), y: 339, s: 1, sy: 1 - 0.1 * golpe(t, 1.93, 0.2), abre: rebota(tramo(t, 2.05, 2.3)), t, o: tramo(t, 1.48, 1.55) })
    // ella: pulgar arriba y se va a la suya
    const va = suave(tramo(t, 1.45, 2.15))
    const vx = 246 + 100 * va
    const anda = tramo(t, 1.42, 1.5) * (1 - tramo(t, 2.1, 2.15))
    const pulgar = suave(tramo(t, 0.85, 1.05)) * (1 - suave(tramo(t, 1.9, 2)))
    pon(s('vW'), { x: vx, y: y - 2 * anda * Math.abs(Math.sin(t * 14)), sx: anda ? 1 : -1, sy: 1, r: 4 * anda, o: 1 - tramo(t, 2.1, 2.15) })
    camina(q, k + 'v', t * 14, 0.8 * anda)
    act(q, k + 'v', { mira: anda ? [-3, 0] : [3, 0], cejas: [-2, 0, -2, 0], boca: [0, 0.85, 0], feliz: t > 0.95 ? 1 : 0, gira: 3 * Math.sin(t * 6) * pulgar })
    dobla(q, k + 'vi', hombro(vx, y, 0.4, 0, -1), [vx - mezcla(24, 30, pulgar), y - mezcla(2, 34, pulgar)], -1, 19, 7.6, pulgar > 0.3 ? VA : PUNO)
    dobla(q, k + 'vd', hombro(vx, y, 0.4, 0, 1), [vx + 24, y - 2 + 6 * Math.sin(t * 14) * anda], 1, 19)
    for (const n of ['wi', 'wd']) verBrazo(q, k + n, 1)
    for (const n of ['vi', 'vd']) verBrazo(q, k + n, t < 2.12 ? 1 : 0)
    const contento = t > 2.05 ? 1 : 0
    pon(s('aW'), { x: 160, y: 355 - 3 * salto(tramo(t, 2.05, 2.32)) })
    act(q, k + 'a', { mira: [t < 0.55 ? 3 : t < 1.4 ? -4 : -2, t > 1.4 ? 2 : 0.6], gira: 4 * Math.sin(t * 4) * contento, cejas: [-3 * tramo(t, 0.5, 0.7), 0, -3 * tramo(t, 0.5, 0.7), 0], boca: [0, 0.2 + 0.6 * tramo(t, 0.6, 0.9), 0.35 * contento], feliz: contento, rubor: contento })
  },
}

/** 4 · Las comandas se bajan del riel y se acomodan solas en una pantalla; la misma que trae en
 *  el celular. */
const CELDAS = [[-20, -9], [0, -9], [20, -9], [-20, 10], [0, 10]]
const comandas = {
  celu: [452, 264, 27.5, 49.3],
  foco: [506, 296, 206],
  quita: ['m', 'd', 'r', 'g0', 'g1', 'g2', 'g3', 'g4'],
  fin: 3.3,
  svg: (k) =>
    G(k + 'pt', raya([L(-22, -60, -22, -24), L(22, -60, 22, -24)]) + T(P.rect(-35, -24, 70, 48, 3), { cls: 'ln tapa', amp: 0.2 }) + T(P.rect(-32, -21, 64, 42, 1.6), { cls: 'ln fino vidrio', amp: 0.15 })) +
    CELDAS.map((_, i) => G(k + 'k' + i, T(P.rect(-8, -7.6, 16, 15.2, 1.4), { cls: 'ln papel', amp: 0.12 }) + raya([L(-5, -3.6, 5, -3.6, 2), L(-5, 0, 3, 0, 2), L(-5, 3.6, 4, 3.6, 2)], 'ln tintero', 0.06))).join('') +
    palomita(k + 'ok', 0.85) +
    destello(k + 'tq', 9, 15, 8, 'ln fino') +
    brazo(k + 'b2') +
    celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    manco(q, k + 'a')
    const MX = 562
    const baja = rebota(tramo(t, 0.05, 0.45))
    const my = mezcla(196, 284, baja)
    pon(s('pt'), { x: MX, y: my, r: 2 * Math.sin(t * 9) * (1 - tramo(t, 0.4, 1)) })
    // cada comanda vuela a su lugar
    const X = [500, 522, 566, 588, 544]
    X.forEach((x, i) => {
      const n = i < 4 ? 'c' + i : 'x'
      const p = suave(tramo(t, 0.5 + i * 0.13, 0.78 + i * 0.13))
      const [cx, cy] = [MX + CELDAS[i][0], my + CELDAS[i][1]]
      pon(s(n), { x: mezcla(x, cx, p), y: mezcla(227, cy - 9, p) - 16 * salto(p), r: 34 * salto(p) * (i % 2 ? 1 : -1), sx: mezcla(1, 0.95, p), sy: mezcla(1, 0.75, p), o: p < 1 ? 1 : 0 })
      const e = tramo(t, 0.78 + i * 0.13, 0.98 + i * 0.13)
      const lista = i === 0 ? tramo(t, 2.0, 2.2) : 0
      pon(s('k' + i), { x: cx, y: cy, sx: e > 0 ? 1 + 0.16 * salto(e) : 0, o: e > 0 ? 1 - 0.55 * lista : 0 })
    })
    const toca = 1.78
    pon(s('ok'), { x: MX - 20, y: my - 9, sx: 1 + 0.3 * salto(tramo(t, toca, toca + 0.3)) })
    traza(s('okt'), suave(tramo(t, toca, toca + 0.22)))
    pon(s('tq'), { x: MX - 20, y: my - 9, sx: 1 + 0.4 * tramo(t, toca, toca + 0.2), o: golpe(t, toca, 0.28) })
    // el cocinero: las ve pasar, toca la primera y queda contento
    const cx = 496
    const va = tramo(t, 0.5, 1.35)
    const contento = t > 2.15 ? 1 : 0
    pon(s('aW'), { x: cx, y: 345 - 3 * salto(tramo(t, 2.15, 2.45)), r: 0 })
    act(q, k + 'a', { gira: 5 * va * (1 - contento) + 4 * Math.sin(t * 4) * contento, mira: contento ? [0, 0] : [4 * tramo(t, 0.05, 0.3), -2.4 + 1.6 * va], abre: 1 + 0.25 * tramo(t, 0.4, 0.6) * (1 - tramo(t, 1.4, 1.6)), cejas: [-4 * va, 0, -4 * va, 0], boca: [0, 0.3 + 0.55 * va, 0.25 * va * (1 - tramo(t, 1.2, 1.4))], feliz: contento })
    const estira = suave(tramo(t, 1.45, toca)) * (1 - suave(tramo(t, 1.98, 2.2)))
    dobla(q, k + 'b2', [cx + 23, 328], [mezcla(cx + 32, MX - 22, estira), mezcla(342, my + 5, estira)], 1, 20, 7.6, SENALA)
    verBrazo(q, k + 'b2', tramo(estira, 0.05, 0.25))
    const [px, py, p] = presenta(q, k + 'ph', t, 2.4, [464, 326, 0.6], [452, 264, 1.45], -6)
    ve(s('ph'), tramo(t, 2.26, 2.36))
    dobla(q, k + 'b', [cx - 24, 328], [px + 2, py + mezcla(8, 21, p)], -1, 22, 7.6)
    verBrazo(q, k + 'b', tramo(t, 2.26, 2.36))
  },
}

/** 5 · Cada quien con su lista: tres palomitas y se va, con la luna todavía arriba. */
const cierre = {
  celu: [206, 276, 27.5, 49.3],
  quita: ['z0', 'z1', 'z2', 'g', 's'],
  fin: 3.2,
  svg: (k) =>
    G(k + 'li', T(P.rect(-21, -27, 42, 54, 3), { cls: 'ln papel', amp: 0.2 }) + [0, 1, 2].map((i) => raya([P.circ(-12, -15 + i * 15, 4, 9), L(-3, -15 + i * 15, 14, -15 + i * 15, 3)], 'ln tintero', 0.12)).join('')) +
    [0, 1, 2].map((i) => palomita(k + 'ok' + i, 0.62)).join('') +
    celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    sala.lampara = 0
    sala.hora = 330 - t * 6 // el reloj se quedó en las once
    pon(s('l'), { x: 96, y: 228 })
    const barre = 1 - suave(tramo(t, 0.45, 0.6))
    const vaiven = Math.sin(t * 15) * barre
    const x = 160 + 5 * vaiven
    const baila = t > 2.0 ? 1 : 0
    const cy = 380 - PIE * 0.42 - 4 * Math.abs(Math.sin(t * 7)) * baila * (1 - tramo(t, 2.9, 3.1))
    pon(s('aW'), { x, y: cy, r: 3 * vaiven })
    camina(q, k + 'a', 0, 0)
    act(q, k + 'a', { gira: 4 * vaiven + 4 * Math.sin(t * 7) * baila, mira: t < 0.6 ? [2.4 * vaiven, 2.4] : t < 2 ? [3.8, -0.6] : [0, 0], cejas: [-3, 0, -3, 0], boca: [0, 0.85, 0.2 * baila], feliz: baila })
    // la escoba se queda recargada
    const suelta = suave(tramo(t, 0.5, 0.8))
    const ex = mezcla(x + 27 + 9 * vaiven, 116, suelta)
    const er = mezcla(-20 * vaiven, 9, suelta)
    pon(s('e'), { x: ex, y: 326, r: er })
    const g = (er * Math.PI) / 180
    const enEscoba = (d) => [ex - Math.sin(g) * d, 326 + Math.cos(g) * d]
    const [px, py, p] = presenta(q, k + 'ph', t, 2.3, [186, 312, 0.66], [206, 276, 1.45], 8)
    ve(s('ph'), tramo(t, 0.55, 0.7))
    dobla(q, k + 'd', hombro(x, cy, 0.42, 0, 1), t < 0.6 ? enEscoba(-17) : [px - 1, py + mezcla(10, 21, p)], 1, 17)
    dobla(q, k + 'i', hombro(x, cy, 0.42, 0, -1), t < 0.5 ? enEscoba(1) : [mezcla(x - 26, x - 30, baila), cy - 4 - 30 * suave(tramo(t, 2.0, 2.25))], -1, 21, 7.6, baila ? PALMA : PUNO)
    for (const n of ['i', 'd']) verBrazo(q, k + n, 1)
    for (const i of [0, 1, 2]) pon(s('h' + i), { x: ex + 14, y: 374, sx: 0.6, o: 0.5 * barre * Math.abs(Math.sin(t * 9 + i)) })
    // la lista se palomea
    const sale = rebota(tramo(t, 0.62, 0.92)) * (1 - suave(tramo(t, 2.2, 2.4)))
    pon(s('li'), { x: 236, y: 268, sx: 1.12 * sale, r: 0 })
    for (const i of [0, 1, 2]) {
      const c = 1.0 + i * 0.3
      pon(s('ok' + i), { x: 223.5, y: 250.6 + i * 16.8, sx: 1.12 + 0.4 * salto(tramo(t, c, c + 0.26)) })
      traza(s('ok' + i + 't'), suave(tramo(t, c, c + 0.2)))
      ve(s('ok' + i), sale > 0.5 ? 1 : 0)
    }
  },
}

/** 6 · El cocinero marca que ya no hay, el aviso cruza el muro y el mesero ofrece otra cosa. */
const agotado = {
  celu: [251, 274, 26.6, 47.6],
  quita: ['n', 'o0', 'o1', 'pf', 'x', 'mo0', 'mo1', 'go'],
  fin: 3.3,
  svg: (k) =>
    [0, 1, 2].map((i) => G(k + 'on' + i, T(P.arco(0, 0, 9, 142, 218, 6), { cls: 'ln ln-azul', amp: 0.15 }))).join('') +
    T(L(-6, 0, 6, 0, 3), { cls: 'ln ln-azul tz grueso', amp: 0.15, n: k + 'ta' }) +
    // otro platillo en lo que ella se imagina
    G(k + 'n2', T(P.suave(Array.from({ length: 21 }, (_, i) => { const a = (i / 21) * 6.283; const r = 0.9 + 0.13 * Math.abs(Math.sin(a * 3.5 + 0.4)); return [Math.sin(a) * 30 * r, -Math.cos(a) * 22 * r] }), true), { cls: 'ln tapa', amp: 0.5 }) + T(P.suave([[-17, -1], [-13, 9], [0, 12], [13, 9], [17, -1]], true), { cls: 'ln tapa', amp: 0.2 }) + T(P.elipse(0, -1, 17, 3.2, 12), { cls: 'ln', amp: 0.15 }) + raya([P.suave([[-9, -3], [-6, -9], [-1, -4], [3, -10], [8, -4], [11, -8]])], 'ln', 0.3)) +
    celular(k + 'pc') +
    celular(k + 'ph', true),
  paso(q, t, k) {
    const s = (n) => q(k + n)
    manco(q, k + 'c')
    sala.lampara = 0
    // el cocinero: ve la olla vacía, lo marca en su celular y le hace la seña
    const marca = 0.62
    const cocineroVa = suave(tramo(t, 1.9, 2.15))
    pon(s('cW'), { x: 388, y: 351, sx: -1, sy: 1 })
    act(q, k + 'c', { gira: 3 * Math.sin(t * 3), mira: t < 1.5 ? [1.6, 2.6] : [3.6, 0], cejas: [-1, 0, -1, 0], boca: [0, 0.6, 0], feliz: t > 2 ? 1 : 0 })
    pon(s('ol'), { x: 430, y: 336, oy: -12 })
    const toque = golpe(t, marca, 0.25)
    ponCelular(q, k + 'pc', { x: 368, y: 316 - 1.4 * toque, s: 0.72, r: -7, cara: 0, o: 1 - tramo(t, 1.75, 1.9) })
    dobla(q, k + 'ci', [368, 334], cocineroVa > 0.02 ? [mezcla(364, 356, cocineroVa), mezcla(330, 300, cocineroVa)] : [366, 327], -1, 18, 7.6, cocineroVa > 0.3 ? VA : PUNO)
    dobla(q, k + 'cd', [408, 334], [mezcla(384, 378, toque), 318 - 2 * toque], 1, 18, 7.6, { ...SENALA, r: -30 })
    verBrazo(q, k + 'ci', 1)
    verBrazo(q, k + 'cd', 1 - tramo(t, 1.75, 1.9))
    // el aviso cruza por la ventanita
    for (const i of [0, 1, 2]) {
      const c = tramo(t, marca + 0.06 + i * 0.1, marca + 0.5 + i * 0.1)
      pon(s('on' + i), { x: mezcla(358, 272, c), y: 300, sx: 1.5 + 0.7 * c, o: salto(c) })
    }
    // el mesero: le vibra la carta, se tacha y ofrece otro
    const llega = 1.12
    const vibra = golpe(t, llega, 0.35) * Math.sin(t * 70)
    const wy = 380 - PIE * 0.42
    pon(s('wW'), { x: 283, y: wy, sx: -1, sy: 1 })
    camina(q, k + 'w', 0, 0)
    act(q, k + 'w', { gira: 3 * Math.sin(t * 4) * tramo(t, 1.5, 1.7), mira: t < llega ? [3, 0.6] : t < 1.6 ? [2.4, 2.6] : t < 2.2 ? [3.6, 0] : [0, 0], abre: 1 + 0.35 * golpe(t, llega, 0.5), cejas: [-2 - 4 * golpe(t, llega, 0.5), 0, -2 - 4 * golpe(t, llega, 0.5), 0], boca: [0, 0.8, 0.3 * tramo(t, 1.5, 1.6) * (1 - tramo(t, 2.1, 2.2)) * Math.abs(Math.sin(t * 10))], feliz: t > 2.7 ? 1 : 0 })
    const cx = 252 + 1.6 * vibra
    const cy = 298
    const guarda = suave(tramo(t, 2.15, 2.35))
    pon(s('mn'), { x: cx - 3, y: cy + 14 * guarda, r: -7 + 2 * vibra, sx: 1.15, o: 1 - guarda })
    pon(s('ta'), { x: cx - 4, y: cy - 2.6, r: -7, sx: 1.05, o: 1 - guarda })
    traza(s('ta'), suave(tramo(t, llega + 0.12, llega + 0.36)))
    const [px, py, p] = presenta(q, k + 'ph', t, 2.36, [254, 306, 0.6], [251, 274, 1.4], 0)
    ve(s('ph'), tramo(t, 2.26, 2.36))
    dobla(q, k + 'wd', hombro(283, wy, 0.42, 0, -1), t < 2.3 ? [cx + 1, cy + 13] : [px + 3, py + mezcla(9, 21, p)], -1, 20)
    verBrazo(q, k + 'wd', 1)
    // ella: ya sabe qué hay, y se le antoja otra cosa
    const antoja = t > 1.62 ? 1 : 0
    pon(s('aW'), { x: 216, y: 357 - 3 * salto(tramo(t, 1.62, 1.9)), r: 1.4 * Math.sin(t * 5) * antoja })
    act(q, k + 'a', { gira: -3 * antoja, mira: [3 - 2 * antoja, -1.4], feliz: antoja, cejas: [-2 * antoja, 0, -2 * antoja, 0], boca: [0, 0.4 + 0.5 * antoja, 0.4 * antoja * (0.5 + 0.5 * Math.sin(t * 6))], rubor: antoja })
    pon(s('n2'), { x: 214, y: 246 + 1.6 * Math.sin(t * 2), sx: rebota(tramo(t, 1.55, 1.85)) })
  },
}

/** 7 · Regresa la moneda que faltaba, las dos pilas quedan iguales y él se estira en la silla. */
const corte = {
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

export const RESUELTAS = {
  'servicio-lento': servicio,
  'cuenta-tarda': cuenta,
  'mesas-sin-dueno': mesas,
  'comandas-perdidas': comandas,
  'cierre-eterno': cierre,
  'ofrecen-agotado': agotado,
  'caja-no-cuadra': corte,
}
