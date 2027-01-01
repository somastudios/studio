// El celular del señor. Todo lo que trae sirve, pero nada lo deja irse; hasta que cae la app que faltaba.
{
  const $ = (s, r = document) => r.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild }
  const foro = $('#foro'), celu = $('#celu'), K = { sol: false, resp: 0, lios: new Set(), van: 23, min: 1205 }
  const espera = (ms) => new Promise((r) => setTimeout(r, ms)), azar = (l) => l[Math.floor(Math.random() * l.length)]

  // ── el tiempo: todo lo que haces te cuesta minutos ──
  const hh = (m = K.min) => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(Math.floor(m) % 60).padStart(2, '0')}`
  const temp = () => K.sol ? 62 : Math.max(5, Math.round(62 - (K.min - 1205) * 0.26)), como = () => { const g = temp(); return K.sol ? 'Recién servida.' : g > 54 ? 'Ya está servida.' : g > 40 ? 'Se está enfriando.' : g > 28 ? 'Ya está tibia.' : g > 14 ? 'Ya se enfrió.' : 'Está en el refri.' }
  let tHora; const alHora = new Set()
  function pintaHora() { $('#hm').textContent = hh(); $('#bloqueo .hora').textContent = hh(); document.querySelectorAll('.temp').forEach((e) => { e.textContent = temp() + '°' }); document.querySelectorAll('.como').forEach((e) => { e.textContent = como() }); alHora.forEach((f) => f()) }
  function pasa(m) { if (K.sol) return; correA(Math.min(1428, K.min + m)) }
  function correA(a, ms = 700) { clearInterval(tHora); const de = K.min, t0 = performance.now(); tHora = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); K.min = Math.round(de + (a - de) * p * (2 - p)); pintaHora(); if (p === 1) clearInterval(tHora) }, 33) }

  // ── la gente ──
  const PLATICAS = [
    { n: 'Casa', c: '--berm', h: '8:02', t: ['Ya está la cena.', '¿Ya vienes?'], r: { 'Ya voy para allá': 'Eso dijiste ayer.', 'Un ratito más': 'Te guardo un plato.' }, x: 2 },
    { n: 'Sra. Tere', c: '--rosa', h: '8:04', t: ['Buenas noches', '¿Tiene cartulina?', 'Es para mañana 😬'.replace(' 😬', '')], r: { 'Sí, ¿de qué color?': 'Del que tenga.', 'Mañana temprano': 'Es para mañana temprano.' }, x: 3 },
    { n: 'Beto', c: '--botella', h: '7:58', t: ['Patrón', 'El viernes sí le pago'], r: { 'Eso dijiste el viernes': 'Pero este viernes.', 'Ok, Beto': '¿Y me fía otro?' }, x: 2 },
    { n: 'Número desconocido', c: '--ciruela', h: '7:51', t: ['hola', 'info'], r: { '¿De qué?': 'precio', 'Dígame': 'info' }, x: 2 },
    { n: 'Proveedor', c: '--mostaza', h: '7:40', t: ['Mañana no alcanzo a surtirle.'], r: { '¿Entonces cuándo?': 'Yo le aviso.', 'No me deje así': 'Yo le aviso.' }, x: 1 },
    { n: 'Lupita', c: '--salvia', h: '7:22', t: ['Oiga, ¿y mi pedido?', '¿Hola?', '¿Hoooola?'], r: { 'Ya va para allá': '¿Ya ya, o ya?', 'Deme 5 minutos': 'Me dijo 5 hace una hora.' }, x: 6 },
  ]
  const NUEVOS = [['Don Chuy', '¿Siguen abiertos?'], ['Sra. Tere', '¿Y pegamento?'], ['Grupo Mercado', 'Junta a las 7 am'], ['Número desconocido', 'precio'], ['Ana', '¿Tiene cambio de 500?'], ['Lupita', '¿Hola?'], ['El del gas', 'Estoy afuera'], ['Marisol', '¿Abre mañana?'], ['Beto', 'Ábrame tantito'], ['Nuevo cliente', '¿Dónde están?'], ['Sra. Tere', '¿Y plumones?'], ['Don Chuy', 'Ya vi que está prendido']]
  const COLORES = ['--rosa', '--botella', '--mostaza', '--salvia', '--vino', '--ciruela']

  // ── lo que suena ──
  let tIsla, tSuena, tCh
  function suena() { foro.classList.remove('suena'); void foro.offsetWidth; foro.classList.add('suena'); clearTimeout(tSuena); tSuena = setTimeout(() => foro.classList.remove('suena'), 1000); navigator.vibrate?.([60, 40, 60]) }
  function isla(n, t, ic = 'mensajes') { const i = $('#isla'); $('img', i).src = `i/${ic}.webp`; $('span', i).replaceChildren(Object.assign(document.createElement('b'), { textContent: n }), document.createTextNode(t)); i.classList.add('abre'); clearTimeout(tIsla); tIsla = setTimeout(() => i.classList.remove('abre'), 2300) }
  function chiste(t, ms = 2600) { const c = $('#chiste'); c.textContent = t; c.classList.add('on'); clearTimeout(tCh); tCh = setTimeout(() => c.classList.remove('on'), ms) }
  function lio() { if (!K.sol) pasa(7 + Math.floor(Math.random() * 6)) }

  // ── las cuentas: primero por y entre, luego más y menos ──
  function cuenta2(s) {
    const t = s.replace(/−/g, '-').match(/(?:^-|(?<=[+\-×÷])-)?\d*\.?\d+%?|[+\-×÷]/g); if (!t) return null
    const n = (x) => x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x), q = [n(t[0])], o = []
    for (let i = 1; i < t.length - 1; i += 2) { const b = n(t[i + 1]); if (t[i] === '×') q.push(q.pop() * b); else if (t[i] === '÷') q.push(q.pop() / b); else { o.push(t[i]); q.push(b) } }
    return q.reduce((a, b, i) => i ? (o[i - 1] === '+' ? a + b : a - b) : b)
  }

  // ── las apps ──
  const APPS = [['mensajes', 'Mensajes', 23], ['caja', 'Caja', '!'], ['fiados', 'Fiados', 9], ['notas', 'Notas', 41], ['calcu', 'Cálculo'], ['reloj', 'Reloj'], ['mapa', 'A casa'], ['fotos', 'Fotos']]
  const ic = ([id, n, u]) => `<button class="app" data-app="${id}"><img src="i/${id}.webp" alt="">${u ? `<u data-u="${id}">${u}</u>` : ''}${n}</button>`
  $('#red').innerHTML = APPS.map(ic).join('') + '<button class="app hueco" id="soma"><i></i>·</button>'
  $('#dock').innerHTML = [['llamadas', 'Llamadas', 7], ['mensajes', 'Mensajes', 23], ['camara', 'Cámara']].map(ic).join('')
  const globitos = (id, v) => document.querySelectorAll(`[data-u=${id}]`).forEach((u) => { u.textContent = v; u.hidden = !v; u.classList.remove('pop'); void u.offsetWidth; u.classList.add('pop') })

  let abierta = null
  function abre(id, de) {
    cierra(true); const v = VISTAS[id](); v.classList.add('v', 'ap')
    if (de) { const a = de.getBoundingClientRect(), b = celu.getBoundingClientRect(); v.style.setProperty('--ox', ((a.left + a.width / 2 - b.left) / b.width) * 100 + '%'); v.style.setProperty('--oy', ((a.top + a.height / 2 - b.top) / b.height) * 100 + '%') }
    $('#apps').append(v); void v.offsetWidth; v.classList.add('on'); abierta = { id, v }; const osc = v.matches('.calc,.rel,.cam,.som,.visita'); celu.classList.add('en-app'); celu.classList.toggle('sin-pildora', v.matches('.som,.mapa,.cam')); $('.barra').classList.toggle('osc', !osc); celu.classList.toggle('noche', osc); $('#raya').style.color = osc ? '' : '#2c112a'
  }
  function cierra(ya) { if (!abierta) return; const { v } = abierta; abierta = null; v.alCerrar?.(); v.classList.remove('on'); ya ? v.remove() : setTimeout(() => v.remove(), 330); celu.classList.remove('en-app'); $('.barra').classList.remove('osc'); $('#raya').style.color = '' }
  celu.addEventListener('click', (e) => { const b = e.target.closest('[data-app]'); if (b) abre(b.dataset.app, b) })
  let yr = null; $('#raya').addEventListener('pointerdown', (e) => { yr = e.clientY; $('#raya').setPointerCapture(e.pointerId) }); $('#raya').addEventListener('pointerup', (e) => { if (yr != null && yr - e.clientY > 18 && abierta) cierra(); yr = null })
  $('#raya').addEventListener('click', () => { if (!$('#bloqueo').classList.contains('ido')) desbloquea(); else cierra() })

  const fila = (p, i) => `<button class="fila${p.x ? '' : ' leida'}${p.nueva ? ' nueva' : ''}" data-p="${i}"><span class="c" style="background:var(${p.c})">${p.n[0]}</span><div><b>${p.n}</b><p>${p.t.at(-1)}</p></div><time>${p.h}</time>${p.x ? `<em>${p.x}</em>` : ''}</button>`
  const cuenta = () => PLATICAS.reduce((a, p) => a + p.x, 0) + (K.sol ? 0 : 7)
  function pintaLista(v) { $('.rol', v).innerHTML = PLATICAS.map(fila).join(''); $('h1', v).textContent = K.sol ? 'Todo contestado.' : `${K.van} sin contestar`; PLATICAS.forEach((p) => { p.nueva = false }) }
  function llega(q = azar(NUEVOS)) {
    if (K.sol) return; const i = PLATICAS.findIndex((p) => p.n === q[0]); let p = i >= 0 ? PLATICAS.splice(i, 1)[0] : { n: q[0], c: azar(COLORES), t: [], r: { 'Sí, dígame': '¿Entonces sí?', 'Ya cerré': 'Pero está prendido.' }, x: 0 }
    p.t.push(q[1]); p.x++; p.h = 'ahora'; p.nueva = true; PLATICAS.unshift(p); K.van++; globitos('mensajes', K.van); isla(q[0], q[1]); suena(); if (abierta?.id === 'mensajes' && abierta.v.matches('.lista')) pintaLista(abierta.v); return p
  }
  const VISTAS = {
    mensajes() {
      const v = el('<section class="lista"><h1></h1><div class="rol"></div></section>'); pintaLista(v)
      v.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { const p = PLATICAS[b.dataset.p]; cierra(true); platica(p) } }); return v
    },
    caja() {
      let veces = 1; const v = el('<section><h1></h1><div class="rol"></div><div class="pie"><button class="grande">Volver a contar</button></div></section>')
      const pinta = () => { $('h1', v).textContent = K.sol ? 'Ya cuadra.' : 'No cuadra.'; $('.rol', v).innerHTML = [['Vendido', '$4,180'], ['Contado', K.sol ? '$4,180' : '$3,880'], ['Gastos', K.sol ? 'apuntados' : '¿cuáles?'], ['Cobró', K.sol ? 'cada quien, con su nombre' : 'no se sabe']].map(([a, b]) => `<p class="num"><span>${a}</span><b>${b}</b></p>`).join('') + (K.sol ? '' : `<p class="num mal"><span>${veces > 1 ? `Ya van ${veces} veces` : 'Falta'}</span><b>−300</b></p>`); $('.pie', v).hidden = K.sol }
      pinta(); $('button', v).addEventListener('click', async () => { $('button', v).textContent = 'Contando…'; await espera(700); veces++; $('button', v).textContent = 'Volver a contar'; pinta(); suena(); if (veces === 3) chiste('La cuentes las veces que la cuentes.'); lio('caja') }); return v
    },
    fiados() {
      const L = [['Beto', 180, 'desde marzo'], ['Sra. Tere', 65, 'dos cartulinas'], ['Don Chuy', 420, 'desde 2023'], ['El de la esquina', 90, '¿cómo se llama?'], ['Lupita', 35, 'es de confianza'], ['Alguien', 210, 'no entiendo mi letra']]
      const v = el(`<section><h1>${K.sol ? 'Ya se les recordó.' : 'Deben $1,000'}</h1><div class="rol">${L.map(([n, d, q], i) => `<button class="fila" data-f="${i}"><span class="c" style="background:var(${COLORES[i]})">${n[0]}</span><div><b>${n}</b><p>${K.sol ? 'pagado' : q}</p></div><b>$${d}</b></button>`).join('')}</div></section>`)
      v.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b || K.sol) return; isla(L[b.dataset.f][0], 'Hoy no. Mañana sí.'); suena(); chiste('Hoy no te pagan, mañana sí.'); lio('fiados') }); return v
    },
    notas() {
      const L = [['am', 'Comprar un foco', 'hace 8 meses', -1.2], ['', 'IDEA: vender por internet??', 'hace 3 años', 0.8], ['ro', 'Hablarle al proveedor', 'URGE. Hace 2 semanas', -0.6], ['ve', 'vacaciones', 'nota vacía', 1.3], ['', 'la clave es la de siempre', 'no dice cuál', -1], ['am', 'preguntarle a Lupita lo del', 'así se quedó', 0.7]]
      const v = el(`<section><h1>${K.sol ? 'Sin pendientes.' : '41 pendientes'}</h1><div class="rol">${(K.sol ? [['ve', 'vacaciones', 'del 3 al 10', -1]] : L).map(([c, t, h, r]) => `<button class="hoja ${c}" style="--r:${r}deg">${t}<small>${h}</small></button>`).join('')}</div></section>`)
      v.addEventListener('click', (e) => { const b = e.target.closest('.hoja'); if (!b || K.sol) return; b.style.textDecoration = 'line-through'; b.style.opacity = 0.5; const n = azar([['ro', 'lo que se me olvidó ayer', 'ahora'], ['am', 'algo del martes', 'ahora'], ['ve', 'pagar la luz!!', 'ahora'], ['', 'comprar MÁS focos', 'ahora']]); setTimeout(() => $('.rol', v).prepend(...[n, azar([['am', 'contestarle a todos', 'ahora'], ['', 'buscar la otra libreta', 'ahora']])].map(([c, t, h]) => el(`<button class="hoja ${c} entra" style="--r:${Math.random() * 3 - 1.5}deg">${t}<small>${h}</small></button>`))), 350); K.n = (K.n || 41) + 1; $('h1', v).textContent = K.n + ' pendientes'; globitos('notas', K.n); chiste('Tachas una y te acuerdas de dos.'); lio('notas') }); return v
    },
    calcu() {
      let s = '', n = 0; const v = el(`<section class="calc"><output><small>&nbsp;</small><span>0</span></output><div class="tec">${['C:g2', '±:g2', '%:g2', '÷:o', '7', '8', '9', '×:o', '4', '5', '6', '−:o', '1', '2', '3', '+:o', '0', '.', '⌫', '=:i'].map((k) => { const [a, c] = k.split(':'); return `<button class="${c || ''}">${a}</button>` }).join('')}</div></section>`)
      const o = $('output', v), a = $('small', o), b = $('span', o), cabe = (t) => { b.textContent = t; b.style.fontSize = t.length > 7 ? Math.max(38, 88 * 7.4 / t.length) + 'px' : '' }
      v.addEventListener('click', (e) => {
        const k = e.target.closest('.tec button')?.textContent; if (!k) return; o.classList.remove('no')
        if (k === 'C') s = ''; else if (k === '⌫') s = s.slice(0, -1); else if (k === '±') s = s.startsWith('−') ? s.slice(1) : '−' + s
        else if (k === '=') {
          if (!s) return; const r = cuenta2(s)
          a.textContent = s + ' ='; if (K.sol) { s = r == null || !isFinite(r) ? '' : String(+r.toFixed(6)).replace('-', '−'); cabe(s || '0'); return }
          s = ''; cabe('−300'); o.classList.add('no'); suena(); if (++n === 2) chiste('Le piques lo que le piques.'); lio('calcu'); return
        } else { if (/[÷×−+%.]/.test(k) && /[÷×−+%.]$/.test(s)) s = s.slice(0, -1); if (s.length < 16) s += k }
        a.innerHTML = '&nbsp;'; cabe(s || '0')
      }); return v
    },
    reloj() {
      const v = el(`<section class="rel"><h1></h1><div class="plato"><img src="i/plato.webp" alt=""><svg viewBox="-100 -100 200 200"><g id="ten" fill="#3a1e3a"><path d="M-3.4 10L-4.6-10L-3-26L-9-34L-9.4-53L-6.6-53L-6.2-38L-3.8-37L-3.6-53L-1-53L-1-37L1-37L1-53L3.6-53L3.8-37L6.2-38L6.6-53L9.4-53L9-34L3-26L4.6-10L3.4 10Z"/></g><g id="cuc" fill="#3a1e3a"><path d="M-2.6 12L-3.8-24L-2.6-27L-4.4-30L-4.4-62L-2.4-70L2.8-63L4.4-50L4.2-30L2.6-27L3.8-24L2.6 12Z"/></g><circle r="4.4" fill="#d6361e"/></svg></div>${[['8:00', 'Cerrar', 'Pospuesta 9 veces'], ['8:30', 'Cenar en casa', 'Se apaga sola'], ['6:00', 'Abrir', 'Todos los días']].map(([h, t, q], i) => `<button class="alarma" data-i="${i}"><b>${h}</b><p>${t}<br><span style="opacity:.7">${K.sol ? ['Ya cerró', 'Ya van a servir', 'Abre Lupe'][i] : q}</span></p><span class="sw ${i === 2 || K.sol ? 'on' : ''}"></span></button>`).join('')}</section>`)
      const pon = () => { const m = K.min % 60, h = (K.min / 60) % 12; $('#ten', v).setAttribute('transform', `rotate(${h * 30})`); $('#cuc', v).setAttribute('transform', `rotate(${m * 6})`); $('h1', v).textContent = hh() }
      pon(); alHora.add(pon); v.alCerrar = () => alHora.delete(pon)
      v.addEventListener('click', async (e) => { const b = e.target.closest('.alarma'); if (!b || K.sol) return; const w = $('.sw', b); w.classList.toggle('on'); if (b.dataset.i === '1') { await espera(650); w.classList.remove('on'); chiste('Esa nunca se queda prendida.'); lio('reloj') } else if (b.dataset.i === '0') { await espera(650); w.classList.remove('on'); isla('Alarma', 'Pospuesta 10 veces', 'reloj'); lio('reloj') } }); return v
    },
    clima() {
      const v = el(`<section class="cli"><p style="margin-top:34px">Tu cena</p><p class="gr temp">${temp()}°</p><p class="como">${como()}</p><ul>${[['8:30', 'caliente'], ['9:30', 'tibia'], ['10:30', 'fría'], ['11:30', 'en el refri'], ['12:00', 'la recalientas']].map(([h, q]) => `<li><span>${h}</span><b>${K.sol ? 'caliente' : q}</b></li>`).join('')}</ul></section>`)
      const t = setInterval(() => { if (!K.sol && K.min < 1420) { K.min += 4; pintaHora(); if (K.min > 1290) lio('clima') } }, 900); v.alCerrar = () => clearInterval(t); return v
    },
    mapa() {
      const v = el(`<section class="mapa"><svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><rect width="390" height="844" fill="#9dbb9c"/><g stroke="#f4e7cb" stroke-width="26" fill="none" stroke-linejoin="round"><path d="M-10 250L400 210M-10 470L400 430M70-10L110 860M250-10L290 860M-10 90L400 40M-10 660L400 640"/></g><g fill="#7f9f83"><path d="M130 110L236 98L242 190L138 202ZM134 268L246 256L252 410L146 424Z"/></g><path d="M300 250L375 244L378 400L312 406Z" fill="#eeb284"/><path id="via" d="M96 452L262 437L246 236L330 224" fill="none" stroke="#d6361e" stroke-width="9" stroke-dasharray="2 17" stroke-linecap="round"/><g transform="translate(330 222)"><path d="M0 0L-26-38C-34-66 34-66 26-38Z" fill="#d6361e" stroke="#fffaf0" stroke-width="4"/><path d="M-12-34L0-46L12-34V-22H-12Z" fill="#fffaf0"/></g><g id="yo"><circle r="17" fill="#2c112a" stroke="#fffaf0" stroke-width="5"/><path d="M-11-9H11L7-12V-20H-7V-12Z" fill="#701c2a" stroke="#fffaf0" stroke-width="2"/></g></svg><div class="ruta"><b>12 minutos</b><p></p><button>Irme</button></div></section>`)
      const via = $('#via', v), yo = $('#yo', v), L = via.getTotalLength(), pon = (p) => { const q = via.getPointAtLength(L * p); yo.setAttribute('transform', `translate(${q.x} ${q.y})`) }, mueve = (a, b, ms) => new Promise((r) => { const t0 = performance.now(), f = (t) => { const p = Math.min(1, (t - t0) / ms), e = p * p * (3 - 2 * p); pon(a + (b - a) * e); p < 1 ? requestAnimationFrame(f) : r() }; requestAnimationFrame(f) })
      const di = () => { $('p', v).textContent = `Llegarías a las ${hh(K.min + 12)}.` }; alHora.add(di); v.alCerrar = () => alHora.delete(di)
      pon(0); di(); let n = 0
      $('button', v).addEventListener('click', async (e) => { const b = e.target; if (b.disabled) return; b.disabled = true; if (K.sol) { await mueve(0, 1, 2600); alHora.delete(di); $('b', v).textContent = 'Ya llegaste.'; $('p', v).textContent = 'Buen provecho.'; b.hidden = true; return } const h = [0.34, 0.52, 0.2][n++ % 3]; await mueve(0, h, 1500); llega(); await espera(900); await mueve(h, 0, 700); b.disabled = false; chiste(n > 1 ? 'Otra vez.' : 'Ya te ibas.'); lio('mapa') }); return v
    },
    entra() {
      const v = el('<section class="visita"><p>Están tocando</p><h1>Sra. Tere</h1><span class="ca">T</span><p class="que">Vi la luz prendida.</p><div class="bo"><button>Ya cerré</button><button>Voy</button></div></section>')
      v.addEventListener('click', (e) => { const b = e.target.closest('.bo button'); if (!b) return; $('.que', v).textContent = b.textContent === 'Voy' ? '¿Y tiene cartulina blanca?' : 'Es rapidito, ábrame.'; $('.bo', v).remove(); suena() }); return v
    },
    soma() {
      const v = el(`<section class="som"><h1>Ya quedó.</h1><ul>${[`${K.eran} mensajes, contestados`, 'La caja, cuadrada', 'Los fiados, recordados', 'Los pendientes, apuntados', 'La cena, a tiempo'].map((t) => `<li><i></i>${t}</li>`).join('')}</ul><button>Vete a cenar</button></section>`)
      ;(async () => { const L = [...v.querySelectorAll('li')], A = ['mensajes', 'caja', 'fiados', 'notas', 'llamadas']; await espera(520); for (let i = 0; i < L.length; i++) { L[i].classList.add('on'); globitos(A[i], ''); navigator.vibrate?.(12); await espera(430) } $('button', v).classList.add('on') })()
      $('button', v).addEventListener('click', cenar); return v
    },
    fotos: () => el(`<section><h1>Fotos</h1><div class="rol fot"><figure style="--r:-1.4deg"><div class="im"${K.sol ? ' style="background-image:url(i/cena-ya.webp)"' : ''}></div><figcaption>${K.sol ? 'hoy. ya llegaste' : 'hoy. tu lugar'}</figcaption></figure><figure style="--r:1.1deg"><div class="im" style="background-position:12% 62%;background-size:240%"></div><figcaption>su festival. no alcanzaste</figcaption></figure><figure style="--r:-.7deg"><div class="im" style="background:url(i/familia.webp) 50%/cover"></div><figcaption>el domingo que sí fuiste</figcaption></figure></div></section>`),
    llamadas: () => { const v = el(`<section><h1>7 perdidas</h1><div class="rol">${[['Casa', '3 llamadas', '--berm'], ['Proveedor', 'no dejó recado', '--mostaza'], ['Número desconocido', '2 llamadas', '--ciruela'], ['El del gas', 'estaba afuera', '--salvia']].map(([n, q, c]) => `<button class="fila" data-l="${n}"><span class="c" style="background:var(${c})">${n[0]}</span><div><b style="color:var(--berm)">${n}</b><p>${q}</p></div></button>`).join('')}</div></section>`); v.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b) return; isla(b.dataset.l, 'Llamando…', 'llamadas'); setTimeout(() => { isla(b.dataset.l, b.dataset.l === 'Casa' ? (K.sol ? 'Aquí te esperamos.' : 'Ya cenaron.') : 'Ocupado', 'llamadas'); lio('llamadas') }, 1500) }); return v },
    camara: () => { const v = el('<section class="cam"><div class="vi"><img src="i/gato-0.webp" alt="El gato, dormido" style="width:74%"></div><button class="di" aria-label="Tomar foto"></button></section>'); $('.di', v).addEventListener('click', async () => { const i = $('.vi', v), g = $('img', i); i.style.filter = 'brightness(4)'; await espera(90); i.style.filter = ''; g.src = 'i/gato-1.webp'; chiste('Ya despertaste al gato.'); await espera(1500); g.src = 'i/gato-0.webp' }); return v },
  }
  function platica(p) {
    K.van = Math.max(0, K.van - p.x); p.x = 0; globitos('mensajes', K.van)
    const v = el(`<section class="chat"><header><button aria-label="Regresar"><svg viewBox="0 0 24 24"><path d="M15 4L7 12l8 8"/></svg></button><b>${p.n}</b></header><div class="rol"></div><div class="resp"></div></section>`), rol = $('.rol', v)
    const g = (t, mio) => { const d = el(`<div class="g${mio ? ' mio' : ''}"></div>`); d.textContent = t; rol.append(d); rol.scrollTop = 1e6 }; p.t.forEach((t) => g(t, t.startsWith('»')))
    const bot = () => { $('.resp', v).replaceChildren(...Object.keys(p.r).map((r) => { const b = document.createElement('button'); b.textContent = r; b.onclick = async () => { $('.resp', v).replaceChildren(); g(r, true); await espera(900); if (!v.isConnected) return; g(p.r[r]); p.t.push(p.r[r]); K.resp++; lio('mensajes' + Math.min(2, K.resp)); await espera(700); llega(); await espera(900); llega(); if (K.resp === 1) chiste('Contestas uno y te llegan dos.'); bot() }; return b })) }
    K.sol ? (g('Sí, hasta las 9. ¿Qué le aparto?', true)) : bot()
    v.classList.add('v', 'ap'); $('header button', v).onclick = () => abre('mensajes'); $('#apps').append(v); void v.offsetWidth; v.classList.add('on'); abierta = { id: 'platica', v }; celu.classList.add('en-app', 'sin-pildora'); $('.barra').classList.add('osc'); $('#raya').style.color = '#2c112a'
  }

  // ── la que faltaba ──
  // ── irse: lo único que quiere. Cada vez que lo intenta, le sale algo ──
  let yendo = false, va = 0
  const AHI = [
    async () => { abre('mensajes'); await espera(380); chiste('Pero te escribieron.', 3400); for (const q of [['Don Chuy', '¿Siguen abiertos?'], ['Lupita', '¿Hoooola?'], ['Marisol', '¿Abre mañana?']]) { await espera(420); llega(q) } },
    async () => { abre('caja'); await espera(380); chiste('Pero no cuadró la caja.', 3400) },
    async () => { abre('entra'); await espera(380); chiste('Pero llegó alguien.', 3000) },
    async () => caeSoma(),
  ]
  async function irse() {
    if (yendo) return; if (K.sol) { cenar(); return } if (foro.classList.contains('azul')) { $('#soma').click(); return }
    yendo = true; clearTimeout(tCh); $('#chiste').classList.remove('on'); $('#avisos').replaceChildren(); B.classList.remove('ido'); await espera(430); cierra(true); await espera(330); suena(); pasa(31); await espera(260); B.classList.add('ido'); await AHI[Math.min(va++, 3)](); yendo = false
  }
  document.querySelectorAll('.irme').forEach((b) => b.addEventListener('click', irse))
  async function caeSoma() {
    cierra(); await espera(500); const h = $('#soma'); h.classList.remove('hueco'); h.classList.add('cayo'); h.innerHTML = '<img src="i/soma.webp" alt="">Soma'; foro.classList.add('azul'); $('.cena .irme').textContent = 'Ábrela'; suena(); chiste('Ya cayó la que faltaba.', 3600)
  }
  $('#soma').addEventListener('click', async () => {
    if (!$('#soma').classList.contains('cayo')) { chiste('Aquí falta algo.'); return } if (K.sol) { abre('soma', $('#soma')); return }
    K.sol = true; K.eran = K.van; correA(1205, 1700); celu.classList.add('sol'); $('#carga').textContent = '100%'; $('#chiste').classList.remove('on')
    PLATICAS.forEach((p) => { p.x = 0 }); K.van = 0; PLATICAS.sort((a, b) => (b.n === 'Casa') - (a.n === 'Casa')); $('.cena .irme').textContent = 'Irme'; abre('soma', $('#soma'))
  })

  // ── el bloqueo ──
  pintaHora()
  const avisa = (n, t, ico, h = 'ahora') => { const a = el(`<button class="aviso entra"><img src="i/${ico}.webp" alt=""><div><b>${n}</b><p>${t}</p></div><time>${h}</time></button>`); $('#avisos').append(a); while ($('#avisos').children.length > 4) $('#avisos').firstChild.remove() }
  const desbloquea = () => $('#bloqueo').classList.add('ido')
  // se apaga, y ahí está él, en su silla
  async function cenar() { $('#avisos').replaceChildren(); B.classList.add('ya'); K.min = 1230; pintaHora(); B.classList.remove('ido'); await espera(480); cierra(true); await espera(1100); avisa('Casa', 'Llegaste temprano.', 'mensajes') }
  let y0 = null; const B = $('#bloqueo')
  B.addEventListener('pointerdown', (e) => { y0 = e.clientY; B.style.transition = 'none'; B.setPointerCapture(e.pointerId) })
  B.addEventListener('pointermove', (e) => { if (y0 != null) B.style.transform = `translateY(${Math.min(0, e.clientY - y0) / (celu.getBoundingClientRect().height / 844)}px)` })
  for (const t of ['pointerup', 'pointercancel']) B.addEventListener(t, (e) => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; B.style.transition = ''; B.style.transform = ''; if (d < -60 || Math.abs(d) < 8) desbloquea() })
  avisa('Cenar en casa', 'hoy a las 8:30', 'reloj', '8:00')
  ;(async () => { await espera(3900); for (const [n, t] of [['Casa', 'Ya está la cena.'], ['Don Chuy', '¿Siguen abiertos?'], ['Sra. Tere', '¿Tiene cartulina?'], ['Lupita', '¿Hoooola?'], ['18 mensajes más', 'de 11 personas']]) { if (B.classList.contains('ido') || K.sol) break; avisa(n, t, 'mensajes'); suena(); await espera(1250) } })()

  // ── el foro: primero se ve de cuerpo entero y luego se acerca ──
  const P = { sx: 330.4, sy: 280, w: 579.2, cy: 906 }; let cerca = false
  for (const [c, v] of [['sx', P.sx], ['sy', P.sy], ['sk', P.w / 356]]) foro.style.setProperty('--' + c, v)
  function mide() { const w = innerWidth, h = innerHeight; foro.style.setProperty('--k', cerca ? (w < 620 ? Math.min(w / 650, h / 1275) : h / 1470) : Math.min(w / 1130, h / 1700)); foro.style.setProperty('--cy', cerca ? P.cy : 1000) }
  const acerca = (v) => { cerca = v; mide() }
  addEventListener('resize', mide); $('#todo').classList.add('ya'); mide(); void foro.offsetWidth; $('#todo').classList.remove('ya')
  setTimeout(() => acerca(true), 1900); foro.addEventListener('pointerdown', () => { if (!cerca) acerca(true) })
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, L = Array.from({ length: 12 }, (_, i) => { const m = new Image(); m.src = `i/cuerpo-${i}.webp`; return m.src }); let c = 0
  if (!quieto) setInterval(() => { c = (c + 1) % 6; $('#muneco').src = L[foro.classList.contains('suena') ? 6 + c : c] }, 125)
  window.CELU = { abre, cierra, desbloquea, llega, caeSoma, K, acerca }
}
