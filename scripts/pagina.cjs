// La página pública (web/index.html), como la usa la gente, en laptop y en teléfono: carga, entra, prueba un
// sistema del anillo, apaga y prende con la bola, baja hasta el final y pone el nombre de su negocio.
// Y otra vez quieta, sin 3D. No toca el servidor de verdad.
//   node scripts/pagina.cjs <puerto> [laptop|telefono|quieta|scroll] [carpeta-de-fotos]
// La entrada completa la ve el teléfono; la laptop llega como quien ya vino, que no la vuelve a ver.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const [puerto = '5180', ...mas] = process.argv.slice(2)
const cual = ['laptop', 'telefono', 'quieta', 'scroll'].includes(mas[0]) ? mas.shift() : ''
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
  p.setDefaultTimeout(45000)
  p.errores = [] // los de esta página: varias pruebas corren a la vez
  p.on('pageerror', (e) => (p.errores.push(e.message), fallas.push(`${nombre}: ${e.message.slice(0, 200)}`)))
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
  cierto((await p.evaluate(() => document.scrollingElement.scrollWidth)) <= t.ancho + 1, `${n}: no se mueve de lado`)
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
  // ¿y después?: el 3, el 2 y el 1 se prenden con lo que dice cada uno
  await ve('luego', 0.99)
  await p.waitForFunction((n) => [...document.querySelectorAll('.cuenta li')].filter((e) => getComputedStyle(e).visibility === 'visible').length === n, t.cel ? 1 : 3, { timeout: 45000 })
  cierto(/Se instala/.test(await p.textContent('.cuenta li:nth-child(3)')) && (await p.isVisible('.cuenta li:nth-child(3) p')), `${n}: los números se prenden hasta el 1`)
  await p.foto('5-luego')
  // cómo se paga: los recibos y la llave caen en el papel
  await ve('pago', 0.6)
  const caidos = await p.waitForFunction(() => [...document.querySelectorAll('.modo img')].every((e) => e.complete && e.naturalWidth > 900 && getComputedStyle(e).opacity === '1'), null, { timeout: 45000 }).then(() => true, () => false)
  cierto(caidos, `${n}: los recibos y la llave caen en su lugar`)
  await p.foto('5-pago')
  await ve('contacto', 0.8)
  await p.dispatchEvent('#contacto [data-wa]', 'pointerdown')
  cierto(/wa\.me\/52\d{10}\?text=Soma/.test(await p.getAttribute('#contacto [data-wa]', 'href')), `${n}: el WhatsApp ya lleva el mensaje escrito`)
  await p.foto('6-contacto')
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

