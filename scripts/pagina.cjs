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

/** Espera a que algo acabe de llegar a su lugar: si se le pica mientras viene subiendo, Playwright mueve la página para alcanzarlo. */
const quieto = (p, cual) =>
  p.waitForFunction((cual) => {
    const r = document.querySelector(cual).getBoundingClientRect(), y = `${cual}|${r.top}`, ya = window.antesY === y && r.bottom <= innerHeight && r.top > 0
    window.antesY = y
    return ya
  }, cual, { polling: 400, timeout: 45000 })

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
  await quieto(p, '.paso [data-probar="0"]')
  await p.click('.paso [data-probar="0"]')
  const f = await p.waitForSelector('dialog iframe')
  cierto(await (await f.contentFrame()).waitForSelector('#app *').then(() => true, () => false), `${n}: un sistema se prueba ahí mismo`)
  await p.foto('2-sistema')
  await p.click('dialog [data-cierra]')
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  if (!t.cel) {
    const dice = +(await p.textContent('[data-pared]')).match(/\d+/)[0]
    await p.evaluate(() => document.querySelector('[data-pared]').click())
    await p.waitForSelector('.pared button')
    cierto((await p.evaluate(() => document.querySelectorAll('.pared button').length)) === dice, `${n}: «Ver los ${dice} sistemas» enseña esos ${dice}`)
    await p.click('dialog [data-cierra]')
    await p.waitForFunction(() => !document.querySelector('dialog').open)
  }
  await ve('trabajos', 0.12)
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.obra')).visibility === 'visible')
  await p.foto('3-trabajos')
  // el ticket: arranca siendo un muro amarillo y al bajar resulta que es papel; el nombre se imprime y se corta
  await ve('giros', 0)
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#ticket')).visibility === 'visible')
  const amarillo = () => p.evaluate(() => {
    const c = document.querySelector('#ticket'), q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    let si = 0
    for (let i = 0; i < q.length; i += 40) si += q[i] > 225 && q[i + 1] > 160 && q[i + 2] < 90
    return si / (q.length / 40)
  })
  const pegado = await amarillo()
  await p.foto('4-letras')
  await ve('giros', 0.98)
  await p.waitForSelector('.falta input', { state: 'visible' })
  cierto(pegado > 0.4 && (await amarillo()) < 0.2, `${n}: el muro amarillo resulta ser un ticket`)
  cierto((await p.evaluate(() => document.querySelectorAll('.giros [data-giro]').length)) > 14, `${n}: con teclado también se llega a los giros`)
  await p.fill('.falta input', 'Tacos El Güero')
  await quieto(p, 'form.falta .boton')
  await p.click('.falta button[type="submit"]')
  await p.waitForSelector('.falta--ya [data-abrir-suyo]', { state: 'visible', timeout: 45000 })
  await quieto(p, '[data-abrir-suyo]')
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

/** La palabra gigante se va con la portada, caiga donde caiga el último cuadro. */
async function titulo(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.goto(`${U}?cuadros`)
  await p.waitForFunction(() => document.title === 'listo', null, { timeout: 45000 })
  const quedo = await p.evaluate(() => {
    const v = innerHeight, de = 0.1 * v, a = window.G.s.portada.b + 0.36 * v, mal = []
    for (let k = 0.33; k < 0.345; k += 0.0002) {
      window.pon(30, 0)
      window.paso(1 / 60, de + (a - de) * k)
      window.paso(1 / 60, 4 * v)
      if (getComputedStyle(document.querySelector('#titulo')).visibility !== 'hidden') mal.push(k.toFixed(4))
    }
    return mal
  })
  cierto(!quedo.length, `${n}: «sistema.» se va al bajar${quedo.length ? `, menos en ${quedo.join(', ')}` : ''}`)
  await p.context().close()
}

/** El diagnóstico completo: sigue al nombre del ticket, no repite preguntas y acaba con su expediente. */
async function diagnostico(b, t) {
  const p = await abre(b, { ...t, quieta: true }), n = t.nombre
  await p.route('**/rest/v1/rpc/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }))
  await p.goto(U)
  await p.waitForSelector('.quieta .planeta')
  await p.fill('.falta input', 'Tacos El Güero')
  await p.click('.falta button[type="submit"]')
  await p.click('.falta--ya [data-diagnostico]')
  await p.waitForSelector('.di-q--giro')
  cierto(true, `${n}: el diagnóstico arranca con el nombre que ya se puso`)
  await p.click('.op[data-v="taqueria"]')
  const vistas = []
  for (let k = 0; k < 420 && !(await p.$('.di--ticket')); k++) {
    const q = await p.evaluate(() => document.querySelector('.di-q:not(.va)')?.innerText.split('\n').slice(0, 2).join(' '))
    if (!q || vistas.at(-1) === q || /Mandando/.test(q)) {
      await p.waitForTimeout(60)
      continue
    }
    vistas.push(q)
    await p.evaluate((k) => {
      const e = document.querySelector('.di-q'), f = e.querySelector('form'), ops = [...e.querySelectorAll('.op')], s = e.querySelector('[data-sigue]')
      if (f?.tel) (f.tel.value = '3411234567'), f.requestSubmit()
      else if (ops.length) ops[k % 3 % ops.length].click(), s?.click()
      else s?.click() // si ya se está mandando, no hay nada que picar
    }, vistas.length)
  }
  cierto(!!(await p.$('.di--ticket')), `${n}: el diagnóstico llega hasta su expediente (${vistas.length} preguntas)`)
  cierto(new Set(vistas).size === vistas.length, `${n}: ninguna pregunta sale dos veces`)
  await p.foto('8-diagnostico')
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
  await p.click('[data-abrir-suyo]')
  cierto(/b=Barber/.test((await (await p.waitForSelector('dialog iframe')).getAttribute('src')) || ''), `${n}: también abre su sistema`)
  await p.foto('6-quieta')
  await p.context().close()
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const LAP = { nombre: 'laptop', ancho: 1100, alto: 690 }, CEL = { nombre: 'teléfono', ancho: 360, alto: 720, cel: true }
  const todas = { laptop: [[viva, LAP]], telefono: [[viva, CEL], [anillo, CEL]], quieta: [[quieta, LAP], [quieta, CEL], [diagnostico, CEL], [titulo, LAP]] }
  await Promise.all((cual ? todas[cual] : Object.values(todas).flat()).map(([f, t]) => f(b, t).catch((e) => cierto(false, `${t.nombre}: se detuvo, ${e.message.split('\n')[0]} ${(e.stack || '').split('\n').find((l) => l.includes('pagina.cjs')) || ''}`))))
  await b.close()
  console.log(`\n${bien} bien, ${fallas.length} con fallas${fallas.length ? `:\n${[...new Set(fallas)].map((f) => `  ✗ ${f}`).join('\n')}` : ''}`)
  process.exit(fallas.length ? 1 : 0)
})()
