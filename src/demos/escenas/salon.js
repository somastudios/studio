import { gsap } from 'gsap'
import { esc } from '../kit.js'
import { sonido } from '../../core/sonido.js'
import { meseros, mesaDe } from '../piso.js'
import { tablado, telefono, vibra, quieto } from './escena.js'

// El salón de noche, en maqueta. Cada mesa tiene su lámpara y se prende del color de quien la atiende.
// Con el mismo salón se cuentan cuatro cosas:
//   mapa        de quién es cada mesa, y cuál lleva rato sola
//   solicitudes la mesa llama desde su lugar
//   apoyo       quien está saturado pide ayuda con un toque
//   cierre      cada tarea que se termina apaga una parte del salón

const COLOR = [
  { luz: [1, 0.66, 0.27], css: '#ffb04a' },
  { luz: [0.2, 0.74, 1], css: '#4cc4ff' },
]
const ROJO = [1, 0.13, 0.09]
const NADA = [0, 0, 0]
const por = (c, k) => c.map((x) => x * k)

export default {
  set: 'salon',
  montar(raiz, { op, negocio, nicho, modo = 'mapa', muestra = false }) {
    const gente = meseros(op).slice(0, 2)
    if (gente.length < 2) gente.push('Ayudante')
    const mesas = op.mesas.slice(0, 8)
    const n = mesas.length
    const de = (i) => mesaDe(nicho, mesas[i])
    const suya = (i) => `la ${de(i).toLowerCase()}`
    const Suya = (i) => `L${suya(i).slice(1)}`
    const tareas = (op.reglas.cierre || []).slice(0, 4)
    const quien = (rol, i) => op.equipo.find((p) => p.rol === rol)?.nombre || gente[i % 2]

    const PAN = {
      mapa: `<div class="sl-tel"><p class="sl-t">¿De quién es cada mesa?</p><ul class="sl-gente">${gente
        .map((g, k) => `<li style="--c:${COLOR[k].css}"><i></i><b>${esc(g)}</b><span data-cuantas="${k}"></span></li>`)
        .join('')}</ul><p class="sl-nota" data-nota></p></div>`,
      solicitudes: `<div class="sl-tel"><p class="sl-t">Las mesas de ${esc(gente[0])}</p><div class="sl-pide" data-pide><p class="sl-calma">Todo tranquilo</p></div></div>`,
      apoyo: `<div class="sl-tel"><p class="sl-t">${esc(gente[0])} tiene ${Math.min(5, n - 1)} mesas</p><div class="sl-pide" data-pide></div><button type="button" class="sl-boton" data-apoyo>Pedir apoyo</button></div>`,
      cierre: `<div class="sl-tel"><p class="sl-t">Para cerrar hoy</p><ul class="sl-tareas">${tareas
        .map((t, i) => `<li><button type="button" data-tarea="${i}"><i></i><span><b>${esc(t.tarea)}</b><small>${esc(quien(t.rol, i))}</small></span></button></li>`)
        .join('')}</ul></div>`,
    }
    const T = tablado(raiz, {
      set: 'salon',
      clase: `es--salon es--${modo}`,
      encuadres: {
        todo: (f) => (muestra ? [0.32, 0.05, 0.98, 0.95] : f > 1.15 ? [0, 0, 1, 1] : [0.335, 0.05, 0.965, 1.2]),
      },
      frente: muestra ? '' : telefono(PAN[modo]),
    })
    const { set } = T

    // ── La plaquita con el nombre y el número de cada mesa ──
    const placa = document.createElement('p')
    placa.className = 'sl-placa'
    placa.innerHTML = `<span>${esc(negocio)}</span>`
    set.escribe(placa, null, 'placa')
    requestAnimationFrame(() => {
      const s = placa.firstElementChild
      s.style.fontSize = `${Math.min(92, (92 * 950) / Math.max(1, s.scrollWidth))}px`
    })
    mesas.forEach((m, i) => {
      const e = document.createElement('p')
      e.className = 'sl-num'
      e.textContent = String(m.nombre).slice(0, 3)
      set.escribe(e, null, `n${i + 1}`)
    })
    const zonas = muestra ? [] : mesas.map((m, i) => set.zona(`n${i + 1}`, { nombre: de(i), region: set.regionDe(`n${i + 1}`, 2.1), redonda: true, alTocar: () => tocaMesa(i) }))
    // cuál hay que tocar; si se adelantan, lo que iba a señalar se olvida
    let guia = null
    const senala = (i) => {
      guia?.kill()
      zonas.forEach((z, j) => z.toggleAttribute('data-aqui', j === i))
    }
    const senalaEn = (seg, i) => (guia = T.despues(seg, () => senala(i)))
    const acerca = (i, seg = 1.5) => {
      const [x0, y0, x1, y1] = set.regionDe(`n${i + 1}`, 1)
      const cx = (x0 + x1) / 2
      const cy = (y0 + y1) / 2
      T.el.toggleAttribute('data-cerca', true)
      set.encuadra((f) => (f > 1.15 ? [cx - 0.42, cy - 0.3, cx + 0.2, cy + 0.32] : [cx - 0.2, cy - 0.16, cx + 0.2, cy + 0.26]), seg)
    }
    const aleja = (seg = 1.5) => {
      T.el.removeAttribute('data-cerca')
      set.encuadra('todo', seg)
    }

    // ── Las lámparas ──
    const dueno = mesas.map((m, i) => (i < Math.ceil(n / 2) ? 0 : 1))
    const lampara = (i, c, seg) => set.prende(`luz${i + 1}`, c, seg)
    const suLuz = (i, seg = 0.6, k = 1) => lampara(i, dueno[i] == null ? NADA : por(COLOR[dueno[i]].luz, k), seg)
    /** Prende y baja de ese color hasta que alguien la atienda. */
    const late = (i, c) => {
      if (quieto) return lampara(i, c, 0)
      lampara(i, por(c, 0.42), 0.25)?.then(() => !T.cerrado && set.prende(`luz${i + 1}`, por(c, 1.2), 0.46, { repeat: -1, yoyo: true, ease: 'sine.inOut' }))
    }
    function prenden(seg = 0.09) {
      mesas.forEach((_, i) => {
        lampara(i, NADA, 0)
        T.despues(0.25 + i * seg, () => {
          suLuz(i, 0.5)
          if (dueno[i] != null) sonido.toca('luz', { vol: 0.35 })
        })
      })
    }
    const cuenta = () => gente.forEach((_, k) => T.$$(`[data-cuantas="${k}"]`).forEach((x) => (x.textContent = `${dueno.filter((d) => d === k).length} mesas`)))
    const nota = (t) => {
      const e = T.$('[data-nota]')
      if (e) e.textContent = t
    }

    let tocaMesa = () => {}
    const sola = n - 1
    const olvidada = Math.min(2, n - 1)

    const HISTORIA = {
      mapa() {
        dueno.forEach((_, i) => (dueno[i] = i === sola ? null : i < Math.ceil(n / 2) ? 0 : 1))
        cuenta()
        nota(`${de(sola)}, sin nadie`)
        prenden()
        T.dice(`Nadie atiende ${suya(sola)}, tóquela para dársela a ${gente[1]}`)
        senalaEn(1.3, sola)
        let paso = 0
        tocaMesa = (i) => {
          vibra()
          if (paso === 0 && i === sola) {
            paso = 1
            senala(-1)
            dueno[i] = 1
            suLuz(i, 0.5)
            sonido.toca('luz')
            cuenta()
            nota('')
            T.dice(`Ahora es de ${gente[1]}, ya no hay pleito por las mesas`)
            T.despues(3.4, () => {
              paso = 2
              late(olvidada, ROJO)
              sonido.toca('toc', { vol: 0.7 })
              acerca(olvidada)
              senala(olvidada)
              nota(`${de(olvidada)}, 12 minutos sola`)
              T.dice(`${Suya(olvidada)} lleva 12 minutos sin que nadie pase, tóquela`)
            })
          } else if (paso === 2 && i === olvidada) {
            paso = 3
            senala(-1)
            suLuz(i)
            sonido.toca('anota')
            nota('')
            T.dice(`A ${gente[dueno[i]]} le avisó su celular, ya va para allá`)
            T.despues(2.6, () => {
              aleja(1.6)
              T.acaba('Cada quien sabe cuáles son las suyas, y ninguna se queda sola', empieza)
            })
          } else {
            // se puede jugar con cualquiera: cambia de manos
            dueno[i] = dueno[i] === 0 ? 1 : 0
            suLuz(i, 0.4)
            sonido.toca('luz', { vol: 0.6 })
            cuenta()
          }
        }
      },

      solicitudes() {
        const pide = T.$('[data-pide]')
        const quiere = ['La cuenta', 'Más tortillas', 'Otra ronda', 'Un cubierto', 'Ordenar', 'La cuenta', 'Servilletas', 'Ordenar']
        dueno.forEach((_, i) => (dueno[i] = 0))
        prenden()
        if (pide) pide.innerHTML = '<p class="sl-calma">Todo tranquilo</p>'
        T.dice('Toque una mesa para llamar al mesero')
        senalaEn(1.2, 1)
        let llama = -1
        tocaMesa = (i) => {
          if (llama >= 0) return
          llama = i
          senala(-1)
          vibra()
          late(i, [1, 1, 1])
          sonido.toca('campana', { vol: 0.6 })
          acerca(i)
          pide.innerHTML = `<p class="sl-llama"><b>${esc(de(i))}</b>${esc(quiere[i])}</p><button type="button" class="sl-boton" data-voy>Ya voy</button>`
          if (!quieto) gsap.fromTo(pide.firstElementChild, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' })
          T.dice(`A ${gente[0]} le llega qué mesa es y qué necesita`)
        }
        T.el.onclick = (e) => {
          if (!e.target.closest('[data-voy]')) return
          suLuz(llama)
          vibra()
          sonido.toca('anota')
          pide.innerHTML = '<p class="sl-calma">Todo tranquilo</p>'
          llama = -1
          aleja()
          T.acaba('Nadie levantó la mano, y el mesero solo dio una vuelta', empieza)
        }
      },

      apoyo() {
        const pide = T.$('[data-pide]')
        const boton = T.$('[data-apoyo]')
        dueno.forEach((_, i) => (dueno[i] = i < Math.min(5, n - 1) ? 0 : 1))
        prenden()
        if (boton) boton.hidden = false
        if (pide) pide.innerHTML = '<p class="sl-calma">Tres le están pidiendo algo a la vez</p>'
        T.despues(1.4, () => [0, 1, 2].forEach((i) => i < n && late(i, por(COLOR[0].luz, 1))))
        T.dice(`${gente[0]} no se da abasto, pida apoyo desde su celular`)
        tocaMesa = () => {}
        T.el.onclick = (e) => {
          if (!e.target.closest('[data-apoyo]')) return
          boton.hidden = true
          vibra()
          sonido.toca('cambia')
          pide.innerHTML = '<p class="sl-calma">Les llegó a todos</p>'
          T.dice('Le llega a todos los que están en el piso')
          mesas.forEach((_, i) => dueno[i] === 1 && gsap.delayedCall(0.1 * i, () => !T.cerrado && lampara(i, por(COLOR[1].luz, 1.5), 0.25)?.then(() => suLuz(i, 0.5))))
          T.despues(2.3, () => {
            dueno[2] = 1
            ;[0, 1, 2].forEach((i) => suLuz(i, 0.7))
            sonido.toca('anota')
            acerca(2)
            pide.innerHTML = `<p class="sl-llama"><b>${esc(gente[1])}</b>tomó ${esc(suya(2))}</p>`
            T.dice(`${gente[1]} tomó ${suya(2)}, y queda anotado que ayudó`)
          })
          T.despues(5.6, () => {
            aleja()
            T.acaba('A fin de mes se sabe quién apoyó más, para premiarlo', empieza)
          })
        }
      },

      cierre() {
        dueno.forEach((_, i) => (dueno[i] = 0))
        prenden(0.05)
        T.$$('[data-tarea]').forEach((b) => b.removeAttribute('data-hecha'))
        T.dice('Ya se fue el último cliente, toque cada tarea cuando quede')
        tocaMesa = () => {}
        T.el.onclick = (e) => {
          const b = e.target.closest('[data-tarea]')
          if (!b || 'hecha' in b.dataset) return
          b.dataset.hecha = ''
          vibra()
          sonido.toca('apaga')
          const van = T.$$('[data-hecha]').length
          const hasta = Math.round((van / tareas.length) * n)
          for (let i = 0; i < hasta; i++) lampara(i, NADA, 0.5)
          if (van === 1) T.dice(`Cada tarea ya tiene quien la haga, nadie discute a la una de la mañana`)
          if (van === tareas.length) T.despues(0.9, () => T.acaba('Quedó todo hecho, y se van a la misma hora', empieza))
        }
      },
    }

    function empieza() {
      T.olvida()
      senala(-1)
      aleja(1.2)
      HISTORIA[modo]()
    }

    if (muestra) {
      const vuelta = () => {
        dueno.forEach((_, i) => (dueno[i] = i < Math.ceil(n / 2) ? 0 : 1))
        prenden(0.16)
        T.despues(3.4, () => late(olvidada, ROJO))
        T.despues(7, () => suLuz(olvidada))
        T.despues(9, () => mesas.forEach((_, i) => T.despues(i * 0.14, () => lampara(i, NADA, 0.5))))
        T.despues(12, vuelta)
      }
      set.listo.then(() => !T.cerrado && vuelta()).catch(() => {})
    } else empieza()
    return T
  },
}
