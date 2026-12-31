// La página pública (web/index.html), como la usa la gente, en laptop y en teléfono: carga, entra, prueba un
// sistema del anillo, apaga y prende con la bola, baja hasta el final y pone el nombre de su negocio.
// Y otra vez quieta, sin 3D. No toca el servidor de verdad.
//   node scripts/pagina.cjs <puerto> [laptop|telefono|quieta|scroll|compu|senal|recado|cuadros] [carpeta-de-fotos]
// La entrada completa la ve el teléfono; la laptop llega como quien ya vino, que no la vuelve a ver.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const [puerto = '5180', ...mas] = process.argv.slice(2)
const cual = ['laptop', 'telefono', 'quieta', 'scroll', 'compu', 'senal', 'recado', 'cuadros'].includes(mas[0]) ? mas.shift() : ''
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

/** Espera a que la página se quede en su parada, y dice en cuál. */
const seDetuvo = async (p) => {
  for (let antes = -1, veces = 0, i = 0; veces < 6 && i < 120; i++) {
    const a = await p.evaluate(() => scrollY)
    veces = Math.abs(a - antes) < 0.6 ? veces + 1 : 0
    antes = a
    await p.waitForTimeout(160)
  }
  return p.evaluate(() => scrollY)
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
  cierto((await p.evaluate(() => document.scrollingElement.scrollWidth)) <= t.ancho + 1, `${n}: no se mueve de lado`)
  // los sistemas, los trabajos y lo demás
  const ve = async (id, k = 0.5) => {
    await p.evaluate(([id, k]) => {
      const s = document.getElementById(id), a = s.getBoundingClientRect().top + scrollY
      scrollTo(0, a + (s.offsetHeight - innerHeight) * k)
    }, [id, k])
  }
  await ve('sistemas', 0)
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
  await p.waitForSelector('.falta--ya .boton[data-diagnostico]', { state: 'visible', timeout: 45000 })
  await quieto(p, '.falta--ya .boton[data-diagnostico]')
  await p.foto('4-el-suyo')
  await p.click('.falta--ya .boton[data-diagnostico]')
  await p.waitForSelector('.di-q--pasa')
  cierto(/taquerías/.test(await p.textContent('.di-q--pasa > p')), `${n}: con el nombre del negocio, el diagnóstico ya sabe de qué es y arranca en qué pasa`)
  await p.click('dialog [data-cierra]')
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  // cómo se hace: el 1, el 2 y el 3 se prenden con lo que pasa en cada paso
  await ve('luego', 0.99)
  await p.waitForFunction(() => [...document.querySelectorAll('.cuenta li')].filter((e) => getComputedStyle(e).visibility === 'visible').length === 3, null, { timeout: 45000 })
  cierto(/instalado/.test(await p.textContent('.cuenta li:nth-child(3)')) && (await p.isVisible('.cuenta li:nth-child(3) p')), `${n}: los tres pasos se prenden, del 1 al 3`)
  await p.foto('5-luego')
  // los trabajos: en la página nada más está la vitrina; el portafolio es opcional, con su propia dirección
  await ve('hechos', 0)
  await quieto(p, '.hechos-pie .boton')
  await p.waitForFunction(() => [...document.querySelectorAll('.vitrina button:not([hidden])')].every((e) => +getComputedStyle(e).getPropertyValue('--v') > 0.9), null, { timeout: 45000 })
  cierto((await p.evaluate(() => document.querySelectorAll('.vitrina button:not([hidden])').length)) === 4, `${n}: la vitrina enseña los cuatro trabajos`)
  await p.foto('3-vitrina')
  await p.click('.vitrina button:nth-of-type(2)')
  await p.waitForFunction(() => document.documentElement.classList.contains('en-obras') && getComputedStyle(document.querySelectorAll('.obra')[1]).visibility === 'visible', null, { timeout: 45000 })
  cierto(p.url().endsWith('#trabajos') && /skullcat/.test(await p.getAttribute('.obra:nth-child(2) .pie-obra a', 'href')), `${n}: al tocar un hueco se entra a ese trabajo, con el enlace a su página`)
  await p.foto('3-trabajos')
  await p.evaluate(() => scrollTo(0, 1e6))
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.obra--todas ul')).visibility === 'visible' && +getComputedStyle(document.querySelector('.obra--todas ul')).opacity > 0.9, null, { timeout: 45000 })
  const enlaces = await p.evaluate(() => [...document.querySelectorAll('.obra--todas li a')].map((a) => a.href))
  cierto(enlaces.length === 4 && enlaces.every((e) => /^https:/.test(e)), `${n}: al final del portafolio está el enlace de cada página`)
  await p.foto('3-todos')
  await p.goBack()
  await p.waitForFunction(() => !document.documentElement.classList.contains('en-obras'), null, { timeout: 45000 })
  await p.waitForFunction(() => Math.abs(document.querySelector('#hechos').getBoundingClientRect().top) < 40, null, { timeout: 45000 })
  cierto(!p.url().includes('#'), `${n}: con el botón de atrás se regresa a donde iba`)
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
  await p.route('**/logo.webp', async (r) => (await new Promise((q) => setTimeout(q, 1500)), r.continue()))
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

/** Se llegue como se llegue a una parada (de un brinco, bajando o subiendo), se lee lo mismo y lo demás ya se fue. */
async function caminos(b, t) {
  const p = await abre(b, { ...t, ancho: Math.round(t.ancho * 0.5), alto: Math.round(t.alto * 0.5) }), n = t.nombre
  await p.goto(`${U}?cuadros`)
  await p.waitForFunction(() => document.title === 'listo', null, { timeout: 45000 })
  const asoma = await p.evaluate(() => [...document.querySelectorAll('.vueltas span, .cabeza span, .dice, .queja, .paso .sube, .obra .sube, .falta, .cuenta li, #luego h2, #hechos h2, .hechos-pie, #contacto h2, .fin-d p')].filter((e) => getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > 0).map((e) => e.className || e.textContent.slice(0, 20)))
  cierto(!asoma.length, `${n}: recién abierta, nada de lo que sigue se asoma${asoma.length ? `: ${asoma.join(' | ')}` : ''}`)
  const mal = await p.evaluate(([ancho]) => {
    const v = innerHeight, mal = [], fin = document.documentElement.scrollHeight - v
    /** Todo lo que se está leyendo, con su lugar. */
    const lee = () => [...document.querySelectorAll('main h1 > span, .lema, .vueltas span, .dice, .queja, .paso p, .falta h2, .cuenta p, #luego h2, #hechos h2, .vitrina span, #pago h2, #otra h2, #contacto h2, #pie .liga')]
      .filter((e) => {
        const r = e.getBoundingClientRect()
        if (r.bottom < 4 || r.top > v - 4 || getComputedStyle(e).visibility !== 'visible') return false
        for (let q = e; q && q !== document.body; q = q.parentElement) if (+getComputedStyle(q).opacity < 0.3) return false
        return true
      })
      .map((e) => (e.closest('.vueltas') ? '·' : (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40)))
      .filter((q, i, l) => q !== '·' || l.indexOf('·') === i)
      .join(' | ')
    const P = window.G.paradas()
    if (P.length < 16 || P.at(-1) > fin + 2) mal.push(`las paradas no cuadran: ${P.length}, la última en ${P.at(-1)} de ${fin}`)
    // lo que debe decir cada lugar se anota antes que nada: si la página ya trae algo pegado, la respuesta saldría mal también
    const clase = () => [...document.body.classList].sort().join(' ')
    const debe = P.map((y) => (window.pon(30, y), [lee(), clase()]))
    // la libreta y el final no llevan letrero: ahí se mira
    if (debe.filter(([q]) => !q).length > 2) mal.push(`hay paradas sin nada que leer: ${debe.map(([q], i) => (q ? '' : i)).filter((q) => q !== '').join(', ')}`)
    const asienta = (y, n) => { for (let i = 0; i < n; i++) window.paso(0.3, y) }
    P.forEach((y, k) => {
      const [brinco, clases] = debe[k]
      for (const [como, de] of [['bajando', P[k - 1]], ['subiendo', P[k + 1]]]) {
        if (de === undefined) continue
        window.pon(30, de)
        for (let i = 1; i <= 9; i++) {
          window.paso(1 / 20, de + ((y - de) * i) / 9)
          // si algo se sale de lado aunque sea un cuadro, un teléfono agranda la página entera y ya no la regresa
          if (innerWidth > ancho || document.documentElement.scrollWidth > ancho) return mal.push(`parada ${k}, ${como}: la página se hace más ancha, ${Math.max(innerWidth, document.documentElement.scrollWidth)} en vez de ${ancho}`)
        }
        asienta(y, 9)
        const asi = lee()
        if (asi !== brinco) mal.push(`parada ${k} ${como}: «${asi}» en vez de «${brinco}»`)
        // y la barra de arriba: del color que toca, y con lo que pasa por debajo desvanecido
        if (clase() !== clases) mal.push(`parada ${k} ${como}: arriba quedó «${clase()}» en vez de «${clases}»`)
      }
    })
    // y de una parada, un brinco a cualquier otra: tocar arriba en un iPhone, el menú, la barra de al lado
    const van = P.filter((_, i) => i % 2 === 0)
    van.forEach((de) => van.forEach((a) => {
      if (a === de) return
      window.pon(30, de)
      window.paso(1 / 30, a)
      asienta(a, 9)
      const asi = lee(), era = debe[P.indexOf(a)][0]
      if (asi !== era) mal.push(`de la parada ${P.indexOf(de)} a la ${P.indexOf(a)} de un brinco: «${asi}» en vez de «${era}»`)
    }))
    return mal
  }, [Math.round(t.ancho * 0.5)])
  cierto(!mal.length, `${n}: se llegue como se llegue, se lee lo mismo${mal.length ? `:\n      ${mal.slice(0, 12).join('\n      ')}` : ''}`)
  await p.context().close()
}

/** Un dedazo, una parada: ni regresa solo, ni se brinca dos, ni abre lo que quedó debajo del dedo. */
async function iman(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.addInitScript(() => sessionStorage.setItem('soma-intro', '1'))
  await p.goto(U)
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForFunction(() => document.documentElement.classList.contains('con-rueda') && window.L.paradas?.length > 12)
  const P = await p.evaluate(() => window.L.paradas), cdp = await p.context().newCDPSession(p), mal = [], x = Math.round(t.ancho / 2)
  const quieta = async () => {
    for (let antes = -1, veces = 0, i = 0; veces < 4 && i < 80; i++) {
      const a = await p.evaluate(() => scrollY)
      veces = Math.abs(a - antes) < 0.6 ? veces + 1 : 0
      antes = a
      await p.waitForTimeout(140)
    }
    return p.evaluate(() => scrollY)
  }
  const toca = (type, a) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: a === undefined ? [] : [{ x, y: Math.round(a) }] })
  // un dedo de verdad: se apoya, se arrastra y se suelta. `espera`: se queda quieto antes de soltar
  const dedo = async (k, pasos = 8, espera = 0) => {
    const de = t.alto * (k > 0 ? 0.78 : 0.3)
    await toca('touchStart', de)
    for (let q = 1; q <= pasos; q++) (await toca('touchMove', de - (t.alto * k * q) / pasos)), await p.waitForTimeout(16)
    for (let q = 0; q < espera; q++) (await toca('touchMove', de - t.alto * k)), await p.waitForTimeout(16)
    await toca('touchEnd')
  }
  const rueda = async (k) => (await p.mouse.move(x, Math.round(t.alto * 0.5)), await p.mouse.wheel(0, t.alto * k))
  // [qué, cómo, cuántas paradas]
  const van = t.cel
    ? [['uno corto', () => dedo(0.16, 5), 1], ['uno largo', () => dedo(0.6), 1], ['uno que se arrepiente', () => dedo(0.05, 6, 9), 0], ['uno lento', () => dedo(0.3, 12, 9), 1], ['dos seguidos', async () => (await dedo(0.2, 5), await p.waitForTimeout(90), await dedo(0.2, 5)), 2], ['uno para atrás', () => dedo(-0.25, 5), -1], ['uno más', () => dedo(0.4), 1]]
    : [['un paso de rueda', () => rueda(0.14), 1], ['uno grande', () => rueda(0.7), 1], ['uno para atrás', () => rueda(-0.14), -1], ['una flecha', () => p.keyboard.press('ArrowDown'), 1], ['la barra espaciadora', () => p.keyboard.press('Space'), 1], ['la barra de al lado', () => p.evaluate((y) => scrollTo(0, y), P[7] + 60), null]]
  let en = 0
  for (const [que, hace, cuantas] of van) {
    await hace()
    await p.waitForTimeout(t.cel ? 60 : 300)
    const a = await quieta(), k = P.findIndex((q) => Math.abs(q - a) < 3)
    if (k < 0) mal.push(`${que}: quedó en ${Math.round(a)}, que no es parada`)
    else if (cuantas !== null && k !== en + cuantas) mal.push(`${que}: de la ${en} a la ${k}`)
    if (await p.evaluate(() => !!document.querySelector('dialog[open]'))) mal.push(`${que}: se abrió una ventana`)
    if (k >= 0) en = k
  }
  cierto(!mal.length, `${n}: un movimiento, una parada${mal.length ? `: ${mal.join(' · ')}` : ` (acabó en la ${en} de ${P.length})`}`)
  // y lo que avisa que la página sigue
  await p.waitForFunction(() => document.querySelector('.sigue').classList.contains('si'), null, { timeout: 45000 })
  await p.evaluate(() => scrollTo(0, 1e6))
  await quieta()
  cierto(await p.evaluate(() => !document.querySelector('.sigue').classList.contains('si')), `${n}: la flecha avisa que sigue, y al final ya no sale`)
  await p.context().close()
}

