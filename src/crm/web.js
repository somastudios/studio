import { store } from '../data/store.js'
import { sb, sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { copiar, dia, enlaceWhatsApp, esc, mayus, plural, relativo, telBonito } from '../app/util.js'
import { NICHO } from '../content/nichos/index.js'
import { SOL } from '../content/soluciones.js'
import { V1 } from '../content/visita.js'
import { hayDemo } from '../demos/index.js'
import { T as TEXTOS, TRABAJOS } from '../web/textos.js'
import { marco } from './marco.js'
import { cab, cifra, vacio } from './vistas.js'
import { area, campo, GUARDAR } from './dialogos.js'
import { base } from './cobranza.js'
import { enlaceDemo } from './demos.js'
import { achica } from './fotos.js'
import { ico } from './iconos.js'
import { icoNicho } from '../icons/render.js'
import { botonMas, menu } from './menu.js'
import { apagaTimbre, comoSuena, prendeTimbre } from './timbre.js'

// «Web»: lo que llega por la página pública (web/index.html) y lo que se ve en ella. Los expedientes viven
// aparte de los prospectos, como en otro cajón, hasta que alguien decide pasarlos.

/** En qué va: lo que se elige aquí es lo que ve quien lo mandó, en su página. */
export const VA = {
  nuevo: { t: 'Nuevo', ve: 'Recibido', c: 'azul' },
  leido: { t: 'Leído', ve: 'Leído', c: 'liso' },
  demo: { t: 'Armando su demo', ve: 'Armando la demo', c: 'azul' },
  lista: { t: 'Demo lista', ve: 'Lista', c: 'ok' },
}
const vaDe = (x) => VA[x.va] || VA.nuevo
export const deLaWeb = () => store.lista('web_expedientes').sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))
/** Los que nadie ha abierto todavía. */
export const sinAbrir = () => deLaWeb().filter((x) => (x.va || 'nuevo') === 'nuevo' && !x.prospecto_id)

const PAGINA = () => `${base()}web/`
const suEnlace = (x) => `${PAGINA()}#expediente/${x.id}`
const nichoDe = (x) => NICHO[x.giro] || NICHO.general
const giroDe = (x) => x.giro_otro || (x.giro && x.giro !== 'general' ? nichoDe(x).nombre : 'Giro sin definir')

/** Lo que marcó, con sus respuestas: primero lo que más pesa, luego los sí y al final los a veces. */
function loQueConto(x) {
  const d = x.datos || {}, r = d.respuestas || {}, n = nichoDe(x), peso = { si: 1, aveces: 2 }
  const dichos = n.problemas
    .filter((p) => peso[r[p.id]])
    .map((p) => {
      const m = d.matices?.[p.id] || {}
      return { id: p.id, p, t: p.titulo, aveces: r[p.id] === 'aveces', dijo: (p.matices || []).filter((q) => q.id in m).map((q) => (m[q.id] ? q.si : q.no)), matices: m }
    })
  const propios = (d.propias || []).map((t, i) => ({ id: `propio-${i}`, t, dijo: [], matices: {} }))
  return [...dichos, ...propios].map((h) => ({ ...h, pesa: h.id === d.pesa })).sort((a, b) => b.pesa - a.pesa || !!a.aveces - !!b.aveces)
}
/** La solución que toca y no choca con lo que contestó. */
const solucionDe = (h) => h?.p?.rutas?.find((q) => SOL[q.sol] && Object.entries(q.pide || {}).every(([k, v]) => h.matices[k] === undefined || h.matices[k] === v))

// ───────────────────────── cuánta gente viene ─────────────────────────

let conteo = null
async function traeConteo(alLlegar) {
  if (!sesion.usuario) return
  const { data } = await sb.from('web_conteo').select('que,n').gte('dia', `${dia().slice(0, 7)}-01`)
  if (!data) return
  const c = {}
  for (const { que, n } of data) c[que] = (c[que] || 0) + n
  if (JSON.stringify(c) !== JSON.stringify(conteo)) (conteo = c), alLlegar()
}

