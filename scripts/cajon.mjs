// De la página pública al CRM y de regreso, con un Postgres de verdad (scripts/lib/nube.mjs). No toca la
// base real.
//   node scripts/cajon.mjs [puerto] [--fotos carpeta]
// Alguien hace el diagnóstico en su teléfono, el equipo lo encuentra en «Web», le contesta, lo pasa a
// prospectos y cambia lo que se ve en la página; y quien lo mandó lo ve en su enlace.
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import net from 'node:net'
import { join } from 'node:path'
import { setTimeout as luego } from 'node:timers/promises'
import { crearNube } from './lib/nube.mjs'
const { navegador } = createRequire(import.meta.url)('./lib/soma.cjs')

const args = process.argv.slice(2), iF = args.indexOf('--fotos'), fotos = iF >= 0 ? args.splice(iF, 2)[1] : null
if (fotos) mkdirSync(fotos, { recursive: true })
let puerto = args[0], propio = null
if (!puerto) {
  puerto = await new Promise((ok) => {
    const s = net.createServer().listen(0, () => {
      const p = s.address().port
      s.close(() => ok(p))
    })
  })
  propio = spawn('npx', ['vite', '--port', String(puerto), '--strictPort'], { stdio: 'ignore', detached: true })
}
const U = `http://localhost:${puerto}/`
for (let i = 0; i < 100 && !(await fetch(U).then((r) => r.ok, () => false)); i++) await luego(150)

let bien = 0
const fallas = []
const cierto = (x, t) => {
  if (x) bien++
  else fallas.push(t)
  console.log(`  ${x ? '✓' : '✗'} ${t}`)
}
const nube = await crearNube()
const b = await navegador({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const abre = async (ancho, alto, cel) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, isMobile: cel, hasTouch: cel, reducedMotion: 'reduce' })
  await nube.engancha(ctx)
  const p = await ctx.newPage()
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => fallas.push(`error en ${cel ? 'la página' : 'el CRM'}: ${e.message.slice(0, 200)}`))
  return p
}
const foto = (p, n) => fotos && p.screenshot({ path: join(fotos, `${n}.png`) })
const uno = async (q, v = []) => (await nube.sql(q, v))[0]
const espera = async (f, ms = 9000) => {
  for (const t = Date.now(); Date.now() - t < ms; await luego(120)) {
    const x = await f()
    if (x) return x
  }
  return null
}