/** Girar el teléfono a media página: cambian las fotos y la composición, y nada truena. */
async function gira(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.goto(`${U}?cuadros`)
  await p.waitForFunction(() => document.title === 'listo', null, { timeout: 45000 })
  const recorre = () => p.evaluate(() => {
    const { s } = window.G, mal = []
    for (const y of window.G.paradas()) window.pon(30, y)
    window.abreObras(0, -1, false)
    return mal
  })
  const obras = () => p.evaluate(async () => {
    const mal = []
    for (let i = 0; i < 90 && !window.G.modo; i++) await new Promise((r) => setTimeout(r, 50))
    window.pon(30, 0)
    if (!window.E.obras.some((o) => o.cel.alfa > 0)) mal.push('no se ve ningún trabajo')
    window.cierraObras()
    for (let i = 0; i < 90 && window.G.modo; i++) await new Promise((r) => setTimeout(r, 50))
    if (document.documentElement.scrollWidth > innerWidth + 1 && getComputedStyle(document.body).overflowX !== 'clip') mal.push('se mueve de lado')
    return mal
  })
  const mal = [...(await recorre()), ...(await obras())]
  for (const [w, h] of [[t.alto, t.ancho], [t.ancho, t.alto]]) {
    await p.setViewportSize({ width: w, height: h })
    await p.waitForFunction((k) => window.sistemas.every((s) => s.lugares[k].foto), w > h ? 'ancha' : 'alta', { timeout: 40000 })
    mal.push(...(await recorre()), ...(await obras()))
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
  const y = await seDetuvo(p)
  await Promise.all([p.waitForEvent('load'), p.evaluate(() => document.querySelector('#cielo').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())])
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.cuenta li')).visibility === 'visible', null, { timeout: 45000 })
  cierto(Math.abs((await seDetuvo(p)) - y) < 3, `${n}: si pierde la memoria de video, vuelve a donde iba`)
  await p.context().close()
}

/**
 * El diagnóstico, de principio a fin: pocas preguntas, y contesta. Lo que más pesa, con qué se quita y ese sistema andando
 * con el nombre del negocio. Hasta entonces se pide el WhatsApp.
 */
async function diagnostico(b, t) {
  const p = await abre(b, { ...t, quieta: true }), n = t.nombre, manda = [], cortadas = []
  await p.route('**/rest/v1/rpc/**', (r) => {
    if (/web_guarda/.test(r.request().url())) manda.push(JSON.parse(r.request().postData()).p_datos)
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
  })
  await p.goto(U)
  await p.waitForSelector('.quieta .planeta')
  await p.fill('.falta input', 'Tacos El Güero')
  await p.click('.falta button[type="submit"]')
  await p.click('.falta--ya .boton[data-diagnostico]')
  // completa y con sus botones: las listas largas se recorren solas, lo demás no debe pedir que se baje
  const cabe = async (q) => (await p.$('.di.larga')) && cortadas.push(q)
  await p.waitForSelector('.di-q--pasa')
  await cabe('qué pasa')
  await p.click('.di-q [data-sigue]')
  cierto(/escoger/.test(await p.textContent('.di-q .mal')), `${n}: sin decir qué pasa no se puede seguir, y dice por qué`)
  for (const i of [0, 1, 2]) await p.click(`.ops--quejas .op >> nth=${i}`)
  await p.click('.ops--quejas .op >> nth=2') // se vale arrepentirse
  await p.click('[data-otra]')
  await p.fill('.otra input', 'El refri no enfría')
  await p.keyboard.press('Enter')
  const dichas = await p.$$eval('.ops--quejas .op.es', (l) => l.map((e) => e.textContent))
  cierto(dichas.length === 3 && dichas[2] === 'El refri no enfría', `${n}: se escogen varias de una vez, y también se vale escribirla`)
  await p.foto('8-que-pasa')
  await p.click('.di-q [data-sigue]')
  await p.waitForSelector('.di-q--pesa:not(.va)')
  await cabe('cuál pesa más')
  await p.click('.di-q .op >> nth=1')
  const preguntas = []
  for (;;) {
    const q = await (await p.waitForFunction((l) => document.querySelector('.con-res') ? 'ya' : ((t) => t && !l.includes(t) && t)(document.querySelector('.di-q--m:not(.va) h2')?.textContent), preguntas)).jsonValue()
    if (q === 'ya') break
    preguntas.push(q)
    await cabe(q)
    await p.click('.di-q .op >> nth=0')
  }
  cierto(preguntas.length <= 3, `${n}: de lo que pesa más pregunta ${preguntas.length}, y ya`)
  cierto(!cortadas.length, `${n}: cada pregunta cabe completa${cortadas.length ? `, menos ${cortadas.join(' | ')}` : ''}`)
  // la respuesta
  await p.waitForSelector('.res-p.vivo', { timeout: 45000 })
  await p.waitForFunction(() => !document.querySelector('dialog').getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect.getTiming().iterations === 1))
  const r = await p.evaluate(() => {
    const e = document.querySelector('.res'), ve = (s) => { const q = document.querySelector(s).getBoundingClientRect(); return q.width > 0 && q.top >= 0 && q.top < innerHeight - 30 && q.left >= -1 && q.right <= innerWidth + 1 }
    return { pesa: document.querySelector('.res-q').textContent, ya: `${document.querySelector('.res-ya .oculto').textContent} ${document.querySelector('.res-h').textContent.replace(/\s+/g, ' ').trim()}`, va: document.querySelector('.res-p iframe').contentWindow.location.href, sobra: e.scrollWidth - e.clientWidth, seVe: ['.res-papel', '.res-ya', '.res-h', '.res-para', '.res-cel'].filter((s) => !ve(s)), boton: [...document.querySelectorAll('[data-quiero]')].filter((q) => { const c = q.getBoundingClientRect(); return c.width && c.bottom <= innerHeight && c.top > 0 }).length }
  })
  cierto(r.pesa === dichas[1] && /^ya hay \S+/.test(r.ya) && r.ya.endsWith('.'), `${n}: contesta lo que más pesa: «${r.pesa}», ${r.ya}`)
  cierto(/n=taqueria/.test(r.va) && /b=Tacos/.test(r.va), `${n}: y su sistema ya está andando, con su nombre`)
  cierto(!r.seVe.length && r.sobra <= 0 && r.boton === 1, `${n}: la respuesta cabe de un vistazo${r.seVe.length || r.sobra > 0 || r.boton !== 1 ? `, menos ${JSON.stringify(r)}` : ''}`)
  await p.foto('8-diagnostico')
  // se prueba ahí mismo, y se regresa
  await p.click('[data-dentro]:visible')
  await p.waitForSelector('.dentro')
  const toca = await p.evaluate(() => { const q = document.querySelector('.res-p').getBoundingClientRect(); return document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)?.tagName })
  cierto(toca === 'IFRAME', `${n}: «Probarlo» deja usar el sistema sin salirse`)
  await p.click('[data-fuera]')
  cierto(!(await p.$('.dentro')), `${n}: y con «Regresar» se vuelve al diagnóstico`)
  // lo que no pesa tanto también tiene lo suyo
  const demas = await p.$$eval('.res-otros li', (l) => l.map((e) => e.innerText)), platica = await p.$$eval('.res [data-papel]', (l) => l.map((e) => e.dataset.papel))
  cierto([...demas.join(' ').split('»'), ...platica].some((q) => q.includes(dichas[0])) && platica.includes('El refri no enfría'), `${n}: lo demás que se marcó también sale, y lo que no hay se dice`)
  await p.click('[data-quiero]:visible')
  await p.waitForFunction(() => { const q = document.querySelector('.res-va').getBoundingClientRect(); return q.top < innerHeight * 0.6 && q.bottom > 0 })
  cierto(!manda.length, `${n}: hasta aquí no se ha mandado nada`)
  const escribe = async () => decodeURIComponent(await p.getAttribute('.res-va a[href*="wa.me"]', 'href'))
  cierto((await escribe()).includes(`Tacos El Güero. Lo que más pesa: ${dichas[1]}.`), `${n}: a quien prefiere escribir, el mensaje ya le sale con lo que contestó`)
  // el aviso se lee encima, sin perder la respuesta
  await p.click('.res-va [data-privacidad]')
  await p.waitForSelector('.res-aviso h3')
  await p.keyboard.press('Escape')
  cierto(!(await p.$('.res-aviso')) && !!(await p.$('.con-res .res-va form')), `${n}: el aviso de privacidad se lee encima, y al cerrarlo la respuesta sigue ahí`)
  await p.fill('.res-va [name=tel]', '341 12')
  await p.press('.res-va [name=tel]', 'Enter')
  cierto(/10/.test(await p.textContent('.res-va .mal')), `${n}: un número incompleto avisa`)
  await p.fill('.res-va [name=tel]', '+52 1 341 123 4567')
  await p.fill('.res-va [name=nombre]', 'Beto')
  await p.press('.res-va [name=nombre]', 'Enter')
  await p.waitForSelector('.res-va fieldset')
  const d = manda.at(-1) || {}
  cierto(d.completo && d.telefono === '3411234567' && d.contacto === 'Beto' && d.giro === 'taqueria' && d.marcados?.[0] === dichas[1] && d.marcados.length === 3 && d.pesa && !!d.extras?.quiere, `${n}: con el WhatsApp se manda completo${d.completo ? '' : `: ${JSON.stringify(d).slice(0, 300)}`}`)
  await p.click('.res-va [data-q="hoy"] .op >> nth=0')
  await p.waitForFunction(() => /cuaderno/.test(localStorage.getItem('soma-diagnostico')))
  await p.waitForTimeout(150)
  cierto(manda.at(-1)?.extras?.hoy === 'cuaderno', `${n}: lo que se agrega después también llega`)
  await p.foto('8-mandado')
  // al regresar, la respuesta sigue ahí
  await p.click('.res-cierra')
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  await p.click('.falta--ya .boton[data-diagnostico]')
  await p.waitForSelector('.con-res .res-h')
  cierto((await p.textContent('.res-q')) === dichas[1], `${n}: quien ya lo hizo, al volver a abrirlo ve su respuesta`)
  await p.click('[data-cambia]')
  await p.waitForSelector('.di-q--pasa')
  cierto((await p.$$('.ops--quejas .op.es')).length === 3, `${n}: y puede cambiar lo que pasa sin empezar de cero`)
  // otro nombre, otro giro: lo de antes ya no cuenta, y si ya se había mandado es otro expediente
  const id = () => p.evaluate(() => JSON.parse(localStorage.getItem('soma-diagnostico')).id), primero = await id()
  await p.click('dialog [data-cierra]')
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  await p.click('[data-otro]')
  await p.fill('.falta input', 'Farmacia San José')
  await p.click('.falta button[type="submit"]')
  await p.click('.falta--ya .boton[data-diagnostico]')
  await p.waitForSelector('.di-q--pasa')
  cierto(/farmacias/.test(await p.textContent('.di-q--pasa > p')) && !(await p.$('.ops--quejas .op.es')), `${n}: con otro nombre de otro giro, las preguntas son las de ese giro`)
  cierto((await id()) !== primero, `${n}: y es otro expediente, el de antes no se encima`)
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
  await p.click('.hechos-pie [data-obras]')
  const lista = await p.evaluate(() => [getComputedStyle(document.querySelector('#hechos')).display, document.querySelectorAll('.obra--todas li a').length, document.querySelectorAll('.obra[data-i] img').length].join())
  await p.click('.nav [data-regresa]')
  await p.waitForFunction(() => !document.documentElement.classList.contains('en-obras'))
  cierto(lista === 'none,4,4', `${n}: el portafolio se abre aparte y se regresa${lista === 'none,4,4' ? '' : `: ${lista}`}`)
  // la foto del mostrador llega después que la página: tiene que enfocarse sola
  const enfoca = await p.evaluate(async () => {
    const c = document.querySelector('#ticket')
    for (let i = 0; i < 50; i++) {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      for (let y = Math.round(c.height * 0.1); y < c.height * 0.5; y += 5) for (let x = 2; x < c.width; x++) if (Math.abs(d[(y * c.width + x) * 4] - d[(y * c.width + x - 2) * 4]) > 150) return true
      await new Promise((r) => setTimeout(r, 200))
    }
    return false
  })
  cierto(enfoca, `${n}: la foto del mostrador se enfoca`)
  await p.fill('.falta input', 'Barbería Don Beto')
  await p.click('.falta button[type="submit"]')
  await p.click('.falta--ya .boton[data-diagnostico]')
  cierto(/barberías/.test(await p.textContent('.di-q--pasa > p')), `${n}: de ahí se sigue al diagnóstico`)
  await p.foto('9-quieta')
  await p.context().close()
}

