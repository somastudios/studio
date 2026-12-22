// Recorre las escenas en 3D de las demos como lo haría un cliente: toca lo que la escena pide hasta
// llegar a «Otra vez», en laptop y en teléfono, y también con el movimiento apagado.
//
//   node scripts/tresd.cjs [puerto]                        todas
//   node scripts/tresd.cjs 5180 --solo monedas             solo las de ese set
//   node scripts/tresd.cjs 5180 --solo caja/corte --hoja /tmp/x.png [--tam lap] [--giro bar] [--gl 0]
//
// Revisa que no truene nada, que la historia llegue a su final, que la frase no se encime con el
// teléfono, que lo escrito quepa en su lugar y que «Por dentro» abra la pantalla y regrese.
// Con --hoja deja una hoja con una foto de cada momento (y ahí sí corre a su velocidad normal).
const fs = require('fs')
const os = require('os')
const path = require('path')
const { navegador, hojaPorFilas, enTandas } = require('./lib/soma.cjs')

const args = process.argv.slice(2)
const opcion = (n, d = null) => {
  const i = args.indexOf(`--${n}`)
  return i < 0 ? d : args[i + 1]
}
const puerto = /^\d+$/.test(args[0] || '') ? args[0] : 5180
const solo = opcion('solo')
const hoja = opcion('hoja')
const dir = hoja && fs.mkdtempSync(path.join(os.tmpdir(), 'tresd-'))
const giro = opcion('giro')
const gl = opcion('gl') // 1: con tarjeta de video, 0: con el pintor sencillo
const TAM = { lap: { width: 1280, height: 760 }, cel: { width: 390, height: 844 }, tab: { width: 1024, height: 768 }, 'tab-v': { width: 820, height: 1180 }, baja: { width: 1366, height: 650 } } // baja: la laptop de todos, ya con la barra del navegador
const PRISA = hoja ? 1 : 5 // cuántas veces más rápido corre la escena cuando nadie la está viendo

const AQUI = '.es-toca:not([hidden])'
/** Qué tocar, en orden. Cada paso espera a que eso exista y se pueda tocar. */
const HISTORIAS = [
  { set: 'cocina', ruta: 'comandero/mesas', pasos: ['[data-plato="0"]', '[data-plato="2"]', '.ck-manda:not(:disabled)', '[data-paso="campana"] .es-toca'] },
  { set: 'cocina', ruta: 'cocina/cola', giro: 'bar', pasos: ['[data-plato="1"]', '.ck-manda:not(:disabled)', '[data-paso="campana"] .es-toca'] },
  { set: 'cocina', ruta: 'pedidos/cliente', giro: 'taqueria', pasos: ['[data-plato="0"]', '.ck-manda:not(:disabled)', '[data-paso="campana"] .es-toca'] },
  { set: 'pizarron', ruta: 'cocina/agotados', pasos: ['.es-toca:nth-of-type(1)', '.es-toca:nth-of-type(3)'] },
  { set: 'salon', ruta: 'salon/mapa', pasos: ['.es-toca[data-aqui]', '[data-cerca] .es-toca[data-aqui]'] },
  { set: 'salon', ruta: 'comandero/solicitudes', pasos: ['.es-toca[data-aqui]', '[data-voy]'] },
  { set: 'salon', ruta: 'salon/apoyo', giro: 'bar', pasos: ['[data-apoyo]:not([hidden])'] },
  { set: 'salon', ruta: 'tareas/cierre', pasos: ['[data-tarea="0"]', '[data-tarea="1"]', '[data-tarea="2"]', '[data-tarea="3"]'] },
  { set: 'monedas', ruta: 'tablero/hoy', pasos: [AQUI, AQUI, AQUI] },
  { set: 'monedas', ruta: 'tablero/hoy', giro: 'dentista', pasos: [AQUI] },
  { set: 'monedas', ruta: 'costos/producto', pasos: [AQUI, '[data-cosa]:not(:disabled):not([aria-pressed])'] },
  { set: 'monedas', ruta: 'costos/producto', giro: 'abarrotes', pasos: [AQUI, '[data-cosa]:not(:disabled):not([aria-pressed])'] },
  { set: 'monedas', ruta: 'caja/corte', giro: 'ferreteria', pasos: [AQUI, '[data-autoriza]'] },
  { set: 'monedas', ruta: 'caja/propinas', pasos: ['[data-reparte]', AQUI] },
]
  .filter((h) => !solo || h.set === solo || h.ruta === solo)
  // con un giro escogido, cada ruta va una sola vez
  .filter((h, i, L) => !giro || L.findIndex((x) => x.ruta === h.ruta) === i)

