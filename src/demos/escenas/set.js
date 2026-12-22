import { gsap } from 'gsap'
import SETS from './sets.json'

// Un set en 3D: la foto que renderizó Blender, los pedazos que cambian (cuadro por cuadro) y lo que
// se escribe encima en vivo. Los sets se hacen en herramientas/3d/.
//
//   const set = montarSet(zona, 'cocina', { encuadre: 'todo' })
//   await set.listo                         ya bajó todo
//   set.mueve('papel', 1, 1.2)              lleva esa pieza a su último cuadro en 1.2 s
//   set.escribe(el, 'papel', 'comanda')     pega un elemento a una superficie, con su perspectiva
//   set.encuadra('impresora', 1.1)          la cámara se acerca
//   set.zona('campana', { nombre, alTocar })
//
// La cámara nunca está quieta: se mece un poco y sigue al cursor. Cada foto trae su mapa de
// profundidad y con eso lo de adelante se recorre más que lo de atrás.

const RAIZ = `${import.meta.env.BASE_URL}3d/`
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lo que pesa un set: su foto, sus piezas y, de cada una, su profundidad y lo que se pinta. */
const nombresDe = (id) => {
  const s = SETS[id]
  return ['foto', 'foto-p', ...Object.keys(s.piezas).flatMap((p) => [p, ...(s.luces?.includes(p) ? [] : [`${p}-p`]), ...(s.piezas[p].tinte ? [`${p}-t`] : [])])]
}
// lleva su versión: si un set se vuelve a renderizar, un teléfono no revuelve lo de antes con lo nuevo
const direccion = (id, n) => `${RAIZ}${id}/${n}.webp?v=${SETS[id].v || 0}`

// Dos piezas pueden traer algo de aire de la otra (las pilas de monedas van muy juntas). Cada una se
// pinta nomás hasta la mitad de lo que comparten; si no, el aire de una le tapa la orilla a la otra.
// `corte`: de dónde a dónde, a lo ancho de su propio recuadro.
for (const s of Object.values(SETS)) {
  const P = Object.entries(s.piezas).filter(([p]) => !s.luces?.includes(p))
  for (const [p, x] of P) {
    let [a, , b] = x.region
    const [x0, y0, x1, y1] = x.region
    for (const [q, { region: r }] of P)
      if (q !== p && r[0] < x1 && r[2] > x0 && r[1] < y1 && r[3] > y0) {
        if (r[0] > x0) b = Math.min(b, (x1 + r[0]) / 2)
        else a = Math.max(a, (r[2] + x0) / 2)
      }
    x.corte = [(a - x0) / (x1 - x0), (b - x0) / (x1 - x0)]
  }
}

const bajadas = new Map()
function trae(id, n) {
  const ruta = direccion(id, n)
  if (!bajadas.has(ruta))
    bajadas.set(
      ruta,
      new Promise((ok, mal) => {
        const i = new Image()
        i.onload = () => ok(i)
        i.onerror = () => (bajadas.delete(ruta), mal(new Error(`No se pudo bajar ${id}/${n}`)))
        i.src = ruta
      }),
    )
  return bajadas.get(ruta)
}
export const haySet = (id) => !!SETS[id]
/** Va bajando un set antes de que haga falta. */
export const preparaSet = (id) => haySet(id) && nombresDe(id).forEach((n) => trae(id, n).catch(() => {}))
/** Todo lo que hay que bajar para que las demos en 3D abran sin señal. */
export const todoLo3D = () => Object.keys(SETS).flatMap((id) => nombresDe(id).map((n) => direccion(id, n)))

// ───────────────────────── Pintor con la tarjeta de video ─────────────────────────

const VERT = 'attribute vec2 a;uniform vec4 r;varying vec2 v;void main(){v=a;gl_Position=vec4(mix(r.xy,r.zw,a)*2.-1.,0,1);}'

