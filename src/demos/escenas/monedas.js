import { gsap } from 'gsap'
import { esc, dinero } from '../kit.js'
import { sonido } from '../../core/sonido.js'
import { sieteDias } from '../mod/tablero.js'
import { costosDe } from '../mod/costos.js'
import { SALIDA, CORTE } from '../mod/caja.js'
import { cuentasDeMuestra } from '../piso.js'
import { cortePropinas } from '../../operacion/logica.js'
import { tablado, telefono, vibra, quieto } from './escena.js'

// El dinero, en pilas. Un patio con siete lugares y la misma moneda para contar cuatro cosas:
//   semana    cómo vendió cada día, y cómo cae la venta que acaban de cobrar
//   precio    a dónde se va lo que paga el cliente
//   corte     lo que debe haber en la caja contra lo que hay
//   propinas  a quién le toca qué
// Los números son los mismos que enseña la pantalla de cada una.

const N = 14 // monedas de una pila completa
const ESCALA = [0, 2, 4, 7, 9]
/** Cada moneda suena un poco más arriba que la de abajo. */
const tonoDe = (j) => ESCALA[j % 5] + 12 * Math.floor(j / 5) - 7
const may = (t) => t.charAt(0).toUpperCase() + t.slice(1)
/** `total` monedas entre varias cantidades: ninguna se queda sin moneda y la suma siempre da. */
function enMonedas(partes, total = N) {
  const s = partes.reduce((a, b) => a + b, 0) || 1
  const r = partes.map((p) => Math.max(1, Math.round((p / s) * total)))
  while (r.reduce((a, b) => a + b, 0) !== total) {
    const d = r.reduce((a, b) => a + b, 0) > total ? -1 : 1
    r[r.indexOf(Math.max(...r))] += d
  }
  return r
}

