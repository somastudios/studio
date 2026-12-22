// Los sonidos de Soma, hechos con cuentas: aquí no hay ni un archivo de audio.
//
// Cada sonido es una PARTITURA (qué voz, qué nota, en qué segundo y con cuánta fuerza) y se toca
// con uno de tres JUEGOS de voces: madera, burbuja o cristal. Los tres tocan lo mismo, así que al
// comparar se compara el timbre. De la misma partitura salen el audio y el MIDI.
//
//   hace('toc', 'madera') → { izq, der, sr }   dos Float32Array listos para sonar
//
// No toca la pantalla ni el navegador: corre igual en la app, en la página para elegir y en Node.
// Todo está en re mayor (re, mi, fa#, la, si): dos sonidos que se encimen nunca chocan.

export const JUEGOS = ['madera', 'burbuja', 'cristal']

const TAU = Math.PI * 2
let sr = 44100 // lo fija hace(); el motor es de un solo hilo

// ── Cuentas chicas ──
const tope = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const suave = (u) => tope(u) ** 2 * (3 - 2 * tope(u))
const geo = (a, b, u) => a * (b / a) ** u
export const hz = (nota) => 440 * 2 ** ((nota - 69) / 12)
/** Azar con semilla: el mismo sonido sale idéntico cada vez. */
function azar(semilla) {
  let s = semilla >>> 0 || 1
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
}
const hoja = (seg) => new Float32Array(Math.max(1, Math.ceil(seg * sr)))
function aUno(x) {
  let m = 0
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]))
  if (m) for (let i = 0; i < x.length; i++) x[i] /= m
  return x
}
/** Junta varias piezas: [volumen, pieza, segundo]. */
function junta(...xs) {
  const o = new Float32Array(Math.max(...xs.map(([, b, en = 0]) => b.length + Math.round(en * sr))))
  for (const [v, b, en = 0] of xs) {
    const d = Math.round(en * sr)
    for (let i = 0; i < b.length; i++) o[i + d] += v * b[i]
  }
  return aUno(o)
}

// ── Piezas ──

/** Algo sólido que suena al pegarle: cada parcial es [proporción, volumen, lo que tarda en morir]. */
function modos(f, partes, { ataque = 0.0007, baja = 0, tau = 0.02 } = {}) {
  const o = hoja(Math.max(...partes.map((p) => p[2])))
  for (const [r, v, t60] of partes) {
    if (f * r > sr * 0.45) continue
    const k = Math.exp(-6.91 / (t60 * sr))
    const n = Math.min(o.length, Math.ceil(t60 * sr))
    let g = v
    let fase = 0
    const paso = (TAU * f * r) / sr
    for (let i = 0; i < n; i++) {
      const t = i / sr
      fase += baja ? paso * (1 + baja * Math.exp(-t / tau)) : paso
      o[i] += g * Math.min(1, t / ataque) * Math.sin(fase)
      g *= k
    }
  }
  return aUno(o)
}

/** Ruido que pasa por un filtro que se mueve. `corte(u)` va de 0 a 1 a lo largo de la pieza. */
function ruido(seg, corte, volumen, { q = 1, tipo = 'banda', semilla = 7 } = {}) {
  const o = hoja(seg)
  const r = azar(semilla)
  let a = 0
  let b = 0
  const k = 1 / q
  for (let i = 0; i < o.length; i++) {
    const u = i / o.length
    const g = Math.tan((Math.PI * Math.min(corte(u), sr * 0.42)) / sr)
    const a1 = 1 / (1 + g * (g + k))
    const x = r()
    const v3 = x - b
    const v1 = a1 * a + g * a1 * v3
    const v2 = b + g * a1 * a + g * g * a1 * v3
    a = 2 * v1 - a
    b = 2 * v2 - b
    o[i] = (tipo === 'bajo' ? v2 : tipo === 'alto' ? x - k * v1 - v2 : k * v1) * volumen(u)
  }
  return aUno(o)
}
/** El roce de un golpe: ruido cortísimo. */
const roce = (seg, f, q = 1.1, semilla = 3) => ruido(seg, () => f, (u) => Math.min(1, u * 40) * Math.exp(-5 * u) * (1 - u), { q, semilla })
/** Una campana de volumen con la punta en `donde`. */
const loma = (donde, sube = 1.6, baja = 1.8) => (u) => (u < donde ? suave(u / donde) ** sube : suave((1 - u) / (1 - donde)) ** baja)
const viaje = (de, pico, a, donde) => (u) => (u < donde ? geo(de, pico, suave(u / donde)) : geo(pico, a, suave((u - donde) / (1 - donde))))

