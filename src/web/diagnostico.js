// El diagnóstico desde la página: las mismas preguntas de la visita en persona, una por pantalla. Lo que se
// contesta se va imprimiendo en un ticket (tira.js). A la mitad se pide el WhatsApp y desde ahí el
// expediente ya existe; al final el ticket se corta, y solo cuando de veras llegó.
import { creaAvance } from './avance.js'
import { viste } from './boton.js'
import { NICHOS, nicho } from '../content/nichos/index.js'
import { adivinaGiro } from '../content/adivina.js'
import { SOL } from '../content/soluciones.js'
import { abreSistema, seguro, ventana } from './ventana.js'
import { MENSAJE, wa } from './textos.js'
import { cuenta, FUERA, guardaMio, manda, mio, ver } from './servidor.js'
import { AZUL } from './cinetica.js'
import { creaTira } from './tira.js'
import { CALMA } from './movimiento.js'

const T = {
  negocio: { t: '¿Cómo se llama el negocio?', ph: 'Tacos El Güero', si: 'Seguir' },
  giro: { t: '¿De qué es?', otro: 'De otra cosa', ph: 'De qué es el negocio' },
  carta: { si: 'Sí, me pasa', aveces: 'A veces', no: 'No' },
  otra: { t: '¿Pasa algo más?', d: 'Lo que sea, aunque no parezca de sistema.', ph: 'Escribirlo como salga', mas: 'Agregar', si: 'Es todo' },
  pesa: { t: '¿Cuál pesa más?', d: 'Por esa se empieza, las demás quedan anotadas.' },
  frecuencia: { t: '¿Cada cuánto pasa?', l: [['diario', 'Todos los días'], ['semanal', 'Cada semana'], ['aveces', 'De vez en cuando']] },
  wa: { t: '¿A qué WhatsApp mandamos la demo?', d: 'Ahí se contesta y nada más para esto. Faltan unas preguntas cortas para armarla bien.', ph: '341 123 4567', nombre: '¿Con quién hablamos?', si: 'Seguir', luego: 'Dejarlo para el final', mal: 'Faltan números, son 10.' },
  matiz: { si: 'Sí', no: 'No' },
  hoy: { t: '¿Con qué se lleva hoy el negocio?', varias: true, si: 'Seguir', l: [['cuaderno', 'Cuaderno'], ['whatsapp', 'WhatsApp'], ['excel', 'Excel'], ['sistema', 'Un sistema'], ['memoria', 'De memoria']] },
  gente: { t: '¿Cuántos trabajan ahí?', l: [['1', 'Una persona'], ['2-5', 'De 2 a 5'], ['6-15', 'De 6 a 15'], ['16', 'Más de 15']] },
  decide: { t: '¿Quién decide estas cosas?', l: [['yo', 'Yo'], ['varios', 'Entre varios'], ['otro', 'Alguien más']] },
  hora: { t: '¿A qué hora conviene escribir?', l: [['mañana', 'En la mañana'], ['tarde', 'En la tarde'], ['noche', 'En la noche'], ['igual', 'A cualquier hora']] },
}

let d, caja, paso, pasos, tira = null, alImprimir = null
/** Lo último que toca imprimir: si la impresora todavía no llega, se imprime en cuanto esté. */
const conTira = (f) => ((alImprimir = f), tira && f(tira))