function lectura(n) {
  if (!sesion.usuario) return 'Aquí llegará quien escriba en la página, primero entra con tu cuenta.'
  const w = conteo?.whatsapp || 0, meta = store.ajuste('metas')?.web ?? 20
  if (n) return n === 1 ? 'Hay un negocio que nadie ha abierto, deberías contestarle hoy.' : `Hay ${n} negocios que nadie ha abierto, deberías contestarles hoy.`
  if (!conteo) return 'Lo que se conteste en la página llega aquí al momento.'
  if (!w) return `Este mes todavía no escribe nadie, la meta son ${meta}.`
  return w >= meta ? `Este mes ya escribieron ${w}, se cumplió la meta.` : `Este mes ${w === 1 ? 'escribió uno' : `escribieron ${w}`}, la meta son ${meta}.`
}

// ───────────────────────── lo que se ve en la página ─────────────────────────

const deLaPagina = () => store.ajuste('web') || {}
/** Todo lo de la página viaja en un solo ajuste. El teléfono y el domicilio salen de los ajustes de Soma. */
const guardaPagina = (cambios) => {
  const c = store.ajuste('contacto') || {}, a = store.ajuste('acuerdo') || {}
  store.ponAjuste('web', { ...deLaPagina(), contacto: { ...(deLaPagina().contacto || {}), domicilio: a.domicilio || '', correo: c.correo || '' }, ...cambios })
}
const trabajos = () => deLaPagina().trabajos || TRABAJOS.map((o) => ({ ...o, permiso: true }))
const guardaTrabajos = (l) => guardaPagina({ trabajos: l })

const GRUPOS = [
  ['La entrada', ['portada.d', 'portada.d2', 'portada.si', 'portada.no', 'sigue', 'quieta.mueve']],
  ['Qué es Soma', ['que.2', 'que.3', 'que.vueltas', 'que.orden']],
  ['Los lugares', ['sistemas.mepasa', 'sistemas.anotado', 'sistemas.probar', 'sistemas.todos']],
  ['El ticket con su negocio', ['muro.t', 'falta.sigue', 'falta.t', 'falta.d', 'falta.va', 'falta.van', 'falta.si', 'falta.ya', 'falta.ya.d', 'falta.tel', 'falta.preguntas', 'falta.deja', 'falta.deja.t', 'falta.deja.d', 'falta.tel.si', 'falta.llego', 'falta.llego.d', 'falta.listo', 'falta.listo.d']],
  ['Cómo se hace', ['pasos.t', 'pasos.1.t', 'pasos.1.d', 'pasos.2.t', 'pasos.2.d', 'pasos.3.t', 'pasos.3.d']],
  ['Los trabajos', ['hechos.t', 'hechos.si', 'trabajos.abrir', 'trabajos.todos']],
  ['Cómo se paga', ['luego.pago.t', 'luego.pago.mes.t', 'luego.pago.mes.d', 'luego.pago.todo.t', 'luego.pago.todo.d', 'luego.pago.nota']],
  ['El final', ['otra.t', 'fin.t', 'fin.d', 'fin.si', 'fin.no', 'fin.idea']],
]
async function dlgTextos() {
  const p = deLaPagina(), van = p.textos || {}
  await dialogo({
    titulo: 'Los textos de la página',
    ancho: 640,
    html: `<p class="dlg-texto">Cada renglón es un renglón en la página, y lo que pongas entre *asteriscos* saldrá escrito a mano. Si borras uno, regresa al original.</p>
      ${GRUPOS.map(([t, l], i) => `<details class="web-grupo"${i ? '' : ' open'}><summary>${t}</summary><div class="a-campos">${l.map((k) => area(TEXTOS[k].split('\n')[0].slice(0, 46), k, van[k] ?? TEXTOS[k], Math.min(4, Math.max(1, Math.ceil(TEXTOS[k].length / 62), TEXTOS[k].split('\n').length)))).join('')}</div></details>`).join('')}`,
    acciones: GUARDAR,
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const textos = {}
      dlg.querySelectorAll('textarea').forEach((e) => {
        const v = e.value.trim()
        if (v && v !== TEXTOS[e.name]) textos[e.name] = v
      })
      guardaPagina({ textos })
      aviso('Los textos se guardaron, la página los tomará al volver a abrirse.', { tipo: 'ok' })
      return true
    },
  })
}