/** Una gota: un seno que llega a su nota resbalando desde `desde` semitonos. */
function gota(f, { t60 = 0.3, desde = -5, tau = 0.016, arm = 0.14, cae = 0, ataque = 0.0016 } = {}) {
  const o = hoja(t60)
  let fase = 0
  for (let i = 0; i < o.length; i++) {
    const t = i / sr
    fase += (TAU * f * 2 ** ((desde * Math.exp(-t / tau) + cae * (t / t60)) / 12)) / sr
    const g = Math.exp((-6.91 * t) / t60) * Math.min(1, t / ataque)
    o[i] = g * (Math.sin(fase) + arm * Math.sin(2 * fase) * Math.exp(-t / 0.05))
  }
  return aUno(o)
}

/** Una cuerda jalada (Karplus-Strong). `doblez(t)` mueve su afinación mientras suena. */
function cuerda(f, { t60 = 0.8, brillo = 0.5, doblez = () => 1, semilla = 11 } = {}) {
  const o = hoja(t60)
  const largo = Math.ceil((sr / f) * 2) + 4
  const pista = new Float32Array(largo)
  const r = azar(semilla)
  const g = 10 ** (-3 / (f * t60))
  const pulso = Math.round(sr / f)
  let antes = 0
  let lp = 0
  for (let i = 0; i < o.length; i++) {
    const atras = sr / (f * doblez(i / sr)) - 0.5
    const e = Math.floor(atras)
    const x = atras - e
    const leido = pista[(i - e + largo * 4) % largo] * (1 - x) + pista[(i - e - 1 + largo * 4) % largo] * x
    const s = (leido * (1 + brillo) + antes * (1 - brillo)) / 2
    antes = leido
    lp += (0.25 + 0.7 * brillo) * ((i < pulso ? r() : 0) - lp)
    pista[i % largo] = s * g + lp
    o[i] = pista[i % largo]
  }
  return aUno(o)
}

/** Algo que rechina: se atora y se suelta muchas veces por segundo dentro de un cuerpo de madera. */
function rechina(seg, { ritmo, cuerpo, volumen, semilla = 5, flojo = 0.14 }) {
  const n = Math.ceil(seg * sr)
  const pulsos = hoja(seg + 0.06)
  const r = azar(semilla)
  let fase = 0
  for (let i = 0; i < n; i++) {
    const u = i / n
    fase += (ritmo(u) * (1 + flojo * r())) / sr
    if (fase >= 1) {
      fase -= 1
      pulsos[i] = (0.75 + 0.25 * r()) * volumen(u)
    }
  }
  const o = new Float32Array(pulsos.length)
  for (const [f, t60, v] of cuerpo) {
    const R = Math.exp(-6.91 / (t60 * sr))
    const c = 2 * R * Math.cos((TAU * f) / sr)
    let y1 = 0
    let y2 = 0
    for (let i = 0; i < o.length; i++) {
      const y = pulsos[i] + c * y1 - R * R * y2
      y2 = y1
      y1 = y
      o[i] += v * y * Math.sin((TAU * f) / sr)
    }
  }
  return aUno(o)
}

/** Un tono que resbala de `f0` a `f1`. `parciales` son [proporción, volumen]. */
function resbala(seg, f0, f1, volumen, { parciales = [[1, 1]], tiembla = [0, 0, 0], curva = 1 } = {}) {
  const o = hoja(seg)
  const fases = parciales.map(() => 0)
  let ft = 0
  const [t0, t1, cuanto] = tiembla
  for (let i = 0; i < o.length; i++) {
    const u = i / o.length
    const f = geo(f0, f1, u ** curva)
    ft += (TAU * (t0 + (t1 - t0) * u)) / sr
    let s = 0
    for (let j = 0; j < fases.length; j++) {
      fases[j] += (TAU * f * parciales[j][0]) / sr
      s += parciales[j][1] * Math.sin(fases[j])
    }
    o[i] = s * volumen(u) * (1 - cuanto * (0.5 + 0.5 * Math.sin(ft)))
  }
  return aUno(o)
}

/** Aprieta la onda: le saca armónicos a lo grave, para que se oiga en la bocina de una tableta. */
function aprieta(x, k) {
  const m = Math.tanh(k)
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(k * x[i]) / m
  return x
}

