// La página pública (web/index.html), como la usa la gente, en laptop y en teléfono: carga, entra, prueba un
// sistema del anillo, apaga y prende con la bola, baja hasta el final y pone el nombre de su negocio.
// Y otra vez quieta, sin 3D. No toca el servidor de verdad.
//   node scripts/pagina.cjs <puerto> [laptop|telefono|quieta] [carpeta-de-fotos]
// La entrada completa la ve el teléfono; la laptop llega como quien ya vino, que no la vuelve a ver.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const [puerto = '5180', ...mas] = process.argv.slice(2)
const cual = ['laptop', 'telefono', 'quieta'].includes(mas[0]) ? mas.shift() : ''
const fotos = mas[0]
if (fotos) fs.mkdirSync(fotos, { recursive: true })
const U = `http://localhost:${puerto}/web/`
let bien = 0
const fallas = []
const cierto = (x, t) => {
  if (x) bien++
  else fallas.push(t)
  console.log(`  ${x ? '✓' : '✗'} ${t}`)
}

async function abre(b, { nombre, ancho, alto, cel, quieta }) {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, isMobile: !!cel, hasTouch: !!cel, reducedMotion: quieta ? 'reduce' : 'no-preference' })
  await ctx.route('**/rest/v1/rpc/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }))
  const p = await ctx.newPage()
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => fallas.push(`${nombre}: ${e.message.slice(0, 200)}`))
  p.on('console', (m) => m.type() === 'error' && !/favicon|net::/.test(m.text()) && fallas.push(`${nombre}, consola: ${m.text().slice(0, 200)}`))
  p.foto = (n) => fotos && p.screenshot({ path: path.join(fotos, `${nombre}-${n}.jpg`), type: 'jpeg', quality: 85 })
  return p
}

/** Con el 3D andando. En una máquina sin tarjeta de video va lento: se espera a que pase, no a que pasen segundos. */
async function viva(b, t) {
  const p = await abre(b, t), n = t.nombre
  if (!t.cel) await p.addInitScript(() => sessionStorage.setItem('soma-intro', '1'))
  await p.goto(U)
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForSelector('.bola.avisa', { timeout: 45000 })
  cierto((await p.textContent('h1 .oculto')) === 'Ya hay sistema.' && (await p.isVisible('.portada-pie .boton')), `${n}: entra completa, con su botón de WhatsApp a la vista`)
  await p.foto('1-portada')
  // el apagador
  await p.click('.bola')
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.nohay')).display !== 'none')
  cierto(await p.isVisible('.portada-pie .boton'), `${n}: apagada dice «No hay sistema.» y el WhatsApp sigue ahí`)
  await p.click('.bola')
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.nohay')).display === 'none', null, { timeout: 40000 })
  // nada se sale de lado
  cierto(await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1 || getComputedStyle(document.body).overflowX === 'clip'), `${n}: no se mueve de lado`)
  // los sistemas, los trabajos y lo demás
  const ve = async (id, k = 0.5) => {
    await p.evaluate(([id, k]) => {
      const s = document.getElementById(id), a = s.getBoundingClientRect().top + scrollY
      scrollTo(0, a + (s.offsetHeight - innerHeight) * k)
    }, [id, k])
  }
  await ve('sistemas', 0.06)
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.paso')).visibility === 'visible')
  await p.click('.paso [data-probar="0"]')
  const f = await p.waitForSelector('dialog iframe')
  cierto(await (await f.contentFrame()).waitForSelector('#app *').then(() => true, () => false), `${n}: un sistema se prueba ahí mismo`)
  await p.foto('2-sistema')
  await p.click('dialog [data-cierra]')
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  await ve('trabajos', 0.12)
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.obra')).visibility === 'visible')
  await p.foto('3-trabajos')
  await ve('giros', 0.4)
  cierto((await p.evaluate(() => document.querySelectorAll('.muro [data-giro]').length)) > 14, `${n}: el muro trae los giros`)
  await ve('falta', 0.7)
  await p.waitForSelector('.falta input', { state: 'visible' })
  await p.fill('.falta input', 'Tacos El Güero')
  await p.click('.falta button[type="submit"]')
  await p.waitForFunction(() => +document.querySelector('.falta--ya').style.opacity > 0.9, null, { timeout: 45000 })
  await p.foto('4-el-suyo')
  await p.click('[data-abrir-suyo]')
  cierto(/b=Tacos/.test((await (await p.waitForSelector('dialog iframe')).getAttribute('src')) || ''), `${n}: con el nombre de su negocio se abre su sistema`)
  await p.click('dialog [data-cierra]')
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  await ve('contacto', 0.8)
  await p.dispatchEvent('#contacto [data-wa]', 'pointerdown')
  cierto(/wa\.me\/52\d{10}\?text=Soma/.test(await p.getAttribute('#contacto [data-wa]', 'href')), `${n}: el WhatsApp ya lleva el mensaje escrito`)
  await p.foto('5-contacto')
  await p.context().close()
}

