// El diagnóstico desde la página, como en la visita en persona: se dice qué pasa, se escoge lo que pesa más, una o dos preguntas
// para entenderlo y sale con qué se quita (propuesta.js), con ese sistema andando (resultado.js). Lo que se contesta se va
// imprimiendo en un ticket (tira.js). El WhatsApp se pide hasta el final, ya que se vio para qué. Con él hay expediente.
import { creaAvance } from './avance.js'
import { viste } from './boton.js'
import { NICHOS, nicho } from '../content/nichos/index.js'
import { adivinaGiro } from '../content/adivina.js'
import { ventana, demo, seguro } from './ventana.js'
import { CONTACTO, DE_CERCA, MENSAJE, pon, wa } from './textos.js'
import { aparta, cuenta, FUERA, guardaMio, manda, mio, ver } from './servidor.js'
import { AZUL } from './cinetica.js'
import { acomoda, deOtro, digitos, nuevo } from './expediente.js'
import { creaTira } from './tira.js'
import { CALMA } from './movimiento.js'
import { propuesta, receta } from './propuesta.js'
import { creaResultado, dos, REGRESA } from './resultado.js'

const T = {
  negocio: { t: '¿Cómo se llama el negocio?', d: 'Son pocas preguntas. Al final sale con qué se quita lo que pesa más.', ph: 'Tacos El Güero', si: 'Seguir' },
  giro: { t: '¿De qué es?', si: 'Sí', no: 'Es de otra cosa', otro: 'De otra cosa' },
  pasa: { t: '¿Qué pasa ahí?', d: 'Es lo que más se oye en {plural}. Se vale más de una.', mas: 'Ver otras {n}', otra: 'Pasa otra cosa', ph: 'Escribirlo aquí', agrega: 'Agregar', si: 'Seguir', nada: 'Falta escoger una.' },
  pesa: { t: '¿Cuál pesa más?', d: 'Por esa se empieza.' },
  matiz: { si: 'Sí', no: 'No' },
  wa: { t: '¿A qué WhatsApp mandamos la demo?', d: 'Ahí se contesta, y nada más para esto.', ph: '341 123 4567', nombre: '¿Con quién hablamos?', si: 'Mandar', mal: 'Faltan números, son 10.' },
}
// lo que ayuda a que la demo salga mejor. Va después de mandar, todo junto y sin obligar
const MAS = [
  ['frecuencia', '¿Cada cuánto pasa?', [['diario', 'Todos los días'], ['semanal', 'Cada semana'], ['aveces', 'De vez en cuando']]],
  ['hoy', '¿Con qué se lleva hoy el negocio?', [['cuaderno', 'Cuaderno'], ['whatsapp', 'WhatsApp'], ['excel', 'Excel'], ['sistema', 'Un sistema'], ['memoria', 'De memoria']], true],
  ['gente', '¿Cuántos trabajan ahí?', [['1', 'Una persona'], ['2-5', 'De 2 a 5'], ['6-15', 'De 6 a 15'], ['16', 'Más de 15']]],
  ['decide', '¿Quién decide estas cosas?', [['yo', 'Yo'], ['varios', 'Entre varios'], ['otro', 'Alguien más']]],
  ['hora', '¿A qué hora conviene escribir?', [['mañana', 'En la mañana'], ['tarde', 'En la tarde'], ['noche', 'En la noche'], ['igual', 'A cualquier hora']]],
]
const AVANZA = { negocio: 0.06, giro: 0.2, pasa: 0.36, pesa: 0.58, m: 0.78 } // cuánto lleva de enrollarse el cable

let d, caja, paso, pasos, R, tira = null, alImprimir = null
/** Nada más mientras se contesta: si ya se dijo que el giro adivinado no era, si se abrieron las demás y si se está escribiendo otra. */
let ve = {}
/** Lo último que toca imprimir: si la impresora todavía no llega, se imprime en cuanto esté. */
const conTira = (f) => ((alImprimir = f), tira && f(tira))