/** (Corre en la página.) Lo que quedaría debajo de la flecha de «Sigue abajo»: botones, enlaces o renglones. */
const pisa = () => {
  const f = document.querySelector('.sigue')
  if (!f.classList.contains('si')) return []
  const cajas = [f.querySelector('svg'), ...(f.classList.contains('letras') ? [f.querySelector('span')] : [])].map((e) => e.getBoundingClientRect())
  const seVe = (e) => {
    for (let q = e; q; q = q.parentElement) if (((c) => c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.1)(getComputedStyle(q))) return false
    return true
  }
  return [...document.querySelectorAll('main :is(a, button, p, h2, h3), main .vueltas span')].filter((e) => {
    if (!seVe(e)) return false
    const r = document.createRange()
    r.selectNodeContents(e)
    return (e.matches('a, button') ? [e.getBoundingClientRect()] : [...r.getClientRects()]).some((q) => q.width && cajas.some((c) => q.right > c.left + 1 && q.left < c.right - 1 && q.bottom > c.top + 1 && q.top < c.bottom - 1))
  }).map((e) => `la flecha pisa «${e.textContent.trim().slice(0, 24)}»`)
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
    await p.evaluate(revisaMuro)
    await p.evaluate((f) => (window.pisa = eval(`(${f})`)), pisa.toString())
    const mal = await p.evaluate(() => {
      const { E, G, L, sistemas } = window, { s } = G, d = E.d, mal = [], R = (e) => e.getBoundingClientRect(), $$ = (q) => [...document.querySelectorAll(q)]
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
        ve(G.paradas()[G.tramos()[`lugar${i}`][0]])
        queda(q.lugar, (E.lugar.oy + (q.lugares.alta.orilla?.[1] || Math.max(...q.lugares.alta.esq.map((e) => e[1]))) * E.lugar.s) / d, R($$('.paso .queja')[i]).top + 6)
      })
      // el cerebro y el aro, abajo de su frase; los renglones, abajo del aro y dentro de la pantalla
      const [uno, dos] = G.tramos().que.map((i) => G.paradas()[i]), dice = $$('.dice')
      ve(uno)
      queda('el cerebro', R(dice[0]).bottom, L.cabeza.y - L.cabeza.w * 0.4)
      ve(dos)
      queda('el aro, arriba', R(dice[1]).bottom, L.cabeza.ay - L.cabeza.d / 2)
      queda('los renglones', L.cabeza.ay + L.cabeza.d / 2, Math.min(...$$('.vueltas span').map((e) => R(e).top)))
      queda('el último renglón', Math.max(...$$('.vueltas span').map((e) => R(e).bottom)), innerHeight - 4)
      // la vitrina, entre su título y su botón
      ve(s.hechos.a)
      queda('la vitrina, arriba', R($$('#hechos h2')[0]).bottom, Math.min(...$$('.vitrina button').map((e) => R(e).top)))
      queda('la vitrina, abajo', Math.max(...$$('.vitrina button').map((e) => R(e).bottom)), R($$('.hechos-pie')[0]).top)
      // cómo se paga, en una sola pantalla
      ve(G.paradas()[G.tramos().pago[0]])
      queda('cómo se paga', R($$('#pago .nota')[0]).bottom, innerHeight - 4)
      // el segundo mostrador: el celular arriba de su frase, y la frase adentro de la pantalla
      ve(G.paradas()[G.tramos().otra[0]])
      queda('el mostrador del final', (E.lugar.oy + Math.max(...E.libreta.cel.alta.esq.map((e) => e[1])) * E.lugar.s) / d, R($$('#otra h2')[0]).top)
      queda('la frase del mostrador', R($$('#otra h2')[0]).bottom, innerHeight - 4)
      // los tres pasos: cada uno junto a su número, dentro de la pantalla y sin encimarse con el que sigue
      ve(s.luego.a)
      const pasos = $$('.cuenta li > div').map(R)
      pasos.forEach((r, i) => {
        queda(`el paso ${i + 1}`, r.bottom, i < 2 ? pasos[i + 1].top : innerHeight - 4)
        if (r.right > innerWidth - 6) mal.push(`el paso ${i + 1} se sale de lado`)
      })
      queda('el título de los pasos', R($$('#luego h2')[0]).bottom, pasos[0].top + 2)
      // debajo del menú siempre hay aire: ni un celular, ni el ticket, ni un título llegan al botón de arriba
      const menu = R($$('.boton--nav')[0]).bottom, libreArriba = (que, a) => a < menu + 1 && mal.push(`${que}: choca con el menú, le faltan ${Math.ceil(menu + 1 - a)} px`)
      sistemas.forEach((q, i) => {
        ve(G.paradas()[G.tramos()[`lugar${i}`][0]])
        libreArriba(q.lugar, (E.lugar.oy + Math.min(...q.lugares.alta.esq.map((e) => e[1])) * E.lugar.s) / d)
      })
      ve(s.giros.b)
      libreArriba('el ticket', window.K.c.oy + window.K.f.arriba * window.K.c.s)
      mal.push(...window.muro(menu))
      for (const q of ['.dice--2', '.dice--3', '#luego h2', '#hechos h2']) libreArriba(q, $$(q)[0].offsetTop)
      // y un solo botón de WhatsApp por pantalla
      const altoV = innerHeight
      G.paradas().forEach((y, i) => {
        ve(y)
        const van = $$('.boton[data-wa]').filter((e) => {
          const r = R(e)
          return r.width && r.top < altoV && r.bottom > 0 && getComputedStyle(e).visibility === 'visible' && !e.closest('.obra')
        }).length
        if (van !== 1) mal.push(`parada ${i}: ${van} botones de WhatsApp`)
      })
      // donde sale la flecha no hay nada que leer ni que picar (junto al cerebro, las palabras le pasan por atrás dando vueltas)
      G.paradas().forEach((y, i) => i !== G.tramos().que[0] && (ve(y), window.paso(8, y), window.paso(0.1, y), mal.push(...window.pisa().map((q) => `parada ${i}: ${q}`)))) // ya con «Sigue abajo» escrito
      ve(G.paradas().at(-2))
      const c = celulares()
      queda('el cierre, abajo', Math.max(...c.map((q) => q[3])), R($$('.fin')[0]).top)
      queda('el cierre, arriba', R($$('#contacto h2')[0]).bottom, Math.min(...c.map((q) => q[1])))
      return mal
    })
    // y en el portafolio, cada celular entre el nombre y lo que se lee
    await p.evaluate(() => window.abreObras(0, -1, false))
    await p.waitForFunction(() => window.G.modo)
    mal.push(...(await p.evaluate(() => {
      const mal = [], R = (e) => e.getBoundingClientRect(), { E, G } = window
      E.obras.forEach((q, i) => {
        window.pon(20, i * G.largoObra)
        window.pon(20, i * G.largoObra)
        const de = q.cel.caja[3] / E.d - R(document.querySelectorAll('.pie-obra')[i]).top
        if (de > 3) mal.push(`${document.querySelectorAll('.nombre-obra')[i].textContent}: se encima ${Math.round(de)} px`)
        mal.push(...window.pisa().map((q) => `${document.querySelectorAll('.nombre-obra')[i].textContent}: ${q}`))
      })
      window.pon(20, E.obras.length * G.largoObra)
      const e = document.querySelector('.obra--todas'), abajo = R(e.querySelector('.botones')).bottom, arriba = R(e.querySelector('h2')).top
      if (abajo > innerHeight - 4 || arriba < 52) mal.push(`la lista de todos no cabe: de ${Math.round(arriba)} a ${Math.round(abajo)} en ${innerHeight}`)
      return mal
    })))
    cierto(!mal.length, `teléfono de ${w}×${v} con la barra del navegador: nada se encima${mal.length ? `:\n      ${mal.join('\n      ')}` : ''}`)
    await p.context().close()
  }
}

