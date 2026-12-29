// Las pantallas que trabajan: conforme se baja, en cada una pasa lo que el sistema hace. Se dibujan con
// `k` de 0 a 1, así van para adelante y para atrás con el dedo.
import { textura } from './motor/gl.js'
import { entre, suave } from './escena.js'

const W = 640, TOPE = 98, PIE = 30 // arriba va la hora y la muesca; abajo, la rayita
let H = 1257 // lo que queda para el sistema: cambia con la forma de cada celular
const HORA = { 'whatsapp/auto': '11:48', 'agenda/calendario': '9:02', 'inventario/existencias': '7:35', 'caja/corte': '11:55', 'whatsapp/reporte': '10:30' }
const M = 52 // margen
const brinca = (x) => ((x = entre(x) - 1), 1 + 2.7 * x ** 3 + 1.7 * x * x)

function pincel(x) {
  const T = {
    x,
    caja(a, b, w, h, r, c) {
      x.fillStyle = c
      x.beginPath()
      x.roundRect(a, b, w, h, r)
      x.fill()
    },
    /** Pinta toda la pantalla, y se acuerda de qué color va la hora. */
    fondo(c, tinta = '#fff') {
      T.tinta = T.pie = tinta
      T.caja(-2, -TOPE - 2, W + 4, H + TOPE + PIE + 4, 0, c)
    },
    /** La hora, la señal y la pila, y la rayita de abajo. */
    marco(hora) {
      const c = T.tinta, y = 53 - TOPE, d = W - 46
      T.letra(hora, 50, y, 36, c, { aire: 0 })
      ;[10, 15, 21, 27].forEach((h, i) => T.caja(d - 112 + i * 10, y - h, 6, h, 2, c))
      T.caja(d - 60, y - 26, 52, 27, 9, c)
      T.caja(d - 6, y - 18, 5, 11, 2, c)
      x.globalAlpha = 0.85
      T.caja(W / 2 - 105, H + PIE - 21, 210, 10, 5, T.pie)
      x.globalAlpha = 1
    },
    letra(t, a, b, s, c, { al = 'left', max = 0, aire = -0.02 } = {}) {
      x.font = `${s}px "Soma Orbita"`
      x.letterSpacing = `${aire * s}px`
      if (max && x.measureText(t).width > max) x.font = `${(s *= max / x.measureText(t).width)}px "Soma Orbita"`
      x.fillStyle = c
      x.textAlign = al
      x.fillText(t, a, b)
      return x.measureText(t).width
    },
    /** Parte un texto en renglones que quepan en `w`. */
    parte(t, s, w) {
      x.font = `${s}px "Soma Orbita"`
      x.letterSpacing = `${-0.02 * s}px`
      const r = ['']
      for (const p of t.split(' ')) {
        const q = r[r.length - 1] ? `${r[r.length - 1]} ${p}` : p
        if (x.measureText(q).width > w) r.push(p)
        else r[r.length - 1] = q
      }
      return r
    },
    /** Lo que se pinta adentro brota desde el punto (a, b). */
    brota(k, a, b, f, chico = 0.6) {
      if (k <= 0) return
      const s = chico + (1 - chico) * brinca(k)
      x.save()
      x.globalAlpha *= suave(k * 2.4)
      x.translate(a, b)
      x.scale(s, s)
      x.translate(-a, -b)
      f()
      x.restore()
    },
  }
  return T
}

/** Una plática: van brotando los mensajes y los de antes se recorren para arriba. */
function platica(T, k, l, { fondo, mio, miT, suyo, suT, arriba, abajo }) {
  const { x } = T, S = 47, PAD = 27
  T.fondo(fondo, arriba[2])
  const y0 = H - 178, paso = 1 / (l.length + 0.6)
  const alto = l.map((m) => T.parte(m.t, S, W * 0.64).length * S * 1.12 + PAD * 2 - 8)
  let y = y0
  for (let i = l.length - 1; i >= 0; i--) {
    const q = entre((k - i * paso) / (paso * 0.62)), e = suave(q)
    y -= (alto[i] + 20) * e
    if (q <= 0) continue
    const m = l[i], r = T.parte(m.t, S, W * 0.64)
    x.font = `${S}px "Soma Orbita"`
    const w = Math.max(...r.map((t) => x.measureText(t).width)) + PAD * 2 + 6, a = m.yo ? W - M + 14 - w : M - 14
    T.brota(q, m.yo ? a + w : a, y + alto[i], () => {
      T.caja(a, y, w, alto[i], [38, 38, m.yo ? 10 : 38, m.yo ? 38 : 10], m.yo ? mio : suyo)
      r.forEach((t, j) => T.letra(t, a + PAD + 2, y + PAD + S * 0.82 + j * S * 1.12, S, m.yo ? miT : suT))
    })
  }
  // la orilla de arriba tapa lo que ya subió
  T.caja(-2, -TOPE, W + 4, TOPE + 150, 0, fondo)
  T.letra(arriba[0], M, 98, 50, arriba[2])
  T.letra(arriba[1], W - M, 98, 50, arriba[2], { al: 'right' })
  T.caja(-2, H - 160, W + 4, 160 + PIE + 2, 0, fondo)
  T.brota(entre((k - 0.84) / 0.12), M, H - 60, () => T.letra(abajo, M, H - 66, 50, arriba[2], { max: W - 2 * M }), 0.9)
}

