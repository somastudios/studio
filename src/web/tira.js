// La tira del diagnóstico: cada cosa que se contesta se imprime en el ticket, en letras que llenan el ancho
// del papel. Al final se corta y queda un póster con lo que le pasa al negocio. La impresora es de Blender
// (herramientas/3d/mostrador.py --cerca y --ranura).
import { AMARILLO, traeLetras } from './cinetica.js'
import { acomoda, pinta } from './renglones.js'
import { entre, frena, mezcla } from './escena.js'
import { abre } from './motor/gl.js'

const FOTOS = {
  // `papel`: por dónde sale (izquierda y derecha en la ranura y un largo de papel más arriba), en partes de la foto
  ancha: { src: 'impresora', w: 2400, h: 1500, y: 0.9000, papel: [0.1464, 0.3776, 0.1453, 0.3794], led: [0.1487, 0.9235] },
  alta: { src: 'ranura', w: 1200, h: 900, y: 0.652, papel: [0.15127, 0.84873, 0.1449, 0.8551], led: [0.125, 0.72] },
}
const { min, max, sin, PI, floor } = Math

export async function creaTira(lienzo, base, { quieto = false } = {}) {
  const x = lienzo.getContext('2d'), letra = await traeLetras(base)
  const T = { filas: [], largo: 0, sale: 0, reloj: 0, corte: -1, W: 0, H: 0, fotos: {} }

  T.mide = async () => {
    const W = lienzo.clientWidth, H = lienzo.clientHeight, d = min(devicePixelRatio || 1, 2), q = H > W ? 'alta' : 'ancha'
    if (!W || !H) return
    Object.assign(T, { W, H, d, alta: q === 'alta' })
    T.donde = ''
    lienzo.width = Math.round(W * d)
    lienzo.height = Math.round(H * d)
    const f = (T.f = T.fotos[q] ||= { ...FOTOS[q] })
    f.va ||= abre(`${base}${f.src}.webp`)
      .then((i) => {
        f.img = i
        // la primera y la última línea de la foto, sin su grano: de ese color sigue la pared y sigue la impresora
        const orilla = (y) => {
          const c = Object.assign(document.createElement('canvas'), { width: 26, height: 1 })
          c.getContext('2d').drawImage(i, 0, y, f.w, 12, 0, 0, 26, 1)
          return c
        }
        f.arriba = orilla(0)
        f.abajo = orilla(f.h - 12)
      })
      .catch(() => {})
    f.s = T.alta ? W / f.w : max(W / f.w, H / f.h)
    // los márgenes de la tira dicen, ya en pixeles, a qué altura sale el papel y hasta dónde llega el ticket cortado
    const margen = getComputedStyle(lienzo)
    T.hueco = parseFloat(margen.scrollMarginBottom)
    f.oy = T.alta ? parseFloat(margen.scrollMarginTop) - f.y * f.h * f.s : H - f.h * f.s
    f.an = (f.papel[1] - f.papel[0]) * f.w * f.s
    await f.va
    T.listo = true
    if (quieto) T.pinta(0)
  }

  /** Lo que lleva el ticket: `{ t, c, peso, tope }`. Cada texto se parte en los renglones que lo hagan verse grande. */
  T.pon = (bloques) => {
    Object.assign(T, { bloques }, acomoda(bloques, letra))
    if (quieto) (T.sale = T.largo), T.pinta(0)
  }

  /** Los renglones, con el papel empezando en (iz, y0) y `an` de ancho. */
  const pintaFilas = (iz, y0, an, y1, desde = 0) => pinta(x, T.filas, iz, y0, an, quieto ? 3 : T.reloj, { hasta: y1, desde })
  /** El papel: amarillo, con el doblez de arriba. */
  function papel(iz, y0, an, alto, dientes) {
    const g = x.createLinearGradient(0, y0, 0, y0 + alto)
    g.addColorStop(0, '#ffcf45')
    g.addColorStop(0.3, AMARILLO)
    g.addColorStop(1, '#fbc022')
    x.fillStyle = g
    x.beginPath()
    x.moveTo(iz, y0)
    x.lineTo(iz + an, y0)
    x.lineTo(iz + an, y0 + alto)
    if (dientes) for (let i = 24; i > 0; i--) x.lineTo(iz + ((i - 0.5) / 24) * an, y0 + alto + an * 0.021), x.lineTo(iz + ((i - 1) / 24) * an, y0 + alto)
    else x.lineTo(iz, y0 + alto)
    x.closePath()
    x.fill()
    x.shadowColor = 'transparent'
    const d = x.createLinearGradient(0, y0, 0, y0 + an * 0.12)
    d.addColorStop(0, 'rgb(120 70 0 / .2)')
    d.addColorStop(0.5, 'rgb(255 255 255 / .2)')
    d.addColorStop(1, 'rgb(255 255 255 / 0)')
    x.fillStyle = d
    x.fillRect(iz, y0, an, an * 0.12)
  }

  /** Cómo va el ticket desde que se corta hasta que queda enfrente: su centro, su ancho y su giro. */
  const pose = () => {
    const { W, H, f } = T, y1 = f.oy + f.y * f.h * f.s, iz = f.papel[0] * f.w * f.s, an = f.an
    const q = quieto ? 1 : entre((T.reloj - T.corte - 0.08) / 0.98), e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2
    const an2 = T.alta ? min(W * 0.62, (T.hueco * 0.862) / T.largo) : min(W * 0.31, (H * 0.86) / T.largo)
    return {
      e,
      a: mezcla(an, an2, e) * (1 + 0.06 * sin(PI * q)),
      cx: mezcla(iz + an / 2, T.alta ? W * 0.5 : W * 0.24, e),
      cy: mezcla(y1 - (T.largo * an) / 2, T.alta ? T.hueco * 0.535 : H * 0.5, e) - sin(PI * q) * H * 0.05,
      g: (T.alta ? -0.03 : -0.04) * e + sin(PI * q) * 0.1 + (quieto ? 0 : sin(T.reloj * 0.9) * 0.007 * e),
    }
  }
  /** Ya cortado, dónde va el pedazo que dice `t`: su centro y su ancho en pixeles de la ventana, y su giro. De ahí se arranca. */
  T.pedazo = (t) => {
    const i = T.corte < 0 || !T.f?.img ? -1 : (T.bloques || []).findIndex((b) => b.t === t)
    if (i < 0) return null
    const { a, cx, cy, g } = pose(), y = ((T.tramos[i][0] + T.tramos[i][1] - T.largo) / 2) * a, r = lienzo.getBoundingClientRect()
    return { x: r.left + cx - y * sin(g), y: r.top + cy + y * Math.cos(g), an: a, giro: g }
  }

  T.pinta = (dt) => {
    if (!T.listo || !T.f?.img) return
    const f = T.f, { W, H } = T, s = f.s
    T.reloj += dt
    x.setTransform(T.d, 0, 0, T.d, 0, 0)
    x.imageSmoothingQuality = 'medium'
    // solo cambia por donde anda el papel: lo demás se pinta una vez
    const llego = T.corte >= 0 && T.reloj - T.corte > 1.4, donde = T.corte < 0 ? 'imprime' : llego ? 'enfrente' : ''
    x.save()
    if (donde && donde === T.donde) {
      const an = T.alta ? min(W * 0.62, (T.hueco * 0.862) / T.largo) : min(W * 0.31, (H * 0.86) / T.largo), al = T.largo * an, a = (an + al * 0.06) / 2 + 100, b = (al + an * 0.06) / 2 + 110
      x.beginPath()
      if (llego) x.rect((T.alta ? W * 0.5 : W * 0.24) - a, (T.alta ? T.hueco * 0.535 : H * 0.5) - b, a * 2, b * 2)
      else x.rect(f.papel[0] * f.w * s - 80, 0, f.an + 160, f.oy + f.led[1] * f.h * s + f.an * 0.17)
      x.clip()
    }
    T.donde = donde
    // la pared sigue para arriba y la impresora para abajo, del color en que se quedó la foto
    if (f.oy > 0) x.drawImage(f.arriba, 0, 0, f.w * s, f.oy + 1)
    if (f.oy + f.h * s < H) x.drawImage(f.abajo, 0, f.oy + f.h * s - 1, f.w * s, H - f.oy - f.h * s + 2)
    x.drawImage(f.img, 0, f.oy, f.w * s, f.h * s)

    // el papel sale a jalones, como en cualquier impresora
    const falta = T.largo - T.sale, imprime = Math.abs(falta) > 0.004 && T.corte < 0
    T.sale = !imprime ? T.largo : falta > 0 ? min(T.largo, T.sale + dt * 1.5) : max(T.largo, T.sale - dt * 3.4)
    const PASO = 0.06, va = imprime && falta > 0 ? (floor(T.sale / PASO) + frena(((T.sale / PASO) % 1) * 1.7)) * PASO : T.sale

    // el foquito: respira, y mientras imprime parpadea
    const [lx, ly] = [f.led[0] * f.w * s, f.oy + f.led[1] * f.h * s], R = f.an * 0.16, br = imprime ? (floor(T.reloj * 14) % 2 ? 1 : 0.1) : 0.45 + 0.45 * sin(T.reloj * 2.1), gr = x.createRadialGradient(lx, ly, 0, lx, ly, R)
    gr.addColorStop(0, `rgb(90 255 140 / ${0.5 * br})`)
    gr.addColorStop(1, 'rgb(40 255 110 / 0)')
    x.fillStyle = gr
    x.fillRect(lx - R, ly - R, 2 * R, 2 * R)
    if (!T.filas.length) return x.restore()

    const y1 = f.oy + f.y * f.h * s, iz = f.papel[0] * f.w * s, an = f.an
    if (T.corte < 0) {
      const y0 = y1 - va * an
      x.save()
      x.beginPath()
      x.rect(0, 0, W, y1)
      x.clip()
      x.shadowColor = 'rgb(0 6 50 / .42)'
      x.shadowBlur = 34 * T.d
      x.shadowOffsetX = -14 * T.d
      x.shadowOffsetY = 10 * T.d
      const arriba = max(y0, -an * 0.3)
      papel(iz, arriba, an, y1 - arriba + 40)
      pintaFilas(iz, y0, an, y1)
      x.restore()
      x.restore()
      return
    }
    // se corta y viene al frente, completo
    const { e, a, cx, cy, g } = pose()
    x.save()
    x.translate(cx, cy)
    x.rotate(g)
    x.shadowColor = `rgb(0 6 50 / ${0.42 + 0.14 * e})`
    x.shadowBlur = mezcla(34, 62, e) * T.d
    x.shadowOffsetX = mezcla(-14, -24, e) * T.d
    x.shadowOffsetY = mezcla(10, 38, e) * T.d
    papel(-a / 2, (-T.largo * a) / 2, a, T.largo * a, true)
    pintaFilas(-a / 2, (-T.largo * a) / 2, a, H * 2, -H * 2)
    x.restore()
    x.restore()
  }
  /** Corta el ticket y lo trae al frente. */
  T.corta = () => {
    T.sale = T.largo
    T.corte = T.reloj
    if (quieto) T.pinta(0)
  }
  T.pega = () => (T.corte = -1)

  // corre mientras esté en la página
  let antes = 0, turno = 0
  const dedo = matchMedia('(pointer: coarse)').matches
  const da = (t) => {
    if (!lienzo.isConnected) return removeEventListener('resize', T.mide)
    requestAnimationFrame(da)
    if (dedo && T.sale === T.largo && T.corte < 0 && ++turno % 2) return // quieta, en el teléfono va a la mitad de cuadros
    T.pinta(min(0.05, (t - antes) / 1000))
    antes = t
  }
  addEventListener('resize', T.mide)
  await T.mide()
  if (!quieto) requestAnimationFrame((t) => ((antes = t), da(t)))
  return T
}