/** El muro de giros empieza abajo del menú, y cada renglón sale completo o no sale. */
const revisaMuro = () => (window.muro = (menu) => {
  window.pon(20, window.G.s.giros.a)
  window.pon(20, window.G.s.giros.a)
  const { K } = window, mal = [], [x0, y0, x1] = K.f.papel, an = (x1 - x0) * K.c.s, Y = (v) => K.c.oy + y0 * K.c.s + v * an, alto = (f) => f.s * f.e * 0.7
  const van = K.filas.filter((f) => f.o > 0.02), arriba = Math.min(...van.map((f) => Y(f.yv - alto(f)))), sigue = Y(K.sigue.yv - alto(K.sigue))
  if (van.length < 3) mal.push(`el muro: nada más ${van.length} renglones`)
  if (van.some((f) => f.o < 0.98)) mal.push('el muro: hay renglones a medias')
  if (arriba < menu) mal.push(`el muro: se mete ${Math.ceil(menu - arriba)} px debajo del menú`)
  if (Math.max(...van.map((f) => Y(f.yv))) > sigue + 1) mal.push('el muro: un renglón se encima en «el que sigue»')
  if (Y(K.sigue.yv + K.sigue.s * K.sigue.e * 0.2) > innerHeight) mal.push('el muro: «el que sigue» se corta abajo')
  return mal
})

