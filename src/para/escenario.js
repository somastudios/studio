import gsap from 'gsap'
import { montaCortina } from '../visita1/cortina.js'
import { montaLocal } from '../visita1/local.js'

// El escenario de la página del dueño: lo que pasa arriba (o a un lado) mientras el texto avanza.
//
//   hola      la cortina de su negocio, cerrada, con un letrero azul para él. Se abre sola.
//   pesa      se entra al local y alguien está amarrado por el problema que marcó.
//   resuelto  el punto suelta el hilo: la misma escena, ya sin el problema.
//   todo      la cámara se abre: el local completo, con los hilos que faltan.
//   cita      otra vez la calle: baja la cortina y queda el letrero con la fecha.
//
// La propuesta (src/propuesta) se queda en la calle: `cerca` y `lejos` de la puerta, con el dueño
// enseñando su celular, y `decide` al final. `sitio()` dice junto a qué se queda ahí el punto.
//
// Si su local no alcanza a cargar (sin señal), todo pasa en la calle: la cámara se acerca a la
// puerta y ahí es donde el hilo amarra al dueño.
// Se puede llegar a cualquier paso desde cualquier otro, y a medio movimiento.

const ABIERTA = 0.95 // el segundo de la despedida en que la cortina sigue arriba
const CERRADA = 3.9 // y en el que ya bajó, con el letrero puesto
const CERCA = 1.72 // cuánto se acerca a la puerta mientras no llega el local