const NEGOCIO = { restaurante: 'Fonda Doña Lupe', bar: 'La Casona', taqueria: 'Tacos El Güero', dentista: 'Dental Reforma', abarrotes: 'Abarrotes Mary', ferreteria: 'Ferretería El Tornillo' }

/** Lo que se ve mal en este momento. */
const REVISA = () => {
  const mal = []
  const caja = (e) => e.getBoundingClientRect()
  // cuánto se nota de verdad: la pantalla que ya se fue sigue ahí, transparente
  const tinta = (e) => (e && e !== document.body ? +getComputedStyle(e).opacity * tinta(e.parentElement) : 1)
  const ve = (e) => e && caja(e).width > 0 && getComputedStyle(e).visibility !== 'hidden' && tinta(e) > 0.05
  if (document.documentElement.scrollWidth > innerWidth + 1) mal.push(`la página se sale ${document.documentElement.scrollWidth - innerWidth} px`)
  const frase = [...document.querySelectorAll('.es-frase')].at(-1)
  const pan = document.querySelector('.es-tel-pan')
  if (frase && pan && ve(frase)) {
    const [a, b] = [caja(frase), caja(pan)]
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left)
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
    if (x > 2 && y > 2) mal.push(`la frase se encima ${Math.round(y)} px con el teléfono`)
    const c = caja(document.querySelector('.es-caja'))
    if (a.top < c.top || a.bottom > c.bottom + 1 || a.right > c.right + 1) mal.push('la frase se sale de la escena')
  }
  // lo de adentro del teléfono: que nada se corte
  if (pan)
    for (const e of pan.querySelectorAll('p, b, span, small, li, button')) {
      if (!ve(e) || !e.textContent.trim() || e.closest('[data-corta]')) continue
      const [a, b] = [caja(e), caja(pan)]
      if (a.bottom > b.bottom + 2 || a.right > b.right + 2 || a.left < b.left - 2) {
        mal.push(`se corta «${e.textContent.trim().slice(0, 30)}»`)
        break
      }
    }
  // que ningún texto le quede encima a otro
  const hojas = (raiz, q) => [...raiz.querySelectorAll(q)].filter((e) => ve(e) && !e.closest('.es-frase + .es-frase') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()))
  const encima = (a, b) => {
    const [x, y] = [caja(a), caja(b)]
    // el teléfono está inclinado: las cajas de dos renglones seguidos se tocan tantito sin que se toquen las letras
    return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > Math.max(3, Math.min(x.height, y.height) * 0.4)
  }
  if (pan) {
    const T = hojas(pan, 'p, b, span, small').filter((e) => e.closest('button, li') && !e.closest('[data-corta]'))
    for (const [i, a] of T.entries()) for (const b of T.slice(i + 1)) if (!a.contains(b) && !b.contains(a) && encima(a, b)) mal.push(`se enciman «${a.textContent.trim().slice(0, 22)}» y «${b.textContent.trim().slice(0, 22)}»`)
  }
  if (frase && ve(frase)) for (const e of hojas(document, '.mo-pie b, .mo-pie i')) if (encima(e, frase.querySelector('p'))) mal.push(`la frase tapa el letrero «${e.textContent}»`)
  // en un teléfono, lo que se toca mide al menos 44
  if (innerWidth < 700)
    for (const e of document.querySelectorAll('.es button:not([hidden])')) {
      if (!ve(e) || e.closest('[inert]')) continue
      const r = caja(e.querySelector('.es-dedo') || e)
      if (r.width < 40 || r.height < 40) mal.push(`botón chico (${Math.round(r.width)}×${Math.round(r.height)}): ${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24)}`)
    }
  return [...new Set(mal)]
}