async function dlgTrabajo(o = null) {
  let foto = o?.foto || ''
  await dialogo({
    titulo: o ? o.t : 'Agregar un trabajo',
    ancho: 560,
    html: `<div class="a-campos a-campos--2 a-campos--par">
      ${campo('Nombre', 't', o?.t, 'required autofocus maxlength="24"')}
      ${campo('Qué es', 'q', o?.q, 'placeholder="Ropa para entrenar" maxlength="40"')}
      <div class="a-ancho">${campo('Enlace', 'url', o?.url, 'required type="url" placeholder="https://"')}</div>
      ${area('Qué tiene de especial, en una frase', 'd', o?.d, 2)}
      ${campo('Color de fondo', 'color', o?.color || '#0a4bff', 'type="color"')}
      ${campo('Color de la letra', 'tinta', o?.tinta || '#ffffff', 'type="color"')}
      ${TRABAJOS.some((x) => x.id === o?.id) ? '' : `<div class="a-ancho web-foto"><label class="a-btn">${ico('camara')}<span>Foto de su portada</span><input type="file" accept="image/*" data-foto hidden /></label><img alt="" ${foto ? `src="${foto}"` : 'hidden'} /></div>`}
    </div>`,
    acciones: GUARDAR,
    alAbrir(dlg) {
      dlg.querySelector('[data-foto]')?.addEventListener('change', async (e) => {
        const f = e.target.files[0]
        if (!f) return
        const { blob } = await achica(f, 900), c = document.createElement('canvas'), im = await createImageBitmap(blob)
        // la pantalla de la página mide 832 × 520: se recorta al centro
        c.width = 832
        c.height = 520
        const k = Math.max(832 / im.width, 520 / im.height)
        c.getContext('2d').drawImage(im, (832 - im.width * k) / 2, 0, im.width * k, im.height * k)
        foto = c.toDataURL('image/webp', 0.78)
        Object.assign(dlg.querySelector('.web-foto img'), { src: foto, hidden: false })
      })
    },
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const f = leerCampos(dlg)
      if (!/^https:\/\/\S+\.\S+/.test(f.url || '')) return aviso('El enlace debería empezar con https://.'), false
      const casa = TRABAJOS.some((x) => x.id === o?.id)
      if (!casa && !foto) return aviso('Falta la foto de su portada.'), false
      const n = { ...(o || { id: `t${Date.now().toString(36)}`, permiso: false }), ...f, ...(casa ? {} : { foto }) }
      guardaTrabajos(o ? trabajos().map((x) => (x.id === o.id ? n : x)) : [...trabajos(), n])
      if (!n.permiso) aviso('Quedó guardado, saldrá en la página cuando marques que el dueño dijo que sí.')
      return true
    },
  })
}

// ───────────────────────── La lista ─────────────────────────

const fila = (x) => {
  const v = vaDe(x), nuevo = (x.va || 'nuevo') === 'nuevo' && !x.prospecto_id
  const cuantos = Object.values(x.datos?.respuestas || {}).filter((r) => r === 'si' || r === 'aveces').length + (x.datos?.propias?.length || 0)
  // quien nada más picó «Me pasa» y dejó su WhatsApp no dejó nada a medias
  const pasan = `Le ${cuantos === 1 ? 'pasa 1 cosa' : `pasan ${cuantos} cosas`}`
  const que = x.completo ? (cuantos ? pasan : 'No marcó ningún problema') : x.avance ? `Lo dejó al ${x.avance} %, ya está su WhatsApp` : cuantos ? pasan : 'Dejó su WhatsApp'
  return `<li class="pend">
    <span class="pend-ico pend-ico--${nuevo ? 'azul' : x.prospecto_id ? 'verde' : 'tinta'}">${ico(nuevo ? 'mensaje' : x.prospecto_id ? 'listo' : 'local')}</span>
    <a class="pend-tx" href="#/crm/web/${x.id}"><b>${esc(x.negocio || 'Sin nombre')}</b><span>${esc(`${giroDe(x)}. ${que}, llegó ${relativo(x.creado)}`)}</span></a>
    <div class="pend-acc"><span class="a-chip a-chip--${x.prospecto_id ? 'ok' : v.c}">${x.prospecto_id ? 'Ya es prospecto' : v.t}</span></div>
  </li>`
}
const filaTrabajo = (o, i) => `<li class="pend web-trabajo" data-trabajo="${esc(o.id)}">
  <i class="web-color" style="background:${esc(o.color)}"></i>
  <div class="pend-tx"><b>${esc(o.t)}</b><span>${esc(o.permiso ? (o.oculto ? 'Está guardado, no se ve en la página' : `Sale en ${['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo'][i] || 'último'} lugar`) : 'No se ve, falta que el dueño diga que sí')}</span></div>
  <div class="pend-acc"><label class="web-si"><input type="checkbox" data-permiso ${o.permiso ? 'checked' : ''} /><span>El dueño dijo que sí</span></label></div>
  ${botonMas(o.t)}
</li>`

