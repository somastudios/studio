// Lo caro del cielo es el planeta con su aire y su polvo, y casi no cambia de un cuadro a otro. Por eso va en su propia
// capa: mientras la cámara está quieta se usa la que ya está pintada y la siguiente se va haciendo por franjas, una por
// cuadro, para que ninguno cueste más que otro. En movimiento se pinta completa pero con menos puntos: ahí no se nota.
import { proyecta } from './camara.js'
import { llena, PANTALLA, programa } from './gl.js'

const COPIA = `in vec2 v;out vec4 s;uniform sampler2D t;uniform vec2 cabe,tope;void main(){s=texture(t,min(v*cabe,tope));}`
const PUNTOS = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, -2.6, -0.31], [2.6, 0, -0.31], [-2.6, 0, -0.31]]
const FRANJAS = 8

/** La misma toma, en un lienzo de otro tamaño. */
export const aEscala = (k, s) => {
  if (s === 1) return k
  const W = Math.max(8, Math.round(k.W * s)), q = W / k.W
  return { ...k, f: k.f * q, cx: k.cx * q, cy: k.cy * q, W, H: Math.max(8, Math.round(k.H * q)) }
}
/** Cuántos pixeles se recorrió lo que se ve, entre una toma y otra. */
export function corrido(a, b) {
  const lejos = Math.max(0.12, Math.hypot(...b.ojo) - 1)
  let m = (Math.hypot(a.ojo[0] - b.ojo[0], a.ojo[1] - b.ojo[1], a.ojo[2] - b.ojo[2]) * b.f) / lejos / 3
  for (const p of PUNTOS) {
    const q = proyecta(a, p), r = proyecta(b, p)
    if (q.z < 0.05 || r.z < 0.05) continue
    // lo que cae fuera de la pantalla no cuenta
    if (Math.abs(r.x - b.W / 2) > b.W && Math.abs(q.x - b.W / 2) > b.W) continue
    m = Math.max(m, Math.abs(q.x - r.x), Math.abs(q.y - r.y))
  }
  return m
}
const LUCES = { cielo: 0.012, luz: 0.012, prende: 0.012, cuanto: 0.006, canto: 0.012, noche: 0.004, radio: 0.003, giro: 0.01, gira: 0.03 }
/** Más de 1 es que ya se nota: se movió la cámara medio pixel, o cambió la luz. */
function distinto(a, k, o) {
  let m = Math.max(corrido(a.k, k) / 0.6, Math.abs(a.o.E - o.E) / (0.02 * Math.max(1, o.E)))
  for (const [q, t] of Object.entries(LUCES)) m = Math.max(m, Math.abs((a.o[q] || 0) - (o[q] || 0)) / t)
  const s = a.o.sol, d = s[0] * o.sol[0] + s[1] * o.sol[1] + s[2] * o.sol[2]
  m = Math.max(m, d < 0.999995 ? 2 : 0, Math.abs((a.o.plana?.[3] || 0) - (o.plana?.[3] || 0)) / 0.01)
  return a.v !== o.v ? 9 : m
}

export function creaCapa(gl, revela, planeta) {
  const { p, u } = programa(gl, PANTALLA, COPIA)
  let A = null, B = null, W = 0, H = 0, van = 0, pide = null
  /** Pinta en la capa `c`: toda, o nada más lo que cae en `trozos` (rectángulos en pixeles, con y hacia abajo). */
  const pinta = (c, k, o, trozos) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.f)
    gl.viewport(0, 0, k.W, k.H)
    gl.disable(gl.BLEND)
    if (!trozos) return void planeta.pinta(k, o)
    gl.enable(gl.SCISSOR_TEST)
    for (const [x0, y0, x1, y1] of trozos) if (x1 > x0 && y1 > y0) gl.scissor(x0, k.H - y1, x1 - x0, y1 - y0), planeta.pinta(k, o)
    gl.disable(gl.SCISSOR_TEST)
  }
  return {
    mide(w, h) {
      if (w === W && h === H) return
      for (const c of [A, B]) if (c) gl.deleteTexture(c.t), gl.deleteFramebuffer(c.f)
      ;[W, H] = [w, h]
      ;[A, B] = [revela.cuadro(w, h), revela.cuadro(w, h)]
      van = 0
    },
    olvida: () => A && (A.listo = B.listo = null),
    /**
     * Deja lista la capa para la toma `k`. `exacto`: completa y a todo detalle (para revisar). `escala`: a cuántos puntos
     * va en movimiento. `hueco`: el rectángulo que tapa por completo un celular que está enfrente; ahí ni se calcula.
     */
    prepara(k, o, { exacto, escala = 1, hueco }) {
      const alrededor = (s) => hueco && [[0, 0, W, hueco[1]], [0, hueco[3], W, H], [0, hueco[1], hueco[0], hueco[3]], [hueco[2], hueco[1], W, hueco[3]]].map((r) => r.map((v) => Math.round(v * s)))
      if (exacto) return pinta(A, k, o), (A.listo = { k, o, v: o.v }), void (A.s = 1)
      if (!A.listo || distinto(A.listo, k, o) > 1) {
        const q = aEscala(k, escala)
        pinta(B, q, o, alrededor(q.W / k.W))
        ;[A, B] = [B, A]
        A.listo = { k, o, v: o.v }
        A.s = q.W / k.W
        van = 0
        return
      }
      if (!van) pide = { k, o }
      const y0 = Math.floor((H * van) / FRANJAS), y1 = Math.floor((H * (van + 1)) / FRANJAS)
      pinta(B, pide.k, pide.o, [[0, y0, W, y1]])
      if (++van < FRANJAS) return
      ;[A, B] = [B, A]
      A.listo = { ...pide, v: pide.o.v }
      A.s = 1
      van = 0
    },
    /** La pone de fondo en donde se esté pintando. */
    copia() {
      const c = [Math.round(W * A.s) / W, Math.round(H * A.s) / H]
      gl.disable(gl.BLEND)
      gl.useProgram(p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, A.t)
      gl.uniform1i(u.t, 0)
      gl.uniform2fv(u.cabe, c)
      gl.uniform2f(u.tope, c[0] - 0.5 / W, c[1] - 0.5 / H)
      llena(gl)
    },
  }
}