/** Se llegue como se llegue a un punto (de un brinco, bajando o subiendo), se lee lo mismo y lo demás ya se fue. */
async function caminos(b, t) {
  const p = await abre(b, { ...t, ancho: Math.round(t.ancho * 0.5), alto: Math.round(t.alto * 0.5) }), n = t.nombre
  await p.goto(`${U}?cuadros`)
  await p.waitForFunction(() => document.title === 'listo', null, { timeout: 45000 })
  const asoma = await p.evaluate(() => [...document.querySelectorAll('.penas > span, .dice, .queja, .paso .sube, .obra .sube, .falta, .cuenta li, #luego h2, #contacto h2')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30)))
  cierto(!asoma.length, `${n}: recién abierta, nada de lo que sigue se asoma${asoma.length ? `: ${asoma.join(' | ')}` : ''}`)
  const mal = await p.evaluate(([ancho, cel]) => {
    const { s } = window.G, v = innerHeight, fin = document.documentElement.scrollHeight - v, mal = []
    /** Todo lo que se está leyendo, con su lugar. */
    const lee = () => [...document.querySelectorAll('main h1 > span, .lema, .penas > span, .dice, .queja, .paso p, .obra .pie-obra p, .falta h2, .cuenta p, #luego h2, #contacto h2, .nombre-obra')]
      .filter((e) => {
        const r = e.getBoundingClientRect()
        if (r.bottom < 4 || r.top > v - 4 || getComputedStyle(e).visibility !== 'visible') return false
        for (let q = e; q && q !== document.body; q = q.parentElement) if (+getComputedStyle(q).opacity < 0.3) return false
        return true
      })
      .map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40))
      .join(' | ')
    const largo = (s.sistemas.b - s.sistemas.a) / 5, obra = (s.trabajos.b - s.trabajos.a) / window.E.obras.length
    // el primero, con la página recién abierta: ahí se asomaban textos que todavía no tocaban
    const puntos = [s.portada.b + v * 0.4, 0, s.portada.b * 0.5, s.que.a + v * 0.2, s.que.a + v * 0.9, s.que.b, s.sistemas.a + largo * 0.3, s.sistemas.a + largo * 1.3, s.sistemas.a + largo * 4.4, s.trabajos.a + obra * 0.45, s.trabajos.a + obra * 3.45, s.giros.a, s.giros.b, s.luego.a + v * 0.1, s.luego.b, s.pago.a + v * 0.12, s.pago.a + v * 0.5, s.contacto.b, fin]
    const van = cel ? [0, s.que.a + v * 0.2, s.que.a + v * 0.9, s.sistemas.a + largo * 0.3, s.trabajos.a + obra * 0.45, s.giros.b, s.luego.b, s.pago.a + v * 0.5, s.contacto.b, fin] : []
    // lo que debe decir cada lugar se anota antes que nada: si la página ya trae algo pegado, la respuesta saldría mal también
    const debe = new Map([...puntos, ...van].map((y) => (window.pon(30, y), [y, [lee(), document.body.className]])))
    for (const y of puntos) {
      const [brinco, clases] = debe.get(y)
      for (const [como, de] of [['bajando', Math.max(0, y - v * 1.1)], ['subiendo', Math.min(fin, y + v * 1.1)]]) {
        window.pon(30, de)
        for (let i = 1; i <= 9; i++) {
          window.paso(1 / 20, de + ((y - de) * i) / 9)
          // si algo se sale de lado aunque sea un cuadro, un teléfono agranda la página entera y ya no la regresa
          if (innerWidth > ancho || document.documentElement.scrollWidth > ancho) return [`en ${(y / v).toFixed(2)}, ${como}, la página se hace más ancha: ${Math.max(innerWidth, document.documentElement.scrollWidth)} en vez de ${ancho}`]
        }
        for (let i = 0; i < 7; i++) window.paso(0.3, y)
        const asi = lee()
        if (asi !== brinco) mal.push(`${(y / v).toFixed(2)} ${como}: «${asi}» en vez de «${brinco}»`)
        // y la barra de arriba: del color que toca, y con lo que pasa por debajo desvanecido
        if (document.body.className !== clases) mal.push(`${(y / v).toFixed(2)} ${como}: arriba quedó «${document.body.className}» en vez de «${clases}»`)
      }
    }
    // y se baja despacio hasta un lugar y de ahí un brinco a cualquier otro: tocar arriba en un iPhone, el menú, la barra de al lado
    const asienta = (y, n) => { for (let i = 0; i < n; i++) window.paso(0.3, y) }
    van.forEach((de, i) => van.forEach((a, j) => {
      if (i === j) return
      const antes = Math.max(0, de - v * 1.1)
      window.pon(30, antes)
      for (let q = 1; q <= 6; q++) window.paso(1 / 20, antes + ((de - antes) * q) / 6)
      asienta(de, 2)
      window.paso(1 / 30, a)
      asienta(a, 5)
      const asi = lee(), era = debe.get(a)[0]
      if (asi !== era) mal.push(`de ${(de / v).toFixed(2)} a ${(a / v).toFixed(2)} de un brinco: «${asi}» en vez de «${era}»`)
    }))
    return mal
  }, [Math.round(t.ancho * 0.5), !!t.cel])
  cierto(!mal.length, `${n}: se llegue como se llegue, se lee lo mismo${mal.length ? `:\n      ${mal.join('\n      ')}` : ''}`)
  await p.context().close()
}

/** Girar el teléfono a media página: cambian las fotos y la composición, y nada truena. */
async function gira(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.goto(`${U}?cuadros`)
  await p.waitForFunction(() => document.title === 'listo', null, { timeout: 45000 })
  const recorre = () => p.evaluate(() => {
    const { s } = window.G, mal = []
    for (const id of ['portada', 'que', 'sistemas', 'trabajos', 'giros', 'luego', 'pago', 'contacto', 'pie']) window.pon(30, s[id].a + 4), window.pon(30, (s[id].a + s[id].b) / 2)
    window.pon(30, s.trabajos.a + 0.4 * ((s.trabajos.b - s.trabajos.a) / 4))
    if (!window.E.obras.some((o) => o.cel.alfa > 0)) mal.push('no se ve ningún trabajo')
    if (document.documentElement.scrollWidth > innerWidth + 1 && getComputedStyle(document.body).overflowX !== 'clip') mal.push('se mueve de lado')
    return mal
  })
  const mal = await recorre()
  for (const [w, h] of [[t.alto, t.ancho], [t.ancho, t.alto]]) {
    await p.setViewportSize({ width: w, height: h })
    await p.waitForFunction((k) => window.sistemas.every((s) => s.lugares[k].foto), w > h ? 'ancha' : 'alta', { timeout: 40000 })
    mal.push(...(await recorre()))
  }
  mal.push(...p.errores)
  cierto(!mal.length, `${n}: aguanta que lo giren${mal.length ? `: ${mal.join(', ')}` : ''}`)
  await p.context().close()
}

