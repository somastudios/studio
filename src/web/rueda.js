// Cómo se mueve la página. La rueda da brincos y el dedo da jalones; aquí los dos se vuelven un solo movimiento: un
// resorte sin rebote que arranca suave, llega suave y nunca pierde la velocidad que traía.
//
// En el teléfono también la movemos nosotros y no el navegador. Él mueve los textos en un hilo y el lienzo se pinta en
// otro, así que irían desfasados un cuadro o dos: eso es lo que se siente como temblor. Aquí texto y escena dan el paso
// en el mismo cuadro. Y al soltar, un dedazo siempre es una parada: ni regresa solo ni se brinca dos.
// La página sigue siendo una página: lo que se mueve es su scroll de verdad, así que el teclado, buscar un texto, los
// lectores de pantalla y la barra de al lado funcionan igual.

/** Un resorte sin rebote, exacto dure lo que dure el cuadro. `w` es qué tan rápido llega. Devuelve [dónde, a qué velocidad]. */
export const resorte = (x, v, meta, w, dt) => {
  const d = x - meta, j = (v + w * d) * dt, e = Math.exp(-w * dt)
  return [meta + (d + j) * e, (v - w * j) * e]
}

const RUEDA = 13, DEDO = 36, IMAN = 7.4
const escribiendo = () => !!document.activeElement?.matches?.('input, textarea')