/** Lo mismo en compu, en ventanas de verdad: una laptop con la barra de Chrome es más ancha y bajita que su pantalla. */
async function cabeAncha(b, t) {
  const faltan = [[1536, 730], [1366, 650], [1920, 945], [1440, 900], [1280, 600], [1180, 820]]
  const una = async ([w, v]) => {
    const p = await abre(b, { ...t, ancho: w, alto: v })
    await p.goto(`${U}?cuadros`)
    await p.waitForFunction(() => document.title === 'listo')
    await p.evaluate(revisaMuro)
    const mal = await p.evaluate(() => {
      const { E, G, sistemas } = window, { s } = G, d = E.d, mal = [], R = (e) => e.getBoundingClientRect(), $$ = (q) => [...document.querySelectorAll(q)]
      const ve = (y) => (window.pon(20, y), window.pon(20, y)), P = G.paradas(), alto = innerHeight, menu = R($$('.boton--nav')[0]).bottom
      const letras = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((q) => q.width > 2) }
      const celulares = () => E.ven.filter((c) => c.alfa > 0.5 && c.caja && c.caja[2] > 6 && c.caja[0] < E.W - 6).map((c) => c.caja.map((q) => q / d))
      const libra = (que, arriba, tope) => arriba < tope - 1 && mal.push(`${que}: le faltan ${Math.ceil(tope - arriba)} px`)
      const encima = (que, l) => {
        const c = celulares(), peor = Math.max(0, ...l.flatMap((r) => c.map((q) => Math.min(q[2] - r.left, r.right - q[0], q[3] - r.top, r.bottom - q[1]))))
        if (peor > 3) mal.push(`${que}: un celular se le encima ${Math.round(peor)} px`)
      }
      const libre = G.libre
      for (const g of [0, 0.09, 0.18, 0.27, 0.36, 0.45]) {
        G.libre = libre + g
        ve(0)
        encima('la portada', [...$$('.lema > span, .lema2').flatMap(letras), ...$$('.portada-pie .botones > *').map(R)])
      }
      G.libre = libre
      sistemas.forEach((q, i) => {
        ve(P[G.tramos()[`lugar${i}`][0]])
        const y = q.lugares.ancha.esq.map((e) => (E.lugar.oy + e[1] * E.lugar.s) / d)
        libra(`${q.lugar}, del menú`, Math.min(...y), menu)
        libra(`${q.lugar}, de abajo`, alto - 4, Math.max(...y))
        libra(`${q.lugar}, su texto`, R($$('.paso .tx')[i]).top, menu)
        // las letras no caen encima de lo que hay en la mesa
        const [x, y0, y1] = (q.lugares.ancha.estorbo || []).map((v, k) => ((k ? E.lugar.oy : E.lugar.ox) + v * E.lugar.s) / d)
        for (const r of x ? $$('.paso')[i].querySelectorAll('.queja, .sube, .botones > *') : []) for (const l of letras(r)) if (l.right > x + 1 && l.top < y1 && l.bottom > y0) mal.push(`${q.lugar}: «${r.textContent.slice(0, 18)}» cae ${Math.ceil(l.right - x)} px encima de lo que hay en la mesa`)
      })
      ve(s.giros.b)
      libra('el ticket', window.K.c.oy + window.K.f.arriba * window.K.c.s, menu)
      mal.push(...window.muro(menu))
      ve(s.luego.a)
      libra('los pasos, de abajo', alto - 4, Math.max(...$$('.cuenta li > div').map((e) => R(e).bottom)))
      const [Q, c] = [window.L.pasos, E.foto.camaraFocos(window.L.pasos, innerWidth, alto, window.L.orilla, window.L.bajo)]
      if (typeof window.L.bajo !== 'number') mal.push('los números perdieron su lugar')
      libra('el 1, del título', Q.numeros[0][2] * Q.h * c.s + c.oy, R($$('#luego h2')[0]).bottom)
      ve(s.hechos.a)
      libra('la vitrina, del título', Math.min(...$$('.vitrina button:not([hidden])').map((e) => R(e).top)), Math.max(...letras($$('#hechos h2')[0]).map((r) => r.bottom)) - 8)
      const pago = P.slice(G.tramos().pago[0], G.tramos().pago[1] + 1)
      if (pago.length !== 1) mal.push('cómo se paga: no cabe en una pantalla')
      ve(pago[0])
      libra('cómo se paga, del menú', R($$('#pago h2')[0]).top, menu)
      libra('cómo se paga, de abajo', alto - 8, R($$('#pago .nota')[0]).bottom)
      ve(P[G.tramos().otra[0]])
      libra('la frase del mostrador', R($$('#otra h2')[0]).top, menu)
      ve(s.contacto.a)
      encima('el cierre', [...letras($$('#contacto h2')[0]), ...$$('.fin > *').map(R)])
      libra('el anillo, de la derecha', innerWidth, Math.max(...celulares().map((q) => q[2])))
      return mal
    })
    // el portafolio: la flecha va a un lado de su botón, no encima, y todo cabe
    await p.evaluate(() => (window.pon(20, 0), window.abreObras(0)))
    await p.waitForFunction(() => window.G.modo)
    const obras = await p.evaluate(() => {
      const { G } = window, mal = [], R = (e) => e.getBoundingClientRect(), $$ = (q) => [...document.querySelectorAll(q)]
      $$('.pie-obra').forEach((e, i) => {
        window.pon(20, i * G.largoObra)
        window.pon(20, i * G.largoObra)
        const b = R(e.querySelector('.boton')), f = R($$('.sigue svg')[0]), n = $$('.nombre-obra')[i].textContent
        if (b.right > f.left - 2) mal.push(`${n}: el botón le quita ${Math.round(b.right - f.left + 2)} px a la flecha`)
        if (Math.max(b.bottom, R(e.querySelector('p')).bottom) > innerHeight - 4) mal.push(`${n}: lo de abajo no cabe`)
      })
      return mal
    })
    mal.push(...obras)
    cierto(!mal.length, `compu de ${w}×${v}: nada se encima${mal.length ? `:\n      ${mal.join('\n      ')}` : ''}`)
    await p.context().close()
  }
  await Promise.all([0, 1].map(async () => { for (let q; (q = faltan.shift()); ) await una(q) }))
}