const N = () => nicho(d.giro || 'general')
const cartas = () => [...N().problemas].sort((a, b) => !!b.frecuente - !!a.frecuente)
/** Un «Me pasa» de un lugar que no es de su giro: la queja va como la dijo, y lo que la quita sale del giro de ese lugar. */
const deOtroGiro = (t) => { const q = DE_CERCA.find((x) => x.queja === t); return q && nicho(q.de[0]).problemas.find((p) => p.id === q.de[1]) }
const marcados = () => [...cartas().filter((p) => ['si', 'aveces'].includes(d.respuestas[p.id])).map((p) => ({ id: p.id, t: p.titulo, p })), ...d.propias.map((t, i) => ({ id: `propio-${i}`, t, p: deOtroGiro(t) }))]
const elPesado = () => marcados().find((m) => m.id === d.pesa) || marcados()[0]
/** Lo que le pasa, empezando por lo que más pesa. */
const enOrden = () => { const p = elPesado(); return p ? [p, ...marcados().filter((m) => m.id !== p.id)] : [] }
const folio = (id = d.id) => id.slice(0, 4).toUpperCase()
const laPrimera = () => propuesta(elPesado()?.p, d.matices[elPesado()?.id], N())

/** Las preguntas que tocan. De lo que pesa más se pregunta lo que cambia la respuesta; de lo demás, nada. */
function arma() {
  const m = marcados(), p = elPesado(), suyo = cartas().find((q) => q.id === p?.id)
  pasos = ['negocio', 'giro', 'pasa', ...(m.length > 1 ? ['pesa'] : []), ...(suyo?.matices || []).map((z) => `m:${suyo.id}:${z.id}`)]
}
/** La primera sin contestar. Lo que ya se dijo en la página no se vuelve a preguntar. */
const falta = () => pasos.findIndex((id) => {
  const [q, a, b] = id.split(':')
  return q === 'negocio' ? !d.negocio : q === 'giro' ? !d.giro : q === 'pasa' ? !d.vio || !marcados().length : q === 'pesa' ? !marcados().some((m) => m.id === d.pesa) : d.matices[a]?.[b] === undefined
})

// ── el ticket ──
/** Lo que lleva impreso: el nombre, el giro y lo que le pasa; lo que más pesa, en azul. Al final trae su folio. */
function imprime(fin) {
  const m = marcados(), l = []
  if (d.negocio) l.push({ t: d.negocio, c: AZUL, tope: 0.3 })
  if (d.giro && d.giro !== 'general') l.push({ t: N().nombre, peso: 0, tope: 0.15 })
  // el de quedarse trae lo más importante, para que quepa en letra grande
  const caben = innerHeight > innerWidth ? 3 : 4, van = fin && m.length > caben + 1 ? enOrden().slice(0, caben) : m
  for (const x of van) l.push({ t: x.t, peso: d.respuestas[x.id] === 'aveces' ? 0 : 1, c: d.pesa === x.id && m.length > 1 ? AZUL : undefined })
  if (van.length < m.length) l.push({ t: `y ${m.length - van.length} más`, peso: 0, tope: 0.13 })
  if (fin) l.push({ t: `folio ${folio()}`, tope: 0.17 }, { t: fecha(d.fecha), peso: 0, tope: 0.1 })
  conTira((t) => t.pon(l))
}

// ── dibujar una pregunta ──
const CIERRA = '<button type="button" class="cerrar suelto" data-cierra aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>'
const comillas = (t) => seguro(t).replace(/&quot;([^&]+)&quot;/g, '«$1»')
const boton = (v, t, c = '', mas = '') => `<button type="button" class="op ${c}" data-v="${seguro(v)}"${mas}>${comillas(t)}</button>`
const mandar = (t, mas = '') => `<button class="boton" ${mas}><i class="aro"></i><span>${t}</span></button>`
const minuscula = (t) => t[0].toLowerCase() + t.slice(1)

