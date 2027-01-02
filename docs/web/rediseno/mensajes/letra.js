/* La letra de plumón. No es una fuente: cada letra son los trazos que da la mano, y se pintan con un plumón de punta cuadrada.
   Mayúscula de 0 a 100, renglón en 100, minúscula desde 44. Ninguna sale igual dos veces. */
;(() => {
  'use strict'
  const A = {
    A: [68, 'M36 0C30 28 16 70 3 100', 'M35 2C42 32 54 72 65 99', 'M14 68L56 63'],
    B: [58, 'M9 1L8 99', 'M3 5C30-5 51 4 49 24C47 41 27 47 9 48', 'M9 48C38 43 59 54 56 75C53 97 27 103 3 97'],
    C: [58, 'M55 17C44-4 18-4 8 30C-1 62 10 101 34 100C46 99 53 91 57 81'],
    D: [64, 'M9 1L8 99', 'M2 4C40-6 63 18 60 51C57 84 34 104 2 97'],
    E: [50, 'M9 1L8 97', 'M4 4L47 0', 'M9 49L39 45', 'M5 97L49 94'],
    F: [48, 'M9 1L8 101', 'M4 4L47 0', 'M9 50L38 46'],
    G: [66, 'M56 16C44-5 17-4 8 30C-1 64 11 101 37 99C52 97 58 82 57 59', 'M35 60L66 56'],
    H: [63, 'M9 0L7 100', 'M54-2L55 100', 'M8 53L55 48'],
    I: [17, 'M9 0L8 100'],
    J: [42, 'M34 0C36 36 38 70 30 89C23 104 8 101 2 86'],
    K: [58, 'M9 0L8 100', 'M52 0C40 20 24 40 9 55', 'M21 46C32 62 44 82 57 101'],
    L: [47, 'M9 0C9 36 8 68 7 96L47 93'],
    M: [82, 'M5 100L15 1', 'M15 1L39 74L65-1', 'M65-1L77 100'],
    N: [66, 'M8 101L9 1', 'M9 1L57 99', 'M57 99L58-2'],
    O: [70, 'M40 1C14-4 3 28 4 56C5 86 20 101 37 100C57 99 68 74 66 45C65 17 52-1 32 3'],
    P: [54, 'M9 1L8 101', 'M3 5C32-6 53 5 51 28C49 50 28 58 9 57'],
    Q: [72, 'M40 1C14-4 3 28 4 56C5 86 20 101 37 100C57 99 68 74 66 45C65 17 52-1 32 3', 'M42 74L70 110'],
    R: [59, 'M9 1L8 101', 'M3 5C32-6 53 5 51 28C49 50 28 58 9 57', 'M26 56C36 66 46 83 58 101'],
    S: [53, 'M48 15C40-5 11-4 8 20C5 45 47 46 48 73C49 102 12 106 3 85'],
    T: [58, 'M0 5L58 0', 'M30 3L29 101'],
    U: [64, 'M8 0C6 40 2 99 32 100C61 101 57 40 57 0'],
    V: [62, 'M3 0C12 34 22 70 31 100C40 66 50 32 60-2'],
    W: [88, 'M3 0C8 34 14 70 20 100L44 24L64 100C72 66 80 32 86-2'],
    X: [60, 'M5 0L56 101', 'M56-1L2 101'],
    Y: [60, 'M4 0C12 20 22 38 31 50', 'M58-2C48 28 36 64 25 101'],
    Z: [57, 'M5 4L54 0L4 97L57 94'],
    a: [50, 'M43 54C31 38 6 46 5 75C4 104 33 106 43 74', 'M44 47C42 70 41 94 51 100'],
    b: [50, 'M9 0L8 98', 'M8 68C18 40 50 42 48 74C46 105 18 106 8 90'],
    c: [45, 'M42 56C31 38 6 46 5 75C4 106 32 107 45 89'],
    d: [52, 'M43 56C30 38 5 47 5 76C5 106 33 105 43 76', 'M47 0C45 40 42 86 52 100'],
    e: [48, 'M6 75C22 76 43 71 42 58C40 40 8 38 5 74C3 106 32 107 47 89'],
    f: [34, 'M38 9C27-6 16 6 16 30L15 101', 'M1 49L34 45'],
    g: [50, 'M43 55C30 38 5 46 5 73C5 99 33 99 43 73', 'M45 46C46 82 47 130 24 134C12 135 4 128 2 118'],
    h: [50, 'M9 0L8 100', 'M8 68C18 40 42 40 42 65L43 101'],
    i: [17, 'M8 46L8 100', 'M9 20L10 23'],
    j: [26, 'M18 46C19 86 20 126 2 132', 'M19 20L20 23'],
    k: [46, 'M8 0L8 100', 'M40 46C30 56 20 66 9 74', 'M18 68C28 80 36 90 45 101'],
    l: [21, 'M9 0C8 40 6 82 10 94C12 102 18 101 23 95'],
    m: [76, 'M8 46L8 100', 'M8 66C16 40 37 40 38 64L38 99', 'M38 66C46 40 68 40 68 65L70 101'],
    n: [50, 'M8 46L8 100', 'M8 68C18 40 41 40 42 65L44 101'],
    o: [49, 'M28 45C8 42 3 64 5 80C8 104 36 105 44 82C50 60 42 43 22 47'],
    p: [50, 'M9 46L8 134', 'M8 68C18 40 50 42 48 74C46 105 18 106 8 90'],
    q: [50, 'M43 55C30 38 5 46 5 75C5 104 33 104 43 74', 'M45 46L44 134'],
    r: [36, 'M8 46L8 100', 'M8 68C15 48 27 41 38 50'],
    s: [42, 'M38 55C30 40 8 42 8 57C8 73 40 69 40 86C39 105 10 105 2 90'],
    t: [36, 'M17 16C14 50 10 86 18 96C24 103 32 101 37 94', 'M1 47L34 43'],
    u: [50, 'M8 46C5 82 9 103 25 101C38 99 42 74 42 47C41 74 42 94 50 101'],
    v: [46, 'M3 46L23 100L43 44'],
    w: [66, 'M3 46L18 100L33 56L48 100L63 44'],
    x: [44, 'M4 46L41 100', 'M41 45L3 101'],
    y: [48, 'M5 46C8 70 14 90 26 96', 'M44 45C38 80 28 120 6 134'],
    z: [44, 'M5 49L40 46L4 98L43 95'],
    0: [52, 'M30 1C8-2 3 30 4 56C5 88 16 101 27 100C43 98 49 72 48 45C47 16 38-1 24 3'],
    1: [30, 'M4 22L22 2L21 100'],
    2: [50, 'M4 22C10-6 46-6 44 24C42 52 16 76 4 98L48 95'],
    3: [50, 'M5 12C20-8 46 2 42 24C39 42 22 46 16 47C34 44 50 56 46 76C42 102 12 104 2 86'],
    4: [54, 'M36 0L4 68L52 64', 'M40 34L39 101'],
    5: [50, 'M46 1L12 4L9 44C28 34 50 46 47 70C44 102 10 104 2 86'],
    6: [49, 'M42 4C20 8 4 44 5 72C6 102 40 106 45 76C48 50 18 44 7 68'],
    7: [48, 'M3 4L48 0C34 30 24 64 18 101'],
    8: [50, 'M40 16C34-6 8-2 10 20C12 42 46 50 46 76C46 104 6 106 5 78C4 54 38 44 41 18'],
    9: [49, 'M44 30C38 54 6 54 6 28C6 0 42-6 44 26C45 56 38 84 24 101'],
    '?': [47, 'M3 21C6-5 43-9 45 19C46 42 23 44 22 72', 'M21 96L22 99'],
    '¿': [47, 'M27 14L28 17', 'M26 42C27 66 2 68 3 92C4 120 42 116 45 90'],
    '!': [18, 'M11 0C11 26 10 48 9 70', 'M8 96L9 99'],
    '|': [18, 'M11 0C11 26 10 48 9 68'],  // un «!» al que le falta su punto: se lo pone la canica
    '¡': [18, 'M10 14L11 17', 'M10 44C9 66 8 90 7 114'],
    '.': [16, 'M8 95L9 99'],
    ',': [18, 'M11 93C11 102 9 108 4 114'],
    ':': [16, 'M8 56L9 59', 'M8 95L9 98'],
    '-': [36, 'M4 62L32 59'],
    '♪': [62, 'M24 88C14 74 0 86 8 98C16 108 30 100 25 84L22 12L60 4L61 74', 'M60 76C50 62 36 74 44 87C52 96 66 88 61 72', 'M23 30L60 21'],
    $: [50, 'M44 20C36 2 10 4 8 24C6 46 44 46 45 70C46 94 12 98 3 80', 'M28-8L24 110'],
    ' ': [26],
  }
  const TILDE = { á: ['a', 'M22 28L34 9'], é: ['e', 'M20 28L32 9'], í: ['i', 'M7 30L18 10', 1], ó: ['o', 'M20 28L32 9'], ú: ['u', 'M20 28L32 9'], ñ: ['n', 'M10 27C17 13 28 32 41 17'], ü: ['u', 'M14 22L15 25', 0, 'M34 21L35 24'],
    Á: ['A', 'M30-16L42-34'], É: ['E', 'M22-16L34-34'], Í: ['I', 'M5-16L17-34'], Ó: ['O', 'M30-16L42-34'], Ú: ['U', 'M28-16L40-34'], Ñ: ['N', 'M14-17C23-33 36-12 52-28'] }
  for (const [l, [b, m, sin, otra]] of Object.entries(TILDE)) A[l] = [A[b][0], ...(sin ? A[b].slice(1, 2) : A[b].slice(1)), m, ...(otra ? [otra] : [])]

  const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const TR = {}
  /** Un trazo como lista de puntos parejos. */
  const puntos = (d) => {
    if (TR[d]) return TR[d]
    const n = d.match(/[MLC]|-?[\d.]+/g), P = []
    let i = 0, c = '', x = 0, y = 0
    while (i < n.length) {
      if (/[MLC]/.test(n[i])) c = n[i++]
      if (c === 'C') {
        const q = n.slice(i, i + 6).map(Number), L = Math.hypot(q[0] - x, q[1] - y) + Math.hypot(q[2] - q[0], q[3] - q[1]) + Math.hypot(q[4] - q[2], q[5] - q[3]), k = Math.max(5, Math.ceil(L / 4))
        i += 6
        for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; P.push([u * u * u * x + 3 * u * u * t * q[0] + 3 * u * t * t * q[2] + t * t * t * q[4], u * u * u * y + 3 * u * u * t * q[1] + 3 * u * t * t * q[3] + t * t * t * q[5]]) }
        x = q[4]; y = q[5]
      } else {
        const a = +n[i], b = +n[i + 1]
        i += 2
        if (c === 'M') P.push([a, b])
        else { const k = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 5)); for (let j = 1; j <= k; j++) P.push([x + (a - x) * j / k, y + (b - y) * j / k]) }
        x = a; y = b
      }
    }
    return (TR[d] = P)
  }

  const ancho = (t, aire = 17) => [...t].reduce((s, l) => s + (A[l] || A[' '])[0] + aire, -aire)

  /** Acomoda un renglón: devuelve los trazos ya en su lugar. `cabe`: el ancho que hay. Si no cabe, las primeras letras van a gusto y las últimas se apachurran, como cuando uno no midió. */
  const renglon = (t, { alto = 100, cabe = 1e9, baila = 1, semilla = 1, aire = 17, inclina = 0 } = {}) => {
    const r = azar(semilla * 7919 + t.length), e = alto / 100, L = [...t], W = L.map((l) => ((A[l] || A[' '])[0] + aire) * e), total = W.reduce((a, b) => a + b, 0) - aire * e
    let z = L.map(() => 1)
    if (total > cabe) {
      const M = 0.46, f = (c) => L.map((_, i) => { const k = Math.min(1, Math.max(0, (i / Math.max(1, L.length - 1) - c) / 0.42)); return 1 - (1 - M) * k * k * (3 - 2 * k) })
      let a = -0.45, b = 1
      for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (f(c).reduce((s, q, j) => s + q * W[j], 0) - aire * e > cabe) b = c; else a = c }
      z = f(a)
      const q = z.reduce((s, v, j) => s + v * W[j], 0) - aire * e
      if (q > cabe) z = z.map((v) => v * cabe / q)
    }
    const S = []
    let x = 0
    L.forEach((l, i) => {
      const g = A[l] || A[' '], ap = 1 - z[i], gi = (r() - 0.5) * 0.09 * baila + inclina, al = (1 + (r() - 0.5) * 0.10 * baila) * (1 - 0.52 * ap), dy = (r() - 0.5) * 9 * baila - 14 * ap, s1 = r() * 6.28, s2 = r() * 6.28, m = 1.5 * baila
      for (const d of g.slice(1)) S.push({ n: i, flaco: 1 - 0.62 * ap, p: puntos(d).map(([a, b]) => {
        const u = (a - g[0] / 2) * z[i], v = (b - 62) * al, c = Math.cos(gi), s = Math.sin(gi)
        return [x + (g[0] / 2 * z[i] + u * c - v * s + m * Math.sin(b * 0.05 + s1)) * e, (62 + dy + u * s + v * c + m * Math.sin(a * 0.06 + s2)) * e]
      }) })
      x += W[i] * z[i]
    })
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    for (const q of S) for (const [a, b] of q.p) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b) }
    return { trazos: S, ancho: x - aire * e, alto, caja: [x0, y0, x1, y1] }
  }

  /** Pinta los trazos con plumón: un manojo de hilos; cuando se está secando, unos ya no pintan.
      `tiempo`: si viene, el canal G lleva a qué hora se escribió cada pedazo (0 a 1), para que se vea escribir sin volver a subir nada. */
  const pinta = (g, S, { punta = 17, canto = 7, angulo = -0.55, color = '#2a0f2c', seco = 0, semilla = 1, tiempo = false, redonda = false } = {}) => {
    const r = azar(semilla * 131 + 7), total = S.reduce((s, q) => s + q.p.length, 0) + S.length * 3
    let va = 0
    g.lineCap = redonda ? 'round' : 'butt'
    g.lineJoin = 'round'
    const H = redonda ? 1 : 15, cx = Math.cos(angulo), cy = Math.sin(angulo), cola = []
    for (const q of S) {
      const P = q.p, w = punta * q.flaco, t0 = va / total
      if (P.length <= 2 && !redonda) { const [x, y] = P[0], a = w * 0.60, b = w * 0.52; for (let i = P.length; i--;) P.pop(); for (let k = 0; k <= 4; k++) P.push([x + 1, y - b + 2 * b * k / 4 + a * 0.1]) }
      va += P.length + 3
      const t1 = (va - 3) / total, tr = []
      for (let h = 0; h < H; h++) {
        const u = H > 1 ? h / (H - 1) - 0.5 : 0, ox = u * w * cx, oy = u * w * cy, sec = seco * (0.35 + 0.9 * (va / total)), corta = r() < sec ? 0.35 + 0.6 * r() : 1, hueco = r() < sec * 0.8 ? 0.15 + 0.6 * r() : 2
        tr.push({ ox, oy, corta, hueco, gr: (redonda ? w : Math.max(canto, w / H * 1.9)) * q.flaco })
      }
      cola.push({ P, tr, t0, t1 })
    }
    for (const { P, tr, t0, t1 } of tiempo ? cola.reverse() : cola) {
      const k = tiempo ? Math.max(1, Math.ceil(P.length / 3)) : 1
      for (let j = k - 1; j >= 0; j--) {
        const a = Math.floor(j / k * (P.length - 1)), b = Math.min(P.length - 1, Math.ceil((j + 1) / k * (P.length - 1)))
        g.strokeStyle = tiempo ? `rgb(255 ${Math.round(250 * (tiempo[0] + (tiempo[1] - tiempo[0]) * (t0 + (t1 - t0) * j / k)))} 0)` : color
        for (const f of tr) {
          const n = Math.floor((P.length - 1) * f.corta)
          if (a >= n && f.corta < 1) continue
          const fin = f.corta < 1 ? Math.min(b, n) : b, h0 = f.hueco < 1 ? Math.floor(f.hueco * P.length) : 1e9
          g.lineWidth = f.gr
          g.beginPath()
          for (let i = a; i <= fin; i++) { const s = i === h0 || i === h0 + 1; g[i === a || s ? 'moveTo' : 'lineTo'](P[i][0] + f.ox, P[i][1] + f.oy) }
          if (P.length <= 2) g.lineTo(P[P.length - 1][0] + f.ox + 0.5, P[P.length - 1][1] + f.oy + 0.5)
          g.stroke()
        }
      }
    }
  }
  window.Letra = { renglon, pinta, ancho, azar, puntos, tiene: (l) => l in A }
})()