export default {
  set: 'monedas',
  montar(raiz, { negocio, nicho, m, op, modo = 'semana', muestra = false }) {
    const PAN = {
      semana: `<p class="mo-t" data-t>Hoy lleva</p><p class="mo-n" data-n>$0</p><p class="mo-c" data-c></p><div data-filas></div><ul class="mo-llega" data-llega></ul>`,
      precio: `<p class="mo-t">¿Cuánto le deja?</p><ul class="mo-lista" data-lista></ul><p class="mo-calma mo-abajo" data-sale></p>`,
      corte: `<p class="mo-t" data-t>Debe haber</p><p class="mo-n" data-n>$0</p><p class="mo-c" data-c></p><div data-filas></div><div class="mo-avisa" data-avisa></div>`,
      propinas: `<p class="mo-t" data-t>Propinas de hoy</p><p class="mo-n" data-n>$0</p><p class="mo-c" data-c></p><div data-filas></div><div class="mo-avisa" data-avisa></div>`,
    }
    let lejos = 'todo' // desde dónde se ve completa esta historia
    const T = tablado(raiz, {
      set: 'monedas',
      clase: `es--monedas es--${modo}`,
      encuadres: {
        todo: (f) => (muestra ? (f > 1.15 ? [X(0) - 0.07, 0.17, X(6) + 0.06, 0.8] : [X(6) - 0.435, 0.17, X(6) + 0.065, 0.8]) : f > 1.15 ? [0, 0.17, 0.97, 0.9] : hacia(6)),
        par: (f) => (muestra ? [X(1), 0.26, X(5), 0.76] : f > 1.15 ? [X(3) - 0.48, 0.24, X(3) + 0.26, 0.84] : [X(3) - 0.19, 0.23, X(3) + 0.19, 0.91]),
        cuatro: (f) => (f > 1.15 ? (muestra ? [X(0) - 0.07, 0.17, X(6) + 0.06, 0.8] : [0, 0.17, 0.97, 0.9]) : [(X(2) + X(3)) / 2 - 0.19, 0.23, (X(2) + X(3)) / 2 + 0.19, 0.91]),
      },
      frente: muestra ? '' : telefono(`<div class="mo-tel">${PAN[modo]}</div>`),
    })
    const { set, $ } = T
    /** En el teléfono no caben las siete pilas: la cámara recorre el patio y se detiene cerca de la `i`. */
    function hacia(i) {
      const c = Math.min(Math.max(X(i), X(0) + 0.14), X(6) - 0.14)
      return [c - 0.19, 0.13, c + 0.19, 1]
    }
    /** El centro de la pila `i` en la foto. */
    function X(i) {
      const q = T.set.S.planos[`n${i}`]
      return (q[0] + q[2]) / 2
    }

    // ── Lo que dice al pie de cada pila ──
    const pies = Array.from({ length: 7 }, (_, i) => {
      const e = document.createElement('p')
      e.className = 'mo-pie'
      e.innerHTML = '<span><b></b><i></i></span>'
      set.escribe(e, null, `n${i}`)
      return e
    })
    const pie = (i, t, n = '') => {
      pies[i].querySelector('b').textContent = t
      pies[i].querySelector('i').textContent = n
    }
    const monto = (i, n) => (pies[i].querySelector('i').textContent = dinero(Math.round(n)))
    const limpia = () => pies.forEach((_, i) => pie(i, ''))

    // ── Las pilas ──
    const hay = Array(7).fill(0)
    /** Lleva la pila `i` a `n` monedas, una por una. */
    function pila(i, n, { cada = 0.085, en = 0, vol = 0.5, alCaer } = {}) {
      const van = Math.abs(n - hay[i])
      hay[i] = n
      return set.mueve(`p${i}`, n / N, van * cada, {
        en,
        alCambiar(c) {
          if (c % 2) return
          alCaer?.(c / 2)
          if (vol) sonido.toca('moneda', { vol, tono: tonoDe(c / 2) })
        },
      })
    }
    const vacia = () => hay.forEach((_, i) => pila(i, 0, { cada: 0 }))
    /** La que sigue se queda en el aire, esperando el toque. */
    const asoma = (i) => hay[i] < N && set.mueve(`p${i}`, (hay[i] * 2 + 1) / (2 * N), 0)
    const cae = (i) => pila(i, Math.min(N, hay[i] + 1), { cada: 0 }) || (sonido.toca('moneda', { vol: 0.9, tono: tonoDe(hay[i]) }), vibra(14))

    let tocaPila = () => {}
    const zonas = muestra ? [] : pies.map((_, i) => set.zona(`p${i}`, { nombre: `Pila ${i + 1}`, alTocar: () => tocaPila(i) }))
    let guia = null
    const senala = (i) => {
      guia?.kill()
      pies.forEach((p, j) => p.toggleAttribute('data-aqui', j === i))
    }
    const senalaEn = (seg, i) => (guia = T.despues(seg, () => (senala(i), asoma(i))))
    /** Cuáles se pueden tocar en este momento, y qué dice cada una a quien no ve la pantalla. */
    const abre = (lista, nombre) => zonas.forEach((z, i) => ((z.hidden = !lista.includes(i)), lista.includes(i) && z.setAttribute('aria-label', nombre(i))))
    /** Un letrero que sube desde la punta de la pila. */
    function vuela(i, t) {
      if (quieto || !zonas[i]) return
      const e = document.createElement('b')
      e.className = 'mo-vuela'
      e.textContent = t
      e.style.bottom = `${20 + (hay[i] / N) * 72}%`
      zonas[i].append(e)
      gsap.fromTo(e, { y: 16, autoAlpha: 0 }, { y: -10, autoAlpha: 1, duration: 0.5, ease: 'expo.out' })
      gsap.to(e, { y: -44, autoAlpha: 0, duration: 0.45, delay: 1.1, ease: 'power2.in', onComplete: () => e.remove() })
    }
    const acerca = (i, seg = 1.5) => set.encuadra((f) => (f > 1.15 ? [X(i) - 0.36, 0.3, X(i) + 0.26, 0.9] : [X(i) - 0.2, 0.28, X(i) + 0.2, 0.86]), seg)
    const aleja = (seg = 1.4) => set.encuadra(lejos, seg)
    /** Cuatro pilas: separadas en lo ancho, y una junto a la otra donde no caben, para verlas todas. */
    const cuatro = () => {
      const r = T.el.getBoundingClientRect()
      const chico = r.width < r.height * 1.15
      lejos = 'cuatro'
      set.encuadra(lejos, 0)
      T.el.classList.toggle('es-juntas', chico)
      return chico ? [1, 2, 3, 4] : [0, 2, 4, 6]
    }

    // ── El teléfono ──
    const pon = (q, t) => {
      const e = $(q)
      if (e) e.textContent = t
    }
    const num = { v: 0 }
    /** El número grande, que cuenta hasta llegar. */
    const cifra = (n, seg = 0.7) => {
      if (muestra) return
      gsap.killTweensOf(num)
      if (quieto || !seg) return (num.v = n), pon('[data-n]', dinero(n))
      gsap.to(num, { v: n, duration: seg, ease: 'power2.out', onUpdate: () => pon('[data-n]', dinero(Math.round(num.v))) })
    }
    const entra = (e) => (quieto || !e ? null : gsap.from(e, { y: 26, autoAlpha: 0, duration: 0.6, ease: 'expo.out' }))
    const avisa = (html) => {
      const e = $('[data-avisa]')
      if (!e) return
      e.innerHTML = html
      entra(e.firstElementChild)
    }

    /** Renglones de qué y cuánto. `titulo` va arriba de ellos. */
    const filas = (lista, titulo = '', entran = true) => {
      const e = $('[data-filas]')
      if (!e) return
      e.innerHTML = lista.length ? `${titulo ? `<p class="mo-sub">${esc(titulo)}</p>` : ''}<ul class="mo-filas">${lista.map(([t, n]) => `<li><span>${esc(t)}</span><b>${esc(n)}</b></li>`).join('')}</ul>` : ''
      if (!quieto && entran) gsap.from(e.querySelectorAll('li'), { y: 14, autoAlpha: 0, duration: 0.45, ease: 'expo.out', stagger: 0.07 })
    }

    const HISTORIA = {
      // ─────────── Cómo le fue cada día ───────────
      semana() {
        const S = sieteDias({ negocio, nicho, m })
        const tope = Math.max(...S.dias.map((d) => d.venta))
        const cuantas = S.dias.map((d) => Math.max(1, Math.round((d.venta / tope) * (N - 1))))
        const antes = S.dias.slice(0, 6)
        const flojo = antes.reduce((a, d, i) => (d.venta < antes[a].venta ? i : a), 0)
        const mejor = antes.reduce((a, d, i) => (d.venta > antes[a].venta ? i : a), 0)
        let va = S.dias[6].venta
        let ventas = 0
        let termino = false
        const salio = S.top(va)
        const enHoy = () => {
          const d = va / S.contra - 1
          pon('[data-t]', 'Hoy lleva')
          pon('[data-c]', `${d >= 0 ? '▲' : '▼'} ${Math.round(Math.abs(d) * 100)} % contra el ${S.dias[6].dia} pasado a esta hora`)
          cifra(va)
          filas(salio, 'Lo que más ha salido', false)
        }
        const enDia = (i) => {
          const d = S.dias[i]
          const k = Math.round((1 - d.venta / S.dias[mejor].venta) * 100)
          pon('[data-t]', i === flojo ? `El ${d.dia}, su día más flojo` : `El ${d.dia}`)
          pon('[data-c]', i === mejor ? 'Fue su mejor día' : `Vendió ${k} % menos que el ${S.dias[mejor].dia}`)
          filas(S.top(d.venta), 'Lo que más salió')
          cifra(d.venta)
        }
        // donde no caben las siete, la cámara las recorre mientras caen
        set.encuadra((f) => (f > 1.15 ? (muestra ? [X(0) - 0.07, 0.17, X(6) + 0.06, 0.8] : [0, 0.17, 0.97, 0.9]) : muestra ? [X(0) - 0.065, 0.17, X(0) + 0.435, 0.8] : hacia(0)), 0)
        T.despues(0.5, () => set.encuadra('todo', muestra ? 2.6 : 1.9))
        S.dias.forEach((d, i) => {
          pie(i, i === 6 ? 'hoy' : d.dia.slice(0, 3), dinero(0))
          pila(i, cuantas[i], { en: 0.5 + i * 0.17, cada: 0.095, vol: 0.28, alCaer: (j) => monto(i, (d.venta * j) / cuantas[i]) })
        })
        if (quieto) S.dias.forEach((d, i) => monto(i, d.venta))
        if (muestra) {
          const otra = () => {
            const s = S.venta()
            va += s.total
            cae(6)
            monto(6, va)
          }
          ;[3.6, 5, 6.2].forEach((t) => T.despues(t, otra))
          return 9.5
        }
        $('[data-llega]').innerHTML = '<li class="mo-calma">Aquí le llega cada venta</li>'
        filas([])
        cifra(0, 0)
        pon('[data-c]', '')
        abre([], () => '')
        T.dice(`Así vendió ${negocio} cada día`)
        T.despues(2.9, () => {
          enHoy()
          abre([6], () => 'Cobrar una venta')
          senala(6)
          asoma(6)
          T.dice('Toque la pila de hoy, como si acabaran de cobrar algo')
        })
        const sigue = () => {
          if (termino) return
          termino = true
          guia?.kill()
          senala(flojo)
          pila(6, hay[6], { cada: 0 })
          abre([0, 1, 2, 3, 4, 5, 6], (i) => `Ver el ${S.dias[i].dia}`)
          acerca(flojo)
          enDia(flojo)
          $('[data-llega]').innerHTML = ''
          T.dice(`El ${S.dias[flojo].dia} es cuando menos vende, ahí conviene la promoción`)
          T.despues(5, () => {
            set.encuadra((f) => (f > 1.15 ? [0, 0.17, 0.97, 0.9] : hacia(flojo)), 1.4)
            T.acaba('Con esto decide qué día mover gente y qué día promover', empieza)
          })
        }
        let turno = null
        tocaPila = (i) => {
          if (termino && i !== 6) {
            senala(i)
            vibra()
            sonido.toca('toque')
            return enDia(i)
          }
          const s = S.venta()
          va += s.total
          s.items.forEach((x) => salio.forEach((y) => y[0] === x.nombre && y[1]++))
          cae(6)
          vuela(6, `+${dinero(s.total)}`)
          monto(6, va)
          enHoy()
          const l = $('[data-llega]')
          l.querySelector('.mo-calma')?.remove()
          l.insertAdjacentHTML('afterbegin', `<li><b>${dinero(s.total)}</b><span>${esc(s.items[0].nombre)}${s.items.length > 1 ? ` y ${s.items.length - 1} más` : ''}<small>Cobró ${esc(m.personal[ventas % m.personal.length])}</small></span></li>`)
          entra(l.firstElementChild)
          ;[...l.children].slice(2).forEach((x) => x.remove())
          ventas++
          if (termino) return senala(6)
          if (ventas === 1) T.dice('Le llega en ese momento, aunque usted no esté ahí')
          senalaEn(0.55, 6)
          turno?.kill()
          turno = T.despues(ventas === 1 ? 4.4 : 2.6, sigue)
        }
      },

      // ─────────── A dónde se va lo que paga el cliente ───────────
      precio() {
        const cosas = costosDe(m, nicho).map((c) => {
          const mano = c.lineas.at(-1)[1]
          return { ...c, mano, ing: c.costo - mano, deja: c.precio - c.costo }
        })
        const orden = [...cosas].sort((a, b) => a.deja / a.precio - b.deja / b.precio)
        const son = [orden[0], orden.at(-1), orden[Math.floor(orden.length / 2)]]
        // [al pie de la pila, cómo se dice en la frase, lo mismo de lo segundo, qué hacer si deja poco, de dónde sale, cómo se cobra]
        const D = {
          comida: ['Ingredientes', 'se van en ingredientes', 'Mano de obra', 'en mano de obra', 'cambiar la porción', 'Sale de su receta y de lo que pagó la última vez', 'Se vende en'],
          tiendas: ['Proveedor', 'son del proveedor', 'Renta y luz', 'en renta, luz y personal', 'buscar otro proveedor', 'Sale de lo último que le cobró el proveedor', 'Se vende en'],
        }[nicho?.familia] || ['Material', 'se van en material', 'Quien atiende', 'para quien atiende y el local', 'usar menos material', 'Sale de lo último que pagó por el material', 'Se cobra en']
        let listo = false
        let vistos = 0
        const [paga, va1, va2, queda] = cuatro()
        const total = (c) => {
          pie(paga, D[6], dinero(c.precio))
          pie(va1, D[0])
          pie(va2, D[2])
          pie(queda, 'Le queda')
        }
        /** De la pila del precio a otra, moneda por moneda. */
        const pasa = (i, n, cuanto, { en = 0, cada = 0.13 } = {}) => {
          pila(paga, hay[paga] - n, { en, cada, vol: 0 })
          pila(i, n, { en: en + 0.16, cada, vol: 0.6, alCaer: (j) => monto(i, (cuanto * j) / n) })
          if (quieto) monto(i, cuanto)
          return en + n * cada + 0.3
        }
        const reparte = (c, cada) => {
          const [a, b, d] = enMonedas([c.ing, c.mano, c.deja])
          return { a, b, d, cada }
        }
        if (muestra) {
          const c = son[1]
          const r = reparte(c)
          total(c)
          pila(paga, N, { cada: 0.07, vol: 0 })
          T.despues(2, () => {
            const t1 = pasa(va1, r.a, c.ing)
            T.despues(t1, () => T.despues(pasa(va2, r.b, c.mano), () => pasa(queda, r.d, c.deja)))
          })
          return 9.5
        }
        const lista = $('[data-lista]')
        const pinta = (sel) => {
          lista.innerHTML = son
            .map((c) => `<li><button type="button" data-cosa="${cosas.indexOf(c)}" ${c === sel ? 'aria-pressed="true"' : ''} ${listo ? '' : 'disabled'}><span>${esc(c.nombre)}</span><small>${D[6]} ${dinero(c.precio)}</small><b>${listo ? dinero(c.deja) : '¿?'}</b></button></li>`)
            .join('')
        }
        const c0 = son[0]
        pon('[data-sale]', D[5])
        pinta(c0)
        total(c0)
        pila(paga, N, { cada: 0.08, en: 0.4, vol: 0.35 })
        abre([], () => '')
        T.dice(`El cliente paga ${dinero(c0.precio)} por ${c0.nombre}`)
        T.despues(2.6, () => {
          abre([paga], () => 'Repartir lo que paga el cliente')
          senala(paga)
          T.dice('Toque las monedas para ver a dónde se van')
        })
        tocaPila = () => {
          if (hay[paga] < N) return
          senala(-1)
          abre([], () => '')
          vibra()
          const r = reparte(c0)
          T.dice(`${dinero(c0.ing)} ${D[1]}`)
          T.despues(pasa(va1, r.a, c0.ing) + 0.8, () => {
            T.dice(`Otros ${dinero(c0.mano)} ${D[3]}`)
            T.despues(pasa(va2, r.b, c0.mano, { cada: 0.2 }) + 0.9, () => {
              const t = pasa(queda, r.d, c0.deja, { cada: 0.2 })
              senala(queda)
              T.dice(`De ${dinero(c0.precio)} le quedan ${dinero(c0.deja)}`)
              T.despues(t + 1.4, () => {
                listo = true
                senala(-1)
                pinta(c0)
                T.dice('Toque otro en el celular y compare')
              })
            })
          })
        }
        T.el.onclick = (e) => {
          const b = e.target.closest('[data-cosa]')
          if (!b || !listo) return
          const c = cosas[+b.dataset.cosa]
          vibra()
          sonido.toca('toque')
          pinta(c)
          total(c)
          const r = reparte(c)
          pila(paga, 0, { cada: 0 })
          ;[
            [va1, r.a, c.ing],
            [va2, r.b, c.mano],
            [queda, r.d, c.deja],
          ].forEach(([i, n, x]) => (pila(i, n, { cada: 0.1, vol: i === queda ? 0.6 : 0.2 }), monto(i, x)))
          senala(queda)
          const k = Math.round((c.deja / c.precio) * 100)
          T.dice(`Le deja ${dinero(c.deja)}, ${k < 35 ? `conviene subirle o ${D[4]}` : 'conviene ofrecerlo primero'}`)
          if (c !== c0 && ++vistos === 1)
            T.despues(4.6, () => T.acaba('Así sabe qué ofrecer primero y a qué subirle', empieza))
        }
      },

      // ─────────── Lo que debe haber contra lo que hay ───────────
      corte() {
        lejos = 'par'
        const { debe, contado, fondo, efectivo, retiro } = CORTE
        const falta = debe - contado
        const quien = m.personal[SALIDA.de]
        pie(2, 'Debe haber', dinero(0))
        pie(4, 'Hay', dinero(0))
        set.encuadra('par', 0)
        pila(2, N, { en: 0.5, cada: 0.09, vol: 0.3, alCaer: (j) => monto(2, (debe * j) / N) })
        if (quieto) monto(2, debe)
        const cuentaLas = () => {
          pila(4, N - 1, { cada: 0.12, vol: 0.6, alCaer: (j) => (monto(4, (contado * j) / (N - 1)), cifra((contado * j) / (N - 1), 0.12)) })
          if (quieto) monto(4, contado), cifra(contado, 0)
        }
        const cuadra = () => {
          pila(2, N - 1, { cada: 0.2, vol: 0 })
          monto(2, contado)
        }
        if (muestra) {
          T.despues(2.6, cuentaLas)
          T.despues(6.4, cuadra)
          return 10
        }
        const cuentas = [
          ['Con lo que abrió', dinero(fondo)],
          ['Cobrado en efectivo', dinero(efectivo)],
          ['Retiro para proveedor', `−${dinero(retiro)}`],
        ]
        cifra(0, 0)
        cifra(debe, 1.6)
        pon('[data-t]', 'Debe haber')
        pon('[data-c]', '')
        avisa('')
        filas(cuentas)
        abre([], () => '')
        T.dice('El sistema ya sabe cuánto debe haber en la caja')
        T.despues(2.6, () => {
          abre([4], () => 'Contar lo que hay en la caja')
          senala(4)
          asoma(4)
          T.dice('Toque «Hay» para contar lo de la caja')
        })
        tocaPila = () => {
          if (hay[4]) return
          senala(-1)
          abre([], () => '')
          vibra()
          filas([])
          pon('[data-t]', 'Contado')
          cifra(0, 0)
          T.dice('Se cuenta una sola vez, al cerrar')
          cuentaLas()
          T.despues(2.5, () => {
            sonido.toca('vacia', { vol: 0.8 })
            vibra([40, 60, 40])
            senala(4)
            pon('[data-c]', `Faltan ${dinero(falta)}`)
            avisa(`<div class="mo-pend"><p><b>${esc(SALIDA.que)}, ${dinero(SALIDA.n)}</b>${esc(quien)} lo anotó a las 6:15 y falta que usted lo autorice.</p><button type="button" class="mo-boton" data-autoriza>Autorizar</button></div>`)
            T.dice(`Faltan ${dinero(falta)}, y el sistema dice en dónde buscarlos`)
          })
        }
        T.el.onclick = (e) => {
          if (!e.target.closest('[data-autoriza]')) return
          vibra()
          cuadra()
          senala(-1)
          sonido.toca('anota')
          pon('[data-c]', 'Cuadra, no falta ni sobra')
          filas([...cuentas, [SALIDA.que, `−${dinero(SALIDA.n)}`]])
          avisa(`<p class="mo-calma">Cerró ${esc(m.personal[0])}, a las 11:40 de la noche</p>`)
          T.acaba('Cuadró sin discutir, y queda anotado quién cerró', empieza)
        }
      },

      // ─────────── A quién le toca qué ───────────
      propinas() {
        const r = cortePropinas(op, cuentasDeMuestra(op, nicho))
        const [uno, ...mas] = r.meseros
        const otros = mas.length > 1 ? { mesero: `Los otros ${mas.length}`, neto: mas.reduce((s, x) => s + x.neto, 0) } : mas[0]
        const total = r.meseros.reduce((s, x) => s + x.propinas, 0)
        const [todas, ...L] = cuatro()
        const partes = [
          { i: L[0], t: uno.mesero, n: uno.neto, de: uno },
          { i: L[1], t: otros.mesero, n: otros.neto, de: mas.length === 1 ? mas[0] : null },
          { i: L[2], t: nicho?.id === 'bar' ? 'La barra' : 'Cocina y barra', n: r.fondo },
        ]
        const tocan = enMonedas(partes.map((x) => x.n))
        pie(todas, 'Propinas', dinero(0))
        partes.forEach((x) => pie(x.i, x.t))
        pila(todas, N, { en: 0.4, cada: 0.09, vol: 0.3, alCaer: (j) => monto(todas, (total * j) / N) })
        if (quieto) monto(todas, total)
        const reparte = () => {
          let en = 0
          let quedan = total
          partes.forEach((x, k) => {
            const n = tocan[k]
            T.despues(en, () => {
              quedan -= x.n
              monto(todas, Math.max(0, quedan))
              pila(todas, hay[todas] - n, { cada: 0.12, vol: 0 })
              pila(x.i, n, { en: 0.15, cada: 0.12, vol: 0.6, alCaer: (j) => monto(x.i, (x.n * j) / n) })
              if (quieto) monto(x.i, x.n)
            })
            en += n * 0.12 + 0.35
          })
          return en
        }
        if (muestra) {
          T.despues(2.4, reparte)
          return 10
        }
        cifra(0, 0)
        cifra(total, 1.6)
        pon('[data-c]', 'De todas las mesas del turno')
        avisa('<button type="button" class="mo-boton" data-reparte>Repartir</button>')
        filas(r.meseros.slice(0, 4).map((x) => [`${x.mesero}, ${x.mesas} ${x.mesas === 1 ? 'mesa' : 'mesas'}`, dinero(x.propinas)]), 'Lo que recibió cada quien')
        abre([], () => '')
        T.dice('Estas son las propinas de hoy, repártalas')
        const porque = (x) => {
          senala(x.i)
          pon('[data-t]', x.t)
          cifra(x.n)
          pon('[data-c]', x.de ? `Recibió ${dinero(x.de.propinas)} y aportó ${dinero(x.de.aporte)} al fondo` : x.i === L[2] ? 'Lo que aportaron los meseros' : 'Ya con su aporte al fondo descontado')
        }
        T.el.onclick = (e) => {
          if (!e.target.closest('[data-reparte]')) return
          vibra()
          sonido.toca('cambia')
          avisa('')
          T.dice('A cada quien lo suyo, con las reglas que usted puso')
          filas(partes.map((x) => [x.t, dinero(x.n)]), 'Lo que le toca a cada quien')
          T.despues(reparte() + 0.9, () => {
            abre(L, (i) => `Ver lo que le toca a ${partes.find((x) => x.i === i).t}`)
            senala(L[0])
            T.dice(`Toque la pila de ${partes[0].t} para ver de dónde sale`)
            tocaPila = (i) => {
              vibra()
              sonido.toca('toque')
              porque(partes.find((x) => x.i === i))
              if (tocaPila.ya) return
              tocaPila.ya = true
              T.dice('Cada quien ve lo suyo en su celular')
              T.despues(3.6, () => T.acaba('Nadie hace cuentas a la una de la mañana', empieza))
            }
          })
        }
      },
    }

    function empieza() {
      T.olvida()
      T.el.onclick = null
      tocaPila = () => {}
      senala(-1)
      vacia()
      limpia()
      aleja(1.2)
      return HISTORIA[modo]()
    }

    if (muestra) {
      const vuelta = () => T.despues(empieza() || 9, vuelta)
      set.listo.then(() => !T.cerrado && vuelta()).catch(() => {})
    } else empieza()
    return T
  },
}