function pregunta(q, a, b) {
  if (q === 'negocio') return `<h2>${T.negocio.t}</h2><p>${T.negocio.d}</p><form><input name="v" maxlength="60" autocomplete="organization" enterkeyhint="next" value="${seguro(d.negocio)}" placeholder="${T.negocio.ph}" aria-label="${T.negocio.t}">${mandar(T.negocio.si)}</form>`
  if (q === 'giro') {
    const s = d.giro || adivinaGiro(d.negocio)
    if (s && s !== 'general' && !ve.lista) return `<h2>¿Es ${seguro(minuscula(nicho(s).nombre))}?</h2><div class="ops ops--dos">${boton(s, T.giro.si, d.giro ? 'es' : '')}${boton('', T.giro.no, '', ' data-lista')}</div>`
    const l = NICHOS.filter((n) => n.id !== 'general')
    return `<h2>${T.giro.t}</h2><div class="ops ops--chicas">${l.map((n) => boton(n.id, n.nombre, n.id === d.giro ? 'es' : '')).join('')}${boton('general', T.giro.otro, d.giro === 'general' ? 'es' : '')}</div>`
  }
  if (q === 'pasa') {
    const l = cartas(), si = (p) => ['si', 'aveces'].includes(d.respuestas[p.id]), n = Math.max(5, l.filter((p) => p.frecuente).length)
    // primero lo que más se oye; lo que ya se marcó siempre sale, aunque sea de las otras
    const van = ve.todas || l.length <= n + 1 ? l : l.filter((p, i) => i < n || si(p)), sobran = l.length - van.length
    return `<h2>${T.pasa.t}</h2><p>${T.pasa.d.replace('{plural}', N().plural)}</p>
      <div class="ops ops--lista ops--quejas">${van.map((p) => boton(p.id, p.titulo, si(p) ? 'es' : '', ` aria-pressed="${si(p)}"`)).join('')}${d.propias.map((t, i) => boton(`propio-${i}`, t, 'es', ' aria-pressed="true"')).join('')}
        ${ve.otra ? `<form class="otra"><input name="v" maxlength="240" enterkeyhint="done" placeholder="${T.pasa.ph}" aria-label="${T.pasa.otra}"><button class="liga">${T.pasa.agrega}</button></form>` : `<div class="mas">${sobran ? `<button type="button" class="liga" data-todas>${T.pasa.mas.replace('{n}', sobran)}</button>` : ''}<button type="button" class="liga" data-otra>${T.pasa.otra}</button></div>`}</div>
      <div class="botones">${mandar(T.pasa.si, 'type="button" data-sigue')}<p class="mal" role="alert"></p></div>`
  }
  if (q === 'pesa') return `<h2>${T.pesa.t}</h2><p>${T.pesa.d}</p><div class="ops ops--lista">${marcados().map((m) => boton(m.id, m.t, d.pesa === m.id ? 'es' : '')).join('')}</div>`
  const p = cartas().find((x) => x.id === a), z = p.matices.find((x) => x.id === b), r = d.matices[a]?.[b]
  return `<p class="de">Sobre «${seguro(p.titulo)}»</p><h2>${seguro(z.pregunta)}</h2><div class="ops ops--dos">${boton('1', T.matiz.si, r === true ? 'es' : '')}${boton('0', T.matiz.no, r === false ? 'es' : '')}</div>`
}

function dibuja(igual) {
  arma()
  paso = Math.min(Math.max(0, paso), pasos.length - 1)
  const [q, a, b] = pasos[paso].split(':')
  d.paso = paso
  d.avance = Math.round(AVANZA[q] * 100)
  d.tel && !igual && marcados().length ? mandalo() : guardaMio(d) // con a dónde contestar, se manda conforme avanza
  imprime()
  const hoja = caja.querySelector('.cont')
  if (!hoja.querySelector('.aro-avance')) hoja.innerHTML = `<div class="di"><footer><button type="button" class="liga" data-atras>Atrás</button><span class="cuanto"></span><canvas class="aro-avance" aria-hidden="true"></canvas></footer><div class="di-q" aria-live="polite"></div>${CIERRA}</div>`
  const e = hoja.querySelector('.di-q'), aro = hoja.querySelector('.aro-avance'), donde = igual ? e.querySelector('.ops')?.scrollTop : 0
  aro.pon ||= creaAvance(aro, './')
  aro.pon(AVANZA[q])
  e.innerHTML = pregunta(q, a, b)
  e.className = `di-q di-q--${q}${igual ? ' igual' : ''}${e.querySelector('[data-lista]') ? ' di-q--es' : ''}`
  caja.classList.toggle('arriba', q === 'pasa' || q === 'pesa') // en teléfono la impresora se sube tantito: ahí la lista es lo que importa
  if (donde) e.querySelector('.ops').scrollTop = donde
  larga()
  hoja.querySelector('[data-atras]').style.visibility = paso ? 'visible' : 'hidden'
  // ya casi: se va cargando el sistema que va a salir
  if (q === 'pesa' || q === 'm' || (q === 'pasa' && marcados().length)) R.adelanta(laPrimera(), d)
  const i = e.querySelector('input')
  if (i && (ve.otra || matchMedia('(pointer: fine)').matches)) i.focus()
}

