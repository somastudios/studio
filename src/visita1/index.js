import { montarDeck } from '../deck/montar.js'
import { ir } from '../app/router.js'
import { confirmar } from '../app/capas.js'
import { ahora, duracion } from '../app/util.js'
import { store } from '../data/store.js'
import { crearEstado } from './estado.js'
import { grabadora } from './grabadora.js'
import './local-giros.js' // los locales de «Por dentro»
import { portada } from './portada.js'
import { trato, cartas } from './expres.js'
import { diagnostico } from './diagnostico.js'
import { expediente, despedida } from './cierre.js'
import { agenda } from './cita.js'
import { MINUTOS_VISITA } from '../config.js'
import { V1 } from '../content/visita.js'

// La primera visita, de principio a fin, en diez minutos. Siete láminas: el trato (sin vender),
// lo que le pasa (una cosa a la vez), cómo se resuelve lo que más le pesa (con la demo en su
// mano), lo que entendimos, la fecha y las gracias. De precios no se habla: eso es la segunda.

export function vistaVisita1({ id }) {
  const E = crearEstado(id)
  if (!E) return void ir('/crm')
  let cerrada = E.visita.estado && E.visita.estado !== 'en_curso'

  async function finalizar(estado = 'terminada') {
    if (cerrada) return
    cerrada = true
    const g = await grabadora.detener().catch(() => null)
    E.ponVisita({ estado, fin: ahora(), ...(g ? { audio_ruta: g.ruta, audio_seg: g.seg } : {}) })
    if (!E.prospecto.etapa || E.prospecto.etapa === 'nuevo') E.ponProspecto({ etapa: 'visitado' })
    store.anotar(E.prospecto.id, 'visita', estado === 'terminada' ? 'Primera visita completada.' : 'La visita terminó antes de llegar al final.', { visita_id: E.visita.id }, E.quien())
    const dec = E.datos.decisor
    if (dec?.decide === 'no') store.anotar(E.prospecto.id, 'nota', `Quien decide es ${dec.nombre || 'otra persona'}, la segunda visita debería ser con esa persona.`, { visita_id: E.visita.id }, E.quien())
    store.sincronizar()
  }

  const scenes = [portada(E), trato(E), cartas(E), diagnostico(E), expediente(E), agenda(E), despedida(E, { alLlegar: () => finalizar('terminada') })]
  const DESDE = scenes.findIndex((x) => x.id === 'cartas') // el reloj corre desde las preguntas

  async function salir() {
    if (!cerrada) {
      const ok = await confirmar({ titulo: '¿Terminar la visita aquí?', texto: 'Lo que ya registraste se queda guardado en el expediente.', si: 'Terminar', no: 'Seguir presentando' })
      if (!ok) return
      await finalizar('salida_rapida')
    }
    ir(`/visita/${E.visita.id}/cierre`)
  }

  const d = montarDeck({
    scenes,
    inicial: cerrada ? 0 : E.datos.escena || 0,
    titulo: `${E.negocio} · Soma`,
    alSalir: salir,
    extraHud: `<span class="hud-reloj t-label" hidden aria-label="Tiempo de la visita"><b>0</b> / ${MINUTOS_VISITA} min</span>${E.visita.graba ? '<button type="button" class="hud-rec t-label" data-rec aria-label="Pausar o reanudar la grabación"><i></i><span>0:00</span></button>' : ''}<button type="button" class="hud-salir t-label" data-act="salir">Salir</button>`,
    alCambiar(i) {
      E.datos.escena = i
      if (!cerrada && i >= DESDE && !E.datos.reloj) E.datos.reloj = Date.now()
      E.guardaDatos()
      pintaReloj()
    },
  })

  // El reloj de la esquina: los minutos que van de los que se pidieron. Cuando se cumplen solo
  // cambia de color: quien presenta decide si pregunta «¿le sigo o lo dejamos aquí?».
  const relojEl = document.querySelector('.hud-reloj')
  function pintaReloj() {
    if (!relojEl || cerrada || !E.datos.reloj) return
    const min = Math.floor((Date.now() - E.datos.reloj) / 60000)
    relojEl.hidden = false
    relojEl.querySelector('b').textContent = String(min)
    relojEl.classList.toggle('es-cumplido', min >= MINUTOS_VISITA)
    relojEl.title = min >= MINUTOS_VISITA ? V1.trato.cumplido.replace('{minutos}', MINUTOS_VISITA) : ''
  }
  pintaReloj()
  const relojCada = setInterval(pintaReloj, 10000)

  // Grabación: empieza con la presentación. El botón del HUD la pausa.
  let reloj = 0
  const rec = document.querySelector('.hud-rec')
  if (rec && !cerrada) {
    grabadora.iniciar(E.visita.id).then((ok) => {
      if (!ok) rec.classList.add('es-off')
    })
    const pinta = () => {
      rec.querySelector('span').textContent = duracion(grabadora.segundos)
      rec.classList.toggle('es-pausa', !grabadora.grabando)
    }
    reloj = setInterval(pinta, 1000)
    rec.addEventListener('click', () => {
      grabadora.alternar()
      pinta()
    })
  }

  return () => {
    clearInterval(reloj)
    clearInterval(relojCada)
    d.destruir()
  }
}