/** Que las pantallas del anillo se vean, llegue lo que llegue primero: aquí el logo se tarda a propósito. */
async function anillo(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.addInitScript(() => sessionStorage.setItem('soma-intro', '1'))
  await p.route('**/logo.png', async (r) => (await new Promise((q) => setTimeout(q, 1500)), r.continue()))
  await p.goto(U)
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForTimeout(1500)
  const foto = (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')
  // cuántos puntos son de los colores vivos de las pantallas (naranja y amarillo), en la mitad de abajo
  const vivos = await p.evaluate(async (d) => {
    const im = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${d}`)).blob()), c = new OffscreenCanvas(im.width, im.height).getContext('2d')
    c.drawImage(im, 0, 0)
    const y = Math.round(im.height * 0.4), q = c.getImageData(0, y, im.width, im.height - y).data
    let si = 0
    for (let i = 0; i < q.length; i += 4) si += q[i] > 190 && q[i + 2] < 90 && q[i] - q[i + 2] > 120
    return si / (q.length / 4)
  }, foto)
  cierto(vivos > 0.02, `${n}: las pantallas del anillo se ven aunque el logo llegue tarde (${(vivos * 100).toFixed(1)} %)`)
  await p.foto('7-anillo')
  await p.context().close()
}

async function quieta(b, t) {
  const p = await abre(b, { ...t, quieta: true }), n = `${t.nombre} quieta`
  await p.goto(U)
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForSelector('.quieta .planeta')
  const alto = await p.evaluate(() => document.documentElement.scrollHeight / innerHeight)
  cierto(alto > 9 && alto < 26, `${n}: están todas las secciones, sin huecos`)
  await p.fill('.falta input', 'Barbería Don Beto')
  await p.click('.falta button[type="submit"]')
  cierto(/b=Barber/.test((await (await p.waitForSelector('dialog iframe')).getAttribute('src')) || ''), `${n}: también abre su sistema`)
  await p.foto('6-quieta')
  await p.context().close()
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const LAP = { nombre: 'laptop', ancho: 1100, alto: 690 }, CEL = { nombre: 'teléfono', ancho: 360, alto: 720, cel: true }
  const todas = { laptop: [[viva, LAP]], telefono: [[viva, CEL], [anillo, CEL]], quieta: [[quieta, LAP], [quieta, CEL]] }
  await Promise.all((cual ? todas[cual] : Object.values(todas).flat()).map(([f, t]) => f(b, t).catch((e) => cierto(false, `${t.nombre}: se detuvo, ${e.message.split('\n')[0]} ${(e.stack || '').split('\n').find((l) => l.includes('pagina.cjs')) || ''}`))))
  await b.close()
  console.log(`\n${bien} bien, ${fallas.length} con fallas${fallas.length ? `:\n${[...new Set(fallas)].map((f) => `  ✗ ${f}`).join('\n')}` : ''}`)
  process.exit(fallas.length ? 1 : 0)
})()
