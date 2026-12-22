// Prueba de humo: abre todas las demos y arranca una visita en cada giro, buscando errores.
//   node scripts/humo.cjs <puerto> [parte] [de]
const { chromium } = require('playwright')
const { avanza } = require('./lib/soma.cjs')

;(async () => {
  // `parte` y `de` reparten el trabajo entre varios procesos (scripts/listo.mjs): la parte 0 de 4
  // revisa una de cada cuatro demos y uno de cada cuatro giros.
  const [puerto, parte = '0', de = '1'] = process.argv.slice(2)
  const mia = (_, i) => i % +de === +parte
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 })
  p.conReloj = true
  await p.clock.install() // el tiempo se adelanta con avanza(): ver scripts/lib/soma.cjs
  const errores = []
  let donde = ''
  p.on('pageerror', (e) => errores.push(`${donde}: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && !/supabase|Failed to load|ERR_|net::/i.test(m.text()) && errores.push(`${donde}: ${m.text()}`))
  await p.addInitScript(() => {
    localStorage.setItem('soma.local', '1')
    localStorage.setItem('soma.nombre', 'Prueba')
  })
  await p.goto(`http://localhost:${puerto}/#/crm`)
  await avanza(p, 800)

  const { demos, nichos } = await p.evaluate(async () => {
    const { MODS } = await import('/src/demos/index.js')
    const { NICHOS } = await import('/src/content/nichos/index.js')
    return { demos: Object.values(MODS).flatMap((m) => Object.keys(m.vistas).map((v) => `${m.id}/${v}`)), nichos: NICHOS.map((n) => n.id) }
  })

  // 1. Cada demo, con dos giros distintos.
  for (const d of demos.filter(mia)) {
    for (const n of ['restaurante', 'general', 'barberia']) {
      donde = `demo ${d} (${n})`
      await p.goto(`http://localhost:${puerto}/#/demo/${d}?n=${n}&b=Negocio%20de%20Prueba&dentro=1`)
      await p.waitForSelector('.dk', { timeout: 8000 }).catch(() => {})
      await avanza(p, 350)
      const vacia = await p.evaluate(() => !document.querySelector('.dk')?.children.length || !!document.querySelector('.dk > .dk-vacio'))
      if (vacia) errores.push(`${donde}: la demo no pintó nada`)
    }
  }

  // 2. Cada giro: las cartas («¿le pasa?») y el diagnóstico de su primer problema frecuente.
  for (const n of nichos.filter(mia)) {
    donde = `giro ${n}`
    const id = await p.evaluate(async (n) => {
      const { store } = await import('/src/data/store.js')
      const pr = store.guardar('prospectos', { negocio: 'Negocio de Prueba', nicho: n, etapa: 'nuevo' })
      return store.guardar('visitas', { prospecto_id: pr.id, tipo: 1, inicio: new Date().toISOString(), presentadores: ['dali'], estado: 'en_curso', datos: { escena: 2 } }).id
    }, n)
    await p.goto(`http://localhost:${puerto}/#/visita/${id}`)
    await p.waitForSelector('#stage .is-on .vk-zona', { timeout: 8000 }).catch(() => {})
    await avanza(p, 1500)
    const cartas = await p.locator('.vk-puntos li').count()
    if (cartas < 3) errores.push(`${donde}: las cartas son ${cartas}`)
    const botones = await p.locator('.vk-sn [data-r]').count()
    if (botones !== 3) errores.push(`${donde}: la carta tiene ${botones} respuestas`)
    await p.locator('.vk-sn [data-r="si"]').click().catch(() => errores.push(`${donde}: no se pudo contestar una carta`))
    await avanza(p, 700)
    // lo demás se pasa de largo hasta llegar al diagnóstico
    for (let k = 0; k < 14 && !(await p.locator('.vd-panel').count()); k++) {
      await p.keyboard.press('ArrowRight')
      await avanza(p, 650)
    }
    await avanza(p, 1300)
    // una cosa a la vez: primero la pregunta (si el problema tiene) y luego una sola propuesta
    const paneles = await p.locator('.vd-panel').count()
    if (paneles !== 1) errores.push(`${donde}: el diagnóstico muestra ${paneles} paneles`)
    if (await p.locator('.vd-pregunta').count()) {
      await p.locator('[data-salta]').click()
      await avanza(p, 700)
    }
    if (await p.locator('.vd-lado').count()) {
      // en los giros con local, la película acaba con el sistema de verdad en su lugar
      await avanza(p, 6000)
      const listo = await p.locator('.vd-lado :is(.dv-marco, .es-caja)').first().isVisible().catch(() => false)
      if (!listo || !(await p.locator('.vd-acc').isVisible())) errores.push(`${donde}: la propuesta no terminó de llegar`)
    } else {
      const pasos = await p.locator('.fl-paso').count()
      if (pasos !== 3) errores.push(`${donde}: el flujo tiene ${pasos} pasos`)
    }
  }

  console.log(`${demos.length} demos × 3 giros · ${nichos.length} giros`)
  console.log(errores.length ? errores.join('\n') : 'sin errores')
  await b.close()
  process.exit(errores.length ? 1 : 0)
})()