const TIMBRE = {
  si: ['Este teléfono ya avisa', 'Suena cuando alguien escribe en la página, aunque el CRM esté cerrado.', 'Dejar de avisar'],
  no: ['Avisarme en este teléfono', 'Sonará cuando alguien escriba en la página, aunque el CRM esté cerrado.', 'Prender el aviso'],
  negado: ['Los avisos están bloqueados', 'Se permiten en los ajustes del navegador, en los permisos de este sitio.', ''],
  instala: ['Avisarme en este teléfono', 'En iPhone primero hay que poner la app en la pantalla de inicio y abrirla desde ahí.', ''],
}

export function vistaWeb() {
  let suena = ''
  const m = marco('web', (main) => {
    const l = deLaWeb(), T = trabajos(), t = TIMBRE[suena], falta = !store.ajuste('acuerdo')?.domicilio
    main.innerHTML = `
      ${cab({
        k: l.length ? `${plural(l.length, 'negocio ha escrito', 'negocios han escrito')}` : '',
        t: 'Web',
        emblema: icoNicho('crm-web'),
        extra: `<p class="hoy-lectura">${esc(lectura(sinAbrir().length))}</p>`,
        acc: `<a class="a-btn hoy-boton" href="${PAGINA()}" target="_blank" rel="noopener">${ico('ojo')}<span>Ver la página</span></a><button type="button" class="a-btn hoy-boton" data-textos>${ico('lapiz')}<span>Cambiar los textos</span></button>`,
      })}
      ${conteo ? `<div class="a-rejilla crm-cifras">${cifra(conteo.whatsapp || 0, 'Tocaron WhatsApp este mes')}${cifra(conteo.ticket || 0, 'Terminaron el diagnóstico')}${cifra(conteo.visita || 0, 'Entraron a la página')}</div>` : ''}
      <section class="cuentas-g">
        <div class="hoy-lista-cab"><h2 class="a-h2">Los que escribieron</h2></div>
        ${l.length ? `<ol class="pends">${l.map(fila).join('')}</ol>` : vacio('Todavía no escribe nadie', 'Quien haga el diagnóstico en la página aparecerá aquí con su WhatsApp y todo lo que contestó.', `<button type="button" class="a-btn" data-copia-pagina>Copiar el enlace de la página</button>`)}
      </section>
      ${t && sesion.usuario ? `<section class="cuentas-g"><div class="a-tarjeta web-timbre"><span class="pend-ico pend-ico--${suena === 'si' ? 'verde' : 'azul'}">${ico('telefono')}</span><div class="pend-tx"><b>${t[0]}</b><span>${t[1]}</span></div>${t[2] ? `<button type="button" class="a-btn ${suena === 'si' ? '' : 'a-btn--pri'}" data-timbre>${t[2]}</button>` : ''}</div></section>` : ''}
      <section class="cuentas-g">
        <div class="hoy-lista-cab"><h2 class="a-h2">Los trabajos que se ven</h2><button type="button" class="a-btn a-btn--ch" data-nuevo-trabajo>${ico('mas')}Agregar</button></div>
        <ol class="pends">${T.map(filaTrabajo).join('')}</ol>
      </section>
      ${falta ? `<p class="a-ayuda">El aviso de privacidad de la página debería llevar el domicilio de Soma, se escribe en <a class="a-enlace" href="#/crm/ajustes">Ajustes</a>.</p>` : ''}`
  })
  traeConteo(() => m.repinta())
  comoSuena().then((s) => ((suena = s), m.repinta()))

  const cambia = (id, fn) => guardaTrabajos(fn([...trabajos()], trabajos().findIndex((x) => x.id === id)))
  const alMarcar = (e) => {
    const b = e.target.closest('[data-permiso]')
    if (b) cambia(b.closest('[data-trabajo]').dataset.trabajo, (l, i) => ((l[i] = { ...l[i], permiso: b.checked }), l))
  }
  m.main.addEventListener('change', alMarcar)
  const q = [
    alTocar(m.main, '[data-textos]', () => dlgTextos()),
    alTocar(m.main, '[data-nuevo-trabajo]', () => dlgTrabajo()),
    alTocar(m.main, '[data-copia-pagina]', async () => (await copiar(PAGINA())) && aviso('Enlace copiado.', { tipo: 'ok' })),
    alTocar(m.main, '[data-timbre]', async (b) => {
      b.disabled = true
      try {
        if (suena === 'si') await apagaTimbre()
        else await prendeTimbre()
        aviso(suena === 'si' ? 'Este teléfono ya no avisará.' : 'Listo, te acaba de llegar uno de prueba.', { tipo: 'ok' })
      } catch (e) {
        aviso(/^(Este|No)/.test(e.message) ? e.message : 'No se pudo prender, revisa tu conexión e inténtalo de nuevo.')
      }
      suena = await comoSuena()
      m.repinta()
    }),
    alTocar(m.main, '[data-trabajo] [data-mas-op]', (b) => {
      const id = b.closest('[data-trabajo]').dataset.trabajo, l = trabajos(), i = l.findIndex((x) => x.id === id), o = l[i]
      const mueve = (d) => cambia(id, (L, k) => (L.splice(k + d, 0, L.splice(k, 1)[0]), L))
      menu(o.t, [
        { t: 'Editarlo', ico: 'lapiz', hace: () => dlgTrabajo(o) },
        i > 0 && { t: 'Que salga antes', ico: 'flecha', hace: () => mueve(-1) },
        i < l.length - 1 && { t: 'Que salga después', ico: 'flecha', hace: () => mueve(1) },
        { t: o.oculto ? 'Mostrarlo en la página' : 'Quitarlo de la página', ico: 'ojo', hace: () => cambia(id, (L, k) => ((L[k] = { ...o, oculto: !o.oculto }), L)) },
        !TRABAJOS.some((x) => x.id === id) && { t: 'Borrarlo', ico: 'borrar', peligro: true, hace: () => cambia(id, (L, k) => (L.splice(k, 1), L)) },
      ].filter(Boolean))
    }),
  ]
  return () => {
    m.main.removeEventListener('change', alMarcar)
    q.forEach((f) => f())
    m.cerrar()
  }
}

