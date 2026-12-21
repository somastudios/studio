// Recorre una primera visita completa (presala → cierre) y guarda una captura de cada paso.
//   node scripts/recorrido.cjs <puerto> <carpeta-de-salida> [nicho] [ancho] [alto]
const { chromium } = require('playwright')
const { avanza } = require('./lib/soma.cjs')
const fs = require('fs')

;(async () => {
  const [puerto, salida, nicho = 'restaurante', ancho = '1440', alto = '810'] = process.argv.slice(2)
  fs.mkdirSync(salida, { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: +ancho, height: +alto }, deviceScaleFactor: 1 })
  p.conReloj = true
  await p.clock.install() // el tiempo se adelanta con avanza(): ver scripts/lib/soma.cjs
  const errores = []
  p.on('pageerror', (e) => errores.push('error: ' + e.message))
  p.on('console', (m) => m.type() === 'error' && !/supabase|Failed to load|ERR_|net::/i.test(m.text()) && errores.push('consola: ' + m.text()))
  await p.addInitScript(() => {
    localStorage.setItem('soma.local', '1')
    localStorage.setItem('soma.nombre', 'Dalí')
  })
  let n = 0
  const foto = async (nombre, espera = 1900) => {
    await avanza(p, espera)
    await p.screenshot({ path: `${salida}/${String(n++).padStart(2, '0')}-${nombre}.png` })
  }
  const toca = async (sel, i = 0) => {
    try {
      await p.locator(sel).nth(i).click({ timeout: 4000 })
      await avanza(p, 450)
    } catch (e) {
      errores.push(`no se pudo tocar ${sel}[${i}]: ${e.message.split('\n')[0]}`)
    }
  }
  const sigue = async () => {
    await p.keyboard.press('ArrowRight')
  }

  await p.goto(`http://localhost:${puerto}/#/presala`)
  await avanza(p, 900)
  await p.fill('#ps-negocio', 'La Casona')
  await toca(`[data-nicho="${nicho}"]`)
  await foto('presala', 600)
  await toca('[data-empezar]')
  await foto('espera', 2600)
  // un toque arranca la intro; al terminar queda la portada
  await sigue()
  await foto('portada', 6600)
  await sigue()
  await foto('portada-negocio', 2200)
  await sigue()
  await foto('trato', 2600)
  await sigue()
  await foto('fachada', 1100)
  await foto('carta', 3400)
  // una carta a la vez: sí, no, a veces, sí; las demás se saltan con «Con estas basta»
  const carta = async (r, espera = 1300) => { await toca(`.vk-sn [data-r="${r}"]`); await avanza(p, espera) }
  await carta('si')
  await foto('carta-2', 300)
  await carta('no'); await carta('aveces'); await carta('si')
  await toca('[data-basta]')
  await foto('carta-otra', 900)
  await toca('[data-sigue]')
  await foto('carta-pesa', 900)
  await toca('[data-urge]', 0)
  await foto('carta-frecuencia', 1100)
  await toca('[data-frec="diario"]')
  await foto('diagnostico', 3200)
  // una pregunta a la vez: se contestan todas y entra la propuesta
  const contesta = async (v) => {
    for (let k = 0; k < 4 && (await p.locator('.vd-pregunta').count()); k++) await toca(`[data-m][data-v="${v}"]`, 0)
  }
  await toca('[data-m][data-v="0"]', 0)
  await foto('diagnostico-matiz', 1600)
  await contesta(1)
  await foto('diagnostico-resuelto', 2600)
  await foto('diagnostico-propuesta', 4000)
  await toca('[data-demo]')
  await foto('demo', 1600)
  await toca('[data-cerrar-demo="interesa"]')
  await foto('diagnostico-interesa', 1200)
  // con tiempo, «Ver otro de los que marcó»: pide otra opción hasta que sale «A la medida»
  await toca('[data-otro]')
  await avanza(p, 900)
  await contesta(1)
  await avanza(p, 6000) // la película del segundo
  for (let k = 0; k < 5 && (await p.locator('[data-voto="no"]').count()); k++) await toca('[data-voto="no"]')
  await foto('diagnostico-medida', 1200)
  for (let k = 0; k < 8 && !(await p.locator('.ve-ficha').count()); k++) {
    await sigue()
    await avanza(p, 900)
  }
  await foto('expediente', 3400)
  await sigue()
  // el siguiente paso, una pregunta a la vez: decide alguien más, el cuarto día, las 4, y con quién
  await foto('agenda', 2800)
  await toca('[data-decide="no"]'); await p.fill('[name="decisor"]', 'Don Ernesto')
  await toca('.vg-decisor [type="submit"]'); await foto('agenda-dia', 700)
  await toca('[data-dia]', 3); await foto('agenda-hora', 1500)
  await toca('[data-hora="16"]'); await avanza(p, 1500)
  await p.fill('[name="contacto"]', 'Rosa Elizondo'); await p.fill('[name="telefono"]', '341 123 4567')
  await foto('agenda-contacto', 500)
  await toca('[data-agendar]')
  await foto('agenda-lista', 1000)
  await sigue()
  await foto('cierre', 3400)
  await toca('[data-act="salir"]')
  await foto('debrief', 1200)
  await toca('[data-animo="abierto"]'); await toca('[data-guardar]')
  await foto('expediente-crm', 1200)
  await toca('[data-tab="construir"]')
  await foto('expediente-construir', 900)
  if (process.env.PROMPT) console.log(await p.locator('[data-prompt]').inputValue())

  const datos = await p.evaluate(() => ({
    prospectos: JSON.parse(localStorage.getItem('soma.db.prospectos') || '[]').length,
    visitas: JSON.parse(localStorage.getItem('soma.db.visitas') || '[]').map((v) => v.estado),
    hallazgos: JSON.parse(localStorage.getItem('soma.db.hallazgos') || '[]').filter((h) => !h.eliminado).map((h) => `${h.titulo} → ${h.elegida || (h.a_medida ? 'a medida' : h.estado)}`),
    citas: JSON.parse(localStorage.getItem('soma.db.citas') || '[]').length,
    cola: JSON.parse(localStorage.getItem('soma.cola') || '[]').length,
  }))
  console.log(JSON.stringify(datos, null, 1))
  console.log(errores.length ? errores.join('\n') : 'sin errores')
  await b.close()
})()
