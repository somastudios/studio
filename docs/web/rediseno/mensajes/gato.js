/* El que cuenta la historia es el gato. Habla como en un videojuego: sale de un brinco, lo teclea, lo lees y se quita.
   No abre los dos ojos por nada. */
;(() => {
  'use strict'
  const { Caja, corta, arma, lienzo, lim, resorte } = Cajas, PI = Math.PI
  const AQUI = [120, 1548], RENGLON = 1590, POR_SEGUNDO = 30   // su cara; el renglón va en el filo del mostrador, sin tocar la cobija
  const CREMA = [0.99, 0.93, 0.80], ORO = [1.0, 0.80, 0.19], CIELO = [0.47, 0.73, 1.0]

  /** La tira: larga, chueca y con la punta cortada distinto cada vez. */
  const tira = (w, h, s) => {
    const r = Letra.azar(s * 613 + 5), a = w / 2, b = h / 2, j = (q) => (r() - 0.5) * q, n = Math.max(2, Math.round(w / 230)), V = []
    for (let i = 0; i <= n; i++) V.push([-a + w * i / n + (i && i < n ? j(60) : 0), -b + (i % 2 ? -1 : 1) * 4 + j(7)])
    V.push(...[[[a - 26 + j(10), j(14)]], [[a + 30, j(20)]], []][s % 3]); if (s % 3 === 2) V[V.length - 1][0] += 24
    for (let i = n; i >= 0; i--) V.push([-a + w * i / n + (i && i < n ? j(60) : 0), i ? b + (i % 2 ? 1 : -1) * 4 + j(7) : b * 0.5])
    return arma(V, w, h, () => 0, r)
  }
  /** Su estrella: picos para arriba y a los lados. Para abajo no, que ahí está dormido el tigre. */
  const estrella = () => {
    const K = corta({ w: 158, h: 146, n: 11, semilla: 12, largo: 1, cuadra: 2.05 })
    for (const p of K.P) { const s = Math.sin(p.ang); p.e = s > 0.42 ? 0 : Math.min(54, p.e * 0.95) * (s > -0.15 ? 0.62 : 1); p.l1 = Math.hypot(p.tx, p.e) || 1; p.l2 = Math.hypot(p.l - p.tx, p.e) || 1 }
    return K
  }
  /** «*Pero* te escribieron.»: entre asteriscos va en amarillo; entre guiones bajos, en azul, que es de Soma. */
  const lee = (t) => { const L = []; let q = 0; for (const c of t) { if (c === '*') q = q ? 0 : 1; else if (c === '_') q = q ? 0 : 2; else L.push([c, q]) } return L }

  class Narrador {
    /** `textura`: cómo se sube una imagen; `res`: qué tan fina; `suena`: a quién se le avisa de cada golpe. */
    constructor({ textura, res, suena, quieto }) {
      Object.assign(this, { textura, res, suena, quieto, caras: null, frase: null, sigue: null, t: 0, hecho: {}, letra: -1 })
      this.cara = { p: 0, v: 0, a: 0 }; this.gira = { p: 0, v: 0, a: 0 }; this.brinca = { p: 0, v: 0, a: 0 }
      const K = estrella(); this.K = K
      this.pico = new Caja({ id: 'gato-estrella', voz: true, color: 'ambar', niveles: [{ K, abre: K.n, tex: textura(lienzo(K, 0.1).c) }], semilla: 5, orilla: 6, vida: 0.5, aire: 1.3 })
      ;[this.pico.x, this.pico.y] = AQUI; this.guarda()
    }
    guarda() { const c = this.pico; c.esc.p = c.esc.a = c.esc.v = 0; c.th.fill(PI); c.ta.fill(PI); c.tv.fill(0); this.renglon = null; this.frase = null; this.cara.p = this.cara.a = this.cara.v = 0; this.sale = 0 }
    /** La deja lista desde antes, para que al hablar no haya tirón. */
    prepara(t) {
      if (this.hecho[t]) return this.hecho[t]
      const L = lee(t), S = L.map((l) => l[0]).join(''), s = 1 + Object.keys(this.hecho).length, tope = 730
      let alto = 62, r = Letra.renglon(S, { alto, semilla: s + 2, baila: 0.75, aire: 15 })
      if (r.caja[2] - r.caja[0] > tope) { alto *= tope / (r.caja[2] - r.caja[0]); r = Letra.renglon(S, { alto, semilla: s + 2, baila: 0.75, aire: 15 }) }
      const an = r.caja[2] - r.caja[0], w = Math.max(250, 136 + an + 46), K = tira(w, 86, s), { c, g } = lienzo(K, this.res), N = S.length, punta = 18 * alto / 100, canto = 10 * alto / 100
      g.translate(-w / 2 + 138 - r.caja[0], -alto * 0.5 + 1)
      for (let i = 0; i < N; i++) {  // cada letra aparece completa, cuando le toca
        const q = r.trazos.filter((z) => z.n === i), h = (i + 0.5) / N * 0.985
        if (!q.length) continue
        const copia = () => q.map((z) => ({ ...z, p: z.p.map((v) => [...v]) }))
        Letra.pinta(g, copia(), { punta, canto, angulo: -0.32, semilla: s + i, tiempo: [h, h] })
        if (L[i][1]) { g.globalCompositeOperation = 'lighter'; Letra.pinta(g, copia(), { punta, canto, angulo: -0.32, semilla: s + i, color: 'rgb(0 0 255)' }); g.globalCompositeOperation = 'source-over' }
      }
      const azul = L.some((l) => l[1] === 2)
      return (this.hecho[t] = { t, S, K, w, N, tex: this.textura(c), gira: [-0.016, 0.012, -0.008, 0.018][s % 4], otra: azul ? CIELO : ORO })
    }
    /** `fija`: se queda puesta. `cara`: ojo, lado, abajo o duerme. */
    di(t, { fija = false, cara = 'ojo', alza = 0 } = {}) { this.sigue = { f: this.prepara(t), fija, cara, alza }; this.texto = this.sigue.f.S; if (this.quieto) { this.pon(); this.acaba() } }
    pon() {
      const { f, fija, cara, alza } = this.sigue, antes = this.renglon
      this.sigue = null; this.alza = alza; this.pico.y = AQUI[1] - alza; this.frase = f; this.fija = fija; this.gesto = cara; this.letra = -1
      const c = this.renglon = new Caja({ id: 'gato-tira', voz: true, color: 'tinta', filo: true, niveles: [{ K: f.K, abre: 0, tex: f.tex }], g: f.gira, semilla: 3, orilla: 6.2, tinta: CREMA, otra: f.otra, vida: 0.34, hier: 2.0, prog: 0, estira: antes ? 0.34 : 0.02 })
      c.px = -f.w / 2; c.x = AQUI[0] + f.w / 2; c.y = RENGLON - alza; c.est = { p: c.estira, v: antes ? 6 : 0, a: 1 }
      const p = this.pico
      if (!antes) { p.esc.p = 0.1; p.esc.a = 1; p.esc.v = 13; p.giro.p = -1.5; p.giro.a = -0.03; p.giro.v = 9; this.cara.p = 0.1; this.cara.a = 1; this.cara.v = 11; this.gira.p = -0.7 } else { p.esc.v += 4; p.giro.v += 3; this.cara.v += 3.4; this.gira.v += f.N % 2 ? 2.4 : -2.4 }
      for (let i = 0; i < this.K.n; i++) if (this.K.P[i].e) { p.ta[i] = 0; p.us[i] = 1; p.td[i] = p.t + (antes ? 0 : 0.07 + 0.016 * ((i * 5) % this.K.n)); if (antes) p.tv[i] -= 5 }
      this.t0 = this.t + (antes ? 0.10 : 0.24); this.t1 = this.t0 + f.N / POR_SEGUNDO; this.t2 = this.t1 + Math.max(1.05, 0.55 + f.N * 0.042); this.oreja = this.t + 0.16; this.sale = 1
      this.suena('gato', { texto: f.S, nueva: !antes })
    }
    acaba() { const c = this.renglon, p = this.pico; c.est.p = c.estira = 1; c.est.v = 0; c.prog = 1; p.esc.p = 1; p.esc.v = 0; p.giro.p = p.giro.a; p.giro.v = 0; this.cara.p = 1; this.cara.v = 0; this.gira.p = 0; for (let i = 0; i < this.K.n; i++) p.th[i] = p.ta[i]; this.t0 = this.t1 = this.t; this.t2 = 1e9 }
    calla() { if (this.sale === 1) { this.sale = 2; this.fuera = this.t; this.renglon.est.a = 0.02; for (let i = 0; i < this.K.n; i++) { this.pico.ta[i] = PI; this.pico.td[i] = this.pico.t + 0.05 } this.suena('gato-fuera') } this.sigue = null }
    get habla() { return this.sale === 1 && this.t > this.t0 && this.t < this.t1 }
    paso(dt) {
      this.t += dt
      if (this.sigue && this.sale !== 2) this.pon()
      if (!this.sale) return
      const c = this.renglon, p = this.pico, k = Math.ceil(dt * 220), h = dt / k
      for (let i = 0; i < k; i++) { resorte(c.est, this.sale === 2 ? 900 : 560, this.sale === 2 ? 44 : 27, h); resorte(this.cara, 430, 19, h); resorte(this.gira, 210, 12, h); resorte(this.brinca, 620, 24, h) }
      c.estira = Math.abs(c.est.p - 1) < 0.0015 && Math.abs(c.est.v) < 0.02 ? 1 : Math.max(0.01, c.est.p)
      c.prog = lim((this.t - this.t0) / (this.t1 - this.t0 || 1))
      const i = Math.floor(c.prog * this.frase.N - 0.35)
      if (i > this.letra && this.sale === 1) { this.letra = i; const l = this.frase.S[i]; if (l && l !== ' ') { this.brinca.v += i % 2 ? 1.5 : -0.6; this.suena('letra', { letra: l, i, fin: i >= this.frase.N - 1 }) } }
      c.paso(dt); p.paso(dt)
      if (this.sale === 1 && !this.fija && !this.sigue && this.t > this.t2) this.calla()
      if (this.sale === 2) { if (this.t - this.fuera > 0.09 && p.esc.a) { p.esc.a = 0; p.giro.a = 1.3; this.cara.a = 0; this.gira.a = 0.9 } if (this.t - this.fuera > 0.30) { const s = this.sigue; this.guarda(); this.gira.a = 0; p.giro.a = 0; this.sigue = s } }
    }
    /** Cuál de sus caras toca: un ojo abierto, parpadea de vez en cuando y mueve la oreja al empezar. */
    gestoDe() {
      if (this.gesto === 'duerme') return 'duerme'
      const s = (this.t - (this.t0 || 0)) % 2.7
      if (this.t < this.oreja && !this.quieto) return 'oreja'
      if (!this.quieto && s > 2.34) return s < 2.40 || s > 2.50 ? 'medio' : 'duerme'
      return this.caras[this.gesto] ? this.gesto : 'ojo'
    }
    /** Dónde va su cara y de qué tamaño, en medidas de la foto: centro, giro, ancho y aplastada. */
    donde() { const e = Math.max(0, this.cara.p), b = this.brinca.p; return { x: AQUI[0] + 2, y: this.pico.y + 2 - b * 7, g: this.gira.p * 0.5 + b * 0.05, w: 196 * e, sx: 1 - b * 0.05, sy: 1 + b * 0.07 } }
  }
  window.Narrador = Narrador
})()