const nuevo = (negocio) => ({ id: crypto.randomUUID(), fecha: Date.now(), negocio: negocio || '', giro: '', giroOtro: '', respuestas: {}, propias: [], pesa: '', frecuencia: '', tel: '', contacto: '', matices: {}, extras: {}, paso: 0, avance: 0, completo: false, v: 0, subido: 0, de: new URLSearchParams(location.search).get('de') || document.referrer.replace(/^https?:\/\//, '').split('/')[0] })
const N = () => nicho(d.giro || 'general')
const cartas = () => [...N().problemas].sort((a, b) => !!b.frecuente - !!a.frecuente)
const marcados = () => [...cartas().filter((p) => ['si', 'aveces'].includes(d.respuestas[p.id])).map((p) => ({ id: p.id, t: p.titulo, p })), ...d.propias.map((t, i) => ({ id: `propio-${i}`, t }))]
const elPesado = () => marcados().find((m) => m.id === d.pesa) || marcados()[0]
/** Lo que le pasa, empezando por lo que más pesa. */
const enOrden = () => { const p = elPesado(); return p ? [p, ...marcados().filter((m) => m.id !== p.id)] : [] }
const folio = () => d.id.slice(0, 4).toUpperCase()
const digitos = (s) => String(s).replace(/\D/g, '').replace(/^(52)?1?(?=\d{10}$)/, '')

/** La solución por la que se empieza: la primera que no choque con lo que contestó. */
function solucion(m) {
  const r = m?.p?.rutas?.find((q) => Object.entries(q.pide || {}).every(([k, v]) => (d.matices[m.id] || {})[k] === undefined || d.matices[m.id][k] === v))
  return r && SOL[r.sol] ? { ...SOL[r.sol], para: r.para } : null
}

/** Las preguntas que tocan, según lo que se lleva contestado. */
function arma() {
  const l = ['negocio', 'giro', ...cartas().map((p) => `c:${p.id}`), 'otra']
  const m = marcados()
  if (m.length > 1) l.push('pesa')
  if (m.length) l.push('frecuencia')
  l.push('wa')
  for (const x of enOrden().filter((q) => q.p).slice(0, 7)) for (const z of x.p.matices) l.push(`m:${x.id}:${z.id}`)
  l.push('hoy', 'gente', 'decide', 'hora')
  if (!d.tel) l.push('wa2')
  pasos = l
}

// ── el ticket ──
const dicho = (q) => {
  const v = q === 'frecuencia' ? d.frecuencia : d.extras[q]
  return v ? T[q].l.filter(([k]) => v.split(', ').includes(k)).map(([, t], i) => (i ? t.toLowerCase() : t)).join(' y ') : ''
}
/** Lo que lleva impreso: el nombre, el giro y lo que le pasa. Lo de «a veces» va en letra delgada, y lo que más pesa, en azul. */
function imprime(fin) {
  const m = marcados(), l = []
  if (d.negocio) l.push({ t: d.negocio, c: AZUL, tope: 0.3 })
  if (d.giro && d.giro !== 'general') l.push({ t: N().nombre, peso: 0, tope: 0.15 })
  // el de quedarse trae lo más importante, para que quepa en letra grande
  const caben = innerHeight > innerWidth ? 3 : 4, van = fin && m.length > caben + 1 ? enOrden().slice(0, caben) : m
  for (const x of van) l.push({ t: x.t, peso: d.respuestas[x.id] === 'aveces' ? 0 : 1, c: d.pesa === x.id ? AZUL : undefined })
  if (van.length < m.length) l.push({ t: `y ${m.length - van.length} más`, peso: 0, tope: 0.13 })
  if (!fin) for (const q of ['frecuencia', 'hoy', 'gente', 'decide', 'hora']) if (dicho(q)) l.push({ t: dicho(q), peso: 0, tope: 0.12 })
  if (fin) l.push({ t: `folio ${folio()}`, tope: 0.17 }, { t: fecha(d.fecha), peso: 0, tope: 0.1 })
  conTira((t) => t.pon(l))
}

// ── dibujar una pregunta ──
const CIERRA = '<button type="button" class="cerrar suelto" data-cierra aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>'
const boton = (v, t, c = '') => `<button type="button" class="op ${c}" data-v="${seguro(v)}">${seguro(t)}</button>`
function dibuja() {
  arma()
  paso = Math.min(Math.max(0, paso), pasos.length - 1)
  d.paso = paso
  d.avance = Math.round((paso / pasos.length) * 100)
  guardaMio(d)
  imprime()
  const id = pasos[paso], [q, a, b] = id.split(':')
  let h = ''
  if (q === 'negocio') h = `<h2>${T.negocio.t}</h2><form><input name="v" maxlength="60" autocomplete="organization" enterkeyhint="next" value="${seguro(d.negocio)}" placeholder="${T.negocio.ph}" aria-label="${T.negocio.t}"><button class="boton"><i class="aro"></i><span>${T.negocio.si}</span></button></form>`
  else if (q === 'giro') {
    const s = d.giro || adivinaGiro(d.negocio), l = NICHOS.filter((n) => n.id !== 'general').sort((x, y) => (y.id === s) - (x.id === s))
    h = `<h2>${T.giro.t}</h2><div class="ops ops--chicas">${l.map((n) => boton(n.id, n.nombre, n.id === s ? 'es' : '')).join('')}${boton('general', T.giro.otro, s === 'general' ? 'es' : '')}</div>`
  } else if (q === 'c') {
    const p = cartas().find((x) => x.id === a), r = d.respuestas[a]
    h = `<h2 class="cita">«${seguro(p.titulo)}»</h2><p>${seguro(p.senal || '')}</p><div class="ops ops--tres">${['si', 'aveces', 'no'].map((k) => boton(k, T.carta[k], r === k ? 'es' : '')).join('')}</div>`
  } else if (q === 'otra') h = `<h2>${T.otra.t}</h2><p>${T.otra.d}</p>${d.propias.length ? `<ul class="dichas">${d.propias.map((t, i) => `<li>${seguro(t)}<button type="button" data-quita="${i}" aria-label="Quitar">×</button></li>`).join('')}</ul>` : ''}<form><input name="v" maxlength="240" placeholder="${T.otra.ph}" aria-label="${T.otra.t}"><div class="botones"><button class="boton" data-sigue type="button"><i class="aro"></i><span>${T.otra.si}</span></button><button class="liga" type="submit">${T.otra.mas}</button></div></form>`
  else if (q === 'pesa') h = `<h2>${T.pesa.t}</h2><p>${T.pesa.d}</p><div class="ops ops--lista">${marcados().map((m) => boton(m.id, m.t, d.pesa === m.id ? 'es' : '')).join('')}</div>`
  else if (q === 'wa' || q === 'wa2') h = `<h2>${T.wa.t}</h2><p>${T.wa.d}</p><form novalidate><input name="tel" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" value="${seguro(d.tel)}" placeholder="${T.wa.ph}" aria-label="WhatsApp"><input name="nombre" maxlength="60" autocomplete="name" value="${seguro(d.contacto)}" placeholder="${T.wa.nombre}" aria-label="${T.wa.nombre}"><p class="mal" role="alert"></p><div class="botones"><button class="boton"><i class="aro"></i><span>${T.wa.si}</span></button>${q === 'wa' ? `<button type="button" class="liga" data-sigue>${T.wa.luego}</button>` : ''}</div><button type="button" class="chiquito" data-privacidad>Aviso de privacidad</button></form>`
  else if (q === 'm') {
    const p = cartas().find((x) => x.id === a), z = p.matices.find((x) => x.id === b), r = d.matices[a]?.[b]
    h = `<p class="de">Sobre «${seguro(p.titulo)}»</p><h2>${seguro(z.pregunta)}</h2><div class="ops ops--dos">${boton('1', T.matiz.si, r === true ? 'es' : '')}${boton('0', T.matiz.no, r === false ? 'es' : '')}</div>`
  } else {
    const c = T[q], v = q === 'frecuencia' ? [d.frecuencia] : (d.extras[q] || '').split(', ')
    h = `<h2>${c.t}</h2><div class="ops${c.varias ? ' ops--varias' : ' ops--lista'}">${c.l.map(([k, t]) => boton(k, t, v.includes(k) ? 'es' : '')).join('')}</div>${c.varias ? `<button type="button" class="boton" data-sigue><i class="aro"></i><span>${c.si}</span></button>` : ''}`
  }
  const hoja = caja.querySelector('.cont')
  if (!hoja.querySelector('.di-q')) hoja.innerHTML = `<div class="di"><footer><button type="button" class="liga" data-atras>Atrás</button><span class="cuanto"></span><canvas class="aro-avance" aria-hidden="true"></canvas></footer><div class="di-q" aria-live="polite"></div>${CIERRA}</div>`
  const e = hoja.querySelector('.di-q'), aro = hoja.querySelector('.aro-avance')
  aro.pon ||= creaAvance(aro, './')
  aro.pon(Math.max(0.04, paso / pasos.length))
  e.className = `di-q di-q--${q}`
  e.innerHTML = h
  larga()
  hoja.querySelector('[data-atras]').style.visibility = paso ? 'visible' : 'hidden'
  const faltan = pasos.length - paso
  hoja.querySelector('.cuanto').textContent = paso < 2 ? '' : faltan > 1 ? `Faltan ${faltan}` : 'La última'
  const i = e.querySelector('input')
  if (i && matchMedia('(pointer: fine)').matches) i.focus()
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
    paso++
    if (paso >= pasos.length) return termina()
    dibuja()
  }, 330)
}

function contesta(b) {
  const [q, a, z] = pasos[paso].split(':'), v = b.dataset.v
  if (q === 'giro') {
    if (v !== d.giro) (d.respuestas = {}), (d.matices = {}), (d.pesa = '')
    d.giro = v
  } else if (q === 'c') d.respuestas[a] = v
  else if (q === 'pesa') d.pesa = v
  else if (q === 'frecuencia') d.frecuencia = v
  else if (q === 'm') (d.matices[a] ||= {})[z] = v === '1'
  else if (T[q].varias) {
    const l = new Set((d.extras[q] || '').split(', ').filter(Boolean))
    l.has(v) ? l.delete(v) : l.add(v)
    d.extras[q] = [...l].join(', ')
    b.classList.toggle('es')
    return guardaMio(d)
  } else d.extras[q] = v
  for (const x of b.parentElement.children) x.classList.toggle('es', x === b)
  if (d.tel && q !== 'c') manda(d)
  sigue(b)
}

function escucha(e) {
  const c = e.target
  if (c.closest('[data-atras]')) return paso && !ocupado && (paso--, dibuja())
  const op = c.closest('.op')
  if (op) return contesta(op)
  const quita = c.closest('[data-quita]')
  if (quita) return d.propias.splice(+quita.dataset.quita, 1), dibuja()
  if (c.closest('[data-sigue]')) {
    const t = caja.querySelector('.di-q--otra input')?.value.trim()
    if (t) d.propias.push(t)
    return sigue(c.closest('[data-sigue]'))
  }
  if (c.closest('[data-reintenta]')) return termina()
  if (c.closest('[data-vercomo]')) return muestra(d.id)
  if (c.closest('[data-demo]')) {
    const s = solucion(elPesado())
    return s && abreSistema({ ruta: `${s.demo.modulo}/${s.demo.vista}`, giro: d.giro, titulo: s.nombre, negocio: d.negocio })
  }
  const copia = c.closest('[data-copia]')
  if (copia) navigator.clipboard?.writeText(enlace(d.id)).then(() => (copia.textContent = 'Enlace copiado'))
}
/** Lo manda con los títulos de lo que marcó, para que se entienda sin el banco de preguntas a la mano. */
const mandalo = (o) => ((d.marcados = marcados().map((m) => m.t)), manda(d, o))
function envia(e) {
  e.preventDefault()
  const f = e.target, q = pasos[paso]
  if (q === 'negocio') {
    const v = f.v.value.trim().replace(/\s+/g, ' ')
    if (v.length < 2) return f.v.focus()
    d.negocio = v
    return sigue()
  }
  if (q === 'otra') {
    const v = f.v.value.trim()
    if (v) d.propias.push(v), dibuja()
    return
  }
  const n = digitos(f.tel.value)
  if (n.length !== 10) return (f.querySelector('.mal').textContent = T.wa.mal), f.tel.focus()
  d.tel = n
  d.contacto = f.nombre.value.trim()
  cuenta('contacto')
  mandalo() // desde aquí ya existe, aunque lo dejen a la mitad
  sigue()
}
function teclas(e) {
  if (e.target.matches('input') || !caja?.open) return
  const n = +e.key
  if (n >= 1 && n <= 9) caja.querySelectorAll('.di-q .op')[n - 1]?.click()
}

// ── al final ──
const enlace = (id) => `${location.origin}${location.pathname}#expediente/${id}`
const fecha = (t) => new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
async function termina() {
  d.completo = true
  d.avance = 100
  guardaMio(d)
  const hoja = caja.querySelector('.cont')
  imprime(true)
  hoja.innerHTML = `<div class="di di--fin"><div class="di-q"><h2>Mandando el expediente…</h2><p class="tarda"></p></div></div>`
  const tarda = hoja.querySelector('.tarda')
  const llego = await mandalo({ alTardar: (i) => (tarda.textContent = i < 2 ? 'Está tardando más de lo normal, no hay que cerrar.' : 'La conexión anda mal, se sigue intentando.') })
  if (!caja.open) return
  if (FUERA) {
    conTira((t) => t.corta())
    hoja.innerHTML = `<div class="di di--ticket"><div class="di-q"><h2>Hasta aquí llega la copia.</h2><p>Esta es una vista previa y no manda nada. En la página de siempre, aquí llega el expediente.</p><div class="botones"><button type="button" class="boton" data-cierra><i class="aro"></i><span>Cerrar</span></button></div>${CIERRA}</div></div>`
    return larga()
  }
  if (!llego) {
    const m = elPesado(), t = `Soma, no se pudo mandar mi diagnóstico. Es ${d.negocio}.${m ? ` Lo que más pesa: ${m.t}.` : ''}`
    hoja.innerHTML = `<div class="di di--fin"><div class="di-q"><h2>Todavía no se manda.</h2><p>Quedó guardado en este aparato, se mandará solo al volver a abrir la página con señal.</p><div class="botones"><a class="boton" href="${wa(t)}" target="_blank" rel="noopener"><i class="aro"></i><span>Mandarlo por WhatsApp</span></a><button type="button" class="liga" data-reintenta>Intentar de nuevo</button><button type="button" class="liga" data-cierra>Cerrar</button></div></div></div>`
    return
  }
  cuenta('ticket')
  history.replaceState(null, '', `#expediente/${d.id}`)
  const m = elPesado(), s = solucion(m)
  conTira((t) => t.corta())
  hoja.innerHTML = `<div class="di di--ticket"><div class="di-q"><h2>El expediente ya llegó.</h2><p>El equipo lo va a leer y contesta por WhatsApp en cuanto pueda.</p><div class="botones"><a class="boton" href="${wa(`Soma, acabo de mandar el expediente de ${d.negocio}, folio ${folio()}.`)}" target="_blank" rel="noopener" data-wa-ticket><i class="aro"></i><span>Mandar WhatsApp</span></a><button type="button" class="liga" data-vercomo>Ver cómo va</button>${s ? `<button type="button" class="liga" data-demo>Probar ${seguro(s.nombre)}</button>` : ''}</div>${CIERRA}</div></div>`
  larga()
}

// ── cómo va ──
const VA = [['nuevo', 'Recibido', 'Ya está con el equipo.'], ['leido', 'Leído', 'El equipo ya lo leyó.'], ['demo', 'Armando la demo', 'Se está armando la demo con lo que se contó.'], ['lista', 'Lista', 'La demo ya se puede ver.']]
async function muestra(id) {
  const hoja = caja.querySelector('.cont')
  hoja.innerHTML = '<div class="di di--fin"><div class="di-q"><h2>Buscando el expediente…</h2></div></div>'
  let x
  for (let i = 0; i < 3 && x === undefined; i++) x = await ver(id).catch(() => undefined)
  if (!caja.open) return
  const cierra = CIERRA
  if (!x) {
    hoja.innerHTML = `<div class="di di--fin"><div class="di-q"><h2>${x === null ? 'Ese expediente no existe.' : 'No hay conexión.'}</h2><p>${x === null ? 'Puede que el enlace esté cortado.' : 'El expediente sigue guardado, hay que intentarlo en un rato.'}</p><div class="botones"><a class="boton" href="${wa(MENSAJE.problema)}" target="_blank" rel="noopener"><i class="aro"></i><span>Mandar WhatsApp</span></a><button type="button" class="liga" data-cierra>Cerrar</button></div>${cierra}</div></div>`
    return
  }
  const n = Math.max(0, VA.findIndex(([k]) => k === x.va)), l = x.marcados || []
  conTira((q) => (q.pon([{ t: x.negocio, c: AZUL, tope: 0.3 }, ...l.slice(0, 5).map((t) => ({ t })), { t: `folio ${id.slice(0, 4).toUpperCase()}`, tope: 0.17 }, { t: fecha(x.creado), peso: 0, tope: 0.1 }]), q.corta()))
  hoja.innerHTML = `<div class="di di--va"><div class="di-q"><p class="de">Folio ${seguro(id.slice(0, 4).toUpperCase())}, ${fecha(x.creado)}</p><h2>${seguro(x.negocio)}</h2><ol class="camino">${VA.map(([, t], i) => `<li class="${i <= n ? 'si' : ''}${i === n ? ' aqui' : ''}"><i></i>${t}</li>`).join('')}</ol><p class="estado">${VA[n][2]}</p>${x.mensaje ? `<blockquote>${seguro(x.mensaje)}</blockquote>` : ''}${x.demo && /^https:\/\//.test(x.demo) ? `<a class="boton" href="${seguro(x.demo)}" target="_blank" rel="noopener"><i class="aro"></i><span>Ver la demo</span></a>` : ''}${l.length ? `<h3>Lo que se contó</h3><ul class="contado">${l.map((t) => `<li>${seguro(t)}</li>`).join('')}</ul>` : ''}<div class="botones"><a class="boton boton--b" href="${wa(`Soma, soy de ${x.negocio}, folio ${id.slice(0, 4).toUpperCase()}. `)}" target="_blank" rel="noopener"><i class="aro"></i><span>Mandar WhatsApp</span></a><button type="button" class="liga" data-copia>Copiar este enlace</button></div>${cierra}</div></div>`
}

function monta() {
  caja = ventana('ventana--diagnostico', 'Diagnóstico', '<canvas class="tira" aria-hidden="true"></canvas><div class="cont"></div>')
  tira = alImprimir = null
  creaTira(caja.querySelector('.tira'), './', { quieto: CALMA })
    .then((t) => ((tira = t), alImprimir?.(t)))
    .catch((e) => import.meta.env.DEV && console.error(e)) // sin la tira, las preguntas siguen
  if (!caja.oye) {
    caja.oye = true
    caja.addEventListener('click', (e) => caja.classList.contains('ventana--diagnostico') && escucha(e))
    caja.addEventListener('submit', (e) => caja.classList.contains('ventana--diagnostico') && envia(e))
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
  d = mio()
  if (expediente) {
    d ||= { id: expediente }
    if (d.id !== expediente) d = { ...nuevo(), id: expediente }
    return muestra(expediente)
  }
  if (d?.completo && d.subido) return muestra(d.id)
  if (d?.completo) return (paso = d.paso), arma(), termina()
  if (!d) d = nuevo(negocio)
  else if (negocio && !d.negocio) d.negocio = negocio
  paso = d.paso || (d.negocio ? 1 : 0)
  dibuja()
}
