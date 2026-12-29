import '../styles/main.css'
import '../styles/scenes.css'
import '../styles/visita.css'
import './para.css'

import { diasPara, esc, plantilla } from '../app/util.js'
import { PARA as T } from '../content/para.js'
import { V1 } from '../content/visita.js'
import { SOL } from '../content/soluciones.js'
import { txt, vocab } from '../content/base.js'
import { LOCALES } from '../visita1/local-registro.js'
import { letreroDe } from '../visita1/cortina.js'
import { clave, desarma } from './enlace.js'
import { $, comparte, junto, paso, parrafo, pon, prueba, titulo } from './hoja.js'
import { CARGA } from './locales.js'

// La página del dueño: la que se le manda por WhatsApp después de la visita. Va aparte de la app
// para que abra en un momento con datos del celular: solo trae el giro que toca. Todo lo que dice
// viene en el enlace (enlace.js). Nunca suena y no guarda nada.
//
// Cómo se mueve está en hoja.js; aquí, qué dice cada paso.

const datos = desarma(location.hash)

const GIROS = import.meta.glob(['../content/nichos/*.js', '!../content/nichos/index.js'])
const idDe = (ruta) => ruta.split('/').pop().slice(0, -3)

/** Lo que dice cada paso. Los que no aplican (nada más que contar, sin solución…) no salen. */
function textos(d, nicho) {
  const v = vocab(nicho)
  const p = d.problema && nicho.problemas.find((x) => clave(x.id, 3) === d.problema)
  const ruta = p && (p.rutas.find((r) => clave(r.sol, 3) === d.solucion) || p.rutas[0])
  const sol = ruta && SOL[ruta.sol]
  const otros = d.otros.map((c) => nicho.problemas.find((x) => clave(x.id, 3) === c)).filter(Boolean)
  const datos = { negocio: d.negocio, quienes: d.quienes, nombre: d.contacto }
  const di = (s) => plantilla(s, datos)
  // si la cita ya pasó, el letrero no puede seguir diciendo que volvemos
  const cita = d.cita?.inicio && diasPara(d.cita.inicio) < 0 ? null : d.cita
  const letrero = letreroDe(cita, V1.cierre.letrero)
  const hayFecha = !!cita?.inicio
  const tituloProblema = p ? txt(p.titulo, v) : d.titulo
  const dice = [
    paso('hola', titulo(di(d.contacto ? T.hola.t : T.hola.sinNombre), 1) + parrafo(di(!d.quienes ? T.hola.web : / y |,/.test(d.quienes) ? T.hola.varios : T.hola.uno))),
  ]
  if (tituloProblema) {
    dice.push(paso('pesa', `<p class="t-ceja">${otros.length ? T.pesa.k : T.pesa.solo}</p>` + titulo(tituloProblema) + (p?.senal ? parrafo(txt(p.senal, v)) : '')))
    dice.push(
      paso(
        'resuelto',
        `<p class="t-ceja">${T.resuelto.k}</p>` +
          (sol
            ? titulo(sol.nombre) + parrafo(txt(ruta.para, v)) + `<div class="pa-acc"><button type="button" class="vd-v vd-v--pri pa-btn" data-prueba>${T.resuelto.prueba}</button></div><p class="pa-n">${T.resuelto.nota}</p>`
            : titulo(T.resuelto.medida) + parrafo(di(T.resuelto.medidaD))),
      ),
    )
  }
  if (otros.length) dice.push(paso('todo', titulo(T.todo.t) + `<ul class="pa-lista">${otros.map((o) => `<li>${esc(txt(o.titulo, v))}</li>`).join('')}</ul>` + parrafo(T.todo.d)))
  dice.push(
    paso(
      'cita',
      titulo(hayFecha ? `${letrero[0]} ${junto(letrero[1])} ${junto(letrero[2])}` : cita ? T.cita.mensajeT : T.cita.nadaT) +
        parrafo(hayFecha ? T.cita.fecha : cita ? T.cita.mensaje : T.cita.nada) +
        `<div class="pa-acc">${hayFecha ? `<a class="vd-v vd-v--pri pa-btn" data-calendario href="${esc(calendario(d, cita))}" ${conArchivo ? 'download="soma.ics"' : 'target="_blank" rel="noopener"'}>${T.cita.calendario}</a>` : ''}<button type="button" class="vd-v pa-btn" data-comparte>${T.cita.compartir}</button></div>`,
    ),
  )
  return { html: dice.join(''), letrero, problema: p?.id || null, otros: otros.map((o) => o.id), sol }
}

// ── La fecha, a su calendario ──
// En iPhone, un archivo de evento, que abre su calendario (solo Safari lo entiende); en lo demás,
// Google Calendar. Sin zona en los dos: «10 am» son las 10 am de donde está el negocio.
const esIphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
const conArchivo = esIphone && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent)
function calendario(d, cita) {
  const dos = (n) => String(n).padStart(2, '0')
  const local = (x) => `${x.getFullYear()}${dos(x.getMonth() + 1)}${dos(x.getDate())}T${dos(x.getHours())}${dos(x.getMinutes())}00`
  const a = local(cita.inicio)
  const b = local(new Date(cita.inicio.getTime() + 45 * 6e4))
  const detalle = plantilla(T.cita.detalle, { negocio: d.negocio })
  if (!conArchivo) return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: T.cita.evento, dates: `${a}/${b}`, details: detalle, location: d.negocio })
  const limpio = (s) => s.replace(/[\\;,]/g, (c) => '\\' + c)
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Soma//ES', 'BEGIN:VEVENT', `UID:${a}-${clave(d.negocio, 5)}@soma`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${a}`, `DTEND:${b}`, `SUMMARY:${limpio(T.cita.evento)}`, `DESCRIPTION:${limpio(detalle)}`, `LOCATION:${limpio(d.negocio)}`, 'END:VEVENT', 'END:VCALENDAR']
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics.join('\r\n'))
}

async function empieza() {
  const ruta = datos && Object.keys(GIROS).find((r) => clave(idDe(r), 2) === datos.giro)
  const giro = ruta ? idDe(ruta) : null
  const carga = giro && (CARGA[giro] || CARGA.general)().catch(() => null)
  const nicho = ruta ? (await GIROS[ruta]().catch(() => null))?.default : null
  const bien = !!nicho
  const t = bien ? textos(datos, nicho) : null
  if (bien) document.title = `${datos.negocio} · Soma`
  const { escena } = await pon({
    pasos: bien ? t.html : paso('hola', titulo(T.roto.t, 1) + parrafo(T.roto.d)),
    sigue: T.sigue,
    escena: {
      giro: giro || 'otro',
      familia: nicho?.familia || 'otro',
      icono: nicho?.icono || '',
      negocio: datos?.negocio || 'Su negocio',
      letreroHola: [T.para, datos?.contacto || 'usted'],
      letreroCita: t?.letrero || ['Hasta', 'pronto'],
      problema: t?.problema,
      otros: t?.otros || [],
      tableta: !!datos?.tableta,
    },
    // un toque en el dibujo: suelta el nudo o empuja el letrero
    toca: (escena, sigue) => (escena.paso === 'pesa' ? sigue() : escena.toca()),
  })
  $('[data-prueba]')?.addEventListener('click', (e) => prueba(t.sol, { negocio: datos.negocio, giro }, e.currentTarget))
  $('[data-comparte]')?.addEventListener('click', (e) => comparte(e.currentTarget, datos.negocio))

  // el local de su giro llega después: mientras, ya se ve su fachada
  const local = t?.problema && (await carga)
  if (local) {
    LOCALES[giro] = local
    escena.conLocal()
  }
}

empieza()