// Arma el cuadro: la foto y encima sus pedazos, con la orilla difuminada. El alfa lleva la profundidad.
// Entre un cuadro y el que sigue puede ir mezclado, y lo que Blender marcó se pinta del color `ti`.
const ARMA = `precision highp float;varying vec2 v;uniform sampler2D f,fp,c,cp,ct;uniform vec4 r,s,s2;uniform vec2 e,co;uniform float w,mz,ht;uniform vec3 ti;
vec4 toma(vec4 k){vec2 q=mix(k.xy,k.zw,v),x=clamp(q,k.xy+e,k.zw-e);vec3 a=texture2D(c,q).rgb;
if(ht>0.)a=mix(a,a*ti,texture2D(ct,x).r);return vec4(a,texture2D(cp,x).r);}
void main(){vec2 p=mix(r.xy,r.zw,v);vec4 b=vec4(texture2D(f,p).rgb,texture2D(fp,p).r);
if(w>0.){vec4 n=toma(s);if(mz>0.)n=mix(n,toma(s2),mz);
vec2 u=vec2(mix(co.x,co.y,v.x),v.y),o=smoothstep(vec2(0.),vec2(.07),min(u,1.-u));b=mix(b,n,o.x*o.y*w);}gl_FragColor=b;}`

// Una lámpara: se renderizó sola en lo oscuro y aquí se suma, del color y con la fuerza que toque.
const SUMA = `precision highp float;varying vec2 v;uniform sampler2D c;uniform vec3 ti;
void main(){vec2 o=smoothstep(vec2(0.),vec2(.24),min(v,1.-v));gl_FragColor=vec4(min(texture2D(c,v).rgb*ti*o.x*o.y,1.),0.);}`

// Lo ve desde la cámara: recorre la profundidad de adelante hacia atrás hasta topar con algo.
const MIRA = `precision highp float;varying vec2 v;uniform sampler2D f;uniform vec4 z;uniform vec2 o;uniform float d,t,g;uniform vec3 k;
float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=mix(z.xy,z.zw,vec2(v.x,1.-v.y));vec2 q=p-o*(1.-d),n=o/12.;float h=1.,a=texture2D(f,q).a,ha=1.,aa=a;
for(int i=0;i<12;i++){if(a>=h)break;ha=h;aa=a;h-=1./12.;q+=n;a=texture2D(f,q).a;}
float x=clamp((a-h)/max(.0001,(a-h)+(ha-aa)),0.,1.);q-=n*x*step(h,a);
vec3 c=texture2D(f,clamp(q,.001,.999)).rgb*k;vec2 m=v-.5;c*=1.-dot(m,m)*.42;
c+=(azar(v*913.+t)-.5)*g;gl_FragColor=vec4(c,1);}`

