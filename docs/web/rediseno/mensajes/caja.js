/* La caja de muchos lados.
   Es un pedazo de cartulina con un pico doblado atrás de cada lado. Si nadie contesta, los picos se abren. Cuando alguien
   contesta, los mismos picos se doblan para adelante, la caja se voltea y atrás, en lo blanco, va la respuesta. */
;(() => {
  'use strict'
  const azar = Letra.azar, PI = Math.PI
  const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)

  /** Corta la cartulina: `n` lados hechos a tijera alrededor de un texto de w × h, y el pico que le toca a cada lado. */
  const corta = ({ w, h, n = 12, semilla = 1, largo = 1, cuadra = 2.7 }) => {
    const r = azar(semilla * 977 + n), a = w / 2, b = h / 2, M = 360, C = [], L = [0], V = []
    for (let i = 0; i <= M; i++) {
      const t = i / M * 2 * PI, c = Math.cos(t), s = Math.sin(t)
      C.push([a * Math.sign(c) * Math.abs(c) ** (2 / cuadra), b * Math.sign(s) * Math.abs(s) ** (2 / cuadra)])
      if (i) L.push(L[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]))
    }
    const g = r()
    for (let i = 0; i < n; i++) {
      const d = ((i + g + (r() - 0.5) * 0.34) / n * L[M] + L[M]) % L[M]
      let k = 1
      while (L[k] < d) k++
      const u = (d - L[k - 1]) / (L[k] - L[k - 1]), p = C[k - 1], q = C[k], m = 1 + (r() - 0.5) * 0.07
      V.push([(p[0] + (q[0] - p[0]) * u) * m, (p[1] + (q[1] - p[1]) * u) * m])
    }
    return arma(V, w, h, (l, i) => largo ? Math.min(h * 0.62, l * 1.25) * largo * (i % 2 ? 0.74 : 1.06) * (0.88 + 0.24 * r()) : 0, r)
  }

  /** La hoja que arrancó de su cuaderno quien no traía cartulina. Esa no tiene picos. */
  const hoja = ({ w, h, semilla = 1 }) => {
    const r = azar(semilla * 977), V = [], a = w / 2, b = h / 2, k = 17
    for (let i = 0; i < k; i++) V.push([-a + w * i / (k - 1), -b + (i % 2 ? -1 : 1) * h * 0.022 + r() * h * 0.012])
    V.push([a * 1.01, b * 0.985], [-a * 0.995, b * 1.01])
    return arma(V, w, h, () => 0, r)
  }

  const arma = (V, w, h, largo, r) => {
    const n = V.length, P = []
    for (let i = 0; i < n; i++) {
      const p = V[i], q = V[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), e = largo(l, i), tx = l * (0.5 + (r() - 0.5) * 0.24)
      P.push({ a: p, ux: dx / l, uy: dy / l, nx: dy / l, ny: -dx / l, l, e, tx, l1: Math.hypot(tx, e), l2: Math.hypot(l - tx, e), tono: r(), ang: Math.atan2(p[1] + dy / 2, p[0] + dx / 2), ap: Math.abs(p[0] * dy - p[1] * dx) / l })
    }
    return { V, P, w, h, n }
  }

  // ── hornear el texto: rojo = tinta, verde = a qué hora se escribió, azul = la raya de lápiz que nadie borró (y los dobleces) ──
  const MX = 1.22, MY = 1.42  // cuánto más grande que la caja es la textura, para que las letras puedan salirse tantito
  const lienzo = (K, res) => {
    const c = document.createElement('canvas'), W = K.w * MX, H = K.h * MY
    c.width = Math.max(8, Math.ceil(W * res)); c.height = Math.max(8, Math.ceil(H * res))
    const g = c.getContext('2d', { alpha: false })
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height)
    g.setTransform(res, 0, 0, res, W / 2 * res, H / 2 * res)
    return { c, g }
  }
  /** Una raya suelta: un garabato, una flecha, un corazón. `d` como en SVG, con centro en 0,0. */
  const raya = (g, ds, x, y, { k = 1, grueso = 5, gira = 0, tiempo = [0, 1], semilla = 1 } = {}) => {
    const c = Math.cos(gira) * k, s = Math.sin(gira) * k
    Letra.pinta(g, ds.map((d) => ({ n: 0, flaco: 1, p: Letra.puntos(d).map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]) })), { punta: grueso, redonda: true, semilla, tiempo })
  }
  /** Un renglón suelto, a pluma o a plumón, con su orilla izquierda (o su centro) en x y su altura de arriba en y. */
  const escribe = (g, t, x, y, { alto = 50, pluma = true, punta = 9, semilla = 1, baila = 1.3, gira = 0, centro = false, tiempo = [0, 1], cabe = 1e9 } = {}) => {
    const al = Math.min(alto, alto * cabe / (Letra.ancho(t) * alto / 100)), r = Letra.renglon(t, { alto: al, semilla, baila }), b = r.caja, ox = centro ? -(b[0] + b[2]) / 2 : -b[0]
    g.save(); g.translate(x, y); g.rotate(gira); g.translate(ox, 0)
    Letra.pinta(g, r.trazos, { punta: punta * al / 100, canto: 6 * al / 100, redonda: pluma, semilla, tiempo }); g.restore()
    return [b[2] - b[0], al]
  }
  const hornea = (renglones, K, { alto, res = 1, semilla = 1, cabe = 0.82, baila = 1, seco = 0, redonda = false, punta = 17, guias = true, entra = false, punto = 0, margen = 0, sube = 0 } = {}) => {
    const { c, g } = lienzo(K, res)
    const L = renglones.map((q) => (typeof q === 'string' ? { t: q } : q)), altos = L.map((q) => q.alto || alto), paso = 1.20
    let total = altos.reduce((a, b) => a + b * paso, 0) - altos[altos.length - 1] * (paso - 1), todo = L.reduce((a, q) => a + q.t.length, 0), y = -total / 2, van = 0, fin = null
    L.forEach((q, i) => {
      const ult = i === L.length - 1, grita = ult && punto && q.t.endsWith('!')
      if (grita) q = { ...q, t: q.t.slice(0, -1) + '|' }
      let al = altos[i], an = K.w * cabe - (ult && !grita ? punto * 2.9 : 0)
      if (entra) al = Math.min(al, al * an / (Letra.ancho(q.t) * al / 100))  // quien sí midió, la escribe del tamaño que cabe
      const r = Letra.renglon(q.t, { alto: al, semilla: semilla + i * 7, cabe: an, baila: q.baila ?? baila }), b = r.caja, pu = ult && !grita ? punto * 2.9 : 0
      const dx = margen ? -K.w / 2 + margen - b[0] : -(b[0] + b[2] + pu) / 2, dy = y + (altos[i] - al) * 0.5 - sube
      if (guias) {
        g.strokeStyle = 'rgb(0 0 120)'; g.lineWidth = 1.3
        for (const k of [0, 1]) { g.beginPath(); g.moveTo(-K.w * 0.43, dy + al * k + (i % 2 ? 2 : -2)); g.lineTo(K.w * (0.41 + 0.03 * k), dy + al * k + (k ? 2 : -1)); g.stroke() }
      }
      g.save(); g.translate(dx, dy)
      Letra.pinta(g, r.trazos, { punta: (redonda ? 9 : punta) * al / 100, canto: 6 * al / 100, semilla: semilla + i, seco, redonda, tiempo: [van / todo, (van + q.t.length) / todo] })
      g.restore()
      const ul = r.trazos[r.trazos.length - 1].p, pie = ul[ul.length - 1]
      fin = grita ? [dx + pie[0] - al * 0.01, dy + al * 0.99 - punto * 0.55] : [dx + b[2] + al * 0.075 + punto * 1.45, dy + al * 0.97 - punto * 0.72]
      van += q.t.length; y += altos[i] * paso
    })
    return { c, fin }
  }

  /** Del centro a una orilla, parejo; y de esa orilla a la de afuera, desvaneciéndose. Tres números por vértice: dónde y cuánto. */
  const falda = (F, j, c, A, B) => {
    const ini = j, n = A.length, v = (p, s) => { F[j++] = p[0]; F[j++] = p[1]; F[j++] = s }
    for (let i = 0; i < n; i++) { const a = A[i], b = A[(i + 1) % n], d = B[i], e = B[(i + 1) % n]; v(c, 1); v(a, 1); v(b, 1); v(a, 1); v(d, 0); v(b, 1); v(b, 1); v(d, 0); v(e, 0) }
    return (j - ini) / 3
  }
  const tapa = (F, j, c, A, z) => {
    const ini = j, v = (p) => { F[j++] = p[0]; F[j++] = p[1]; F[j++] = z }
    for (let i = 0; i < A.length; i++) { v(c); v(A[i]); v(A[(i + 1) % A.length]) }
    return (j - ini) / 3
  }

  // ── una caja viva ──
  const resorte = (s, k, c, dt) => { s.v += (-k * (s.p - s.a) - c * s.v) * dt; s.p += s.v * dt }
  class Caja {
    constructor(o) {
      Object.assign(this, { x: 0, y: 0, orilla: 6.6, color: 'rosa', nivel: 0, niveles: [], semilla: 1, prog: 1, prog2: 0, phi: 0, psi: 0, tiembla: 0, aire: 1, alza: 0, punto: 0, t: 0, muerta: false, gacha: 0, ola: 0, cinta: 0 }, o)
      this.esc = { p: 1, v: 0, a: 1 }; this.giro = { p: o.g || 0, v: 0, a: o.g || 0 }; this.ag = { p: 0, v: 0, a: 0 }; this.cola = []
      this.pon(0, 0)
    }
    /** Cambia de tamaño: los primeros `ya` picos salen abiertos y los demás brincan. */
    pon(nivel, ya) {
      const q = this.niveles[nivel], r = azar(this.semilla * 53 + nivel)
      this.nivel = nivel; this.K = q.K; this.tF = q.tex
      const n = q.K.n, orden = [...Array(n).keys()].sort((a, b) => ((a * 7) % n) - ((b * 7) % n))
      this.th = new Float32Array(n).fill(PI); this.tv = new Float32Array(n); this.ta = new Float32Array(n).fill(PI); this.td = new Float32Array(n); this.us = new Float32Array(n)
      orden.slice(0, q.abre || 0).forEach((i, j) => { this.ta[i] = 0; this.us[i] = 1; if (j < ya) this.th[i] = 0; else this.td[i] = this.t + 0.02 + 0.17 * r() })
    }
    /** Nadie contestó: otro jalón. */
    crece() {
      if (this.nivel >= this.niveles.length - 1 || this.cerrada) return false
      const ya = this.niveles[this.nivel].abre || 0
      this.esc.v += 7.5; this.giro.v += (this.nivel % 2 ? 1 : -1) * 3.4
      this.luego(0.055, () => this.pon(this.nivel + 1, ya))
      return true
    }
    /** Alguien contestó: los picos se doblan uno tras otro, se voltea y se escribe la respuesta. */
    contesta(tex, { rapido = 1, color = null } = {}) {
      if (this.cerrada) return
      this.cerrada = true; this.tB = tex; this.tintaB = color; this.tiembla = 0; this.giro.a *= 0.55
      const K = this.K, o = K.P.map((p, i) => i).sort((a, b) => K.P[a].ang - K.P[b].ang)
      let j = 0
      for (const i of o) if (K.P[i].e && this.ta[i] === 0) { this.ta[i] = -PI + 0.05; this.td[i] = this.t + 0.011 * j++ / rapido }
      const t0 = 0.10 + 0.011 * j / rapido
      this.esc.v -= 3
      this.luego(t0, () => { this.da = { t: this.t, d: 0.36 / rapido }; this.esc.v += 5 })
      this.luego(t0 + 0.19 / rapido, () => { this.escribe = { t: this.t, d: 0.34 / rapido } })
      this.listaEn = t0 + 0.62 / rapido
      this.luego(this.listaEn, () => { this.lista = true; if (this.punto) this.pt = { p: 0, v: 14, a: 1 } })
    }
    cae() { this.suelta = { t: this.t, vx: (this.x % 2 ? 1 : -1) * 60, vy: -260, vg: (this.giro.p > 0 ? 1 : -1) * 2.2 } }
    luego(s, f) { this.cola.push([this.t + s, f]) }
    paso(dt) {
      this.t += dt
      if (this.cola.length) { const ya = this.cola.filter((c) => c[0] <= this.t); if (ya.length) { this.cola = this.cola.filter((c) => c[0] > this.t); ya.forEach((c) => c[1]()) } }
      const k = Math.max(1, Math.ceil(dt * 220)), h = dt / k
      for (let s = 0; s < k; s++) {
        resorte(this.esc, 520, 17, h); resorte(this.giro, 260, 11, h)
        if (this.pt) resorte(this.pt, 620, 20, h)
        this.ag.a = this.gacha; resorte(this.ag, 46, 7, h)
        for (let i = 0; i < this.K.n; i++) {
          if (!this.K.P[i].e || this.t < this.td[i]) continue
          const cierra = this.ta[i] < -1, d = this.ta[i] - this.th[i]
          this.tv[i] += ((cierra ? 1150 : 820) * d - (cierra ? 40 : 21) * this.tv[i]) * h
          this.th[i] += this.tv[i] * h
          if (this.th[i] < -PI + 0.03) { this.th[i] = -PI + 0.03; this.tv[i] *= -0.25 }
        }
      }
      if (this.da) { const p = lim((this.t - this.da.t) / this.da.d); this.phi = PI * (p < 1 ? 1 + 2.1 * (p - 1) ** 3 + 1.1 * (p - 1) ** 2 : 1); this.alza = Math.sin(PI * p) }
      if (this.escribe) this.prog2 = lim((this.t - this.escribe.t) / this.escribe.d)
      if (this.suelta) { const q = this.suelta; q.vy += 3900 * dt; this.x += q.vx * dt; this.y += q.vy * dt; this.giro.p += q.vg * dt; this.giro.v = 0; this.giro.a = this.giro.p }
    }

    /** Arma los triángulos de este instante. `a`: cómo se pasa a la pantalla {k, x, y}. Devuelve cuántos vértices puso. */
    triangulos(F, j, vista, foco) {
      const K = this.K, O = this.orilla, m = O + 1.6 / Math.max(0.2, vista.k), n = K.n, tt = this.t, q5 = Math.floor(tt * 6), ur = this.tiembla
      const sac = ur ? Math.floor(tt * 24) : 0, sx = ur * 2.2 * Math.sin(sac * 2.4), sy = ur * 2.2 * Math.sin(sac * 3.7 + 1)
      const g = this.giro.p + ur * 0.012 * Math.sin(sac * 5.1) + (this.cerrada ? 0.3 : 1) * 0.010 * Math.sin(tt * 1.1 + this.semilla), cg = Math.cos(g), sg = Math.sin(g)
      const E = this.esc.p * (1 + 0.10 * this.alza) * (this.llega ?? 1), cf = Math.cos(this.phi), sf = Math.sin(this.phi), cp = Math.cos(this.psi), sp = Math.sin(this.psi)
      const X = this.x + sx, Y = this.y + sy, px = this.px || 0, py = this.py || 0
      let lx = foco[0] - X, ly = foco[1] - Y, lz = foco[2]
      const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll
      const est = this.estira ?? 1, pone = (x, y, z, u, v, d1, d2, luz, lado, cre, us, to, hx = x, hy = y) => {
        x = (x - px) * est; y -= py
        const y1 = y * cf - z * sf, z1 = y * sf + z * cf, x1 = x * cp + z1 * sp, z2 = -x * sp + z1 * cp, p = E * (1 + z2 * 0.0011)
        const wx = X + px + (x1 * cg - y1 * sg) * p, wy = Y + py + (x1 * sg + y1 * cg) * p
        F[j++] = vista.x + wx * vista.k; F[j++] = vista.y + wy * vista.k; F[j++] = u; F[j++] = v; F[j++] = d1; F[j++] = d2; F[j++] = luz; F[j++] = lado; F[j++] = cre; F[j++] = us; F[j++] = to; F[j++] = hx; F[j++] = hy
      }
      // hacia dónde mira cada cara, ya volteada y girada, y cuánta luz del foco le toca
      const cara = (ax, ay, az) => { const y1 = ay * cf - az * sf, z1 = ay * sf + az * cf, x1 = ax * cp + z1 * sp, z2 = -ax * sp + z1 * cp, s = z2 < 0 ? -1 : 1; return [0.37 + 0.67 * s * ((x1 * cg - y1 * sg) * lx + (x1 * sg + y1 * cg) * ly + z2 * lz), s < 0 ? 1 : 0] }
      const hv = (i, e) => e * (this.hier ?? 0.9) * Math.sin(q5 * 12.9 + i * 78.2)  // el hervor, poquito
      const dentro = () => {
        const [lu, la] = cara(0, 0, 1), iw = 1 / (K.w * MX), ih = (la ? -1 : 1) / (K.h * MY)
        for (let i = 0; i < n; i++) {
          const a = K.P[i], b = K.P[(i + 1) % n], z = K.P[(i + n - 1) % n], esq = (p, q) => { const sx = p.nx + q.nx, sy = p.ny + q.ny, s = m * 2 / (sx * sx + sy * sy); return [sx * Math.min(s, m * 1.4), sy * Math.min(s, m * 1.4)] }
          const e0 = esq(z, a), e1 = esq(a, b), x0 = a.a[0] + e0[0] + hv(i, 1), y0 = a.a[1] + e0[1] + hv(i + 40, 1), x1 = b.a[0] + e1[0] + hv((i + 1) % n, 1), y1 = b.a[1] + e1[1] + hv((i + 1) % n + 40, 1), us = this.us[i] ? 1 : 0
          // un poquito abombada: la orilla recibe otra luz que el centro
          const bor = (x, y) => lu + 0.055 * ((x * cg - y * sg) / K.w * lx * 2 + (x * sg + y * cg) / K.h * ly * 2)
          if (this.filo) {  // larga y flaca: en las esquinas también cuenta la orilla de junto, o se ve mordida
            const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, pico = (p, q) => p.ux * q.uy - p.uy * q.ux > 0.02, c0 = pico(z, a), c1 = pico(a, b), le = (p, x, y) => p.ap - x * p.nx - y * p.ny, v = (x, y, d, e) => pone(x, y, 0, 0.5 + x * iw, 0.5 + y * ih, d, e, x || y ? bor(x, y) : lu, la, x || y ? 0 : a.ap, us, 0.5)
            v(0, 0, a.ap, c0 ? z.ap : 999); v(x0, y0, -m, c0 ? le(z, x0, y0) : 999); v(xm, ym, -m, c0 ? le(z, xm, ym) : 999)
            v(0, 0, a.ap, c1 ? b.ap : 999); v(xm, ym, -m, c1 ? le(b, xm, ym) : 999); v(x1, y1, -m, c1 ? le(b, x1, y1) : 999); continue
          }
          pone(0, 0, 0, 0.5, 0.5, a.ap, 999, lu, la, a.ap, us, 0.5)
          pone(x0, y0, 0, 0.5 + x0 * iw, 0.5 + y0 * ih, -m, 999, bor(x0, y0), la, 0, us, 0.5)
          pone(x1, y1, 0, 0.5 + x1 * iw, 0.5 + y1 * ih, -m, 999, bor(x1, y1), la, 0, us, 0.5)
        }
      }
      const pico = (i) => {
        const p = K.P[i], e = p.e, ab = this.th[i] + (this.ta[i] === 0 ? this.aire * (0.085 * Math.sin(tt * 1.7 + i * 2.1 + this.semilla) + 0.05 * Math.sin(tt * 4.3 + i * 1.3)) + ur * 0.16 * Math.sin(sac * 1.9 + i * 2.6) - this.ag.p * (0.8 + 0.5 * p.tono) - this.ola * (0.30 + 0.30 * Math.sin(tt * 3.3 - p.ang * 2)) : 0), riza = this.ta[i] === 0 ? -0.34 : 0
        const tx = p.tx + hv(i + 9, 1.6), alt = e + m * 1.15, xi = (y) => (y * tx - m * p.l1) / e, xd = (y) => p.l - (y * (p.l - tx) - m * p.l2) / e
        const d1 = (x, y) => (x * e - y * tx) / p.l1, d2 = (x, y) => ((p.l - x) * e - y * (p.l - tx)) / p.l2
        const ys = [-0.6, alt * 0.55, alt], Ys = [0, 0, 0], Zs = [0, 0, 0], lz2 = []
        for (let s = 0; s < 2; s++) { const t = ab + riza * (s ? 0.9 : 0.25), dy = ys[s + 1] - ys[s], c = Math.cos(t), se = Math.sin(t); Ys[s + 1] = Ys[s] + dy * c; Zs[s + 1] = Zs[s] - dy * se; lz2.push(cara(p.nx * se, p.ny * se, c)) }
        const v = (x, s, L) => { const y = ys[s]; pone(p.a[0] + p.ux * x + p.nx * Ys[s], p.a[1] + p.uy * x + p.ny * Ys[s], Zs[s], -9, -9, d1(x, y), d2(x, y), L[0], L[1], y, 1, p.tono, p.a[0] + p.ux * x + p.nx * y, p.a[1] + p.uy * x + p.ny * y) }
        for (let s = 0; s < 2; s++) { const L = lz2[s], a = xi(ys[s]), b = xd(ys[s]), c = xi(ys[s + 1]), d = Math.max(c, xd(ys[s + 1])); v(a, s, L); v(b, s, L); v(c, s + 1, L); v(b, s, L); v(d, s + 1, L); v(c, s + 1, L) }
      }
      const ini = j, atras = [], frente = []
      for (let i = 0; i < n; i++) {
        const q = this.th[i]
        if (!K.P[i].e || q > (cf < 0 ? PI / 2 : PI - 0.02)) continue  // los que nunca se abrieron están atrás y no se ven
        ;((cf < 0 ? q < -PI / 2 : q > PI / 2) ? atras : frente).push(i)
      }
      atras.forEach(pico); dentro(); frente.forEach(pico)
      // el diurex: mitad en la cartulina y mitad en la pared. Ya se puso amarillo
      if (this.cinta && this.phi < 0.05 && (this.pega ?? 1) >= 1) {
        const [lu] = cara(0, 0, 1)
        for (let q = 0; q < this.cinta; q++) {
          const quiere = this.cinta === 1 ? (this.semilla % 2 ? -0.06 : 0.07) : q ? 0.33 : -0.33
          let mejor = 0, cerca = 1e9
          for (let i = 0; i < n; i++) { const p = K.P[i], x = (p.a[0] + p.ux * p.l / 2) / K.w; if (p.ny < -0.5 && Math.abs(x - quiere) < cerca) { cerca = Math.abs(x - quiere); mejor = i } }
          const p = K.P[mejor], an = Math.atan2(p.ny, p.nx) + 0.5 * Math.sin(this.semilla * 7.7 + q * 3), c = Math.cos(an), s = Math.sin(an), L = this.hoja ? 44 : 50, A = this.hoja ? 17 : 20, x0 = p.a[0] + p.ux * p.l / 2 + p.nx * 9, y0 = p.a[1] + p.uy * p.l / 2 + p.ny * 9
          const v = (a, b) => pone(x0 + a * L * c - b * A * s, y0 + a * L * s + b * A * c, 1, 0, 0, A * (1 - Math.abs(b)) + (b ? 0 : 0), L * (1 - Math.abs(a)), lu + 0.05 * a, 2, 0, 0, 0.5, a * L + q * 130 + this.semilla * 31, b * A)
          for (const [a, b] of [[-1, 0], [0, 0]]) for (const [u, w] of [[-1, 0], [0, 1]]) { v(a, u); v(a + 1, u); v(a, w); v(a + 1, u); v(a + 1, w); v(a, w) }
        }
      }
      return (j - ini) / 13
    }
    /** La silueta, para su sombra: llena hasta `den` y de ahí se va desvaneciendo hasta `fue`. */
    sombra(F, j, vista, den, fue) {
      const K = this.K, n = K.n, g = this.giro.p, cg = Math.cos(g), sg = Math.sin(g), E = this.esc.p * (this.llega ?? 1), cf = Math.abs(Math.cos(this.phi)), cp = Math.abs(Math.cos(this.psi)) * (this.estira ?? 1), lev = 1 + 2.2 * this.alza + (this.llega ? (1 - Math.min(1, this.pega ?? 1)) * 3 : 0), px = this.px || 0, py = this.py || 0
      const dx = (5.2 * lev) * this.orilla / 6.6, dy = (11 * lev) * this.orilla / 6.6, R = []
      for (let i = 0; i < n; i++) {
        const p = K.P[i]
        R.push(p.a)
        if (p.e) { const y = Math.max(0, Math.cos(this.th[i] - (this.ta[i] === 0 ? this.ag.p + this.ola * 0.3 : 0))) * p.e; R.push([p.a[0] + p.ux * p.tx + p.nx * y, p.a[1] + p.uy * p.tx + p.ny * y]) }
      }
      const pon = (q, mas) => { const r = Math.hypot(q[0], q[1]) || 1, f = 1 + mas / r, x = (q[0] * f - px) * cp, y = (q[1] * f - py) * cf; return [vista.x + (this.x + px + dx + (x * cg - y * sg) * E) * vista.k, vista.y + (this.y + py + dy + (x * sg + y * cg) * E) * vista.k] }
      return falda(F, j, pon([0, 0], 0), R.map((q) => pon(q, den)), R.map((q) => pon(q, fue)))
    }
    /** Dónde está parada: su centro, su giro y su tamaño de este instante. */
    pose() { const ur = this.tiembla, sac = ur ? Math.floor(this.t * 24) : 0; return [this.x + ur * 2.2 * Math.sin(sac * 2.4) + (this.px || 0), this.y + ur * 2.2 * Math.sin(sac * 3.7 + 1) + (this.py || 0), this.giro.p + ur * 0.012 * Math.sin(sac * 5.1) + (this.cerrada ? 0.3 : 1) * 0.010 * Math.sin(this.t * 1.1 + this.semilla), this.esc.p * (1 + 0.10 * this.alza) * (this.llega ?? 1)] }
    /** ¿Nomás se está meciendo? Si no cambia de forma, basta con su foto. */
    quieta() {
      const t = this.t, anda = (q) => q && t < q.t + q.d + 0.05
      if (this.cola.length || this.suelta || (this.estira ?? 1) !== 1 || (this.voz && this.prog < 1) || this.ola > 0.01 || (this.pega ?? 1) < 1 || this.psi || anda(this.da) || anda(this.escribe) || anda(this.escribeF) || Math.abs(this.ag.v) > 0.03) return false
      for (let i = 0; i < this.K.n; i++) if (this.K.P[i].e && this.ta[i] < PI && (t < this.td[i] || Math.abs(this.ta[i] - this.th[i]) > 0.03 || Math.abs(this.tv[i]) > 0.4)) return false
      return true
    }
    /** Lo que seguro tapa, tantito más chico que la cartulina: lo que quede abajo de esto ni se pinta. */
    nucleo(F, j, vista, z) {
      const K = this.K, n = K.n, cf = Math.cos(this.phi), sf = Math.sin(this.phi), cp = Math.cos(this.psi), sp = Math.sin(this.psi)
      if (Math.abs(cf * cp) < 0.4 || this.esc.p < 0.3) return 0
      const [X, Y, g, E] = this.pose(), cg = Math.cos(g), sg = Math.sin(g), px = this.px || 0, py = this.py || 0, mete = 2 + this.orilla * 1.1
      const pon = (q) => { const r = Math.hypot(q[0], q[1]) || 1, f = Math.max(0, 1 - mete / r), x = (q[0] * f - px) * (this.estira ?? 1), y = q[1] * f - py, y1 = y * cf, z1 = y * sf, x1 = x * cp + z1 * sp, z2 = -x * sp + z1 * cp, p = E * (1 + z2 * 0.0011); return [vista.x + (X + (x1 * cg - y1 * sg) * p) * vista.k, vista.y + (Y + (x1 * sg + y1 * cg) * p) * vista.k] }
      return tapa(F, j, pon([0, 0]), K.P.map((p) => pon(p.a)), z)
    }
  }
  /** El papel hecho bolita: de una hoja arrugada a una bola, en unos cuantos apretones. Cada pliegue tiene su altura, y de ahí sale su luz. */
  const bolita = (F, j, { x, y, r, paso, semilla = 1, rosa = 0.5 }, orilla) => {
    const q = azar(semilla * 71 + paso * 13), m = orilla + 1.2, ini = j, gira = paso * 0.9, anillos = []
    for (const [R, n, d] of [[0.001, 1, 0], [0.34, 6, 0.24], [0.70, 11, 0.17], [1, 17, 0.10]]) {
      const A = []
      for (let i = 0; i < n; i++) { const a = (i + (q() - 0.5) * 0.7) / n * 2 * PI + gira, f = r * (R + (q() - 0.5) * d); A.push({ a, x: Math.cos(a) * f, y: Math.sin(a) * f, z: r * (Math.sqrt(Math.max(0, 1 - R * R)) * 0.85 + (q() - 0.5) * 0.62 * (1 - R * 0.5)), f }) }
      anillos.push(A)
    }
    const mancha = (a, b) => Math.sin(a * 4.1 / r + b * 2.6 / r + paso * 1.9 + semilla) + 0.7 * Math.sin(b * 5.3 / r - a * 1.7 / r + paso + 2) > 0.9 - rosa * 1.7 ? 0 : 1
    const v = (p, d, luz, lado) => { F[j++] = x + p[0]; F[j++] = y + p[1]; F[j++] = -9; F[j++] = -9; F[j++] = d; F[j++] = 999; F[j++] = luz; F[j++] = lado; F[j++] = 30; F[j++] = 0; F[j++] = 0.5; F[j++] = p[0] * 3 + paso * 60; F[j++] = p[1] * 3 }
    const cara = (p, o, s, borde) => {
      let nx = (o.y - p.y) * (s.z - p.z) - (o.z - p.z) * (s.y - p.y), ny = (o.z - p.z) * (s.x - p.x) - (o.x - p.x) * (s.z - p.z), nz = (o.x - p.x) * (s.y - p.y) - (o.y - p.y) * (s.x - p.x)
      const l = Math.hypot(nx, ny, nz) * (nz < 0 ? -1 : 1) || 1, luz = 0.34 + 0.72 * lim((nx * -0.42 + ny * -0.66 + nz * 0.63) / l, -0.15, 1), lado = mancha((p.x + o.x + s.x) / 3, (p.y + o.y + s.y) / 3)
      for (const t of [p, o, s]) { const fuera = borde && borde.includes(t), h = Math.hypot(t.x, t.y) || 1, e = fuera ? 1 + m / h : 1; v([t.x * e, t.y * e], borde ? (fuera ? -m : r * 0.3) : 99, luz, lado) }
    }
    for (let k = 0; k < 3; k++) {  // entre anillo y anillo, triángulos que se van turnando
      const A = anillos[k], B = anillos[k + 1], na = A.length, nb = B.length
      let a = 0, b = 0
      while (a < na || b < nb) {
        const pa = A[a % na], pb = B[b % nb], sa = A[(a + 1) % na], sb = B[(b + 1) % nb]
        if (na > 1 && a < na && (b >= nb || (a + 1) / na < (b + 1) / nb)) { cara(pa, pb, sa, k === 2 ? [pb] : null); a++ } else { cara(pa, pb, sb, k === 2 ? [pb, sb] : null); b++ }
        if (na === 1) a = 1
      }
    }
    return (j - ini) / 13
  }
  window.Cajas = { Caja, falda, tapa, arma, corta, hoja, hornea, lienzo, escribe, raya, bolita, MX, MY, lim, resorte }
})()
