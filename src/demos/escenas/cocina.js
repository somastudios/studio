import { gsap } from 'gsap'
import { esc, hora } from '../kit.js'
import { sonido } from '../../core/sonido.js'
import { meseros, mesaDe } from '../piso.js'
import { tablado, telefono, vibra, quieto } from './escena.js'

// La cocina: se toma la orden en la mesa, sale impresa del otro lado y la campana avisa de regreso.
// Tres toques. La comanda lleva el nombre del negocio y lo que de verdad se pidió.

const MESA = 3 // la cuarta: «Mesa 4»

/** Cuatro cosas de su carta que se piden juntas: una entrada, dos fuertes y algo de tomar. */
function platillos(op) {
  const L = op.carta.filter((c) => c.nombre)
  const de = (re) => L.filter((c) => re.test(c.categoria || ''))
  const pon = [de(/entrada|botana|antojito/i)[0], ...de(/fuerte|taco|plato|comida|principal|hambur|pizza/i).slice(0, 2), de(/bebida|agua|refresco|coctel|cerveza/i)[0], ...L]
  return [...new Set(pon.filter(Boolean))].slice(0, 4)
}

const corto = (t, n = 22) => (t.length > n ? `${t.slice(0, n - 1).trim()}.` : t)

export default {
  set: 'cocina',
  montar(raiz, { op, negocio, nicho, quien = 'mesero', muestra = false }) {
    const mesa = op.mesas[MESA] || op.mesas[0] || { nombre: '4' }
    const de = mesaDe(nicho, mesa)
    const atiende = mesa.mesero || meseros(op)[0] || ''
    const carta = platillos(op)
    const barra = nicho?.id === 'bar'
    const cliente = quien === 'cliente'
    const va = carta.map(() => 0)

    const T = tablado(raiz, {
      set: 'cocina',
      clase: 'es--cocina',
      encuadres: {
        todo: (f) => (f > 1.15 && !muestra ? [0, 0, 1, 1] : [0.43, 0.16, 0.89, 0.86]),
        papel: (f) => (f > 1.15 ? [0.24, 0.16, 0.84, 0.84] : [0.4, 0.2, 0.66, 0.82]),
        campana: (f) => (f > 1.15 ? [0.3, 0.2, 0.92, 0.88] : [0.5, 0.4, 0.92, 0.88]),
      },
      frente: muestra
        ? ''
        : telefono(`
          <div class="ck-pide">
            <header class="ck-cab"><b>${esc(mesa.nombre)}</b><span>${esc(de.replace(mesa.nombre, '').trim())}<small>${esc(cliente ? 'Pida desde aquí' : atiende)}</small></span></header>
            <ul class="ck-lista">${carta.map((c, i) => `<li><button type="button" data-plato="${i}"><span>${esc(c.nombre)}</span><i data-n="0">+</i></button></li>`).join('')}</ul>
            <button type="button" class="ck-manda" disabled>${cliente ? 'Pedir' : barra ? 'Mandar a la barra' : 'Mandar a la cocina'}</button>
          </div>
          <div class="ck-va"><p class="ck-va-t">${cliente ? 'Su orden ya llegó' : 'Enviada'}</p><p class="ck-va-d">Van 2 antes, sale en unos 12 minutos.</p></div>
          <div class="ck-listo"><b>${esc(de)}</b><p>Ya está su orden</p><ul></ul></div>`),
    })
    const { set, $ } = T

    // ── La comanda ──
    const papel = document.createElement('div')
    papel.className = 'ck-papel'
    let suelta = null
    function imprime(items) {
      papel.innerHTML = `
        <p class="ck-neg">${esc(corto(negocio, 34))}</p>
        <hr />
        <p class="ck-mesa"><b>${esc(de)}</b><span>${esc(hora().replace(/\s?[ap]\.\s?m\./, ''))}</span></p>
        <p class="ck-quien"><span>${esc(cliente ? 'Pidió la mesa' : atiende)}</span><span>#214</span></p>
        <hr />
        ${items.map((x) => `<p class="ck-ren"><b>${x.n}</b><span>${esc(x.nombre)}</span></p>`).join('')}
        <hr />
        <p class="ck-fin">${items.reduce((s, x) => s + x.n, 0)} en total</p>`
      suelta ||= set.escribe(papel, 'papel', 'comanda')
    }
    const saca = (seg = 2) =>
      set.mueve('papel', 1, seg, {
        alCambiar: (i) => {
          if (i % 2) sonido.toca('impresora', { vol: 0.5 + 0.3 * Math.random() })
        },
      })

    function suena() {
      sonido.toca('campana')
      vibra([20, 40, 30])
      set.mueve('campana', 0, 0)
      set.mueve('campana', 1, 0.62)
    }

    // ── Sola, para cuando nada más se está viendo ──
    if (muestra) {
      const vuelta = () => {
        imprime(carta.slice(0, 3).map((c, i) => ({ nombre: c.nombre, n: 1 + (i % 2) })))
        set.mueve('papel', 0, 0)
        set.encuadra('todo', 0)
        T.despues(0.7, () => {
          saca(2.2)
          set.encuadra('papel', 2.6)
        })
        T.despues(5, () => set.encuadra('campana', 1.6))
        T.despues(6.4, suena)
        T.despues(8.6, () => set.encuadra('todo', 1.8))
        T.despues(9.2, () => gsap.to(papel, { opacity: 0, duration: 0.3 }))
        T.despues(9.5, () => {
          set.mueve('papel', 0, 0.7)
        })
        T.despues(11, () => {
          gsap.set(papel, { opacity: 1 })
          vuelta()
        })
      }
      if (quieto) {
        imprime(carta.slice(0, 3).map((c, i) => ({ nombre: c.nombre, n: 1 + (i % 2) })))
        set.listo.then(() => set.mueve('papel', 1, 0)).catch(() => {})
      } else set.listo.then(() => !T.cerrado && vuelta()).catch(() => {})
      return T
    }

    // ── Con toques ──
    const manda = $('.ck-manda')
    const tel = $('.es-tel')
    let toque = null
    const total = () => va.reduce((s, n) => s + n, 0)

    function empieza() {
      T.olvida()
      va.fill(0)
      T.$$('[data-plato] i').forEach((i) => ((i.dataset.n = 0), (i.textContent = '+')))
      manda.disabled = true
      T.paso('pide')
      tel.inert = false
      suelta?.()
      suelta = null
      set.mueve('papel', 0, 0)
      set.encuadra('todo', 1.2)
      T.dice(cliente ? 'Elija lo que quiere pedir' : `Tome la orden de la ${de.toLowerCase()}`)
    }

    T.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-plato]')
      if (b) {
        const i = +b.dataset.plato
        va[i] = (va[i] + 1) % 10
        const n = b.querySelector('i')
        n.dataset.n = va[i]
        n.textContent = va[i] || '+'
        if (!quieto) gsap.fromTo(n, { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,.5)' })
        sonido.toca('toque')
        vibra(8)
        const antes = manda.disabled
        manda.disabled = !total()
        if (antes && !manda.disabled) T.dice(cliente ? 'Mándelo, la cocina lo recibe al momento' : barra ? 'Mándela a la barra' : 'Mándela a la cocina')
      } else if (e.target.closest('.ck-manda')) envia()
    })

    function envia() {
      const items = carta.map((c, i) => ({ nombre: c.nombre, n: va[i] })).filter((x) => x.n)
      if (!items.length) return
      T.paso('va')
      sonido.toca('cambia')
      vibra(16)
      imprime(items)
      T.dice(cliente ? 'La cocina ya tiene su orden' : `${barra ? 'La barra' : 'La cocina'} ya la tiene, nadie tuvo que caminar`)
      T.despues(0.9, () => {
        T.paso('guarda')
        tel.inert = true
        set.encuadra('papel', 1.9)
        saca(2.1)
      })
      T.despues(3.9, () => {
        set.encuadra('campana', 1.5)
        T.paso('campana')
        T.dice(`Cuando esté lista, ${barra ? 'la barra' : 'la cocina'} toca la campana`)
        toque ||= set.zona('campana', { nombre: 'Tocar la campana', alTocar: toca, redonda: true })
      })
    }

    function toca() {
      if (T.el.dataset.paso !== 'campana') return suena()
      suena()
      $('.ck-listo ul').innerHTML = carta.map((c, i) => (va[i] ? `<li><b>${va[i]}</b>${esc(c.nombre)}</li>` : '')).join('')
      T.paso('suena')
      T.despues(0.75, () => {
        T.paso('listo')
        set.encuadra('todo', 1.7)
        vibra([60, 60, 60])
        sonido.toca('anota')
        T.acaba(cliente ? 'La mesa se entera sola, sin estar preguntando' : `${atiende || 'El mesero'} se entera en la mesa, sin asomarse a la ${barra ? 'barra' : 'cocina'}`, empieza)
      })
    }

    empieza()
    return T
  },
}
