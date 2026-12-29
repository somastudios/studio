// La tira del diagnóstico: cada cosa que se contesta se imprime en el ticket, en letras que llenan el ancho
// del papel. Al final se corta y queda un póster con lo que le pasa al negocio. La impresora es de Blender
// (herramientas/3d/mostrador.py --cerca y --ranura).
import { AIRE, AMARILLO, ESPACIO, media, mezclas, mide, TINTA, traeLetras, traza } from './cinetica.js'
import { entre, frena, mezcla } from './escena.js'
import { abre } from './motor/gl.js'

const FOTOS = {
  // `papel`: por dónde sale (izquierda y derecha en la ranura y un largo de papel más arriba), en partes de la foto
  ancha: { src: 'impresora', w: 2400, h: 1500, y: 0.9000, papel: [0.1464, 0.3776, 0.1453, 0.3794], led: [0.1487, 0.9235] },
  alta: { src: 'ranura', w: 1200, h: 900, y: 0.652, papel: [0.15127, 0.84873, 0.1449, 0.8551], led: [0.125, 0.72] },
}
const M = 0.06, SEPARA = 0.07, ARRIBA = 0.1
const { min, max, sin, PI, floor } = Math

/** Parte `p` (palabras) en `n` renglones, lo más parejos que se pueda. */
function reparte(p, n, ancho) {
  if (n === 1) return [p.join(' ')]
  let mejor = null
  for (let i = 1; i <= p.length - n + 1; i++) {
    const r = [p.slice(0, i).join(' '), ...reparte(p.slice(i), n - 1, ancho)], w = max(...r.map(ancho))
    if (!mejor || w < mejor.w) mejor = { r, w }
  }
  return mejor.r
}

export async function creaTira(lienzo, base, { quieto = false } = {}) {
  const x = lienzo.getContext('2d'), letra = await traeLetras(base)
  const ancho = (t) => [...t].reduce((q, c) => q + (letra(c) ? mide(letra(c), media) + AIRE : ESPACIO), 0)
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
    const cabe = 1 - 2 * M
    let y = ARRIBA, n = 0
    T.filas = []
    for (const { t, c = TINTA, peso = 1, tope = 0.22 } of bloques) {
      const p = t.trim().split(/\s+/)
      let mejor = null
      for (let k = 1; k <= min(5, p.length); k++) {
        const r = reparte(p, k, ancho), s = min(...r.map((q) => cabe / ancho(q)))
        if (!mejor || (mejor.s < 0.125 && s > mejor.s)) mejor = { r, s }
      }
      for (const r of mejor.r) {
        const s = min(tope, cabe / ancho(r))
        y += s * 0.84
        T.filas.push({ y: y - s * 0.12, s, llena: s < tope, c, peso, j: n++, l: [...r].map((q) => (q === ' ' ? null : letra(q))) })
      }
      y += SEPARA
    }
    T.largo = T.filas.length ? y + 0.06 : 0
    if (quieto) (T.sale = T.largo), T.pinta(0)
  }

  /** Los renglones, con el papel empezando en (iz, y0) y `an` de ancho. */
  function pintaFilas(iz, y0, an, y1, desde = 0) {
    const h = quieto ? 3 : T.reloj
    for (const f of T.filas) {
      const y = y0 + f.y * an
      if (y < desde - an * 0.05 || y - f.s * an > y1) continue
      const [g0, g1] = f.peso ? [600, 900] : [400, 430]
      const ks = f.l.map((l, i) => l && mezclas(62 + 60 * (sin(i * 1.25 + f.j * 2.3 + h * 0.85) * 0.5 + 0.5) ** 2, g0 + (g1 - g0) * (sin(i * 2.05 - f.j * 1.4 - h * 0.55) * 0.5 + 0.5)))
      const ws = f.l.map((l, i) => (l ? mide(l, ks[i]) + AIRE : ESPACIO)), suma = ws.reduce((a, b) => a + b, 0) * f.s, k = f.llena ? (1 - 2 * M) / suma : min(1, (1 - 2 * M) / suma)
      let X = M
      x.fillStyle = f.c
      x.beginPath()
      f.l.forEach((l, i) => {
        if (l) traza(x, l, ks[i], iz + X * an, y, f.s * k * an, f.s * an)
        X += ws[i] * f.s * k
      })
      x.fill()
    }
  }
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
    const q = quieto ? 1 : entre((T.reloj - T.corte - 0.12) / 1.1), e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2
    const an2 = T.alta ? min(W * 0.62, (T.hueco * 0.862) / T.largo) : min(W * 0.31, (H * 0.86) / T.largo), a = mezcla(an, an2, e) * (1 + 0.06 * sin(PI * q))
    const cx = mezcla(iz + an / 2, T.alta ? W * 0.5 : W * 0.24, e), cy = mezcla(y1 - (T.largo * an) / 2, T.alta ? T.hueco * 0.535 : H * 0.5, e) - sin(PI * q) * H * 0.05
    x.save()
    x.translate(cx, cy)
    x.rotate((T.alta ? -0.03 : -0.04) * e + sin(PI * q) * 0.1 + (quieto ? 0 : sin(T.reloj * 0.9) * 0.007 * e))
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
