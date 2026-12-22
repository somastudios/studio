import Trazo from '../core/trazo-vivo.js'
import { sonido } from '../core/sonido.js'
import { POSTE, SOGA, pinza, techoDe } from '../visita1/azotea.js'
import { capa, cieloDe, creaCalle, deMandil, nubeDe } from '../visita1/calle.js'
import { brazoA, mirada } from '../visita1/calle-gente.js'
import { dueno } from '../visita1/cortos-giro.js'
import { P_CALLE, P_CERRO, cerro, cuadra } from '../visita1/pueblo.js'
import { L, PALMA, PUNO, aMedias, alguien, brazo, busto, cara, deCalle, dePie, entre, gato, manco, mano, mueveGato, parado, raya, ruta, vive } from '../visita1/local-piezas.js'

// «Cómo se paga»: de día, en la azotea de su negocio. Cada mes cubierto es una hoja en el tendedero:
//
//   mes a mes    Con la horqueta cuelga el mes que toca; el aire se lleva el que ya pasó.
//   6 o 12 meses Caen todos de una vez. Ya no hay nada que hacer: se echa en la hamaca, con el gato.
//   comprarlo    El aire se lleva los meses y cae una sola manta, con el nombre de su negocio.
//
// El piso está en y = 0 y la soga, en y = SOGA.

const { P, T, D, G, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, pon, ve, forma, traza, duerme, capsula } = Trazo

/** Lo que entra con la línea de tiempo de la lámina; después sigue sola. */
export const ENTRA = 1.1
// el mes a mes, segundo por segundo
const CICLO = 4.4
const [ENGANCHA, PRENDE] = [0.56, 1.34] // cuándo saca el mes de la canasta y cuándo queda en la soga
const [RAFAGA, SUELTA] = [0.5, 0.94] // y cuándo el aire se lleva el anterior
const COLGADO = 30 // dónde cuelga ese mes
const GRANDE = 2
const VARA = 176

const [LADO, CENTRO] = [-42, -8] // dónde está parado: con la horqueta y frente a su manta
const CANASTA = 66
const CAE = 0.26 // lo que tarda un mes en caer a la soga
const SOGA2 = -153
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const xDe = (i) => -86.5 + (i % 6) * 34.6
const ESCALA = [0, 2, 4, 7, 9, 12, 7, 9, 12, 14, 16, 19] // cada mes que cae suena un poco más arriba
const PASO = 0.122 // la zancada por unidad que avanza: con esta los pies no patinan
const quieto = { ...PUNO }

// ═══════════════ Las cosas ═══════════════

/** Un mes: el origen es la soga, entre sus dos pinzas. */
const mes = (n) =>
  G(
    n,
    T(P.suave([[-15, 0], [-15, 0], [0, 0.8], [15, 0], [15, 0], [15.4, 18], [15, 36], [15, 36], [0, 36.8], [-15, 36], [-15, 36], [-15.4, 18]], true), { cls: 'ln papel', amp: 0.25 }) +
      raya([L(-11, 6.4, 11, 6.4, 3)], 'ln fino tintero', 0.12) +
      `<text class="pr-mes" data-n="${n}t" y="21.6"></text>` +
      T(P.poli([[-5, 28.6], [-1.4, 32], [5.6, 25.4]]), { cls: 'ln ln-azul tz', amp: 0.12, n: n + 'k' }) +
      `<g transform="translate(-9 0) scale(.62)">${pinza(0)}</g><g transform="translate(9 0) scale(.62)">${pinza(0)}</g>`,
  )

/** La manta con su nombre. */
const [MW, MH] = [186, 72]
const orilla = (t = 0, k = 0) => {
  const abajo = Array.from({ length: 13 }, (_, i) => ((x) => [x, MH + 2.4 * Math.sin(t * 2.2 - i * 0.75) + 5 * k * Math.sin(t * 7 - i * 0.9)])(MW / 2 - (i * MW) / 12))
  return [[-MW / 2, 0], [-MW / 2, 0], [0, 1.4], [MW / 2, 0], [MW / 2, 0], ...abajo.slice(0, 1), ...abajo, ...abajo.slice(-1)]
}
const manta = () => G('manta', T(P.suave(orilla(), true), { cls: 'ln pr-manta', amp: 0.35, n: 'mantaF' }) + '<text class="pr-nombre" data-n="nombre"></text>' + [-84, -28, 28, 84].map(pinza).join(''))

