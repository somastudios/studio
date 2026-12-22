/* Trazo vivo · el motor
   Líneas que tiemblan como dibujadas a mano y se calculan de nuevo en cada cuadro, a 60 por
   segundo. Sin dependencias. Deja todo en `window.Trazo`:

     const { P, T, G, monta, tramo, suave, pon, traza } = Trazo
     monta(document.querySelector('#lienzo'), { dur: 4, cartel: 2, svg: () => ..., paso(q, t) { ... } })

   Lee SKILL.md para el oficio (cómo se cuenta, cómo se actúa, cómo se revisa). */
;(function (global) {
  // ═══════════════ Motor ═══════════════
  const TAU = Math.PI * 2
  const TRESES = 8 // dibujos por segundo en el modo «En treses»
  let modo = 'suave'

  function azar(semilla) {
    let a = semilla >>> 0
    return () => {
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  const F = (n) => Math.round(n * 100) / 100
  // Lo mismo que F, ya escrito. Pasar un decimal a texto es lo más caro de dibujar un trazo: se
  // escribe el entero y los centésimos salen de una tabla.
  const CENT = Array.from({ length: 100 }, (_, i) => (i ? '.' + String(i).padStart(2, '0').replace(/0$/, '') : ''))
  const E = (n) => {
    let c = Math.round(n * 100)
    const menos = c < 0
    if (menos) c = -c
    const e = (c / 100) | 0
    return (menos ? '-' : '') + e + CENT[c - e * 100]
  }
  const grados = (g) => (g * Math.PI) / 180
  const igual = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6
  const tramos = (a, b, cada = 20) => Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / cada))

  /** Formas: devuelven { pts, closed }. Ángulos en grados, 0° a la derecha y −90° arriba. */
  const P = {
    circ(cx, cy, r, n) {
      return P.elipse(cx, cy, r, r, n || Math.max(8, Math.round(7 + r * 0.5)))
    },
    elipse(cx, cy, rx, ry, n = 14) {
      return { pts: elipsePts(cx, cy, rx, ry, n), closed: true }
    },
    arco(cx, cy, r, a0, a1, n = 8) {
      return { pts: Array.from({ length: n }, (_, i) => [cx + Math.cos(grados(a0 + ((a1 - a0) * i) / (n - 1))) * r, cy + Math.sin(grados(a0 + ((a1 - a0) * i) / (n - 1))) * r]), closed: false }
    },
    linea(x1, y1, x2, y2, n) {
      n = n || tramos([x1, y1], [x2, y2], 16) + 2
      return { pts: Array.from({ length: n }, (_, i) => [x1 + ((x2 - x1) * i) / (n - 1), y1 + ((y2 - y1) * i) / (n - 1)]), closed: false }
    },
    curva(x0, y0, x1, y1, x2, y2, x3, y3, n = 12) {
      return { pts: Array.from({ length: n }, (_, i) => bezier(i / (n - 1), x0, y0, x1, y1, x2, y2, x3, y3)), closed: false }
    },
    /** Pasa por los puntos, redondeando. */
    suave(pts, closed = false) {
      return { pts, closed }
    },
    /** Esquinas vivas: cada vértice va dos veces y los lados largos se parten para que tiemblen. */
    poli(v, closed = false) {
      const pts = []
      const n = v.length
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const a = v[i]
        const b = v[(i + 1) % n]
        pts.push([a[0], a[1]])
        if (i > 0 || closed) pts.push([a[0], a[1]])
        const k = tramos(a, b)
        for (let j = 1; j < k; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k])
      }
      if (!closed) pts.push([v[n - 1][0], v[n - 1][1]])
      return { pts, closed }
    },
    rect(x, y, w, h, r = 5) {
      const pts = []
      const borde = [
        [x + r, y, x + w - r, y, x + w - r, y + r, -45],
        [x + w, y + r, x + w, y + h - r, x + w - r, y + h - r, 45],
        [x + w - r, y + h, x + r, y + h, x + r, y + h - r, 135],
        [x, y + h - r, x, y + r, x + r, y + r, 225],
      ]
      for (const [x1, y1, x2, y2, cx, cy, a] of borde) {
        const k = tramos([x1, y1], [x2, y2], 22)
        for (let j = 0; j <= k; j++) pts.push([x1 + ((x2 - x1) * j) / k, y1 + ((y2 - y1) * j) / k])
        pts.push([cx + Math.cos(grados(a)) * r, cy + Math.sin(grados(a)) * r])
      }
      return { pts, closed: true }
    },
  }

  function bezier(t, x0, y0, x1, y1, x2, y2, x3, y3) {
    const m = 1 - t
    return [m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3, m * m * m * y0 + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3]
  }

  // Puntos sueltos, para las formas que cambian. Todas empiezan arriba y giran igual, así
  // cualquiera puede volverse cualquier otra si tienen el mismo número de puntos.
  function elipsePts(cx, cy, rx, ry, n = 16) {
    return Array.from({ length: n }, (_, i) => [cx + Math.sin((i / n) * TAU) * rx, cy - Math.cos((i / n) * TAU) * ry])
  }
  const circulo = (cx, cy, r, n = 16) => elipsePts(cx, cy, r, r, n)
  /** Una cápsula de a hasta b (un antebrazo, un dedo). */
  function capsula(a, b, ancho, n = 5) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    const r = ancho / 2
    const pts = []
    for (let i = 0; i <= n; i++) pts.push([b[0] + Math.cos(ang - Math.PI / 2 + (i / n) * Math.PI) * r, b[1] + Math.sin(ang - Math.PI / 2 + (i / n) * Math.PI) * r])
    for (let i = 0; i <= n; i++) pts.push([a[0] + Math.cos(ang + Math.PI / 2 + (i / n) * Math.PI) * r, a[1] + Math.sin(ang + Math.PI / 2 + (i / n) * Math.PI) * r])
    return pts
  }
  /** Reparte n puntos a lo largo de un polígono cerrado, desde su primer vértice. */
  function remuestra(v, n) {
    const m = v.length
    const L = v.map((a, i) => Math.hypot(v[(i + 1) % m][0] - a[0], v[(i + 1) % m][1] - a[1]))
    const total = L.reduce((x, y) => x + y, 0)
    const out = []
    let k = 0
    let antes = 0
    for (let j = 0; j < n; j++) {
      const s = (j / n) * total
      while (k < m - 1 && antes + L[k] < s) antes += L[k++]
      const u = L[k] ? (s - antes) / L[k] : 0
      const a = v[k]
      const b = v[(k + 1) % m]
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
    }
    return out
  }
  /** Los vértices de un rectángulo de esquinas redondas, desde arriba a la izquierda. */
  function rectPts(x, y, w, h, r) {
    const v = []
    const esquina = (cx, cy, a0) => {
      for (let i = 1; i < 5; i++) v.push([cx + Math.cos(grados(a0 + i * 18)) * r, cy + Math.sin(grados(a0 + i * 18)) * r])
    }
    v.push([x + r, y], [x + w - r, y])
    esquina(x + w - r, y + r, -90)
    v.push([x + w, y + r], [x + w, y + h - r])
    esquina(x + w - r, y + h - r, 0)
    v.push([x + w - r, y + h], [x + r, y + h])
    esquina(x + r, y + h - r, 90)
    v.push([x, y + h - r], [x, y + r])
    esquina(x + r, y + r, 180)
    return v
  }
  const mezclaPts = (A, B, p) => A.map((a, i) => [a[0] + (B[i][0] - a[0]) * p, a[1] + (B[i][1] - a[1]) * p])
  const corre = (A, dx, dy) => A.map(([x, y]) => [x + dx, y + dy])
  const D = (pts, closed = true) => ({ pts, closed })
  /** El enredo: e = 1 es la madeja, e = 0 un círculo. `fase` lo hace retorcerse. */
  function madeja(cx, cy, R, e, fase, n = 110) {
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU
      const mx = 0.62 * Math.sin(2 * a + 0.3 + fase * 0.6) + 0.42 * Math.sin(7 * a + 1.3 + fase)
      const my = 0.62 * Math.cos(3 * a + 0.5 - fase * 0.5) + 0.42 * Math.cos(5 * a + 2.1 + fase * 0.8)
      return [cx + R * ((1 - e) * Math.sin(a) + e * 1.12 * mx), cy + R * (-(1 - e) * Math.cos(a) + e * 1.12 * my)]
    })
  }
  /** Una nube de pensamiento, de radio r. */
  const nube = (cx, cy, r, n = 63) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU
      const lobulo = 0.9 + 0.15 * Math.abs(Math.sin(a * 3.5 + 0.4))
      return [cx + Math.sin(a) * r * lobulo * 1.08, cy - Math.cos(a) * r * lobulo]
    })

  /** Por cada punto: por dónde pasa la línea ahí y cuánto puede moverse. */
  function nudosDe(pts, closed) {
    const n = pts.length
    const s = [0]
    let L = 0
    for (let i = 1; i < n; i++) s.push((L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])))
    if (closed) L += Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1])
    const vecino = (i, paso) => {
      let j = i
      for (let k = 0; k < n; k++) {
        j += paso
        if (closed) j = (j + n) % n
        else if (j < 0 || j >= n) return pts[i]
        if (!igual(pts[j], pts[i])) return pts[j]
      }
      return pts[i]
    }
    return pts.map((p, i) => {
      const a = vecino(i, -1)
      const b = vecino(i, 1)
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const punta = !closed && (i === 0 || i === n - 1) ? 0.45 : 1
      return [p[0], p[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, (s[i] / (L || 1)) * TAU, punta]
    })
  }

  function prepara({ pts, closed }, amp, r) {
    const giro = () => (r() < 0.5 ? -1 : 1)
    return {
      nudos: nudosDe(pts, closed),
      closed,
      amp,
      // cuántas ondas caben en la línea (enteras si es cerrada, para que empate)
      k: closed ? [2 + Math.floor(r() * 2), 5 + Math.floor(r() * 3), 9 + Math.floor(r() * 4)] : [0.55 + r() * 0.8, 1.9 + r() * 1.4, 3.7 + r() * 2],
      // dónde empieza cada una
      f: [r() * TAU, r() * TAU, r() * TAU, r() * TAU],
      // qué tan rápido corre (vueltas por segundo): dos lentas y una rápida
      v: [giro() * (0.85 + r() * 0.4) * TAU, giro() * (1.5 + r() * 0.8) * TAU, giro() * (2.7 + r() * 0.9) * TAU],
    }
  }

  // Los puntos ya temblados de la forma que se está dibujando. Se reusan: esto corre miles de
  // veces por segundo y crear arreglos nuevos cada vez le cuesta más que la cuenta.
  let X = new Float64Array(512)
  let Y = new Float64Array(512)
  /** El `d` de una o varias formas en el instante h. `fuerza` multiplica el temblor. */
  function dibuja(lista, h, fuerza = 1) {
    let d = ''
    for (const { nudos, closed, amp, k, f, v } of lista) {
      const n = nudos.length
      if (n > X.length) [X, Y] = [new Float64Array(n * 2), new Float64Array(n * 2)]
      const [k0, k1, k2] = k
      const [f0, f1, f2, f3] = f
      const [h0, h1, h2, h3] = [v[0] * h, v[1] * h, v[2] * h, v[0] * h * 0.7]
      const base = amp * fuerza
      for (let i = 0; i < n; i++) {
        const [x, y, tx, ty, t, punta] = nudos[i]
        const a = base * punta
        const lado = a * (0.58 * Math.sin(k0 * t + f0 + h0) + 0.28 * Math.sin(k1 * t + f1 + h1) + 0.14 * Math.sin(k2 * t + f2 + h2))
        const largo = a * 0.35 * Math.sin(k0 * t + f3 + h3)
        X[i] = x - ty * lado + tx * largo
        Y[i] = y + tx * lado + ty * largo
      }
      d += 'M' + E(X[0]) + ' ' + E(Y[0])
      const fin = closed ? n : n - 1
      for (let i = 0; i < fin; i++) {
        const a = i > 0 ? i - 1 : closed ? n - 1 : 0
        const b = i + 1 < n ? i + 1 : 0
        const c = i + 2 < n ? i + 2 : closed ? (i + 2) % n : n - 1
        const [x1, y1, x2, y2] = [X[i], Y[i], X[b], Y[b]]
        if (Math.abs(x1 - x2) < 1e-6 && Math.abs(y1 - y2) < 1e-6) continue
        d += 'C' + E(x1 + (x2 - X[a]) / 6) + ' ' + E(y1 + (y2 - Y[a]) / 6) + ' ' + E(x2 - (X[c] - x1) / 6) + ' ' + E(y2 - (Y[c] - y1) / 6) + ' ' + E(x2) + ' ' + E(y2)
      }
      if (closed) d += 'Z'
    }
    return d
  }

  const VIVOS = new Map()
  let serie = 1

  /** Un trazo vivo, listo para insertar. `n` le pone nombre para moverlo desde la escena. */
  function T(formas, { amp = 0.9, cls = 'ln', n = '' } = {}) {
    const id = serie++
    const r = azar(id * 7919)
    const lista = (Array.isArray(formas) ? formas : [formas]).map((f) => prepara(f, amp, r))
    VIVOS.set(String(id), lista)
    return `<path class="${cls}" data-hv="${id}"${n ? ` data-n="${n}"` : ''} pathLength="1" d="${dibuja(lista, 0)}"/>`
  }

  const G = (n, dentro) => `<g data-n="${n}">${dentro}</g>`
  /** Un grupo del fondo: hierve `veces` más despacio que la gente. Se nota poco y pesa mucho menos. */
  const lento = (dentro, veces = 4) => `<g data-lento="${veces}">${dentro}</g>`

  // ═══════════════ Para animar ═══════════════
  const tope = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
  const tramo = (t, a, b) => tope((t - a) / (b - a))
  const mezcla = (a, b, p) => a + (b - a) * p
  const suave = (x) => x * x * (3 - 2 * x)
  const frena = (x) => 1 - Math.pow(1 - x, 3)
  const acelera = (x) => x * x
  /** Llega y se pasa un poco antes de asentarse. */
  const rebota = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2))
  /** Llega, se pasa y vibra hasta quedarse quieto. */
  const elastico = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (TAU / 3)) + 1)
  /** 0 → 1 → 0: un brinco, o tomar vuelo. */
  const salto = (p) => 4 * p * (1 - p)
  /** 1 justo en `c` y baja a 0 en `largo` segundos: un golpe. */
  const golpe = (t, c, largo = 0.3) => (t < c ? 0 : 1 - tope((t - c) / largo))
  /** Sube y baja alrededor de `c`: un parpadeo. */
  const campana = (t, c, w) => Math.max(0, 1 - Math.abs(t - c) / w)
  /** Un brinco con cuerpo: se aplasta al despegar y al caer, se estira en el aire. */
  function brinco(p, alto) {
    if (p <= 0 || p >= 1) return { dy: 0, sx: 1, sy: 1 }
    const piso = Math.max(0, 1 - p / 0.16, 1 - (1 - p) / 0.16)
    const sy = 1 + 0.2 * salto(p) - 0.3 * piso
    return { dy: -alto * salto(p), sx: 1 / sy, sy }
  }
  /** Lo que se sacude la cámara después de un golpe en `c`. */
  const sacude = (t, c, fuerza = 2.4, largo = 0.32) => fuerza * golpe(t, c, largo) * Math.sin((t - c) * 70)

  // Escribir en el DOM cuesta aunque se escriba lo mismo: solo se toca lo que cambió.
  const mueve = (el, t) => el._mv !== t && el.setAttribute('transform', (el._mv = t))
  const adentro = (g) => (g._hv ||= g.dataset?.hv ? [g] : [...g.querySelectorAll('[data-hv]')])
  function ve(el, o) {
    if ((o = F(o)) === el._ve) return
    // en cero no se ve: tampoco se calcula ni se pinta
    const nada = o <= 0
    if (nada !== !!el._nada) {
      el._nada = nada
      el.style.visibility = nada ? 'hidden' : ''
      for (const x of adentro(el)) if (x._v) x._v.tapado += nada ? 1 : -1
    }
    el.style.opacity = el._ve = o
  }
  function pon(el, { x = 0, y = 0, r = 0, sx = 1, sy = sx, ox = 0, oy = 0, o } = {}) {
    mueve(el, `translate(${F(x + ox)} ${F(y + oy)}) rotate(${F(r)}) scale(${F(sx)} ${F(sy)}) translate(${-ox} ${-oy})`)
    if (o !== undefined) ve(el, o)
  }
  /** Encuadra: (x, y) queda al centro del cuadro, con acercamiento z. (cx, cy) es el centro del lienzo: 160, 100 en uno de 320 × 200. */
  const camara = (el, x, y, z = 1, cx = 160, cy = 100) => mueve(el, `translate(${cx} ${cy}) scale(${F(z)}) translate(${F(-x)} ${F(-y)})`)
  const traza = (el, p) => (p = F(1.06 * (1 - p))) !== el._tz && (el.style.strokeDashoffset = el._tz = p)
  // Un brazo que solo respira cambia centésimas en cada cuadro: eso no se ve y volver a dibujarlo
  // cuesta lo mismo que un manotazo. Se dibuja otra vez cuando ya se movió algo que se note.
  const APENAS = 0.045
  /** Cambia los puntos de un trazo (siempre el mismo número): se mueve, se deforma o se vuelve otra cosa. */
  const forma = (el, pts) => {
    const v = el._v
    const antes = v.pts
    if (antes && antes.length === pts.length && pts.every((p, i) => Math.abs(p[0] - antes[i][0]) < APENAS && Math.abs(p[1] - antes[i][1]) < APENAS)) return
    v.pts = pts
    v.lista[0].nudos = nudosDe(pts, v.lista[0].closed)
    v.fresco = true
  }
  /** Esconde un grupo y deja de calcular sus trazos (o lo despierta). Para escenas con muchas piezas donde solo se ve una parte. */
  const duerme = (g, si) => {
    if (g._duerme === si) return
    g._duerme = si
    g.style.display = si ? 'none' : ''
    for (const el of adentro(g)) if (el._v) el._v.duerme = si || !!el._v.nunca
  }
  /** Qué tan fuerte hierve ese trazo (1 es lo normal). */
  const agita = (el, f) => (el._v.fuerza = f)
  const ojo = (el, x, y, rx, ry) => {
    const igual = `${F(x)} ${F(y)} ${F(rx)} ${F(ry)}`
    if (el._oj === igual) return
    el._oj = igual
    el.setAttribute('cx', F(x))
    el.setAttribute('cy', F(y))
    el.setAttribute('rx', F(rx))
    el.setAttribute('ry', F(Math.max(0.3, ry)))
  }

  const punto = (r = 5, n = 'pt') => G(n, T(P.circ(0, 0, r), { cls: 'azul', amp: 0.4 }))
  const rayos = (n, lineas) => G(n, T(lineas.map(([a, b, c, d]) => P.linea(a, b, c, d, 3)), { cls: 'ln fino', amp: 0.3 }))
  /** Rayos alrededor de (0, 0), de r0 a r1. */
  const corona = (n, k, r0, r1) => rayos(n, Array.from({ length: k }, (_, i) => [Math.cos((i / k) * TAU + 0.3) * r0, Math.sin((i / k) * TAU + 0.3) * r0, Math.cos((i / k) * TAU + 0.3) * r1, Math.sin((i / k) * TAU + 0.3) * r1]))

  // ═══════════════ La mano ═══════════════
  // Una mano de caricatura: palma redonda, tres dedos gordos y el pulgar. La muñeca está en
  // (0, 0) y los dedos van hacia arriba. Un dedo es una U abierta por la base: así sale de la
  // palma sin raya en medio. Doblado, la U se cierra y queda la bolita del nudillo.
  /** Un dedo que sigue el eje `pts` (2 o más puntos), con el ancho de cada uno. */
  function dedo(pts, anchos, cierra) {
    const n = pts.length
    const lado = pts.map((_, i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const r = (Array.isArray(anchos) ? anchos[i] : anchos) / 2
      return [(-(b[1] - a[1]) / l) * r, ((b[0] - a[0]) / l) * r]
    })
    const vuelta = (i, sentido) => {
      // media vuelta alrededor de una punta, sin repetir las orillas
      const [x, y] = lado[i]
      return [36, 72, 108, 144].map((g) => {
        const a = grados(g) * sentido
        return [pts[i][0] + x * Math.cos(a) - y * Math.sin(a), pts[i][1] + x * Math.sin(a) + y * Math.cos(a)]
      })
    }
    const izq = pts.map((p, i) => [p[0] + lado[i][0], p[1] + lado[i][1]])
    const der = pts.map((p, i) => [p[0] - lado[i][0], p[1] - lado[i][1]]).reverse()
    const out = [...izq, ...vuelta(n - 1, -1), ...der]
    if (cierra) {
      const base = vuelta(0, 1).reverse()
      out.push(...base, izq[0])
    }
    return out
  }
  /** Puntos de una curva que pasa cerca de los que se dan: para dedos y brazos que se doblan. */
  const curvo = (a, c, b, n = 7) => Array.from({ length: n }, (_, i) => bezier(i / (n - 1), a[0], a[1], (a[0] + 2 * c[0]) / 3, (a[1] + 2 * c[1]) / 3, (b[0] + 2 * c[0]) / 3, (b[1] + 2 * c[1]) / 3, b[0], b[1]))

  const PALMA = [[-7.4, 3], [-11.6, -4], [-13, -12.5], [-11.4, -20], [-6, -23.4], [0, -24.2], [6, -23.4], [11.4, -20], [13, -12.5], [11.2, -4], [7.4, 3], [0, 4.4]]
  const NUDILLOS = [-8, 0, 8] // índice, medio y anular
  const LARGOS = [21, 23.5, 19.5]
  /** Un dedo de la mano: `e` 0 doblado, 1 estirado; `abre` los separa. */
  function dedoDe(cual, e, abre = 0) {
    const x = NUDILLOS[cual]
    if (e < 0.3) return dedo([[x, mezcla(-19.6, -20.6, e / 0.3)], [x * 0.97, -15], [x * 0.94, mezcla(-10.6, -16, e / 0.3)]], [8.7, 8.7, 8.2], true)
    const g = grados((cual - 1) * 13 * abre - (cual === 0 ? 2 : 0))
    const l = LARGOS[cual] * tramo(e, 0.3, 1)
    const p = (d) => [x * 0.96 + Math.sin(g) * d, -16.5 - Math.cos(g) * d]
    return dedo([p(0), p(4 + l * 0.5), p(4 + l)], [8.8, 8.5, 7.7], false)
  }
  /** El pulgar: `g` 0 cruzado sobre los dedos, 1 hacia afuera; con `arriba`, de «va». */
  function pulgarDe(g, arriba = 0) {
    const cruza = [[-9.6, -4.4], [-5, -8.6], [3.2, -8.8]]
    const afuera = [[-8.2, -6], [-15, -11], [-19.6, -18.4]]
    const va = [[-8.4, -12], [-9.6, -22], [-8.4, -32]]
    const eje = cruza.map((p, i) => [0, 1].map((j) => mezcla(mezcla(p[j], afuera[i][j], g), va[i][j], arriba)))
    return dedo(curvo(eje[0], eje[1], eje[2], 5), [9, 8.8, 8.4, 8, 7.4], false)
  }
  /** El dedo índice de `manoSvg`, para moverlo con `forma`. */
  const indice = (e) => dedoDe(0, e)
  function manoSvg(k) {
    return G(
      k,
      T(P.suave(PALMA, true), { cls: 'ln tapa', amp: 0.35, n: k + 'p' }) +
        T(D(dedoDe(2, 0), false), { cls: 'ln tapa', amp: 0.22, n: k + 'a' }) +
        T(D(dedoDe(1, 0), false), { cls: 'ln tapa', amp: 0.22, n: k + 'd' }) +
        T(D(dedoDe(0, 0), false), { cls: 'ln tapa', amp: 0.22, n: k + 'i' }) +
        T(D(pulgarDe(0), false), { cls: 'ln tapa', amp: 0.22, n: k + 'g' }) +
        T(P.rect(-10.6, -1.6, 21.2, 7.4, 2.4), { cls: 'ln tapa puno', amp: 0.2 }),
    )
  }
  /**
   * Pone los dedos de `manoSvg`: `i`, `m`, `a` (índice, medio, anular) van de 0 doblado a 1
   * estirado; `g` saca el pulgar, `va` lo levanta y `abre` separa los dedos.
   */
  function dedos(q, k, { i = 0, m = 0, a = 0, g = 0, va = 0, abre = 0 } = {}) {
    forma(q(k + 'i'), dedoDe(0, i, abre))
    forma(q(k + 'd'), dedoDe(1, m, abre))
    forma(q(k + 'a'), dedoDe(2, a, abre))
    forma(q(k + 'g'), pulgarDe(g, va))
  }

  // ═══════════════ La mano que escribe ═══════════════
  // Una mano derecha con lápiz, como la ve quien escribe. El origen es la punta del lápiz: se
  // coloca diciendo dónde escribe. El índice baja sobre el lápiz, el pulgar lo sostiene de este
  // lado y los otros dedos van doblados, apoyados en el papel. La goma es el punto.
  const L_INDICE = (ap) => [[42, -31], [26 - 1.4 * ap, -47 + 2.6 * ap], [15.4, -26.4 + 0.8 * ap]]
  const L_PULGAR = (ap) => [[42, -8], [29, -9.5 - 1.4 * ap], [18.6, -20.6 - 0.8 * ap]]
  const lIndice = (ap) => dedo(curvo(...L_INDICE(ap), 8), [13, 12.6, 12, 11.2, 10.4, 9.8, 9.2, 8.4], false)
  const lPulgar = (ap) => dedo(curvo(...L_PULGAR(ap), 6), [13.4, 12.6, 11.6, 10.6, 9.8, 8.8], false)
  function manoLapiz(k) {
    return G(
      k,
      // la manga, hasta fuera del cuadro (el <svg> lleva overflow: hidden)
      T(D(capsula([84, 32], [180, 150], 32)), { cls: 'ln tapa', amp: 0.5 }) +
        T(D(capsula([84, 32], [180, 150], 32)), { cls: 'blq', amp: 0.5 }) +
        // los dedos que se apoyan en el papel, de atrás hacia adelante
        T(D(dedo(curvo([56, 15], [44, 21], [34, 15.5], 5), [13.6, 13.2, 12.6, 12, 11], false), false), { cls: 'ln tapa', amp: 0.25 }) +
        T(D(dedo(curvo([54, 9], [38, 14.5], [26, 5.5], 5), [14, 13.6, 13, 12, 10.8], false), false), { cls: 'ln tapa', amp: 0.25 }) +
        // el lápiz, atrás del índice y del pulgar
        G(
          k + 'p',
          T(D(capsula([6.6, -10.2], [38, -59], 7.4)), { cls: 'ln tapa', amp: 0.2 }) +
            T(P.poli([[3.4, -12.2], [0, 0], [9.9, -8]], true), { cls: 'ln tapa', amp: 0.1 }) +
            T(P.poli([[1.2, -4.6], [0, 0], [3.8, -2.9]], true), { cls: 'lleno', amp: 0.05 }) +
            T(P.linea(33.2, -58.2, 39.6, -54, 2), { cls: 'ln fino', amp: 0.1 }) +
            '<circle class="azul" cx="39.6" cy="-61.4" r="5"/>',
        ) +
        // el dorso y la muñeca
        T(P.suave([[41, -38], [52, -34.5], [65, -23], [77, -6], [84, 12], [77, 26], [66, 26.5], [55, 21.5], [48, 13], [43, 2], [38, -9], [35.5, -25]], true), { cls: 'ln tapa', amp: 0.4 }) +
        T(D(lIndice(0), false), { cls: 'ln tapa', amp: 0.25, n: k + 'i1' }) +
        T(D(lPulgar(0), false), { cls: 'ln tapa', amp: 0.25, n: k + 'p1' }) +
        // el puño de la camisa
        T(D(capsula([75, 36], [92, 13], 14)), { cls: 'ln tapa', amp: 0.3 }),
    )
  }
  /** Pone la mano de `manoLapiz` con la punta en (x, y). `sube` (0 a 1) levanta la punta sin
   *  mover la mano, `aprieta` (0 a 1) cierra la pinza y `r` mece la muñeca. */
  function lapiz(q, k, x, y, { r = 0, sube = 0, aprieta = 0 } = {}) {
    pon(q(k), { x, y, r })
    pon(q(k + 'p'), { ox: 17, oy: -24, r: 11 * sube })
    forma(q(k + 'i1'), lIndice(aprieta - 0.6 * sube))
    forma(q(k + 'p1'), lPulgar(aprieta - 0.4 * sube))
  }

  // ═══════════════ Proyector ═══════════════
  // Cada <svg> montado es un lienzo. Un solo bucle de animación los mueve a todos; lo que no
  // está a la vista no se calcula.
  const LIENZOS = []
  const DE = new Map()
  const reducido = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  const ojos = 'IntersectionObserver' in global ? new IntersectionObserver((vistos) => vistos.forEach((v) => DE.get(v.target) && (DE.get(v.target).visto = v.isIntersecting)), { rootMargin: '120px' }) : null
  let fijo = null
  let absoluto = false
  let turno = 0
  let andando = false

  /**
   * Monta una obra en un <svg> vacío y la echa a andar. Una obra es:
   *  · un bucle  { dur, cartel, svg(), paso(q, t) }
   *  · un corto  { planos: [{ nombre, dur, svg(), paso(q, t) }], cartel, abre: [x, y], cierra: [x, y] }
   * `q(nombre)` devuelve el elemento con ese `data-n`. En un corto, `t` son los segundos desde
   * que empezó ese plano. `cartel` es el instante que se muestra quieto si la persona pidió
   * menos movimiento. `abre` y `cierra` son opcionales: de dónde sale y a dónde llega el telón.
   * `alAvanzar(i, avance, planos)` sirve para pintar una pista de tiempo propia.
   */
  function monta(svg, obra, { alAvanzar } = {}) {
    const corto = obra.planos ? obra : null
    if (corto) {
      corto.dur = corto.planos.reduce((s, p) => s + p.dur, 0)
      svg.innerHTML = corto.planos.map((p, i) => `<g data-plano="${i}">${p.svg()}</g>`).join('') + (corto.cierra || corto.abre ? '<circle class="telon" data-n="telon" r="0"/>' : '')
    } else svg.innerHTML = obra.svg()
    const cache = new Map()
    const q = (n) => {
      if (!cache.has(n)) cache.set(n, svg.querySelector(`[data-n="${n}"]`))
      return cache.get(n)
    }
    const vivos = [...svg.querySelectorAll('[data-hv]')].map((el) => {
      const g = el.closest('[data-plano]')
      return (el._v = { el, lista: VIVOS.get(el.dataset.hv), fuerza: 1, tapado: 0, cada: +(el.closest('[data-lento]')?.dataset.lento || 1), plano: g ? +g.dataset.plano : -1 })
    })
    const l = { svg, q, vivos, corto, bucle: corto ? null : obra, visto: true, plano: -1, grupos: [...svg.querySelectorAll('[data-plano]')], alAvanzar }
    LIENZOS.push(l)
    DE.set(svg, l)
    if (ojos) ojos.observe(svg)
    if (reducido || fijo !== null) pinta(fijo || 0, true)
    else if (!andando) {
      andando = true
      requestAnimationFrame(cuadro)
    }
    return l
  }

  /** Un corto en el instante s: encuentra el plano, lo muestra, lo mueve y corre el telón. */
  function proyecta(l, s) {
    const c = l.corto
    // `t0` (opcional) es el segundo del reloj en que empieza el corto: así se puede reiniciar.
    const u = (((s - (absoluto ? 0 : c.t0 || 0)) % c.dur) + c.dur) % c.dur
    let t = u
    let i = 0
    while (i < c.planos.length - 1 && t >= c.planos[i].dur) t -= c.planos[i++].dur
    if (l.plano !== i) {
      l.grupos.forEach((g, k) => (g.style.display = k === i ? '' : 'none'))
      l.plano = i
    }
    c.planos[i].paso(l.q, t)
    if (l.alAvanzar) l.alAvanzar(i, t / c.planos[i].dur, c.planos)
    const telon = l.q('telon')
    if (!telon) return
    // El telón es el punto: al final crece desde donde quedó y al empezar se encoge hasta
    // donde va a pasar lo primero.
    const abre = c.abre ? 1 - frena(tramo(u, 0, 0.55)) : 0
    const cierra = c.cierra ? acelera(tramo(u, c.dur - 0.5, c.dur)) : 0
    const [x, y] = cierra > 0 ? c.cierra : c.abre || c.cierra
    telon.setAttribute('cx', x)
    telon.setAttribute('cy', y)
    telon.setAttribute('r', F(400 * Math.max(abre, cierra)))
  }

  // Si el aparato no alcanza a pintar a tiempo, el temblor de las líneas se reparte en más cuadros.
  // Lo que se mueve no se toca. Sube en cuanto hace falta y baja con calma, cada vez con más.
  let apuro = 1
  let previo = 0
  let medio = 16
  let calma = 0
  let paciencia = 300
  function toma(ms) {
    const d = ms - previo
    previo = ms
    if (d > 200) return // la pestaña estaba escondida
    medio += (d - medio) * 0.07
    if (medio > 20.5 && apuro < 3) {
      apuro += 0.5
      medio = 17
      calma = 0
      paciencia = Math.min(9000, paciencia * 2)
    } else if (medio > 18) calma = 0
    else if (apuro > 1 && ++calma > paciencia) {
      apuro -= 0.5
      calma = 0
    }
  }

  /** Pinta todo en el instante s (segundos). */
  function pinta(s, todo) {
    const hervor = modo === 'quieto' ? 0 : modo === 'treses' ? Math.floor(s * TRESES) * 7.31 : s
    const quieto = reducido && fijo === null
    turno++
    for (let k = LIENZOS.length - 1; k >= 0; k--) {
      const l = LIENZOS[k]
      if (!l.svg.isConnected) {
        LIENZOS.splice(k, 1)
        DE.delete(l.svg)
        continue
      }
      if (!l.visto && !todo) continue
      if (l.corto) proyecta(l, quieto ? l.corto.cartel || 0 : s)
      else l.bucle.paso(l.q, quieto ? l.bucle.cartel || 0 : s % l.bucle.dur)
      l.vivos.forEach((v, i) => {
        if (v.duerme || (v.plano >= 0 && v.plano !== l.plano)) return
        if (!todo) {
          if (v.tapado) return
          // con `l.cada` en 2 o 3, el hervor se reparte: cada trazo se vuelve a dibujar cada tantos
          // cuadros (lo que cambió de forma, siempre). Con muchas piezas chicas no se nota y cuesta
          // menos. Lo que va en un grupo `lento` (muros, muebles, el fondo) hierve todavía más despacio.
          const cada = Math.round((l.cada || 1) * v.cada * apuro)
          if (cada > 1 && !v.fresco && (turno + i) % cada) return
        }
        v.fresco = false
        v.el.setAttribute('d', dibuja(v.lista, hervor, v.fuerza))
      })
    }
  }
  function cuadro(ms) {
    if (fijo !== null) return
    toma(ms)
    pinta(ms / 1000)
    if (LIENZOS.length) requestAnimationFrame(cuadro)
    else andando = false
  }

  global.Trazo = {
    // formas y trazos
    P, D, T, G, lento, elipsePts, circulo, capsula, remuestra, rectPts, mezclaPts, corre, bezier, madeja, nube,
    // tiempo
    tope, tramo, mezcla, suave, frena, acelera, rebota, elastico, salto, golpe, campana, brinco, sacude,
    // mover
    pon, camara, traza, ve, forma, agita, ojo, duerme,
    // piezas hechas
    punto, rayos, corona, manoSvg, indice, dedos, dedo, curvo, manoLapiz, lapiz,
    // utilería
    TAU, F, grados,
    monta,
    /** 'suave' (60 cuadros), 'treses' (8 dibujos por segundo) o 'quieto'. */
    modo(v) {
      modo = v
      if (reducido || fijo !== null) pinta(fijo || 0, true)
    },
    /**
     * Detiene todo en el segundo s: para revisar un instante o fotografiarlo. Con `sinArranque`,
     * los cortos se ponen en su segundo s sin contar desde cuándo arrancaron: así dos fotos de
     * la misma pantalla salen idénticas aunque el corto haya empezado un cuadro antes o después.
     */
    fija(s, sinArranque) {
      fijo = s
      absoluto = !!sinArranque
      pinta(s, true)
    },
    sigue() {
      fijo = null
      absoluto = false
      andando = true
      requestAnimationFrame(cuadro)
    },
  }
})(window)
