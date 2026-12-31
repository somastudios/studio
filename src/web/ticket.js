// El ticket: empieza siendo un muro amarillo de letras que se estiran, la cámara se aleja y resulta que es
// papel saliendo de una impresora. En el último renglón va el negocio de quien visita: se imprime conforme
// lo escribe, se corta y vuela hasta enfrente. La foto es de Blender (herramientas/3d/mostrador.py); las
// letras se dibujan aquí, mezclando seis versiones de cada una, así cada quien tiene el ancho que quiera.
import { AIRE, AMARILLO, AZUL, ESPACIO, media, mezclas, mide as mide1, TINTA, traeLetras, traza } from './cinetica.js'
import { entre, frena, mezcla, suave } from './escena.js'
import { abreFoto as abre } from './fila.js'
import { mini } from './minis.js'
import { acomoda as acomodaLetras, pinta as pintaLetras } from './renglones.js'

const FOTOS = {
  ancha: { src: 'mostrador', w: 2400, h: 1500, papel: [1092.6, 322.8, 1377.4, 322.8, 1375.3, 898, 1093.9, 898], arriba: 280, sin: [218, 220, 1357, 779], led: [1084, 913] },
  alta: { src: 'mostrador-c', w: 1200, h: 2200, papel: [429.2, 355.4, 770.8, 355.4, 762.7, 1035.9, 437.3, 1035.9], arriba: 298, sin: [0, 238, 992, 898], led: [425, 1059], cosas: 1460 },
}
const M = 0.05, RENGLON = 0.435 // el margen y el lugar del último renglón, en anchos del papel
const PARED = '#0350b0' // el azul de la pared, mientras llega la foto
const PUNTA = 0.86 // lo que se le deja a la flecha, en tamaños de letra
const { abs, min, max, sin, cos, exp, log, PI, floor } = Math

