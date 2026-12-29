// Acomoda la página cuando no hay 3D: pone las fotos del planeta y de las pantallas donde irían vivas.
import './quieta.css'

const $ = (s, e = document) => e.querySelector(s)
const $$ = (s, e = document) => [...e.querySelectorAll(s)]
const foto = (src, clase = '') => Object.assign(new Image(), { src, alt: '', className: clase, loading: clase ? 'eager' : 'lazy' })

export async function quieta({ base, trabajos, feria }) {
  document.documentElement.classList.add('quieta')
  $('#giros .fijo').prepend($('#ticket'))
  const x = innerHeight > innerWidth ? 'v' : 'h'
  // en un teléfono con las barras del navegador queda menos alto: esa portada tiene su propio encuadre
  $('.atras').append(foto(`${base}portada-${x === 'v' && innerHeight < innerWidth * 2.03 ? 'c' : x}.webp`, 'planeta'))
  $('#pie .fijo').style.backgroundImage = `url("${base}pie-${x}.webp")`
  $$('.obra').forEach((e, i) => $('h2', e).after(foto(trabajos[i].foto || `${base}obras/${trabajos[i].id}-h.webp`)))

  // de qué color va lo de arriba, según lo que le pase por debajo
  const zonas = $$('main > section')
  const pinta = () => {
    const z = zonas.findLast((s) => s.getBoundingClientRect().top <= 50) || zonas[0]
    const obra = z.id === 'trabajos' && $$('.obra').findLast((o) => o.getBoundingClientRect().top <= 50)
    document.body.classList.toggle('sobre-azul', z.id === 'que')
    document.body.classList.toggle('claro', z.id === 'pago' || (!!obra && !/^#fff/.test(obra.style.getPropertyValue('--c'))))
    document.body.classList.toggle('en-papel', z.id === 'pago')
  }
  addEventListener('scroll', pinta, { passive: true })
  pinta()

  // cada sistema en su lugar, con su pantalla prendida (herramientas/anillo/quietas.cjs)
  $$('.paso').forEach((e, i) => (e.style.backgroundImage = `url("${base}lugar-${i}-${x}.webp")`))
  // y los números de focos, ya prendidos: cada texto, debajo del suyo
  $('#luego .fijo').style.setProperty('--foto', `url("${new URL(`${base}feria/prendida.webp`, location)}")`)
  const acomoda = () => {
    const s = Math.max(innerWidth / feria.w, innerHeight / feria.h) * feria.w
    $$('.cuenta li').forEach((e, i) => e.style.setProperty('--x', `${Math.max(20, innerWidth / 2 + (feria.numeros[i][0] - 0.5) * s).toFixed(1)}px`))
    $('.cuenta').style.setProperty('--w', `${((feria.numeros[1][0] - feria.numeros[0][0]) * s - 30).toFixed(1)}px`)
  }
  addEventListener('resize', acomoda)
  acomoda()
}
