/* «Pero te escribieron.» La tienda va precargada; los mensajes, en vivo. Todo se mide en la foto de la tienda, que es de 1080 × 2337. */
;(async () => {
  'use strict'
  const { Caja, corta, hoja, hornea, lim } = Cajas
  const $ = (q) => document.querySelector(q), lienzo = $('#lienzo'), dice = $('#dice'), toca = $('#toca'), cierre = $('#cierre')
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, PASOS = location.hash === '#pasos'
  const mez = (a, b, t) => a + (b - a) * t, sua = (p) => p * p * (3 - 2 * p), tra = (t, a, b) => lim((t - a) / (b - a))
  const AN = 1080, AL = 2337, BARRA = 1548, FOCO = [505, 225, 560], TEL = [902, 1290]
  const suena = (que, n = 0, mas = {}) => dispatchEvent(new CustomEvent('picos', { detail: { que, n, ...mas } }))  // de aquí se cuelga el sonido

  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
  if (!gl) { $('#sin').hidden = false; return }
  lienzo.addEventListener('webglcontextlost', (e) => e.preventDefault())
  lienzo.addEventListener('webglcontextrestored', () => location.reload())

  // ── lo que se pinta ──
  const COMUN = `#version 300 es
  precision highp float; precision highp sampler2D; precision highp sampler2DArray;
  uniform vec2 uR; uniform vec3 uV; `
  const prog = (v, f) => {
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, COMUN + s); gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o))
      gl.attachShader(p, o)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) }
    return { p, u }
  }
  // un pedazo de la foto: uC es dónde va (en medidas de la tienda), uF qué cuadro, uE cuánto se enoja la pared
  const FOTO = prog(`uniform vec4 uC; uniform vec2 uX; out vec2 uv, q; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1); q = uC.xy + uv * uC.zw; uv.x = uX.x + uv.x * uX.y; vec2 p = (q * uV.z + uV.xy) / uR; gl_Position = vec4(p * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
    `in vec2 uv, q; uniform sampler2DArray tA; uniform sampler2D tB; uniform float uF, uE, uS; out vec4 o;
    void main() {
      vec3 c = uF < 0. ? texture(tB, uv).rgb : texture(tA, vec3(uv, uF)).rgb;
      c *= mix(vec3(1), vec3(1.04, .70, .64), uE * smoothstep(1700., 300., q.y) * (1. - .45 * smoothstep(1010., 1100., abs(q.x - 540.))));
      c *= 1. - .30 * uS * smoothstep(1180., 1640., q.y);
      o = vec4(c, 1); }`)
  // una luz chiquita sobre lo que tiene cerca: la flama de la veladora, o la canica. uL.a es cuánto apaga lo de abajo
  const LUZ = prog(`uniform vec4 uC; out vec2 p; void main() { p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = vec4(((uC.xy + p * uC.zw) * uV.z + uV.xy) / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
    `in vec2 p; uniform vec4 uL; out vec4 o; void main() { float r = dot(p, p), k = exp(-r * 4.2) * smoothstep(1., .7, r); o = vec4(uL.rgb * k, 1. - uL.a * k); }`)
  const SOMB = prog(`layout(location=0) in vec2 p; void main() { gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`, `uniform float uA; out vec4 o; void main() { o = vec4(mix(vec3(1), vec3(.40, .22, .36), uA), 1); }`)
  const CAJA = prog(`layout(location=0) in vec2 p; layout(location=1) in vec2 auv; layout(location=2) in vec2 ad; layout(location=3) in vec4 ab; layout(location=4) in float at;
    out vec2 uv, d, q; out vec4 b; out float t; void main() { uv = auv; d = ad; b = ab; t = at; q = p; gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
    `in vec2 uv, d, q; in vec4 b; in float t; uniform sampler2D tF, tB, tG; uniform vec3 uC, uCs, uCl, uB, uBs, uT1, uT2; uniform float uP1, uP2, uO, uAA, uG, uH, uPr; out vec4 o;
    void main() {
      vec2 w = (q - uV.xy) / uG;
      vec3 g = texture(tG, w / 512.).rgb;
      float m = min(d.x, d.y), a = smoothstep(-uO - uAA, -uO + uAA, m);
      if (a < .004) discard;
      bool f = b.y < .5;
      vec3 c = f ? uC : uB, s = f ? uCs : uBs, l = f ? uCl : vec3(1., .982, .93);
      if (uH > .5) {  // hoja de cuaderno: rayas azules y su margen rojo
        float y = fract((uv.y - .168) * 11.2), x = abs(uv.x - .215);
        c = mix(c, vec3(.50, .70, .82), (smoothstep(.07, .03, abs(y - .5))) * .75 * step(.18, uv.y));
        c = mix(c, vec3(.90, .42, .42), smoothstep(.0045, .0015, x) * .85);
      }
      float luz = b.x + (t - .5) * .16, k = luz + (g.b - .5) * .09;
      vec3 x = mix(s, c, smoothstep(.34, .62, k));
      x = mix(x, l, .62 * smoothstep(.80, 1.02, k));
      float tr = .5 + .25 * (cos(6.2832 * (w.x + w.y) * .7071 / uPr) + cos(6.2832 * (w.y - w.x) * .7071 / uPr));
      x *= mix(vec3(1), s / c * .92 + .04, smoothstep(-.10, .10, (1. - smoothstep(.44, .78, luz)) * .84 - tr) * (f ? .46 : .26));
      // el doblez: ahí se le despinta lo fosforescente
      if (f) { float z = smoothstep(2.1, .5, abs(b.z - .4)) * b.w; x = mix(x, vec3(1., .97, .86), z * (.30 + .55 * smoothstep(.40, .62, g.b))); x *= 1. - .16 * b.w * smoothstep(13., 1., b.z) * step(1.2, b.z); }
      if (uv.x > -1. && all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1)))) {
        vec3 i = f ? texture(tF, uv).rgb : texture(tB, uv).rgb;
        x = mix(x, vec3(.42, .36, .44), i.b * .55);
        float e = i.r * smoothstep(0., .03, (f ? uP1 : uP2) * 1.03 - min(1., i.g / max(i.r, .04)));  // en la orilla de la letra el color viene a medias: la hora hay que despejarla
        x = mix(x, f ? uT1 : uT2, e * (.955 + .09 * (g.g - .5)));
      }
      x = mix(vec3(.985, .945, .855) * mix(.72, 1.02, smoothstep(.30, .80, luz)), x, smoothstep(-uAA, uAA, m));
      x *= (1. + .44 * (g.r - .5)) * (1. + .09 * (g.g - .5));
      o = vec4(x * a, a); }`)
  const PUNTO = prog(`uniform vec4 uC; out vec2 p; void main() { p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = vec4((uC.xy + p * uC.zw) / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`,
    `in vec2 p; uniform float uL, uAA; out vec4 o; void main() {
      float r = length(p) * 1.25, a = smoothstep(1.25, 1.25 - uAA * 1.6, r);
      vec3 n = vec3(p * 1.25, sqrt(max(0., 1. - r * r))), c = mix(vec3(.06, .22, .74), vec3(.12, .38, 1.), smoothstep(-.2, .8, dot(n, normalize(vec3(-.4, -.7, .7)))));
      c += vec3(.75, .86, 1.) * smoothstep(.90, .99, dot(n, normalize(vec3(-.45, -.62, .75)))) * uL;
      c = mix(vec3(.985, .945, .855), c, smoothstep(1., 1. - uAA * 1.4, r)); o = vec4(c * a, a); }`)
  const cuad = gl.createVertexArray(), vC = gl.createVertexArray(), bC = gl.createBuffer(), vS = gl.createVertexArray(), bS = gl.createBuffer()
  const F = new Float32Array(11 * 16000), FS = new Float32Array(2 * 9000)
  gl.bindVertexArray(vC); gl.bindBuffer(gl.ARRAY_BUFFER, bC); gl.bufferData(gl.ARRAY_BUFFER, F.byteLength, gl.DYNAMIC_DRAW)
  ;[[2, 0], [2, 2], [2, 4], [4, 6], [1, 10]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o * 4) })
  gl.bindVertexArray(vS); gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferData(gl.ARRAY_BUFFER, FS.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const textura = (im, { repite = false } = {}) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, repite ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, repite ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }

  // ── la pantalla ──
  const V = { w: 0, h: 0, k: 1, x: 0, y: 0, sube: 0, dpr: 1, alas: false, mueve: [0, 0] }
  let fino = Math.min(2.5, devicePixelRatio || 1)
  const mide = () => {
    V.w = innerWidth; V.h = innerHeight
    const justo = Math.max(V.w / AN, V.h / AL), ancho = V.h / (AL * 0.87)
    if (justo <= ancho || V.w < 600) { V.k = justo * 1.018; V.alas = false } else { V.k = Math.max(ancho, V.w / 5270); V.alas = true }
    V.x = (V.w - AN * V.k) / 2
    V.dpr = fino
    lienzo.width = Math.round(V.w * V.dpr); lienzo.height = Math.round(V.h * V.dpr)
  }
  mide()

  // ── cargar ──
  const M = await (await fetch('g/medidas.json')).json()
  const baja = async (f, an) => { const r = await fetch('g/' + f); if (!r.ok) throw new Error(f); const q = await r.blob(); return an ? createImageBitmap(q, { resizeWidth: an, resizeQuality: 'high' }).catch(() => createImageBitmap(q)) : createImageBitmap(q) }  // hay navegadores que no saben achicar
  const chico = Math.min(1, Math.max(0.62, V.k * V.dpr))
  const pila = async (pre, r) => {
    const W = Math.round(r.w * chico), H = Math.round(r.h * chico), t = gl.createTexture(), ims = await Promise.all(r.n.map((n) => baja(`${pre}-${n}.webp`, chico < 1 ? W : 0)))
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGB8, ims[0].width, ims[0].height, ims.length)
    ims.forEach((im, i) => { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, im.width, im.height, 1, gl.RGB, gl.UNSIGNED_BYTE, im); im.close() })
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v)
    return { t, r: [r.x, r.y, r.w, r.h], n: Object.fromEntries(r.n.map((n, i) => [n, i])) }
  }
  const T = {}
  ;[T.base, T.grano] = await Promise.all([baja('base.webp').then((i) => textura(i)), baja('grano.webp').then((i) => textura(i, { repite: true }))])
  const [SE, TE] = await Promise.all([pila('s', M.s), pila('t', M.t)])
  const alas = async () => { if (V.alas && !T.izq) { T.izq = T.der = T.base; const [a, b] = await Promise.all([baja('izq.webp'), baja('der.webp')]); T.izq = textura(a); T.der = textura(b) } }
  await alas()

  // ── los mensajes ──
  const TINTA = [0.13, 0.035, 0.13], AZUL = [0.085, 0.31, 0.98], PLUMA = [0.16, 0.24, 0.62]
  const COLOR = {  // base, sombra, luz: fosforescentes, pero alumbrados por el foco de la tienda
    rosa: [[1.0, 0.315, 0.545], [0.74, 0.13, 0.38], [1.0, 0.56, 0.68]], amarillo: [[0.985, 0.915, 0.13], [0.80, 0.62, 0.02], [1.0, 0.985, 0.55]],
    naranja: [[1.0, 0.475, 0.10], [0.78, 0.24, 0.03], [1.0, 0.68, 0.32]], verde: [[0.655, 0.885, 0.17], [0.36, 0.60, 0.07], [0.83, 0.97, 0.48]],
    papel: [[0.985, 0.945, 0.86], [0.80, 0.68, 0.60], [1.0, 0.985, 0.94]], rojo: [[0.90, 0.19, 0.13], [0.62, 0.08, 0.09], [1.0, 0.42, 0.32]],
  }
  const res = () => Math.min(2, V.k * V.dpr * 1.02)
  const nivel = (t, w, h, n, abre, alto, mas = {}) => ({ t, w, h, n, abre, alto, ...mas })
  const GUION = [
    { id: 'hola', color: 'rosa', nv: [nivel('¿hola?', 400, 205, 10, 0, 100), nivel('¿HOLA?', 452, 226, 13, 6, 118), nivel('¿HOOOLA?', 548, 236, 17, 12, 136, { seco: 0.1 }), nivel('¿HOOOOOOLA?', 632, 240, 21, 21, 146, { seco: 0.25 })], tu: '¡Hola!', soma: '¡Hola!' },
    { id: 'tiene', color: 'verde', nv: [nivel('¿tiene?', 372, 180, 10, 0, 88), nivel('¿TIENE?', 404, 192, 13, 7, 98), nivel('¿TIENE O NO?', 470, 196, 17, 17, 104, { seco: 0.15 })], tu: '¿Qué cosa?', soma: 'Sí hay' },
    { id: 'abiertos', color: 'naranja', nv: [nivel('¿siguen abiertos?', 520, 172, 12, 0, 74), nivel('¿SIGUEN ABIERTOS?', 548, 178, 15, 8, 84), nivel('¿SÍ O NO?', 470, 206, 18, 18, 124, { seco: 0.15 })], tu: 'Ya casi no', soma: ['Mañana', 'a las 8'] },
    { id: 'nina', hoja: true, nv: [nivel([{ t: '¿tiene', alto: 58 }, { t: 'cartulina?', alto: 58 }, { t: 'es para mañana', alto: 34 }], 458, 290, 0, 0, 58)], tu: 'Sí, ven', soma: 'Te aparto una' },
    { id: 'fia', color: 'amarillo', nv: [nivel('¿me fía?', 380, 180, 10, 0, 86), nivel('¿ME FÍA?', 404, 190, 13, 7, 98), nivel('¡ÁNDELEEE!', 470, 196, 18, 18, 112, { seco: 0.2 })], tu: 'Mañana sí', soma: 'Mañana sí' },
    { id: 'oiga', color: 'verde', nv: [nivel('oiga', 320, 176, 9, 0, 88), nivel('¡OIGA!', 380, 196, 13, 7, 110), nivel('¡OIGAAAA!', 462, 204, 18, 18, 124, { seco: 0.25 })], tu: 'Mande', soma: 'Dígame' },
    { id: 'acomo', color: 'rosa', nv: [nivel('¿a cómo?', 380, 180, 10, 0, 84), nivel('¿A CÓMO?', 410, 190, 14, 8, 96), nivel('¿A CÓMOOO?', 470, 196, 18, 18, 110, { seco: 0.2 })], tu: '¿Qué cosa?', soma: ['Van los', 'precios'] },
    { id: 'azul', color: 'naranja', nv: [nivel('¿y en azul?', 410, 176, 11, 0, 78), nivel('¿Y EN AZUL?', 450, 184, 15, 9, 88), nivel('¿Y EN ROJO?', 470, 190, 18, 18, 96, { seco: 0.15 })], tu: 'Nomás verde', soma: 'También hay' },
  ]
  const LUGAR = {  // centro y giro de cada uno
    alto: { hola: [706, 506, -5], tiene: [270, 172, -6], abiertos: [766, 200, 4], nina: [238, 500, 4], oiga: [800, 786, 5], fia: [226, 1012, -4, 0.92], acomo: [600, 1000, -3, 0.90] },
    ancho: { hola: [560, 486, -5], tiene: [-178, 250, -6], abiertos: [1236, 232, 4], nina: [-150, 640, 4], fia: [236, 1012, -4], oiga: [1268, 640, 6], acomo: [-196, 1060, 3], azul: [1290, 1010, -4] },
  }
  // en laptop se reparten por toda la pared; en celular y en tableta parada, uno encima de otro
  const abierto = () => (V.w / 2 / V.k - 320) / 740
  const cual = () => (V.alas && abierto() > 0.72 ? 'ancho' : 'alto')
  const lugar = (id) => { const q = LUGAR[cual()][id]; return q && cual() === 'ancho' ? [540 + (q[0] - 540) * lim(abierto(), 0.72, 1.08), ...q.slice(1)] : q }
  const cuantos = () => Object.keys(LUGAR[cual()]).length
  const haz = (q) => {
    const g = GUION.find((x) => x.id === q), s = 3 + GUION.indexOf(g) * 5
    if (g.nv[0].tex) return g  // ya está horneado
    g.nv.forEach((n, i) => {
      n.K = g.hoja ? hoja({ w: n.w, h: n.h, semilla: s }) : corta({ w: n.w, h: n.h, n: n.n, semilla: s + i })
      n.im = hornea(Array.isArray(n.t) ? n.t : [n.t], n.K, { alto: n.alto, res: res(), semilla: s + i, seco: g.hoja ? 0 : n.seco || 0.04, redonda: g.hoja, entra: !!g.hoja, guias: !g.hoja, baila: g.hoja ? 1.5 : 1, cabe: g.hoja ? 0.74 : 0.84, margen: g.hoja ? 104 : 0 }).c
      n.tex = textura(n.im); n.im = null
    })
    return g
  }
  const respuesta = (t, K, { soma = false, semilla = 1, alto = 0.48 } = {}) => {
    const L = Array.isArray(t) ? t : [t], p = soma ? K.h * (L.length > 1 ? 0.052 : 0.062) : 0, r = hornea(L, K, { alto: K.h * (L.length > 1 ? 0.33 : alto), res: res(), semilla, cabe: 0.84, baila: soma ? 0.5 : 0.9, entra: true, guias: false, punto: p })
    return { tex: textura(r.c), fin: r.fin, punto: p }
  }

  const cajas = []  // en orden: la última tapa a las demás
  let enPantalla = []
  const nueva = (id, ya) => {
    const g = haz(id), [x, y, gi, e = 1] = lugar(id), s = GUION.indexOf(g)
    const c = new Caja({ id, g: gi * Math.PI / 180, x, y, color: g.hoja ? 'papel' : g.color, niveles: g.nv, semilla: 3 + s, guion: g, hoja: !!g.hoja, tinta: g.hoja ? PLUMA : TINTA })
    c.esc.a = c.esc.p = e; c.de = [TEL[0], TEL[1] - 40]; c.a = [x, y]; c.pega = 0; c.llega = 0.1; c.nace = E.t; c.espera = 2.1 + 0.25 * (s % 3)
    c.x = c.de[0]; c.y = c.de[1]
    if (ya && !g.hoja) c.pon(g.nv.length - 1, 99)
    cajas.push(c)
    return c
  }

  // ── el señor: mientras más trae encima, más se hunde ──
  const S = { ahora: 0, cuando: 0, susto: -9, modo: 'va' }
  const cuadroSenor = (t) => {
    const L = S.modo === 'va' ? 'va' : S.modo === 'f' ? 'f' : ['a', 'a', 'b', 'c', 'd'][S.ahora]
    if (L === 'va' || L === 'f') return L + [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1][Math.floor(t * 4.5) % 12]
    if (t - S.susto < 0.26) return L + 2
    if (L === 'a') return t % 2.3 < 0.13 ? 'a1' : 'a0'
    return L + (t % 2.6 < 1.5 ? 0 : 1)
  }
  const pendientes = () => cajas.filter((c) => !c.cerrada && !c.suelta && !c.ui)
  const carga = () => pendientes().reduce((s, c) => s + 1 + 0.55 * c.nivel, 0)

  // ── el guion ──
  const E = { t: 0, modo: 'nada', siguiente: 0, toca: 0, cuenta: 0, contestados: 0, enojo: 0, panel: 0, bola: null, golpe: 0 }
  const CUANTOS = [1, 2, 3, 5, 8, 12, 17, 23]
  let dicho = ''
  const di = (t) => {
    if (t === dicho) return
    dicho = t
    if (!t) { dice.classList.add('cambia'); return }
    dice.classList.add('cambia'); setTimeout(() => { if (dicho === t) { dice.firstElementChild.textContent = t; dice.classList.remove('cambia') } }, quieto ? 0 : 150)
  }
  const cuenta = new Caja({ id: 'cuenta', ui: true, color: 'rojo', orilla: 6, semilla: 2, g: 0.13, niveles: [{ K: corta({ w: 128, h: 118, n: 9, semilla: 4, largo: 0, cuadra: 2.2 }), abre: 0, tex: null }], tinta: [1, 0.96, 0.88] })
  cuenta.x = 1012; cuenta.y = 1078; cuenta.esc.p = 0; cuenta.esc.a = 0
  const pinCuenta = (n) => {
    if (n === E.cuenta) return
    E.cuenta = n
    if (cuenta.tF) gl.deleteTexture(cuenta.tF)
    if (n > 0) cuenta.tF = textura(hornea([String(n)], cuenta.K, { alto: 76, res: res() * 1.2, semilla: n, guias: false, cabe: 0.74, punta: 19 }).c)
    cuenta.esc.a = n > 0 ? 1 : 0; cuenta.esc.v += n > 0 ? 9 : 0; cuenta.giro.v += 4
  }

  const llega = (id) => {
    const g = id ? GUION.find((x) => x.id === id) : GUION[E.siguiente++]
    if (!g || !lugar(g.id)) return
    nueva(g.id, !!id)
    E.suena = E.t; S.susto = E.t + 0.30
    if (!E.colmo) pinCuenta(Math.max(E.cuenta + 1, CUANTOS[E.siguiente - 1] - E.contestados))
    suena('llega', E.siguiente)
    if (S.modo === 'va') S.modo = 'a'
    if (E.contestados && !E.colmo) di(['Y llegó otro.', 'Y otro.', 'Y otro más.', 'Y otro.'][E.otros++ % 4])
  }
  const contesta = (c, quien) => {
    if (c.cerrada || c.ui || c.pega < 1) return
    const g = c.guion, soma = quien === 'soma'
    if (c.hoja) {  // a la niña no se le dobla nada: se le pega la respuesta encima
      E.nina = true; c.cerrada = true; c.giro.a = soma ? 3 * Math.PI / 180 : c.giro.a; c.px = c.py = 0
      const K = corta({ w: 400, h: 150, n: 11, semilla: 6, largo: 0 }), r = respuesta(soma ? g.soma : g.tu, K, { soma, semilla: 5, alto: 0.5 })
      const q = new Caja({ id: 'para-nina', ui: false, color: soma ? 'amarillo' : 'papel', niveles: [{ K, abre: 0, tex: r.tex }], g: -0.10, semilla: 9, tinta: soma ? AZUL : TINTA, cerrada: true, dueno: c })
      q.x = c.x + 34; q.y = c.y + 96; q.esc.p = 1.5; q.pega = 1; q.punto = r.punto; q.fin = r.fin; q.prog = 0; q.nace = E.t; q.luego(0.05, () => { q.escribeF = { t: q.t, d: 0.35 } }); q.luego(0.45, () => { q.lista = c.lista = true; if (soma) q.pt = { p: 0, v: 14, a: 1 } })
      cajas.push(q)
      if (!soma) { q.luego(1.5, () => q.cae()); c.luego(1.5, () => c.cae()) }
    } else {
      const r = respuesta(soma ? g.soma : g.tu, c.K, { soma, semilla: c.semilla })
      c.punto = r.punto; c.fin = r.fin
      c.contesta(r.tex, { rapido: soma ? 1.35 : 1, color: soma ? AZUL : TINTA })
      if (!soma) c.luego(c.listaEn + 0.75, () => { c.cae(); suena('cae') })
    }
    suena('dobla', c.K.n, { quien })
    if (!soma) {
      E.contestados++; pinCuenta(Math.max(0, E.cuenta - 1))
      if (!E.colmo) di('Uno menos.')
      E.toca = Math.min(E.toca, E.t + 0.75)
    }
  }

  // ── la pregunta y sus botones son las mismas cajas ──
  const P = {}
  const panel = () => {
    const a = Math.min(V.w - 20, V.alas ? 380 : 460), e = Math.min(a / 370, Math.max(0.70, V.h * 0.30 / 250)), y = V.h - 16 - Math.max(0, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--abajo')) || 0)
    const pon = (id, x, yy, w, h, n, t, alto, mas = {}) => {
      const ab = mas.abre || 0, K = corta({ w, h, n, semilla: mas.semilla || 3, largo: mas.largo || 0 }), r = hornea(t, K, { alto, res: Math.min(3, V.dpr * e * 1.05), semilla: 5, cabe: 0.84, baila: 0.7, entra: true, guias: !!mas.guias })
      const c = P[id] && P[id].c, q = { K, abre: ab, tex: textura(r.c) }
      if (c) { c.niveles[0] = q; c.pon(0, 99); c.x = x; c.y = yy; c.base = e; c.orilla = 2.7; return }
      P[id] = { c: new Caja({ id, ui: true, pantalla: true, color: mas.color || 'papel', orilla: 2.7, niveles: [q], g: mas.g || 0, semilla: mas.semilla || 3, tinta: TINTA, base: e, aire: 0.8 }) }
      Object.assign(P[id].c, { x, y: yy, pega: 1 })
    }
    pon('pregunta', V.w / 2, y - 168 * e, 346, 124, 13, ['¿Se te juntan', 'los mensajes?'], 39, { semilla: 8, guias: true, g: -0.02 })
    pon('no', V.w / 2 - 118 * e, y - 50 * e, 98, 60, 8, ['No'], 30, { semilla: 5, g: 0.04 })
    pon('si', V.w / 2 + 50 * e, y - 50 * e, 188, 64, 16, ['Sí, me pasa'], 31, { color: 'rosa', largo: 0.62, abre: 16, semilla: 11, g: -0.03 })
    P.alto = 250 * e
  }
  const pregunta = () => {
    if (E.modo === 'pregunta') return
    E.modo = 'pregunta'; E.tp = E.t
    panel(); di('')
    for (const [i, k] of ['pregunta', 'no', 'si'].entries()) { const c = P[k].c; c.esc.p = 0; c.esc.a = 0; c.luego(0.25 + i * 0.13, () => { c.esc.a = 1; c.esc.v = 9 }); cajas.push(c) }
    if (!quieto) { P.si.c.pon(0, 0); P.si.c.ta.fill(Math.PI); P.si.c.luego(0.75, () => P.si.c.pon(0, 0)) }
    suena('pregunta')
  }
  const elige = (si) => {
    if (E.modo !== 'pregunta') return
    E.modo = 'resuelve'; E.tr = E.t
    const c = P[si ? 'si' : 'no'].c
    c.esc.v += 9; suena(si ? 'si' : 'no')
    for (const k of ['pregunta', 'no', 'si']) { const q = P[k].c; q.luego(k === (si ? 'si' : 'no') ? 0.34 : 0.12, () => { q.esc.a = 0; q.va = true }) }
    di(si ? 'Ya no.' : 'A él sí.')
    // la canica sale del celular y va de mensaje en mensaje. La niña, primero: es la que no grita
    const q = pendientes(), ni = q.filter((c) => c.hoja), ot = q.filter((c) => !c.hoja)
    let p = [...TEL], ruta = []
    for (const c of ni) { ruta.push(c); p = [c.x, c.y] }
    ot.sort((a, b) => Math.round(b.y / 260) - Math.round(a.y / 260) || Math.abs(a.x - p[0]) - Math.abs(b.x - p[0]))
    while (ot.length) { const c = ot.shift(); ruta.push(c); p = [c.x, c.y] }
    E.bola = { ruta, i: -1, de: [...TEL], a: null, t: E.t + 0.55, d: 0, sale: false, x: TEL[0], y: TEL[1], r: 0, luz: 0 }
  }
  const bola = (dt) => {
    const b = E.bola
    if (!b) return
    if (!b.sale) { if (E.t < b.t) return; b.sale = true; E.suena = E.t; b.i = 0; b.t = E.t; b.d = 0.56; suena('canica', 0) }
    const fin = b.i >= b.ruta.length, c = b.ruta[b.i], a = fin ? TEL : [c.x + (c.hoja ? 120 : 0), c.y + (c.hoja ? 40 : 0)]
    const p = lim((E.t - b.t) / b.d), d = Math.hypot(a[0] - b.de[0], a[1] - b.de[1])
    b.x = mez(b.de[0], a[0], p); b.y = mez(b.de[1], a[1], p) - Math.sin(Math.PI * p) * (150 + d * 0.28)
    b.r += ((fin && p > 0.8 ? 0 : 1) - b.r) * Math.min(1, dt * 14); b.luz += ((fin ? 0 : 1) - b.luz) * Math.min(1, dt * 6)
    b.est = p
    if (p < 1) return
    if (fin) { E.bola = null; E.suena = E.t; E.modo = 'final'; S.modo = 'f'; fina(); return }
    contesta(c, 'soma'); E.golpe = E.t
    if (!c.hoja && c.y > 880 && Math.abs(c.x - 380) < 420) c.luego(c.listaEn + 0.5, () => { c.cae(); suena('cae') })  // los que le tapan la cara
    suena('punto', b.i, { de: b.ruta.length })
    pinCuenta(Math.round(E.cuenta * (1 - 1 / (b.ruta.length - b.i))))
    b.de = [b.x, b.y]; b.i++; b.t = E.t; b.d = Math.max(0.27, 0.46 - b.i * 0.035)
  }
  const fina = () => {
    di(''); suena('final')
    setTimeout(() => { cierre.hidden = false }, quieto ? 0 : 650)
  }

  const guion = (dt) => {
    if (E.modo === 'nada') return
    if (E.modo === 'llegan') {
      if (E.siguiente < cuantos() && E.t > E.toca) {
        llega()
        E.toca = E.t + [2.7, 2.2, 1.8, 1.5, 1.2, 1.0, 0.9, 0.8][E.siguiente - 1]
      }
      for (const c of pendientes()) if (c.pega >= 1 && !c.hoja && E.t - (c.ult || c.nace) > c.espera) { c.ult = E.t; c.espera = E.colmo ? 0.34 : 1.7; if (c.crece()) { suena('pico', c.nivel + 1, { id: c.id }); c.luego(0.06, () => { c.tiembla = c.nivel >= c.niveles.length - 1 ? 1 : 0 }) } }
      // la que no grita se va despegando
      for (const c of pendientes()) if (c.hoja && !c.floja && c.pega >= 1 && E.t - c.nace > 4.6) { c.floja = true; c.px = -c.K.w * 0.44; c.py = -c.K.h * 0.44; c.giro.a = 0.52; suena('despega') }
      const v = pendientes()
      if (E.siguiente >= cuantos() && E.t > E.toca) {
        const falta = Object.keys(LUGAR[cual()]).filter((id) => !(id === 'nina' && E.nina) && !cajas.some((c) => c.id === id && !c.cerrada && !c.suelta))  // a la niña, con que le contesten una vez
        if (E.colmo && falta.length && E.t > E.otro) { llega(falta[0]); E.otro = E.t + 0.2 }
        if (!E.colmo) { E.colmo = E.otro = E.t; for (const c of v) { c.ult = E.t; c.espera = 0.15 + 0.5 * (c.semilla * 0.37 % 1) } di('Ya son 23.'); pinCuenta(23) } else if (!falta.length && E.t - E.colmo > 2.2 && v.every((c) => c.pega >= 1)) pregunta()
      }
      if (E.siguiente === 1 && !E.contestados && E.t - E.t1 > 1.9 && E.t - E.t1 < 2.2) di('Tócalo y contéstale.')
    }
    bola(dt)
    // el señor sube o baja de a un paso
    const q = carga(), m = q === 0 ? 0 : q < 2.2 ? 1 : q < 4.4 ? 2 : q < 7.4 ? 3 : 4
    if (S.modo !== 'va' && S.modo !== 'f' && m !== S.ahora && E.t - S.cuando > 0.30) { S.ahora += Math.sign(m - S.ahora); S.cuando = E.t }
    E.enojo += (lim(q / 11) - E.enojo) * Math.min(1, dt * 2.2)
    const abierto = E.modo === 'pregunta' || (E.modo === 'resuelve' && E.t - E.tr < 0.3) || E.modo === 'final'
    E.panel += ((abierto ? 1 : 0) - E.panel) * Math.min(1, dt * (abierto ? 5 : 3))
  }

  // ── cada cuadro ──
  const unif = (q, v) => { gl.useProgram(q.p); gl.uniform2f(q.u.uR, V.w, V.h); gl.uniform3f(q.u.uV, v.x, v.y, v.k) }
  const fuera = { k: 1, x: 0, y: 0 }
  const una = (c, v) => {
    const vi = c.pantalla ? fuera : v
    if (c.base) c.llega = c.base
    if (c.esc.p * (c.llega ?? 1) < 0.02) return
    const foco = c.pantalla ? [V.w * 0.42, V.h * 0.42, 620] : FOCO
    // la sombra, en cuatro pasadas
    gl.blendFunc(gl.DST_COLOR, gl.ZERO); unif(SOMB, vi); gl.bindVertexArray(vS); gl.bindBuffer(gl.ARRAY_BUFFER, bS)
    let j = 0
    const tr = []
    for (const m of [13, 7.5, 2.5, -3]) { const i = j, n = c.sombra(FS, j, vi, m * c.orilla / 6.6 * (1 + c.alza)); j += n * 2; tr.push([i / 2, n]) }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, FS, 0, j)
    gl.uniform1f(SOMB.u.uA, 0.20 / (1 + 0.8 * c.alza) * Math.min(1, c.esc.p))
    for (const [a, n] of tr) gl.drawArrays(gl.TRIANGLES, a, n)
    // la caja
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); unif(CAJA, vi); gl.bindVertexArray(vC); gl.bindBuffer(gl.ARRAY_BUFFER, bC)
    const n = c.triangulos(F, 0, vi, foco), [a, s, l] = COLOR[c.color], [pa, ps] = COLOR.papel, u = CAJA.u
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, 0, n * 11)
    gl.uniform3f(u.uC, ...a); gl.uniform3f(u.uCs, ...s); gl.uniform3f(u.uCl, ...l); gl.uniform3f(u.uB, ...pa); gl.uniform3f(u.uBs, ...ps)
    gl.uniform3f(u.uT1, ...c.tinta); gl.uniform3f(u.uT2, ...(c.tintaB || TINTA))
    gl.uniform1f(u.uP1, c.escribeF ? lim((c.t - c.escribeF.t) / c.escribeF.d) : c.prog); gl.uniform1f(u.uP2, c.prog2); gl.uniform1f(u.uO, c.orilla); gl.uniform1f(u.uH, c.hoja ? 1 : 0)
    const ek = vi.k * c.esc.p * (c.llega ?? 1); gl.uniform1f(u.uAA, 0.75 / Math.max(0.05, ek * V.dpr)); gl.uniform1f(u.uG, V.k); gl.uniform1f(u.uPr, 11.8)
    gl.uniform1i(u.tF, 0); gl.uniform1i(u.tB, 2); gl.uniform1i(u.tG, 3)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.tF); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.tB || c.tF); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T.grano)
    gl.drawArrays(gl.TRIANGLES, 0, n)
    if (c.pt) { const g = c.giro.p, e = c.esc.p * (c.llega ?? 1), x = c.fin[0] * e, y = c.fin[1] * e; disco(vi.x + (c.x + x * Math.cos(g) - y * Math.sin(g)) * vi.k, vi.y + (c.y + x * Math.sin(g) + y * Math.cos(g)) * vi.k, c.punto * c.pt.p * vi.k * e, 1, 1, 0.5) }
  }
  const pinta = () => {
    const t = E.t
    gl.viewport(0, 0, lienzo.width, lienzo.height)
    // la tienda sube un poco cuando sale la pregunta, para que se le siga viendo
    const alto = E.modo === 'final' ? 190 : (P.alto || 250), sube = Math.max(0, (V.alas ? 1480 : BARRA) * V.k - (V.h - alto)) * sua(E.panel), tope = AL * V.k - V.h - 8, go = Math.exp(-(t - E.golpe) * 9) * (t >= E.golpe ? 1 : 0) * (quieto ? 0 : 1)
    const v = { k: V.k, x: V.x + go * 3 * Math.sin(t * 90), y: -Math.max(0, Math.min(sube + (V.alas ? 0 : 5), tope)) + go * 4 * Math.cos(t * 77) }
    unif(FOTO, v)
    gl.disable(gl.BLEND); gl.bindVertexArray(cuad)
    if (V.solo) { gl.clearColor(...V.solo, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); for (const c of cajas) una(c, v); return }  // la hoja de la interfaz: las puras cajas
    const B = E.bola && E.bola.sale ? E.bola : null
    gl.uniform1f(FOTO.u.uE, E.enojo * 0.9); gl.uniform1f(FOTO.u.uS, E.panel)
    gl.uniform1i(FOTO.u.tA, 1); gl.uniform1i(FOTO.u.tB, 0)
    const foto = (r, tex, f, x = 0, dx = 1) => { gl.uniform4f(FOTO.u.uC, ...r); gl.uniform2f(FOTO.u.uX, x, dx); gl.uniform1f(FOTO.u.uF, f); gl.activeTexture(f < 0 ? gl.TEXTURE0 : gl.TEXTURE1); gl.bindTexture(f < 0 ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY, tex); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, SE.t)
    foto([0, 0, AN, AL], T.base, -1)
    if (V.alas && T.izq) {
      // de ahí para afuera ya nomás hay oscuro y mostrador: se repite al espejo lo que haga falta
      const A = M.ala, H = M.alaAlto, hasta = V.w / 2 / V.k - AN / 2 + 20
      for (let d = 0, a = 0, b = 0.93; d * A < hasta; d += Math.abs(b - a), [a, b] = [b, b > 0.9 ? 0.72 : 0.93]) {
        const l = Math.abs(b - a) * A
        foto([-(d * A) - l, 0, l, H], T.izq, -1, 1 - b, b - a); foto([AN + d * A, 0, l, H], T.der, -1, a, b - a)
      }
    }
    foto(SE.r, SE.t, SE.n[cuadroSenor(quieto ? 0.4 : t)] ?? 0)
    const zu = t - (E.suena ?? -9)
    foto(TE.r, TE.t, zu < 0.52 && !quieto ? 1 + Math.floor(zu * 15) % 2 : 0)

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); unif(LUZ, v)
    const luz = (x, y, r, c) => { gl.uniform4f(LUZ.u.uC, x, y, r, r * 1.15); gl.uniform4f(LUZ.u.uL, ...c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const fl = quieto ? 0.6 : 0.55 + 0.45 * Math.sin(t * 7.3) * Math.sin(t * 11.9 + 1)
    luz(893, 612, 190, [0.32 * fl, 0.14 * fl, 0.03 * fl, 0])
    if (B) luz(B.x, B.y, 430, [0.02 * B.luz, 0.10 * B.luz, 0.34 * B.luz, 0.34 * B.luz])
    for (const c of cajas) if (!c.suelta) una(c, v)
    una(cuenta, v)
    for (const c of cajas) if (c.suelta) una(c, v)
    if (B) { const p = B.est, q = 1 + 0.22 * Math.sin(Math.PI * p), s = p < 0.08 || p > 0.94 ? 0.80 : 1; disco(v.x + B.x * v.k, v.y + B.y * v.k, 40 * B.r * v.k, (1 / Math.sqrt(q)) * (1 / s), Math.sqrt(q) * s, 1) }
  }
  const disco = (x, y, r, sx, sy, brillo) => {
    if (r < 0.3) return
    unif(PUNTO, { k: 1, x: 0, y: 0 }); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(cuad)
    gl.uniform4f(PUNTO.u.uC, x, y, r * sx * 1.25, r * sy * 1.25); gl.uniform1f(PUNTO.u.uL, brillo); gl.uniform1f(PUNTO.u.uAA, 1 / (r * V.dpr)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  // ── los botones de a deveras, encima de cada caja: para el dedo, el teclado y el lector de pantalla ──
  const boton = (c) => {
    const b = document.createElement('button'), t = c.ui ? { si: 'Sí, me pasa', no: 'No' }[c.id] : 'Contestar: ' + (c.hoja ? '¿tiene cartulina? es para mañana' : c.niveles[c.nivel].t)
    b.textContent = t; b.className = c.ui ? 'ui' : ''
    const va = () => (c.ui ? elige(c.id === 'si') : contesta(c, 'tu'))
    b.addEventListener('pointerdown', (e) => { if (!c.ui) { e.preventDefault(); va() } else { c.esc.v -= 4 } })
    b.addEventListener('click', (e) => { if (c.ui || e.detail === 0) va() })
    b.addEventListener('pointerenter', () => { if (c.ui) c.esc.v += 3.5 })
    toca.append(b); c.b = b
  }
  const botones = () => {
    for (const c of cajas) {
      if (c.id === 'pregunta' || c.id === 'para-nina') continue
      const vivo = c.ui ? E.modo === 'pregunta' && c.esc.a === 1 : !c.cerrada && !c.suelta && c.pega >= 1 && E.modo === 'llegan'
      if (vivo && !c.b) boton(c)
      if (!c.b) continue
      if (!vivo) { c.b.remove(); c.b = null; continue }
      const k = c.pantalla ? c.base : V.k, W = c.K.w * k * 1.12, H = Math.max(46, c.K.h * k * 1.2), x = c.pantalla ? c.x : V.x + c.x * V.k, y = c.pantalla ? c.y : c.y * V.k
      const s = `translate(${(x - W / 2).toFixed(1)}px,${(y - H / 2).toFixed(1)}px) rotate(${c.giro.a.toFixed(3)}rad)`
      if (c.b.s !== s) { c.b.s = c.b.style.transform = s; c.b.style.width = W.toFixed(0) + 'px'; c.b.style.height = H.toFixed(0) + 'px' }
    }
  }

  const paso = (dt) => {
    E.t += dt
    guion(dt)
    for (const c of cajas) {
      c.paso(dt)
      if (c.de && c.pega < 1) {  // vuela del celular a la pared, dando vueltas
        c.pega = Math.min(1, (c.t) / 0.40); const p = sua(c.pega), s = Math.sin(Math.PI * c.pega)
        c.x = mez(c.de[0], c.a[0], p) + s * 60; c.y = mez(c.de[1], c.a[1], p) - s * 170; c.llega = 0.14 + 0.86 * p + 0.30 * s; c.psi = (1 - c.pega) * Math.PI * 2
        if (c.pega === 1) { c.llega = 1; c.psi = 0; c.esc.v -= 5; c.giro.v += 3; E.golpe = E.t - 0.16; suena('pega', E.siguiente) }
      }
      if (c.escribeF && !c.ya) c.ya = true
      if (c.suelta && c.y > AL + 500) c.muerta = true
      if (c.va && c.esc.p < 0.02) c.muerta = true
    }
    cuenta.paso(dt)
    for (let i = cajas.length; i--;) if (cajas[i].muerta) { if (cajas[i].b) cajas[i].b.remove(); cajas.splice(i, 1) }
  }
  const reinicia = () => {
    for (const c of cajas) if (c.b) c.b.remove()
    cajas.length = 0; cierre.hidden = true
    Object.assign(E, { t: 0, modo: 'llegan', siguiente: 0, toca: 1.7, t1: 1.7, cuenta: 0, contestados: 0, enojo: 0, panel: 0, bola: null, golpe: -9, colmo: 0, suena: -9, nina: false, otros: 0 })
    Object.assign(S, { ahora: 0, cuando: 0, susto: -9, modo: 'va' }); cuenta.esc.a = 0; cuenta.esc.p = 0; delete P.pregunta; delete P.no; delete P.si
    di('Ya te ibas.')
  }
  for (const g of GUION) haz(g.id)
  reinicia()
  let primero = false
  addEventListener('picos', (e) => { if (e.detail.que === 'llega' && e.detail.n === 1) di('Pero te escribieron.') })
  $('#otra').addEventListener('click', () => { reinicia(); lienzo.focus?.() })
  addEventListener('resize', () => { mide(); alas(); for (const c of cajas) if (!c.ui && lugar(c.id) && !c.suelta && c.pega >= 1) [c.x, c.y] = lugar(c.id); if (E.modo === 'pregunta') panel(); un() })

  const un = () => { pinta(); botones() }
  document.body.classList.add('lista')
  if (quieto) {  // sin movimiento: todo ya pasó, y se contesta de un toque
    for (let i = 0; i < 60 * 22 && E.modo !== 'pregunta'; i++) paso(1 / 60)
    for (let i = 0; i < 90; i++) paso(1 / 60)
    un()
    const o = elige
    window.addEventListener('click', () => setTimeout(() => { for (let i = 0; i < 60 * 6; i++) paso(1 / 60); un() }, 0))
  } else if (!PASOS) {
    let a = 0, lentos = 0, n = 0
    const piso = Math.min(1.3, devicePixelRatio || 1)  // si no alcanza, pinta menos puntos; pero la letra se tiene que seguir leyendo
    const corre = (ms) => {
      requestAnimationFrame(corre)
      if (document.hidden) { a = 0; return }
      const dt = a ? Math.min(0.05, (ms - a) / 1000) : 1 / 60
      a = ms; paso(dt); un()
      n++; if (dt > 0.0215) lentos++
      if (n === 50) { if (lentos > 22 && fino > piso) { fino = Math.max(piso, fino * 0.8); mide(); pinta() } n = lentos = 0 }
    }
    requestAnimationFrame(corre)
  } else un()
  window.PICOS = { paso: (s, f = 60) => { for (let i = 0; i < Math.round(s * f); i++) paso(1 / f); un() }, estado: () => ({ modo: E.modo, t: +E.t.toFixed(2), pendientes: pendientes().map((c) => c.id + c.nivel), cuenta: E.cuenta, senor: cuadroSenor(E.t), dicho, fino }), cajas, V, E, textura, respuesta, pinta, TINTA, AZUL, PLUMA }
})().catch((e) => { console.error(e); document.querySelector('#sin').hidden = false })