const DIBUJA = {
  'whatsapp/auto': (T, k) =>
    platica(
      T,
      k,
      [{ t: '¿Siguen abiertos?' }, { t: 'Sí, hasta las 12', yo: 1 }, { t: '¿Y mañana?' }, { t: 'Mañana desde las 9. ¿Le aparto un lugar?', yo: 1 }, { t: 'Sí, a las 10' }, { t: 'Listo, a las 10', yo: 1 }],
      { fondo: '#0b9b57', mio: '#04301b', miT: '#fff', suyo: '#fff', suT: '#0c1a12', arriba: ['Mensajes', '11:48 pm', '#fff'], abajo: 'Se contestó solo' },
    ),
  'agenda/calendario': (T, k) => {
    const { x } = T
    T.fondo('#7ccaff', '#04203a')
    T.letra('Sábado', M, 112, 62, '#04203a')
    T.letra('14', W - M, 112, 62, '#04203a', { al: 'right' })
    const filas = [['9:00', 'Martín'], ['10:00', 'Luis'], ['11:00', 'Jorge'], ['12:00', 'Iván'], ['1:00', 'Toño']]
    const cae = suave((k - 0.16) / 0.12), sale = suave((k - 0.3) / 0.14), entra = entre((k - 0.72) / 0.16)
    filas.forEach(([h, n], i) => {
      const y = 176 + i * 132, este = i === 1
      T.caja(M - 14, y, W - 2 * M + 28, 114, 34, este ? '#ffffff30' : '#ffffff70')
      if (!este) {
        T.letra(h, M + 14, y + 76, 54, '#04203a')
        T.letra(n, W - M - 14, y + 76, 54, '#04203a', { al: 'right' })
        return
      }
      x.save()
      x.globalAlpha = 1 - sale
      x.translate(sale * 90, 0)
      T.caja(M - 14, y, W - 2 * M + 28, 114, 34, cae > 0.5 ? '#04203a' : '#ffffff70')
      T.letra(h, M + 14, y + 76, 54, cae > 0.5 ? '#fff' : '#04203a')
      T.letra(cae > 0.5 ? 'Canceló' : n, W - M - 14, y + 76, 54, cae > 0.5 ? '#fff' : '#04203a', { al: 'right' })
      x.restore()
      if (sale > 0.5 && entra <= 0) T.letra(h, M + 14, y + 76, 54, '#04203a80')
      T.brota(entra, W / 2, y + 57, () => {
        T.caja(M - 14, y, W - 2 * M + 28, 114, 34, '#ffc629')
        T.letra(h, M + 14, y + 76, 54, '#17120a')
        T.letra('Saúl', W - M - 14, y + 76, 54, '#17120a', { al: 'right' })
      }, 0.8)
    })
    T.brota(entre((k - 0.44) / 0.12), M, H - 230, () => {
      T.caja(M - 14, H - 270, 440, 152, [38, 38, 38, 10], '#04203a')
      T.letra('Se abrió un lugar', M + 18, H - 208, 45, '#fff')
      T.letra('a las 10, ¿va?', M + 18, H - 154, 45, '#fff')
    })
    T.brota(entre((k - 0.58) / 0.1), W - M, H - 60, () => {
      T.caja(W - M - 200, H - 104, 214, 84, [38, 38, 10, 38], '#fff')
      T.letra('Sí, voy', W - M - 174, H - 48, 45, '#04203a')
    })
  },
  'inventario/existencias': (T, k) => {
    T.fondo('#0c0d11', '#f3f0e8')
    T.letra('Lo que hay', M, 112, 62, '#f3f0e8')
    const gasta = suave(k / 0.36), l = [['Leche', 0.86 - 0.76 * gasta, Math.round(24 - 21 * gasta)], ['Harina', 0.78 - 0.12 * gasta, Math.round(31 - 5 * gasta)], ['Café', 0.62 - 0.3 * gasta, Math.round(18 - 9 * gasta)]]
    l.forEach(([n, v, q], i) => {
      const y = 196 + i * 186, mal = v < 0.2
      T.letra(n, M, y + 44, 52, '#f3f0e8')
      T.letra(`${q}`, W - M, y + 44, 52, mal ? '#ff5a4d' : '#f3f0e8', { al: 'right' })
      T.caja(M, y + 68, W - 2 * M, 62, 20, '#ffffff1c')
      T.caja(M, y + 68, Math.max(34, (W - 2 * M) * v), 62, 20, mal ? '#ff3b2e' : ['#fff', '#8fe5c1', '#ffc629'][i])
    })
    const e = suave((k - 0.42) / 0.18), y = H - 392 * e
    T.caja(0, y, W, 420 + PIE + 40, [44, 44, 0, 0], '#ffc629')
    if (e > 0.9) T.pie = '#17120a' // la rayita queda sobre lo amarillo; la hora sigue arriba, sobre lo negro
    T.letra('Hay que pedir', M, y + 88, 52, '#17120a')
    ;[['Leche', '24'], ['Café', '12']].forEach(([n, q], i) =>
      T.brota(entre((k - 0.6 - i * 0.07) / 0.1), M, y + 180 + i * 84, () => {
        T.letra(n, M, y + 180 + i * 84, 58, '#17120a')
        T.letra(q, W - M, y + 180 + i * 84, 58, '#17120a', { al: 'right' })
      }, 0.85),
    )
    T.brota(entre((k - 0.84) / 0.1), W / 2, y + 330, () => T.caja(M - 10, y + 296, W - 2 * M + 20, 0, 0, '#0000'), 1)
  },
  'caja/corte': (T, k) => {
    const { x } = T
    T.fondo('#f3f0e8', '#17120a')
    T.letra('Corte de hoy', M, 112, 62, '#17120a')
    const l = [['Efectivo', 4180], ['Terminal', 3920], ['Hielo', -120], ['Cambio', -500]]
    let t = 0
    l.forEach(([n, v], i) => {
      const q = entre((k - 0.06 - i * 0.11) / 0.1), y = 236 + i * 110
      t += v * suave(q)
      T.brota(q, M, y, () => {
        T.letra(n, M, y, 54, '#17120a')
        T.letra(`${v < 0 ? '−' : ''}$${Math.abs(v).toLocaleString('es-MX')}`, W - M, y, 54, v < 0 ? '#e3241d' : '#17120a', { al: 'right' })
        T.caja(M, y + 32, W - 2 * M, 5, 3, '#17120a22')
      }, 0.94)
    })
    T.letra(`$${Math.round(t).toLocaleString('es-MX')}`, M, 790, 138, '#17120a', { max: W - 2 * M, aire: -0.035 })
    const e = suave((k - 0.62) / 0.2)
    if (e > 0) {
      // la buena noticia sube desde abajo, con el borde redondo
      const y = H - (H - 846) * e
      x.save()
      T.caja(0, y, W, H, [44, 44, 0, 0], '#0b9b57')
      T.letra('Cuadra', M, y + 186, 158, '#fff', { max: W - 2 * M, aire: -0.035 })
      x.restore()
    }
  },
  'whatsapp/reporte': (T, k) => {
    T.fondo('#0a4bff')
    T.letra('Hoy', M, 112, 62, '#fff')
    T.letra('10:30 pm', W - M, 112, 62, '#fff', { al: 'right' })
    const v = [0.22, 0.3, 0.52, 0.94, 0.7, 0.4, 0.58, 0.82, 0.36], w = (W - 2 * M - 8 * 12) / 9
    v.forEach((q, i) => {
      const h = 330 * q * brinca((k - i * 0.025) / 0.2)
      if (h > 4) T.caja(M + i * (w + 12), 540 - h, w, h, 12, i === 3 ? '#ffc629' : '#ffffff55')
    })
    ;[['Ventas', '63'], ['Lo que más', 'Pastor'], ['Clientes nuevos', '8'], ['Falta', 'Limón']].forEach(([n, q], i) =>
      T.brota(entre((k - 0.34 - i * 0.13) / 0.12), M, 660 + i * 144, () => {
        const y = 660 + i * 144
        T.letra(n, M, y, 52, '#ffffffc4')
        T.letra(q, W - M, y, 58, i === 3 ? '#ffc629' : '#fff', { al: 'right' })
        T.caja(M, y + 36, W - 2 * M, 5, 3, '#ffffff30')
      }, 0.94),
    )
  },
}