/** Irse a WhatsApp y volver: si el teléfono le quitó la memoria de video, la página regresa a donde iba. */
async function vuelve(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.addInitScript(() => sessionStorage.setItem('soma-intro', '1'))
  await p.goto(U)
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForFunction(() => document.body.classList.contains('viva'))
  await p.evaluate(() => scrollTo(0, document.querySelector('#luego').offsetTop + innerHeight * 0.3))
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.cuenta li')).visibility === 'visible', null, { timeout: 45000 })
  const y = await p.evaluate(() => scrollY)
  await Promise.all([p.waitForEvent('load'), p.evaluate(() => document.querySelector('#cielo').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())])
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.cuenta li')).visibility === 'visible', null, { timeout: 45000 })
  cierto(Math.abs((await p.evaluate(() => scrollY)) - y) < 3, `${n}: si pierde la memoria de video, vuelve a donde iba`)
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
  const vistas = [], cortadas = []
  for (let k = 0; k < 420 && !(await p.$('.di--ticket')); k++) {
    const q = await p.evaluate(() => document.querySelector('.di-q:not(.va)')?.innerText.split('\n').slice(0, 2).join(' '))
    if (!q || vistas.at(-1) === q || /Mandando/.test(q)) {
      await p.waitForTimeout(60)
      continue
    }
    vistas.push(q)
    // completa y con sus botones: las listas largas se recorren solas, lo demás no debe pedir que se baje
    if (await p.$('.di.larga')) cortadas.push(q)
    await p.evaluate((k) => {
      const e = document.querySelector('.di-q'), f = e.querySelector('form'), ops = [...e.querySelectorAll('.op')], s = e.querySelector('[data-sigue]')
      if (f?.tel) (f.tel.value = '3411234567'), f.requestSubmit()
      else if (ops.length) ops[k % 3 % ops.length].click(), s?.click()
      else s?.click() // si ya se está mandando, no hay nada que picar
    }, vistas.length)
  }
  if (await p.$('.di--ticket.larga')) cortadas.push('el expediente')
  cierto(!!(await p.$('.di--ticket')), `${n}: el diagnóstico llega hasta su expediente (${vistas.length} preguntas)`)
  cierto(new Set(vistas).size === vistas.length, `${n}: ninguna pregunta sale dos veces`)
  cierto(!cortadas.length, `${n}: cada pregunta cabe completa${cortadas.length ? `, menos ${cortadas.join(' | ')}` : ''}`)
  await p.foto('8-diagnostico')
  await p.context().close()
}

async function quieta(b, t) {
  const p = await abre(b, { ...t, quieta: true }), n = `${t.nombre} quieta`
  await p.goto(U)
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForSelector('.quieta .planeta')
  const mal = await p.evaluate((ancho) => {
    const mal = [...document.querySelectorAll('main > .escena')].filter((s) => Math.abs(s.offsetHeight - s.querySelector('.fijo').offsetHeight) > 4).map((s) => `${s.id} mide ${s.offsetHeight} y lo de adentro ${s.querySelector('.fijo').offsetHeight}`)
    if (document.querySelectorAll('main > section').length < 9) mal.push('faltan secciones')
    // contra el ancho del aparato: si algo se sale, un teléfono agranda la página entera y `innerWidth` crece con ella
    if (document.documentElement.scrollWidth > ancho + 1) mal.push(`se sale de lado ${document.documentElement.scrollWidth - ancho} px`)
    return mal
  }, t.ancho)
  cierto(!mal.length, `${n}: están todas las secciones, sin huecos${mal.length ? `: ${mal.join(' · ')}` : ''}`)
  await p.fill('.falta input', 'Barbería Don Beto')
  await p.click('.falta button[type="submit"]')
  await p.click('[data-abrir-suyo]')
  cierto(/b=Barber/.test((await (await p.waitForSelector('dialog iframe')).getAttribute('src')) || ''), `${n}: también abre su sistema`)
  await p.foto('9-quieta')
  await p.context().close()
}