/** La horqueta: el origen es la punta de abajo. */
const horqueta = () =>
  G(
    'palo',
    T(P.poli([[-1.5, 0], [1.5, 0], [1.5, -VARA + 7], [-1.5, -VARA + 7]], true), { cls: 'ln tapa', amp: 0.2 }) +
      raya([P.poli([[-6, -VARA - 4], [0, -VARA + 7], [6, -VARA - 4]])], 'ln gordo', 0.12),
  )

const canasta = () =>
  G(
    'canasta',
    T(P.suave([[-15, -17], [-12, -25], [-4, -22], [2, -28], [10, -23], [16, -17]], true), { cls: 'ln papel', amp: 0.2 }) +
      raya([P.suave([[-7, -18], [-5, -21], [-1, -22]]), P.suave([[4, -18], [6, -23], [9, -22]])], 'ln fino tintero', 0.1) +
      T(P.poli([[-19, -18], [19, -18], [14.5, 4], [-14.5, 4]], true), { cls: 'ln tapa', amp: 0.2 }) +
      raya([L(-18, -12.5, 18, -12.5, 4), L(-16.8, -7, 16.8, -7, 4), L(-15.6, -1.5, 15.6, -1.5, 4)], 'ln fino', 0.15) +
      T(P.rect(-20.5, -21, 41, 5, 2.4), { cls: 'ln tapa', amp: 0.15 }),
  )

// la hamaca: de poste a poste
const NUDO = [82, -66] // donde se juntan sus hilos
const AMARRE = -96 // y a qué altura se amarra
const ORILLA = [[-82, -66], [-66, -52], [-40, -39.5], [-6, -32], [30, -35], [60, -49], [82, -66]]
const FONDO = [[82, -66], [66, -38], [38, -17], [2, -9], [-36, -16], [-66, -38], [-82, -66]]
/** Entre la orilla y el fondo, a cada tanto: para las rayas de la tela. */
const FRANJAS = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8]
const enCurva = (c, p) => {
  const i = Math.min(c.length - 2, Math.floor(p * (c.length - 1)))
  const f = p * (c.length - 1) - i
  return [mezcla(c[i][0], c[i + 1][0], f), mezcla(c[i][1], c[i + 1][1], f)]
}
const hamaca = () =>
  G(
    'ham',
    T(P.suave([[-82, -66], [-46, -47], [0, -40], [46, -47], [82, -66], [46, -30], [0, -20], [-46, -30]], true), { cls: 'ln tela', amp: 0.2 }) +
      brazo('hi') + brazo('hd') +
      alguien('h', dueno, 0.43) +
      T(P.suave([...ORILLA, ...FONDO.slice(1, -1)], true), { cls: 'ln papel', amp: 0.25 }) +
      T(FRANJAS.map((p) => ((a, b, c, d) => P.suave([a, b, [(b[0] + c[0]) / 2 + 1.4, (b[1] + c[1]) / 2], c, d, [(a[0] + d[0]) / 2 + 1.4, (a[1] + d[1]) / 2]], true))(enCurva(ORILLA, p - 0.022), enCurva(ORILLA, p + 0.022), enCurva([...FONDO].reverse(), p + 0.022), enCurva([...FONDO].reverse(), p - 0.022))), { cls: 'ln tela fino', amp: 0.12 }) +
      G('pies', T([D(capsula([-16, 9], [0, -1], 8.6))], { cls: 'ln tapa', amp: 0.15 }) + zapato(2, -3, -62) + T([D(capsula([-17, 3], [0, -8], 8.6))], { cls: 'ln tapa', amp: 0.15 }) + zapato(3, -10, -74)),
  )
/** Un zapato visto de lado, con la punta para arriba. */
const zapato = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})">${T(P.suave([[-5, 3], [-5.4, -2.4], [-1, -4], [5, -2.6], [10, -0.6], [11, 3]], true), { cls: 'ln cabello', amp: 0.12 })}</g>`

/**
 * Monta la escena en un <div> vacío.
 *  · `modo` es con lo que abre: 1, 6 o 12 meses, o 'suyo'.
 *  · `reloj.t` son los segundos que lleva: lo mueve la línea de tiempo hasta ENTRA y luego sigue solo.
 */