export async function creaTicket(lienzo, base, filas, frase = 'el que sigue', cabeza = 'ya hay para') {
  const x = lienzo.getContext('2d'), letra = await traeLetras(base), HUECO = 0.17
  const largo = (f) => f.reduce((q, [, t]) => q + [...t].reduce((z, l) => z + mide1(letra(l), media) + AIRE, 0), 0) + (f.length - 1) * HUECO
  const T = { W: 0, H: 0, V: 0, d: 1, listo: false, filas: [], nombre: '', senala: null, mouse: null, corte: -1, fotos: {} }

  /** Baja la foto que toca según la forma de la pantalla. El muro no la espera: sus letras se dibujan solas. */
  T.trae = (q = innerHeight > innerWidth ? 'alta' : 'ancha') => {
    const f = (T.fotos[q] ||= { ...FOTOS[q] })
    mini(f.src).then((c) => ((f.chica ||= c), T.alLlegar?.()))
    return (f.va ||= Promise.all([abre(`${base}${f.src}.webp`), abre(`${base}${f.src}-sin.webp`)]).then(
      ([a, b]) => ((f.vacia = b), (f.img = a), (T.donde = ''), T.alLlegar?.(), T), // en la página quieta nadie más la vuelve a pintar
      () => setTimeout(() => (f.va = null, T.trae(q)), 4000), // se cayó la señal: otra vez
    ))
  }
  T.mide = (d = min(devicePixelRatio || 1, T.tope || 2)) => {
    const q = innerHeight > innerWidth ? 'alta' : 'ancha', f = (T.fotos[q] ||= { ...FOTOS[q] })
    T.trae(q)
    T.f = f
    T.alta = innerHeight > innerWidth
    T.d = d
    T.W = innerWidth
    T.H = lienzo.clientHeight || innerHeight
    T.V = min(T.H, document.querySelector('.fijo')?.offsetHeight || T.H) // lo que se ve con la barra del navegador puesta
    T.donde = ''
    lienzo.width = Math.round(T.W * d)
    lienzo.height = Math.round(T.H * d)
    const [x0, y0, x1, , x2, y2, x3] = f.papel
    f.an = (x1 - x0 + x2 - x3) / 2
    f.V = (y2 - y0) / f.an // cuántos anchos mide de largo
    // los renglones: cada uno llena el ancho, y entre todos llenan el papel menos el último renglón
    // el primero es el principio de la frase, en azul
    let y = 0.02
    const primero = cabeza.split(' ').map((w) => ['', w]), deja = 0
    const l = [{ r: primero, s: (1 - 2 * M) / largo(primero), azul: true, deja }, ...filas.map((r) => ({ r, s: (1 - 2 * M) / largo(r) }))], alto = l.reduce((q, { s }) => q + s * 0.84, 0), k = (f.V - 0.045 - y - RENGLON) / alto
    T.filas = l.map(({ r, s, azul, deja }, j) => {
      const e = min(s, s * k * 1.08), fila = { j, azul, deja, s: e, y: 0.045 + (y += s * 0.84 * k) - s * 0.84 * k * 0.16, l: [], p: [] }
      let i = 0
      for (const [giro, t] of r) {
        fila.p.push({ giro, t, de: i })
        for (const c of t) fila.l.push({ l: letra(c), i: i++, p: fila.p.length - 1 })
      }
      return fila
    })
    // el último es para quien está viendo la página: mientras no escriba su nombre, dice a quién le toca
    const r = frase.split(' ').map((w) => ['sigue', w]), s = (1 - 2 * M) / (largo(r) + PUNTA)
    T.sigue = { j: 99, s, y: f.V - 0.15, l: [], p: [], azul: true, deja: PUNTA }
    for (const [giro, w] of r) {
      T.sigue.p.push({ giro, t: w, de: T.sigue.l.length })
      for (const c of w) T.sigue.l.push({ l: letra(c), i: T.sigue.l.length, p: T.sigue.p.length - 1 })
    }
    // la cámara: pegada al papel, y la foto completa
    f.s1 = max(T.W / min(x1 - x0, x2 - x3), T.H / (y2 - y0)) * 1.004
    const cubre = max(T.W / f.w, T.V / f.h)
    f.s0 = cubre * (T.alta ? 1 : 1.04)
    // en teléfono abajo se escribe: la foto sube hasta que las cosas del mostrador quedan arriba de la caja
    const lh = T.V / f.s0 / 2, caja = document.querySelector('form.falta'), libre = T.alta && caja ? caja.offsetTop - 8 : 0, menu = document.querySelector('.boton--nav')
    const cy = T.alta ? max(lh + 60, libre ? min(f.cosas - (libre - T.V / 2) / f.s0, f.arriba + (T.V / 2 - (menu ? menu.offsetTop + menu.offsetHeight + 7 : 40)) / f.s0) : 0) : min(f.h * 0.5, f.arriba + (T.V / 2 - (menu ? menu.offsetTop + menu.offsetHeight + 8 : 80)) / f.s0) // y la punta del papel, siempre a la vista y abajo del menú
    f.c0 = [entre(f.w / 2, T.W / f.s0 / 2, f.w - T.W / f.s0 / 2), entre(cy, lh, f.h - lh)]
    // el muro, con la cámara pegada al papel: empieza abajo del menú y acaba en «el que sigue», pegado abajo
    const an1 = (x1 - x0) * f.s1
    T.menu = menu ? menu.offsetTop + menu.offsetHeight : 60
    T.tope = (T.menu + (T.alta ? 10 : 6)) / an1
    T.piso = (T.V - (T.alta ? 14 : 20)) / an1
    ventanas.clear()
    T.listo = true
  }
  /**
   * Los giros que caben en el muro empezando por el `k`: siempre renglones completos, estirados lo justo para llenar de
   * «ya hay para» a «el que sigue» (en una ventana ancha y bajita, aplastados: así caben tres). Donde acaba la lista,
   * vuelve a empezar. De cada renglón: `y`, donde se paran sus letras, y `e`, cuánto se estiran.
   */
  const ventanas = new Map(), PASO = 0.84
  function ventana(k) {
    const [cab, ...giros] = T.filas, n = giros.length
    k = ((k % n) + n) % n
    if (ventanas.has(k)) return ventanas.get(k)
    const hueco = T.piso - T.tope, alto = (f) => f.s * PASO * (f === cab ? 1.1 : 1), sig = T.sigue.s * 0.99, van = [cab]
    let suma = alto(cab) + sig
    for (let i = 0; i < n; i++) {
      const f = giros[(k + i) % n]
      if (hueco / (suma + alto(f)) < (T.alta ? 0.93 : 0.7)) break
      van.push(f)
      suma += alto(f)
    }
    const e = min(1.16, hueco / suma), l = new Map()
    let y = T.tope
    for (const f of van) (l.set(f, { y: y + f.s * PASO * 0.86 * e, e }), (y += alto(f) * e))
    l.set(T.sigue, { y: T.piso - T.sigue.s * 0.235 * e, e })
    ventanas.set(k, l)
    return l
  }
  /** Dónde va cada renglón a los `hace` segundos de llegar: el papel avanza a jalones, un renglón cada vez. */
  function acomoda(hace, aleja) {
    const cada = T.alta ? 3.4 : 2.6, q = T.quieto ? 0 : max(0, hace - 1.2) / cada, k = floor(q), u = suave(((q % 1) - (1 - 0.42 / cada)) / (0.42 / cada)), a = ventana(k), b = ventana(k + 1), v = suave(aleja / 0.42)
    for (const f of T.filas) {
      const p = a.get(f), s = b.get(f), alto = f.s * PASO
      let y = f.y, e = 1, o = 0
      if (p && s) (y = mezcla(p.y, s.y, u)), (e = mezcla(p.e, s.e, u)), (o = 1)
      else if (p) (y = p.y - alto * 0.3 * u), (e = p.e), (o = 1 - suave(u / 0.35)) // el que se va se quita antes de moverse
      else if (s) (y = s.y + alto * 0.3 * (1 - u)), (e = s.e), (o = suave((u - 0.55) / 0.45))
      f.yv = o || v ? mezcla(o ? y : f.y, f.y, v) : f.y
      f.e = mezcla(e, 1, v)
      f.o = max(o, suave((v - 0.74) / 0.26)) // los que no cabían salen cuando los demás ya les hicieron lugar
    }
    const p = a.get(T.sigue), s = b.get(T.sigue)
    T.sigue.yv = mezcla(p.y, s.y, u)
    T.sigue.e = mezcla(mezcla(p.e, s.e, u), 1, v)
  }

  /** `baja`: cuánto se ha recorrido el papel de arriba abajo; `aleja`: de pegada al papel a la foto completa. */
  const camara = (baja, aleja) => {
    const f = T.f, [x0, y0, x1, , , y2] = f.papel, s = exp(mezcla(log(f.s1), log(f.s0), aleja)), v = suave(aleja)
    const medio = T.H / f.s1 / 2, py = mezcla(min(y0 + medio, (y0 + y2) / 2), max(y2 - medio, (y0 + y2) / 2), baja), px = (x0 + x1) / 2
    return { s, ox: T.W / 2 + v * (px - f.c0[0]) * f.s0 - px * s, oy: T.H / 2 + v * ((T.V - T.H) / 2 + (py - f.c0[1]) * f.s0) - py * s }
  }

  /** Dibuja un renglón en `c`: cada letra con su ancho, y entre todas llenan el papel. `y` es donde se paran. */
  function renglon(c, f, iz, an, y, reloj, e = 1) {
    const m = T.toca2, R = 0.17, yv = f.yv ?? f.y, cerca = m && Math.abs(yv - f.s * 0.3 - m[1]) < R * 2.2
    let suma = 0, antes = 0, fuerte = 0
    for (const q of f.l) {
      const o = sin(q.i * 1.25 + f.j * 2.3 + reloj * 0.85) * 0.5 + 0.5, g = sin(q.i * 2.05 - f.j * 1.4 - reloj * 0.55) * 0.5 + 0.5
      let a = cerca ? exp(-(((q.cx || 0) - m[0]) ** 2 + (yv - f.s * 0.3 - m[1]) ** 2) / (R * R)) : 0
      if (T.senala && f.p[q.p].giro === T.senala) a = max(a, 0.9)
      q.c = (q.c || 0) + (a - (q.c || 0)) * 0.2
      q.k = mezclas(mezcla(62 + 62 * o * o, 125, q.c), mezcla(420 + 470 * g, 900, q.c))
      q.w = mide1(q.l, q.k) + AIRE
      suma += q.w
    }
    const k = (1 - 2 * M) / ((suma + (f.p.length - 1) * HUECO + (f.deja || 0)) * f.s)
    // la palabra que se señala va aparte, de azul
    let X = M
    for (const azul of [false, true]) {
      if (azul && !fuerte) break
      X = M
      antes = 0
      c.fillStyle = azul ? AZUL : TINTA
      c.beginPath()
      for (const q of f.l) {
        if (q.p !== antes) (X += HUECO * f.s * k), (antes = q.p)
        const p = f.p[q.p], si = f.azul || T.senala === p.giro
        if (p.de === q.i) p.x0 = X
        q.cx = X + (q.w * f.s * k) / 2
        if (si) fuerte++
        if (si === azul) traza(c, q.l, q.k, iz + X * an, y, f.s * k * an, f.s * an * e)
        X += q.w * f.s * k
        p.x1 = X
      }
      c.fill()
    }
    return X + f.deja * f.s * k
  }
  /**
   * «el que sigue»: como en la fila de las tortillas. El muro llena la pantalla y parecería que ahí acaba la página, así
   * que va pegado abajo, con su flecha; ya de lejos se queda en su lugar, al final del papel, y la flecha se vuelve el
   * punto que espera el nombre.
   */
  const pegado = (en) => {
    const [iz, de, y0] = en(T.sigue.y), an0 = de - iz, f = T.sigue
    return [min(y0, T.V - (T.alta ? 14 : 20) - f.s * an0 * 0.235 * (f.e ?? 1)), y0, an0]
  }
  function espera(en, reloj, tiempo, aleja) {
    const f = T.sigue, a0 = en(0)[2], [y, y0, an0] = pegado(en)
    if (y - f.s * an0 > T.H) return
    const [iz, de] = en((f.y * (y - a0)) / (y0 - a0)), an = de - iz, e = f.e ?? 1, S = f.s * an * e
    if (y < y0 - 0.5 && aleja > 0.004) {
      // las letras del muro pasan por debajo
      const a = y - S * 0.93, g = x.createLinearGradient(0, a - S * 0.16, 0, a)
      g.addColorStop(0, 'rgb(255 198 41 / 0)')
      g.addColorStop(1, AMARILLO)
      x.globalAlpha = suave(aleja * 6)
      x.fillStyle = g
      x.fillRect(iz, a - S * 0.16, an, T.H - a + S * 0.16)
      x.globalAlpha = 1
    }
    const X = iz + renglon(x, f, iz, an, y, reloj, e) * an, v = suave((aleja - 0.1) / 0.4), alto = S * 0.66, m = X - S * 0.31
    if (v < 1) {
      // brinca hacia abajo, se detiene y vuelve a brincar
      const q = (reloj % 1.9) / 1.9, b = T.quieto || q > 0.55 ? 0 : sin((q / 0.55) * PI) ** 2, k = 1 - v, c = y - alto * 0.5 + b * alto * 0.2
      x.strokeStyle = AZUL
      x.lineWidth = S * 0.155 * k
      x.lineCap = x.lineJoin = 'round'
      x.beginPath()
      x.moveTo(m, c - alto * 0.5 * k)
      x.lineTo(m, c + alto * 0.44 * k)
      x.moveTo(m - S * 0.235 * k, c + alto * 0.1 * k)
      x.lineTo(m, c + alto * 0.46 * k)
      x.lineTo(m + S * 0.235 * k, c + alto * 0.1 * k)
      x.stroke()
    }
    if (v > 0) {
      const late = T.quieto ? 1 : suave(sin(tiempo * 4.6) * 1.6 + 0.9)
      x.globalAlpha = 0.14 + 0.86 * late
      x.fillStyle = AZUL
      x.beginPath()
      x.arc(m, y - S * 0.2, S * 0.2 * v, 0, 7)
      x.fill()
      x.globalAlpha = 1
    }
  }
  /**
   * Los renglones, en un papel cuya orilla izquierda, derecha y altura en cada `v` dice `en`. De cerca, en compu,
   * se dibujan directo. Lo demás del tiempo cada renglón vive en su tira y se turnan: en cada cuadro solo se
   * vuelve a dibujar la cuarta parte (más los que están junto al cursor), y las tiras nada más se ponen.
   */
  function renglones(en, reloj, sube = 0, directo = false, lejos = false) {
    // las tiras miden lo que se van a ver: de cerca, el ancho de la pantalla; de lejos, el del ticket
    const w = Math.round((T.alta && !lejos ? T.W : T.f.an * T.f.s0 * (T.alta ? 1.7 : 2)) * T.d), m = T.toca2, toca = (T.turno = ((T.turno || 0) + 1) % 4), ven = []
    // el renglón que se va metiendo debajo de «el que sigue» se desvanece completo: no deja puntos ni acentos sueltos
    const [yp, y0, an0] = T.nombre || sube ? [0, 0, 0] : pegado(en), hasta = yp < y0 - 0.5 ? yp - T.sigue.s * an0 * 0.8 * (T.sigue.e ?? 1) : Infinity
    for (const f of T.filas) {
      const [iz, de, y] = en((f.yv ?? f.y) - sube), an = de - iz, S = f.s * an, ve = (f.o ?? 1) * suave(1 - (y - hasta) / (S * 0.26))
      if (ve <= 0 || y < -an * 0.1 || y - S > T.H * 2) continue
      if (directo) {
        const v = x.globalAlpha
        x.globalAlpha = v * ve
        if (y - S < T.H) renglon(x, f, iz, an, y, reloj, f.e ?? 1)
        x.globalAlpha = v
        f.lista = false
        continue
      }
      ven.push([f, iz, an, y, ve])
      // cada quien en su propio lienzo: así ponerlo no obliga a copiar los demás
      const h = (f.hoja ||= document.createElement('canvas'))
      // cambia de medida cuando le toca su turno, para que no sean todas en el mismo cuadro
      if (h.width !== w && (!f.lista || f.j % 4 === toca)) (h.width = w), (h.height = Math.ceil(f.s * w * 1.3)), (f.lista = false)
      const w1 = h.width
      const suyo = f.p.some((p) => p.giro === T.senala)
      if (!f.lista || f.j % 4 === toca || suyo || f.tuvo || (m && Math.abs((f.yv ?? f.y) - m[1]) < 0.3)) {
        const c = h.getContext('2d')
        c.clearRect(0, 0, w1, h.height)
        renglon(c, f, 0, w1, f.s * w1 * 0.98, reloj)
        f.lista = true
      }
      f.tuvo = suyo
    }
    for (const [f, iz, an, y, ve] of ven) {
      const e = f.e ?? 1, v = x.globalAlpha
      x.globalAlpha = v * ve
      x.drawImage(f.hoja, iz, y - f.s * an * 0.98 * e, an, (f.hoja.height / f.hoja.width) * an * e)
      x.globalAlpha = v
    }
  }

  /** El nombre en uno o dos renglones: como quede más grande. */
  const parte = (n) => {
    const p = n.split(' '), mide = (r) => [...r].reduce((q, c) => q + (letra(c) ? mide1(letra(c), media) + AIRE : ESPACIO), 0) + 0.02
    const tam = (rs) => min(rs.length > 1 ? 0.17 : 0.27, ...rs.map((r) => (1 - 2 * M) / mide(r)))
    let mejor = [n]
    for (let i = 1; i < p.length; i++) {
      const rs = [p.slice(0, i).join(' '), p.slice(i).join(' ')]
      if (rs[1] && tam(rs) > tam(mejor) * 1.12) mejor = rs
    }
    return { rs: mejor, s: tam(mejor) }
  }
  /** El último renglón: el nombre conforme se escribe, y el punto azul que espera. */
  function ultimo(en, reloj, V, tiempo, sube = 0) {
    const { rs, s } = parte(T.nombre), punto = T.corte < 0
    const [iz, de] = en(V - RENGLON * 0.3 - sube), an = de - iz
    T.nace = (T.nace || []).slice(0, T.nombre.length)
    let X = M, y = 0, i = 0
    x.fillStyle = AZUL
    x.beginPath()
    rs.forEach((r, j) => {
      X = M
      y = en(V - 0.115 - (rs.length - 1 - j) * s * 0.9 - (rs.length > 1 ? 0 : 0.05) - sube)[2]
      const ks = [...r].map((_, n) => mezclas(72 + 42 * (sin((i + n) * 1.25 + reloj * 0.85) * 0.5 + 0.5) ** 2, 680 + 220 * (sin((i + n) * 2.05 - reloj * 0.55) * 0.5 + 0.5)))
      const suma = [...r].reduce((q, c, n) => q + (letra(c) ? mide1(letra(c), ks[n]) + AIRE : ESPACIO), 0), f = min(1, (1 - 2 * M - (punto ? 0.04 : 0)) / (suma * s)) // que no se salga del papel
      let n = 0
      for (const c of r) {
        const q = c === ' ' ? null : letra(c)
        // cada letra sale de abajo, como la va dejando la impresora
        const e = T.quieto ? 1 : frena((reloj - (T.nace[i] ??= reloj)) / 0.16)
        if (q) {
          traza(x, q, ks[n], iz + X * an, y, s * f * an, s * an * e)
          X += (mide1(q, ks[n]) + AIRE) * s * f
        } else X += ESPACIO * s * f
        i++
        n++
      }
      i++ // el espacio donde se partió
    })
    x.fill()
    if (!punto) return
    const hay = T.nombre.length, late = T.quieto || (hay && reloj - (T.nace[hay - 1] ?? 0) < 0.5) ? 1 : suave(sin(reloj * 4.6) * 1.6 + 0.9), r = (hay ? max(0.024, s * 0.13) : 0.07) * an
    x.globalAlpha = 0.14 + 0.86 * late
    x.beginPath()
    x.arc(min(iz + (X + 0.02) * an, de - an * 0.02 - r) + r, y - (hay ? r : 0.03 * an), r, 0, 7)
    x.fill()
    x.globalAlpha = 1
  }

  /**
   * Lo suyo (`T.mio`): si en los lugares dijo qué le pasa, el ticket se da la vuelta en el aire y atrás trae su nombre y
   * sus quejas. Si no dijo nada, se queda con la lista de giros y su nombre al final.
   */
  const suyo = () => {
    if (T.suyoDe !== T.mio) (T.suyoDe = T.mio), (T.suyo = T.mio?.length ? acomodaLetras(T.mio, letra) : null)
    return T.suyo
  }
  /** Dónde queda el ticket cortado, ya enfrente: centro, ancho, largo y ladeo. */
  const enfrente = () => {
    // en teléfono, entre el menú y lo que se lee abajo (`T.abajo`)
    const largo = suyo()?.largo || T.f.V + 0.2, a = T.menu + 12, b = (T.abajo || T.V * 0.62) - 14
    return T.alta ? { x: T.W * 0.5, y: (a + b) / 2, largo, an: min(T.W * 0.6, (b - a) / (largo + 0.05)), g: -0.03 } : { x: T.W * 0.73, y: T.H * 0.545, largo, an: min(T.W * 0.3, (T.H * 0.82) / largo), g: 0.05 }
  }

  /**
   * Pinta. `o.aleja` mueve la cámara (de 0, pegada al papel, a 1); `o.hace` son los segundos que lleva el muro a la vista
   * y `o.reloj`, los que llevan andando las letras. Si ya se cortó, `T.corte` es desde cuándo.
   */
  T.pinta = ({ aleja = 1, reloj = 0, tiempo = reloj, hace = 0, sinTicket = false }) => {
    if (!T.listo) return
    acomoda(hace, T.corte >= 0 ? 1 : aleja)
    const f = T.f, c = camara(0, aleja), { s, ox, oy } = c, [x0, y0, x1, , x2, y2, x3] = f.papel
    T.c = c
    x.setTransform(T.d, 0, 0, T.d, 0, 0)
    x.imageSmoothingQuality = 'medium'
    const q = T.corte >= 0 ? tiempo - T.corte : -1
    if (sinTicket) {
      // ya se cortó y va cayendo: la impresora, sin papel
      if (T.donde === 'sin' && f.img) return
      T.donde = f.img && f.vacia ? 'sin' : ''
      x.fillStyle = PARED
      x.fillRect(0, 0, T.W, T.H)
      if (f.img || f.chica) x.drawImage(f.img || f.chica, ox, oy, f.w * s, f.h * s)
      const [a, b, w1, h1] = f.sin
      if (f.vacia) x.drawImage(f.vacia, ox + a * s, oy + b * s, w1 * s, h1 * s)
      return
    }
    // con la cámara quieta solo se vuelve a pintar el pedazo que cambia: el papel y su foquito, o el ticket ya enfrente
    const llego = q > 2.4 || (q >= 0 && T.quieto), donde = q < 0 || llego ? `${s}|${ox}|${oy}|${llego}` : '', quieta = donde && donde === T.donde
    T.donde = donde
    x.save()
    // el pedazo que se vuelve a pintar va en pixeles enteros: a medio pixel, en la orilla se iba juntando una rayita
    const pedazo = (a, b, w, h) => { const r = (v) => Math.round(v * T.d) / T.d; x.rect(r(a), r(b), r(a + w) - r(a), r(b + h) - r(b)) }
    if (quieta) {
      x.beginPath()
      if (llego) {
        const z = enfrente(), al = z.largo * z.an, g = Math.abs(z.g) + 0.02, a = (z.an + al * g) / 2 + 100, b = (al + z.an * g) / 2 + 110
        pedazo(z.x - a, z.y - b, a * 2, b * 2)
      } else pedazo(ox + x3 * s - 60, oy + y0 * s - 8, (x1 - x3) * s + 120, (y2 - y0) * s + 60 * s + 16)
      x.clip()
    }
    // a lo ancho no siempre hay foto: la pared sigue del mismo azul
    // (pegada al papel, el papel la tapa toda: ni se pone)
    const tapada = aleja < 0.002 && q < 0
    if (!tapada) {
      // mientras llega la foto se ve su miniatura, y de ahí se enfoca
      if (!f.img) f.tarde = true
      else if (f.tarde) f.desde ??= tiempo
      const nitida = !f.img ? 0 : f.tarde && !T.quieto ? suave((tiempo - f.desde) / 0.5) : 1
      if (nitida < 1) {
        x.fillStyle = PARED
        x.fillRect(0, 0, T.W, T.H)
        if (f.chica) x.drawImage(f.chica, ox, oy, f.w * s, f.h * s)
        T.donde = '' // todavía cambia toda la foto
      } else f.tarde = false
      if (nitida > 0) {
        x.globalAlpha = nitida
        x.drawImage(f.img, ox, oy, f.w * s, f.h * s)
        x.globalAlpha = 1
      }
      // y si la barra del navegador se esconde, abajo sigue el mostrador
      const fin = oy + f.h * s
      if (fin < T.H && f.img) x.drawImage(f.img, 0, f.h - 3, f.w, 2, ox, fin - 1, f.w * s, T.H - fin + 2)
    }
    const px = (v) => ox + v * s, py = (v) => oy + v * s
    const en = (v) => { const t = v / f.V; return [px(mezcla(x0, x3, t)), px(mezcla(x1, x2, t)), py(mezcla(y0, y2, t))] }
    const pega = 1 - aleja
    if (pega > 0.02 && q < 0) {
      // pegada al papel, el color es exacto: el mismo de la cortina con la que entra
      x.globalAlpha = suave(pega * 1.5)
      x.fillStyle = AMARILLO
      x.fillRect(px(x0) - 1, py(y0), (x1 - x0) * s + 2, (y2 - y0) * s)
      x.globalAlpha = 1
    }
    // el foquito de la impresora respira; al imprimir, parpadea
    const [lx, ly] = f.led, br = q >= 0 && q < 1.1 ? (floor(q * 14) % 2 ? 1 : 0.1) : 0.5 + 0.5 * sin(tiempo * 2.1), gr = x.createRadialGradient(px(lx), py(ly), 0, px(lx), py(ly), 46 * s)
    gr.addColorStop(0, `rgb(90 255 140 / ${0.5 * br})`)
    gr.addColorStop(1, 'rgb(40 255 110 / 0)')
    x.fillStyle = gr
    x.fillRect(px(lx) - 46 * s, py(ly) - 46 * s, 92 * s, 92 * s)

    T.toca2 = null
    if (T.mouse && q < 0) {
      const v = ((T.mouse[1] - oy) / s - y0) / (y2 - y0), [iz, de] = en(v * f.V)
      if (v > -0.05 && v < 1) T.toca2 = [(T.mouse[0] - iz) / (de - iz), v * f.V]
    }
    if (q < 0) {
      renglones(en, reloj, 0, !T.alta && aleja < 0.92, aleja > 0.7)
      T.nombre ? ultimo(en, reloj, f.V, tiempo) : espera(en, reloj, tiempo, aleja)
      x.restore()
      return
    }

    // ── se corta y vuela ──
    // sale otro pedacito de papel, a jalones; luego se corta, brinca y viene a dar enfrente
    const pasos = 5, w = entre(q / 0.8) * pasos, jala = (floor(w) + frena((w % 1) * 1.6)) / pasos * 0.2 * (q < 0.8 ? 1 : 1)
    const va = T.quieto ? 1 : entre((q - 0.94) / 1.15), e = va < 0.5 ? 4 * va ** 3 : 1 - (-2 * va + 2) ** 3 / 2, z = enfrente()
    const mio = suyo(), vuelta = mio ? suave((va - 0.26) / 0.5) : 0, alto = mezcla(f.V + 0.2, z.largo, vuelta), sube = q < 0.8 ? jala : 0.2
    x.globalAlpha = suave((q - 0.1) / 0.9)
    const [a, b, w1, h1] = f.sin
    if (f.vacia) x.drawImage(f.vacia, px(a), py(b), w1 * s, h1 * s)
    x.globalAlpha = 1
    if (va <= 0) {
      // sigue en la impresora: el papel crece por abajo
      const tapa = ([i0, d0, v0], [i1, d1, v1]) => (x.beginPath(), x.moveTo(i0, v0), x.lineTo(d0, v0), x.lineTo(d1, v1), x.lineTo(i1, v1), x.closePath())
      hoja(() => tapa(en(-sube - 0.1), en(f.V)), en(-sube)[2], en(f.V)[2], 0, en(-sube)[0], en(-sube)[1])
      x.save()
      tapa(en(-sube - 0.2), en(f.V))
      x.clip()
      renglones(en, reloj, sube)
      ultimo(en, reloj, f.V, tiempo, sube)
      x.restore()
      x.restore()
      return
    }
    // de su lugar en la impresora a enfrente
    const [i0, d0, v0] = en(-sube), [i1, d1, v1] = en(f.V), an0 = (d0 - i0 + d1 - i1) / 2
    const an = mezcla(an0, z.an, e) * (1 + 0.1 * sin(PI * va)), cx = mezcla((i0 + d0) / 2, z.x, e), cy = mezcla((v0 + v1) / 2, z.y, e) - sin(PI * va) * T.H * 0.07
    const g = mezcla(0, z.g, e) + sin(PI * va) * (T.alta ? -0.1 : 0.16) + (T.quieto ? 0 : sin(tiempo * 0.9) * 0.008 * e)
    x.save()
    x.translate(cx, cy)
    x.rotate(g)
    if (vuelta > 0 && vuelta < 1) x.scale(max(0.015, abs(cos(vuelta * PI))), 1) // se da la vuelta
    x.translate(-an / 2, (-alto * an) / 2)
    const borde = () => {
      x.beginPath()
      x.moveTo(0, 0)
      x.lineTo(an, 0)
      x.lineTo(an, alto * an)
      const n = 22, t = (0.022 * an) // los dientes del corte
      for (let i = n; i > 0; i--) x.lineTo(((i - 0.5) / n) * an, alto * an + t), x.lineTo(((i - 1) / n) * an, alto * an)
      x.closePath()
    }
    x.shadowColor = `rgb(0 8 60 / ${0.5 * e})`
    x.shadowBlur = 60 * e * T.d
    x.shadowOffsetX = -26 * e * T.d
    x.shadowOffsetY = 40 * e * T.d
    hoja(borde, 0, alto * an, e, 0, an)
    if (vuelta > 0.5) pintaLetras(x, mio.filas, 0, 0, an, T.quieto ? 3 : reloj)
    else {
      const recto = (v) => [0, an, v * an]
      renglones(recto, reloj)
      ultimo(recto, reloj, f.V, tiempo)
    }
    x.restore()
    x.restore()
  }

  /** Dónde está el ticket ahorita: en la impresora, o ya enfrente si se cortó. Centro, ancho, largo y ladeo. */
  T.donde1 = () => {
    if (T.corte >= 0) return enfrente()
    const f = T.f, c = camara(0, 1), [x0, y0, x1, , x2, y2, x3] = f.papel, an = ((x1 - x0 + x2 - x3) / 2) * c.s
    return { x: c.ox + ((x0 + x1) / 2) * c.s, y: c.oy + ((y0 + y2) / 2) * c.s, an, largo: f.V, g: 0 }
  }
  /** El ticket recortado, en su propio lienzo y de `an` de ancho: es el que cae hasta la repisa del 1. */
  T.recorta = (an) => {
    const d = T.d, q = T.corte >= 0 ? suyo() : null, largo = q ? q.largo : T.corte >= 0 ? T.f.V + 0.2 : T.f.V, al = largo * an, t = 0.022 * an
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(an * d), height: Math.ceil((al + t) * d) }), z = c.getContext('2d')
    z.scale(d, d)
    const g = z.createLinearGradient(0, 0, an * 0.3, al)
    g.addColorStop(0, '#ffcf45')
    g.addColorStop(0.35, AMARILLO)
    g.addColorStop(1, '#f9bd1d')
    z.fillStyle = g
    z.beginPath()
    z.moveTo(0, 0)
    z.lineTo(an, 0)
    z.lineTo(an, al)
    for (let i = 22; i > 0; i--) z.lineTo(((i - 0.5) / 22) * an, al + t), z.lineTo(((i - 1) / 22) * an, al)
    z.closePath()
    z.fill()
    const o = T.toca2
    T.toca2 = null
    if (q) pintaLetras(z, q.filas, 0, 0, an, 3)
    else for (const f of [...T.filas, ...(T.nombre ? [] : [T.sigue])]) renglon(z, f, 0, an, f.y * an, 3)
    T.toca2 = o
    c.largo = largo
    return c
  }

  /** Una hoja de papel: amarilla, con su sombra a lo largo y el doblez de arriba. */
  function hoja(borde, y0, y1, e, iz, de) {
    const g = x.createLinearGradient(iz, y0, mezcla(iz, de, 0.3), y1)
    g.addColorStop(0, '#ffcf45')
    g.addColorStop(0.35, AMARILLO)
    g.addColorStop(1, mezcla(0, 1, e) > 0.5 ? '#f9bd1d' : '#fbc024')
    x.fillStyle = g
    borde()
    x.fill()
    x.shadowColor = 'transparent'
    const an = de - iz, d = x.createLinearGradient(0, y0, 0, y0 + an * 0.16)
    d.addColorStop(0, 'rgb(120 70 0 / .22)')
    d.addColorStop(0.5, 'rgb(255 255 255 / .22)')
    d.addColorStop(1, 'rgb(255 255 255 / 0)')
    x.fillStyle = d
    borde()
    x.fill()
  }

  /** El giro que está bajo el dedo, o null. */
  T.giro = (mx, my) => {
    if (!T.listo || !T.c || T.corte >= 0) return null
    const f = T.f, { s, ox, oy } = T.c, [x0, y0, x1, , x2, y2, x3] = f.papel, t = ((my - oy) / s - y0) / (y2 - y0)
    if (t < 0 || t > 1) return null
    const iz = ox + mezcla(x0, x3, t) * s, de = ox + mezcla(x1, x2, t) * s, u = (mx - iz) / (de - iz), v = t * f.V
    for (const r of T.filas) if (!r.azul && (r.o ?? 1) > 0.5 && v < (r.yv ?? r.y) + r.s * 0.2 && v > (r.yv ?? r.y) - r.s * 0.72) for (const p of r.p) if (u > p.x0 - 0.02 && u < p.x1 + 0.02) return p
    return null
  }
  T.mide()
  return T
}