// ── Las voces de cada juego ──
// nota: canta · golpe: seco y corto · puerta: golpe con peso · hilo: el tirón
// tensa: algo que se estira · aire: lo que pasa volando · abre: la fachada

const PENTA = [74, 78, 81, 83, 86, 90] // re, fa#, la, si, re, fa#

const VOZ = {
  madera: {
    sala: { mezcla: 0.11, t60: 0.24, tam: 1 },
    nota: (f, { t60 = 0.55 }) => junta([1, modos(f, [[1, 1, t60], [3.93, 0.3, t60 * 0.26], [9.3, 0.1, 0.045]])], [0.2, roce(0.014, 2600)]),
    golpe: (f, { t60 = 0.075 }) => junta([1, modos(f, [[1, 1, t60], [1.47, 0.55, t60 * 0.75], [2.09, 0.4, t60 * 0.55], [2.9, 0.25, t60 * 0.4], [4.1, 0.14, 0.02]], { baja: 0.07, tau: 0.006 })], [0.3, roce(0.008, Math.min(7000, f * 3))]),
    // los nudillos no caen todos juntos: el segundo llega 5 ms después
    puerta: (f) => {
      const uno = modos(f, [[1, 1, 0.13], [1.62, 0.85, 0.1], [2.35, 0.65, 0.08], [3.4, 0.45, 0.055], [5.2, 0.28, 0.03]], { baja: 0.12, tau: 0.008 })
      return junta([1, uno], [0.4, uno, 0.005], [0.3, roce(0.012, 1500, 0.8)])
    },
    hilo: (f, { t60 = 0.7, cae = 0 }) => {
      const x = cuerda(f * 2, { t60, brillo: 0.35, doblez: (t) => (1 + 0.16 * Math.exp(-t / 0.035) + 0.012 * Math.sin(TAU * 9 * t) * Math.exp(-t / 0.25)) * 2 ** ((cae * suave(t / t60)) / 12) })
      return junta([1, x], [0.5, modos(f * 3, [[1, 1, 0.09], [1.9, 0.6, 0.06]])])
    },
    tensa: (f, { seg = 0.3, a = 12 }) => rechina(seg, { ritmo: (u) => geo(42, 42 * 2 ** (a / 9), u), cuerpo: [[f * 2, 0.02, 1], [f * 3.3, 0.014, 0.8], [f * 5.1, 0.01, 0.6]], volumen: (u) => u ** 1.4 * suave((1 - u) / 0.04) }),
    aire: (f, { seg = 0.9, donde = 0.5 }) => ruido(seg, viaje(f * 0.7, f * 2.6, f * 1.1, donde), loma(donde), { q: 0.9 }),
    abre: (f, { seg = 0.92 }) =>
      junta(
        [1, rechina(seg, { ritmo: (u) => 15 + 30 * Math.sin(Math.PI * tope(u * 1.05)) ** 2, cuerpo: [[f * 2.1, 0.05, 1], [f * 3.5, 0.035, 0.8], [f * 6.2, 0.022, 0.55], [f * 9.5, 0.014, 0.3]], volumen: loma(0.5, 0.8, 0.9), flojo: 0.5 })],
        [0.5, ruido(seg, viaje(300, 1500, 500, 0.55), loma(0.55), { q: 0.8 })],
      ),
  },
  burbuja: {
    sala: { mezcla: 0.13, t60: 0.34, tam: 1.25 },
    nota: (f, { t60 = 0.55 }) => junta([1, gota(f, { t60: t60 * 0.8, desde: -5, tau: 0.014, arm: 0.2 })], [0.45, gota(f * 1.003, { t60: t60 * 0.7, desde: -5, tau: 0.018, arm: 0 })], [0.16, gota(f * 2, { t60: 0.09, desde: -7, tau: 0.01, arm: 0 })]),
    golpe: (f, { t60 = 0.075 }) => gota(f * 0.8, { t60: t60 * 1.15, desde: -14, tau: 0.011, arm: 0.1 }),
    puerta: (f) => junta([1, aprieta(gota(f * 1.5, { t60: 0.2, desde: 13, tau: 0.017, arm: 0.2, ataque: 0.0009 }), 1.9)], [0.35, gota(f * 4, { t60: 0.05, desde: -9, tau: 0.01 })]),
    hilo: (f, { t60 = 0.7, cae = 0 }) => {
      const o = hoja(t60)
      let fase = 0
      for (let i = 0; i < o.length; i++) {
        const t = i / sr
        fase += (TAU * f * 2 * (1 + 0.34 * Math.exp(-t / 0.045) + 0.075 * Math.sin(TAU * 12 * t) * Math.exp(-t / 0.17)) * 2 ** ((cae * suave(t / t60)) / 12)) / sr
        o[i] = Math.tanh(2.1 * Math.sin(fase) + 0.5 * Math.sin(2 * fase)) * Math.exp((-5.6 * t) / t60) * Math.min(1, t / 0.002, (t60 - t) / 0.06)
      }
      return aUno(o)
    },
    tensa: (f, { seg = 0.3, a = 12 }) => resbala(seg, f * 2, f * 2 * 2 ** (a / 12), (u) => u ** 1.2 * suave((1 - u) / 0.05), { parciales: [[1, 1], [2, 0.22], [3, 0.08]], tiembla: [18, 44, 0.55], curva: 1.3 }),
    aire: (f, { seg = 0.9, donde = 0.5 }) => ruido(seg, viaje(f * 0.45, f * 2, f * 0.5, donde), loma(donde, 1.5, 1.5), { q: 3.2, tipo: 'bajo', semilla: 19 }),
    abre: (f, { seg = 0.92 }) =>
      junta(
        [1, ruido(seg, viaje(220, 1700, 420, 0.6), loma(0.58, 1.4, 1.4), { q: 3.6, tipo: 'bajo', semilla: 23 })],
        [0.42, resbala(seg, f * 2, f * 4.5, loma(0.55, 1.2, 1.4), { parciales: [[1, 1], [2, 0.15]], curva: 1.2 })],
        ...[0, 1, 2].map((i) => [0.34 + 0.06 * i, gota(hz([78, 81, 86][i]), { t60: 0.16, desde: -9, tau: 0.014 }), seg * (0.56 + 0.13 * i)]),
      ),
  },
  cristal: {
    sala: { mezcla: 0.2, t60: 0.95, tam: 1.6 },
    nota: (f, { t60 = 0.55 }) => junta([1, modos(f, [[1, 1, t60 * 1.5], [2, 0.16, t60], [2.756, 0.24, t60 * 0.42], [5.404, 0.13, 0.11], [8.93, 0.06, 0.05]], { ataque: 0.0012 })], [0.1, roce(0.006, 7200)]),
    golpe: (f, { t60 = 0.075 }) => junta([1, modos(f * 1.5, [[1, 1, t60 * 1.6], [2.756, 0.5, t60 * 0.8], [5.404, 0.28, 0.035], [8.93, 0.14, 0.02]])], [0.16, roce(0.005, 8200)]),
    puerta: (f) => junta([1, modos(f * 2.5, [[1, 1, 0.3], [2.32, 0.6, 0.16], [4.25, 0.36, 0.08], [6.63, 0.2, 0.045]])], [0.6, gota(f * 1.25, { t60: 0.14, desde: 8, tau: 0.012 })], [0.14, roce(0.008, 5200)]),
    hilo: (f, { t60 = 0.7, cae = 0 }) => cuerda(f * 4, { t60: t60 * 1.3, brillo: 0.86, semilla: 31, doblez: (t) => (1 + 0.07 * Math.exp(-t / 0.03) + 0.006 * Math.sin(TAU * 7 * t) * Math.exp(-t / 0.3)) * 2 ** ((cae * suave(t / t60)) / 12) }),
    tensa: (f, { seg = 0.3, a = 12 }) => resbala(seg, f * 4, f * 4 * 2 ** (a / 12), (u) => u ** 1.8 * suave((1 - u) / 0.05), { parciales: [[1, 1], [2.756, 0.3], [5.404, 0.1]], tiembla: [7, 15, 0.35], curva: 1.4 }),
    aire: (f, { seg = 0.9, donde = 0.5 }) => ruido(seg, viaje(f * 3.2, f * 8.5, f * 5, donde), loma(donde, 1.7, 1.5), { q: 1.5, semilla: 41 }),
    // las seis notas salen al ritmo en que se abren las hojas: despacio, rápido, despacio
    abre: (f, { seg = 0.92 }) =>
      junta(
        ...PENTA.map((n, i) => {
          const p = (i + 0.4) / PENTA.length
          const u = p < 0.5 ? (p / 4) ** (1 / 3) : 1 - ((1 - p) / 4) ** (1 / 3)
          return [0.5 + 0.1 * i, modos(hz(n), [[1, 1, 0.7], [2.756, 0.24, 0.2], [5.404, 0.12, 0.08]], { ataque: 0.0015 }), seg * u]
        }),
        [0.3, ruido(seg, viaje(f * 14, f * 40, f * 22, 0.55), loma(0.55), { q: 1.3, semilla: 43 })],
      ),
  },
}