try {
  const [visita, equipo] = await Promise.all([abre(390, 844, true), abre(1360, 860, false)])
  // ── el equipo entra ──
  await equipo.goto(`${U}#/entrar?codigo=soma-prueba`)
  await equipo.waitForSelector('.en-caja')
  await equipo.click('[data-soy="Alex"]')
  await equipo.fill('[name="correo"]', 'alex@soma.mx')
  await equipo.fill('[name="clave"]', 'contra-de-prueba')
  await equipo.click('.en-ok')
  await equipo.waitForFunction(() => location.hash.startsWith('#/crm'))
  await equipo.goto(`${U}#/crm/web`)
  await equipo.waitForSelector('.crm-main h1')
  cierto(/Todavía no escribe nadie/.test(await equipo.textContent('.crm-main')), 'el cajón vacío lo dice')
  await foto(equipo, '1-vacio')

  // ── alguien hace el diagnóstico ──
  await visita.goto(`${U}web/`)
  await visita.waitForFunction(() => !document.querySelector('#carga'))
  await visita.evaluate(() => document.querySelector('#contacto [data-diagnostico]').click())
  await visita.waitForSelector('.di-q--negocio')
  await visita.fill('.di-q input', 'Tacos El Güero')
  await visita.keyboard.press('Enter')
  await visita.waitForSelector('.di-q--giro:not(.va)')
  cierto(/taquería/.test(await visita.textContent('.di-q h2')), 'por el nombre ya supone de qué es, y nada más pregunta si sí')
  await visita.click('.di-q .op')
  await visita.waitForSelector('.di-q--pasa')
  for (const i of [0, 1, 3]) await visita.click(`.ops--quejas .op >> nth=${i}`)
  await visita.click('[data-otra]')
  await visita.fill('.otra input', 'El refri no enfría y nadie avisa')
  await visita.keyboard.press('Enter')
  await visita.click('.di-q [data-sigue]')
  await visita.waitForSelector('.di-q--pesa:not(.va)')
  await visita.click('.di-q .op >> nth=1')
  const dichas = []
  for (;;) {
    const q = await (await visita.waitForFunction((l) => (document.querySelector('.con-res') ? 'ya' : ((t) => t && !l.includes(t) && t)(document.querySelector('.di-q--m:not(.va) h2')?.textContent)), dichas)).jsonValue()
    if (q === 'ya') break
    dichas.push(q)
    await visita.click('.di-q .op >> nth=0')
  }
  cierto((await visita.textContent('.res-h')).length > 5 && !(await uno('select count(*)::int n from public.web_expedientes')).n, 'el diagnóstico contesta antes de pedir nada, y sin WhatsApp no se guarda nada')
  await foto(visita, '0-respuesta')
  await visita.click('[data-quiero]:visible')
  await visita.fill('.res-va [name=tel]', '341 123 4567')
  await visita.fill('.res-va [name=nombre]', 'Beto Ramírez')
  await visita.press('.res-va [name=nombre]', 'Enter')
  await visita.waitForSelector('.res-va fieldset')
  cierto((await uno('select completo from public.web_expedientes')).completo, 'con el WhatsApp llega completo, y se le dice cuando de veras llegó')
  await visita.click('.res-va [data-q="hoy"] .op >> nth=0')
  await visita.click('.res-va [data-q="frecuencia"] .op >> nth=0')
  cierto(await espera(async () => (await uno('select datos from public.web_expedientes')).datos.frecuencia === 'diario'), 'y lo que agrega después también')

  // ── el equipo lo encuentra ──
  const sincroniza = () => equipo.evaluate(async () => {
    const u = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.includes('/src/data/store.js'))
    window.__store ||= (await import(u.at(-1) || '/src/data/store.js')).store
    return window.__store.sincronizar()
  })
  await sincroniza()
  await equipo.goto(`${U}#/crm`)
  const hoy = await espera(() => equipo.evaluate(() => [...document.querySelectorAll('.pend')].map((e) => e.textContent).find((t) => t.includes('Tacos El Güero'))))
  cierto(/diagnóstico en la página/.test(hoy || ''), 'sale en «Hoy» para contestarle')
  cierto((await equipo.textContent('[data-nuevos]')) === '1', 'y el menú dice que hay uno nuevo')
  await equipo.goto(`${U}#/crm/web`)
  await equipo.waitForSelector('a.pend-tx[href^="#/crm/web/"]')
  await foto(equipo, '2-lista')
  const cel = async (n) => fotos && (await equipo.setViewportSize({ width: 390, height: 844 }), await luego(500), await foto(equipo, n), await equipo.setViewportSize({ width: 1360, height: 860 }), await luego(200))
  await cel('2-lista-cel')
  await equipo.click('a.pend-tx[href^="#/crm/web/"]')
  await equipo.waitForSelector('.web-dichos')
  const dicho = await equipo.textContent('.crm-main')
  cierto(/Beto Ramírez/.test(dicho) && /341 123 4567/.test(dicho) && /El refri no enfría/.test(dicho) && /Lo que más pesa/.test(dicho) && /Quiere/.test(dicho), 'adentro está lo que contó, con sus palabras, lo que más pesa y con qué sistema se quedó')
  await sincroniza()
  cierto((await espera(async () => (await uno('select va from public.web_expedientes')).va === 'leido')), 'al abrirlo queda como leído')
  await foto(equipo, '3-uno')
  await cel('3-uno-cel')

  // ── le contesta, y quien lo mandó lo ve ──
  await equipo.fill('[name="mensaje"]', 'Ya vimos lo de la fila, el jueves queda la demo.')
  await equipo.click('[data-demo]')
  await equipo.click('[data-suya] button:not([type="button"])')
  await sincroniza()
  cierto(await espera(async () => (await uno('select va from public.web_expedientes')).va === 'lista'), 'al ponerle su demo pasa a «Lista»')
  await visita.click('[data-vercomo]')
  await visita.waitForSelector('.di--va')
  const ve = await visita.textContent('.di--va')
  cierto(/el jueves queda la demo/.test(ve) && !!(await visita.$('.di--va a[href*="/demo/"]')), 've el mensaje y su demo')
  cierto(!/nota/i.test(JSON.stringify(await nube.atiende({ metodo: 'POST', url: 'http://nube/rest/v1/rpc/web_ver', cuerpo: JSON.stringify({ p_id: (await uno('select id from public.web_expedientes')).id }) }))), 'y nunca la nota del equipo')
  await foto(visita, '4-como-va')

  // ── pasa a prospectos sin volver a capturar nada ──
  const marcados = await uno(`select count(*)::int n from public.web_expedientes, jsonb_each_text(datos->'respuestas') r where r.value in ('si', 'aveces')`)
  await equipo.click('[data-pasa]')
  await equipo.waitForFunction(() => location.hash.startsWith('#/crm/prospecto/'))
  await sincroniza()
  const p = await espera(() => uno(`select * from public.prospectos where origen = 'web'`))
  cierto(p?.negocio === 'Tacos El Güero' && p.nicho === 'taqueria' && p.contacto === 'Beto Ramírez', 'el prospecto queda con su giro, su contacto y de dónde llegó')
  cierto((await uno('select count(*)::int n from public.hallazgos')).n === marcados.n + 1, 'y con todo lo que marcó, también lo que escribió')
  await equipo.waitForTimeout(600)
  await foto(equipo, '5-prospecto')
  const enlace = await equipo.evaluate(async () => {
    const m = await import('/src/crm/pagina.js'), id = location.hash.match(/prospecto\/([\w-]+)/)[1]
    return m.enlacePagina(window.__store.uno('prospectos', id))
  })
  await visita.goto(enlace.replace(/^.*\/para\//, `${U}para/`))
  cierto(/nos contó de Tacos El Güero en la página/.test(await espera(() => visita.evaluate(() => /contó/.test(document.body.textContent) && document.body.textContent)) || ''), 'su página ya no dice que lo visitaron')

  // ── lo que se ve en la página se cambia desde aquí ──
  await equipo.goto(`${U}#/crm/web`)
  await equipo.waitForSelector('[data-trabajo="fragante"]')
  await equipo.uncheck('[data-trabajo="fragante"] [data-permiso]')
  await equipo.click('[data-textos]')
  await equipo.fill('.dlg [name="portada.d"]', 'Sistemas para negocios\nque se llevan *de cabeza*')
  await foto(equipo, '6-textos')
  await equipo.click('.dlg [data-id="ok"], .dlg .a-btn--pri')
  await sincroniza()
  await espera(() => uno(`select 1 from public.ajustes where id = 'web'`))
  await visita.goto(`${U}web/`)
  await visita.evaluate(() => localStorage.clear())
  await visita.reload()
  await visita.waitForFunction(() => !document.querySelector('#carga'))
  const pag = await visita.evaluate(() => ({ lema: document.querySelector('.lema').textContent, obras: [...document.querySelectorAll('.obra[data-i] h2')].map((e) => e.textContent), lista: document.querySelectorAll('.obra--todas li').length, huecos: document.querySelectorAll('.vitrina button:not([hidden])').length }))
  cierto(/de cabeza/.test(pag.lema), 'el texto nuevo ya sale en la página')
  cierto(pag.obras.length === 3 && !pag.obras.includes('Fragante') && pag.lista === 3 && pag.huecos === 3, 'y el trabajo sin permiso del dueño ya no: ni en el portafolio, ni en la lista, ni en la vitrina')

  // ── y quien nada más picó «Me pasa»: dos quejas, su nombre y su WhatsApp ──
  const otra = await abre(390, 844, true)
  await otra.goto(`${U}web/`)
  await otra.waitForFunction(() => !document.querySelector('#carga'))
  for (const l of ['barberia', 'caja']) await otra.click(`[data-mepasa="${l}"]`)
  await otra.fill('form.falta input', 'Barbería Don Chuy')
  await otra.click('form.falta button[type="submit"]')
  await otra.click('[data-deja]')
  await otra.fill('.falta--ya input', '341 765 4321')
  await otra.click('.falta--ya button[type="submit"]')
  await otra.waitForSelector('.falta--ya.con-tel')
  const suyo = await espera(() => uno(`select id, giro, telefono, completo, datos from public.web_expedientes where telefono = '3417654321'`))
  cierto(suyo?.giro === 'barberia' && !suyo.completo && Object.values(suyo.datos.respuestas).filter((q) => q === 'si').length === 2, 'con dos «Me pasa», el nombre y el WhatsApp ya hay expediente, con cada queja en su pregunta')
  await sincroniza()
  await equipo.goto(`${U}#/crm/web/${suyo.id}`)
  await equipo.waitForSelector('.web-dichos')
  const ahi = await equipo.textContent('.crm-main')
  cierto(/Barbería Don Chuy/.test(ahi) && /341 765 4321/.test(ahi) && !/Lo dejó al/.test(ahi) && (await equipo.$$('.web-dichos li')).length === 2, 'y el equipo lo ve completo, sin que diga que lo dejó a medias')
  await foto(equipo, '7-me-pasa')
} catch (e) {
  if (fotos) for (const [i, p] of b.contexts().flatMap((c) => c.pages()).entries()) await p.screenshot({ path: join(fotos, `x-${i}.png`) }).catch(() => {})
  cierto(false, `se detuvo: ${e.message.split('\n')[0]} ${(e.stack || '').split('\n').find((l) => l.includes('cajon.mjs')) || ''}`)
}
const rechazos = nube.errores.filter((e) => !/servicios/.test(e))
if (rechazos.length) cierto(false, `el servidor rechazó: ${[...new Set(rechazos)].slice(0, 4).join(' · ')}`)
console.log(`\n${bien} bien, ${fallas.length} con fallas${fallas.length ? `:\n${[...new Set(fallas)].map((f) => `  ✗ ${f}`).join('\n')}` : ''}`)
await b.close()
if (propio) process.kill(-propio.pid)
process.exit(fallas.length ? 1 : 0)
