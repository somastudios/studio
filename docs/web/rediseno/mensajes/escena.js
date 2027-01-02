/* «Pero te escribieron.» La tienda va precargada; lo de papel, el letrero y la canica, en vivo.
   Todo se mide en la foto de la tienda, que es de 1080 × 2337. */
;(async () => {
  'use strict'
  const { Caja, falda, tapa, corta, hoja, hornea, bolita, lim, resorte } = Cajas, PI = Math.PI
  const $ = (q) => document.querySelector(q), lienzo = $('#lienzo'), toca = $('#toca'), voz = $('#voz')
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, PASOS = location.hash === '#pasos'
  const mez = (a, b, t) => a + (b - a) * t, sua = (p) => p * p * (3 - 2 * p), tra = (t, a, b) => lim((t - a) / (b - a)), rad = (g) => g * PI / 180
  const AN = 1080, AL = 2337, BARRA = 1548, FOCO = [505, 225, 560], TEL = [891, 1262], PIE = [893, 1552]
  const suena = (que, mas = {}) => dispatchEvent(new CustomEvent('picos', { detail: { que, ...mas } }))  // de aquí se cuelga el sonido

  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: (devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance' })  // cada orilla ya se suaviza sola: el suavizado doble nomás hace falta en pantallas de antes
  if (!gl) { $('#sin').hidden = false; return }
  lienzo.addEventListener('webglcontextlost', (e) => e.preventDefault())
  lienzo.addEventListener('webglcontextrestored', () => location.reload())

  // ── lo que se pinta ──
  const COMUN = `#version 300 es
  precision highp float; precision highp sampler2D; precision highp sampler2DArray;
  uniform vec2 uR; uniform vec3 uV; `
  const PANT = `uniform float uZ; uniform vec2 uD; vec4 pan(vec2 p) { return vec4((p - uD) / uR * vec2(2, -2) + vec2(-1, 1), uZ, 1); } `
  const prog = (v, f) => {
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, PANT + v], [gl.FRAGMENT_SHADER, f]]) {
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
  const PUNTOS = `float puntos(vec2 w, float l) { float t = .5 + .25 * (cos(6.2832 * (w.x + w.y) * .7071 / 11.8) + cos(6.2832 * (w.y - w.x) * .7071 / 11.8)); return smoothstep(-.10, .10, (1. - l) * .84 - t); } `
  // un pedazo de la foto. uE: cuánto se enoja la pared; uS: lo de abajo se oscurece para leer; uQ: se callan y nomás se ve la hoja
  const FOTO = prog(`uniform vec4 uC; uniform vec2 uX; out vec2 uv, q; void main() { uv = vec2(gl_VertexID & 1, gl_VertexID >> 1); q = uC.xy + uv * uC.zw; uv.x = uX.x + uv.x * uX.y; gl_Position = pan(q * uV.z + uV.xy); }`,
    `in vec2 uv, q; uniform sampler2DArray tA; uniform sampler2D tB; uniform float uF, uE, uS; uniform vec4 uQ; out vec4 o;
    void main() {
      vec3 c = uF < 0. ? texture(tB, uv).rgb : texture(tA, vec3(uv, uF)).rgb;
      c *= mix(vec3(1), vec3(1.04, .70, .64), uE * smoothstep(1700., 300., q.y) * (1. - .45 * smoothstep(1010., 1100., abs(q.x - 540.))));
      c *= 1. - .30 * uS * smoothstep(1180., 1640., q.y);
      c *= mix(vec3(1), vec3(.56, .46, .58), uQ.w * smoothstep(uQ.z * .45, uQ.z * 1.5, length(q - uQ.xy)));
      o = vec4(c, 1); }`)
  // una luz chiquita sobre lo que tiene cerca: la flama, el celular o la canica. uL.a es cuánto apaga lo de abajo
  const LUZ = prog(`uniform vec4 uC; out vec2 p; void main() { p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = pan((uC.xy + p * uC.zw) * uV.z + uV.xy); }`,
    `in vec2 p; uniform vec4 uL; out vec4 o; void main() { float r = dot(p, p), k = exp(-r * 4.2) * smoothstep(1., .7, r); o = vec4(uL.rgb * k, 1. - uL.a * k); }`)
  const SOMB = prog(`layout(location=0) in vec3 p; out float s; void main() { s = p.z; gl_Position = pan(p.xy); }`, `in float s; uniform vec3 uL; out vec4 o; void main() { o = vec4(exp2(uL * s), 1); }`)
  const NUCLEO = prog(`layout(location=0) in vec3 p; void main() { gl_Position = vec4(pan(p.xy).xy, p.z, 1); }`, `out vec4 o; void main() { o = vec4(0); }`)
  const CAJA = prog(`layout(location=0) in vec2 p; layout(location=1) in vec2 auv; layout(location=2) in vec2 ad; layout(location=3) in vec4 ab; layout(location=4) in float at; layout(location=5) in vec2 al;
    out vec2 uv, d, q, l; out vec4 b; out float t; void main() { uv = auv; d = ad; b = ab; t = at; q = p; l = al; gl_Position = pan(p); }`,
    PUNTOS + `in vec2 uv, d, q, l; in vec4 b; in float t; uniform sampler2D tF, tB, tG, tV; uniform vec3 uC, uCs, uCl, uB, uBs, uT1, uT2, uN; uniform vec4 uVi, uT3; uniform float uP1, uP2, uO, uAA, uG, uH; out vec4 o;
    void main() {
      vec2 w = (q - uV.xy) / uG;
      vec3 g = texture(tG, w / 512.).rgb, v = texture(tV, l / 430. + uVi.xy).rgb;  // v: dobleces, dedos y despintado, pegados a la cartulina
      if (b.y > 1.5) {  // el diurex, ya amarillo
        float z = d.y - 3.4 * abs(fract(l.y * .19) * 2. - 1.), a = smoothstep(0., uAA * 2.5, d.x) * smoothstep(0., uAA * 2.5, z), r = v.r + .10 * sin(l.x * .23 + l.y * .11);
        vec3 c = mix(vec3(.80, .58, .26), vec3(.97, .86, .58), smoothstep(.32, .70, r)) * mix(.80, 1.05, smoothstep(.4, .9, b.x)) + .30 * smoothstep(.60, .74, r);
        float k = (.50 + .34 * smoothstep(.58, .72, r) + .18 * smoothstep(7., 1., min(d.x, z))) * a;
        o = vec4(c * uN * k, k); return;
      }
      float m = min(d.x, d.y - (uH > 1.5 ? b.z * 7.5 * abs(fract(l.x * .0348 + .5) * 2. - 1.) : 0.));
      if (m < 3.4 + uAA * 1.5) m -= 3.4 * uVi.w * smoothstep(.50, .95, textureLod(tV, l / 190. + uVi.yx, log2(3.6 * uAA)).b);  // la orilla, tantito mordida
      float a = smoothstep(-uO - uAA, -uO + uAA, m);
      if (a < .004) discard;
      bool f = b.y < .5;
      vec3 c = f ? uC : uB, s = f ? uCs : uBs, h = f ? uCl : vec3(1., .982, .93);
      if (uH > .5) {  // hoja de cuaderno: rayas azules y su margen rojo
        float y = fract((uv.y - .168) * 11.2), x = abs(uv.x - .215);
        c = mix(c, vec3(.50, .70, .82), smoothstep(.07, .03, abs(y - .5)) * .75 * step(.18, uv.y));
        c = mix(c, vec3(.90, .42, .42), smoothstep(.0045, .0015, x) * .85);
      }
      float luz = b.x + (t - .5) * .16 + (v.r - .5) * .62 * uVi.z, k = luz + (g.b - .5) * .09;
      vec3 x = mix(s, c, smoothstep(.34, .62, k));
      x = mix(x, h, .62 * smoothstep(.80, 1.02, k));
      x *= mix(vec3(1), s / c * .92 + .04, puntos(w, smoothstep(.44, .78, luz)) * (f && uH < .5 ? .46 : .26));
      if (f && uH < .5) x = mix(x, mix(x, vec3(1., .97, .86), .62), v.b * uVi.z * .8);  // lo tallado se despinta
      // el doblez: ahí se le cae lo fosforescente
      if (f) { float z = smoothstep(2.1, .5, abs(b.z - .4)) * b.w; x = mix(x, vec3(1., .97, .86), z * (.30 + .55 * smoothstep(.40, .62, g.b))); x *= 1. - .16 * b.w * smoothstep(13., 1., b.z) * step(1.2, b.z); }
      x *= mix(vec3(1), vec3(.50, .36, .46), v.g * uVi.z * (uH > .5 || !f ? .34 : .50));  // los dedos llenos de plumón
      if (uv.x > -1. && all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1)))) {
        vec3 i = f ? texture(tF, uv).rgb : texture(tB, uv).rgb;
        x = mix(x, vec3(.42, .36, .44), i.b * .55 * (1. - uT3.a));
        float e = i.r * smoothstep(0., .03, (f ? uP1 : uP2) * 1.03 - min(1., i.g / max(i.r, .04)));  // en la orilla de la letra el color viene a medias: la hora hay que despejarla
        x = mix(x, f ? mix(uT1, uT3.rgb, uT3.a * step(.5, i.b / max(i.r, .04))) : uT2, e * (.955 + .09 * (g.g - .5)) * (1. - .30 * v.b * uVi.z));
      }
      x = mix(vec3(.985, .945, .855) * mix(.72, 1.02, smoothstep(.30, .80, luz)), x, smoothstep(-uAA, uAA, m));
      x *= (1. + .44 * (g.r - .5)) * (1. + .09 * (g.g - .5));
      o = vec4(x * uN * a, a); }`)
  // la foto de una caja que no está cambiando: nomás se mece
  const RETRATO = prog(`uniform vec4 uC, uM, uT, uS; out vec2 uv; void main() { vec2 a = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = uC.xy + a * uC.zw - uM.xy; uv = vec2(a.x, 1. - a.y) * uS.xy + uS.zw; gl_Position = pan(uM.zw + p.x * uT.xy + p.y * uT.zw); }`,
    `in vec2 uv; uniform sampler2D tF; uniform vec3 uN; out vec4 o; void main() { vec4 c = texture(tF, uv); o = vec4(c.rgb * uN, c.a); }`)
  // la canica: de vidrio, con su remolino adentro
  const PUNTO = prog(`uniform vec4 uC; out vec2 p; void main() { p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = pan(uC.xy + p * uC.zw); }`,
    `in vec2 p; uniform vec3 uL; uniform float uAA; out vec4 o; void main() {
      vec2 q = p * 1.25; float r = length(q), a = smoothstep(1.25, 1.25 - uAA * 1.6, r);
      vec3 n = vec3(q, sqrt(max(0., 1. - r * r))), c = mix(vec3(.05, .19, .70), vec3(.12, .39, 1.), smoothstep(-.2, .8, dot(n, normalize(vec3(-.4, -.7, .7)))));
      float an = atan(q.y, q.x) + uL.y, re = sin(an * 2. + r * 4.6 + sin(an + uL.y) * .9);
      c = mix(c, vec3(.50, .78, 1.), smoothstep(.35, .95, re) * (1. - r * .9) * uL.x * .72);
      c += vec3(.20, .45, .95) * smoothstep(.55, 1., r) * max(0., dot(n.xy, vec2(.5, .8))) * uL.x * .7;  // la luz que pasa por el vidrio y sale abajo
      c += vec3(.80, .90, 1.) * smoothstep(.90, .985, dot(n, normalize(vec3(-.45, -.62, .75)))) * uL.x;
      c = mix(vec3(.985, .945, .855), c, smoothstep(1., 1. - uAA * 1.4, r)); o = vec4(c * a, a) * uL.z; }`)
  const bufer = (F, at, paso) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, F.byteLength, gl.DYNAMIC_DRAW); let o = 0; at.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, paso * 4, o * 4); o += n }); return { v, b, F } }
  const cuad = gl.createVertexArray(), vC = bufer(new Float32Array(13 * 12000), [2, 2, 2, 4, 1, 2], 13), vS = bufer(new Float32Array(3 * 3000), [3], 3), vN = bufer(new Float32Array(3 * 3000), [3], 3)
  const sube = (B, n) => { gl.bindVertexArray(B.v); gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.F, 0, n) }

  const textura = (im, { repite = false, fina = false, pre = false } = {}) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    if (fina) gl.generateMipmap(gl.TEXTURE_2D)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, fina ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, repite ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, repite ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }

  // ── la pantalla ──
  const V = { w: 0, h: 0, k: 1, x: 0, y: 0, dpr: 1, alas: false, abajo: 0 }
  let fino = Math.min(2.5, devicePixelRatio || 1)
  const mide = () => {
    V.w = innerWidth; V.h = innerHeight
    const justo = Math.max(V.w / AN, V.h / AL), ancho = V.h / (AL * 0.87)
    if (justo <= ancho || V.w < 600) { V.k = justo * 1.018; V.alas = false } else { V.k = Math.max(ancho, V.w / 5270); V.alas = true }
    V.x = (V.w - AN * V.k) / 2; V.dpr = fino; V.abajo = parseFloat(getComputedStyle($('#todo')).paddingBottom) || 0
    lienzo.width = Math.round(V.w * V.dpr); lienzo.height = Math.round(V.h * V.dpr)
  }
  mide()

  // ── cargar ──
  const M = await (await fetch('g/medidas.json')).json()
  const baja = async (f, an) => { const r = await fetch('g/' + f); if (!r.ok) throw new Error(f); const q = await r.blob(); return an ? createImageBitmap(q, { resizeWidth: an, resizeQuality: 'high' }).catch(() => createImageBitmap(q)) : createImageBitmap(q) }  // hay navegadores que no saben achicar
  const chico = Math.min(1, Math.max(0.62, V.k * V.dpr))
  const pila = async (pre, r) => {
    const W = Math.round(r.w * chico), t = gl.createTexture(), ims = await Promise.all(r.n.map((n) => baja(`${pre}-${n}.webp`, chico < 1 ? W : 0)))
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGB8, ims[0].width, ims[0].height, ims.length)
    ims.forEach((im, i) => { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, im.width, im.height, 1, gl.RGB, gl.UNSIGNED_BYTE, im); im.close() })
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v)
    return { t, r: [r.x, r.y, r.w, r.h], n: Object.fromEntries(r.n.map((n, i) => [n, i])) }
  }
  const T = {}
  ;[T.base, T.grano, T.vida] = await Promise.all([baja('base.webp').then((i) => textura(i)), baja('grano.webp').then((i) => textura(i, { repite: true })), baja('vida.webp').then((i) => { const t = textura(i, { fina: true }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return t })])
  const [SE, TE, GA] = await Promise.all([pila('s', M.s), pila('t', M.t), pila('g', M.g)]), CARAS = {}
  let CARA = 0.9
  await Promise.all(M.caras.map(async (n) => { const i = await baja(`cara-${n}.webp`); CARA = i.height / i.width; CARAS[n] = textura(i, { fina: true }) }))
  T.noche = T.base
  const noches = baja('noche.webp').then((i) => { T.noche = textura(i) })  // la tienda apagada, para el final: que llegue cuando pueda
  const alas = async () => {
    if (!V.alas || T.izq) return
    T.izq = T.der = T.nizq = T.nder = T.base
    const [a, b] = await Promise.all([baja('izq.webp'), baja('der.webp')]); T.izq = T.nizq = textura(a); T.der = T.nder = textura(b)
    Promise.all([baja('noche-izq.webp'), baja('noche-der.webp')]).then(([a, b]) => { T.nizq = textura(a); T.nder = textura(b) })
  }
  await alas()
  if (quieto || PASOS) await noches

  // ── los siete mensajes ──
  const TINTA = [0.13, 0.035, 0.13], AZUL = [0.085, 0.31, 0.98], PLUMA = [0.16, 0.24, 0.62]
  const COLOR = {  // base, sombra, luz: fosforescentes, pero alumbrados por el foco de la tienda
    rosa: [[1.0, 0.315, 0.545], [0.74, 0.13, 0.38], [1.0, 0.56, 0.68]], amarillo: [[0.985, 0.915, 0.13], [0.80, 0.62, 0.02], [1.0, 0.985, 0.55]],
    naranja: [[1.0, 0.475, 0.10], [0.78, 0.24, 0.03], [1.0, 0.68, 0.32]], verde: [[0.655, 0.885, 0.17], [0.36, 0.60, 0.07], [0.83, 0.97, 0.48]],
    papel: [[0.985, 0.945, 0.86], [0.80, 0.68, 0.60], [1.0, 0.985, 0.94]], rojo: [[0.90, 0.19, 0.13], [0.62, 0.08, 0.09], [1.0, 0.42, 0.32]], tinta: [[0.175, 0.062, 0.160], [0.115, 0.035, 0.110], [0.30, 0.14, 0.27]], ambar: [[0.965, 0.715, 0.17], [0.75, 0.43, 0.05], [1.0, 0.87, 0.44]],
  }
  const res = () => Math.min(2, V.k * V.dpr * 1.02)
  const nivel = (t, w, h, n, abre, alto, seco = 0) => ({ t, w, h, n, abre, alto, seco })
  const GUION = [
    { id: 'hola', color: 'rosa', nv: [nivel('¿hola?', 400, 205, 10, 0, 100), nivel('¿HOLA?', 452, 226, 13, 6, 118), nivel('¿HOOOLA?', 548, 236, 17, 12, 136, 0.1), nivel('¿HOOOOOOLA?', 632, 240, 21, 21, 146, 0.25)], tu: '¡Hola!', soma: '¡Hola!' },
    { id: 'info', color: 'verde', nv: [nivel('info', 300, 176, 9, 0, 96), nivel('INFO', 356, 196, 13, 7, 122), nivel('INFOOOO', 470, 204, 18, 18, 138, 0.2)], tu: '¿De qué?', soma: ['Aquí está', 'todo'] },
    { id: 'abiertos', color: 'naranja', nv: [nivel('¿siguen abiertos?', 520, 172, 12, 0, 74), nivel('¿SIGUEN ABIERTOS?', 548, 178, 15, 8, 84), nivel('¿SÍ O NO?', 470, 206, 18, 18, 124, 0.15)], tu: 'Ya casi no', soma: ['Mañana', 'a las 8'] },
    { id: 'nina', hoja: true, nv: [nivel([{ t: '¿tiene', alto: 58 }, { t: 'cartulina?', alto: 58 }, { t: 'es para mañana', alto: 34 }], 458, 290, 0, 0, 58)], tu: 'Sí, ven', soma: 'Te aparto una', dice: '¿tiene cartulina?' },
    { id: 'oiga', color: 'rosa', nv: [nivel('oiga', 320, 176, 9, 0, 88), nivel('¡OIGA!', 380, 196, 13, 7, 110), nivel('¡OIGAAAA!', 462, 204, 18, 18, 124, 0.25)], tu: 'Mande', soma: 'Dígame' },
    { id: 'fia', color: 'amarillo', nv: [nivel('¿me fía?', 380, 180, 10, 0, 86), nivel('¿ME FÍA?', 404, 190, 13, 7, 98), nivel('¡ÁNDELEEE!', 470, 196, 18, 18, 112, 0.2)], tu: 'Mañana sí', soma: 'Mañana sí' },
    { id: 'ubicacion', color: 'verde', nv: [nivel('¿ubicación?', 430, 180, 11, 0, 82), nivel('¿UBICACIÓN?', 462, 188, 15, 8, 92), nivel([{ t: '¡YA ESTOY', alto: 74 }, { t: 'AFUERA!', alto: 74 }], 440, 226, 18, 18, 74, 0.2)], tu: '¿Afuera?', soma: 'Va el mapa' },
  ]
  const LUGAR = {  // centro, giro y tamaño de cada uno
    alto: { hola: [706, 506, -5], info: [262, 170, -6], abiertos: [766, 200, 4], nina: [238, 500, 4], oiga: [800, 786, 5], fia: [226, 1012, -4, 0.92], ubicacion: [606, 1006, -3, 0.92] },
    ancho: { hola: [560, 486, -5], info: [-170, 250, -6], abiertos: [1236, 232, 4], nina: [-150, 640, 4], oiga: [1268, 640, 6], fia: [232, 1012, -4], ubicacion: [1284, 1010, -4] },
  }
  // en laptop se reparten por toda la pared; en celular y en tableta parada, uno encima de otro
  const abierto = () => (V.w / 2 / V.k - 320) / 740, cual = () => (V.alas && abierto() > 0.72 ? 'ancho' : 'alto')
  const lugar = (id) => { const q = LUGAR[cual()][id]; return q && cual() === 'ancho' ? [540 + (q[0] - 540) * lim(abierto(), 0.72, 1.08), ...q.slice(1)] : q }
  const haz = (id) => {
    const g = GUION.find((x) => x.id === id), s = 3 + GUION.indexOf(g) * 5
    if (g.nv[0].tex) return g  // ya está horneado
    g.nv.forEach((n, i) => {
      n.K = g.hoja ? hoja({ w: n.w, h: n.h, semilla: s }) : corta({ w: n.w, h: n.h, n: n.n, semilla: s + i })
      n.tex = textura(hornea(Array.isArray(n.t) ? n.t : [n.t], n.K, { alto: n.alto, res: res(), semilla: s + i, seco: g.hoja ? 0 : n.seco || 0.04, redonda: g.hoja, entra: !!g.hoja, guias: !g.hoja, baila: g.hoja ? 1.5 : 1, cabe: g.hoja ? 0.74 : 0.84, margen: g.hoja ? 104 : 0 }).c)
    })
    return g
  }
  const respuesta = (t, K, { soma = false, semilla = 1, alto = 0.48 } = {}) => {
    const L = Array.isArray(t) ? t : [t], p = soma ? K.h * (L.length > 1 ? 0.052 : 0.062) : 0, r = hornea(L, K, { alto: K.h * (L.length > 1 ? 0.33 : alto), res: res(), semilla, cabe: 0.84, baila: soma ? 0.5 : 0.9, entra: true, guias: false, punto: p })
    return { tex: textura(r.c), fin: r.fin, punto: p }
  }

  // ── quién anda en escena ──
  const cajas = []  // en orden: la última tapa a las demás
  const avisos = []  // las notificaciones del celular: una por cada mensaje sin contestar
  const S = { ahora: 0, cuando: 0, susto: -9, modo: 'va' }
  const E = { t: 0, modo: 'nada', siguiente: 0, toca: 0, cuenta: 0, contestados: 0, enojo: 0, panel: 0, calla: 0, bola: null, golpe: -9, noche: 0, papel: null, aprieta: null }
  let agenda = []
  const en = (s, f) => agenda.push([E.t + s, f])
  const pendientes = () => cajas.filter((c) => c.guion && !c.cerrada && !c.suelta)
  const carga = () => pendientes().reduce((s, c) => s + 1 + 0.55 * c.nivel, 0)

  /** El señor: mientras más trae encima, más se hunde. */
  const cuadroSenor = (t) => {
    if (S.modo === 'va' || S.modo === 'f') return S.modo + [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1][Math.floor(t * 4.5) % 12]
    if (S.mira && t < S.mira[1]) return S.mira[0]
    const L = ['a', 'a', 'b', 'c', 'd'][S.ahora]
    if (t - S.susto < 0.26) return L + 2
    if (E.calla > 0.5 && L === 'd') return t % 3.1 < 0.13 ? 'd2' : 'e1'
    if (L === 'a') return t % 2.3 < 0.13 ? 'a1' : 'a0'
    return L + (t % 2.6 < 1.5 ? 0 : 1)
  }
  /** El gato: dormido todo el argüende, y lo despierta el silencio. */
  const cuadroGato = (t) => { if (GATO.habla && !quieto) return ['h1', null, 'h2', 'h3', null][Math.floor(GATO.letra / 2) % 5] ?? null; const g = E.gato; if (!g || S.ahora < 3) return null; const s = t - g; for (const [a, n] of [[0, null], [0.09, 'g1'], [1.05, 'g2'], [1.9, 'g3'], [3.5, 'g4'], [3.62, 'g1'], [1e9, null]]) if (s < a) return n; return null }

  // ── quién cuenta: el gato ──
  const numero = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete']
  const GATO = new Narrador({ textura, res: Math.min(2.2, V.k * V.dpr * 1.15), suena, quieto })
  let dicho = ''
  const di = (t, mas) => { GATO.di(t, mas); dicho = GATO.texto; voz.textContent = dicho }

  // ── el celular: cada mensaje sale primero en su pantalla ──
  const inclina = () => { const z = E.t - (E.suena ?? -9); return z < 0.5 && z >= 0 && !quieto && !E.noche ? 1 + Math.floor(z * 15) % 2 : 0 }
  const enTel = (x, y) => { const f = inclina(), [g, s] = [[0, 0], [-7, 29], [6, 18]][f], c = Math.cos(rad(g)), n = Math.sin(rad(g)), a = x - PIE[0], b = y - PIE[1]; return [PIE[0] + a * c - b * n, PIE[1] + a * n + b * c - s, rad(g)] }
  const cuenta = new Caja({ id: 'cuenta', color: 'rojo', orilla: 6, semilla: 2, g: 0.13, niveles: [{ K: corta({ w: 128, h: 118, n: 9, semilla: 4, largo: 0, cuadra: 2.2 }), abre: 0, tex: null }], tinta: [1, 0.96, 0.88], vida: 0.5 })
  cuenta.esc.p = cuenta.esc.a = 0
  const cuentan = () => {
    const n = avisos.filter((a) => !a.va).length
    if (n === E.cuenta) return
    E.cuenta = n
    if (n > 0) { const v = cuenta.tF; cuenta.tF = textura(hornea([String(n)], cuenta.K, { alto: 80, res: res() * 1.2, semilla: n, guias: false, cabe: 0.74, punta: 19 }).c); if (v) gl.deleteTexture(v) }
    cuenta.esc.a = n > 0 ? 1 : 0; cuenta.esc.v += n > 0 ? 8 : 0; cuenta.giro.v += 4
  }
  const avisa = (id, mas = {}) => {
    const g = haz(id)
    if (!g.aviso) { const d = g.dice || g.nv[0].t, K = corta({ w: 184, h: 35, n: 10, semilla: 20 + GUION.indexOf(g), largo: 0, cuadra: 5 }); g.aviso = { K, abre: 0, tex: textura(hornea([d], K, { alto: 23, res: res() * 1.5, semilla: 4, cabe: d.length > 14 ? 0.75 : 0.80, sube: /[¿gjpqy]/.test(d) ? 2.6 : 0, entra: true, guias: false, baila: 0.7, redonda: g.hoja, punta: 15 }).c, { fina: true }) } }
    const a = new Caja({ id: 'aviso', de: id, color: g.hoja ? 'papel' : g.color, orilla: 2.6, niveles: [g.aviso], semilla: 2, tinta: g.hoja ? PLUMA : TINTA, aire: 0, vida: 0.3 })
    a.esc.p = 0.2; a.esc.v = 9; a.yy = { p: 1214, v: 0, a: 1238 }; avisos.unshift(a)
    E.suena = E.t; suena('vibra', { n: avisos.length }); cuentan()
    E.camino++; en(0.40, () => { E.camino--; salta(id, mas) })
  }
  const quitaAviso = (id) => { const a = avisos.find((q) => q.de === id && !q.va); if (a) { a.va = true; a.esc.a = 0; a.giro.v += 7; cuentan() } }

  /** Del celular brinca a la pared, dando vueltas. */
  const salta = (id, { ya = false, donde = null } = {}) => {
    const g = haz(id), [x, y, gi, e = 1] = donde || lugar(id), s = GUION.indexOf(g)
    const c = new Caja({ id, g: rad(gi), x, y, color: g.hoja ? 'papel' : g.color, niveles: g.nv, semilla: 3 + s, guion: g, hoja: g.hoja ? 1 : 0, tinta: g.hoja ? PLUMA : TINTA, cinta: g.hoja || id === 'abiertos' ? 2 : 1 })
    c.esc.a = c.esc.p = e; c.de = [TEL[0], 1238]; c.a = [x, y]; c.pega = 0; c.llega = 0.34; c.nace = E.t; c.espera = E.siguiente < 2 ? 1.75 : 2.0 + 0.2 * (s % 3)
    ;[c.x, c.y] = c.de
    if (ya && !g.hoja) c.pon(g.nv.length - 1, 99)
    cajas.push(c); S.susto = E.t + 0.30; suena('brinca', { id })
    if (S.modo === 'va') S.modo = 'a'
    return c
  }
  const ORDEN = GUION.map((g) => g.id)
  const llega = () => {
    avisa(ORDEN[E.siguiente++])
    if (E.siguiente === 1) en(0.55, () => di('*Pero* te escribieron.', { cara: 'lado' }))
    else if (E.contestados && !E.colmo) en(0.5, () => E.modo === 'llegan' && !E.colmo && di(E.otros++ ? 'Y otro.' : 'Y llegó otro.', { cara: 'lado' }))
  }
  const contesta = (c, quien) => {
    if (c.cerrada || !c.guion || c.pega < 1) return
    const g = c.guion, soma = quien === 'soma'
    quitaAviso(c.id)
    if (c.hoja) {  // a la niña no se le dobla nada: se le pega la respuesta encima
      c.cerrada = true; c.gacha = 0
      const K = corta({ w: 400, h: 150, n: 11, semilla: 6, largo: 0 }), r = respuesta(soma ? g.soma : g.tu, K, { soma, semilla: 5, alto: 0.5 })
      const q = new Caja({ id: 'para-nina', color: soma ? 'amarillo' : 'papel', niveles: [{ K, abre: 0, tex: r.tex }], g: -0.10, semilla: 9, tinta: soma ? AZUL : TINTA, cinta: 1 })
      q.x = c.x + 34; q.y = c.y + 96; q.esc.p = 1.5; q.punto = r.punto; q.fin = r.fin; q.prog = 0; q.luego(0.05, () => { q.escribeF = { t: q.t, d: 0.35 } }); q.luego(0.45, () => { q.lista = true; if (soma) q.pt = { p: 0, v: 14, a: 1 } })
      cajas.push(q); E.respNina = q
    } else {
      const r = respuesta(soma ? g.soma : g.tu, c.K, { soma, semilla: c.semilla })
      c.punto = r.punto; c.fin = r.fin; c.gacha = 0
      c.contesta(r.tex, { rapido: soma ? 1.35 : 1, color: soma ? AZUL : TINTA })
      if (!soma) c.luego(c.listaEn + 0.75, () => { c.cae(); suena('cae') })
    }
    suena('dobla', { n: c.K.n, quien, hoja: !!c.hoja })
    if (!soma) { E.contestados++; if (!E.colmo) di('Uno menos.'); E.toca = Math.min(E.toca, E.t + 0.75) }
  }

  // si lo tocas, te contesta
  const molesta = () => {
    if (GATO.sigue || (GATO.sale === 1 && GATO.t < GATO.t1)) return
    const [t, cara] = [['Estoy dormido.', 'duerme'], ['Que estoy dormido.', 'duerme'], ['Yo no fui.', 'ojo']][E.molesto++ % 3]
    di(t, { cara }); if (E.modo === 'noche') { const n = E.molesto; en(3.0, () => E.molesto === n && di('Pero _sí contestamos._', { fija: true })) }
  }

  // ── silencio, y el papelito ──
  const P = {}
  const calla = () => {
    E.modo = 'silencio'; E.ts = E.t; E.gato = E.t + 0.45; S.mira = ['d1', E.t + 2.3]
    for (const c of cajas) { c.tiembla = 0; c.gacha = 0.36; c.aire = 0.1 }
    suena('silencio'); en(1.1, suelta)
  }
  const escPapel = () => Math.min((V.w - 38) / 458, 0.86, V.h * (V.alas && V.w > V.h ? 0.255 : 0.30) / 290)
  const sitio = () => {  // dónde va el papelito: doblado, arriba del mostrador; abierto, para leerlo
    const e = escPapel(), y2 = V.h - V.abajo - 290 * e / 2 - 46 * e, e0 = Math.max(0.36, Math.min(0.56, 1.36 * V.k))
    return { e, x: V.w / 2, y2, y1: Math.min(y2, mez(1560 * V.k, y2, 0.45)), e0, x0: V.x + 716 * V.k, y0: 1636 * V.k - 72 * e0 + E.vy }
  }
  const suelta = () => {
    const c = cajas.find((q) => q.id === 'nina'), g = haz('nina'), q = sitio(), [x, y] = c ? [c.x, c.y] : lugar('nina')
    if (!P.tex || P.texE !== q.e) { const [a, b] = Papelito.textos(g.nv[0].K, Math.min(3, V.dpr * q.e * 1.05)); P.tex = [textura(a), textura(b)]; P.texE = q.e }
    const n = E.papel = new Papelito({ tF: g.nv[0].tex, tB: P.tex[1], tinta: PLUMA, tintaB: PLUMA })
    n.x = V.x + x * V.k; n.y = (c ? y : y) * V.k + E.vy; n.esc.p = n.esc.a = V.k; n.giro.p = c ? c.giro.p : 0.07
    n.px = { p: n.x, v: 0, a: q.x0 }; n.py = { p: n.y, v: 0, a: q.y0 }
    n.vuelo = { t: E.t, d: 2.3, de: [n.x, n.y, V.k, n.giro.p], a: [q.x0, q.y0, q.e0, -0.05] }
    if (c) cajas.splice(cajas.indexOf(c), 1)
    if (c && c.b) { c.b.remove(); c.b = null }
    if (E.respNina) { E.respNina.cae(); E.respNina = null }
    suena('hoja')
  }
  const aterriza = () => {
    const n = E.papel
    n.vuelo = null; n.esc.v -= 1.4; E.modo = 'papel'; suena('posa'); en(0.25, () => E.modo === 'papel' && n.B.a > 1 && di('Ábrelo.', { cara: 'abajo' }))
    S.mira = null; E.solo = E.t + 3.6
  }
  const abre = () => {
    const n = E.papel
    if (E.modo !== 'papel' || !n) return
    const q = sitio()
    if (n.B.a > 1) { n.B.a = 0; n.px.a = q.x; n.py.a = q.y1; n.esc.a = q.e; n.esc.v += 0.5; GATO.calla(); n.giro.a = 0.03; E.solo = E.t + 1.5; suena('desdobla', { n: 1 }) }
    else if (n.A.a > 1 && n.B.p < 1.2) { n.A.a = 0; n.py.a = q.y2; n.giro.a = -0.012; E.modo = 'pregunta'; E.tp = E.t; suena('desdobla', { n: 2 }); botonesPapel() }
  }
  const EN_HOJA = { no: [-0.285, 0.395], si: [0.155, 0.405] }
  const botonesPapel = () => {
    const e = escPapel(), mas = { res: Math.min(3, V.dpr * e * 1.35), semilla: 5, baila: 0.7, entra: true, guias: false }
    const pon = (id, w, h, n, t, alto, o) => {
      const K = corta({ w, h, n, semilla: o.s, largo: o.largo || 0 }), c = new Caja({ id, ui: true, pantalla: true, color: o.color, orilla: 2.7, niveles: [{ K, abre: o.abre || 0, tex: textura(hornea([t], K, { ...mas, alto, cabe: 0.84 }).c) }], g: o.g, semilla: o.s, tinta: TINTA, vida: 0.7, cinta: 0 })
      c.pon(0, 0); c.ta.fill(PI); c.esc.p = c.esc.a = 0; c.luego(o.en, () => { c.esc.a = 1; c.esc.v = 8; suena('asoma', { id }) }); if (o.abre) c.luego(o.en + 0.22, () => { const r = Letra.azar(4); for (let i = 0; i < K.n; i++) { c.ta[i] = 0; c.us[i] = 1; c.td[i] = c.t + 0.018 * ((i * 5) % K.n) + r() * 0.02 } suena('pico', { n: 2, id }); c.luego(0.5, () => { c.olaA = 1 }) })
      P[id] = c; cajas.push(c)
    }
    pon('no', 98, 60, 8, 'No', 30, { s: 5, color: 'amarillo', g: 0.05, en: 0.34 })
    pon('si', 190, 66, 16, 'Sí, me pasa', 31, { s: 11, color: 'rosa', largo: 0.64, abre: 16, g: -0.035, en: 0.46 })
  }
  const guarda = (despues) => {  // se vuelve a doblar y regresa a la pared
    const n = E.papel, [x, y, g] = lugar('nina')
    n.A.a = PI; en(0.13, () => { n.B.a = PI }); suena('dobla', { n: 2, hoja: true, quien: 'papel' })
    en(0.42, () => {
      n.vuelo = { t: E.t, d: 0.66, de: [n.x, n.y, n.esc.p, n.giro.p], a: [V.x + x * V.k, y * V.k, V.k, rad(g)], regresa: true }; suena('brinca', { id: 'nina' })
      en(0.20, () => { n.tF = haz('nina').nv[0].tex; n.B.a = 0 }); en(0.30, () => { n.A.a = 0 })
      en(0.66, () => {
        const w = haz('nina'), c = new Caja({ id: 'nina', g: rad(g), x, y, color: 'papel', niveles: w.nv, semilla: 3 + GUION.indexOf(w), guion: w, hoja: 1, tinta: PLUMA, cinta: 2 })
        c.pega = 1; c.esc.v -= 4; cajas.unshift(c); E.papel = null; suena('pega', { id: 'nina' }); despues && despues(c)
      })
    })
  }
  const elige = (si) => {
    if (E.modo !== 'pregunta') return
    E.modo = 'resuelve'; E.tr = E.t; E.callaA = 0; GATO.calla()
    const c = P[si ? 'si' : 'no'], otro = P[si ? 'no' : 'si'], e = escPapel() * 1.28
    suena(si ? 'si' : 'no'); otro.esc.a = 0; otro.giro.v += 9; otro.va = true; otro.olaA = 0
    for (const q of cajas) if (q.guion) { q.gacha = 0.12; q.aire = 0.5 }
    if (si) {
      c.olaA = 0; c.ola = 0; c.esc.a = 0.94
      c.K.P.map((p, i) => i).sort((a, b) => c.K.P[a].ang - c.K.P[b].ang).forEach((i, j) => { c.ta[i] = -PI + 0.05; c.td[i] = c.t + 0.011 * j }); suena('dobla', { n: 16, quien: 'boton' })
      en(0.36, () => { c.muerta = true; E.aprieta = { t: E.t, x: c.x, y: c.y, r0: 72 * e, r1: Math.max(14, 40 * V.k), azul: 0 }; suena('aprieta') })
      en(0.80, () => { E.aprieta.azul = E.t; suena('azul') })
      en(0.62, () => guarda())
      en(1.12, () => { const a = E.aprieta; E.aprieta = null; echa([(a.x - V.x) / V.k, (a.y - E.vy) / V.k], 0.62, 0) })
      en(1.0, () => di('_Ya no._', { cara: 'lado' }))
    } else {
      c.da = { t: c.t, d: 0.34 }; c.tB = c.tF; c.prog2 = 1; c.esc.v += 4; c.luego(0.36, () => { c.esc.a = 0; c.va = true })
      en(0.40, () => guarda()); en(0.75, () => di('A *él* sí.')); en(1.9, () => echa([...TEL], 0.56, 0.1))
    }
  }

  // ── la canica: primero con la niña, y luego de abajo para arriba, para que él se vaya asomando ──
  const echa = (de, d, espera, ruta, fin) => {
    if (!ruta) ruta = ['nina', ...pendientes().filter((c) => !c.hoja).sort((a, b) => Math.round(b.y / 260) - Math.round(a.y / 260) || a.x - b.x).map((c) => c.id)]
    E.bola = { ruta, i: 0, de, t: E.t + espera, d, x: de[0], y: de[1], r: de[1] > 1500 ? 1 : 0, luz: 0, rueda: 0, n: 0, fin: fin || (() => { E.modo = 'final'; despide() }) }
    if (de[0] === TEL[0]) E.suena = E.t
    suena('canica')
  }
  const bola = (dt) => {
    const b = E.bola
    if (!b || E.t < b.t) return
    const fin = b.i >= b.ruta.length, id = b.ruta[b.i], c = cajas.find((q) => q.id === id && !q.cerrada && !q.suelta), s = fin ? TEL : c ? [c.x, c.y] : lugar(id), a = id === 'nina' ? [s[0] + 110, s[1] + 46] : s
    const p = lim((E.t - b.t) / b.d), d = Math.hypot(a[0] - b.de[0], a[1] - b.de[1])
    b.x = mez(b.de[0], a[0], p); b.y = mez(b.de[1], a[1], p) - Math.sin(PI * p) * (150 + d * 0.28)
    b.r += ((fin && p > 0.8 ? 0 : 1) - b.r) * Math.min(1, dt * 14); b.luz += ((fin ? 0 : 1) - b.luz) * Math.min(1, dt * 6); b.rueda += dt * 9; b.est = p
    if (p < 1 || (!fin && (!c || c.pega < 1))) return
    if (fin) { E.bola = null; E.suena = E.t; suena('guarda'); b.fin(); return }
    contesta(c, 'soma'); E.golpe = E.t; suena('punto', { i: b.n++, de: b.ruta.length })
    if (!E.noche && !c.hoja && c.y > 880 && Math.abs(c.x - 380) < 420) c.luego(c.listaEn + 0.5, () => { c.cae(); suena('cae') })  // los que le tapan la cara
    b.de = [b.x, b.y]; b.i++; b.t = E.t; b.d = Math.max(0.27, 0.46 - b.i * 0.035)
  }

  // ── el final: se acomoda el sombrero, apaga el foco, y los mensajes se siguen contestando solos ──
  const despide = () => {
    S.modo = 'f'; suena('final')
    en(1.9, () => { E.modo = 'noche'; E.noche = 1; E.enojo = 0; suena('apaga') })
    en(2.5, () => di('Cerrado.', { cara: 'duerme' })); en(4.2, () => di('Pero _sí contestamos._', { fija: true }))
    en(5.6, () => {
      const K = corta({ w: 128, h: 50, n: 9, semilla: 6, largo: 0 }), c = new Caja({ id: 'otra', ui: true, pantalla: true, color: 'papel', orilla: 2.4, niveles: [{ K, abre: 0, tex: textura(hornea(['Otra vez'], K, { alto: 24, res: Math.min(3, V.dpr), semilla: 2, baila: 0.7, entra: true, guias: false }).c) }], g: -0.03, semilla: 6, tinta: TINTA, vida: 0.7 })
      c.lugar = () => { c.x = V.x + 500 * V.k; c.y = 1452 * V.k + E.vy }; c.lugar(); c.esc.p = 0; c.esc.v = 8; cajas.push(c)
    })
    en(6.0, sigueSolo)
  }
  const SOLOS = ['fia', 'ubicacion', 'oiga', 'hola', 'info', 'abiertos']
  const sigueSolo = () => {  // el que ya quedó se cae, y llega otro a su lugar
    if (E.modo !== 'noche') return
    const id = SOLOS[E.solos++ % SOLOS.length], ya = cajas.find((c) => c.id === id && !c.suelta)
    if (ya) { ya.cae(); suena('cae') }
    avisa(id)
    en(2.0, () => cajas.some((c) => c.id === id && !c.cerrada && c.pega >= 1) && echa([...TEL], 0.5, 0, [id], () => {}))
    en(4.8, sigueSolo)
  }

  const guion = (dt) => {
    if (E.modo === 'nada') return
    if (agenda.length) { const ya = agenda.filter((a) => a[0] <= E.t); if (ya.length) { agenda = agenda.filter((a) => a[0] > E.t); ya.sort((a, b) => a[0] - b[0]).forEach((a) => a[1]()) } }
    if (E.modo === 'llegan') {
      const v = pendientes()
      if (E.siguiente < ORDEN.length && E.t > E.toca) { llega(); E.toca = E.t + [3.1, 2.3, 1.8, 1.3, 0.5, 0.5, 1.0][E.siguiente - 1] }
      for (const c of v) if (c.pega >= 1 && !c.hoja && E.t - (c.ult || c.nace + 0.4) > c.espera) { c.ult = E.t; c.espera = E.colmo ? 0.34 : 1.9; if (c.crece()) { suena('pico', { n: c.nivel + 1, id: c.id }); c.luego(0.06, () => { c.tiembla = c.nivel >= c.niveles.length - 1 ? 1 : 0 }) } }
      // la que no grita se va despegando
      for (const c of v) if (c.hoja && !c.floja && c.pega >= 1 && E.t - c.nace > 3.4) { c.floja = true; c.px = -c.K.w * 0.44; c.py = -c.K.h * 0.44; c.giro.a = 0.52; suena('despega') }
      if (E.siguiente >= ORDEN.length && E.t > E.toca) {
        const falta = ORDEN.filter((id) => !avisos.some((a) => a.de === id && !a.va) && !cajas.some((c) => c.id === id && !c.suelta && (!c.cerrada || c.hoja)))
        if (!E.colmo) { E.colmo = E.otro = E.t; for (const c of v) { c.ult = E.t; c.espera = 0.1 + 0.5 * (c.semilla * 0.37 % 1) } }
        if (falta.length && E.t > E.otro) { avisa(falta[0], { ya: true }); E.otro = E.t + 0.24; E.colmo = E.t }
        if (!E.dijo && !falta.length) { E.dijo = true; di(`Ya son *${numero[E.cuenta]}*.`, { cara: 'lado' }) }
        if (!falta.length && E.t - E.colmo > 2.5 && v.every((c) => c.pega >= 1 && (c.hoja || c.nivel === c.niveles.length - 1))) calla()
      }
      if (E.siguiente === 1 && !E.contestados && !E.ensena && E.t - E.t1 > 2.4) { E.ensena = true; di('*Tócalo* y contéstale.') }
    }
    if (E.modo === 'papel' && E.solo && E.t > E.solo) { E.solo = 0; abre() }
    if (E.modo === 'pregunta' && !E.duda && E.t - E.tp > 7) { E.duda = true; di('Nadie te está viendo.', { alza: 74 }) }
    bola(dt)
    if (P.son) P.son.esc.a = E.modo === 'pregunta' || (E.modo === 'resuelve' && E.t - E.tr < 1.2) ? 0 : 1
    // el señor sube o baja de a un paso
    const q = carga(), m = q === 0 ? 0 : q < 2.2 ? 1 : q < 4.4 ? 2 : q < 7.4 ? 3 : 4
    if (S.modo === 'a' && m !== S.ahora && E.t - S.cuando > 0.30) { S.ahora += Math.sign(m - S.ahora); S.cuando = E.t }
    E.enojo += ((E.noche ? 0 : lim(q / 10.5) * (E.calla > 0.3 ? 0.35 : 1)) - E.enojo) * Math.min(1, dt * 2.2)
    const callados = E.modo === 'silencio' || E.modo === 'papel' || E.modo === 'pregunta'
    E.calla += ((callados ? 1 : 0) - E.calla) * Math.min(1, dt * (callados ? 7 : 3))
    E.panel += ((E.modo === 'pregunta' ? 1 : 0) - E.panel) * Math.min(1, dt * 4.5)
  }

  // ── cada cuadro ──
  // a la tarjeta nomás se le dice lo que cambió
  const u1 = (l, a) => { if (l && l.a !== a) { l.a = a; gl.uniform1f(l, a) } }
  const u2 = (l, a, b) => { if (l && (l.a !== a || l.b !== b)) { l.a = a; l.b = b; gl.uniform2f(l, a, b) } }
  const u3 = (l, a, b, c) => { if (l && (l.a !== a || l.b !== b || l.c !== c)) { l.a = a; l.b = b; l.c = c; gl.uniform3f(l, a, b, c) } }
  const u4 = (l, a, b, c, d) => { if (l && (l.a !== a || l.b !== b || l.c !== c || l.d !== d)) { l.a = a; l.b = b; l.c = c; l.d = d; gl.uniform4f(l, a, b, c, d) } }
  let puesto = null, Z = 0.99  // Z: qué tan al frente va lo que se está pintando
  const unif = (q, v, z = Z) => { if (puesto !== q) { puesto = q; gl.useProgram(q.p) } u2(q.u.uR, V.w, V.h); u3(q.u.uV, v.x, v.y, v.k); u1(q.u.uZ, z) }
  for (const [q, l] of [[FOTO, { tA: 1, tB: 0 }], [CAJA, { tF: 0, tB: 2, tG: 3, tV: 4 }], [RETRATO, { tF: 0 }]]) { gl.useProgram(q.p); for (const k in l) gl.uniform1i(q.u[k], l[k]) }
  const pega = (i, t, d = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(d, t) }
  const negro = (a, n) => [0.40, 0.22, 0.36].map((x) => n * Math.log2(1 - a * (1 - x)))
  const fuera = { k: 1, x: 0, y: 0 }, BLANCO = [1, 1, 1], NOCHE = [0.62, 0.55, 0.78], VELA = [0.93, 0.87, 0.97]
  const matiz = (c) => { if (c.ui || c.pantalla) return BLANCO; if (c.voz) return E.noche ? VELA : BLANCO; if (E.noche) return NOCHE; const q = c.id === 'nina' ? 0 : sua(E.calla); return [1 - 0.34 * q, 1 - 0.42 * q, 1 - 0.32 * q] }
  const pintaCaja = (c, n, vi, ek, tono = matiz(c)) => {
    const [a, s, l] = COLOR[c.color], [pa, ps] = COLOR.papel, u = CAJA.u, vd = c.vida ?? 1, f = c.semilla * 0.377
    u3(u.uC, ...a); u3(u.uCs, ...s); u3(u.uCl, ...l); u3(u.uB, ...pa); u3(u.uBs, ...ps)
    u3(u.uT1, ...(c.tinta || TINTA)); if (c.otra) u4(u.uT3, ...c.otra, 1); else u4(u.uT3, 0, 0, 0, 0); u3(u.uT2, ...(c.tintaB || TINTA)); u3(u.uN, ...tono)
    u4(u.uVi, f % 1, (f * 1.7) % 1, vd, vd * (c.hoja === 2 ? 0.3 : c.orilla > 4 ? 1 : 0.35))
    u1(u.uP1, c.escribeF ? lim((c.t - c.escribeF.t) / c.escribeF.d) : c.prog ?? 1); u1(u.uP2, c.prog2 ?? 1); u1(u.uO, c.orilla); u1(u.uH, +(c.hoja || 0)); u1(u.uAA, 0.75 / Math.max(0.05, ek * V.dpr)); u1(u.uG, V.k)
    pega(0, c.tF || T.grano); pega(2, c.tB || c.tF || T.grano)
    gl.drawArrays(gl.TRIANGLES, 0, n)
  }
  const foco = (c) => (c.pantalla ? [V.w * 0.42, V.h * 0.42, 620] : FOCO)
  const marco = gl.createFramebuffer(), fotos = new Set()
  let vez = 0
  /** Le toma su foto a una caja, tal como se ve ahorita y del tamaño exacto de la pantalla. */
  const retrata = (c, v) => {
    const vi = c.pantalla ? fuera : v, F = vC.F, d = V.dpr, n = c.triangulos(F, 0, vi, foco(c)), [px, py, g, e] = c.pose()
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (let i = 0; i < n * 13; i += 13) { const x = F[i], y = F[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    x0 = Math.floor(x0 * d) - 1; y0 = Math.floor(y0 * d) - 1
    const W = Math.ceil(x1 * d) + 1 - x0, H = Math.ceil(y1 * d) + 1 - y0
    let f = c.foto
    if (!f) fotos.add(f = c.foto = { de: c, tx: gl.createTexture(), w: 0, h: 0 })
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, f.tx)
    if (W > f.w || H > f.h) {
      f.w = Math.max(f.w, Math.ceil((W + 8) / 32) * 32); f.h = Math.max(f.h, Math.ceil((H + 8) / 32) * 32)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, q)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tx, 0)
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    unif(CAJA, vi); u2(CAJA.u.uR, W / d, H / d); u2(CAJA.u.uD, x0 / d, y0 / d); sube(vC, n * 13); pintaCaja(c, n, vi, vi.k * e, BLANCO); u2(CAJA.u.uD, 0, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, lienzo.width, lienzo.height)
    Object.assign(f, { x: x0 / d, y: y0 / d, W: W / d, H: H / d, sx: W / f.w, sy: H / f.h, cx: vi.x + px * vi.k, cy: vi.y + py * vi.k, g, e, t: E.t, tF: c.tF, tB: c.tB, k: V.k, d, sirve: true })
  }
  /** Antes de pintar: fotos nuevas de lo que ya se aquietó, y de las demás se repite una por cuadro, para que el papel siga respirando. */
  const alDia = (fila, v) => {
    let vieja = null
    vez++
    for (const c of fila) {
      if (c.pinta) continue
      if (c.base) c.llega = c.base
      const f = c.foto; if (f) f.vez = vez
      if (c.esc.p * (c.llega ?? 1) < 0.25 || !c.quieta()) { if (f) f.sirve = false; continue }
      if (!f || !f.sirve || f.tF !== c.tF || f.tB !== c.tB || f.k !== V.k || f.d !== V.dpr || Math.abs(c.pose()[3] / f.e - 1) > 0.25) { retrata(c, v); c.foto.vez = vez } else if (!c.pantalla && c.orilla > 4 && !quieto && E.t - f.t > 0.066 && (!vieja || f.t < vieja.foto.t)) vieja = c
    }
    if (vieja) retrata(vieja, v)
    for (const f of fotos) if (vez - f.vez > 90) { gl.deleteTexture(f.tx); fotos.delete(f); f.de.foto = null }  // la de las que ya se cayeron, o del gato cuando se guarda: si regresa, se toma otra
  }
  const una = (c, v) => {
    const vi = c.pantalla ? fuera : v
    if (c.base) c.llega = c.base
    if (c.esc.p * (c.llega ?? 1) < 0.02) return
    // la sombra, atrás de su caja
    const or = c.orilla / 6.6 * (1 + c.alza), ns = c.sombra(vS.F, 0, vi, -6 * or, 15 * or)
    gl.blendFunc(gl.DST_COLOR, gl.ZERO); unif(SOMB, vi, Z + 0.008); sube(vS, ns * 3); u3(SOMB.u.uL, ...negro(0.20 / (1 + 0.8 * c.alza) * Math.min(1, c.esc.p * (c.pantalla ? 3 : 1)), 4)); gl.drawArrays(gl.TRIANGLES, 0, ns)
    // la caja
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const f = c.foto
    if (f && f.sirve && !V.solo) {
      const [x, y, g, e] = c.pose(), a = g - f.g, s = e / f.e, q = RETRATO.u
      unif(RETRATO, fuera); u4(q.uC, f.x, f.y, f.W, f.H); u4(q.uM, f.cx, f.cy, vi.x + x * vi.k, vi.y + y * vi.k); u4(q.uT, Math.cos(a) * s, Math.sin(a) * s, -Math.sin(a) * s, Math.cos(a) * s); u4(q.uS, f.sx, f.sy, 0, 0); u3(q.uN, ...matiz(c)); pega(0, f.tx); gl.bindVertexArray(cuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    } else {
      const n = c.triangulos(vC.F, 0, vi, foco(c))
      unif(CAJA, vi); sube(vC, n * 13); pintaCaja(c, n, vi, vi.k * c.esc.p * (c.llega ?? 1))
    }
    if (c.pt) { const g = c.giro.p, e = c.esc.p * (c.llega ?? 1), x = c.fin[0] * e, y = c.fin[1] * e; disco(vi.x + (c.x + x * Math.cos(g) - y * Math.sin(g)) * vi.k, vi.y + (c.y + x * Math.sin(g) + y * Math.cos(g)) * vi.k, c.punto * c.pt.p * vi.k * e, 1, 1, 0.45, 0) }
  }
  /** La cara del gato, encima de su estrella. */
  const pintaCara = (n, v) => {
    const d = n.donde(), t = n.caras[n.gestoDe()], q = RETRATO.u, w = d.w * v.k, h = w * CARA, c = Math.cos(d.g), s = Math.sin(d.g)
    unif(RETRATO, fuera); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u4(q.uC, -w / 2, -h / 2, w, h); u4(q.uM, 0, 0, v.x + d.x * v.k, v.y + d.y * v.k); u4(q.uT, c * d.sx, s * d.sx, -s * d.sy, c * d.sy); u4(q.uS, 1, -1, 0, 1); u3(q.uN, ...matiz(n.pico)); pega(0, t); gl.bindVertexArray(cuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  const cara = { nucleo: () => 0, pinta: (v) => pintaCara(GATO, v) }
  const disco = (x, y, r, sx, sy, brillo, rueda, o = 1) => {
    if (r < 0.3) return
    unif(PUNTO, fuera); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(cuad)
    u4(PUNTO.u.uC, x, y, r * sx * 1.25, r * sy * 1.25); u3(PUNTO.u.uL, brillo, rueda, o); u1(PUNTO.u.uAA, 1 / (r * V.dpr)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  const pinta = () => {
    const t = E.t, N = E.noche
    gl.viewport(0, 0, lienzo.width, lienzo.height)
    // la tienda sube un poco cuando sale la pregunta, para que se le siga viendo
    const q = sitio(), arriba = q.y2 - 290 * q.e / 2, alza = Math.max(0, (V.alas ? 1520 : BARRA) * V.k - arriba) * sua(E.panel), tope = AL * V.k - V.h - 8, go = Math.exp(-(t - E.golpe) * 9) * (t >= E.golpe ? 1 : 0) * (quieto ? 0 : 1)
    const v = { k: V.k, x: V.x + go * 3 * Math.sin(t * 90), y: -Math.max(0, Math.min(alza + (V.alas ? 0 : 5), tope)) + go * 4 * Math.cos(t * 77) }
    E.vy = v.y; Z = 0.99; pega(3, T.grano); pega(4, T.vida)
    if (V.solo) { gl.disable(gl.DEPTH_TEST); gl.clearColor(...V.solo, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); for (const c of cajas) una(c, v); if (V.tambien) V.tambien(v); return }  // la hoja de la interfaz: las puras cajas
    // quién va encima de quién, de atrás para adelante
    for (const a of avisos) { const [x, y, g] = enTel(TEL[0], a.yy.p); a.x = x; a.y = y; a.giro.p = a.giro.a = g }
    { const [x, y, g] = enTel(1002, 1092); cuenta.x = x; cuenta.y = y; cuenta.giro.a = 0.13 + g }
    const fila = [...avisos].reverse()
    for (const c of cajas) if (!c.suelta && !c.ui) fila.push(c)
    fila.push(cuenta); for (const c of cajas) if (c.suelta) fila.push(c)
    if (GATO.sale) fila.push(GATO.renglon, GATO.pico, cara)
    if (E.papel) fila.push(E.papel); for (const c of cajas) if (c.ui) fila.push(c)
    const hondo = (i) => 0.97 - i * 0.015
    gl.disable(gl.DEPTH_TEST); alDia(fila, v)
    // primero se apunta qué tapa cada cosa, para no pintar lo que no se va a ver
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.disable(gl.BLEND)
    let j = 0; fila.forEach((c, i) => { j += 3 * c.nucleo(vN.F, j, c.pantalla ? fuera : v, hondo(i)) })
    unif(NUCLEO, v); sube(vN, j); gl.drawArrays(gl.TRIANGLES, 0, j / 3); gl.colorMask(true, true, true, true); gl.depthMask(false)
    unif(FOTO, v); gl.bindVertexArray(cuad)
    const B = E.bola && t >= E.bola.t ? E.bola : null, n = E.papel, hx = n ? (n.x - V.x) / V.k : lugar('nina')[0], hy = n ? (n.y - v.y) / V.k : lugar('nina')[1]
    u1(FOTO.u.uE, E.enojo * 0.9); u1(FOTO.u.uS, E.panel); u4(FOTO.u.uQ, hx, hy, 520, sua(E.calla) * (1 - 0.35 * E.panel))
    const foto = (r, tex, f, x = 0, dx = 1) => { u4(FOTO.u.uC, ...r); u2(FOTO.u.uX, x, dx); u1(FOTO.u.uF, f); if (f < 0) pega(0, tex); else pega(1, tex, gl.TEXTURE_2D_ARRAY); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    pega(1, SE.t, gl.TEXTURE_2D_ARRAY)
    foto([0, 0, AN, AL], N ? T.noche : T.base, -1)
    if (V.alas && T.izq) {
      // de ahí para afuera ya nomás hay oscuro y mostrador: se repite al espejo lo que haga falta
      const A = M.ala, H = M.alaAlto, hasta = V.w / 2 / V.k - AN / 2 + 20
      for (let d = 0, a = 0, b = 0.93; d * A < hasta; d += Math.abs(b - a), [a, b] = [b, b > 0.9 ? 0.72 : 0.93]) { const l = Math.abs(b - a) * A; foto([-(d * A) - l, 0, l, H], N ? T.nizq : T.izq, -1, 1 - b, b - a); foto([AN + d * A, 0, l, H], N ? T.nder : T.der, -1, a, b - a) }
    }
    if (!N) {
      foto(SE.r, SE.t, SE.n[cuadroSenor(quieto ? 0.4 : t)] ?? 0)
      const g = cuadroGato(t); if (g) foto(GA.r, GA.t, GA.n[g])
      foto(TE.r, TE.t, inclina())
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); unif(LUZ, v)
    const luz = (x, y, r, c) => { u4(LUZ.u.uC, x, y, r, r * 1.15); u4(LUZ.u.uL, ...c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const fl = (quieto ? 0.6 : 0.55 + 0.45 * Math.sin(t * 7.3) * Math.sin(t * 11.9 + 1)) * (N ? 1.5 : 1)
    luz(893, 612, N ? 330 : 190, [0.32 * fl, 0.14 * fl, 0.03 * fl, 0])
    if (N) { const z = lim(1 - (t - E.suena) * 1.1); luz(TEL[0], 1290, 420, [0.05 + 0.10 * z, 0.06 + 0.12 * z, 0.12 + 0.20 * z, 0]) }
    if (B) luz(B.x, B.y, N ? 620 : 430, [0.02 * B.luz, 0.10 * B.luz, (N ? 0.44 : 0.34) * B.luz, 0.30 * B.luz])
    fila.forEach((c, i) => { Z = hondo(i) - 0.004; if (c.pinta) c.pinta(v); else una(c, v) })
    Z = hondo(fila.length + 1)
    if (E.aprieta) {
      const a = E.aprieta, z = t - a.t, p = Math.min(5, Math.floor(z / 0.072)), r = mez(a.r0, a.r1, sua(lim(p / 5))), bri = Math.sin(lim((t - a.t - 0.42) / 0.2) * PI) * 5, az = a.azul ? lim((t - a.azul) / 0.2) : 0, an = a.azul ? sua(lim((t - a.azul - 0.2) / 0.12)) : 0
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); unif(CAJA, fuera)
      const m = bolita(vC.F, 0, { x: a.x, y: a.y - bri, r, paso: p, semilla: 7, rosa: 0.62 - p * 0.05 }, 2.7)
      sube(vC, m * 13); pintaCaja({ color: 'rosa', orilla: 2.7, semilla: 3, vida: 1, pantalla: true }, m, fuera, 1)
      if (az) disco(a.x, a.y - bri + an * 5, a.r1 * sua(az) * 1.02, 1 + 0.18 * an, 1 - 0.2 * an, 1, t * 3)
    }
    if (B) { const p = B.est || 0, q = 1 + 0.22 * Math.sin(PI * p), s = p < 0.08 || p > 0.94 ? 0.80 : 1; disco(v.x + B.x * v.k, v.y + B.y * v.k, 40 * B.r * v.k, (1 / Math.sqrt(q)) * (1 / s), Math.sqrt(q) * s, 1, B.rueda) }
  }

  // ── los botones de a deveras, encima de cada papel: para el dedo, el teclado y el lector de pantalla ──
  const boton = (c, t, va, ui) => {
    const b = document.createElement('button')
    b.textContent = t; b.className = ui ? 'ui' : ''; b.dataset.id = c.id || 'papel'
    b.addEventListener('pointerdown', (e) => { if (!ui) { e.preventDefault(); va() } else if (c.ag) { c.esc.a = 0.9; c.gacha = 0.8; suena('toca') } })
    for (const k of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(k, () => { if (ui && c.ag && !c.va && E.modo === 'pregunta') { c.esc.a = 1; c.gacha = 0 } })
    b.addEventListener('click', (e) => { if (ui || e.detail === 0) va() })
    b.addEventListener('pointerenter', (e) => { if (ui && e.pointerType === 'mouse') { c.esc.v += 3.5; if (c.olaA) c.olaA = 1.5 } })
    toca.append(b); return b
  }
  const dormido = { b: null }
  const botones = () => {
    const pon = (c, vivo, texto, va, W, H, x, y, g, ui) => {
      if (vivo && !c.b) c.b = boton(c, texto(), va, ui)
      if (!c.b) return
      if (!vivo) { c.b.remove(); c.b = null; return }
      const s = `translate(${(x - W / 2).toFixed(1)}px,${(y - H / 2).toFixed(1)}px) rotate(${g.toFixed(3)}rad)`
      if (c.b.s !== s) { c.b.s = c.b.style.transform = s; c.b.style.width = W.toFixed(0) + 'px'; c.b.style.height = H.toFixed(0) + 'px' }
    }
    for (const c of cajas) {
      if (c.guion) pon(c, !c.cerrada && !c.suelta && c.pega >= 1 && E.modo === 'llegan', () => 'Contestar: ' + (c.hoja ? '¿tiene cartulina? es para mañana' : [c.niveles[c.nivel].t].flat().map((q) => q.t || q).join(' ')), () => contesta(c, 'tu'), c.K.w * V.k * c.esc.a * 1.12, Math.max(46, c.K.h * V.k * 1.2), V.x + c.x * V.k, c.y * V.k + E.vy, c.giro.a)
      else if (c.ui) { const k = (c.llega ?? 1), de = { si: ['Sí, me pasa', () => elige(true)], no: ['No', () => elige(false)], otra: ['Otra vez', () => reinicia()], son: ['Sonido', () => sonido()] }[c.id]; if (de) pon(c, c.esc.a > 0.5 && !c.va && !c.muerta && (c.id === 'otra' || c.id === 'son' || E.modo === 'pregunta'), () => de[0], de[1], c.K.w * k * 1.12, Math.max(46, c.K.h * k * 1.2), c.x, c.y, c.giro.a, true) }
    }
    pon(dormido, (E.modo === 'llegan' || E.noche) && E.t > 0.6, () => 'El gato', molesta, 262 * V.k, Math.max(46, 190 * V.k), V.x + 142 * V.k, 762 * V.k + E.vy, 0)
    if (dormido.b && toca.firstChild !== dormido.b) toca.prepend(dormido.b)  // los mensajes que le caen encima van primero
    const n = E.papel
    if (n) { const k = n.esc.p, ab = n.B.p < 1.5; pon(n, E.modo === 'papel', () => 'Abrir el papelito', abre, n.w * k * (ab ? 1.04 : 0.56), n.h * k * 0.62, n.x, n.y, 0) }
  }

  const paso = (dt) => {
    E.t += dt
    guion(dt); GATO.paso(dt)
    for (const c of cajas) {
      c.paso(dt)
      c.ola += ((c.olaA || 0) - c.ola) * Math.min(1, dt * 5)
      if (c.de && c.pega < 1) {  // vuela del celular a la pared, dando vueltas
        c.pega = Math.min(1, c.t / 0.42); const p = sua(c.pega), s = Math.sin(PI * c.pega)
        c.x = mez(c.de[0], c.a[0], p) + s * 60; c.y = mez(c.de[1], c.a[1], p) - s * 170; c.llega = 0.34 + 0.66 * p + 0.28 * s; c.psi = (1 - c.pega) * PI * 2
        if (c.pega === 1) {
          c.llega = 1; c.psi = 0; c.esc.v -= 5; c.giro.v += 3; E.golpe = E.t - 0.16; suena('pega', { id: c.id })
          for (const o of cajas) if (o !== c && o.guion && !o.suelta) { const d = Math.hypot(o.x - c.x, o.y - c.y); o.giro.v += (o.x > c.x ? 1 : -1) * 260 / (d + 160); o.esc.v -= 260 / (d + 220) }  // los vecinos se cimbran
        }
      }
      if (c.suelta && c.y > AL + 500) c.muerta = true
      if (c.va && c.esc.p < 0.03) c.muerta = true
    }
    const n = E.papel
    if (n) {
      n.paso(dt)
      if (n.vuelo) {
        const f = n.vuelo, p = lim((E.t - f.t) / f.d), q = f.regresa ? sua(p) : sua(p) * 0.5 + p * 0.5, z = f.regresa ? Math.sin(PI * p) : 0, m = f.regresa ? 0 : 1 - p, ph = p * 2 * PI * 1.55
        n.x = mez(f.de[0], f.a[0], q) + 52 * Math.sin(ph) * m * Math.min(1, p * 6); n.y = mez(f.de[1], f.a[1], f.regresa ? q : q - 0.05 * Math.sin(ph * 2) * m) - z * 60
        n.esc.p = n.esc.a = mez(f.de[2], f.a[2], q) * (1 + 0.1 * z); n.giro.p = mez(f.de[3], f.a[3], q) + 0.42 * Math.cos(ph) * m * Math.min(1, p * 6); n.giro.a = f.a[3]; n.giro.v = 0
        n.psi = f.regresa ? 0 : 0.62 * Math.sin(ph + 0.6) * m * Math.min(1, p * 5); n.phi = f.regresa ? 0 : 0.40 * Math.cos(ph * 1.3) * m * Math.min(1, p * 5); n.alza = f.regresa ? z : 1.6 * (1 - p)
        if (!f.regresa) { if (p > 0.34 && !f.a1) { f.a1 = 1; n.A.a = PI; suena('doblez') } if (p > 0.56 && !f.b1) { f.b1 = 1; n.B.a = PI; n.tF = P.tex[0]; suena('doblez') } if (p === 1) { n.px.p = n.x; n.py.p = n.y; n.px.v = n.py.v = 0; n.alza = 0; n.psi = n.phi = 0; aterriza() } }
        else { n.px.p = n.px.a = n.x; n.py.p = n.py.a = n.y }
      } else {
        const k = Math.ceil(dt * 200), h = dt / k
        for (let i = 0; i < k; i++) { resorte(n.px, 90, 15, h); resorte(n.py, 90, 15, h) }
        n.x = n.px.p; n.y = n.py.p; n.alza = lim(Math.abs(n.A.v) * 0.05 + Math.abs(n.B.v) * 0.04, 0, 0.8)
        if (E.modo === 'papel' && n.B.a > 1 && !quieto) { const s = E.t % 1.5; n.giro.a = -0.05 + (s < 0.36 ? 0.09 * Math.sin(s * 35) * (1 - s / 0.36) : 0) }  // da un brinquito, para que lo toques
      }
      for (const id of ['no', 'si']) { const c = P[id]; if (c && !c.muerta && cajas.includes(c)) { const g = n.giro.p, a = EN_HOJA[id][0] * n.w * n.esc.p, b = EN_HOJA[id][1] * n.h * n.esc.p; if (E.modo === 'pregunta' || !c.fija) { c.x = n.x + a * Math.cos(g) - b * Math.sin(g); c.y = n.y + a * Math.sin(g) + b * Math.cos(g) } c.llega = escPapel() * 1.28; if (E.modo !== 'pregunta') c.fija = true } }
    }
    for (let i = avisos.length; i--;) { const a = avisos[i]; a.paso(dt); a.yy.a = 1238 + avisos.filter((q, j) => j < i && !q.va).length * 38.6; const k = Math.ceil(dt * 200); for (let j = 0; j < k; j++) resorte(a.yy, 260, 22, dt / k); if (a.va && a.esc.p < 0.04) avisos.splice(i, 1) }
    cuenta.paso(dt)
    for (let i = cajas.length; i--;) if (cajas[i].muerta) { if (cajas[i].b) cajas[i].b.remove(); cajas.splice(i, 1) }
  }

  // ── el botón del sonido ──
  const ponSon = () => {
    const K = corta({ w: 44, h: 42, n: 9, semilla: 8, largo: 0.9, cuadra: 2.2 }), c = P.son || (P.son = new Caja({ id: 'son', ui: true, pantalla: true, color: 'papel', orilla: 2.2, niveles: [{ K, abre: 9, tex: textura(hornea(['♪'], K, { alto: 25, res: Math.min(3, V.dpr), semilla: 1, guias: false, baila: 0.3, punta: 13 }).c) }], g: -0.06, semilla: 4, tinta: TINTA, vida: 0.6 }))
    c.pon(0, 0); if (!c.prendido) c.ta.fill(PI)
    c.x = 34; c.y = V.h - V.abajo - 36; c.muerta = false
    if (!cajas.includes(c)) cajas.push(c)
  }
  const sonido = () => { const c = P.son; c.prendido = Sonido.cambia(); c.color = c.prendido ? 'amarillo' : 'papel'; c.esc.v += 8; for (let i = 0; i < c.K.n; i++) { c.ta[i] = c.prendido ? 0 : PI; c.us[i] = c.prendido ? 1 : 0; c.td[i] = c.t + i * 0.014 } if (c.b) c.b.setAttribute('aria-pressed', c.prendido) }

  const reinicia = () => {
    for (const c of cajas) if (c.b) { c.b.remove(); c.b = null }
    if (E.papel && E.papel.b) E.papel.b.remove()
    cajas.length = avisos.length = 0; agenda = []
    Object.assign(E, { t: 0, modo: 'llegan', siguiente: 0, toca: 2.3, t1: 2.3, cuenta: 0, contestados: 0, enojo: 0, panel: 0, calla: 0, bola: null, golpe: -9, colmo: 0, dijo: false, suena: -9, otros: 0, noche: 0, papel: null, aprieta: null, gato: null, solo: 0, solos: 0, respNina: null, vy: 0, camino: 0, molesto: 0, duda: false, ensena: false })
    Object.assign(S, { ahora: 0, cuando: 0, susto: -9, modo: 'va', mira: null }); cuenta.esc.a = cuenta.esc.p = 0
    GATO.guarda(); GATO.sigue = null; dicho = voz.textContent = ''
    ponSon(); suena('empieza')
    en(0.8, () => di('Ya te ibas.'))
  }
  for (const g of GUION) haz(g.id)
  GATO.caras = CARAS
  for (const t of ['Ya te ibas.', '*Pero* te escribieron.', '*Tócalo* y contéstale.', 'Uno menos.', 'Y llegó otro.', 'Y otro.', 'Ya son *siete*.', 'Ábrelo.', '_Ya no._', 'A *él* sí.', 'Cerrado.', 'Pero _sí contestamos._', 'Nadie te está viendo.']) GATO.prepara(t)
  reinicia()
  addEventListener('resize', () => {
    mide(); alas(); ponSon(); for (const c of cajas) if (c.lugar) c.lugar()
    for (const c of cajas) if (c.guion && !c.suelta && c.pega >= 1 && !E.noche) [c.x, c.y] = lugar(c.id)
    if (E.papel && !E.papel.vuelo) { const q = sitio(), n = E.papel; const d = n.B.a > 1; n.px.a = d ? q.x0 : q.x; n.py.a = E.modo === 'pregunta' ? q.y2 : d ? q.y0 : q.y1; n.esc.a = d ? q.e0 : q.e }
    un()
  })

  const un = () => { pinta(); botones() }
  document.body.classList.add('lista')
  if (quieto) {  // sin movimiento: todo ya pasó, y se contesta de un toque
    const corre = (s) => { for (let i = 0; i < 60 * s; i++) paso(1 / 60) }
    for (let i = 0; i < 60 * 40 && E.modo !== 'pregunta'; i++) paso(1 / 60)
    corre(1.6); un()
    addEventListener('click', () => setTimeout(() => { if (E.modo === 'resuelve') { for (let i = 0; i < 60 * 20 && E.modo !== 'noche'; i++) paso(1 / 60); corre(1.8); agenda = [] } else if (E.modo === 'llegan') { for (let i = 0; i < 60 * 40 && E.modo !== 'pregunta'; i++) paso(1 / 60); corre(1.6) } un() }, 0))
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
  window.PICOS = { paso: (s, f = 60) => { for (let i = 0; i < Math.round(s * f); i++) paso(1 / f); un() }, estado: () => ({ modo: E.modo, t: +E.t.toFixed(2), pendientes: pendientes().map((c) => c.id + c.nivel), avisos: avisos.filter((a) => !a.va).map((a) => a.de), cuenta: E.cuenta, camino: E.camino, senor: cuadroSenor(E.t), gato: cuadroGato(E.t), dicho, habla: GATO.sale ? GATO.frase && GATO.frase.S : null, noche: E.noche, papel: E.papel ? [+E.papel.A.p.toFixed(2), +E.papel.B.p.toFixed(2)] : null, fino }), cajas, avisos, V, E, P, GATO, CARAS, di, textura, respuesta, pinta, una, retrata: pintaCara, abre, TINTA, AZUL, PLUMA }
})().catch((e) => { console.error(e); document.querySelector('#sin').hidden = false })