/** La hoja se recorre solo si algo de verdad no cabe: la sombra de un botón no cuenta. */
function larga() {
  const di = caja.querySelector('.di'), q = di.querySelector('.di-q')
  di.classList.toggle('larga', q.offsetTop + q.offsetHeight > di.clientHeight + 2)
}

/** Contestar: se marca, se imprime y entra la que sigue. */
let ocupado = false
function sigue(b) {
  if (ocupado) return
  ocupado = true
  b?.classList.add('ya')
  const e = caja.querySelector('.di-q')
  setTimeout(() => e.classList.add('va'), 150)
  setTimeout(() => {
    ocupado = false
    ve = {}
    arma()
    paso++
    if (paso >= pasos.length) return termina()
    dibuja()
  }, 330)
}

function contesta(b) {
  if (ocupado || paso >= pasos.length) return // un segundo toque mientras se va la pregunta no cuenta
  const [q, a, z] = pasos[paso].split(':'), v = b.dataset.v
  if (b.matches('[data-lista]')) return (ve.lista = true), dibuja()
  if (q === 'giro') {
    if (v !== d.giro) (d.respuestas = {}), (d.matices = {}), (d.pesa = ''), (d.vio = false)
    d.giro = v
    d.porNombre = v === adivinaGiro(d.negocio)
    acomoda(d)
  } else if (q === 'pasa') return marca(b, v)
  else if (q === 'pesa') d.pesa = v
  else (d.matices[a] ||= {})[z] = v === '1'
  for (const x of b.parentElement.children) x.classList.toggle('es', x === b)
  sigue(b)
}
/** Prender y apagar lo que pasa. Si venía de un «Me pasa» de la página, también se apaga allá. */
function marca(b, v) {
  const si = !b.classList.contains('es')
  if (v.startsWith('propio-')) {
    const t = d.propias[+v.slice(7)], l = Object.entries(d.puestas || {}).find(([, q]) => q.t === t)?.[0]
    d.propias = d.propias.filter((q) => q !== t)
    if (l) (d.pasa = d.pasa.filter((q) => q !== l)), delete d.puestas[l]
    return dibuja(true)
  }
  si ? (d.respuestas[v] = 'si') : delete d.respuestas[v]
  const l = Object.entries(d.puestas || {}).find(([, q]) => q.id === v)?.[0]
  if (!si && l) (d.pasa = d.pasa.filter((q) => q !== l)), delete d.puestas[l]
  b.classList.toggle('es', si)
  b.setAttribute('aria-pressed', String(si))
  caja.querySelector('.di-q .mal').textContent = ''
  guardaMio(d)
  imprime()
}

function escucha(e) {
  const c = e.target
  if (c.closest('[data-privacidad]')) return e.stopPropagation(), aviso()
  if (c.closest('[data-sinaviso]')) return sinAviso()
  if (c.closest('[data-atras]')) return paso && !ocupado && ((ve = {}), paso--, dibuja())
  if (c.closest('[data-dentro]')) return entra(R.r.s, R.e.querySelector('.res-cel'))
  if (c.closest('[data-fuera]')) return R.fuera()
  const otro = c.closest('[data-mas]')
  if (otro) return entra(R.r.mas[+otro.dataset.mas], otro.querySelector('i'))
  if (c.closest('[data-quiero]')) return quiere()
  const op = c.closest('.op')
  if (op) return op.closest('.res') ? deMas(op) : contesta(op)
  if (c.closest('[data-todas]')) return (ve.todas = true), dibuja(true)
  if (c.closest('[data-otra]')) return (ve.otra = true), dibuja(true)
  if (c.closest('[data-sigue]')) {
    const t = caja.querySelector('.otra input')?.value.trim()
    if (t) d.propias.push(t)
    if (!marcados().length) return void (caja.querySelector('.di-q .mal').textContent = T.pasa.nada)
    d.vio = true
    return sigue(c.closest('[data-sigue]'))
  }
  if (c.closest('[data-cambia]')) return cambia()
  if (c.closest('[data-nuevo]')) return aparta(d), (d = nuevo()), cambia(0)
  if (c.closest('[data-reintenta]')) return manda1()
  if (c.closest('[data-vercomo]')) return muestra(d.id)
  if (c.closest('[data-verres]')) return (d = { ...nuevo(), ...mio() }), termina(false)
  const comparte = c.closest('[data-comparte]')
  if (comparte) return pasalo(comparte)
  const copia = c.closest('[data-copia]')
  if (copia) navigator.clipboard?.writeText(enlace(d.id)).then(() => (copia.textContent = 'Enlace copiado'), () => (copia.textContent = 'No se pudo copiar'))
}
function envia(e) {
  e.preventDefault()
  const f = e.target
  if (f.closest('.res')) return dejaWhatsApp(f)
  const v = f.v.value.trim().replace(/\s+/g, ' ')
  if (f.matches('.otra')) {
    if (v) d.propias.push(v)
    ve.otra = false
    return dibuja(true)
  }
  if (v.length < 2) return f.v.focus()
  d = deOtro(d, v)
  // si el nombre nuevo suena a otra cosa, se vuelve a preguntar de qué es
  if (v !== d.negocio && d.giro && (adivinaGiro(v) || d.giro) !== d.giro) d.giro = ''
  d.negocio = v
  sigue()
}
function teclas(e) {
  if (e.target.matches('input') || !caja?.open || caja.classList.contains('con-res')) return
  const n = +e.key
  if (n >= 1 && n <= 9) caja.querySelectorAll('.di-q .op')[n - 1]?.click()
}