function pintorGL(lienzo, S, fotos) {
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = (frag) => {
    const p = gl.createProgram()
    for (const [t, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const s = gl.createShader(t)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      gl.attachShader(p, s)
    }
    gl.bindAttribLocation(p, 0, 'a')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader')
    const u = {}
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const n = gl.getActiveUniform(p, i).name
      u[n] = gl.getUniformLocation(p, n)
    }
    return { p, u }
  }
  const tex = (img, w, h) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, x] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, x)
    // desde un archivo abierto con doble clic el navegador no deja leer la imagen: truena aquí y se
    // pinta sin tarjeta de video
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    return t
  }
  const arma = prog(ARMA)
  const suma = prog(SUMA)
  const mira = prog(MIRA)
  const cuadro = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, cuadro)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const T = { foto: tex(fotos.foto), fotoP: tex(fotos.fotoP), junto: tex(null, S.w, S.h) }
  const P = {}
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.junto, 0)
  const pon = (n, t) => (gl.activeTexture(gl.TEXTURE0 + n), gl.bindTexture(gl.TEXTURE_2D, t))
  return {
    gl: true,
    pieza(id, img, imgP, imgT) {
      P[id] = { c: tex(img), p: tex(imgP), t: imgT && tex(imgT), e: [0.6 / imgP.naturalWidth, 0.6 / imgP.naturalHeight] }
    },
    luz: (id, img) => (P[id] = { c: tex(img) }),
    /** Junta la foto con el cuadro en que va cada pieza y las lámparas que estén prendidas. */
    junta(piezas, luces) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      gl.viewport(0, 0, S.w, S.h)
      gl.useProgram(arma.p)
      ;['f', 'fp', 'c', 'cp', 'ct'].forEach((n, i) => gl.uniform1i(arma.u[n], i))
      pon(0, T.foto)
      pon(1, T.fotoP)
      pon(2, T.foto)
      pon(3, T.fotoP)
      pon(4, T.fotoP)
      gl.uniform1f(arma.u.w, 0)
      gl.uniform4f(arma.u.r, 0, 0, 1, 1)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      for (const [id, x] of Object.entries(piezas)) {
        const t = P[id]
        if (!t || x.peso <= 0) continue
        const { cols, filas, region: [x0, y0, x1, y1], corte: [a, b] } = S.piezas[id]
        const celda = (i) => [((i % cols) + a) / cols, Math.floor(i / cols) / filas, ((i % cols) + b) / cols, (Math.floor(i / cols) + 1) / filas]
        pon(2, t.c)
        pon(3, t.p)
        if (t.t) pon(4, t.t)
        gl.uniform1f(arma.u.w, x.peso)
        gl.uniform1f(arma.u.ht, t.t && x.tinte ? 1 : 0)
        gl.uniform3f(arma.u.ti, ...(x.tinte || [1, 1, 1]))
        gl.uniform1f(arma.u.mz, x.mezcla)
        gl.uniform2f(arma.u.e, ...t.e)
        gl.uniform2f(arma.u.co, a, b)
        gl.uniform4f(arma.u.r, x0 + (x1 - x0) * a, y0, x0 + (x1 - x0) * b, y1)
        gl.uniform4f(arma.u.s, ...celda(x.i))
        gl.uniform4f(arma.u.s2, ...celda(Math.min(S.piezas[id].n - 1, x.i + 1)))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      const van = Object.entries(luces).filter(([id, l]) => P[id] && l.r + l.g + l.b > 0.004)
      if (!van.length) return
      gl.useProgram(suma.p)
      gl.uniform1i(suma.u.c, 0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
      gl.colorMask(true, true, true, false)
      for (const [id, l] of van) {
        pon(0, P[id].c)
        gl.uniform3f(suma.u.ti, l.r, l.g, l.b)
        gl.uniform4f(suma.u.r, ...S.piezas[id].region)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      gl.colorMask(true, true, true, true)
      gl.disable(gl.BLEND)
    },
    pinta(z, o, foco, t, luz) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, lienzo.width, lienzo.height)
      gl.useProgram(mira.p)
      pon(0, T.junto)
      gl.uniform1i(mira.u.f, 0)
      gl.uniform4f(mira.u.r, 0, 0, 1, 1)
      gl.uniform4f(mira.u.z, z.x0, z.y0, z.x1, z.y1)
      gl.uniform2f(mira.u.o, o.x, o.y)
      gl.uniform1f(mira.u.d, foco)
      gl.uniform1f(mira.u.t, t % 7)
      gl.uniform1f(mira.u.g, 0.026)
      gl.uniform3f(mira.u.k, luz.r, luz.g, luz.b)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    tira() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

// ───────────────────────── Pintor de repuesto, sin tarjeta de video ─────────────────────────

function pintor2D(lienzo, S, fotos) {
  const c = lienzo.getContext('2d')
  const aparte = document.createElement('canvas').getContext('2d')
  const P = {}
  let piezas = {}
  let luces = {}
  return {
    pieza: (id, img) => (P[id] = img),
    luz: (id, img) => (P[id] = img),
    junta: (x, l) => ((piezas = x), (luces = l)),
    pinta(z) {
      const { width: W, height: H } = lienzo
      const kx = W / (z.x1 - z.x0)
      const ky = H / (z.y1 - z.y0)
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, W, H)
      c.setTransform(kx, 0, 0, ky, -z.x0 * kx, -z.y0 * ky)
      c.drawImage(fotos.foto, 0, 0, 1, 1)
      for (const [id, x] of Object.entries(piezas)) {
        const img = P[id]
        if (!img || x.peso <= 0) continue
        const { cols, filas, region: r, corte: [a, b] } = S.piezas[id]
        const w = img.naturalWidth / cols
        const h = img.naturalHeight / filas
        const ancho = r[2] - r[0]
        c.drawImage(img, ((x.i % cols) + a) * w, Math.floor(x.i / cols) * h, w * (b - a), h, r[0] + ancho * a, r[1], ancho * (b - a), r[3] - r[1])
      }
      for (const [id, l] of Object.entries(luces)) {
        const img = P[id]
        if (!img || l.r + l.g + l.b < 0.01) continue
        const r = S.piezas[id].region
        const { width, height } = Object.assign(aparte.canvas, { width: img.naturalWidth, height: img.naturalHeight })
        aparte.drawImage(img, 0, 0)
        aparte.globalCompositeOperation = 'multiply'
        aparte.fillStyle = `rgb(${[l.r, l.g, l.b].map((n) => Math.min(255, n * 255)).join(' ')})`
        aparte.fillRect(0, 0, width, height)
        c.globalCompositeOperation = 'screen'
        c.drawImage(aparte.canvas, r[0], r[1], r[2] - r[0], r[3] - r[1])
        c.globalCompositeOperation = 'source-over'
      }
    },
    tira() {},
  }
}

// ───────────────────────── Cuentas ─────────────────────────

/** De un cuadrado de 1×1 a cuatro esquinas en perspectiva (arriba izq, arriba der, abajo der, abajo izq). */
function perspectiva([x0, y0, x1, y1, x2, y2, x3, y3]) {
  const ax = x1 - x2
  const ay = y1 - y2
  const bx = x3 - x2
  const by = y3 - y2
  const cx = x0 - x1 + x2 - x3
  const cy = y0 - y1 + y2 - y3
  const det = ax * by - bx * ay || 1e-9
  const g = (cx * by - bx * cy) / det
  const h = (ax * cy - cx * ay) / det
  return [x1 - x0 + g * x1, y1 - y0 + g * y1, g, x3 - x0 + h * x3, y3 - y0 + h * y3, h, x0, y0]
}

/** El pedazo de la foto que se ve: que quepa `foco` completo, con la forma del hueco y sin salirse. */
function recorte(foco, S, forma) {
  const [a, b, c, d] = foco
  const P = S.w / S.h
  const orilla = 0.016 // lo que se guarda para que la cámara se mueva
  const tope = 1 - orilla * 2
  let w = Math.max(c - a, ((d - b) * forma) / P)
  let h = (w * P) / forma
  // una maqueta está sola en lo oscuro: ahí se puede ver más allá de la foto
  if (S.libre) return { x0: (a + c) / 2 - w / 2, y0: (b + d) / 2 - h / 2, x1: (a + c) / 2 + w / 2, y1: (b + d) / 2 + h / 2 }
  const k = Math.min(1, tope / w, tope / h)
  w *= k
  h *= k
  const x = Math.min(1 - orilla - w, Math.max(orilla, (a + c) / 2 - w / 2))
  const y = Math.min(1 - orilla - h, Math.max(orilla, (b + d) / 2 - h / 2))
  return { x0: x, y0: y, x1: x + w, y1: y + h }
}

// ───────────────────────── El set ─────────────────────────

export function montarSet(zona, id, { encuadres = {}, encuadre = 'todo', mece = 1 } = {}) {
  const S = SETS[id]
  let lienzo = document.createElement('canvas')
  lienzo.className = 'es-lienzo'
  lienzo.setAttribute('aria-hidden', 'true')
  const capa = document.createElement('div')
  capa.className = 'es-planos'
  zona.append(lienzo, capa)
  if (S.mini) zona.style.backgroundImage = `url(${S.mini})`

  const E = { todo: [0, 0, 1, 1], ...encuadres }
  const luces = Object.fromEntries((S.luces || []).map((l) => [l, { r: 0, g: 0, b: 0 }]))
  const piezas = Object.fromEntries(
    Object.keys(S.piezas)
      .filter((p) => !luces[p])
      .map((p) => [p, { k: 0, i: 0, mezcla: 0, tinte: null, peso: 0 }]),
  )
  const luz = { r: 1, g: 1, b: 1 }
  const planos = []
  const zonas = []
  const prof = (z) => (S.prof ? (z - S.prof.lejos) / (S.prof.cerca - S.prof.lejos) : 0.5)
  const foco = S.foco ?? 0.55
  let pintor = null
  let W = 0
  let H = 0
  let cual = encuadre
  let z = { x0: 0, y0: 0, x1: 1, y1: 1 }
  let sucio = true
  let vivo = true
  let aVista = true
  let raf = 0
  let viaje = null
  const o = { x: 0, y: 0 }
  const mano = { x: 0, y: 0, vx: 0, vy: 0 }

  // un encuadre: su nombre, sus cuatro lados, o una cuenta según la forma del hueco
  const focoDe = (n) => {
    const f = Array.isArray(n) || typeof n === 'function' ? n : E[n] || E.todo
    return typeof f === 'function' ? f(W / H) : f
  }

  function mide() {
    W = zona.clientWidth
    H = zona.clientHeight
    if (!W || !H) return
    const k = Math.min(devicePixelRatio || 1, 2, 2200 / W, 1500 / H)
    lienzo.width = Math.round(W * k)
    lienzo.height = Math.round(H * k)
    viaje?.kill()
    Object.assign(z, recorte(focoDe(cual), S, W / H))
    zonas.forEach((x) => x.lugar())
    sucio = true
    pide()
  }

  /** De la foto (0 a 1) a pixeles del hueco, ya con lo que se movió la cámara. */
  const aPx = (x, y, d) => [((x + o.x * (d - foco) - z.x0) / (z.x1 - z.x0)) * W, ((y + o.y * (d - foco) - z.y0) / (z.y1 - z.y0)) * H]

  function acomodaPlanos() {
    for (const p of planos) {
      const pz = piezas[p.pieza]
      const q = p.pieza ? S.piezas[p.pieza].planos[p.clave][pz.i] : S.planos[p.clave]
      const d = prof(q[8])
      const e = []
      for (let i = 0; i < 8; i += 2) e.push(...aPx(q[i], q[i + 1], d))
      const m = perspectiva(e)
      const ve = q[9] ?? 1 // qué tanto del plano ya salió (el papel de la impresora)
      const w = p.el.offsetWidth
      const h = p.el.offsetHeight * ve
      p.el.style.transform = `matrix3d(${[m[0] / w, m[1] / w, 0, m[2] / w, m[3] / h, m[4] / h, 0, m[5] / h, 0, 0, 1, 0, m[6], m[7], 0, 1].map((n) => +n.toFixed(7)).join(',')})`
      if (ve < 1) p.el.style.clipPath = `inset(-2% -4% ${((1 - ve) * 100).toFixed(2)}% -4%)`
      else p.el.style.clipPath = ''
    }
  }

  function paso(ms) {
    raf = 0
    if (!vivo || !pintor || !W) return
    const t = ms / 1000
    if (!quieto && mece) {
      // la mano: un resorte flojo hacia el cursor
      mano.vx += ((mano.mx || 0) - mano.x) * 0.012 - mano.vx * 0.14
      mano.vy += ((mano.my || 0) - mano.y) * 0.012 - mano.vy * 0.14
      mano.x += mano.vx
      mano.y += mano.vy
      const a = 0.02 * mece * Math.min(1, z.x1 - z.x0 + 0.25)
      const mx = Math.sin(t * 0.37) * 0.5 + mano.x * 0.85
      const my = Math.cos(t * 0.29) * 0.28 + mano.y * 0.6
      o.x = a * mx
      o.y = a * my
      zona.parentElement.style.setProperty('--ox', mx.toFixed(3))
      zona.parentElement.style.setProperty('--oy', my.toFixed(3))
    }
    if (sucio) pintor.junta(piezas, luces)
    sucio = false
    pintor.pinta(z, o, foco, t, luz)
    acomodaPlanos()
    if (aVista && !quieto && !document.hidden) pide()
  }
  const pide = () => (raf ||= requestAnimationFrame(paso))

  const alMover = (e) => {
    const r = zona.getBoundingClientRect()
    mano.mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
    mano.my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
  }
  const alSalir = () => (mano.mx = mano.my = 0)
  if (!quieto && mece) {
    zona.addEventListener('pointermove', alMover)
    zona.addEventListener('pointerleave', alSalir)
  }
  const alVolver = () => !document.hidden && pide()
  document.addEventListener('visibilitychange', alVolver)
  const io = new IntersectionObserver((es) => ((aVista = es.at(-1).isIntersecting), aVista && pide()))
  io.observe(zona)
  const ro = new ResizeObserver(mide)
  ro.observe(zona)

  const listo = (async () => {
    const nombres = Object.keys(piezas)
    const [foto, fotoP] = await Promise.all([trae(id, 'foto'), trae(id, 'foto-p')])
    if (!vivo) return
    try {
      pintor = pintorGL(lienzo, S, { foto, fotoP })
    } catch {
      // el lienzo ya quedó amarrado a WebGL: se cambia por uno nuevo
      const otro = lienzo.cloneNode()
      lienzo.replaceWith(otro)
      lienzo = otro
    }
    pintor ||= pintor2D(lienzo, S, { foto })
    mide()
    zona.classList.add('es-con-foto')
    const imgs = await Promise.all(nombres.map((p) => Promise.all([p, `${p}-p`, ...(S.piezas[p].tinte ? [`${p}-t`] : [])].map((n) => trae(id, n)))))
    if (!vivo) return
    nombres.forEach((p, i) => (pintor.pieza(p, ...imgs[i]), (piezas[p].peso = 1)))
    const focos = await Promise.all(Object.keys(luces).map((l) => trae(id, l)))
    if (!vivo) return
    Object.keys(luces).forEach((l, i) => pintor.luz(l, focos[i]))
    sucio = true
    pide()
  })()

  const api = {
    listo,
    S,
    luz,
    get ancho() {
      return W
    },
    get alto() {
      return H
    },
    pide: () => ((sucio = true), pide()),
    /** De qué color va lo que esa pieza deja pintar (tres números de 0 a 1). */
    tine(p, color) {
      piezas[p].tinte = color
      api.pide()
    },
    /** Lleva una pieza a `k` (de 0 a 1, su primer y último cuadro). `suave`: mezcla un cuadro con el
     *  que sigue; sirve cuando cambia poco (un nivel que baja) y no cuando algo se recorre. */
    mueve(p, k, seg = 0.8, mas = {}) {
      const x = piezas[p]
      const n = S.piezas[p].n - 1
      const pon = () => {
        const v = Math.max(0, Math.min(1, x.k)) * n
        const i = mas.suave ? Math.min(n, Math.floor(v)) : Math.round(v)
        const mezcla = mas.suave ? v - i : 0
        if (i === x.i && mezcla === x.mezcla) return
        const otro = i !== x.i
        x.i = i
        x.mezcla = mezcla
        if (otro) mas.alCambiar?.(i, n)
        api.pide()
      }
      gsap.killTweensOf(x, 'k')
      if (quieto || !seg) return (x.k = k), pon(), mas.alAcabar?.(), null
      return gsap.to(x, { k, duration: seg, ease: mas.ease || 'none', delay: mas.en || 0, onUpdate: pon, onComplete: mas.alAcabar })
    },
    /** Lleva una lámpara a un color (tres números; todos en 0 es apagada). */
    prende(l, [r, g, b], seg = 0.7, mas = {}) {
      const x = luces[l]
      if (!x) return null
      gsap.killTweensOf(x)
      if (quieto || !seg) return Object.assign(x, { r, g, b }), api.pide(), null
      return gsap.to(x, { r, g, b, duration: seg, ease: 'power2.out', ...mas, onUpdate: api.pide })
    },
    /** El rectángulo que ocupa una superficie en la foto, `crece` veces más grande. */
    regionDe(clave, crece = 1) {
      const q = S.planos[clave]
      const xs = [q[0], q[2], q[4], q[6]]
      const ys = [q[1], q[3], q[5], q[7]]
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2
      const w = ((Math.max(...xs) - Math.min(...xs)) / 2) * crece
      const h = ((Math.max(...ys) - Math.min(...ys)) / 2) * crece
      return [cx - w, cy - h, cx + w, cy + h]
    },
    /** Pega `el` a una superficie. `clave` es el nombre que le puso Blender. */
    escribe(el, pieza, clave) {
      el.classList.add('es-plano')
      capa.append(el)
      const p = { el, pieza, clave }
      planos.push(p)
      pide()
      return () => (planos.splice(planos.indexOf(p), 1), el.remove())
    },
    encuadra(n, seg = 1.2, mas = {}) {
      cual = n
      if (!W) return null
      const a = recorte(focoDe(n), S, W / H)
      viaje?.kill()
      if (quieto || !seg) return Object.assign(z, a), zonas.forEach((x) => x.lugar()), pide(), null
      return (viaje = gsap.to(z, { ...a, duration: seg, ease: mas.ease || 'power3.inOut', delay: mas.en || 0, onUpdate: () => zonas.forEach((x) => x.lugar()) }))
    },
    /** Algo del set que se toca. `region` va de 0 a 1 en la foto; sin ella, la de la pieza. */
    zona(que, { nombre, alTocar, region = S.piezas[que]?.region, redonda = false }) {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = `es-toca ${redonda ? 'es-toca--redonda' : ''}`
      b.setAttribute('aria-label', nombre)
      // lo que se alcanza con el dedo nunca mide menos de 44, aunque lo dibujado sea más chico
      const dedo = document.createElement('i')
      dedo.className = 'es-dedo'
      b.append(dedo)
      const x = {
        b,
        alTocar,
        lugar() {
          const [x0, y0] = aPx(region[0], region[1], foco)
          const [x1, y1] = aPx(region[2], region[3], foco)
          const falta = (n) => `${Math.min(0, (n - 46) / 2)}px`
          Object.assign(b.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` })
          dedo.style.inset = `${falta(y1 - y0)} ${falta(x1 - x0)}`
          x.cx = (x0 + x1) / 2
          x.cy = (y0 + y1) / 2
        },
      }
      zonas.push(x)
      zona.append(b)
      if (W) x.lugar()
      // dos lugares pueden quedar pegados: gana el que tenga su centro más cerca del dedo
      b.addEventListener('click', (e) => {
        const r = zona.getBoundingClientRect()
        const lejos = (z) => Math.hypot(z.cx - (e.clientX - r.left), z.cy - (e.clientY - r.top))
        const otra = e.detail ? zonas.filter((z) => z.b.className === b.className && !z.b.hidden).reduce((a, z) => (lejos(z) < lejos(a) ? z : a), x) : x
        otra.alTocar()
      })
      return b
    },
    destruir() {
      vivo = false
      cancelAnimationFrame(raf)
      viaje?.kill()
      ;[...Object.values(piezas), ...Object.values(luces)].forEach((x) => gsap.killTweensOf(x))
      gsap.killTweensOf(luz)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', alVolver)
      zona.removeEventListener('pointermove', alMover)
      zona.removeEventListener('pointerleave', alSalir)
      pintor?.tira()
    },
  }
  return api
}