// ── Las partituras ──
// [voz, nota MIDI, segundo, fuerza, lo propio de esa voz]. `nivel` es qué tan fuerte se oye al
// final, en dB: todos los juegos quedan iguales de fuertes. `largo` corta lo que ya no se oye.

const S1 = 60 / 132 / 4 // semicorchea a 132, la de «Se suelta»
const S3 = 60 / 108 / 4 // semicorchea a 108, la de «En orden»

/** Las melodías del logo. La nota que manda es la última de «sube»: cae cuando el aro llega a su sitio. */
export const MELODIAS = {
  suelta: [
    ['nota', 74, 0, 0.74, { t60: 0.35 }],
    ['nota', 76, S1, 0.8, { t60: 0.35 }],
    ['nota', 86, 2 * S1, 1, { t60: 1.5 }],
    ['nota', 62, 2 * S1, 0.5, { t60: 1.2 }],
    ['nota', 69, 2 * S1, 0.34, { t60: 1.2 }],
  ],
  punto: [
    ['nota', 81, 0, 0.88, { t60: 0.3 }],
    ['nota', 81, 0.142, 0.62, { t60: 0.3 }],
    ['nota', 86, 0.25, 1, { t60: 1.5 }],
    ['nota', 62, 0.25, 0.5, { t60: 1.2 }],
    ['nota', 69, 0.25, 0.34, { t60: 1.2 }],
  ],
  seis: [
    ['nota', 74, 0, 0.72, { t60: 0.35 }],
    ['nota', 76, S1, 0.78, { t60: 0.35 }],
    ['nota', 86, 2 * S1, 1, { t60: 0.9 }],
    ['nota', 62, 2 * S1, 0.46, { t60: 1 }],
    ['nota', 81, 6 * S1, 0.72, { t60: 0.5 }],
    ['nota', 78, 7 * S1, 0.7, { t60: 0.5 }],
    ['nota', 74, 9 * S1, 0.86, { t60: 1.6 }],
    ['nota', 57, 9 * S1, 0.4, { t60: 1.4 }],
  ],
}