// ── el resultado ──
const cita = (t) => `«${seguro(t)}»`
const papeles = (l) => `<ul class="res-citas">${l.map((t) => `<li data-papel="${seguro(t)}">${cita(t)}</li>`).join('')}</ul>`
/** Lo que va debajo: qué más se quita con eso, los tres pasos, lo demás que marcó y a dónde se manda. */
function abajo({ s, tambien, mas, aparte }) {
  return `${s && dos(s.para)[1] ? `<p class="corto res-sigue">${seguro(dos(s.para)[1])}</p>` : ''}${s ? `<section><h3>Así funciona</h3><ol class="res-pasos">${s.pasos.map((t) => `<li><i></i>${seguro(t)}</li>`).join('')}</ol></section>` : ''}
    ${tambien.length ? `<section><h3>Con eso también se ${tambien.length > 1 ? 'quitan' : 'quita'}</h3>${papeles(tambien)}</section>` : ''}
    ${mas.length ? `<section class="res-otros"><h3>Para lo demás</h3><ul>${mas.map((q, i) => `<li><button type="button" data-mas="${i}"><i data-foto="${q.ruta}"></i><span><q>${q.quita.map(seguro).join('», «')}</q><b>${seguro(q.ya)}.</b></span></button></li>`).join('')}</ul></section>` : ''}
    ${aparte.length ? `<section><h3>Esto se platica</h3>${papeles(aparte)}<p>No está en la lista de lo que ya hay. Se ve si se puede armar.</p></section>` : ''}
    <section class="res-va">${aDonde()}</section>
    <div class="botones res-fin"><button type="button" class="liga" data-cambia>Cambiar lo que pasa</button><button type="button" class="liga" data-nuevo>Hacer el de otro negocio</button></div>`
}
/** La última parte: a qué WhatsApp, o cómo va el envío. */
let envio = ''
function aDonde() {
  if (envio === 'copia') return '<h3>Hasta aquí llega la copia.</h3><p>Esta es una vista previa y no manda nada. En la página de siempre, aquí llega al equipo.</p>'
  if (envio === 'no') {
    const m = elPesado()
    return `<h3>Todavía no se manda.</h3><p>Quedó guardado en este aparato. Se manda solo al volver a abrir la página con señal.</p><div class="botones"><a class="boton" href="${wa(`Soma, no se pudo mandar mi diagnóstico. Es ${d.negocio}.${m ? ` Lo que más pesa: ${m.t}.` : ''}`)}" target="_blank" rel="noopener"><i class="aro"></i><span>Mandarlo por WhatsApp</span></a><button type="button" class="liga" data-reintenta>Intentar de nuevo</button></div>`
  }
  if (envio === 'va') return '<h3>Mandando…</h3><p class="tarda"></p>'
  if (d.tel) {
    return `<h3>Ya está con el equipo.</h3><p>Contestan por WhatsApp, folio ${folio()}. Con esto de abajo la demo sale mejor.</p>
      ${MAS.map(([q, t, l, varias]) => `<fieldset data-q="${q}"${varias ? ' data-varias' : ''}><legend>${t}</legend><div class="ops">${l.map(([k, v]) => boton(k, v, (q === 'frecuencia' ? d.frecuencia : d.extras[q] || '').split(', ').includes(k) ? 'es' : '')).join('')}</div></fieldset>`).join('')}
      <div class="botones"><a class="boton" href="${wa(`Soma, acabo de mandar el diagnóstico de ${d.negocio}, folio ${folio()}.`)}" target="_blank" rel="noopener" data-wa-ticket><i class="aro"></i><span>Mandar WhatsApp</span></a><button type="button" class="liga" data-vercomo>Ver cómo va</button><button type="button" class="liga" data-comparte>Pasárselo a alguien</button></div>`
  }
  return `<h3>${T.wa.t}</h3><p>${T.wa.d}</p><form novalidate><input name="tel" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" placeholder="${T.wa.ph}" aria-label="WhatsApp, 10 números"><input name="nombre" maxlength="60" autocomplete="name" value="${seguro(d.contacto)}" placeholder="${T.wa.nombre}" aria-label="${T.wa.nombre}"><p class="mal" role="alert"></p>
    <div class="botones">${mandar(T.wa.si)}<a class="liga" href="${wa(porEscrito())}" target="_blank" rel="noopener">Mejor escribo yo</a></div>
    <div class="botones botones--chicos"><button type="button" class="chiquito" data-comparte>Pasárselo a alguien</button><button type="button" class="chiquito" data-privacidad>Aviso de privacidad</button></div></form>`
}
/** A quien se le hace más fácil escribir, el mensaje ya le sale con lo que contestó. */
function porEscrito() {
  const { uno, s } = receta(enOrden(), d.matices, N())
  return pon(MENSAJE.diagnostico, { negocio: d.negocio, queja: uno.t, quiere: s ? ` Quiero ver «${s.nombre}».` : '' })
}
const pintaEnvio = () => { const e = R.e.querySelector('.res-va'); if (e) e.innerHTML = aDonde() }