/** De qué se ve la foto de fondo (en el teléfono, la mitad de arriba; en compu, la derecha): qué tanto varía, 0 es un color liso, y cuánto hay de cada color que se busca. */
const mira = async (p, cel) => {
  const d = (await p.screenshot({ type: 'jpeg', quality: 70 })).toString('base64')
  return p.evaluate(async ([d, cel]) => {
    const im = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${d}`)).blob()), c = new OffscreenCanvas(48, 80).getContext('2d')
    c.drawImage(im, 0, 0, 48, 80)
    const q = (cel ? c.getImageData(0, 11, 48, 33) : c.getImageData(25, 11, 23, 62)).data, n = q.length / 4, m = [0, 0, 0], v = [0, 0, 0]
    let negro = 0, amarillo = 0, rosa = 0, oscuro = 0, verde = 0
    for (let i = 0; i < q.length; i += 4) {
      const [r, g, b] = [q[i], q[i + 1], q[i + 2]]
      for (let k = 0; k < 3; k++) m[k] += q[i + k] / n
      amarillo += (r > 215 && g > 150 && b < 110) / n
      rosa += (r > 150 && b > 60 && r - g > 40) / n
      oscuro += (r + g + b < 260) / n
      negro += (r + g + b < 30) / n
      verde += (g > 110 && g - r > 60 && g - b > 30) / n
    }
    for (let i = 0; i < q.length; i += 4) for (let k = 0; k < 3; k++) v[k] += (q[i + k] - m[k]) ** 2 / n
    return { varia: Math.sqrt(Math.max(...v)), negro, amarillo, rosa, oscuro, verde }
  }, [d, cel])
}

/** Cuando apenas viene la mudanza: con las fotos detenidas en el camino, ninguna parada se ve vacía ni a medias; y al llegar, se enfocan. */
async function mudanza(b, t) {
  const p = await abre(b, t), n = t.nombre, mal = []
  let suelta
  const llegan = new Promise((r) => (suelta = r))
  await p.route(/:\d+\/web\/(cerebro|lugares|pasos|vitrina|final|libreta|mostrador|cortos)/, async (r) => (await llegan, r.continue().catch(() => {})))
  await p.addInitScript(() => sessionStorage.setItem('soma-intro', '1'))
  await p.goto(U, { waitUntil: 'commit' })
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForFunction(() => window.L?.tramos && window.rueda1)
  const T = await p.evaluate(() => window.L.tramos), P = await p.evaluate(() => window.L.paradas)
  const ve = async (i) => (await p.evaluate((y) => window.rueda1.pone(y), P[i]), await p.waitForTimeout(1500))
  const van = Object.entries(T).filter(([k]) => k !== 'portada' && k !== 'pago' && k !== 'contacto' && k !== 'pie').flatMap(([k, [a, z]]) => (a === z ? [[k, a]] : [[k, a], [`${k}, al final`, z]]))
  for (const [k, i] of van) {
    await ve(i)
    const m = await mira(p, t.cel)
    if (m.varia < 14) mal.push(`${k}: se ve de un solo color (${m.varia.toFixed(1)})`)
    if (m.negro > 0.5) mal.push(`${k}: se ve a oscuras`)
    if (k === 'que' && m.rosa < 0.05) mal.push('que: las palabras le dan vueltas a nada')
    if (k === 'giros' && (m.amarillo < 0.2 || m.oscuro < 0.12)) mal.push('giros: el muro no tiene letras')
    if (k === 'giros, al final' && m.amarillo > 0.35) mal.push('giros, al final: el título blanco cae sobre amarillo')
    if (k === 'lugar0' && m.verde > 0.02) mal.push('lugar0: sale la pantalla sin su celular')
  }
  suelta()
  await ve(T.lugar0[0])
  const llego = await p.waitForFunction(() => window.L.tarde0 === false, null, { timeout: 20000 }).then(() => true, () => false)
  await p.waitForTimeout(900)
  const m = await mira(p, t.cel)
  if (!llego || m.verde < 0.04) mal.push(`al llegar la foto no se enfoca con todo y su pantalla (${m.verde.toFixed(3)})`)
  cierto(!mal.length, `${n}: con las fotos en camino, ninguna parada se ve vacía${mal.length ? `:\n      ${mal.join('\n      ')}` : ''}`)
  await p.context().close()
}

/**
 * «Me pasa»: dos quejas, el nombre y el WhatsApp, y ya hay expediente. Se revisa lo que se mandaría, sin mandarlo: el
 * servidor de estas pruebas es de mentiras. Al seguir con las preguntas, lo que ya se dijo no se vuelve a preguntar.
 */
async function recado(b, t) {
  const p = await abre(b, t), n = t.nombre, manda = [], mal = []
  await p.route('**/rest/v1/rpc/**', (r) => {
    const que = r.request().url().split('/').pop()
    if (que !== 'web_lee') manda.push([que, JSON.parse(r.request().postData() || '{}')])
    return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' })
  })
  await p.addInitScript(() => sessionStorage.setItem('soma-intro', '1'))
  await p.goto(U, { waitUntil: 'commit' })
  await p.waitForSelector('#carga', { state: 'detached' })
  await p.waitForFunction(() => window.L?.tramos && window.rueda1)
  const T = await p.evaluate(() => window.L.tramos), P = await p.evaluate(() => window.L.paradas)
  const ve = async (i) => (await p.evaluate((y) => window.rueda1.pone(y), P[i]), await p.waitForTimeout(900))
  const boton = (l) => p.locator(`[data-mepasa="${l}"]`)
  // una que está en las preguntas de una barbería, otra que no, y una que se arrepiente
  for (const [i, l] of [[1, 'barberia'], [0, 'taqueria'], [4, 'buro']]) {
    await ve(T[`lugar${i}`][0])
    await boton(l).click()
    if ((await boton(l).locator('span').textContent()).trim() !== 'Anotado') mal.push(`${l}: el botón no dice que se anotó`)
    if (!(await p.$('.renglon'))) mal.push(`${l}: no se imprime`)
  }
  await p.foto('9-me-pasa')
  if ((await p.$$eval('.mandado .cual', (l) => l.map((e) => e.textContent).sort().join(''))) !== '123') mal.push('los botones no cuentan cuántas van')
  await boton('buro').click()
  if ((await boton('buro').locator('span').textContent()).trim() !== 'Me pasa') mal.push('no se puede quitar una anotada')
  await ve(T.giros[1])
  if (!/2 anotadas/.test(await p.textContent('form.falta p'))) mal.push(`el ticket no dice cuántas van: «${await p.textContent('form.falta p')}»`)
  await p.waitForFunction(() => getComputedStyle(document.querySelector('form.falta')).visibility === 'visible')
  await p.fill('form.falta input', 'Barbería Don Chuy')
  await p.press('form.falta input', 'Enter')
  await p.waitForFunction(() => getComputedStyle(document.querySelector('.falta--ya')).visibility === 'visible')
  await quieto(p, '[data-deja]')
  await p.click('[data-deja]')
  await p.fill('.falta--ya input', '341 12')
  await p.press('.falta--ya input', 'Enter')
  if (!/10/.test(await p.textContent('.falta--ya .mal'))) mal.push('un número incompleto no avisa')
  if (manda.some(([q]) => q === 'web_guarda')) mal.push('se mandó sin tener a dónde contestar')
  await p.fill('.falta--ya input', '+52 1 341 123 4567')
  await p.press('.falta--ya input', 'Enter')
  await p.waitForSelector('.falta--ya.con-tel')
  await p.foto('9-ticket')
  const d = manda.findLast(([q]) => q === 'web_guarda')?.[1]?.p_datos || {}
  const lleva = { negocio: 'Barbería Don Chuy', giro: 'barberia', telefono: '3411234567' }
  for (const [k, v] of Object.entries(lleva)) if (d[k] !== v) mal.push(`${k}: «${d[k]}» en vez de «${v}»`)
  if (d.marcados?.length !== 2) mal.push(`marcados: ${JSON.stringify(d.marcados)}`)
  if (Object.values(d.respuestas || {}).filter((q) => q === 'si').length + (d.propias?.length || 0) !== 2) mal.push(`las quejas no llegaron a sus preguntas: ${JSON.stringify([d.respuestas, d.propias])}`)
  // y si quiere contestar más, sigue desde ahí
  await p.click('.falta--ya .boton[data-diagnostico]')
  await p.waitForSelector('dialog .di-q--pasa')
  if ((await p.$$('.ops--quejas .op.es')).length !== 2) mal.push('las dos que ya dijo no salen marcadas')
  const sigue = await p.evaluate(() => JSON.parse(localStorage.getItem('soma-diagnostico')))
  if (sigue.negocio !== lleva.negocio || sigue.tel !== lleva.telefono) mal.push('el diagnóstico empieza de cero')
  const wa = await p.evaluate(() => { const a = document.querySelector('[data-wa="fin"]'); a.dispatchEvent(new Event('pointerdown')); return decodeURIComponent(a.href) })
  if (!/Barbería Don Chuy.*me apartan/.test(wa)) mal.push(`el mensaje de WhatsApp no dice qué le pasa: ${wa}`)
  cierto(!mal.length, `${n}: con «Me pasa», el nombre y el WhatsApp ya hay expediente${mal.length ? `:\n      ${mal.join('\n      ')}` : ''}`)
  await p.context().close()
}

/** De una parada a otra, con el mismo resorte de la página: ni un cuadro en negro, ni letras encima de letras. */
async function cuadros(b, t) {
  const p = await abre(b, t), n = t.nombre, mal = new Set()
  await p.goto(`${U}?cuadros&ligero`)
  await p.waitForFunction(() => document.title === 'listo')
  const T = await p.evaluate(() => window.G.tramos()), P = await p.evaluate(() => window.G.paradas()), van = Object.entries(T).flatMap(([k, [a, z]]) => Array.from({ length: z - a + 1 }, (_, i) => (i ? `${k} ${i + 1}` : k)))
  await p.evaluate(() => {
    /** Lo que se lee ahorita, por bloques: su caja y qué tan visible está. Lo que da vueltas no cuenta: para eso da vueltas. */
    window.seLee = () => {
      const l = new Map(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let q; (q = w.nextNode()); ) {
        const e = q.parentElement
        // lo que da vueltas pasa por enfrente y por atrás del cerebro: nada más se revisa que no pise el título
        if (!q.data.trim() || e.closest('.oculto, script, style, dialog, .sigue, #carga, .etiqueta, #etiqueta, .impreso, h1')) continue
        const c = getComputedStyle(e)
        if (c.visibility !== 'visible') continue
        const r = document.createRange()
        r.selectNodeContents(q)
        const k = r.getBoundingClientRect()
        if (k.width < 3 || k.bottom < 2 || k.top > innerHeight - 2 || k.right < 2 || k.left > innerWidth - 2) continue
        let o = 1
        for (let a = e; a && a !== document.body; a = a.parentElement) o *= +getComputedStyle(a).opacity
        if (o < 0.34) continue
        const g = e.closest('h2, h3, p, .queja, .dice, button, a, label, li, .vueltas span') || e, v = l.get(g)
        l.set(g, v ? [Math.min(v[0], k.left), Math.min(v[1], k.top), Math.max(v[2], k.right), Math.max(v[3], k.bottom)] : [k.left, k.top, k.right, k.bottom])
      }
      return [...l]
    }
    window.seEncima = () => {
      const l = window.seLee(), mal = [], papel = (e) => !!e.closest('#pago')
      l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b, q]) => {
        if (a.contains(b) || b.contains(a)) return
        const vuela = [a, b].filter((e) => e.closest('.vueltas'))
        if (vuela.length === 2 || (vuela.length && ![a, b].some((e) => e.closest('.dice')))) return
        const junto = (e) => e.closest('.tx, .falta')
        if (junto(a) && junto(a) === junto(b)) return // una queja y su renglón entran juntos: en su parada los revisa «cabe»
        if (papel(a) !== papel(b) && !a.closest('.nav') && !b.closest('.nav')) return // el papel blanco tapa lo de atrás
        const x = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), y = Math.min(p[3], q[3]) - Math.max(p[1], q[1])
        if (x > 5 && y > Math.min(p[3] - p[1], q[3] - q[1]) * 0.3) mal.push(`«${a.textContent.trim().slice(0, 24)}» con «${b.textContent.trim().slice(0, 24)}»`)
      }))
      return mal
    }
  })
  for (let i = 0; i < P.length - 1; i++) {
    await p.evaluate(([y, r]) => { window.pon(30, y, 9, r); for (let k = 0; k < 12; k++) window.paso(0.1, y) }, [P[i], 40 + i * 5])
    let x = P[i], v = 0
    for (let k = 1; k <= 22; k++) {
      // tres pasos de resorte por foto
      const encima = await p.evaluate(async ([x, v, meta]) => {
        for (let j = 0; j < 3; j++) { const dt = 1 / 60, w = 7.4, d = x - meta, q = (v + w * d) * dt, e = Math.exp(-w * dt); x = meta + (d + q) * e; v = (v - w * q) * e; window.paso(dt, x) }
        await new Promise((q) => requestAnimationFrame(q))
        return [x, v, window.seEncima()]
      }, [x, v, P[i + 1]])
      ;[x, v] = encima
      encima[2].forEach((q) => mal.add(`de ${van[i]} a ${van[i + 1]}: ${q}`))
      if (k > 14 && k % 2) continue
      const m = await mira(p, t.cel)
      if (m.negro > 0.97 && m.varia < 6) mal.add(`de ${van[i]} a ${van[i + 1]}: un cuadro en negro`)
    }
  }
  cierto(!mal.size, `${n} de ${t.ancho}×${t.alto}: de parada a parada, ni un cuadro en negro ni letras encimadas${mal.size ? `:\n      ${[...mal].join('\n      ')}` : ''}`)
  await p.context().close()
}

/** Una copia fuera de su dirección (la vista previa): la demo es un enlace a la de siempre y el diagnóstico dice que es copia. */
async function copia(b, t) {
  const p = await abre(b, t), n = t.nombre
  await p.addInitScript(() => (sessionStorage.setItem('soma-intro', '1'), localStorage.setItem('soma-diagnostico', JSON.stringify({ id: '11111111-2222-4333-8444-555555555555', fecha: Date.now(), negocio: 'Tacos El Güero', giro: 'taqueria', respuestas: { 'fila-hora-fuerte': 'si' }, propias: ['Se va la luz'], pesa: '', matices: {}, extras: {}, paso: 3, avance: 100, completo: true, v: 1, subido: 0, tel: '3410000000' }))))
  let preguntas = 0
  p.on('request', (r) => (preguntas += /\/rest\/v1\/rpc\//.test(r.url())))
  await p.goto(`${U}?fuera`)
  await p.waitForSelector('#carga', { state: 'detached' })
  const van = await p.evaluate(() => [...document.querySelectorAll('[data-probar]')].map((a) => a.href))
  cierto(van.length === 5 && van.every((h) => /^https:\/\/somastudios\.github\.io\/studio\/#\/demo\/\w+\/\w+/.test(h)), `${n}: en una copia, «Probarlo» lleva a la demo de siempre`)
  await p.evaluate(() => document.querySelector('[data-diagnostico]').click())
  await p.waitForSelector('.con-res .res-h', { timeout: 45000 })
  cierto(!!(await p.$('.res-p.foto')) && !(await p.$('.res-p iframe')), `${n}: en una copia, el diagnóstico contesta con la foto del sistema`)
  await p.waitForSelector('.res-va h3')
  cierto(/copia/.test(await p.textContent('.res-va h3')) && !preguntas, `${n}: dice que es copia y no le echa la culpa al internet`)
  await p.context().close()
}

/** A quien le tocó quieta por ahorro de batería, una liga la echa a andar. */
async function tiesa(b, t) {
  const p = await abre(b, { ...t, quieta: true }), n = t.nombre
  await p.goto(U)
  await p.waitForSelector('.quieta .echa')
  await p.foto('8-tiesa')
  await p.click('.echa')
  const anda = await p.waitForFunction(() => document.body.classList.contains('viva') && !document.documentElement.classList.contains('quieta'), null, { timeout: 45000 }).then(() => true, () => false)
  cierto(anda, `${n}: «Ver con movimiento» la echa a andar`)
  await p.context().close()
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const LAP = { nombre: 'laptop', ancho: 1100, alto: 690 }, CEL = { nombre: 'teléfono', ancho: 360, alto: 720, cel: true }
  const todas = { recado: [[recado, { ...CEL, ancho: 390, alto: 664 }], [recado, LAP]], cuadros: [[cuadros, { ...CEL, ancho: 390, alto: 664 }], [cuadros, { ...LAP, ancho: 1536, alto: 730 }]], senal: [[mudanza, { ...CEL, nombre: 'teléfono con mala señal', alto: 664, ancho: 390 }], [mudanza, { ...LAP, nombre: 'laptop con mala señal' }], [copia, CEL], [tiesa, CEL]], laptop: [[viva, LAP], [caminos, LAP]], telefono: [[viva, CEL], [anillo, CEL], [vuelve, CEL]], quieta: [[quieta, LAP], [quieta, CEL], [diagnostico, CEL], [diagnostico, { ...CEL, nombre: 'iPhone con sus barras', alto: 664 }], [diagnostico, { ...CEL, nombre: 'teléfono chico', ancho: 360, alto: 640 }], [diagnostico, { nombre: 'laptop chica', ancho: 1366, alto: 650 }], [titulo, LAP]], scroll: [[caminos, CEL], [cabe, CEL], [iman, CEL], [iman, LAP], [gira, CEL], [gira, LAP]], compu: [[cabeAncha, LAP]] }
  // de dos en dos: sin tarjeta de video cada página pinta con el procesador, y todas a la vez se ahogan
  // SOLO=cabe,iman corre nada más esas
  const solo = process.env.SOLO?.split(','), cola = (cual ? [...todas[cual]] : Object.values(todas).flat()).filter(([f]) => !solo || solo.includes(f.name))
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