export const SONIDOS = {
  toque: { nivel: -27, partitura: [['golpe', 86, 0, 1]] },
  // los de las escenas en 3D de las demos
  campana: { nivel: -17, partitura: [['golpe', 98, 0, 0.5], ['nota', 98, 0, 1, { t60: 1.9 }], ['nota', 105, 0.002, 0.42, { t60: 1.1 }], ['nota', 110, 0.004, 0.2, { t60: 0.6 }]] },
  impresora: { nivel: -30, partitura: [['golpe', 84, 0, 1], ['aire', 88, 0, 0.6, { seg: 0.05, donde: 0.3 }]] },
  vacia: { nivel: -21, partitura: [['nota', 78, 0, 0.6, { t60: 0.2 }], ['hilo', 62, 0.2, 0.9, { t60: 0.3, cae: -7 }], ['hilo', 57, 0.42, 1, { t60: 0.4, cae: -9 }]] },
  llena: { nivel: -21, partitura: [['nota', 69, 0, 0.6, { t60: 0.2 }], ['hilo', 62, 0.16, 0.9, { t60: 0.3, cae: 7 }], ['nota', 74, 0.36, 0.9, { t60: 0.5 }]] },
  gis: { nivel: -28, partitura: [['golpe', 95, 0, 0.5], ['aire', 96, 0, 1, { seg: 0.3, donde: 0.35 }], ['aire', 95, 0.17, 0.7, { seg: 0.24, donde: 0.4 }]] },
  // una moneda sobre otra: la nota y, un poco desafinado, el canto del metal
  moneda: { nivel: -23, partitura: [['nota', 88, 0, 1, { t60: 0.24 }], ['nota', 96, 0.002, 0.42, { t60: 0.13 }], ['nota', 103, 0.001, 0.2, { t60: 0.07 }], ['golpe', 98, 0, 0.5]] },
  cambia: { nivel: -31, partitura: [['aire', 74, 0, 1, { seg: 1, donde: 0.54 }], ['nota', 62, 0.5, 0.16, { t60: 0.4 }]] },
  toc: { nivel: -17, partitura: [['puerta', 57, 0, 1], ['puerta', 58, 0.18, 0.8]] },
  fachada: { nivel: -22, partitura: [['abre', 50, 0, 1, { seg: 0.95 }], ['golpe', 62, 0.93, 0.34], ['golpe', 61, 0.98, 0.26]] },
  voltean: { nivel: -18, partitura: [['nota', 81, 0, 0.7, { t60: 0.22 }], ['nota', 86, 0.07, 1, { t60: 0.5 }], ['golpe', 93, 0.07, 0.3]] },
  hilo: { nivel: -17, partitura: [['tensa', 62, 0, 0.5, { seg: 0.2, a: 9 }], ['hilo', 50, 0.19, 1, { t60: 0.8 }], ['golpe', 74, 0.19, 0.42]] },
  flojo: { nivel: -23, partitura: [['hilo', 57, 0.2, 0.9, { t60: 0.5, cae: -10 }], ['golpe', 62, 0.62, 0.45]] },
  apaga: { nivel: -19, partitura: [['golpe', 88, 0, 0.9], ['golpe', 79, 0.055, 1], ['nota', 62, 0.06, 0.34, { t60: 0.32 }]] },
  golpe: { nivel: -15, partitura: [['puerta', 50, 0, 1], ['hilo', 57, 0.004, 0.36, { t60: 0.5 }], ['golpe', 81, 0, 0.35]] },
  tuerce: { nivel: -22, partitura: [['tensa', 57, 0, 1, { seg: 0.34, a: 19 }]] },
  suelta: {
    nivel: -17,
    partitura: [['golpe', 93, 0, 0.8], ['aire', 86, 0, 0.45, { seg: 0.3, donde: 0.12 }], ['nota', 74, 0.02, 0.8, { t60: 0.6 }], ['nota', 81, 0.09, 0.6, { t60: 0.6 }], ['nota', 86, 0.16, 0.52, { t60: 0.9 }]],
  },
  aro: { nivel: -21, partitura: [['nota', 86, 0, 1, { t60: 0.8 }], ['nota', 93, 0.012, 0.4, { t60: 0.5 }]] },
  logo: { nivel: -15, partitura: MELODIAS.suelta },
  luz: { nivel: -25, partitura: [['golpe', 90, 0, 0.6], ['golpe', 88, 0.11, 0.45], ['golpe', 86, 0.3, 1], ['nota', 74, 0.31, 0.5, { t60: 0.5 }]] },
  entra: { nivel: -21, partitura: [['aire', 69, 0, 0.8, { seg: 0.95, donde: 0.82 }], ['nota', 74, 0.8, 0.7, { t60: 0.7 }], ['nota', 81, 0.85, 0.55, { t60: 0.8 }]] },
  anota: { nivel: -19, partitura: [['nota', 78, 0, 0.8, { t60: 0.35 }], ['nota', 81, 0.09, 1, { t60: 0.7 }]] },
  // un tirón de cortina metálica: la carraca de las tablillas y el tope
  cortina: { nivel: -21, partitura: [...[0, 0.03, 0.058, 0.084, 0.108, 0.13, 0.15].map((s, i) => ['golpe', 88 - i * 2, s, 0.42 + i * 0.07]), ['aire', 62, 0, 0.5, { seg: 0.2, donde: 0.7 }], ['puerta', 52, 0.185, 0.8]] },
  sello: { nivel: -16, partitura: [['puerta', 45, 0, 1], ['golpe', 74, 0.002, 0.5], ['nota', 81, 0.17, 0.42, { t60: 0.5 }], ['nota', 86, 0.26, 0.5, { t60: 1 }]] },
  gracias: {
    nivel: -17,
    partitura: [['nota', 81, 0, 0.8, { t60: 0.7 }], ['nota', 78, 2 * S3, 0.76, { t60: 0.7 }], ['nota', 74, 4 * S3, 1, { t60: 1.7 }], ['nota', 62, 4 * S3, 0.42, { t60: 1.5 }], ['nota', 69, 4 * S3, 0.28, { t60: 1.4 }]],
  },
}