const espera = (ms) => new Promise((r) => setTimeout(r, ms))
async function termina(animado = true) {
  d.completo = true
  d.avance = 100
  arma()
  d.paso = pasos.length - 1
  d.marcados = enOrden().map((m) => m.t)
  d.pesa = elPesado()?.id || ''
  guardaMio(d)
  const r = receta(enOrden(), d.matices, N())
  if (animado) cuenta('ticket')
  // el ticket se corta y viene al frente; de ahí sube el resultado
  if (animado) {
    R.adelanta(r.s, d)
    caja.querySelector('.di-q')?.classList.add('va')
    caja.querySelector('.di footer')?.classList.add('va')
    caja.querySelector('.aro-avance')?.pon?.(1)
    imprime(true)
    conTira((t) => t.corta())
    await espera(CALMA || !tira ? 0 : 980)
    if (!caja.open) return
  }
  envio = FUERA && d.tel ? 'copia' : ''
  if (d.tel) manda1(true)
  await R.pon(r, d, abajo(r), animado, () => tira?.pedazo(r.uno.t))
  R.vigila()
}
/** Regresa a las preguntas, con todo lo que ya se había dicho; o al principio, si es otro negocio. */
function cambia(a) {
  R.quita()
  tira?.pega()
  caja.querySelector('.di footer')?.classList.remove('va')
  d.completo = false
  ve = {}
  arma()
  paso = a ?? pasos.indexOf('pasa')
  dibuja()
}
function entra(s, desde) {
  if (!s) return
  cuenta('demo')
  R.dentro(s, desde)
}
/** «Lo quiero»: queda anotado cuál, y se va a donde se deja el WhatsApp. */
function quiere() {
  const s = R.abierto ? R.viendo || R.r.s : R.r.s
  if (s) d.extras.quiere = s.nombre
  guardaMio(d)
  if (d.tel) manda1(true)
  R.fuera()
  const e = R.e.querySelector('.res-va')
  e.scrollIntoView({ behavior: CALMA ? 'auto' : 'smooth', block: 'center' })
  if (matchMedia('(pointer: fine)').matches) setTimeout(() => e.querySelector('input')?.focus({ preventScroll: true }), 500)
}
/** Lo de después de mandar: cada toque se guarda y se manda. */
function deMas(b) {
  const f = b.closest('fieldset'), q = f.dataset.q, v = b.dataset.v
  if ('varias' in f.dataset) {
    const l = new Set((d.extras[q] || '').split(', ').filter(Boolean))
    l.has(v) ? l.delete(v) : l.add(v)
    d.extras[q] = [...l].join(', ')
    b.classList.toggle('es')
  } else {
    q === 'frecuencia' ? (d.frecuencia = v) : (d.extras[q] = v)
    for (const x of b.parentElement.children) x.classList.toggle('es', x === b)
  }
  mandalo()
}
/** Lo manda con los títulos de lo que marcó, para que se entienda sin el banco de preguntas a la mano. */
const mandalo = (o) => ((d.marcados = enOrden().map((m) => m.t)), manda(d, o))
function dejaWhatsApp(f) {
  const n = digitos(f.tel.value)
  if (n.length !== 10) return (f.querySelector('.mal').textContent = T.wa.mal), f.tel.focus()
  d.tel = n
  d.contacto = f.nombre.value.trim()
  cuenta('contacto')
  manda1()
}
/** Manda y dice cómo va. `callado`: ya se tenía a dónde contestar, nada más se actualiza. */
async function manda1(callado) {
  if (!callado) (envio = 'va'), pintaEnvio()
  const tarda = (i) => { const e = R.e?.querySelector('.tarda'); if (e) e.textContent = i < 2 ? 'Está tardando más de lo normal, no hay que cerrar.' : 'La conexión anda mal, se sigue intentando.' }
  const de = d, llego = await mandalo({ alTardar: tarda })
  if (!caja.open || d !== de || !caja.classList.contains('con-res')) return // ya se cerró, o ya va el de otro negocio
  envio = FUERA ? 'copia' : llego ? '' : 'no'
  if (llego) history.replaceState(null, '', `#expediente/${d.id}`)
  if (!callado || envio) pintaEnvio()
}
/** Muchas veces decide otra persona: se le pasa lo que pesa y el sistema, ya con el nombre del negocio. */
async function pasalo(b) {
  const { uno, s } = R.r, url = s ? new URL(demo({ ruta: s.ruta, giro: d.giro, negocio: d.negocio }), location.href).href : location.origin + location.pathname
  const t = `${d.negocio}: ${cita(uno.t).replace(/&\w+;/g, '')}.${s ? ` Ya hay ${s.ya}, así se vería:` : ''}`
  if (navigator.share) return navigator.share({ text: t, url }).catch(() => {})
  open(`https://wa.me/?text=${encodeURIComponent(`${t} ${url}`)}`, '_blank', 'noopener')
  b.blur()
}

