import { abrirApp, alTocar } from '../app/vista.js'
import { ir } from '../app/router.js'
import { reducido } from '../app/transicion.js'
import { leerCampos } from '../app/capas.js'
import { dia, duracion, esc, fecha, sumaDias, telBonito } from '../app/util.js'
import { store } from '../data/store.js'
import { ETAPAS, MOTIVOS } from '../data/esquema.js'
import { sesion } from '../app/sesion.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { enlacePagina, mandada, mandarPagina } from '../crm/pagina.js'
import { editarCita } from '../crm/dialogos.js'
import { ico } from '../crm/iconos.js'
import { cajaFachada, montaFachada } from './fachada.js'

// Al salir del negocio: un minuto para anotar cómo fue, mientras está fresco. Esto no lo ve el
// cliente. En qué quedó decide lo que sigue: sale solo en «Para hoy» el día que toque.

export const ANIMOS = [
  { id: 'abierto', t: 'Abierto', d: 'Platicó y contó sus problemas' },
  { id: 'neutral', t: 'Neutral', d: 'Escuchó, sin soltar mucho' },
  { id: 'cerrado', t: 'Cerrado', d: 'A la defensiva o con prisa' },
]

export const RESULTADOS = [
  { id: 'agendo', t: 'Agendó la segunda visita', ico: 'cita' },
  { id: 'avisa', t: 'Quedó de avisar', ico: 'reloj', dias: 3, sigue: 'Preguntarle qué decidió, quedó de avisar' },
  { id: 'no_decide', t: 'No estaba quien decide', ico: 'persona', dias: 2, sigue: 'Volver cuando esté quien decide' },
  { id: 'mal_momento', t: 'Mal momento, hay que volver', ico: 'sigue', dias: 7, sigue: 'Volver otro día' },
  { id: 'no_interesa', t: 'No le interesó', ico: 'cerrar' },
]