async function recorre(b, h, tam, { calma = false } = {}) {
  const quien = giro || h.giro || 'restaurante'
  const nombre = `${h.ruta} · ${quien} · ${tam}${calma ? ' · sin movimiento' : ''}`
  const cel = tam === 'cel'
  const ctx = await b.newContext({ viewport: TAM[tam], isMobile: cel, hasTouch: cel, reducedMotion: calma ? 'reduce' : 'no-preference' })
  // con tarjeta de video ('1') y con el pintor sencillo ('0'): se prueban los dos, repartidos por tamaño
  await ctx.addInitScript((g) => localStorage.setItem('soma.gl', g), gl || (calma || tam === 'baja' ? '0' : '1'))
  const p = await ctx.newPage()
  const mal = []
  const fotos = []
  p.on('pageerror', (e) => mal.push(e.message))
  p.on('console', (m) => m.type() === 'error' && mal.push(m.text()))
  const foto = async (rotulo) => {
    if (!hoja) return
    const f = path.join(dir, `${fotos.length}-${Math.random().toString(36).slice(2)}.png`)
    await p.screenshot({ path: f })
    fotos.push({ f, rotulo })
  }
  const ve = async () => mal.push(...(await p.evaluate(REVISA)))
  try {
    await p.goto(`http://localhost:${puerto}/#/demo/${h.ruta}?n=${quien}&b=${encodeURIComponent(NEGOCIO[quien] || 'Su negocio')}`)
    await p.waitForSelector('.es-con-foto', { timeout: 20000 })
    // la misma copia de GSAP que usa la app, para correrla más rápido
    if (PRISA > 1)
      await p.evaluate(async (k) => {
        const u = performance.getEntriesByType('resource').map((x) => x.name).find((n) => /gsap[^/]*\.js/.test(n))
        if (u) (await import(u)).gsap.globalTimeline.timeScale(k)
      }, PRISA)
    if (hoja) await p.waitForTimeout(3300)
    await foto('abre')
    await ve()
    for (const [i, s] of h.pasos.entries()) {
      await p.waitForSelector(s, { state: 'attached', timeout: 20000 })
      if (hoja) await p.waitForTimeout(500)
      await p.evaluate((s) => document.querySelector(s).click(), s)
      await p.waitForTimeout(hoja ? 2300 : calma ? 120 : 500)
      await foto(`${i + 1}`)
      await ve()
    }
    await p.waitForSelector('.es-otra', { timeout: 25000 })
    await p.waitForTimeout(hoja ? 1500 : 400)
    await foto('final')
    await ve()
    // otra vez desde el principio, y de ida y vuelta a la pantalla
    await p.evaluate(() => document.querySelector('.es-otra').click())
    await p.waitForFunction(() => !document.querySelector('.es-otra') || document.querySelectorAll('.es-frase').length > 1, null, { timeout: 4000 })
    await p.evaluate(() => document.querySelector('.dv-por').click())
    await p.waitForSelector('.dv-dentro .dk > *', { state: 'attached', timeout: 8000 })
    await p.evaluate(() => document.querySelector('.dv-por').click())
    if (!(await p.evaluate(() => !!document.querySelector('.dv-esc:not([hidden]) .es')))) mal.push('no regresó a la escena')
  } catch (e) {
    mal.push(e.message.split('\n')[0])
    await foto('se detuvo').catch(() => {})
  }
  await ctx.close()
  return { nombre, mal: [...new Set(mal)], fotos }
}

;(async () => {
  const b = await navegador()
  const t0 = Date.now()
  const tams = opcion('tam') ? opcion('tam').split(',') : ['lap', 'baja', 'cel']
  const lista = HISTORIAS.flatMap((h) => [...tams.map((t) => [h, t]), ...(hoja ? [] : [[h, 'cel', { calma: true }]])])
  const hechas = []
  await enTandas(lista, hoja ? 2 : 4, async (x) => {
    const r = await recorre(b, ...x)
    hechas.push(r)
    console.log(`  ${r.mal.length ? '✗' : '✓'} ${r.nombre}${r.mal.length ? `\n      ${r.mal.slice(0, 5).join('\n      ')}` : ''}`)
  })
  if (hoja) {
    await hojaPorFilas(b, hechas.sort((a, b) => a.nombre.localeCompare(b.nombre)).map((r) => ({ rotulo: r.nombre, fotos: r.fotos })), path.resolve(hoja), { alto: +opcion('alto', 300), ancho: +opcion('ancho', 1600) })
    fs.rmSync(dir, { recursive: true, force: true })
  }
  await b.close()
  const malas = hechas.filter((r) => r.mal.length)
  console.log(`\n${hechas.length - malas.length} bien, ${malas.length} con fallas · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  process.exit(malas.length ? 1 : 0)
})()