export function montaEscenario(raiz, { dot, marca, punto, giro, familia, icono, negocio, letreroHola, letreroCita, problema, otros, tableta, reduced, sitio }) {
  const calle = raiz.querySelector('.pa-calle')
  const dentro = raiz.querySelector('.pa-dentro')
  const ancla = raiz.querySelector('.cl-ancla')
  const nudo = raiz.querySelector('.pa-nudo')
  const reloj = { t: CERRADA, abre: true, abierto: false }
  let suelo = 0
  let techo = 0
  let local = null
  let paso = null
  let suelto = false
  let maneja = true // el punto lo mueve la cortina
  let yaAbrio = false
  let tl = gsap.timeline()
  let correr = null // lo que mueve el reloj de la cortina
  let eje = [0, 0] // de dónde se acerca la calle: lo que está ahí no se mueve

  const cortina = montaCortina(calle.firstElementChild, {
    giro,
    familia,
    icono,
    negocio,
    lineas: letreroHola,
    reloj,
    reduced,
    ancla,
    hilo: true,
    mueve: (v) => maneja && dot.set(v),
  })
  const enLocal = (p) => !!local && p !== 'hola' && p !== 'cita'

  /** El reloj de la cortina va a `t` en `dur` segundos y luego sigue solo. */
  function corre(t, dur, { alFinal, delay = 0 } = {}) {
    correr?.kill()
    correr = gsap.to(reloj, {
      t,
      duration: dur,
      delay,
      ease: 'none',
      onComplete() {
        alFinal?.()
        // ya abierta, el tiempo sigue para atrás: así saludan sin fin y nunca llega el primer tirón
        if (t <= ABIERTA) correr = gsap.to(reloj, { t: '-=3600', duration: 3600, ease: 'none' })
      },
    })
  }
  /** Sube la cortina. Con `prisa`, porque ya va a otro lado, el punto no la acompaña. */
  function abre({ prisa = false, delay = 0 } = {}) {
    reloj.abierto = true
    reloj.abre = true
    if (reduced) return cortina.encuadra()
    if (reloj.t > CERRADA) reloj.t = CERRADA
    if (prisa) return reloj.t > ABIERTA ? corre(ABIERTA, 0.36) : undefined
    maneja = true
    corre(ABIERTA, 2.3, {
      delay,
      alFinal() {
        maneja = false
        if (paso === 'hola') dot.to(marca, { duration: 0.8, ease: 'expo.inOut' })
      },
    })
  }
  function cierra() {
    reloj.abierto = false
    reloj.abre = false
    cortina.libre()
    cortina.letrero(letreroCita)
    if (reduced) return cortina.encuadra(), dot.snap(ancla)
    reloj.t = 0.25
    dot.to(ancla, { duration: 0.6, ease: 'power3.inOut', onComplete: () => (maneja = true) })
    corre(6.5, 6.25, { alFinal: () => dot.snap(ancla) })
  }

  const apoya = (p) => ((eje = p), gsap.set(calle, { transformOrigin: `${p[0]}px ${p[1]}px` }))
  /** Donde no hay local: se acerca a la puerta, o se aleja, sin mover el piso. */
  function acerca(k, dur = 1.05) {
    const ya = gsap.getProperty(calle, 'scaleX')
    if (ya === k) return
    if (ya === 1) apoya(cortina.puerta(6))
    calle.classList.remove('pa-cerca')
    // de cerca se vuelve a dibujar una vez, para que las líneas queden nítidas
    tl.to(calle, { scale: k, duration: reduced ? 0 : dur, ease: 'expo.inOut', onComplete: () => calle.classList.toggle('pa-cerca', k > 1) }, 0)
  }

  /** De la calle al local, por la puerta. */
  function entra(en = 0) {
    const [x, y] = cortina.puerta()
    if (gsap.getProperty(calle, 'scaleX') === 1) apoya([x, y])
    calle.classList.remove('pa-cerca')
    gsap.set(dentro, { transformOrigin: `${x}px ${y}px`, display: 'block' })
    local.descansa(false)
    if (reduced) return gsap.set(calle, { display: 'none' }), gsap.set(dentro, { autoAlpha: 1, scale: 1 })
    tl.to(calle, { scale: 3.1, duration: 0.62, ease: 'power2.in' }, en)
    tl.to(calle, { autoAlpha: 0, duration: 0.2, ease: 'none' }, en + 0.42)
    tl.set(calle, { display: 'none' }, en + 0.63)
    tl.fromTo(dentro, { scale: 0.66, autoAlpha: 0 }, { scale: 1, duration: 0.85, ease: 'expo.out' }, en + 0.44)
    tl.to(dentro, { autoAlpha: 1, duration: 0.2, ease: 'none' }, en + 0.44)
  }
  /** Y de regreso. */
  function sale() {
    gsap.set(calle, { display: 'block' })
    const fin = () => (local?.descansa(true), gsap.set(dentro, { display: 'none' }))
    if (reduced) return gsap.set(dentro, { autoAlpha: 0 }), fin(), gsap.set(calle, { scale: 1, autoAlpha: 1 })
    tl.to(dentro, { scale: 0.6, autoAlpha: 0, duration: 0.34, ease: 'power2.in' }, 0)
    tl.call(fin, null, 0.35)
    tl.to(calle, { scale: 1, duration: 0.8, ease: 'expo.out' }, 0.22)
    tl.to(calle, { autoAlpha: 1, duration: 0.2, ease: 'none' }, 0.22)
  }

  /** El punto va al nudo y lo suelta. `en` es cuándo pega. */
  function suelta() {
    suelto = true
    const golpe = 0.44
    if (reduced) {
      if (local) local.suelta(problema, { seco: true, tableta })
      else cortina.suelta({ seco: true })
      return dot.snap(marca)
    }
    tl.call(() => dot.to(sitioNudo(), { duration: 0.42, ease: 'power3.in' }), null, 0.02)
    tl.call(() => (dot.pulse(1.6), local ? local.suelta(problema, { tableta }) : cortina.suelta()), null, golpe)
    tl.call(() => dot.to(marca, { duration: 0.8, ease: 'expo.inOut' }), null, golpe + 0.24)
  }
  function sitioNudo() {
    if (local) return local.sitio(problema)
    const k = gsap.getProperty(calle, 'scaleX')
    const [x, y] = cortina.nudo().map((v, i) => eje[i] + (v - eje[i]) * k)
    Object.assign(nudo.style, { left: x + 'px', top: y + 'px' })
    return nudo
  }
  function amarra() {
    suelto = false
    if (local) local.amarra(problema)
    else cortina.amarra()
  }

  const PASOS = {
    hola(de) {
      if (enLocal(de)) sale()
      else acerca(1)
      cortina.libre()
      if (!yaAbrio) abre({ delay: 1.9 })
      else if (de === 'cita') (cortina.letrero(letreroHola), abre({}))
      else {
        abre({ prisa: true })
        dot.to(marca, { duration: 0.7, ease: 'expo.inOut' })
      }
      yaAbrio = true
    },
    pesa(de) {
      maneja = false
      yaAbrio = true
      const deLaCalle = !enLocal(de)
      abre({ prisa: true })
      // si lo agarró a media cortina, primero vuelve a su aro
      if (dot.anchor !== marca) dot.to(marca, { duration: 0.55, ease: 'expo.inOut' })
      if (local) {
        if (suelto) amarra()
        if (deLaCalle) {
          local.contesta(problema, null)
          local.ve(problema, { seco: true })
          entra()
          // el hilo llega cuando ya se vio quién es
          tl.call(() => local.contesta(problema, 'si'), null, reduced ? 0 : 1.15)
        } else local.ve(problema)
      } else {
        acerca(CERCA)
        tl.call(amarra, null, reduced ? 0 : 0.7)
      }
      if (reduced) return dot.snap(punto)
      tl.call(() => dot.to(punto, { duration: 0.7, ease: 'expo.inOut' }), null, deLaCalle && local ? 1.7 : 1.25)
    },
    resuelto(de) {
      maneja = false
      yaAbrio = true
      abre({ prisa: true })
      if (local) {
        if (!enLocal(de)) {
          // llegó de un brinco: ya resuelto
          local.contesta(problema, 'si')
          local.ve(problema, { seco: true })
          entra()
          if (!suelto) (suelto = true), local.suelta(problema, { seco: true, tableta })
        } else if (de === 'pesa' && !suelto) return suelta()
        else local.ve(problema)
      } else {
        acerca(CERCA)
        if (de === 'pesa' && !suelto) return suelta()
        cortina.amarra({ seco: true })
        cortina.suelta({ seco: true })
        suelto = true
      }
      dot.to(marca, { duration: 0.7, ease: 'expo.inOut' })
    },
    todo(de) {
      if (!local) {
        // sin local no hay más hilos que enseñar: la cámara se aleja y ellos siguen contentos
        if (gsap.getProperty(calle, 'scaleX') !== 1) acerca(1)
        else if (!suelto) (suelto = true), cortina.amarra({ seco: true }), cortina.suelta({ seco: true })
        maneja = false
        yaAbrio = true
        abre({ prisa: true })
        return void dot.to(marca, { duration: 0.7, ease: 'expo.inOut' })
      }
      maneja = false
      yaAbrio = true
      abre({ prisa: true })
      if (!enLocal(de)) {
        local.contesta(problema, 'si')
        entra()
      }
      if (!suelto) (suelto = true), local.suelta(problema, { seco: true, tableta })
      local.general({ seco: !enLocal(de) })
      dot.to(marca, { duration: 0.7, ease: 'expo.inOut' })
    },
    // La propuesta no entra al local: se queda en la calle, cerca o lejos de la puerta, con ellos
    // trabajando adentro.
    cerca() {
      maneja = false
      yaAbrio = true
      abre({ prisa: true })
      acerca(1.42)
      cortina.ensena() // el dueño saca su celular: ahí trae su sistema
      dot.to(marca, { duration: 0.7, ease: 'expo.inOut' })
    },
    lejos() {
      maneja = false
      yaAbrio = true
      abre({ prisa: true })
      acerca(1)
      cortina.ensena()
      // el punto pasa por su aro y luego se queda junto a lo que haya elegido
      dot.to(marca, { duration: 0.6, ease: 'expo.inOut' })
      const a = sitio?.()
      if (a) reduced ? dot.snap(a) : tl.call(() => dot.to(a, { duration: 0.7, ease: 'expo.inOut' }), null, 0.85)
    },
    decide() {
      PASOS.lejos()
    },
    cita(de) {
      maneja = false
      yaAbrio = true
      abre({ prisa: true })
      if (enLocal(de)) {
        sale()
        tl.call(cierra, null, reduced ? 0 : 0.75)
      } else {
        // la cortina baja cuando la cámara ya se alejó
        const lejos = gsap.getProperty(calle, 'scaleX') === 1
        acerca(1, 0.8)
        tl.call(cierra, null, reduced ? 0 : lejos ? 0.4 : 0.82)
      }
    },
  }

  const api = {
    /** Lleva la escena a ese paso, venga de donde venga. */
    ve(nuevo) {
      if (nuevo === paso) return
      const de = paso
      paso = nuevo
      tl.kill()
      tl = gsap.timeline()
      PASOS[nuevo](de)
    },
    get paso() {
      return paso
    },
    /** Ya llegó el local de su giro. */
    conLocal() {
      const van = [problema, ...otros]
      local = montaLocal(dentro.firstElementChild, { giro, negocio, respuestas: Object.fromEntries(van.map((id) => [id, 'si'])), solo: van, resueltas: true, reduced })
      if (!local.tiene(problema)) {
        local.destruir()
        local = null
        return
      }
      local.descansa(true)
      gsap.set(dentro, { autoAlpha: 0, display: 'none' })
      mide()
      // si ya iba más adelante, se cambia de la calle al local
      const iba = paso
      if (iba && iba !== 'hola' && iba !== 'cita') {
        cortina.libre()
        paso = 'hola'
        suelto = false
        api.ve(iba)
      }
    },
    encuadra(y, arriba) {
      ;[suelo, techo] = [y, arriba]
      cortina.encuadra(suelo || undefined, techo)
      apoya(local && dentro.style.display !== 'none' ? cortina.puerta() : cortina.puerta(6))
      mide()
      if (!maneja) requestAnimationFrame(() => dot.snap())
    },
    toca() {
      if (paso === 'cita' || paso === 'hola') cortina.empuja()
    },
    /** Les dio gusto: brincan los dos. */
    festeja: () => !reduced && cortina.festeja(),
  }
  function mide() {
    if (!local) return
    const oculto = dentro.style.display === 'none'
    if (oculto) dentro.style.display = 'block'
    local.piso(suelo)
    local.encuadra()
    if (oculto) dentro.style.display = 'none'
  }
  return api
}