export function vistaCierre({ id }) {
  const visita = store.uno('visitas', id)
  const prospecto = visita && store.uno('prospectos', visita.prospecto_id)
  if (!prospecto) return void ir('/crm')
  const app = abrirApp({ tema: 'paper', titulo: '¿Cómo te fue? · Soma' })
  const $ = (s) => app.querySelector(s)
  const suCita = () => store.lista('citas', (c) => c.prospecto_id === prospecto.id && c.tipo === 'visita2' && c.estado !== 'cancelada')[0]
  const cita = suCita()
  const st = { animo: visita.animo || '', resultado: visita.resultado || (cita ? 'agendo' : ''), motivo: prospecto.motivo || '' }
  const n = store.lista('hallazgos', { visita_id: id }).length
  const guardado = [n ? `${n} ${n === 1 ? 'problema anotado' : 'problemas anotados'}` : '', visita.audio_seg ? `${duracion(visita.audio_seg)} de audio` : ''].filter(Boolean).join(' y ')
  const sinDatos = !prospecto.contacto || !prospecto.telefono

  app.innerHTML = `
    <div class="ps piel">
      <header class="ps-cab"><span class="ps-solo">${ico('llave')}Esto solo lo ven ustedes</span></header>
      ${cajaFachada()}
      <div class="ps-hoja">
        <h1 class="a-h1 ps-h">¿Cómo te fue?</h1>
        <p class="ps-sub">${esc(prospecto.negocio)}${guardado ? `, ${guardado}` : ''}</p>

        <section class="ps-paso"><h2 class="ps-t">¿En qué quedó?</h2>
          <div class="ps-quedo" role="group" aria-label="En qué quedó">${RESULTADOS.map((r) => `<button type="button" class="ps-op" data-resultado="${r.id}" aria-pressed="${st.resultado === r.id}">${ico(r.ico)}<span>${r.t}</span></button>`).join('')}</div>
          <div class="ps-sigue" data-sigue></div>
        </section>

        ${
          sinDatos
            ? `<section class="ps-paso"><h2 class="ps-t">¿Con quién hablaste?</h2><div class="a-campos a-campos--2">
          <label class="a-campo"><span>Su nombre</span><input class="a-in" name="contacto" autocomplete="off" autocapitalize="words" value="${esc(prospecto.contacto || '')}" /></label>
          <label class="a-campo"><span>Su WhatsApp</span><input class="a-in" name="telefono" inputmode="tel" autocomplete="off" value="${esc(telBonito(prospecto.telefono || ''))}" /></label></div></section>`
            : ''
        }

        <section class="ps-paso"><h2 class="ps-t">¿Cómo estaba?</h2>
          <div class="ps-animos" role="group" aria-label="Cómo estaba">${ANIMOS.map((a) => `<button type="button" class="ps-animo" data-animo="${a.id}" aria-pressed="${st.animo === a.id}"><b>${a.t}</b><small>${a.d}</small></button>`).join('')}</div>
        </section>

        <section class="ps-paso"><label class="ps-t" for="ps-notas">Lo que no quieras olvidar</label>
          <textarea class="a-in" id="ps-notas" name="notas" rows="4" placeholder="Qué le gustó, qué no le convenció, quién más decide, qué le prometiste.">${esc(visita.notas || '')}</textarea></section>

        <section class="ps-paso" data-su-pagina></section>

        <footer class="ps-pie ps-pie--dos">
          <button type="button" class="a-btn a-btn--pri a-btn--g" data-guardar>Guardar</button>
          <button type="button" class="a-btn a-btn--g" data-nueva>Guardar e ir a otra</button>
        </footer>
      </div>
    </div>`

  const giro = nichoPorId(prospecto.nicho || 'general')
  const local = montaFachada($('.ps-vista .tv'), { gente: store.ajuste('presentadores') || [], reducido })
  local.van(visita.presentadores?.length ? visita.presentadores : [])
  local.pon({ negocio: prospecto.negocio, giro: giro.id, familia: giro.familia, icono: giro.icono })

  /** Lo que pasa después de lo que contestó, a la vista antes de guardar. */
  function pintaSigue() {
    const r = RESULTADOS.find((x) => x.id === st.resultado)
    const z = $('[data-sigue]')
    if (r?.dias) z.innerHTML = `<label class="ps-cuando"><span>Te lo recordará el</span><input class="a-in" type="date" name="cuando" min="${dia()}" value="${prospecto.proxima_fecha > dia() ? prospecto.proxima_fecha : dia(sumaDias(dia(), r.dias))}" /></label>`
    else if (r?.id === 'agendo') {
      const c = suCita()
      z.innerHTML = c?.inicio && !c.por_mensaje ? `<p>${ico('listo')}La cita quedó para el ${esc(fecha(c.inicio, 'larga'))} a las ${esc(fecha(c.inicio, 'hora'))}.</p>` : c ? `<p>${ico('mensaje')}Quedaron de ponerse de acuerdo por mensaje.</p>` : `<p>Falta ponerle fecha. <button type="button" class="a-enlace" data-citar>Apartar el día</button></p>`
    } else if (r?.id === 'no_interesa') z.innerHTML = `<p>¿Por qué no? Saberlo mejora la siguiente visita.</p><div class="ps-motivos">${MOTIVOS.map((m) => `<button type="button" class="ps-motivo" data-motivo="${m.id}" aria-pressed="${st.motivo === m.id}">${esc(m.nombre)}</button>`).join('')}</div>`
    else z.innerHTML = ''
  }

  // la página para mandarle: mientras está fresco, y para quien decide si no estuvo
  function suPagina() {
    const enlace = enlacePagina(prospecto)
    const cuando = mandada(prospecto)
    const caja = $('[data-su-pagina]')
    caja.hidden = !enlace || st.resultado === 'no_interesa'
    if (!caja.hidden)
      caja.innerHTML = `<div class="ps-pagina"><div><h2 class="ps-t">Mándale su página</h2><p>${cuando ? `Se la mandaste ${esc(cuando)}.` : st.resultado === 'no_decide' ? 'Trae su local y lo que le pesa, que se la enseñe a quien decide.' : 'Trae su local, lo que más le pesa y cómo se resuelve.'}</p></div>
        <div class="ps-pagina-b"><button type="button" class="a-btn" data-pagina>${ico('mensaje')}${cuando ? 'Mandar otra vez' : 'Mandársela'}</button><a class="a-btn a-btn--fantasma" target="_blank" rel="noopener" href="${esc(enlace)}">Verla</a></div></div>`
  }
  pintaSigue()
  suPagina()

  const guardar = () => {
    const f = leerCampos(app)
    const r = RESULTADOS.find((x) => x.id === st.resultado)
    store.guardar('visitas', { id, animo: st.animo || null, resultado: st.resultado || null, notas: f.notas || null })
    const cambios = {}
    if (sinDatos) {
      if (f.contacto) cambios.contacto = f.contacto
      if (f.telefono) cambios.telefono = f.telefono.replace(/\D/g, '')
    }
    // con fecha, para que ese día salga solo en «Para hoy»
    if (r?.dias) Object.assign(cambios, { proxima_accion: r.sigue, proxima_fecha: f.cuando || dia(sumaDias(dia(), r.dias)) })
    // agendó: lo que sigue es la cita. Si nadie apartó el día, eso es lo que falta
    if (r?.id === 'agendo') Object.assign(cambios, suCita() ? { proxima_accion: null, proxima_fecha: null } : { proxima_accion: 'Apartar el día de su segunda visita', proxima_fecha: dia(sumaDias(dia(), 1)) })
    if (r && r.id !== 'no_interesa' && prospecto.etapa === 'perdido') Object.assign(cambios, { etapa: 'visitado', motivo: null })
    if (r?.id === 'no_interesa') {
      Object.assign(cambios, { etapa: 'perdido', motivo: st.motivo || null, proxima_accion: null, proxima_fecha: null })
      const porque = MOTIVOS.find((m) => m.id === st.motivo)?.nombre
      if (prospecto.etapa !== 'perdido' || prospecto.motivo !== (st.motivo || null)) store.anotar(prospecto.id, 'etapa', `Pasó a «${ETAPAS.find((e) => e.id === 'perdido').nombre}»${porque ? `: ${porque.toLowerCase()}` : ''}.`, { motivo: st.motivo || null }, sesion.nombre)
    }
    if (Object.keys(cambios).length) store.guardar('prospectos', { id: prospecto.id, ...cambios })
    if (f.notas && f.notas !== visita.notas) store.anotar(prospecto.id, 'nota', f.notas, { visita_id: id }, sesion.nombre)
    store.sincronizar()
  }
  const marca = (attr, valor) => app.querySelectorAll(`[data-${attr}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[attr] === valor)))
  const q = [
    alTocar(app, '[data-animo]', (b) => marca('animo', (st.animo = b.dataset.animo))),
    alTocar(app, '[data-motivo]', (b) => marca('motivo', (st.motivo = b.dataset.motivo))),
    alTocar(app, '[data-resultado]', (b) => {
      marca('resultado', (st.resultado = b.dataset.resultado))
      local.listo(st.resultado === 'agendo')
      pintaSigue()
      suPagina()
      $('[data-sigue]').scrollIntoView({ block: 'nearest', behavior: reducido ? 'auto' : 'smooth' })
    }),
    alTocar(app, '[data-citar]', async () => {
      await editarCita(null, prospecto.id, '', 'visita2')
      pintaSigue()
    }),
    alTocar(app, '[data-pagina]', async () => {
      await mandarPagina(store.uno('prospectos', prospecto.id))
      suPagina()
    }),
    alTocar(app, '[data-guardar]', () => {
      guardar()
      ir(`/crm/prospecto/${prospecto.id}`)
    }),
    alTocar(app, '[data-nueva]', () => {
      guardar()
      ir('/presala')
    }),
  ]
  return () => {
    local.quita()
    q.forEach((f) => f())
  }
}