/** Una pantalla viva: `pinta(k)` la dibuja y la sube a la tarjeta de video, solo si cambió. */
export function creaViva(gl, ruta, { forma = 2.16 } = {}) {
  const c = document.createElement('canvas'), alto = W * forma, x = c.getContext('2d'), T = pincel(x), tex = textura(gl)
  let antes = -1, e = 0
  return {
    tex,
    lienzo: c,
    /** `ancho`: cuántos puntos mide esa pantalla en el lienzo. Más grande nada más cuesta. */
    mide(ancho) {
      const q = entre((ancho * 1.3) / W, 0.3, 1)
      if (Math.abs(q - e) < 0.02) return
      e = q
      c.width = Math.round(W * e)
      c.height = Math.round(alto * e)
      const k = antes
      antes = -1
      this.pinta(Math.max(0, k))
    },
    pinta(k) {
      k = Math.round(entre(k) * 240) / 240
      if (k === antes || !e) return
      antes = k
      H = alto - TOPE - PIE
      x.setTransform(e, 0, 0, e, 0, TOPE * e)
      DIBUJA[ruta](T, k)
      T.marco(HORA[ruta])
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
    },
  }
}

/** Lo que mide, en anchos, lo que va arriba y abajo de una página abierta en el celular. */
export const BARRA = { arriba: 0.128 }
/** La hora y la barra del navegador, para poner una página en un celular. Se pinta una sola vez. */
export function pintaBarra(gl, nombre, forma, i) {
  const c = document.createElement('canvas'), h = Math.round(W * forma), a = Math.round(W * (BARRA.arriba + 1.695))
  c.width = W
  c.height = h
  const x = c.getContext('2d'), T = pincel(x), tex = textura(gl, { mip: true })
  x.fillStyle = '#0b0c0f'
  x.fillRect(0, 0, W, h)
  T.tinta = T.pie = '#fff'
  x.translate(0, TOPE - 14)
  H = h - TOPE - PIE + 14
  T.marco(['10:24', '1:07', '6:45', '9:12'][i % 4])
  x.setTransform(1, 0, 0, 1, 0, 0)
  const alto = Math.min(92, (h - a) * 0.44), y = a + (h - a - alto - 34) / 2 + 2
  T.caja(40, y, W - 80, alto, alto / 2, '#26282e')
  T.letra(nombre, W / 2, y + alto * 0.66, alto * 0.44, '#fff', { al: 'center', max: W - 200 })
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
  gl.generateMipmap(gl.TEXTURE_2D)
  return tex
}

/** La pantalla de quien visita: su nombre en grande, y abajo lo que hace su sistema. */
export function pintaSuya(gl, tex, nombre, que, color = ['#0a4bff', '#fff'], forma = 2.164) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = Math.round(W * forma)
  H = c.height - TOPE - PIE
  const x = c.getContext('2d'), T = pincel(x), d = new Date()
  x.translate(0, TOPE)
  T.fondo(color[0], color[1])
  let s = 150, r
  for (; s > 54; s -= 4) {
    r = T.parte(nombre, s, W - 2 * M)
    x.font = `${s}px "Soma Orbita"`
    if (r.length <= 5 && r.every((t) => x.measureText(t).width <= W - 2 * M) && r.length * s * 0.95 < H * 0.62) break
  }
  r.forEach((t, i) => T.letra(t, M, M + s * 0.84 + i * s * 0.95, s, color[1], { max: W - 2 * M, aire: -0.03 }))
  T.caja(M - 8, H - 190, W - 2 * M + 16, 132, 66, color[1])
  T.letra(que, W / 2, H - 104, 56, color[0], { al: 'center', max: W - 2 * M - 40 })
  if (nombre.trim()) T.marco(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`)
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
  gl.generateMipmap(gl.TEXTURE_2D)
  return c
}