/** `paradas`: función que da los lugares donde la página puede quedarse, en orden. */
export function creaRueda({ paradas, alMover }) {
  const raiz = document.documentElement, fin = () => raiz.scrollHeight - innerHeight
  let puesta = scrollY, movida = -1e9, hacia = 0, desde = -1e9, dedo = null
  const R = { x: scrollY, v: 0, meta: scrollY, w: RUEDA, get eje() { return dedo?.va || '' } }
  /** Va a un punto con calma: es lo que usan el imán, las teclas y los enlaces. */
  R.ve = (top, w = IMAN) => ((R.meta = Math.min(fin(), Math.max(0, top))), (R.w = w), (hacia = 0))
  /** Se pone en un punto, sin rodar. */
  R.pone = (top) => (scrollTo({ top, behavior: 'instant' }), (R.x = R.meta = puesta = scrollY), (R.v = hacia = 0), (dedo = null))
  /** La parada que sigue de `y` hacia `s` (1 o -1). */
  const sigue = (y, s) => (s > 0 ? paradas().find((p) => p > y + 4) : paradas().findLast((p) => p < y - 4))
  const cercana = (y) => paradas().reduce((a, p) => (Math.abs(p - y) < Math.abs(a - y) ? p : a), 1e9)
  R.salta = (s) => {
    const p = sigue(R.meta, s)
    if (p !== undefined) R.ve(p)
  }

  R.cuadro = (dt, ahora) => {
    // si alguien más la movió (la barra de al lado, buscar en la página, el teclado del teléfono), se sigue desde ahí
    if (Math.abs(scrollY - puesta) > 1.5) (R.x = R.meta = puesta = scrollY), (R.v = hacia = 0), (desde = ahora)
    // la rueda ya se detuvo: se acaba el camino hacia donde iba
    if (hacia && !dedo && ahora - movida > 90) {
      const P = paradas(), b = P.find((p) => p >= R.meta - 1) ?? P.at(-1), a = P.findLast((p) => p <= R.meta + 1) ?? 0, k = b > a ? (R.meta - a) / (b - a) : 0
      R.ve(hacia > 0 ? (k > 0.08 ? b : a) : k < 0.92 ? a : b)
    }
    if (R.x === R.meta && !R.v) {
      // nadie la deja a la mitad de nada; si se quedó ahí por otro lado, se va a lo más cercano
      if (!dedo && !escribiendo() && ahora - desde > 650) {
        const p = cercana(R.x)
        if (Math.abs(p - R.x) > 2 && p < 1e9) R.ve(p)
        desde = ahora
      }
      return
    }
    ;[R.x, R.v] = resorte(R.x, R.v, R.meta, R.w, dt)
    if (Math.abs(R.meta - R.x) < 0.25 && Math.abs(R.v) < 5) (R.x = R.meta), (R.v = 0), (desde = ahora)
    scrollTo({ top: R.x, behavior: 'instant' })
    puesta = scrollY
    alMover?.(ahora)
  }

  addEventListener('wheel', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.target.closest?.('dialog') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    e.preventDefault()
    const h = hacia, fuerte = Math.abs(e.deltaY) >= 4
    if (!fuerte && !h) return // los últimos suspiros del panel táctil no cuentan
    R.ve(R.meta + e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight : 0.95), RUEDA)
    hacia = fuerte ? Math.sign(e.deltaY) : h
    if (fuerte) movida = performance.now()
  }, { passive: false })

  // con el teclado, una tecla es una parada
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, dialog, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return
    const s = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] || (e.key === ' ' && !e.target.closest?.('button, a') ? (e.shiftKey ? -1 : 1) : 0)
    if (e.key === 'Home' || e.key === 'End') return e.preventDefault(), R.alla?.(e.key === 'Home' ? 0 : paradas().at(-1))
    if (s) e.preventDefault(), R.salta(s)
  })

  // ── el dedo ──
  const acercado = () => (window.visualViewport?.scale || 1) > 1.02 // con la página ampliada, el dedo la recorre como siempre
  window.visualViewport?.addEventListener('resize', () => raiz.classList.toggle('acercada', acercado()))
  addEventListener('touchstart', (e) => {
    if (e.touches.length > 1 || acercado() || e.target.closest?.('dialog')) return void (dedo &&= suelta(0))
    const { clientX: x, clientY: y } = e.touches[0]
    dedo = { x, y, x0: R.x, meta0: R.meta, va: '', l: [[e.timeStamp, y]] }
  }, { passive: true })
  addEventListener('touchmove', (e) => {
    if (!dedo) return
    if (e.touches.length > 1) return void (dedo = suelta(0))
    const { clientX: x, clientY: y } = e.touches[0]
    if (!dedo.va) {
      const dx = Math.abs(x - dedo.x), dy = Math.abs(y - dedo.y)
      if (Math.max(dx, dy) < 7) return
      dedo.va = dy > dx * 0.9 ? 'y' : 'x'
      dedo.y = y // desde aquí: así no brinca lo que tardó en decidirse
      dedo.x0 = R.x
    }
    if (dedo.va !== 'y') return
    if (e.cancelable) e.preventDefault()
    dedo.l.push([e.timeStamp, y])
    if (dedo.l.length > 12) dedo.l.shift()
    R.ve(dedo.x0 + dedo.y - y, DEDO)
  }, { passive: false })
  /** Al soltar: hacia dónde iba el dedo, y de ahí a la parada que sigue, con la velocidad que traía. */
  const suelta = (v) => {
    const d = dedo, P = paradas()
    if (d?.va !== 'y' || escribiendo()) return null // nada más la tocó: que siga a donde iba
    const lejos = R.meta - d.x0, s = Math.abs(v) > 160 ? Math.sign(v) : Math.abs(lejos) > innerHeight * 0.1 ? Math.sign(lejos) : 0
    // dos dedazos seguidos son dos paradas: si ya iba para una, se cuenta desde ella
    const en = (d.meta0 - d.x0) * s > 4 ? d.meta0 : R.meta, meta = s ? sigue(en, s) ?? (s > 0 ? P.at(-1) : 0) : cercana(R.meta)
    R.ve(meta)
    const tope = Math.abs(R.meta - R.x) * R.w * 0.96
    R.v = Math.max(-tope, Math.min(tope, v))
    return null
  }
  const alzo = (e) => {
    if (!dedo) return
    // la velocidad de los últimos 90 ms; si se quedó quieto antes de soltar, ninguna
    const l = dedo.l.filter((q) => e.timeStamp - q[0] < 90), a = l[0], b = l.at(-1)
    dedo = suelta(l.length > 1 && b[0] > a[0] ? ((a[1] - b[1]) / (b[0] - a[0])) * 1000 : 0)
  }
  addEventListener('touchend', alzo, { passive: true })
  addEventListener('touchcancel', () => dedo && (dedo = suelta(0)), { passive: true })
  return R
}