/** Un teléfono con las barras del navegador a la vista enseña menos alto que el lienzo: aun así, nada se encima con lo que se lee. */
async function cabe(b, t) {
  for (const [w, v, h] of [[390, 664, 745], [360, 640, 640], [412, 780, 836], [320, 568, 568]]) {
    const p = await abre(b, { ...t, ancho: w, alto: v })
    await p.addInitScript((h) => new MutationObserver((_, o) => {
      if (!document.head) return
      o.disconnect()
      document.head.append(Object.assign(document.createElement('style'), { textContent: `#cielo,#ticket{height:${h}px!important}` }))
    }).observe(document, { childList: true, subtree: true }), h)
    await p.goto(`${U}?cuadros`)
    await p.waitForFunction(() => document.title === 'listo')
    const mal = await p.evaluate(() => {
      const { E, G, sistemas } = window, { s } = G, d = E.d, mal = [], R = (e) => e.getBoundingClientRect(), $$ = (q) => [...document.querySelectorAll(q)]
      const ve = (y) => (window.pon(20, y), window.pon(20, y))
      const celulares = () => E.ven.filter((c) => c.alfa > 0.5 && c.caja && c.caja[2] > 6 && c.caja[0] < E.W - 6).map((c) => c.caja.map((q) => q / d))
      const queda = (que, abajo, texto) => abajo > texto + 3 && mal.push(`${que}: se encima ${Math.round(abajo - texto)} px`)
      const libre = G.libre
      // el anillo da vueltas: en ninguna debe tapar lo que se lee
      for (const g of [0, 0.09, 0.18, 0.27, 0.36, 0.45]) {
        G.libre = libre + g
        ve(0)
        queda('la portada', Math.max(...celulares().map((c) => c[3])), R($$('.portada-pie')[0]).top)
      }
      G.libre = libre
      sistemas.forEach((q, i) => {
        ve(s.sistemas.a + ((s.sistemas.b - s.sistemas.a) * (i + 0.45)) / sistemas.length)
        queda(q.lugar, (E.lugar.oy + Math.max(...q.lugares.alta.esq.map((e) => e[1])) * E.lugar.s) / d, R($$('.paso .tx')[i]).top)
      })
      E.obras.forEach((q, i) => {
        ve(s.trabajos.a + ((s.trabajos.b - s.trabajos.a) * (i + 0.45)) / E.obras.length)
        queda($$('.nombre-obra')[i].textContent, q.cel.caja[3] / d, R($$('.pie-obra')[i]).top)
      })
      ve(s.contacto.b - innerHeight * 0.06)
      const c = celulares()
      queda('el cierre, abajo', Math.max(...c.map((q) => q[3])), R($$('.fin')[0]).top)
      queda('el cierre, arriba', R($$('#contacto h2')[0]).bottom, Math.min(...c.map((q) => q[1])))
      return mal
    })
    cierto(!mal.length, `teléfono de ${w}×${v} con la barra del navegador: nada se encima${mal.length ? `:\n      ${mal.join('\n      ')}` : ''}`)
    await p.context().close()
  }
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const LAP = { nombre: 'laptop', ancho: 1100, alto: 690 }, CEL = { nombre: 'teléfono', ancho: 360, alto: 720, cel: true }
  const todas = { laptop: [[viva, LAP], [caminos, LAP]], telefono: [[viva, CEL], [anillo, CEL], [vuelve, CEL]], quieta: [[quieta, LAP], [quieta, CEL], [diagnostico, CEL], [diagnostico, { ...CEL, nombre: 'iPhone con sus barras', alto: 664 }], [diagnostico, { ...CEL, nombre: 'teléfono chico', ancho: 360, alto: 640 }], [titulo, LAP]], scroll: [[caminos, CEL], [cabe, CEL], [gira, CEL], [gira, LAP]] }
  // de dos en dos: sin tarjeta de video cada página pinta con el procesador, y todas a la vez se ahogan
  const cola = cual ? [...todas[cual]] : Object.values(todas).flat()
  await Promise.all([0, 1].map(async () => {
    for (let q; (q = cola.shift()); ) {
      const [f, t] = q
      await f(b, t).catch((e) => cierto(false, `${t.nombre}: se detuvo, ${e.message.split('\n')[0]} ${(e.stack || '').split('\n').find((l) => l.includes('pagina.cjs')) || ''}`))
    }
  }))
  await b.close()
  console.log(`\n${bien} bien, ${fallas.length} con fallas${fallas.length ? `:\n${[...new Set(fallas)].map((f) => `  ✗ ${f}`).join('\n')}` : ''}`)
  process.exit(fallas.length ? 1 : 0)
})()
