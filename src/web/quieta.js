// Acomoda la página cuando no hay 3D: pone las fotos del planeta y de las pantallas donde irían vivas.
import './quieta.css'

const $ = (s, e = document) => e.querySelector(s)
const $$ = (s, e = document) => [...e.querySelectorAll(s)]
const foto = (src, clase = '') => Object.assign(new Image(), { src, alt: '', className: clase, loading: clase ? 'eager' : 'lazy' })

/** `mueve`: con qué se echa a andar, si este aparato puede; `dice`: cómo se llama esa liga. */
export async function quieta({ base, trabajos, pasos, mueve, dice }) {
  document.documentElement.classList.add('quieta')
  if (mueve) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'liga echa', textContent: dice })
    b.addEventListener('click', mueve)
    $('#portada .fijo').append(b)
  }
  $('#giros .fijo').prepend($('#ticket'))
  const x = innerHeight > innerWidth ? 'v' : 'h'
  // en un teléfono con las barras del navegador queda menos alto: lo que llena la pantalla tiene su propio encuadre
  const lleno = x === 'v' && innerHeight < innerWidth * 2.03 ? 'c' : x
  $('.atras').append(foto(`${base}portada-${lleno}.webp`, 'planeta'))
  $('#pie .fijo').style.backgroundImage = `url("${base}pie-${lleno}.webp")`
  $$('.obra[data-i]').forEach((e, i) => $('h2', e).after(foto(trabajos[i].foto || `${base}obras/${trabajos[i].id}-h.webp`)))
  // lo que da vueltas: el cerebro de cable junto a su frase, y ya en orden, el aro con su lista
  const junto = (e, ...mas) => {
    const c = Object.assign(document.createElement('div'), { className: 'idea' })
    e.before(c)
    c.append(e, ...mas)
  }
  const aro = Object.assign(document.createElement('div'), { className: 'aroq' }), lista = document.createElement('ul')
  aro.append(foto(`${base}cerebro/aro.webp`), foto(`${base}cerebro/punto.webp`))
  lista.append(...$$('.vueltas span').map((e) => Object.assign(document.createElement('li'), { textContent: e.textContent })))
  junto($('.dice--2'), foto(`${base}cerebro/frente.webp`))
  junto($('.dice--3'), aro, lista)
  // y la vitrina, con sus cuatro pantallas prendidas
  $('#hechos .fijo').style.backgroundImage = `url("${base}hechos-${lleno}.webp")`

  // la libreta, ya con el café encima, y al final el mismo mostrador con el celular
  for (const [id, n] of [['libreta', 'libreta'], ['otra', 'cel']]) $(`#${id} .fijo`).style.backgroundImage = `url("${base}libreta/${n}${x === 'v' ? '-alta' : ''}.webp")`

  // de qué color va lo de arriba, según lo que le pase por debajo
  const zonas = $$('main > section')
  const pinta = () => {
    const ve = zonas.filter((s) => s.offsetHeight), z = ve.findLast((s) => s.getBoundingClientRect().top <= 50) || ve[0]
    const obra = z.id === 'trabajos' && $$('.obra').findLast((o) => o.getBoundingClientRect().top <= 50)
    document.body.classList.toggle('sobre-azul', z.id === 'que')
    document.body.classList.toggle('claro', z.id === 'pago' || z.id === 'libreta' || z.id === 'otra' || (!!obra && !/^#fff/.test(obra.style.getPropertyValue('--c'))))
    document.body.classList.toggle('en-papel', z.id === 'pago')
    document.body.classList.toggle('boton-negro', z.id === 'pago')
    document.body.classList.toggle('ya-hay-boton', z.id === 'portada' || z.id === 'contacto') // dos botones iguales estorban
  }
  addEventListener('scroll', pinta, { passive: true })
  new MutationObserver(pinta).observe(document.documentElement, { attributeFilter: ['class'] }) // al entrar y salir del portafolio
  pinta()

  // cada sistema en su lugar, con su pantalla prendida (herramientas/anillo/quietas.cjs)
  $$('.paso').forEach((e, i) => (e.style.backgroundImage = `url("${base}lugar-${i}-${x}.webp")`))
  // y el 1, 2, 3 ya prendido: cada texto junto al suyo, donde lo pone la escena (mide(), en index.js)
  const lados = Object.fromEntries(['ancha', 'alta'].map((k) => [k, `url("${new URL(`${base}pasos/prendida${k === 'alta' ? '-alta' : ''}.webp`, location)}")`]))
  const acomoda = () => {
    const alta = innerHeight > innerWidth, q = pasos[alta ? 'alta' : 'ancha'], f = $('#luego .fijo'), W = f.offsetWidth, V = f.offsetHeight, orilla = parseFloat(getComputedStyle(f).paddingLeft)
    const s = Math.max(W / q.w, V / q.h), x = Math.min(0, Math.max(W - q.w * s, orilla - Math.min(...q.numeros.map((n) => n[0])) * q.w * s)), y = (V - q.h * s) / 2
    f.style.background = `#4a1ba8 ${lados[alta ? 'alta' : 'ancha']} ${x.toFixed(1)}px ${y.toFixed(1)}px / ${(q.w * s).toFixed(1)}px auto no-repeat`
    $$('.cuenta li').forEach((e, i) => {
      const [x0, , y0, y1] = q.numeros[i]
      e.style.setProperty('--x', `${(x + (alta ? q.texto : x0) * q.w * s).toFixed(1)}px`)
      e.style.setProperty('--y', `${(y + (alta ? (y0 + y1) / 2 : y1) * q.h * s + (alta ? 0 : V * 0.036)).toFixed(1)}px`)
    })
    $('.cuenta').style.setProperty('--w', `${((q.numeros[1][0] - q.numeros[0][0]) * q.w * s - 34).toFixed(1)}px`)
  }
  addEventListener('resize', acomoda)
  acomoda()
}
