// Acomoda la página cuando no hay 3D: pone las fotos del planeta y de las pantallas donde irían vivas.
import './quieta.css'

const $ = (s, e = document) => e.querySelector(s)
const $$ = (s, e = document) => [...e.querySelectorAll(s)]
const foto = (src, clase = '') => Object.assign(new Image(), { src, alt: '', className: clase, loading: clase ? 'eager' : 'lazy' })

export async function quieta({ base, sistemas, trabajos }) {
  document.documentElement.classList.add('quieta')
  const x = innerHeight > innerWidth ? 'v' : 'h'
  $('.atras').append(foto(`${base}portada-${x}.webp`, 'planeta'))
  $('#pie .fijo').style.backgroundImage = `url("${base}pie-${x}.webp")`
  $$('.obra').forEach((e, i) => $('h2', e).after(foto(trabajos[i].foto || `${base}obras/${trabajos[i].id}-h.webp`)))

  // de qué color va lo de arriba, según lo que le pase por debajo
  const zonas = $$('main > section')
  const pinta = () => {
    const z = zonas.findLast((s) => s.getBoundingClientRect().top <= 50) || zonas[0]
    const obra = z.id === 'trabajos' && $$('.obra').findLast((o) => o.getBoundingClientRect().top <= 50)
    document.body.classList.toggle('sobre-azul', z.id === 'que')
    document.body.classList.toggle('claro', z.id === 'giros' || z.id === 'luego' || (!!obra && !/^#fff/.test(obra.style.getPropertyValue('--c'))))
    document.body.classList.toggle('en-papel', z.id === 'luego')
  }
  addEventListener('scroll', pinta, { passive: true })
  pinta()

  const lista = await fetch(`${base}pantallas.json`).then((r) => r.json()).catch(() => [])
  $$('.paso').forEach((e, i) => {
    const k = lista.findIndex((p) => p.ruta === sistemas[i].ruta)
    if (k < 0) return
    const t = document.createElement('i')
    t.className = 'tele'
    t.style.cssText = `background-image:url("${base}pantallas.webp");background-position:${((k % 16) / 15) * 100}% ${(Math.floor(k / 16) / 3) * 100}%`
    e.append(t)
  })
}
