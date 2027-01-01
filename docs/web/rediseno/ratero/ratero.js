'use strict'
{
  const $ = (q) => document.querySelector(q)
  const todo = $('#todo'), tienda = $('#tienda'), dice = $('#dice'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const mez = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sua = (p) => p * p * (3 - 2 * p)

  // ── lo que dice ──
  let dicho = ''
  const di = (t) => {
    if (t === dicho) return
    dicho = t
    dice.classList.add('cambia')
    setTimeout(() => { dice.firstElementChild.textContent = t; dice.classList.remove('cambia') }, 190)
  }

  // ── el gato, por cuadros ──
  // 0-61 duerme (de dos en dos), 62-101 los esconde, 102-149 se vuelve a dormir y se le salen
  const ARRIBA = 0.335, ABAJO = 0.745, W = 780, H = 1560
  const lienzo = $('#gato'), cx = lienzo.getContext('2d')
  lienzo.width = W
  lienzo.height = Math.round(H * ABAJO) - Math.round(H * ARRIBA)
  lienzo.style.top = Math.round(H * ARRIBA) / H * 100 + '%'
  const LISTA = { duerme: [], esconde: [], vuelve: [] }
  for (let f = 0; f < 62; f += 2) LISTA.duerme.push(f)
  for (let f = 62; f < 102; f++) LISTA.esconde.push(f)
  for (let f = 102; f < 150; f += 2) LISTA.vuelve.push(f)
  const PASO = { duerme: 1000 / 12, esconde: 1000 / 24, vuelve: 1000 / 12 }
  const fotos = {}
  const carga = (fs) => Promise.all(fs.map(async (f) => {
    if (fotos[f]) return
    const r = await fetch(`g/${String(f).padStart(3, '0')}.webp`)
    fotos[f] = await createImageBitmap(await r.blob())
  }))

  let toma = 'duerme', desde = 0, antes = null, mezcla = 1, ultimo = null, veces = 0, cola = null
  const pon = (t) => { antes = ultimo; mezcla = 0; toma = t; desde = performance.now() }
  const pintaGato = (t) => {
    const l = LISTA[toma]
    let i = Math.floor((t - desde) / PASO[toma])
    if (toma === 'duerme') i = quieto ? 0 : i % l.length
    else if (i >= l.length) {
      i = l.length - 1
      if (toma === 'esconde' && t - desde > l.length * PASO.esconde + 1500 && !cerca) { pon('vuelve'); di(veces > 2 ? 'Ya déjalo dormir.' : 'Haz como que no viste nada.') }
      else if (toma === 'vuelve') { pon('duerme'); if (!cerca) di('No lo vayas a despertar.') }
    }
    const f = fotos[l[lim(i, 0, l.length - 1)]]
    if (!f) return
    mezcla = Math.min(1, mezcla + 0.25) // un parpadeo para que no brinque entre una toma y otra
    if (f === ultimo && mezcla === 1 && !antes) return
    cx.globalAlpha = 1
    if (antes && mezcla < 1) cx.drawImage(antes, 0, 0, W, lienzo.height)
    else antes = null
    cx.globalAlpha = mezcla
    cx.drawImage(f, 0, 0, W, lienzo.height)
    ultimo = f
  }
  const esconde = () => {
    if (toma === 'esconde' && performance.now() - desde < 1100) return
    veces++
    if (toma === 'esconde') desde = performance.now() - 40 * PASO.esconde // ya los trae escondidos: nomás te sigue viendo
    else pon('esconde')
    di(['Ya te vio.', 'Otra vez tú.', 'Deja de molestar al gato.'][Math.min(veces - 1, 2)])
    navigator.vibrate?.(12)
  }

  // dónde se puede tocar: se acomoda a como haya quedado la tienda en la pantalla
  const zona = (el, x0, y0, x1, y1) => {
    const t = tienda.getBoundingClientRect(), p = todo.getBoundingClientRect()
    Object.assign(el.style, { left: t.left - p.left + x0 * t.width + 'px', top: t.top - p.top + y0 * t.height + 'px', width: (x1 - x0) * t.width + 'px', height: (y1 - y0) * t.height + 'px' })
  }
  const acomoda = () => { zona($('#b-gato'), 0.07, 0.38, 0.93, 0.558); zona($('#b-billete'), 0.45, 0.558, 0.79, 0.645); medida() }

  // ── el billete, en vivo ──
  const cv = $('#billete'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })
  const VS = `#version 300 es
  in vec2 p; out vec2 v; out vec3 n;
  uniform vec2 uPan, uC, uT; uniform vec3 uG; uniform float uD;
  void main() {
    v = vec2(p.x + .5, .5 - p.y);
    vec3 q = vec3(p.x * uT.x, p.y * uT.y, uD * uT.y * (.25 - p.y * p.y) + uD * .35 * uT.x * p.x * p.y);
    vec3 m = normalize(vec3(-uD * .35 * p.y, 2. * uD * p.y - uD * .35 * p.x, 1.));
    float a = uG.z; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); q.xy = r * q.xy; m.xy = r * m.xy;
    a = uG.x; r = mat2(cos(a), sin(a), -sin(a), cos(a)); q.yz = r * q.yz; m.yz = r * m.yz;
    a = uG.y; r = mat2(cos(a), -sin(a), sin(a), cos(a)); q.xz = r * q.xz; m.xz = r * m.xz;
    n = m;
    float w = 1. - q.z / (uPan.y * 2.2);
    vec2 s = uC + q.xy * vec2(1., -1.);
    gl_Position = vec4((s / uPan * 2. - 1.) * vec2(1., -1.) * 1., 0., 1.);
    vec2 c = (uC / uPan * 2. - 1.) * vec2(1., -1.);
    gl_Position.xy = c + (gl_Position.xy - c) / w;
    gl_Position = vec4(gl_Position.xy * w, 0., w);
  }`
  const FS = `#version 300 es
  precision highp float;
  in vec2 v; in vec3 n; out vec4 sale;
  uniform sampler2D tF, tR, tL, tG, tC, tH; uniform vec3 uG, uL; uniform float uWink, uA;
  const vec2 HOL = vec2(.8192, .6742); const vec4 OJO = vec4(.50, .10, .86, .345);
  vec3 holo(vec2 p, float t) {
    t = clamp(t, 0., 1.) * 14.99; float i = floor(t); p = clamp(p, .01, .99);
    vec3 a = texture(tH, (p + vec2(mod(i, 4.), floor(i / 4.))) / 4.).rgb; i += 1.;
    return mix(a, texture(tH, (p + vec2(mod(i, 4.), floor(i / 4.))) / 4.).rgb, fract(t));
  }
  void main() {
    bool fr = gl_FrontFacing; vec2 f = v; // lo que se ve a contraluz está en el mismo papel, por los dos lados
    vec3 F = fr ? texture(tF, v).rgb : texture(tR, vec2(1. - v.x, v.y)).rgb;
    vec3 m = normalize(fr ? n : -n);
    float an = .5 + m.x * 1.15 + m.y * .8;
    if (fr) {
      float c = texture(tC, v).r, q = clamp(an * 1.5 + (v.x - .25) * .9 - .35, 0., 1.);
      float b = exp(-pow((v.x * 1.3 + (1. - v.y) * .6 - an * 2. + .10) / .10, 2.));
      F = mix(F, clamp(F * mix(vec3(1.05, 1., .95), vec3(.62, 1.18, .86), q) + b * vec3(.55, .46, .25), 0., 1.), c);
      vec2 h = (v - HOL) * vec2(2600., 5280.) / 460.; float d = length(h);
      F = mix(F, holo(h + .5, an), smoothstep(.498, .490, d));
    }
    float l = .87 + .20 * m.y - .16 * abs(m.x) + .10 * (1. - v.y);
    float br = exp(-pow((v.x + .45 * (1. - v.y) - 2.6 * an + .62) / .13, 2.));
    vec3 dia = F * l * vec3(1.03, 1., .95) + .07 * br * vec3(1., .94, .8);
    // a contraluz: el dedo es el foco
    float T = texture(tL, f).r;
    vec2 o = (f - OJO.xy) / (OJO.zw - OJO.xy);
    if (o.x > 0. && o.x < 1. && o.y > 0. && o.y < 1.) T = mix(T, texture(tG, o).r, uWink);
    vec2 e = (v - uL.xy) * vec2(1., 2.0308); float r2 = dot(e, e);
    float g = exp(-r2 / .42), g2 = exp(-r2 / .055);
    vec3 lu = ((.14 + 1.10 * g) * vec3(1., .55, .17) + .50 * g2 * vec3(1., .78, .44)) * 2.1;
    vec3 no = F * vec3(.36, .24, .27) * (1. - .35 * g) + 1. - exp(-1.15 * pow(T, 1.75) * lu * (.55 + .45 * F));
    vec3 X = mix(dia, no, uL.z);
    sale = vec4(X, 1.) * uA;
  }`
  let hay = false, U = {}, NV = 0
  const textura = (u, n) => new Promise((ok, no) => {
    const i = new Image()
    i.onload = () => {
      const t = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + u)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE)
      const x = gl.getExtension('EXT_texture_filter_anisotropic')
      if (x) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
      ok()
    }
    i.onerror = no
    i.src = `b/${n}.webp`
  })
  const prepara = async () => {
    if (!gl) return
    const P = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const c = gl.createShader(t)
      gl.shaderSource(c, s)
      gl.compileShader(c)
      if (!gl.getShaderParameter(c, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(c))
      gl.attachShader(P, c)
    }
    gl.linkProgram(P)
    gl.useProgram(P)
    const A = 12, B = 28, v = []
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = i / A - .5, b = (i + 1) / A - .5, c = j / B - .5, d = (j + 1) / B - .5; v.push(a, c, b, c, a, d, a, d, b, c, b, d) }
    NV = v.length / 2
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW)
    const p = gl.getAttribLocation(P, 'p')
    gl.enableVertexAttribArray(p)
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
    for (const n of ['uPan', 'uC', 'uT', 'uG', 'uD', 'uL', 'uWink', 'uA', 'tF', 'tR', 'tL', 'tG', 'tC', 'tH']) U[n] = gl.getUniformLocation(P, n)
    const T = ['frente', 'reverso', 'luz', 'guino', 'cobre', 'holo']
    await Promise.all(T.map((n, i) => textura(i, n)))
    ;['tF', 'tR', 'tL', 'tG', 'tC', 'tH'].forEach((n, i) => gl.uniform1i(U[n], i))
    hay = true
  }

  // cada cosa cuelga de un resorte: a dónde va, y cómo llega
  const R = (v, k, c) => ({ v, a: v, d: 0, k, c, ve(dt) { for (let i = 0; i < 4; i++) { const h = dt / 4; this.d += ((this.a - this.v) * this.k - this.d * this.c) * h; this.v += this.d * h } return this.v } })
  const B = { x: R(0, 120, 17), y: R(0, 120, 17), t: R(0.14, 110, 17), gx: R(0, 90, 11), gy: R(0, 90, 11), gz: R(0.1, 90, 10), dobla: R(0, 130, 9), luz: R(0, 90, 18), lx: R(.5, 260, 30), ly: R(.5, 260, 30), vuelta: R(0, 60, 11), guino: R(0, 700, 50) }
  let cerca = false, yendo = false, dedo = null, px = 1, pan = [1, 1], lado = 0, visto = 0, hallado = false, guinos = 0
  let fino = 1 // si el teléfono no alcanza los 60, baja el detalle solo, de a poquito
  const medida = () => {
    px = Math.min(devicePixelRatio || 1, 2.5) * fino
    const r = todo.getBoundingClientRect()
    pan = [r.width, r.height]
    cv.width = Math.round(r.width * px)
    cv.height = Math.round(r.height * px)
  }
  const alto = () => Math.min(pan[1] * 0.80 - 40, pan[0] * 0.86 * 2.0308)
  const nido = () => { const t = tienda.getBoundingClientRect(), p = todo.getBoundingClientRect(); return [t.left - p.left + 0.62 * t.width, t.top - p.top + 0.598 * t.height] }

  const jala = () => {
    if (!hay || cerca) return
    cerca = true; yendo = false; hallado = false; guinos = 0
    const [x, y] = nido()
    Object.assign(B.x, { v: x, a: pan[0] / 2, d: 0 }); Object.assign(B.y, { v: y, a: pan[1] * 0.445, d: 900 }); Object.assign(B.t, { v: 0.13, a: 1, d: 0 })
    Object.assign(B.gz, { v: 0.35, a: -0.02, d: 0 }); Object.assign(B.gy, { v: -1.1, a: 0, d: 0 }); Object.assign(B.dobla, { v: 0.5, a: 0.05, d: 0 })
    lado = 0; B.vuelta.v = B.vuelta.a = 0; B.luz.a = B.luz.v = 0
    todo.classList.add('cerca')
    di('Ponle el dedo encima.')
    navigator.vibrate?.(8)
  }
  const regresa = () => {
    if (!cerca || yendo) return
    yendo = true; dedo = null
    const [x, y] = nido()
    B.x.a = x; B.y.a = y - 14; B.t.a = 0.12; B.luz.a = 0; B.gz.a = 0.4; B.dobla.a = 0.6
    todo.classList.remove('cerca')
    cv.style.visibility = 'visible'
    veces = 0
    pon('esconde')
    di('Gracias, dice el gato.')
    setTimeout(() => { cerca = yendo = false; cv.style.visibility = '' }, 430)
  }
  const voltea = () => { lado ^= 1; B.vuelta.a += Math.PI; B.dobla.d += 5 }

  const donde = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - B.x.v) / (alto() / 2.0308) + .5, (e.clientY - r.top - B.y.v) / alto() + .5] }
  cv.addEventListener('pointerdown', (e) => {
    if (!cerca || yendo) return
    cv.setPointerCapture(e.pointerId)
    const [u, v] = donde(e)
    if (u < -.12 || u > 1.12 || v < -.06 || v > 1.06) return regresa() // tocar afuera lo devuelve
    dedo = { x0: e.clientX, t: performance.now() }
    B.lx.v = B.lx.a = u; B.ly.v = B.ly.a = v; B.luz.a = 1
    mueve(e)
  })
  const mueve = (e) => {
    if (!cerca || yendo) return
    const [u, v] = donde(e)
    B.gy.a = lim((u - .5) * .62, -.42, .42); B.gx.a = lim((v - .5) * .46, -.34, .34)
    if (dedo) { B.lx.a = u; B.ly.a = v }
  }
  cv.addEventListener('pointermove', mueve)
  const suelta = (e) => {
    if (!dedo) return
    const d = e.clientX - dedo.x0, t = performance.now() - dedo.t
    dedo = null; B.luz.a = 0; B.gx.a = B.gy.a = 0
    if (t < 260 && Math.abs(d) > 46) voltea() // un dedazo rápido lo voltea
  }
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, suelta)
  cv.addEventListener('pointerleave', () => { if (!dedo) B.gx.a = B.gy.a = 0 })

  const pintaBillete = (t, dt) => {
    for (const k in B) B[k].ve(dt)
    const s = quieto || dedo ? 0 : 1, h = alto() * B.t.v
    // si pasas la luz por donde está la marca de agua, lo encuentras; y si te quedas, te guiña
    const ox = lado ? 1 - .665 : .665, cer = dedo && Math.hypot(B.lx.v - ox, (B.ly.v - .22) * 2.03) < .24
    visto = cer ? visto + dt : 0
    if (visto > .35 && !hallado) { hallado = true; di('Ahí está el ratero.'); navigator.vibrate?.(14) }
    if (visto > .9 + guinos * 1.9) { guinos++; B.guino.a = 1; setTimeout(() => { B.guino.a = 0 }, 300) }
    if (!cer && !dedo) guinos = 0
    $('#noche').style.opacity = B.luz.v * .55
    gl.viewport(0, 0, cv.width, cv.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(U.uPan, pan[0], pan[1])
    gl.uniform2f(U.uC, B.x.v, B.y.v + s * Math.sin(t / 900) * 3)
    gl.uniform2f(U.uT, h / 2.0308, h)
    gl.uniform3f(U.uG, B.gx.v + s * Math.sin(t / 1300) * .05, B.gy.v + s * Math.sin(t / 1700) * .10 + B.vuelta.v, B.gz.v)
    gl.uniform1f(U.uD, B.dobla.v + s * Math.sin(t / 1100) * .012)
    gl.uniform3f(U.uL, lado ? 1 - B.lx.v : B.lx.v, B.ly.v, lim(B.luz.v))
    gl.uniform1f(U.uWink, lim(B.guino.v))
    gl.uniform1f(U.uA, 1)
    gl.drawArrays(gl.TRIANGLES, 0, NV)
  }

  // ── que arranque ──
  let ta = performance.now(), lentos = 0
  const vive = (t) => {
    const paso = t - ta, dt = Math.min(.04, paso / 1000)
    ta = t
    if (!cerca || yendo) pintaGato(t) // con el billete enfrente, la tienda de atrás se queda quieta y no cuesta
    if (cerca && hay) {
      lentos = paso < 100 ? lentos * .9 + (paso > 19 ? .1 : 0) : lentos
      if (lentos > .5 && fino > .5) { fino *= .82; lentos = 0; medida() }
      pintaBillete(t, dt)
    }
    requestAnimationFrame(vive)
  }
  addEventListener('resize', acomoda)
  $('#b-gato').addEventListener('click', esconde)
  $('#b-billete').addEventListener('pointerdown', jala)
  $('#b-billete').addEventListener('click', jala)
  $('#b-voltea').addEventListener('click', voltea)
  $('#b-regresa').addEventListener('click', regresa)
  addEventListener('keydown', (e) => { if (e.key === 'Escape') regresa() })
  acomoda()
  carga(LISTA.duerme.slice(0, 1)).then(() => { requestAnimationFrame(vive); return carga(LISTA.duerme) }).then(() => Promise.all([carga(LISTA.esconde), prepara()])).then(() => carga(LISTA.vuelve)).catch((e) => console.error(e))
  window.RATERO = { get fino() { return fino }, get guinos() { return guinos }, esconde, jala, regresa, voltea, B, get toma() { return toma }, get hay() { return hay }, get fotos() { return Object.keys(fotos).length } }
}