export function montaPrecio(cont, { familia = 'otro', negocio = '', modo = 1, reloj = { t: 0 }, reduced = false } = {}) {
  let est = modo
  let en = -60 // en qué segundo lo eligió
  let t = 0
  let desde = null
  let antes = -1
  let ojos = [40, -120]
  let visto = 0
  // el sol, en el hueco que deja lo que esté colgado
  const SOLES = { 1: [83, -146], 6: [70, -112], 12: [38, -78], suyo: [74, -86] }
  let sol = SOLES[est]
  const cuerpo = deMandil(familia) ? parado : deCalle
  const acostado = (x) => x === 6 || x === 12
  const mes0 = new Date().getMonth() + 1 // el primero que se cuelga es el que sigue

  // Cada cosa se acuerda de si está y de cuándo cambió
  const cama = { v: acostado(est), t: -60 }
  const suya = { v: est === 'suyo', t: -60 }
  const palo = { v: est === 1, t: est === 1 ? 0.3 : -60, k: 0 }
  const segunda = { v: est === 12, t: -60 }
  const hojas = Array.from({ length: 12 }, (_, i) => ({ v: acostado(est) && i < est, t: -60 }))
  const anda = { de: LADO, a: est === 'suyo' ? CENTRO : LADO, t: -60 }
  let salta = { de: [95, 7], a: [95, 7], t: -60 }
  const echado = [13, -35]
  if (cama.v) salta = { de: echado, a: echado, t: -60 }

  const dibuja = () =>
    cieloDe() + nubeDe() +
    capa('lejos', [0, 1, 2].map((i) => G('ce' + i, cerro())).join(''), 's0i-lejos', false) +
    capa('casas', [0, 1, 2, 3].map((i) => G('ca' + i, cuadra(0, 'ca' + i))).join(''), 's0i-casas', false) +
    techoDe(true, false) +
    `<svg class="s0i-capa s0i-viva" data-n="tendido" data-fija><g data-z>${
      ['soga', 'soga2'].map((n, i) => T(D(Array.from({ length: 27 }, (_, j) => [j, 0]), false), { cls: i ? 'ln fino tz' : 'ln fino', amp: 0.25, n })).join('') +
      hojas.map((_, i) => mes('m' + i)).join('') +
      manta() +
      ['hc0', 'hc1'].map((n) => T(D(Array.from({ length: 8 }, (_, i) => [i, i % 3]), false), { cls: 'ln fino', amp: 0.1, n })).join('') +
      hamaca() +
      canasta() +
      gato('gt') +
      alguien('q', cuerpo(dueno), 0.43) +
      horqueta() +
      mes('x0') + mes('x1') +
      brazo('qi') + brazo('qd')
    }</g></svg>`

  // ── La soga: cada cosa que cuelga la vence, y al caer la hace rebotar ──
  const cae = (k) => 1 - acelera(tramo(k, 0, CAE)) // 1 arriba, 0 en la soga
  const pesa = (h, w) => (h.v ? w * elastico(tramo(t - h.t, CAE, CAE + 1)) : w * (1 - elastico(tramo(t - h.t, 0, 0.7))))
  let cargas = [[], []]
  const alto = (fila, x) =>
    (fila ? SOGA2 : SOGA) + 4 * (1 - (x / POSTE) ** 2) + 0.6 * Math.sin(t * 1.3 + x * 0.03 + fila) + cargas[fila].reduce((s, [cx, w]) => s + w * (x < cx ? (x + POSTE) / (cx + POSTE) : (POSTE - x) / (POSTE - cx)), 0)
  function pintaSogas(q) {
    const linea = (fila) => Array.from({ length: 27 }, (_, i) => ((x) => [x, alto(fila, x)])(-POSTE + (i / 26) * 2 * POSTE))
    forma(q('soga'), linea(0))
    const hay = segunda.v ? suave(tramo(t - segunda.t, 0, 0.3)) : 1 - suave(tramo(t - segunda.t, 0.5, 0.8))
    traza(q('soga2'), hay)
    if (hay) forma(q('soga2'), linea(1))
  }

  /** Se lo lleva el aire, dando vueltas, hacia el pueblo: cada vez más lejos y más chico. */
  function vuela(el, { x, y, r, s }, p, i) {
    const lado = i % 2 ? -1 : 1
    const e = s * mezcla(1, 0.16, frena(p))
    pon(el, {
      x: x + (96 + 13 * (i % 3)) * p ** 1.25 + lado * 5 * Math.sin(p * 9),
      y: y - (15 + 7 * (i % 3)) * Math.sin(p * 2.9) + (56 + 12 * (i % 4)) * p * p,
      r: r + 26 * salto(tramo(p, 0, 0.5)) * lado + 130 * p * p,
      sx: e * mezcla(1, Math.cos(p * 11), tramo(p, 0.06, 0.24)),
      sy: e,
      oy: 0,
      o: p >= 1 ? 0 : 1 - tramo(p, 0.8, 1),
    })
  }
  const brisa = (i) => 2.2 * Math.sin(t * 1.6 - i * 0.6) + 1.1 * Math.sin(t * 2.7 - i * 0.9)

  function pintaHojas(q) {
    hojas.forEach((h, i) => {
      const el = q('m' + i)
      const k = t - h.t
      const x = xDe(i)
      const fila = i > 5 ? 1 : 0
      if (h.v ? k < 0 : k > 0.95) return ve(el, 0)
      const ladea = (alto(fila, x + 8) - alto(fila, x - 8)) * 2.4
      if (!h.v && k > 0) return vuela(el, { x, y: alto(fila, x), r: brisa(i), s: 1 }, tramo(k, 0, 0.95), i)
      const f = Math.max(0, k - CAE)
      pon(el, { x, y: alto(fila, x) - 190 * (h.v ? cae(k) : 0), r: ladea + brisa(i) + (h.v ? 15 * Math.exp(-3 * f) * Math.sin(f * 10) * (i % 2 ? -1 : 1) : 0), o: 1 })
      traza(q(`m${i}k`), h.v ? suave(tramo(k, CAE + 0.12, CAE + 0.34)) : 1)
    })
  }

  // ── Mes a mes: la horqueta, el mes que cuelga y lo que hace con las manos ──

  /** Cómo va el mes a mes en el segundo `k`: la punta, de dónde la agarra, el mes que trae y el que se va. */
  function vuelta(k) {
    const n = reduced ? 0 : Math.floor(Math.max(0, k) / CICLO)
    const c = reduced ? 2.6 : Math.max(0, k) - n * CICLO
    const punta = ruta(c, [[0.02, [-6, -170]], [0.2, [-16, -166]], [0.5, [CANASTA - 2, -30], acelera], [0.62, [CANASTA, -20]], [1.2, [COLGADO - 1, -214], frena], [PRENDE, [COLGADO, SOGA - 1]], [1.52, [COLGADO - 2, SOGA + 4]], [2.02, [-6, -170]]])
    const toma = ruta(c, [[0.02, [-6, -62]], [0.2, [-10, -58]], [0.5, [-10, -50]], [0.62, [-9, -46]], [1.2, [-9, -70], frena], [1.52, [-9, -64]], [2.02, [-6, -62]]])
    const trae = c >= ENGANCHA && c < PRENDE
    const f = c - PRENDE
    let hoja = null
    if (trae) hoja = { x: punta[0], y: punta[1], s: GRANDE, sx: mezcla(0.55, 1, frena(tramo(c, ENGANCHA, 0.84))), sy: mezcla(0.12, 1, rebota(tramo(c, ENGANCHA + 0.06, 1.04))), r: -30 * salto(tramo(c, 0.66, PRENDE)) }
    else if (f >= 0) hoja = { x: COLGADO, s: GRANDE, r: 13 * Math.exp(-2.4 * f) * Math.sin(f * 7.4) + brisa(0) }
    const pasada = n > 0 && c < SUELTA + 0.95 ? { x: COLGADO, s: GRANDE, r: brisa(0) - suave(tramo(c, RAFAGA, RAFAGA + 0.26)) * (20 + 9 * Math.sin(c * 21)) } : null
    return { n, c, punta, toma, hoja, pasada, f, ocupa: entre(c, 0.04, 0.24, 1.56, 1.9) }
  }
  function pintaPalo(q, v) {
    const k = t - palo.t
    const suelta = palo.v ? 0 : tramo(k, 0, 0.36)
    const llega = palo.v ? 1 - frena(tramo(k, -0.34, -0.02)) : 0
    const si = v && suelta < 1 && llega < 1
    ve(q('palo'), si ? 1 : 0)
    if (si) {
      const [dx, dy] = [v.punta[0] - v.toma[0], v.punta[1] - v.toma[1]]
      const d = Math.hypot(dx, dy)
      const r = (Math.atan2(dx, -dy) * 180) / Math.PI
      // al soltarla se cae de lado
      pon(q('palo'), { x: v.punta[0] - (dx / d) * VARA, y: v.punta[1] - (dy / d) * VARA + 26 * acelera(suelta) - 190 * llega, r: mezcla(r, 86, acelera(suelta)), o: 1 - tramo(suelta, 0.8, 1) })
    }
    // el que se va y el que llega se turnan dos hojas
    const rotulo = (n) => {
      const x = q('x' + (n % 2))
      if (x._mes !== n) q(`x${n % 2}t`).textContent = MESES[(mes0 + (x._mes = n)) % 12]
      return x
    }
    for (const x of [q('x0'), q('x1')]) if (!v || x._mes !== v.n - (v.pasada ? 1 : 0)) ve(x, 0)
    if (!v) return
    const enSoga = (h) => ({ ...h, y: h.y ?? alto(0, COLGADO) })
    if (v.pasada) {
      const x = rotulo(v.n - 1)
      traza(q(`x${(v.n - 1) % 2}k`), 1)
      const p = palo.v ? tramo(v.c, SUELTA, SUELTA + 0.9) : tramo(k, 0, 0.9)
      if (p > 0) vuela(x, enSoga(v.pasada), p, 0)
      else pon(x, { ...enSoga(v.pasada), sx: GRANDE, o: 1 })
    }
    const x = rotulo(v.n)
    traza(q(`x${v.n % 2}k`), suave(tramo(v.f, 0.16, 0.42)))
    if (!v.hoja) ve(x, 0)
    else if (!palo.v) vuela(x, enSoga(v.hoja), tramo(k, 0, 0.9), v.pasada ? 1 : 0)
    else pon(x, { x: v.hoja.x, y: enSoga(v.hoja).y, r: v.hoja.r, sx: GRANDE * (v.hoja.sx ?? 1), sy: GRANDE * (v.hoja.sy ?? 1), o: 1 })
  }

  // ── El dueño ──
  const caidos = (de, lado) => [de.x + 19.5 * lado, de.y + 17]
  const hacia = (a, b, p) => [mezcla(a[0], b[0], p), mezcla(a[1], b[1], p)]
  const xDueno = () => mezcla(anda.de, anda.a, suave(tramo(t - anda.t, 0.06, 0.62)))
  const BRINCO = 0.24
  function pintaDueno(q, v) {
    const k = t - cama.t
    const parada = cama.v ? k < BRINCO : k > 0.12
    if (q('qW')._si !== parada) {
      q('qW')._si = parada
      duerme(q('qW'), !parada)
      for (const b of ['qia', 'qim', 'qda', 'qdm']) duerme(q(b), !parada)
    }
    if (!parada) return
    // de un brinco se echa en la hamaca, y de otro se baja
    const va = cama.v ? tramo(k, 0, BRINCO) : 1 - tramo(k, 0.12, 0.5)
    const vuelo = cama.v ? 26 * salto(va * 0.75) : 44 * salto(1 - va)
    const x = mezcla(xDueno(), -26, va)
    const ks = suya.v ? t - suya.t : -1
    const arriba = suya.v ? entre(ks, 0.5, 0.72, 2.1, 2.5) : 0
    const jarras = suya.v ? suave(tramo(ks, 2.4, 2.8)) : 0
    const o = v ? v.ocupa * (palo.v ? 1 : 0) : 0
    const c = v ? v.c : 0
    const agacha = v ? entre(c, 0.24, 0.5, 0.64, 0.92) * o : 0
    const empuja = v ? entre(c, 0.8, 1.16, 1.36, 1.7) * o : 0
    const gusto = Math.max(arriba, v && palo.v ? entre(c, 1.5, 1.7, 3, 3.3) : 0)
    const andando = entre(t - anda.t, 0.06, 0.16, 0.5, 0.62) * (anda.de === anda.a ? 0 : 1)
    const cayo = !cama.v ? golpe(k, 0.5, 0.2) : 0
    const de = dePie(
      q,
      'q',
      {
        x: x + 3 * agacha,
        piso: 8,
        s: 0.43,
        r: 9 * agacha - 6 * empuja - 36 * va + 2.4 * Math.sin(ks * 9) * arriba + 1.1 * Math.sin(t * 1.5) * (1 - o),
        sube: vuelo + 4 * empuja - 3 * agacha - 4 * cayo + 6 * arriba * Math.abs(Math.sin(ks * 7.5)),
        f: x * PASO,
        a: 0.9 * andando,
      },
      {
        ...vive(t, 0),
        gira: 2 * agacha - 3 * empuja - 3 * jarras * entre(ks % 7, 1, 1.4, 4, 4.4),
        dy: 1.6 * gusto * Math.abs(Math.sin(t * 5)),
        mira: mirada({ x, y: -38, s: 0.43 }, ojos),
        ...cara({ g: mezcla(0.45, 0.95, gusto), e: 0.35 * empuja, abre: 0.42 * arriba, s: 0.4 * golpe(ks, 0.3, 0.5) }),
        feliz: Math.max(gusto * (c > 1.5 || arriba ? 1 : 0), 0),
      },
    )
    // las manos: en la horqueta, arriba de gusto o en la cintura
    let d = caidos(de, 1)
    let i = caidos(de, -1)
    if (v && palo.v) {
      const [dx, dy] = [v.punta[0] - v.toma[0], v.punta[1] - v.toma[1]]
      const m = Math.hypot(dx, dy)
      const en = (s) => [v.toma[0] + (dx / m) * s, v.toma[1] + (dy / m) * s]
      const trae = tramo(t - palo.t, -0.3, 0)
      d = hacia(d, en(6 + 12 * agacha), trae)
      i = hacia(i, en(-15), o * trae)
    }
    const alza = (lado) => [de.x + lado * (27 + 2 * Math.sin(ks * 17 + lado)), -113 - 3 * Math.cos(ks * 15 + lado)]
    d = hacia(hacia(d, alza(1), arriba), [de.x + 19, de.y], jarras)
    i = hacia(hacia(i, alza(-1), arriba), [de.x - 19, de.y], jarras)
    brazoA(q, 'qd', de, 1, d, arriba > 0.05 ? aMedias(PALMA, arriba) : quieto)
    brazoA(q, 'qi', de, -1, i, arriba > 0.05 ? aMedias(PALMA, arriba) : quieto)
  }

  function pintaHamaca(q) {
    const k = t - cama.t
    const hay = cama.v ? rebota(tramo(k, 0.02, 0.28)) : 1 - acelera(tramo(k, 0.16, 0.38))
    const el = q('ham')
    const si = hay > 0.01
    if (el._si !== si) {
      el._si = si
      for (const n of ['ham', 'hc0', 'hc1']) duerme(q(n), !si)
    }
    if (!si) return
    const b = Math.max(0, k - BRINCO)
    const cede = cama.v ? 11 * Math.exp(-3 * b) * Math.cos(b * 11) * tramo(k, BRINCO - 0.04, BRINCO + 0.06) : 8 * salto(tramo(k, 0, 0.24))
    const vaiven = Math.sin(t * 1.5)
    const m = { x: 3 * vaiven, y: cede + 0.8 * Math.cos(t * 3), r: 1.9 * vaiven, ox: 0, oy: AMARRE, sy: hay }
    pon(el, m)
    // sus hilos: del poste al nudo, que se mece
    const g = (m.r * Math.PI) / 180
    for (const lado of [-1, 1]) {
      const [x, y] = [lado * NUDO[0], (NUDO[1] - AMARRE) * hay]
      const nudo = (dx, dy) => [m.x + x * Math.cos(g) - y * Math.sin(g) + dx * lado, AMARRE + m.y + x * Math.sin(g) + y * Math.cos(g) + dy]
      const poste = [lado * POSTE, AMARRE]
      forma(q(lado < 0 ? 'hc0' : 'hc1'), [nudo(-6, -5), nudo(-6, -5), poste, poste, nudo(0, 0), nudo(0, 0), poste, poste])
    }
    const dentro = cama.v ? k >= BRINCO : k < 0.12
    if (el._yo !== dentro) {
      el._yo = dentro
      for (const n of ['hW', 'hia', 'him', 'hda', 'hdm', 'pies']) duerme(q(n), !dentro)
    }
    if (!dentro) return
    const ve0 = reduced ? 0 : entre(t % 9, 5.4, 5.8, 7.8, 8.2) // abre los ojos y ve sus meses
    const de = busto(q, 'h', { x: 0, y: -25, s: 0.43, r: -36 }, { ...vive(t, 0), gira: 15 + 2 * vaiven - 4 * ve0, mira: [1.6, -3], ...cara({ g: 0.95, s: 0.6 * golpe(k, BRINCO, 0.5) }), feliz: 1 - Math.max(ve0, golpe(k, BRINCO, 0.4)) }, true)
    mano(q, 'hi', de, -1, [-37, -68], PUNO, 1, 17)
    mano(q, 'hd', de, 1, [-22, -72], PUNO, -1, 17)
    pon(q('pies'), { x: 62, y: -48, r: 4 * Math.sin(t * 3) })
  }

  // ── La manta con su nombre ──
  function pintaManta(q) {
    const k = t - suya.t - (suya.v ? 0.16 : 0)
    const si = suya.v ? k > 0 : k < 0.36
    ve(q('manta'), si ? 1 : 0)
    if (!si) return
    const sube = suya.v ? cae(k) : acelera(tramo(k, 0, 0.34))
    // cae enrollada y se abre
    pon(q('manta'), { x: 0, y: alto(0, 0) - 210 * sube, sy: suya.v ? mezcla(0.13, 1, rebota(tramo(k, CAE, CAE + 0.36))) : 1, r: 0.5 * Math.sin(t * 1.1) })
    forma(q('mantaF'), orilla(t, suya.v ? Math.exp(-2 * Math.max(0, k - CAE)) : 0))
    pon(q('nombre'), { y: 0.7 * Math.sin(t * 2.2), r: 0.35 * Math.sin(t * 1.7) })
  }
  /** Escribe el nombre lo más grande que quepa, en uno o dos renglones. */
  function rotula(q) {
    const el = q('nombre')
    const palabras = negocio.toUpperCase().trim().split(/\s+/).filter(Boolean)
    if (!palabras.length) return
    const mide = (s) => {
      el.textContent = s
      el.setAttribute('font-size', 50)
      return el.getComputedTextLength?.() || s.length * 22
    }
    let mejor = null
    for (let i = 0; i < Math.min(palabras.length, 6); i++) {
      const lineas = [palabras.slice(0, i || palabras.length), i ? palabras.slice(i) : []].map((x) => x.join(' ')).filter(Boolean)
      const letra = Math.min((50 * (MW - 26)) / Math.max(...lineas.map(mide)), lineas.length > 1 ? 31 : 46)
      if (!mejor || letra * (lineas.length > 1 ? 1.25 : 1) > mejor.letra * (mejor.lineas.length > 1 ? 1.25 : 1)) mejor = { lineas, letra }
    }
    el.textContent = ''
    el.setAttribute('font-size', mejor.letra.toFixed(1))
    const alza = mejor.letra * 0.98
    mejor.lineas.forEach((s, i) => {
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'tspan')
      r.setAttribute('x', 0)
      r.setAttribute('y', (MH / 2 + 1 + mejor.letra * 0.35 + (i - (mejor.lineas.length - 1) / 2) * alza).toFixed(1))
      r.textContent = s
      el.append(r)
    })
  }

  function pintaGato(q, v) {
    const p = tramo(t - salta.t, 0, 0.42)
    const [x, y] = hacia(salta.de, salta.a, suave(p))
    const susto = Math.max(salto(p), v && palo.v ? golpe(v.c, ENGANCHA - 0.06, 0.8) : 0)
    const brinca = v && palo.v ? 9 * salto(tramo(v.c, ENGANCHA - 0.04, ENGANCHA + 0.3)) : 0
    const mece = cama.v && p >= 1 ? 3 * Math.sin(t * 1.5) * 0.4 : 0
    mueveGato(q, t, { n: 'gt', x: x + mece, y: y - 34 * salto(p) - brinca, s: 0.86, susto, voltea: cama.v ? 0.3 : 1 })
  }

  /** A dónde ve. Voltea, no brinca. */
  function sigue(v) {
    const texto = calle.vertical() ? [20, 60] : [-190, -90]
    let a = texto
    if (suya.v) a = (t - suya.t) % 7 < 4.4 ? [30, -190] : texto
    else if (v && palo.v) a = v.c < 0.64 ? [CANASTA, -10] : v.c < 2 ? v.punta : texto
    const p = reduced ? 1 : 1 - Math.exp(-Math.abs(t - visto) * 11)
    ojos = [mezcla(ojos[0], a[0], p), mezcla(ojos[1], a[1], p)]
    visto = t
  }

  /** Suena una vez, cuando la escena cruza ese segundo. */
  function suena() {
    const u = t - en
    const alCruzar = (seg, id, x) => antes < seg && u >= seg && sonido.toca(id, x)
    if (est === 1) {
      const p = palo.t - en // solo el primer mes: los demás, en silencio
      alCruzar(p + PRENDE, 'toc', { vol: 0.6 })
      alCruzar(p + PRENDE + 0.18, 'anota', { vol: 0.4 })
    } else if (est === 'suyo') {
      alCruzar(0.16 + CAE, 'golpe', { vol: 0.4, tono: 4 })
      alCruzar(0.62, 'logo', { vol: 0.75 })
    } else hojas.forEach((h, i) => h.v && h.t > en - 0.01 && alCruzar(h.t - en + CAE, 'toc', { vol: 0.42, tono: ESCALA[i] }))
    antes = u
  }

  function paso(q, s) {
    if (reduced) t = 60
    else if (reloj.t < ENTRA) {
      t = reloj.t
      desde = null
    } else t = ENTRA + s - (desde ??= s)
    const kp = t - palo.t
    // el mes a mes: mientras dura, y un momento después de que lo deja
    const v = palo.v ? (kp > -0.34 ? vuelta(kp) : null) : palo.k >= 0 && kp < 0.95 ? vuelta(palo.k) : null
    const colgado = v ? (v.f >= 0 ? elastico(tramo(v.f, 0, 0.9)) : v.pasada ? 1 - elastico(tramo(v.c, SUELTA, SUELTA + 0.4)) : 0) : 0
    cargas = [
      [...hojas.slice(0, 6).map((h, i) => [xDe(i), pesa(h, 1.1)]), [0, pesa({ v: suya.v, t: suya.t + (suya.v ? 0.16 : 0) }, 5)], [COLGADO, 6.5 * colgado * (palo.v ? 1 : 1 - elastico(tramo(kp, 0, 0.7)))]],
      hojas.slice(6).map((h, i) => [xDe(i), pesa(h, 1.1)]),
    ]
    calle.camara(q, t, mezcla(1.14, 1, suave(tramo(t, 0.1, 1.7))))
    calle.desliza(q('casas'), 0, 0, 0.6)
    const llega = reduced ? 1 : 1 - Math.exp(-Math.abs(t - visto) * 3.2)
    sol = sol.map((v, i) => mezcla(v, SOLES[est][i], llega))
    const [sx, sy] = calle.aPantalla(sol)
    pon(q('luna'), { x: sx, y: sy, sx: calle.z1 * 0.74 })
    sigue(v)
    pintaSogas(q)
    pintaHojas(q)
    pintaPalo(q, v)
    pintaManta(q)
    pintaHamaca(q)
    pintaDueno(q, v)
    pon(q('canasta'), { x: CANASTA, y: 3, sx: 1 + (v && palo.v ? 0.08 * golpe(v.c, 0.5, 0.3) : 0), sy: 1 - (v && palo.v ? 0.12 * golpe(v.c, 0.5, 0.3) : 0) })
    pintaGato(q, v)
    if (!reduced) suena()
  }

  const calle = creaCalle(cont, {
    negocio,
    // de los pies a la soga, con los dos postes
    cuadro: () => [240, 228, 15],
    dibuja,
    paso,
    coloca(q) {
      for (let i = 0; i < 3; i++) pon(q('ce' + i), { x: -150 + (i - 1) * P_CERRO * 0.6, y: 112, sx: 0.6 })
      for (let i = 0; i < 4; i++) pon(q('ca' + i), { x: -86 + (i - 2) * P_CALLE * 0.5, y: -2, sx: 0.5 })
      hojas.forEach((_, i) => (q(`m${i}t`).textContent = MESES[(mes0 + i) % 12]))
    },
    alMontar(q) {
      manco(q, 'q')
      manco(q, 'h')
      rotula(q)
      document.fonts?.ready?.then(() => rotula(q))
    },
  })
  calle.encuadra()

  return {
    encuadra: calle.encuadra,
    get modo() {
      return est
    },
    /** 1, 6 o 12 meses, o 'suyo'. */
    elige(id) {
      if (id === est) return
      const venia = cama.v
      if (palo.v) palo.k = t - palo.t // en qué iba, para que de ahí se lo lleve el aire
      const ya = reduced ? -60 : t // sin movimiento, todo pasó hace rato
      ;[est, en, antes] = [id, ya, -1]
      const pasaA = (x, v, espera = 0) => x.v !== v && Object.assign(x, { v, t: ya + espera })
      pasaA(cama, acostado(id))
      pasaA(suya, id === 'suyo')
      pasaA(segunda, id === 12)
      pasaA(palo, id === 1, id === 1 ? 0.62 : 0) // cae cuando él ya está en su lugar
      let n = 0
      hojas.forEach((h, i) => {
        const v = acostado(id) && i < id
        if (h.v === v) return
        const nunca = !v && t < h.t // ni llegó a caer
        h.v = v
        h.t = nunca ? -60 : ya + (v ? 0.16 + 0.075 * n : 0.03 * n)
        n++
      })
      const a = id === 'suyo' ? CENTRO : LADO
      Object.assign(anda, venia ? { de: a, a, t: -60 } : { de: anda.a, a, t: ya })
      const g = cama.v ? echado : [95, 7]
      if (salta.a !== g && venia !== cama.v) salta = { de: salta.a, a: g, t: ya + (cama.v ? 0.62 : 0) }
      if (reduced) calle.encuadra()
    },
  }
}