// ───────────────────────── Uno ─────────────────────────

const EXTRAS = [['quiere', 'Quiere'], ['hoy', 'Se lleva con'], ['gente', 'Trabajan ahí'], ['decide', 'Decide'], ['hora', 'Conviene escribirle']]
const DICE = { cuaderno: 'cuaderno', whatsapp: 'WhatsApp', excel: 'Excel', sistema: 'un sistema', memoria: 'la memoria', 1: 'una persona', '2-5': 'de 2 a 5', '6-15': 'de 6 a 15', 16: 'más de 15', yo: 'quien contestó', varios: 'entre varios', otro: 'alguien más', mañana: 'en la mañana', tarde: 'en la tarde', noche: 'en la noche', igual: 'a cualquier hora' }

/** Pasa el expediente a prospectos: el negocio, su diagnóstico y lo que marcó, sin volver a capturar nada. */
export function pasaAProspectos(x) {
  const d = x.datos || {}, dichos = loQueConto(x), tel = String(x.telefono || '').slice(-10)
  const ya = store.lista('prospectos').find((p) => tel && String(p.telefono || '').replace(/\D/g, '').slice(-10) === tel)
  const hora = d.extras?.hora && d.extras.hora !== 'igual' ? DICE[d.extras.hora] : null
  const p = ya || store.guardar('prospectos', { negocio: x.negocio, nicho: nichoDe(x).id, nicho_otro: x.giro_otro || null, contacto: x.contacto || '', telefono: telBonito(x.telefono), etapa: 'visitado', origen: 'web', mejor_hora: hora, proxima_accion: 'Contestarle por WhatsApp', proxima_fecha: dia() })
  const frec = V1.cartas.frecs.find((f) => f.id === d.frecuencia)
  const v = store.guardar('visitas', {
    prospecto_id: p.id, tipo: 1, inicio: x.creado, fin: x.actualizado, presentadores: [], graba: false, estado: 'terminada', notas: 'Lo contestó en la página, sin visita.',
    datos: { web: x.id, marcados: dichos.map((h) => h.id), propios: dichos.filter((h) => !h.p).map((h) => ({ id: h.id, titulo: h.t, area: null, propio: true, senal: '', matices: [], rutas: [] })), ronda: {}, escena: 0, urgente: dichos[0]?.id || null, frecuencia: frec && dichos[0] ? { [dichos[0].id]: frec.id } : {} },
  })
  dichos.forEach((h, orden) => {
    const s = solucionDe(h)
    store.guardar('hallazgos', { prospecto_id: p.id, visita_id: v.id, problema_id: h.id, area: h.p?.area || null, titulo: h.t, matices: h.matices, etiquetas: [orden === 0 && frec?.e, h.aveces && 'A veces', ...h.dijo].filter(Boolean), rutas: s ? [{ sol: s.sol, reaccion: 'sugerida' }] : [], estado: 'detectado', a_medida: !h.p, orden })
  })
  store.guardar('web_expedientes', { id: x.id, prospecto_id: p.id })
  store.anotar(p.id, 'visita', 'Hizo el diagnóstico en la página, llegó con todo contestado.', { web: x.id }, sesion.nombre)
  return p
}