/** El aviso de privacidad se lee encima, sin perder la respuesta. */
async function aviso() {
  const m = await import('./privacidad.js')
  if (!caja.open || caja.querySelector('.res-aviso')) return
  const e = Object.assign(document.createElement('div'), { className: 'res-aviso', tabIndex: -1 })
  e.innerHTML = `<button type="button" class="sale-de" data-sinaviso>${REGRESA}<span>Regresar</span></button><div class="lee"><h2>Aviso de privacidad</h2>${m.aviso(CONTACTO)}</div>`
  caja.querySelector('.hoja').append(e)
  e.focus({ preventScroll: true })
}
const sinAviso = () => { const e = caja.querySelector('.res-aviso'); return e?.remove(), !!e }

// ── cómo va ──
const enlace = (id) => `${location.origin}${location.pathname}#expediente/${id}`
const fecha = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
const VA = [['nuevo', 'Recibido', 'Ya está con el equipo.'], ['leido', 'Leído', 'El equipo ya lo leyó.'], ['demo', 'Armando la demo', 'Se está armando la demo con lo que se contó.'], ['lista', 'Lista', 'La demo ya se puede ver.']]
async function muestra(id) {
  R.quita()
  const hoja = caja.querySelector('.cont')
  hoja.innerHTML = '<div class="di di--fin"><div class="di-q"><h2>Buscando el expediente…</h2></div></div>'
  let x
  for (let i = 0; i < 3 && x === undefined; i++) x = await ver(id).catch(() => undefined)
  if (!caja.open) return
  if (!x) {
    hoja.innerHTML = `<div class="di di--fin"><div class="di-q"><h2>${x === null ? 'Ese expediente no existe.' : 'No hay conexión.'}</h2><p>${x === null ? 'Puede que el enlace esté cortado.' : 'El expediente sigue guardado, hay que intentarlo en un rato.'}</p><div class="botones"><a class="boton" href="${wa(MENSAJE.problema)}" target="_blank" rel="noopener"><i class="aro"></i><span>Mandar WhatsApp</span></a>${mio()?.completo ? '<button type="button" class="liga" data-verres>Ver el diagnóstico</button>' : ''}<button type="button" class="liga" data-cierra>Cerrar</button></div>${CIERRA}</div></div>`
    return
  }
  const n = Math.max(0, VA.findIndex(([k]) => k === x.va)), l = x.marcados || [], suyo = mio()?.id === id && mio().completo
  conTira((q) => (q.pon([{ t: x.negocio, c: AZUL, tope: 0.3 }, ...l.slice(0, 5).map((t) => ({ t })), { t: `folio ${folio(id)}`, tope: 0.17 }, { t: fecha(x.creado), peso: 0, tope: 0.1 }]), q.corta()))
  hoja.innerHTML = `<div class="di di--va"><div class="di-q"><p class="de">Folio ${seguro(folio(id))}, ${fecha(x.creado)}</p><h2>${seguro(x.negocio)}</h2><ol class="camino">${VA.map(([, t], i) => `<li class="${i <= n ? 'si' : ''}${i === n ? ' aqui' : ''}"><i></i>${t}</li>`).join('')}</ol><p class="estado">${VA[n][2]}</p>${x.mensaje ? `<blockquote>${seguro(x.mensaje)}</blockquote>` : ''}${x.demo && /^https:\/\//.test(x.demo) ? `<a class="boton" href="${seguro(x.demo)}" target="_blank" rel="noopener"><i class="aro"></i><span>Ver la demo</span></a>` : ''}${l.length ? `<h3>Lo que se contó</h3><ul class="contado">${l.map((t) => `<li>${seguro(t)}</li>`).join('')}</ul>` : ''}<div class="botones"><a class="boton boton--b" href="${wa(`Soma, soy de ${x.negocio}, folio ${folio(id)}. `)}" target="_blank" rel="noopener"><i class="aro"></i><span>Mandar WhatsApp</span></a>${suyo ? '<button type="button" class="liga" data-verres>Ver el diagnóstico</button>' : ''}<button type="button" class="liga" data-copia>Copiar este enlace</button></div>${CIERRA}</div></div>`
}

