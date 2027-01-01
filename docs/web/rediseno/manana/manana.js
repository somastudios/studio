'use strict'
;(() => {
  // El cuadro mide 2000 × 3200; todo lo que se mueve se calcula en esas medidas y al final se pasa a la pantalla.
  const $ = (q) => document.querySelector(q)
  const lienzo = $('#lienzo'), dice = $('#dice'), otra = $('#b-otra')
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const mez = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const sua = (p) => p * p * (3 - 2 * p), fre = (p) => 1 - (1 - p) ** 3, tra = (t, a, b) => lim((t - a) / (b - a))
  const PARED = { alta: { f: 'i/pared-alta.webp', w: 1800, h: 2520, r: [0.305, 0.3521, 0.695, 0.7979] }, ancha: { f: 'i/pared-ancha.webp', w: 3200, h: 1870, r: [0.425, 0.3347, 0.575, 0.7453] } }

  let dicho = 'Se atoró. Jálale al hilo.'
  const di = (t) => {
    if (t === dicho) return
    dicho = t
    dice.classList.add('cambia')
    setTimeout(() => { dice.firstElementChild.textContent = t; dice.classList.remove('cambia') }, 190)
  }

  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
  if (!gl) { dice.firstElementChild.textContent = 'Este navegador no puede abrir el cuadro.'; return }

  // ── lo que comparten todos ──
  const COMUN = `#version 300 es
  precision highp float; precision highp sampler2D;
  const vec3 PAPEL = vec3(.953, .929, .878), ROJO = vec3(.800, .130, .102), NEGRO = vec3(.088, .072, .082);
  uniform vec4 uM; uniform vec3 uP; uniform vec2 uR; uniform float uT, uVi; uniform vec2 uG;
  vec2 sway(vec2 uv, float ph) { return vec2(sin(uT * 1.25 + ph * 6.283 + uv.y * 4.) * .85 + sin(uT * 2.9 + ph * 12. + uv.x * 7.) * .28, sin(uT * 1.7 + ph * 9.) * .35) * uVi + uG; }
  `
  const V_LLENO = COMUN + `out vec2 p; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; p = vec2(q.x, 1. - q.y + 0.) ; gl_Position = vec4(q * 2. - 1., 0, 1); p = vec2(q.x, 1. - q.y) * uR; }`
  const V_HOJA = COMUN + `out vec2 uv; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = uP.xy + uv * vec2(2000., 3200.) * uP.z; gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`
  const prog = (v, f) => {
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t)
      gl.shaderSource(o, s)
      gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + s.split('\n').slice(0, 6).join('\n'))
      gl.attachShader(p, o)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) }
    return { p, u }
  }

  // la pared, la hoja con su rojo, y el sol mientras está adentro
  const MURO = prog(V_LLENO, COMUN + `in vec2 p; uniform sampler2D tMuro, tRojo, tSol; uniform vec4 uSol; uniform float uDentro; out vec4 o;
  void main() {
    vec3 hoja = texture(tMuro, (p - uM.xy) * uM.zw).rgb, c = hoja;
    vec2 q = (p - uP.xy) / uP.z, uv = q / vec2(2000., 3200.);
    if (all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1)))) {
      c *= mix(vec3(1), ROJO / PAPEL, texture(tRojo, uv).r);
      if (uDentro > 0.) {
        float k = cos(uSol.w), s = sin(uSol.w);
        vec2 d = mat2(k, -s, s, k) * (q - uSol.xy) / uSol.z / 1320. + .5;
        if (all(greaterThan(d, vec2(0))) && all(lessThan(d, vec2(1)))) { vec4 t = texture(tSol, d); c = c * (1. - t.a) + t.rgb / PAPEL * hoja; }
      }
    }
    o = vec4(c, 1); }`)
  // la plancha negra, que se mece
  const TINTA = prog(V_HOJA, COMUN + `in vec2 uv; uniform sampler2D tNegro, tCampo; out vec4 o;
  void main() { vec2 f = texture(tCampo, uv).rg; vec2 u = uv - f.r * 20. * sway(uv, f.g) / vec2(2000., 3200.); o = vec4(mix(vec3(1), NEGRO / PAPEL, texture(tNegro, u).r), 1); }`)
  // la luz de lado: la fibra, el golpe de la plancha, y el viento que va sin tinta
  const LUZ = prog(V_HOJA, COMUN + `in vec2 uv; uniform sampler2D tNegro, tCampo, tViento; uniform vec3 uL; out vec4 o;
  float h(vec2 u) { return -1.9 * texture(tViento, u).r - .34 * textureLod(tNegro, u, 1.).r; }
  void main() {
    vec2 f = texture(tCampo, uv).rg, u = uv - f.r * 20. * sway(uv, f.g) / vec2(2000., 3200.), e = vec2(1.3 / 1000., 1.3 / 1600.);
    vec2 g = vec2(h(u + vec2(e.x, 0)) - h(u - vec2(e.x, 0)), h(u + vec2(0, e.y)) - h(u - vec2(0, e.y)));
    vec2 d = (uL.xy - uv * vec2(2000., 3200.)) / 900.;
    float cae = exp(-dot(d, d) * .55);
    float s = -dot(g, normalize(d + 1e-4)) * (.16 + uL.z * .46 * cae) + uL.z * .10 * cae;
    o = vec4(vec3(.5 * (1. + clamp(s, -.34, .34))), 1); }`)
  // cintas: el hilo, la cola del papalote, la del gato
  const CINTA = prog(COMUN + `layout(location=0) in vec4 a; out vec2 q; out float v, w; void main() { q = a.xy; v = a.z; w = a.w; vec2 p = uP.xy + a.xy * uP.z; gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
  COMUN + `in vec2 q; in float v, w; uniform sampler2D tMuro, tGrueso; uniform vec4 uSol; uniform float uLibre, uModo, uPx; uniform vec3 uLuz; out vec4 o;
  void main() {
    float a = clamp((1. - abs(v)) * w * .5 * uP.z * uPx + .5, 0., 1.);
    vec2 p = uP.xy + q * uP.z;
    vec3 hoja = uLibre > .5 ? PAPEL * uLuz : texture(tMuro, (p - uM.xy) * uM.zw).rgb, c = hoja * ROJO / PAPEL;
    if (uModo < .5) {
      float b = clamp((625. * uSol.z - distance(q, uSol.xy)) * uP.z * uPx + .5, 0., 1.);
      if (uLibre < .5) b = max(b, smoothstep(.35, .65, texture(tGrueso, q / vec2(2000., 3200.)).r));
      c = mix(c, hoja, b);
    } else if (uModo < 1.5) c = hoja * NEGRO / PAPEL;
    o = vec4(c, 1) * a; }`)
  // figuras recortadas
  const FIGURA = prog(COMUN + `uniform vec4 uC; uniform vec4 uUV; uniform vec3 uGi; out vec2 t, q; void main() { vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1); t = uUV.xy + e * uUV.zw; vec2 d = (e - uGi.yz) * uC.zw; float k = cos(uGi.x), s = sin(uGi.x);
    q = uC.xy + mat2(k, s, -s, k) * d; vec2 p = uP.xy + q * uP.z; gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
  COMUN + `in vec2 t, q; uniform sampler2D tF, tMuro; uniform float uLibre, uSombra; uniform vec3 uLuz; out vec4 o;
  void main() { if (uSombra > 0.) { o = vec4(.10, .03, .07, 1) * textureLod(tF, t, 3.4).a * uSombra; return; }
    vec4 c = texture(tF, t); vec3 l = uLibre > .5 ? uLuz : texture(tMuro, (uP.xy + q * uP.z - uM.xy) * uM.zw).rgb / PAPEL; o = vec4(c.rgb * l, c.a); }`)
  // el sol ya afuera: de papel, con su orilla y su sombra
  const SOL = prog(COMUN + `uniform vec4 uSol; uniform vec2 uD; uniform float uK; out vec2 d; void main() { d = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * uK; vec2 p = uP.xy + (uSol.xy + uD + d * 625. * uSol.z) * uP.z; gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
  COMUN + `in vec2 d; uniform sampler2D tSol; uniform vec4 uSol; uniform vec3 uLuz; uniform float uSombra, uPx; out vec4 o;
  void main() { float r = length(d);
    if (uSombra > 0.) { o = vec4(.10, .03, .07, 1) * (1. - smoothstep(.80, 1.20, r)) * uSombra; return; }
    float k = cos(uSol.w), s = sin(uSol.w), a = atan(d.y, d.x) - uSol.w, px = 625. * uSol.z * uP.z * uPx;
    float orilla = 1.046 + .0035 * sin(a * 9. + 1.) + .003 * sin(a * 23.) + .0022 * sin(a * 47. + 2.);
    vec4 t = texture(tSol, mat2(k, -s, s, k) * d * 625. / 1320. + .5);
    vec3 c = vec3(.985, .955, .89) * (1. - t.a) + t.rgb; c *= uLuz * (1.04 - .10 * d.y - .05 * d.x);
    o = vec4(c, 1) * clamp((orilla - r) * px + .5, 0., 1.); }`)
  // las flores: un solo golpe de dibujo para todas
  const FLOR = prog(COMUN + `layout(location=0) in vec4 a; layout(location=1) in vec3 b; uniform sampler2D tCampo; uniform float uU; out vec2 t; out vec2 q;
  void main() {
    vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1); float p = clamp((uU - b.z) / .8, 0., 1.);
    float s = p <= 0. ? 0. : 1. + pow(2., -9. * p) * sin((p * 9. - .75) * 2.09); s *= a.w * (b.x > 1.5 && b.x < 2.5 ? .95 : 1.);
    vec2 uv = a.xy / vec2(2000., 3200.), f = textureLod(tCampo, uv, 0.).rg; float g = b.y + (1. - p) * 2.; vec2 d = (e - .5) * 120. * s;
    q = a.xy + f.r * 20. * sway(uv, f.g) + mat2(cos(g), sin(g), -sin(g), cos(g)) * d;
    t = vec2((105. * 3. + 74. * b.x + e.x * 74.) / (105. * 3. + 74. * 4.), e.y * 74. / 105.);
    vec2 w = uP.xy + q * uP.z; gl_Position = vec4(w / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
  COMUN + `in vec2 t, q; uniform sampler2D tF, tMuro; out vec4 o; void main() { vec4 c = texture(tF, t); o = vec4(c.rgb * texture(tMuro, (uP.xy + q * uP.z - uM.xy) * uM.zw).rgb / PAPEL, c.a); }`)

  const TEX = {}
  let nTex = 0
  const sube = async (n, f, mip = true) => {
    const b = await createImageBitmap(await (await fetch(f)).blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })
    const t = TEX[n] ? TEX[n].t : gl.createTexture(), i = TEX[n] ? TEX[n].i : nTex++
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b)
    if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    TEX[n] = { t, i, w: b.width, h: b.height }
    b.close()
  }

  // ── dónde va cada cosa en la pantalla ──
  const L = { w: 0, h: 0, px: 1, S: 1, ox: 0, oy: 0, m: [0, 0, 1, 1], modo: '' }
  let fino = 1, pidePared = null
  const medida = () => {
    L.w = lienzo.clientWidth
    L.h = lienzo.clientHeight
    L.px = Math.min(devicePixelRatio || 1, 2.5) * fino
    lienzo.width = Math.round(L.w * L.px)
    lienzo.height = Math.round(L.h * L.px)
    const modo = L.w > L.h * 0.86 ? 'ancha' : 'alta', P = PARED[modo]
    if (modo !== L.modo) { L.modo = modo; pidePared = sube('muro', P.f) }
    // el marco por fuera mide 1.43 veces la estampa de ancho, y 1.31 de alto
    const pw = Math.min(L.w * 0.955 / 1.43, L.h * (L.h < 720 ? 0.60 : 0.645) / 1.31 * 0.625)
    L.S = pw / 2000
    L.ox = L.w / 2 - pw / 2
    L.oy = L.h * 0.555 - pw * 0.8
    const e = pw / ((P.r[2] - P.r[0]) * P.w), W = P.w * e, H = P.h * e
    L.m = [L.ox - P.r[0] * W, L.oy - P.r[1] * H, 1 / W, 1 / H]
  }

  // ── lo que se mueve ──
  let C, FL
  const R0 = 625
  const E = { modo: 'atorado', p: 0, u: 0, t: 0, letra: 6, vib: 0, ten: 0, jalado: false }
  const sol = { x: 1065, y: 1235, vx: 0, vy: 0, k: 1, a: 0, z: 0 }
  const S0 = { x: 1065, y: 1235 }
  const se = { x: 0, y: 0, px: 0, py: 0, an: 0, va: 0, L: 470, e: 0, ve: 0, pide: 0, f: 0 }
  const golpe = { x: 0, y: 0, vx: 0, vy: 0 }
  const cola = []
  const astillas = [], petalos = []
  const luz = { x: 1500, y: 300, k: 0 }
  const par = (a, n) => { const s = []; for (let i = 0; i < a.length; i += n) s.push(a.slice(i, i + n)); return s }

  // el destino: el sol afuera del marco, arriba
  const META = () => {
    const k = L.modo === 'alta' ? 1.34 : 1.12, r = R0 * k * L.S
    return { x: 1000 + (L.modo === 'alta' ? 20 : 60), y: (Math.max(r * 1.06 + 12, L.oy - L.ox * 0 - r * 0.78) - L.oy) / L.S, k }
  }

  const empieza = () => {
    Object.assign(E, { modo: 'atorado', p: 0, u: 0, letra: 6, vib: 0, ten: 0 })
    Object.assign(sol, { ...S0, vx: 0, vy: 0, k: 1, a: 0, z: 0 })
    Object.assign(se, { an: -0.06, va: 0, L: 470, e: 0, ve: 0, pide: 0, l0: null })
    cola.length = 0
    for (const [x, y] of par(C.cola, 2)) cola.push({ x, y, px: x, py: y, rx: x, ry: y })
    astillas.length = petalos.length = 0
  }

  // el hilo mientras está enredado: lo que queda de la palabra, y de ahí derechito a la rama
  const hilo = []
  const arma = (t) => {
    hilo.length = 0
    const P = C.P, n = P.length, jc = Math.round((1 - E.p) * (n - 1)), vib = E.vib, ten = E.ten
    const pon = (x, y, w) => hilo.push([x, y, w])
    const quita = E.modo === 'zafa' ? tra(E.u, 0, 0.16) : 0
    const na = Math.round(C.A.length * (1 - quita))
    for (let i = 0; i < na; i++) pon(C.A[i][0], C.A[i][1], mez(9, 15, i / C.A.length))
    const d = Math.sin(t * 46) * vib
    if (E.modo === 'atorado') {
      for (let j = 0; j <= jc; j++) {
        const c = lim((jc - j) / 22), o = Math.sin(j * 0.33 + t * 2.1) * 1.6 + Math.sin(j * 0.21) * d * 7 * (0.4 + 0.6 * j / n)
        pon(P[j][0] + ten * 16 * (j / n) + o * 0.5, P[j][1] + o + ten * 5 * Math.sin(j * 0.1), P[j][2] * mez(0.72, 1, c))
      }
    }
    const a = hilo[hilo.length - 1] || [C.A[0][0], C.A[0][1], 9], z = C.Z[0]
    const le = Math.hypot(z[0] - a[0], z[1] - a[1])
    if (le > 6) {
      const m = Math.max(3, Math.round(le / 26)), cae = (1 - ten) * Math.min(46, le * 0.10)
      for (let i = 1; i < m; i++) { const q = i / m; pon(mez(a[0], z[0], q), mez(a[1], z[1], q) + Math.sin(q * Math.PI) * cae + Math.sin(q * 9 - t * 30) * vib * 6 * Math.sin(q * Math.PI), mez(a[2], 11, lim(q * 3))) }
    }
    for (const q of C.Z) pon(q[0], q[1], q[2])
    const m = 14, x0 = C.atoro[0], y0 = C.atoro[1]
    for (let i = 1; i <= m; i++) { const q = i / m; pon(mez(x0, se.x, q) + Math.sin(q * Math.PI) * Math.sin(t * 38) * vib * 4, mez(y0, se.y, q), 8) }
  }
  // y ya libre: escribe «hoy» en el sol y baja a sus manos
  const armaHoy = (t) => {
    hilo.length = 0
    const k = Math.cos(sol.a) * sol.k, s = Math.sin(sol.a) * sol.k, H = C.H, q = fre(tra(E.u, 0.55, 1.35)), n = Math.round(q * (H.length - 1))
    const lo = (x, y) => [sol.x + x * k - y * s, sol.y + x * s + y * k]
    for (let i = 0; i <= n; i++) { const o = Math.sin(i * 0.12 - t * 2.4) * 2.2; const [x, y] = lo(H[i][0], H[i][1] + o); hilo.push([x, y, H[i][2] * sol.k]) }
    const a = hilo[hilo.length - 1], [bx, by] = lo(...C.cuelga)
    if (q < 1) for (let i = 1; i < 20; i++) { const z = i / 20; hilo.push([mez(a[0], bx, z), mez(a[1], by, z) + Math.sin(z * Math.PI) * 40 * (1 - q), mez(a[2], 11 * sol.k, Math.min(1, z * 2.2))]) }
    for (let i = 0; i <= 14; i++) { const z = i / 14; hilo.push([mez(bx, se.x, z) - Math.sin(z * Math.PI) * se.va * 9, mez(by, se.y, z), 10 * sol.k]) }
  }

  const tira = (o, pts, usa = 2) => { // puntos [x, y, ancho] a una cinta
    const n = pts.length
    let j = usa
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i]
      let dx = b[0] - a[0], dy = b[1] - a[1]
      const l = Math.hypot(dx, dy) || 1
      dx /= l; dy /= l
      const w = p[2] / 2 + 0.6 / (L.S * L.px), r = w * 2
      o[j++] = p[0] - dy * w; o[j++] = p[1] + dx * w; o[j++] = 1; o[j++] = r
      o[j++] = p[0] + dy * w; o[j++] = p[1] - dx * w; o[j++] = -1; o[j++] = r
    }
    return j
  }
  const DAT = new Float32Array(20000), BUF = gl.createBuffer(), VAO = gl.createVertexArray(), VACIO = gl.createVertexArray()
  gl.bindVertexArray(VAO)
  gl.bindBuffer(gl.ARRAY_BUFFER, BUF)
  gl.bufferData(gl.ARRAY_BUFFER, DAT.byteLength, gl.DYNAMIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)

  // ── la física, a pasos parejos ──
  const jalon = (f) => { golpe.vx += 26 * f; golpe.vy += 20 * f; E.vib = Math.min(1.4, E.vib + 0.55 * f) }
  const paso = (dt) => {
    E.t += dt
    const t = E.t
    E.vib *= Math.exp(-dt * 5.2)
    golpe.vx += (-golpe.x * 190 - golpe.vx * 6.5) * dt
    golpe.vy += (-golpe.y * 190 - golpe.vy * 6.5) * dt
    golpe.x += golpe.vx * dt
    golpe.y += golpe.vy * dt
    const libre = E.modo === 'libre'
    if (!libre) {
      // él, colgado: péndulo con resorte
      const meta = se.pide
      se.ve += ((meta - se.e) * (E.jalado ? 420 : 150) - se.ve * (E.jalado ? 30 : 7.5)) * dt
      se.e += se.ve * dt
      se.va += (-Math.sin(se.an) * 13 - se.va * 0.35 + Math.sin(t * 2.07) * 0.55) * dt
      se.an += se.va * dt
      const l = se.L + se.e
      se.x = C.atoro[0] + Math.sin(se.an + 0.16) * l
      se.y = C.atoro[1] + Math.cos(se.an + 0.16) * l
      se.px = se.x; se.py = se.y
      E.ten += (lim(0.10 + se.e / 90) - E.ten) * Math.min(1, dt * 16)
      if (E.modo === 'atorado') {
        sol.x = S0.x + E.ten * 12 + Math.sin(t * 41) * E.vib * 5
        sol.y = S0.y + E.ten * 15 + Math.cos(t * 37) * E.vib * 4
        sol.a = 0.006 * Math.sin(t * 0.9) + E.ten * 0.022 + Math.sin(t * 33) * E.vib * 0.006
      }
    }
    if (E.modo === 'zafa') {
      E.u += dt
      const q = tra(E.u, 0, 0.15)
      sol.x = S0.x + 12 + 16 * sua(q); sol.y = S0.y + 15 + 40 * sua(q); sol.k = 1 - 0.055 * sua(q)
      if (E.u >= 0.17) truena()
    }
    if (libre) {
      E.u += dt
      const M = META(), f = lim(E.u / 0.5)
      // sale disparado, se pasa, y se queda flotando
      const mx = M.x + 26 * Math.sin(t * 0.8), my = M.y + 22 * Math.sin(t * 1.1 + 1)
      sol.vx += ((mx - sol.x) * 30 - sol.vx * 6.2) * dt
      sol.vy += ((my - sol.y) * 42 - sol.vy * 6.4) * dt
      sol.x += sol.vx * dt
      sol.y += sol.vy * dt
      sol.k = mez(0.945, M.k, 1 - Math.exp(-E.u * 5) * Math.cos(E.u * 7))
      sol.a = -0.42 * Math.exp(-E.u * 2.1) * Math.sin(E.u * 5.4) + 0.045 * Math.sin(t * 0.9)
      sol.z = sua(f)
      // se lo lleva
      const k = Math.cos(sol.a) * sol.k, s = Math.sin(sol.a) * sol.k, ax = sol.x + C.cuelga[0] * k - C.cuelga[1] * s, ay = sol.y + C.cuelga[0] * s + C.cuelga[1] * k
      if (se.l0 == null) { se.l0 = Math.hypot(se.x - ax, se.y - ay); se.an = Math.atan2(se.x - ax, se.y - ay); se.va = 0; se.bx = ax; se.bvx = 0 }
      const bvx = (ax - se.bx) / dt, acx = lim((bvx - se.bvx) / dt, -9000, 9000)
      se.bx = ax; se.bvx = bvx
      const l = mez(se.l0, 210 * sol.k, sua(tra(E.u, 0.10, 0.95)))
      se.va += (-Math.sin(se.an) * 19 - se.va * 1.1 - acx * Math.cos(se.an) / 1500 + Math.sin(t * 1.9) * 0.5) * dt
      se.an = lim(se.an + se.va * dt, -1.05, 1.05)
      se.px = se.x; se.py = se.y
      se.x = ax + Math.sin(se.an) * l; se.y = ay + Math.cos(se.an) * l
    }
    // la cola del papalote
    const k = Math.cos(sol.a) * sol.k, s = Math.sin(sol.a) * sol.k, rx = sol.x + 4 * k - 617 * s, ry = sol.y + 4 * s + 617 * k
    for (let i = 0; i < cola.length; i++) {
      const c = cola[i]
      const fr = libre ? 0.982 : 0.94, vx = (c.x - c.px) * fr, vy = (c.y - c.py) * fr
      c.px = c.x; c.py = c.y
      if (libre) {
        c.x += vx + (-1500 - 1300 * Math.sin(t * 2.1 - i * 0.34)) * dt * dt // el aire la trae para la izquierda
        c.y += vy + (2300 + 500 * Math.cos(t * 1.7 - i * 0.3)) * dt * dt
      } else {
        const on = Math.sin(t * 1.5 - i * 0.34) * (2 + i * 0.5)
        c.x += vx + ((c.rx + on + golpe.x * i * 0.9 - c.x) * 90) * dt * dt
        c.y += vy + ((c.ry + on * 0.4 - c.y) * 90) * dt * dt
      }
    }
    cola[0].x = rx; cola[0].y = ry
    const seg = 37 * mez(1, sol.k, sol.z)
    for (let v = 0; v < (libre ? 9 : 1); v++) {
      if (!libre) break
      for (let i = 1; i < cola.length; i++) {
        const a = cola[i - 1], b = cola[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - seg) / d
        if (i === 1) { b.x -= dx * e; b.y -= dy * e } else { a.x += dx * e / 2; a.y += dy * e / 2; b.x -= dx * e / 2; b.y -= dy * e / 2 }
      }
      cola[0].x = rx; cola[0].y = ry
    }
    for (const a of astillas) { a.vy += 3400 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.g += a.vg * dt }
    if (libre && E.u > 1.7) { // pétalos: se sueltan de una flor y bajan meciéndose
      if (petalos.length < 11 && Math.random() < dt * 2.4) { const f = FL.d[Math.floor(Math.random() * FL.n)]; petalos.push({ x: f[0], y: f[1], f: Math.random() * 6, v: 130 + Math.random() * 90, k: 0.55 + Math.random() * 0.4, r: Math.random() < 0.6 }) }
      for (let i = petalos.length - 1; i >= 0; i--) { const p = petalos[i]; p.f += dt * 2.6; p.y += p.v * (0.7 + 0.5 * Math.sin(p.f * 2)) * dt; p.x += (Math.cos(p.f) * 150 - 46) * dt; if (p.y > 2790 || p.x < 30) petalos.splice(i, 1) }
    }
  }

  // para el sonido: cada letra que se suelta avisa cuál es (5 a 0), y luego truena
  const suena = (que, n) => dispatchEvent(new CustomEvent('manana', { detail: { que, n } }))
  const truena = () => {
    suena('truena')
    E.modo = 'libre'
    E.u = 0
    sol.vy = -5200
    sol.vx = 900
    golpe.vx -= 90
    golpe.vy -= 110
    E.vib = 0
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = 560; astillas.push({ x: S0.x + Math.cos(a) * r, y: S0.y + Math.sin(a) * r, vx: Math.cos(a) * (700 + 500 * ((i * 7) % 5) / 5), vy: Math.sin(a) * 900 - 1500, g: a * 3, vg: (i % 2 ? 1 : -1) * (7 + i % 4), l: 46 + (i * 29) % 60, w: 7 + i % 5 }) }
    di('Ya es hoy.')
    navigator.vibrate?.([30, 40, 60])
    setTimeout(() => { if (E.modo === 'libre') otra.hidden = false }, quieto ? 1600 : 4200)
  }

  const avanza = (d) => { // se desteje
    if (E.modo !== 'atorado' || d <= 0) return
    E.p = Math.min(1, E.p + d)
    const n = C.P.length, x = C.P[Math.round((1 - E.p) * (n - 1))], fin = E.p < C.antes ? 6 : C.letras.findIndex((q) => x[0] <= q)
    if (fin >= 0 && fin < E.letra) { E.letra = fin; jalon(0.9); navigator.vibrate?.(9); suena('letra', fin) }
    if (E.p > 0.72) di('Otro jaloncito.')
    else if (E.p > 0.22) di('Ya está cediendo.')
    if (E.p >= 1) { E.modo = 'zafa'; E.u = 0; se.pide = 0; E.jalado = false; jalon(1.2) }
  }

  // ── a dibujar ──
  const usa = (P) => {
    gl.useProgram(P.p)
    const u = P.u
    for (const n in TEX) { const k = { muro: 'tMuro', rojo: 'tRojo', negro: 'tNegro', campo: 'tCampo', grueso: 'tGrueso', viento: 'tViento', sol: 'tSol' }[n]; if (k && u[k]) gl.uniform1i(u[k], TEX[n].i) }
    gl.uniform4f(u.uM, ...L.m)
    gl.uniform3f(u.uP, L.ox, L.oy, L.S)
    gl.uniform2f(u.uR, L.w, L.h)
    u.uT && gl.uniform1f(u.uT, E.t)
    u.uVi && gl.uniform1f(u.uVi, quieto ? 0 : 1)
    u.uG && gl.uniform2f(u.uG, golpe.x, golpe.y)
    u.uSol && gl.uniform4f(u.uSol, sol.x, sol.y, sol.k, sol.a)
    u.uPx && gl.uniform1f(u.uPx, L.px)
    u.uLuz && gl.uniform3f(u.uLuz, 1.02, 0.94, 0.80)
    return u
  }
  const cintas = (modo, libre, listas) => {
    const u = usa(CINTA)
    gl.uniform1f(u.uModo, modo)
    gl.uniform1f(u.uLibre, libre ? 1 : 0)
    gl.bindVertexArray(VAO)
    gl.bindBuffer(gl.ARRAY_BUFFER, BUF)
    for (const l of listas) {
      const n = tira(DAT, l, 0)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, DAT, 0, n)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, n / 4)
    }
    gl.bindVertexArray(VACIO)
  }
  const figura = (n, x, y, w, h, uv, a = 0, px = 0.5, py = 0.5, libre = false, sombra = 0) => {
    const u = usa(FIGURA)
    gl.uniform1i(u.tF, TEX[n].i)
    gl.uniform4f(u.uC, x, y, w, h)
    gl.uniform4f(u.uUV, ...uv)
    gl.uniform3f(u.uGi, a, px, py)
    gl.uniform1f(u.uLibre, libre ? 1 : 0)
    gl.uniform1f(u.uSombra, sombra)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  const colaPapalote = (libre) => {
    const k = mez(1, sol.k, sol.z)
    cintas(2, libre, [cola.map((c, i) => [c.x, c.y, (9 - i * 0.11) * k])])
    for (let j = 0; j < 6; j++) {
      const i = Math.min(cola.length - 1, 4 + Math.round(j * 4.2)), a = cola[i - 1], b = cola[Math.min(cola.length - 1, i + 1)], c = cola[i], g = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2, l = (170 - 11 * j) * k
      figura('chicos', c.x, c.y, l, l, [(j % 3) * 105 / 611, 0, 105 / 611, 1], g + [0.2, -0.15, 0.1][j % 3], 0.5, 0.47, libre)
    }
  }
  const hombre = (libre) => {
    const k = libre ? mez(1, sol.k * 1.06, sol.z) : 1, f = Math.floor((quieto ? 0 : E.t) * (E.jalado ? 13 : libre ? 6 : 8)) % 8, r = libre && E.u > 0.55 ? 1 : 0
    const w = 480 * k, h = 570 * k, uv = [f / 8, r / 2, 1 / 8, 0.5], x = se.x, y = se.y, a = -se.an - (libre ? 0 : 0.16)
    if (libre) figura('senor', x - 26 * sol.z, y + 40 * sol.z, w, h, uv, a, 180 / 480, 60 / 570, true, 0.30 * sol.z)
    figura('senor', x, y, w, h, uv, a, 180 / 480, 60 / 570, libre)
  }

  const dibuja = () => {
    const libre = E.modo === 'libre'
    gl.viewport(0, 0, lienzo.width, lienzo.height)
    gl.bindVertexArray(VACIO)
    gl.disable(gl.BLEND)
    let u = usa(MURO)
    gl.uniform1f(u.uDentro, libre ? 0 : 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (!libre) colaPapalote(false)
    gl.blendFunc(gl.DST_COLOR, gl.ZERO)
    usa(TINTA)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (libre) { // florea
      u = usa(FLOR)
      gl.uniform1i(u.tF, TEX.chicos.i)
      gl.uniform1f(u.uU, quieto ? 9 : E.u)
      gl.bindVertexArray(FL.vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, FL.n)
      gl.bindVertexArray(VACIO)
    }
    for (const p of petalos) figura('chicos', p.x, p.y, 74 * p.k, 105 * p.k * (0.35 + 0.65 * Math.abs(Math.sin(p.f))), [(315 + 74 * 2) / 611, 0, 74 / 611, 1], Math.sin(p.f) * 0.9)
    // el gato y su cola, que es la tilde
    const res = Math.sin(E.t * 1.7), des = libre && E.u > 0.25 && E.u < 2.6 ? 1 : 0, mu = quieto ? 0 : 0.5 * Math.sin(E.t * 1.15) + 0.35 * Math.sin(E.t * 2.3 + 1) + E.vib * 1.5 + (des ? 1.4 * Math.sin(E.t * 9) : 0)
    cintas(1, false, [C.tilde.map(([x, y, w], i, l) => { const f = i / l.length; return [x + mu * 11 * f * f, y + mu * 5 * Math.sin(f * 8), w] })])
    figura('gato', C.gato[0], C.gato[1] + C.gato[3] * 0.53, C.gato[2], C.gato[3] * (1 + 0.010 * res), [des / 2, 0, 0.5, 1], 0, 0, 0.53)
    if (!libre) {
      arma(E.t)
      cintas(0, false, [hilo])
      hombre(false)
    }
    // la luz de lado
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR)
    u = usa(LUZ)
    gl.uniform3f(u.uL, luz.x, luz.y, luz.k)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (libre) {
      u = usa(SOL)
      gl.uniform2f(u.uD, -34 * sol.z, 62 * sol.z)
      gl.uniform1f(u.uK, 1.3)
      gl.uniform1f(u.uSombra, 0.42 * sol.z)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      colaPapalote(true)
      u = usa(SOL)
      gl.uniform2f(u.uD, 0, 0)
      gl.uniform1f(u.uK, 1.1)
      gl.uniform1f(u.uSombra, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (E.u < 1.6) cintas(1, true, [...astillas.map((a) => { const c = Math.cos(a.g) * a.l / 2, s = Math.sin(a.g) * a.l / 2; return [[a.x - c, a.y - s, a.w], [a.x + c * 0.1, a.y + s * 0.1 + 5, a.w * 0.9], [a.x + c, a.y + s, a.w * 0.3]] })])
      armaHoy(E.t)
      cintas(0, true, [hilo])
      hombre(true)
    }
  }

  // ── el dedo ──
  let dedo = null
  const aCuadro = (e) => [(e.clientX - L.ox) / L.S, (e.clientY - L.oy) / L.S]
  lienzo.addEventListener('pointerdown', (e) => {
    dedo = { id: e.pointerId, y0: e.clientY, x: e.clientX, y: e.clientY }
    lienzo.setPointerCapture(e.pointerId)
    ;[luz.x, luz.y] = aCuadro(e)
    luz.pide = 1
    if (E.modo === 'atorado') { E.jalado = true; se.pide = 14 }
  })
  lienzo.addEventListener('pointermove', (e) => {
    if (!dedo) { if (e.pointerType === 'mouse') { [luz.x, luz.y] = aCuadro(e); luz.pide = 0.7 } return }
    if (e.pointerId !== dedo.id) return
    ;[luz.x, luz.y] = aCuadro(e)
    const dy = e.clientY - dedo.y, dx = e.clientX - dedo.x
    dedo.x = e.clientX
    dedo.y = e.clientY
    if (E.modo === 'atorado') {
      const baja = Math.max(0, dedo.y - dedo.y0)
      se.pide = 14 + 88 * (1 - Math.exp(-baja / 90))
      se.va += lim(dx / L.S * 0.0035, -0.25, 0.25)
      if (dy > 0) avanza(dy / 430)
      else if (dy < 0) dedo.y0 = Math.min(dedo.y0, dedo.y)
    } else if (E.modo === 'libre') { sol.vx += dx / L.S * 2.2; sol.vy += dy / L.S * 2.2 }
  })
  const suelta = (e) => {
    if (!dedo || e.pointerId !== dedo.id) return
    dedo = null
    luz.pide = 0
    E.jalado = false
    if (E.modo === 'atorado') { if (se.e > 40) jalon(0.7); se.pide = 0 }
  }
  lienzo.addEventListener('pointerup', suelta)
  lienzo.addEventListener('pointercancel', suelta)
  const solito = () => { // con teclado, o sin movimiento: tres jalones
    if (E.modo !== 'atorado') return
    if (quieto) { E.p = 1; E.modo = 'zafa'; E.u = 0.17; for (let i = 0; i < 400; i++) paso(1 / 120); dibuja(); return }
    E.jalado = true
    se.pide = 100
    let n = 0
    const k = setInterval(() => { avanza(0.034); if (++n >= 10 || E.modo !== 'atorado') { clearInterval(k); E.jalado = false; if (E.modo === 'atorado') { se.pide = 0; jalon(0.6) } } }, 30)
  }
  $('#b-jala').addEventListener('click', solito)
  otra.addEventListener('click', () => { otra.hidden = true; empieza(); jalon(1.1); di('Se atoró. Jálale al hilo.'); if (quieto) dibuja() })

  // ── el reloj ──
  let ta = 0, sobra = 0, lentos = 0, aviso = 0
  const cuadro = (t) => {
    requestAnimationFrame(cuadro)
    const dt = Math.min(0.05, (t - ta) / 1000)
    lentos = t - ta < 100 ? lentos * 0.9 + (t - ta > 19 ? 0.1 : 0) : lentos
    ta = t
    if (lentos > 0.5 && fino > 0.5) { fino *= 0.84; lentos = 0; medida() } // si no alcanza los 60, baja el detalle solo
    for (sobra += dt; sobra >= 1 / 120; sobra -= 1 / 120) paso(1 / 120)
    if (!dedo) {
      luz.k += ((luz.pide || 0.34) - luz.k) * Math.min(1, dt * 3)
      if (!luz.pide) { luz.x = 1000 + 900 * Math.cos(E.t * 0.42); luz.y = 1300 + 1300 * Math.sin(E.t * 0.42) }
    } else luz.k += (1 - luz.k) * Math.min(1, dt * 8)
    if (E.modo === 'atorado' && !E.jalado && E.p < 0.05) { aviso += dt; if (aviso > 3.6) { aviso = 0; se.ve += 620; jalon(0.55) } } // él solo se cuelga más, a ver si tú también
    dibuja()
  }

  ;(async () => {
    const [c, f] = await Promise.all(['caminos.json', 'flores.json'].map((n) => fetch(n).then((r) => r.json())))
    const z = par(c.sale, 2), corte = 45
    // lo que se desteje: la palabra y la rúbrica de abajo. Lo que queda amarrado a la rama es lo último
    const P = par(c.palabra, 3).concat(z.slice(1, corte).map(([x, y], i) => [x, y, mez(15, 11, i / corte)]))
    C = { A: par(c.antes, 2), P, Z: z.slice(corte).map(([x, y], i) => [x, y, mez(11, 8, i / 25)]), H: par(c.hoy, 3), cuelga: c.cuelga, cola: c.cola, tilde: par(c.tilde, 3), gato: c.gato, atoro: c.atoro, letras: c.letras, antes: (corte - 1) / P.length }
    const d = new Float32Array(f.length * 7)
    f.forEach(([x, y, , s, k, g], i) => d.set([x, y, 0, s, k, g, 0.16 + Math.hypot(x - 1065, y - 1235) / 1900 + ((i * 37) % 17) / 90], i * 7))
    FL = { n: f.length, d: f, vao: gl.createVertexArray() }
    gl.bindVertexArray(FL.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW)
    for (const [i, n, o] of [[0, 4, 0], [1, 3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); gl.vertexAttribDivisor(i, 1) }
    gl.bindVertexArray(null)
    medida()
    await Promise.all([pidePared, ...['rojo', 'negro', 'viento', 'grueso', 'campo', 'sol', 'gato', 'senor', 'chicos'].map((n) => sube(n, `i/${n}.webp`, n !== 'campo'))])
    empieza()
    for (let i = 0; i < 240; i++) paso(1 / 120)
    addEventListener('resize', () => { medida(); if (quieto) pidePared.then(dibuja) })
    window.MANANA = { E, sol, se, L, paso, dibuja, avanza, medida, luz, solito, get fino() { return fino }, dedo: (v) => { E.jalado = v > 0; se.pide = v } }
    if (quieto) { dibuja(); lienzo.addEventListener('click', solito); return }
    if (location.hash === '#pasos') return // para grabarlo cuadro por cuadro
    ta = performance.now()
    requestAnimationFrame(cuadro)
  })()
})()