export function vistaExpedienteWeb({ id }) {
  const uno = () => store.uno('web_expedientes', id)
  const cambia = (c) => store.guardar('web_expedientes', { id, ...c })
  const m = marco('web', (main) => {
    const x = uno()
    if (!x) {
      main.innerHTML = `${cab({ k: '<a class="a-enlace" href="#/crm/web">Web</a>', t: 'No está' })}${vacio('Este expediente no aparece', 'Puede que todavía no baje a este dispositivo, inténtalo en un momento.')}`
      return
    }
    const d = x.datos || {}, dichos = loQueConto(x), p = x.prospecto_id && store.uno('prospectos', x.prospecto_id)
    const no = nichoDe(x).problemas.filter((q) => d.respuestas?.[q.id] === 'no'), va = Object.keys(VA), k = Math.max(0, va.indexOf(x.va))
    const demos = [...new Map(dichos.map(solucionDe).filter(Boolean).map((r) => SOL[r.sol]).filter((s) => s.demo && hayDemo(s.demo.modulo, s.demo.vista)).map((s) => [s.nombre, s])).values()].slice(0, 4)
    const hola = `Hola${x.contacto ? `, ${x.contacto.split(' ')[0]}` : ''}. ${sesion.nombre ? `Soy ${sesion.nombre}, de Soma. ` : 'Escribo de Soma. '}Ya leí lo que contó de ${x.negocio}${dichos[0] ? `, sobre todo lo de «${dichos[0].t.toLowerCase()}»` : ''}.${d.extras?.quiere ? ` Vi que quiere ver «${d.extras.quiere}» funcionando.` : ''}`
    main.innerHTML = `
      ${cab({
        k: `<a class="a-enlace" href="#/crm/web">Web</a> / llegó ${esc(relativo(x.creado))}`,
        t: esc(x.negocio || 'Sin nombre'),
        emblema: icoNicho(nichoDe(x).icono),
        extra: `<p class="hoy-lectura">${esc([giroDe(x), x.contacto, telBonito(x.telefono)].filter(Boolean).join(' · '))}${x.completo ? '' : x.avance ? `. Lo dejó al ${x.avance} %, pero su WhatsApp ya está aquí.` : '. Llegó desde el ticket de la página.'}</p>`,
        acc: `<a class="a-btn a-btn--pri a-btn--g" href="${esc(enlaceWhatsApp(x.telefono, hola))}" target="_blank" rel="noopener">${ico('mensaje')}Contestarle</a>${p ? `<a class="a-btn" href="#/crm/prospecto/${p.id}">Ver su expediente</a>` : '<button type="button" class="a-btn" data-pasa>Pasar a prospectos</button>'}`,
      })}
      <div class="web-dos">
        <section><h2 class="a-h2">Lo que contó</h2>
          ${dichos.length ? `<ol class="web-dichos">${dichos.map((h) => `<li${h.pesa ? ' class="pesa"' : ''}><b>${esc(h.t)}</b>${h.pesa ? '<span class="a-chip a-chip--azul">Lo que más pesa</span>' : ''}${h.p ? '' : '<span class="a-chip">Con sus palabras</span>'}<p>${esc([h.aveces ? 'A veces' : '', ...h.dijo].filter(Boolean).join(' · '))}</p></li>`).join('')}</ol>` : vacio(x.completo ? 'No marcó ningún problema' : 'Todavía no dice qué le pasa', 'Puede que solo quiera platicar, deberías escribirle.')}
          ${d.frecuencia ? `<p class="a-p">${esc(V1.cartas.frecs.find((f) => f.id === d.frecuencia)?.e || '')}.</p>` : ''}
          <dl class="a-datos">${EXTRAS.filter(([q]) => d.extras?.[q]).map(([q, t]) => `<dt>${t}</dt><dd>${esc(mayus(d.extras[q].split(', ').map((z) => DICE[z] || z).join(', ')))}</dd>`).join('')}</dl>
          ${no.length ? `<details class="web-grupo"><summary>${plural(no.length, 'cosa que dijo que no le pasa', 'cosas que dijo que no le pasan')}</summary><ul>${no.map((q) => `<li>${esc(q.titulo)}</li>`).join('')}</ul></details>` : ''}
        </section>
        <section class="a-tarjeta web-suya"><h2 class="a-h2">Lo que ve en su página</h2>
          <div class="web-pasos" role="group" aria-label="En qué va">${va.map((q, i) => `<button type="button" data-va="${q}" class="${i <= k ? 'si' : ''}" aria-pressed="${i === k}">${VA[q].ve}</button>`).join('')}</div>
          <form data-suya>
            ${area('Un mensaje para quien lo mandó', 'mensaje', x.mensaje || '', 3, 'Ya vimos lo de la fila, el jueves queda la demo.')}
            ${campo('El enlace de su demo', 'demo', x.demo || '', 'type="url" placeholder="https://"')}
            ${demos.length ? `<div class="web-demos"><span class="a-ayuda">Las que resuelven lo que marcó:</span>${demos.map((s) => `<button type="button" class="a-chip" data-demo="${esc(enlaceDemo(s.demo, nichoDe(x).id, x.negocio))}">${esc(s.nombre)}</button>`).join('')}</div>` : ''}
            ${area('Nota para el equipo, no se ve en la página', 'nota', x.nota || '', 2)}
            <div class="a-fila"><button class="a-btn a-btn--pri">Guardar</button><button type="button" class="a-btn" data-copia>Copiar su enlace</button></div>
          </form>
        </section>
      </div>`
  })
  // abrirlo es leerlo: en su página ya le sale que el equipo lo vio
  const x0 = uno()
  if (x0 && (x0.va || 'nuevo') === 'nuevo' && sesion.usuario) cambia({ va: 'leido' })
  const alGuardar = (e) => {
    if (!e.target.matches('[data-suya]')) return
    e.preventDefault()
    const f = leerCampos(e.target)
    if (f.demo && !/^https:\/\//.test(f.demo)) return aviso('El enlace debería empezar con https://.')
    cambia({ mensaje: f.mensaje || null, demo: f.demo || null, nota: f.nota || null, ...(f.demo && uno().va !== 'lista' ? { va: 'lista' } : {}) })
    aviso(f.demo ? 'Guardado, ya puede ver su demo en su página.' : 'Guardado, así lo verá en su página.', { tipo: 'ok' })
  }
  m.main.addEventListener('submit', alGuardar)
  const q = [
    alTocar(m.main, '[data-va]', (b) => (cambia({ va: b.dataset.va }), m.repinta())),
    alTocar(m.main, '[data-demo]', (b) => (m.main.querySelector('[name="demo"]').value = b.dataset.demo)),
    alTocar(m.main, '[data-copia]', async () => (await copiar(suEnlace(uno()))) && aviso('Enlace copiado, ahí ve cómo va lo suyo.', { tipo: 'ok' })),
    alTocar(m.main, '[data-pasa]', () => {
      const p = pasaAProspectos(uno())
      aviso(`${p.negocio} ya está en prospectos, con todo lo que contestó.`, { tipo: 'ok' })
      ir(`/crm/prospecto/${p.id}`)
    }),
  ]
  return () => {
    m.main.removeEventListener('submit', alGuardar)
    q.forEach((f) => f())
    m.cerrar()
  }
}