function monta() {
  caja = ventana('ventana--diagnostico', 'Diagnóstico', '<canvas class="tira" aria-hidden="true"></canvas><div class="cont"></div>')
  tira = alImprimir = null
  ve = {}
  envio = ''
  R = creaResultado(caja, './')
  creaTira(caja.querySelector('.tira'), './', { quieto: CALMA })
    .then((t) => ((tira = t), alImprimir?.(t)))
    .catch((e) => import.meta.env.DEV && console.error(e)) // sin la tira, las preguntas siguen
  caja.querySelectorAll('.boton').forEach((a) => viste(a))
  if (!caja.oye) {
    caja.oye = true
    const es = () => caja.classList.contains('ventana--diagnostico')
    caja.addEventListener('click', (e) => es() && escucha(e))
    caja.addEventListener('submit', (e) => es() && envia(e))
    // Escape, primero, cierra el aviso o sale del celular
    caja.addEventListener('cancel', (e) => es() && (sinAviso() || R.fuera()) && (e.preventDefault(), e.stopImmediatePropagation()), true)
    addEventListener('keydown', teclas)
    // el nombre se imprime conforme se escribe
    caja.addEventListener('input', (e) => e.target.closest('.di-q--negocio') && conTira((t) => t.pon(e.target.value.trim() ? [{ t: e.target.value, c: AZUL, tope: 0.3 }] : [])))
    // los botones que van saliendo también son de porcelana
    new MutationObserver(() => caja.querySelectorAll('.boton:not(.porcelana)').forEach((a) => viste(a))).observe(caja, { childList: true, subtree: true })
  }
}
export function abreDiagnostico({ negocio, expediente, alCerrar } = {}) {
  if (!expediente) cuenta('diagnostico')
  monta()
  caja.addEventListener('close', () => alCerrar?.(), { once: true })
  d = mio() && { ...nuevo(), ...mio() } // lo que se guardó con una página anterior puede venir sin algunas cosas
  if (expediente) {
    d ||= { id: expediente }
    if (d.id !== expediente) d = { ...nuevo(), id: expediente }
    return muestra(expediente)
  }
  if (!d) d = nuevo(negocio)
  else if (negocio && !d.negocio) d.negocio = negocio
  if (!d.giro && d.negocio && !adivinaGiro(d.negocio)) ve.lista = true
  arma()
  if (d.completo && marcados().length) return termina(false)
  paso = falta()
  // ya todo estaba dicho: nada más falta escoger qué pasa
  if (paso < 0) paso = pasos.indexOf('pasa')
  dibuja()
}
