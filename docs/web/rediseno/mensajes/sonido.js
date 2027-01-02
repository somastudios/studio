/* Boceto de sonido: todo hecho con código, para sentirlo. Papel, plumón, madera, vidrio y el reloj de la pared.
   Para cambiarlo por el bueno: cada golpe tiene su nombre en GOLPES; en vez de lo que hay, toca ahí tu muestra. */
;(() => {
  'use strict'
  const NOTAS = [587.33, 659.26, 783.99, 880, 987.77, 1174.66, 1318.51]  // re mi sol la si re mi: una por cada mensaje contestado
  /** Arma los instrumentos sobre cualquier contexto de audio, en vivo o para grabar. */
  const arma = (ctx) => {
    const junta = ctx.createGain(), fuera = ctx.createGain(), com = ctx.createDynamicsCompressor(), cuarto = ctx.createConvolver(), moja = ctx.createGain(), fondo = ctx.createGain(), sr = ctx.sampleRate
    com.threshold.value = -16; com.ratio.value = 4; com.attack.value = 0.003; com.release.value = 0.16
    let sem = 7
    const azar = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647 }
    const L = ctx.createBuffer(1, sr * 2, sr), d = L.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = azar() * 2 - 1
    const I = ctx.createBuffer(2, Math.round(sr * 0.42), sr)  // el cuartito de la tienda
    for (let c = 0; c < 2; c++) { const q = I.getChannelData(c); let b = 0; for (let i = 0; i < q.length; i++) { b += (azar() * 2 - 1 - b) * 0.42; q[i] = b * (1 - i / q.length) ** 3.4 } }
    cuarto.buffer = I; moja.gain.value = 0.20
    junta.connect(com); junta.connect(cuarto); cuarto.connect(moja); moja.connect(com); fondo.connect(com); com.connect(fuera); fuera.connect(ctx.destination); fuera.gain.value = 1.25
    const sobre = (t, g, a, r, pan, a_ = junta) => { const n = ctx.createGain(); n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + a); n.gain.exponentialRampToValueAtTime(0.0001, t + a + r); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; n.connect(p); p.connect(a_) } else n.connect(a_); return n }
    /** Un pedacito de ruido filtrado: con eso se hace casi todo el papel. */
    const aire = (t, r, { f = 2000, f1 = f, q = 1, g = 0.2, a = 0.002, tipo = 'bandpass', pan = 0 } = {}) => { const s = ctx.createBufferSource(), x = ctx.createBiquadFilter(), n = sobre(t, g, a, r, pan); s.buffer = L; x.type = tipo; x.Q.value = q; x.frequency.setValueAtTime(f, t); x.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + a + r); s.connect(x); x.connect(n); s.start(t, azar() * 1.4, a + r + 0.05) }
    const tono = (t, r, { f = 440, f1 = f, g = 0.2, a = 0.002, tipo = 'sine', pan = 0, pasa = 0 } = {}) => { const o = ctx.createOscillator(), n = sobre(t, g, a, r, pan); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + r); if (pasa) { const x = ctx.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = pasa; o.connect(x); x.connect(n) } else o.connect(n); o.start(t); o.stop(t + a + r + 0.05) }
    /** Papel que cruje: muchos tronidos chiquitos, sin orden. */
    const cruje = (t, dur, n, { f = 3200, g = 0.1, baja = 1 } = {}) => { for (let i = 0; i < n; i++) { const p = azar() ** 1.15; aire(t + p * dur, 0.006 + azar() * 0.02, { f: f * (0.55 + azar() * 1.1) * (1 - (1 - baja) * p), q: 1.4 + azar() * 3, g: g * 1.9 * (0.25 + azar() * 0.9), pan: azar() * 0.6 - 0.3 }) } }
    const vidrio = (t, f, g = 0.2, r = 0.9) => { tono(t, r, { f, g }); tono(t, r * 0.42, { f: f * 2.76, g: g * 0.34 }); tono(t, r * 0.18, { f: f * 5.4, g: g * 0.2 }); aire(t, 0.008, { f: 6400, q: 2, g: g * 0.5 }) }
    const plumon = (t, dur, g = 0.045) => { const n = Math.max(3, Math.round(dur / 0.07)); for (let i = 0; i < n; i++) { const f = 2300 + azar() * 1500; aire(t + i * dur / n, dur / n * 0.72, { f, f1: f * (0.78 + azar() * 0.5), q: 15, g: g * (0.7 + azar() * 0.8), a: 0.012 }); aire(t + i * dur / n, dur / n * 0.7, { f: 900, q: 0.7, g: g * 0.55, a: 0.01 }) } }
    const tic = (t, par, g) => { aire(t, 0.008, { f: par ? 3600 : 2900, q: 5, g }); tono(t, 0.02, { f: par ? 1250 : 980, g: g * 0.45, tipo: 'triangle' }) }
    // el zumbido del foco
    const zum = ctx.createGain(), zf = ctx.createBiquadFilter(), zo = [120, 240.4, 359.3].map((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i ? 'sine' : 'sawtooth'; o.frequency.value = f; g.gain.value = [0.5, 0.3, 0.16][i]; o.connect(g); g.connect(zf); return o })
    zf.type = 'lowpass'; zf.frequency.value = 520; zum.gain.value = 0.0001; zf.connect(zum); zum.connect(fondo)
    const foco = (t, g, en = 0.4) => { zum.gain.cancelScheduledValues(t); zum.gain.setTargetAtTime(g, t, en / 3) }

    const GOLPES = {
      empieza: (t) => foco(t, 0.011, 1.2),
      // la caja del gato: sale de un brinco y se guarda
      gato: (t, { nueva }) => { aire(t, 0.10, { f: nueva ? 700 : 1100, f1: 2900, q: 1.1, g: 0.16, a: 0.03 }); tono(t + 0.02, 0.07, { f: 240, f1: 430, g: 0.09, tipo: 'triangle' }); aire(t + 0.12, 0.03, { f: 2300, q: 0.8, g: 0.20 }) },
      'gato-fuera': (t) => aire(t, 0.14, { f: 2400, f1: 600, q: 1.1, g: 0.11, a: 0.02 }),
      // su voz: un bip ronco por letra. Habla bajito y siempre igual de serio; en el punto final baja
      letra: (t, { letra = 'a', fin }) => { const c = letra.toLowerCase().charCodeAt(0), f = (fin ? 118 : 142 + (c * 7) % 5 * 9) * (/[aeiouáéíóú]/i.test(letra) ? 1.12 : 1); tono(t, 0.042, { f, f1: f * 0.94, g: 0.115, tipo: 'square', pasa: 820, a: 0.003 }); tono(t, 0.036, { f: f * 1.51, f1: f * 1.38, g: 0.045, tipo: 'sawtooth', pasa: 1500, a: 0.003 }); aire(t, 0.012, { f: 1500, q: 1.5, g: 0.03 }) },
      vibra: (t) => { for (const k of [0, 0.20]) { tono(t + k, 0.13, { f: 152, f1: 149, g: 0.11, a: 0.012, tipo: 'square', pasa: 430 }); aire(t + k, 0.12, { f: 320, q: 2, g: 0.10, a: 0.015 }) } tono(t, 0.05, { f: 1180, f1: 1560, g: 0.03 }) },
      brinca: (t) => aire(t, 0.30, { f: 520, f1: 2700, q: 1.3, g: 0.13, a: 0.08 }),
      pega: (t) => { aire(t, 0.045, { f: 1900, q: 0.6, g: 0.42 }); tono(t, 0.09, { f: 128, f1: 72, g: 0.34 }); aire(t + 0.03, 0.07, { f: 5200, f1: 3000, q: 1, g: 0.06 }) },
      // entre más urge, más picos y más agudo
      pico: (t, { n = 1 }) => { const k = 3 + n * 4; for (let i = 0; i < k; i++) { const u = t + 0.05 + i / k * 0.19 + azar() * 0.012; aire(u, 0.011, { f: 3000 + n * 500 + azar() * 1600, q: 3, g: 0.17 }); tono(u, 0.022, { f: (620 + n * 190) * (1 + i * 0.05), g: 0.05, tipo: 'triangle' }) } tono(t, 0.16, { f: 210 + n * 60, f1: 520 + n * 210, g: 0.05 + n * 0.012, a: 0.01, tipo: 'triangle' }) },
      dobla: (t, { n = 12, quien, hoja }) => { if (hoja) { cruje(t, 0.20, 22, { f: 2600, g: 0.10 }); if (quien === 'tu' || quien === 'soma') { GOLPES.pega(t + 0.04); plumon(t + 0.16, 0.30) } return } for (let i = 0; i < n; i++) aire(t + 0.03 + i * 0.011, 0.014, { f: 2300 + i * 90 + azar() * 900, q: 2, g: 0.13 }); if (quien === 'boton') return; const u = t + 0.10 + n * 0.010; aire(u, 0.24, { f: 700, f1: 1500, q: 0.9, g: 0.13, a: 0.06 }); aire(u + 0.22, 0.04, { f: 1400, q: 0.7, g: 0.20 }); plumon(u + 0.22, 0.30, quien === 'soma' ? 0.032 : 0.045) },
      despega: (t) => cruje(t, 0.36, 26, { f: 4200, g: 0.07 }),
      cae: (t) => { cruje(t, 0.07, 8, { f: 4000, g: 0.08 }); aire(t + 0.05, 0.42, { f: 1700, f1: 320, q: 1, g: 0.08, a: 0.1 }) },
      silencio: (t) => { foco(t, 0.0004, 0.05); tono(t, 0.16, { f: 92, f1: 44, g: 0.24 }) },
      hoja: (t) => { cruje(t, 0.16, 14, { f: 4000, g: 0.07 }); for (let i = 0; i < 11; i++) aire(t + 0.16 + i * 0.19, 0.13, { f: 760 + 320 * Math.sin(i * 1.9), f1: 1350, q: 1.1, g: 0.13 * (1 - i / 14), a: 0.05, pan: Math.sin(i * 1.1) * 0.5 }) },
      doblez: (t) => cruje(t, 0.11, 13, { f: 2900, g: 0.09 }),
      posa: (t) => { aire(t, 0.06, { f: 760, q: 0.7, g: 0.26 }); cruje(t, 0.05, 5, { f: 2400, g: 0.05 }) },
      desdobla: (t, { n = 1 }) => { cruje(t, 0.30, 30, { f: 2700 + n * 300, g: 0.13 }); aire(t + 0.05, 0.2, { f: 600, f1: 1500, q: 0.8, g: 0.09, a: 0.07 }); aire(t + 0.27, 0.05, { f: 1200, q: 0.7, g: 0.16 }) },
      asoma: (t, { id }) => { tono(t, 0.07, { f: id === 'si' ? 430 : 330, f1: id === 'si' ? 900 : 620, g: 0.11 }); aire(t, 0.02, { f: 2600, q: 1.5, g: 0.1 }) },
      toca: (t) => { aire(t, 0.016, { f: 1700, q: 1.6, g: 0.20 }); tono(t, 0.04, { f: 300, f1: 210, g: 0.10 }) },
      no: (t) => { tono(t, 0.10, { f: 260, f1: 165, g: 0.16, tipo: 'triangle' }); aire(t, 0.03, { f: 1100, q: 1, g: 0.14 }) },
      aprieta: (t) => { cruje(t, 0.44, 74, { f: 3300, g: 0.19, baja: 0.5 }); aire(t, 0.40, { f: 1500, f1: 620, q: 0.7, g: 0.07, a: 0.05 }) },
      azul: (t) => { vidrio(t, 1174.66, 0.10, 0.7); tono(t, 0.24, { f: 420, f1: 1174.66, g: 0.06, a: 0.02 }) },
      canica: (t) => { tono(t, 0.13, { f: 300, f1: 760, g: 0.12 }); aire(t, 0.20, { f: 900, f1: 2600, q: 1.4, g: 0.06, a: 0.05 }) },
      punto: (t, { i = 0, de = 7 }) => { const f = de === 1 ? NOTAS[4] : NOTAS[Math.min(6, i)]; vidrio(t, f, 0.21); tono(t, 0.5, { f: f / 2, g: 0.07 }) },
      guarda: (t) => { for (const [f, k, g] of [[391.995, 0, 0.11], [587.33, 0.05, 0.10], [987.77, 0.10, 0.10], [1567.98, 0.15, 0.09]]) vidrio(t + k, f, g, 1.5) },
      apaga: (t) => { foco(t, 0.0001, 0.03); aire(t, 0.008, { f: 2600, q: 2, g: 0.42 }); tono(t, 0.03, { f: 420, f1: 260, g: 0.2, tipo: 'triangle' }); aire(t + 0.045, 0.009, { f: 1700, q: 2, g: 0.30 }); tono(t + 0.045, 0.09, { f: 120, f1: 64, g: 0.16 }) },
    }
    return { toca: (que, t, mas = {}) => GOLPES[que] && GOLPES[que](t, mas), tic, prende: (t) => zo.forEach((o) => o.start(t)), foco, fuera }
  }

  // ── en vivo: nomás suena si alguien lo prende ──
  let ctx = null, K = null, on = false, callado = false, noche = false, sig = 0, par = 0, reloj = 0
  const late = () => { if (!on || ctx.state !== 'running') return; while (sig < ctx.currentTime + 0.35) { if (sig < ctx.currentTime) sig = ctx.currentTime + 0.05; K.tic(sig, par = !par, callado ? 0.17 : noche ? 0.05 : 0.018); sig += 1 } }
  addEventListener('picos', ({ detail: d }) => {
    if (d.que === 'silencio') callado = true
    if (d.que === 'si' || d.que === 'no' || d.que === 'empieza') callado = false
    if (d.que === 'apaga') noche = true
    if (d.que === 'empieza') noche = false
    if (on && ctx.state === 'running') K.toca(d.que, ctx.currentTime + 0.005, d)
  })
  const cambia = () => {
    on = !on
    if (on) {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); K = arma(ctx); K.prende(ctx.currentTime) }
      ctx.resume(); K.fuera.gain.setTargetAtTime(1.25, ctx.currentTime, 0.05); if (!noche && !callado) K.foco(ctx.currentTime, 0.011, 0.6); K.toca('asoma', ctx.currentTime + 0.02, { id: 'si' }); clearInterval(reloj); reloj = setInterval(late, 120)
    } else if (ctx) { K.fuera.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); clearInterval(reloj); setTimeout(() => !on && ctx.suspend(), 300) }
    return on
  }
  document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume() })

  /** Para grabar: la misma función, con la lista de golpes y su segundo. Devuelve el audio ya mezclado. */
  const graba = async (golpes, dur, sr = 44100) => {
    const c = new OfflineAudioContext(2, Math.ceil(dur * sr), sr), k = arma(c)
    k.prende(0)
    let ca = false, no = false, p = 0
    const cambios = golpes.filter((g) => ['silencio', 'si', 'no', 'apaga'].includes(g.que))
    for (let t = 0.35; t < dur; t += 1) { for (const g of cambios) if (g.t <= t) { if (g.que === 'silencio') ca = true; else if (g.que === 'apaga') no = true; else ca = false } k.tic(t, p = !p, ca ? 0.17 : no ? 0.05 : 0.018) }
    for (const g of golpes) k.toca(g.que, Math.max(0.002, g.t), g)
    return c.startRendering()
  }
  window.Sonido = { cambia, graba, arma }
})()