/** La sala: un cuarto chico, para que nada suene pegado a la bocina. Cuatro retardos que se cruzan. */
function sala(x, { mezcla, t60, tam }) {
  const cola = Math.ceil(t60 * 0.8 * sr)
  const izq = new Float32Array(x.length + cola)
  const der = new Float32Array(x.length + cola)
  const ms = [13.1, 17.9, 23.3, 29.7].map((m) => Math.round((m * tam * sr) / 1000))
  const lin = ms.map((m) => new Float32Array(m))
  const g = ms.map((m) => 10 ** ((-3 * m) / (t60 * sr)))
  const lp = [0, 0, 0, 0]
  const y = [0, 0, 0, 0]
  const pre = Math.round(0.004 * sr)
  for (let i = 0; i < izq.length; i++) {
    let suma = 0
    for (let j = 0; j < 4; j++) {
      lp[j] += 0.5 * (lin[j][i % ms[j]] - lp[j])
      y[j] = lp[j] * g[j]
      suma += y[j]
    }
    const seco = i < x.length ? x[i] : 0
    const entra = i >= pre && i - pre < x.length ? x[i - pre] : 0
    for (let j = 0; j < 4; j++) lin[j][i % ms[j]] = entra + y[j] - suma / 2
    izq[i] = seco + mezcla * (y[0] - y[2] + y[3])
    der[i] = seco + mezcla * (y[1] + y[2] - y[3])
  }
  return [izq, der]
}

