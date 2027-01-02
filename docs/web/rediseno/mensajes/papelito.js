/* El papelito de la niña: una hoja de cuaderno que se dobla en cuatro, como el de «¿quieres ser mi novia? sí o no».
   Dos dobleces: el de en medio (A, lo de abajo sube) y el del lomo (B, lo derecho se cierra como libro). */
;(() => {
  'use strict'
  const { MX, MY, lim, resorte } = Cajas, PI = Math.PI
  class Papelito {
    constructor(o) {
      Object.assign(this, { x: 0, y: 0, w: 458, h: 290, orilla: 6.6, color: 'papel', hoja: 2, semilla: 5, prog: 1, prog2: 1, phi: 0, psi: 0, t: 0, alza: 0, pantalla: true }, o)
      this.esc = { p: 1, v: 0, a: 1 }; this.giro = { p: 0, v: 0, a: 0 }; this.A = { p: 0, v: 0, a: 0 }; this.B = { p: 0, v: 0, a: 0 }; this.cola = []
      this.K = { w: this.w, h: this.h }
    }
    luego(s, f) { this.cola.push([this.t + s, f]) }
    paso(dt) {
      this.t += dt
      if (this.cola.length) { const ya = this.cola.filter((c) => c[0] <= this.t); if (ya.length) { this.cola = this.cola.filter((c) => c[0] > this.t); ya.forEach((c) => c[1]()) } }
      const k = Math.max(1, Math.ceil(dt * 220)), h = dt / k
      for (let s = 0; s < k; s++) {
        resorte(this.esc, 300, 17, h); resorte(this.giro, 120, 10, h)
        for (const q of [this.A, this.B]) {
          const cierra = q.a > 1; resorte(q, cierra ? 210 : 105, cierra ? 24 : 11, h)
          if (q.p < 0) { q.p = 0; q.v *= -0.3 }
          if (q.p > PI) { q.p = PI; q.v *= -0.2 }
        }
      }
    }
    /** Cuánto se corre el centro, para que doblado siga en medio. */
    centro() { return [this.w / 4 * (1 - Math.max(0, Math.cos(this.B.p))), this.h / 4 * (1 - Math.max(0, Math.cos(this.A.p)))] }
    triangulos(F, j, vista, foco) {
      const { w, h } = this, m = this.orilla + 1.6 / Math.max(0.2, vista.k), ini = j, N = 3, A = this.A.p + 0.055, B = this.B.p + 0.045, lA = lim(this.A.v * 0.035, -0.7, 0.7), lB = lim(this.B.v * 0.035, -0.7, 0.7)
      const g = this.giro.p, cg = Math.cos(g), sg = Math.sin(g), E = this.esc.p * (this.llega ?? 1), cf = Math.cos(this.phi), sf = Math.sin(this.phi), cp = Math.cos(this.psi), sp = Math.sin(this.psi), [ox, oy] = this.centro()
      let lx = foco[0] - this.x, ly = foco[1] - this.y, lz = foco[2]; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll
      const plX = B > PI / 2, plY = A > PI / 2
      const panel = (sx, sy) => {
        const us = [plX ? -m : -0.5, w / 6, w / 3, w / 2 + m], vs = [plY ? -m : -0.5, h / 6, h / 3, h / 2 + m], P = []
        for (let k = 0; k <= N; k++) {
          // por renglones: cuánto sube lo de abajo al doblarse. La punta llega tarde
          let Y = -vs[k], Z = 0, a = 0
          if (sy > 0) { Y = Math.min(vs[k], 0) * Math.cos(A); Z = Math.min(vs[k], 0) * Math.sin(A); a = A; for (let q = 1; q <= k; q++) { a = lim(A - lA * (q / N) ** 2, 0, PI); const d = vs[q] - Math.max(0, vs[q - 1]); Y += d * Math.cos(a); Z += d * Math.sin(a) } }
          for (let i = 0; i <= N; i++) {
            let X = -us[i], Zb = Z, b = 0, nx = 0
            const ny = sy > 0 ? -Math.sin(a) : 0, nz = sy > 0 ? Math.cos(a) : 1
            let nzz = nz
            if (sx > 0) {
              X = Math.min(us[i], 0) * Math.cos(B); let z = Math.min(us[i], 0) * Math.sin(B); b = B
              for (let q = 1; q <= i; q++) { b = lim(B - lB * (q / N) ** 2, 0, PI); const d = us[q] - Math.max(0, us[q - 1]); X += d * Math.cos(b); z += d * Math.sin(b) }
              X -= Z * Math.sin(b); Zb = z + Z * Math.cos(b); nx = -nz * Math.sin(b); nzz = nz * Math.cos(b)
            }
            // el giro de toda la hoja
            const px = X + ox, py = Y + oy, y1 = py * cf - Zb * sf, z1 = py * sf + Zb * cf, x1 = px * cp + z1 * sp, z2 = -px * sp + z1 * cp, p = E * (1 + z2 * 0.0011)
            const n1 = ny * cf - nzz * sf, q1 = ny * sf + nzz * cf, n0 = nx * cp + q1 * sp, n2 = -nx * sp + q1 * cp, s = n2 < 0 ? -1 : 1
            const luz = 0.37 + 0.67 * s * ((n0 * cg - n1 * sg) * lx + (n0 * sg + n1 * cg) * ly + n2 * lz)
            const hx = sx * us[i], hy = sy * vs[k], fx = s > 0 ? hx : sy > 0 ? hx : -hx, fy = s > 0 ? hy : sy > 0 ? -hy : hy + h / 2
            const dx = Math.min(w / 2 - us[i], plX ? us[i] : 999), dy = Math.min(h / 2 - vs[k], plY ? vs[k] : 999)
            P.push([vista.x + (this.x + (x1 * cg - y1 * sg) * p) * vista.k, vista.y + (this.y + (x1 * sg + y1 * cg) * p) * vista.k, 0.5 + fx / (w * MX), 0.5 + fy / (h * MY), dx, dy, luz, s > 0 ? 0 : 1, sy < 0 ? 1 : 0, 0, 0.5, hx, hy])
          }
        }
        for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i; for (const q of [a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1]) for (const v of P[q]) F[j++] = v }
      }
      panel(-1, -1); panel(-1, 1)
      if (plX) { panel(1, 1); panel(1, -1) } else { panel(1, -1); panel(1, 1) }
      return (j - ini) / 13
    }
    sombra(F, j, vista, den, fue) {
      const { w, h } = this, g = this.giro.p, cg = Math.cos(g), sg = Math.sin(g), E = this.esc.p * (this.llega ?? 1), lev = 1 + 2.6 * this.alza, cf = Math.abs(Math.cos(this.phi)), cp = Math.abs(Math.cos(this.psi)), [ox, oy] = this.centro()
      const dx = 5.2 * lev * this.orilla / 6.6, dy = 11 * lev * this.orilla / 6.6, pon = (x, y) => { x *= cp; y *= cf; return [vista.x + (this.x + dx + (x * cg - y * sg) * E) * vista.k, vista.y + (this.y + dy + (x * sg + y * cg) * E) * vista.k] }
      const Q = (mas) => { const [x0, y0, x1, y1] = this.caja(mas); return [pon(x0, y0), pon(x1, y0), pon(x1, y1), pon(x0, y1)] }, [a, b, c, d] = this.caja(0)
      return Cajas.falda(F, j, pon((a + c) / 2, (b + d) / 2), Q(den), Q(fue))
    }
    pose() { return [this.x, this.y, this.giro.p, this.esc.p * (this.llega ?? 1)] }
    quieta() { const fijo = (s) => Math.abs(s.v) < 0.02 && (s.p < 0.01 || s.p > PI - 0.01); return fijo(this.A) && fijo(this.B) && Math.abs(this.phi) + Math.abs(this.psi) < 0.001 && !this.alza && (this.prog ?? 1) >= 1 }
    /** Hasta dónde llega lo que se ve, según qué tan doblado está. */
    caja(mas) { const { w, h } = this, [ox, oy] = this.centro(); return [-w / 2 + ox - mas, -h / 2 + oy - mas, Math.max(0, Math.cos(this.B.p)) * w / 2 + ox + mas, Math.max(0, Math.cos(this.A.p)) * h / 2 + oy + mas] }
    nucleo(F, j, vista, z) {  // nomás cuando está quieto: a medio doblar no se sabe qué tapa
      const fijo = (s) => Math.abs(s.v) < 0.02 && (s.p < 0.01 || s.p > PI - 0.01)
      if (!fijo(this.A) || !fijo(this.B) || Math.abs(this.phi) + Math.abs(this.psi) > 0.01) return 0
      const g = this.giro.p, cg = Math.cos(g), sg = Math.sin(g), E = this.esc.p * (this.llega ?? 1), [a, b, c, d] = this.caja(-16), pon = (x, y) => [vista.x + (this.x + (x * cg - y * sg) * E) * vista.k, vista.y + (this.y + (x * sg + y * cg) * E) * vista.k]
      return Cajas.tapa(F, j, pon((a + c) / 2, (b + d) / 2), [pon(a, b), pon(c, b), pon(c, d), pon(a, d)], z)
    }
  }

  // ── lo que escribió la niña ──
  const CORAZON = ['M0 -8C-14 -27 -36 -8 0 21C36 -8 14 -27 0 -8'], FLECHA = ['M-4 -22C-14 -8 10 2 1 19', 'M-10 8L1 21L12 9'], ESTRELLA = ['M-13 14L1 -18L13 14L-17 -5L18 -7L-13 14']
  const GATO = ['M-17 -3L-20 -24L-7 -14C-2 -16 3 -16 7 -14L20 -24L17 -3C19 11 9 18 0 18C-9 18 -19 11 -17 -3', 'M-10 0C-8 4 -4 4 -3 0', 'M3 0C4 4 8 4 10 0', 'M-2 7L0 9L2 7', 'M-14 8L-28 6', 'M-14 11L-27 13', 'M14 8L28 6', 'M14 11L27 13']
  const dobleces = (g, w, h) => { g.strokeStyle = 'rgb(0 0 150)'; g.lineWidth = 1.7; for (const [a, b] of [[[0, -h / 2], [1.5, h / 2]], [[-w / 2, 1], [w / 2, -1]]]) { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke() } }
  /** Por dentro: la pregunta. Por fuera: «para ti» (doblado en cuatro) y «ya casi» (a medio abrir). */
  const textos = (K, res) => {
    const { w, h } = K, { lienzo, escribe, raya } = Cajas
    const a = lienzo(K, res), b = lienzo(K, res)
    dobleces(a.g, w, h)
    escribe(a.g, '¿Se te juntan', -w * 0.325, -h * 0.415, { alto: 52, semilla: 4, cabe: w * 0.66, tiempo: [0, 0.38], gira: -0.012 })
    escribe(a.g, 'los mensajes?', -w * 0.325, -h * 0.185, { alto: 52, semilla: 9, cabe: w * 0.66, tiempo: [0.38, 0.78], gira: 0.008 })
    escribe(a.g, 'atte. la de la cartulina', -w * 0.075, h * 0.062, { alto: 20, punta: 11, cabe: w * 0.48, semilla: 3, tiempo: [0.8, 1], baila: 1.5, gira: -0.03 })
    raya(a.g, GATO, w * 0.415, -h * 0.30, { k: 0.80, grueso: 2.5, tiempo: [0.9, 1], gira: 0.12 })
    escribe(b.g, 'para ti', -w * 0.452, h * 0.135, { alto: 48, punta: 10, semilla: 7, tiempo: [0, 1], gira: -0.06, cabe: w * 0.36 })
    raya(b.g, CORAZON, -w * 0.075, h * 0.375, { k: 0.78, grueso: 4.4, gira: 0.16 })
    escribe(b.g, 'ya casi', -w * 0.27, -h * 0.385, { alto: 54, punta: 10, semilla: 12, gira: 0.02, cabe: w * 0.48 })
    raya(b.g, FLECHA, w * 0.335, -h * 0.25, { k: 1.45, grueso: 4.8 }); raya(b.g, ESTRELLA, -w * 0.385, -h * 0.25, { k: 0.9, grueso: 3.6, gira: -0.2 })
    return [a.c, b.c]
  }
  window.Papelito = Papelito; Papelito.textos = textos
})()