/** Qué tan fuerte se oye, en dB: el pedacito de 50 ms más fuerte, sin contar lo muy grave. */
export function fuerza(izq, der = izq, r = 44100, piso = 200) {
  const v = Math.round(0.05 * r)
  const s = Math.round(0.01 * r)
  const k = Math.exp((-TAU * piso) / r)
  const pot = new Float64Array(Math.ceil(izq.length / s) + 1)
  let [a, b, c, d] = [0, 0, 0, 0]
  for (let i = 0; i < izq.length; i++) {
    a = k * (a + izq[i] - b)
    b = izq[i]
    c = k * (c + der[i] - d)
    d = der[i]
    pot[(i / s) | 0] += (a * a + c * c) / 2
  }
  let max = 0
  const n = Math.round(v / s)
  for (let i = 0; i < pot.length; i++) {
    let t = 0
    for (let j = 0; j < n && i + j < pot.length; j++) t += pot[i + j]
    max = Math.max(max, t)
  }
  return 10 * Math.log10(max / v + 1e-12)
}

/** Sintetiza un sonido. `partitura` permite tocar otra (las melodías del logo). */
export function hace(id, juego = 'madera', { muestras = 44100, partitura } = {}) {
  sr = muestras
  const s = SONIDOS[id]
  const voces = VOZ[juego]
  const notas = (partitura || s.partitura).map(([voz, nota, en, vol, x = {}]) => [vol, voces[voz](hz(nota), x), en])
  const seco = new Float32Array(Math.max(...notas.map(([, b, en]) => b.length + Math.round(en * sr))))
  for (const [v, b, en] of notas) {
    const d = Math.round(en * sr)
    for (let i = 0; i < b.length; i++) seco[i + d] += v * b[i]
  }
  // fuera lo muy grave: ninguna tableta lo toca y le quita fuerza a lo demás
  const k = Math.exp((-TAU * 70) / sr)
  let [a, b] = [0, 0]
  for (let i = 0; i < seco.length; i++) {
    a = k * (a + seco[i] - b)
    b = seco[i]
    seco[i] = a
  }
  const [izq, der] = sala(seco, voces.sala)
  // al mismo volumen que sus hermanos, con la punta redondeada si se pasa
  const g = 10 ** ((s.nivel - fuerza(izq, der, sr)) / 20)
  let fin = 0
  for (let i = 0; i < izq.length; i++) {
    izq[i] = Math.tanh(izq[i] * g * 0.95) / 0.95
    der[i] = Math.tanh(der[i] * g * 0.95) / 0.95
    if (Math.abs(izq[i]) + Math.abs(der[i]) > 4e-4) fin = i
  }
  const n = Math.min(izq.length, fin + Math.round(0.012 * sr))
  const baja = Math.round(0.012 * sr)
  for (let i = Math.max(0, n - baja); i < n; i++) {
    const u = (n - i) / baja
    izq[i] *= u
    der[i] *= u
  }
  return { izq: izq.slice(0, n), der: der.slice(0, n), sr }
}
