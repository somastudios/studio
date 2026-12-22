// Fotografía el dibujo de trazo vivo de una escena de la primera visita, en varios instantes.
//   node scripts/escena.cjs <puerto> <carpeta> <escena> [giro] [ancho x alto, p. ej. 390x844]
// <escena> es una de las claves de ESCENAS. Deja tira.png (los cuadros del dibujo), laptop.png y
// movil.png (la escena completa). Para detener el reloj usa Trazo.fija y el `_vivo` que cada
// escena deja en su <svg>.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const { pagina, ponEstado } = require('./lib/soma.cjs')
const [, , puerto, salida, cual, giro = 'restaurante', medida = '1440x810'] = process.argv

// flechas: cuántas veces → hasta llegar (o `estado`, uno de los de lib/soma.cjs, que llega directo); sel: el svg; cuadros(p, api): devuelve [rótulo, prepara()]
const ESCENAS = {
  premisa: {
    flechas: 5,
    sel: '.s1-tv',
    cuadros: (api) => [0.5, 0.9, 1.2, 1.5, 2.0, 2.6, 3.0, 3.3, 3.6, 4.1, 4.6, 5.1, 5.6, 5.9, 6.3, 6.6, 7.0, 7.4, 7.9, 8.4, 8.8, 9.2, 9.6, 10.2, 10.8, 11.4].map((u) => [`${u}`, async () => (await api.vivo('desde', 300), api.fija(300 + u))]),
  },
  metodo: {
    flechas: 6,
    antes: async (p) => {
      for (let i = 0; i < 30 && !(await p.locator('.s4-tv svg').count() && await p.locator('.s4-tv').isVisible()); i++) {
        await p.keyboard.press('ArrowRight')
        await p.waitForTimeout(1500)
      }
    },
    sel: '.s4-tv',
    cuadros: (api) => {
      const c = []
      const L = [[0.6, 2.4], [0.9, 1.5, 1.68, 2.0, 2.9, 3.6, 4.4, 4.9], [0.8, 1.45, 1.9, 2.5, 3.5, 4.6], [1.0, 2.6, 3.25, 3.8], [0.7, 1.4, 1.8, 2.2, 2.9, 3.3, 4.3, 5.2]]
      for (let k = 0; k < 5; k++) {
        c.push([`→${k} · 0.45`, async () => (k ? await api.vivo('ir', k, 100 * k) : await api.vivo('pon', 0, 0), api.fija(100 * k + 0.45))])
        for (const l of L[k]) c.push([`${k} · ${l}`, () => api.fija(100 * k + (k ? 0.8 : 0.3) + l)])
      }
      return c
    },
  },
  alcance: {
    flechas: 6,
    antes: async (p) => {
      for (let i = 0; i < 30 && !(await p.locator('.vl-tv svg').count()); i++) {
        await p.keyboard.press('ArrowRight')
        await p.waitForTimeout(1500)
      }
    },
    sel: '.vl-tv',
    cuadros: (api) => {
      const c = [['0 · 2', async () => (await api.vivo('pon', 0, 0), api.fija(2))]]
      for (const k of [1, 2]) {
        for (const u of [0.3, 0.6, 1.0]) c.push([`→${k} · ${u}`, async () => (await api.vivo('ir', k, 100 * k), api.fija(100 * k + u))])
        for (const l of [0.9, 1.6, 3]) c.push([`${k} · ${l}`, () => api.fija(100 * k + 0.8 + l)])
      }
      return c
    },
    antesDeFoto: async (p) => {
      await p.keyboard.press('ArrowDown')
      await p.waitForTimeout(400)
      await p.keyboard.press('ArrowDown')
    },
  },
  ronda: {
    flechas: 6,
    antes: async (p) => {
      for (let i = 0; i < 30 && !(await p.locator('.vr-tv svg').count()); i++) {
        await p.keyboard.press('ArrowRight')
        await p.waitForTimeout(1500)
      }
    },
    sel: '.vr-tv',
    cuadros: (api) => {
      const c = [['reposo', () => api.fija(20.3)], ['golpetea', () => api.fija(20.6)]]
      for (const [i, v] of [[0, true], [1, false]]) {
        for (const u of [0.15, 0.5, 0.75, 0.9, 1.1, 1.25, 1.5]) c.push([`${i} ${v ? 'sí' : 'no'} · ${u}`, async () => (await api.vivo('pon', i, v, 100 * (i + 1)), api.fija(100 * (i + 1) + u))])
      }
      return c
    },
  },
  // «La azotea»: cada respuesta y lo que mueve. Los tiempos son segundos después de contestar.
  agenda: {
    estado: 'v1:fecha',
    sel: '.az',
    vivoEn: '.az',
    derecha: true, // en la tira solo va la mitad del dibujo
    cuadros: (api) => {
      const c = [['reposo', () => api.fija(20.5)]]
      const en = (rot, t0, us, haz) => us.forEach((u, i) => c.push([`${rot} · ${u}`, async () => (i ? 0 : await haz(t0), api.fija(t0 + u))]))
      const fecha = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('sv')
      en('yo decido', 100, [0.15, 0.3, 0.45, 0.6, 0.9], (t) => api.vivo('pon', 'decide', 'si', t))
      en('¿qué día?', 200, [0.2, 0.4, 0.6, 1.2], (t) => api.vivo('mira', 'cal', false, t))
      en('en 3 días', 300, [0.2, 0.4, 0.6, 0.8, 1.1, 1.5], (t) => api.vivo('pon', 'dia', fecha(3), t))
      en('¿a qué hora?', 400, [0.2, 0.4, 0.7, 1.4], (t) => api.vivo('mira', 'rel', false, t))
      en('19:00', 500, [0.3, 0.6, 1.0, 1.6], (t) => api.vivo('pon', 'hora', 19, t))
      en('¿con quién?', 600, [0.3, 0.8, 1.6], (t) => api.vivo('mira', 'tar', false, t))
      en('nombre', 700, [0.1, 0.5], (t) => api.vivo('pon', 'nombre', 'Rosa Elizondo', t))
      en('puesto', 701, [0.1, 0.5], (t) => api.vivo('pon', 'puesto', 'Gerente', t))
      en('teléfono', 702, [0.2, 0.6], (t) => api.vivo('pon', 'tel', 10, t))
      en('quedamos', 800, [0.2, 0.5, 0.8, 1.4, 2.2, 3.2], async (t) => (await api.vivo('mira', 'junto', false, t), await api.vivo('listo', t)))
      en('alguien más', 900, [0.2, 0.4, 0.6, 1.0], async (t) => (await api.vivo('pon', 'decide', '', 850), await api.vivo('mira', 'sil', true, 850), await api.vivo('pon', 'decide', 'no', t)))
      en('su nombre', 950, [0.2, 0.6], (t) => api.vivo('pon', 'decisor', 'Don Memo', t))
      en('por mensaje', 1000, [0.3, 0.7, 1.5], async (t) => (await api.vivo('mira', 'cal', true, 990), await api.vivo('pon', 'mensaje', true, t)))
      en('quedó', 1100, [0.4, 1.0], async (t) => (await api.vivo('mira', 'junto', false, t), await api.vivo('listo', t)))
      return c
    },
  },
  gracias: {
    flechas: 6,
    antes: async (p) => {
      for (let i = 0; i < 40 && !(await p.locator('.s9-tv svg').count()); i++) {
        await p.keyboard.press('ArrowRight')
        await p.waitForTimeout(1500)
      }
    },
    sel: '.s9-tv',
    cuadros: (api) => [0.2, 0.8, 1.2, 1.7, 2.5, 3.5].map((u) => [`${u}`, () => api.fija(460 + u)]),
  },
  suele: {
    flechas: 6,
    sel: '.vs-tv',
    cuadros: (api) => {
      const c = []
      c.push(['0 · reposo', () => api.fija(40.6)])
      c.push(['0 · brinca', () => api.fija(44.5)])
      for (const k of [1, 3, 5, 7, 9]) {
        c.push([`${k} · 0.2`, async () => (await api.vivo('pon', k, 100 * k + 50), api.fija(100 * k + 50.2))])
        c.push([`${k} · 0.36`, () => api.fija(100 * k + 50.36)])
        c.push([`${k} · 1.6`, () => api.fija(100 * k + 51.6)])
      }
      c.push(['9 · 2.6', () => api.fija(952.6)])
      c.push(['9→2 · 0.5', async () => (await api.vivo('pon', 2, 1200), api.fija(1200.5))])
      c.push(['2 · 2.2', () => api.fija(1202.2)])
      return c
    },
    antesDeFoto: async (p) => {
      for (const i of [0, 2, 3]) await p.locator('.vs-item').nth(i).click()
    },
  },
}

;(async () => {
  const E = ESCENAS[cual]
  if (!E) throw new Error('escena desconocida: ' + cual + ' (hay ' + Object.keys(ESCENAS).join(', ') + ')')
  const dir = path.resolve(salida)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch()
  const errores = []
  const llega = async (vp) => {
    if (E.estado) {
      const p = await pagina(b, { ancho: vp.width, alto: vp.height, reloj: false })
      p.on('pageerror', (e) => errores.push(e.message))
      await ponEstado(p, +puerto, E.estado, { giro, negocio: 'La Casona', pasos: [] })
      await p.waitForSelector(E.sel)
      await p.waitForTimeout(900)
      return p
    }
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 })
    p.on('pageerror', (e) => errores.push(e.message))
    await p.addInitScript(() => {
      localStorage.setItem('soma.local', '1')
      localStorage.setItem('soma.nombre', 'Dalí')
    })
    await p.goto(`http://localhost:${puerto}/#/presala`)
    await p.waitForTimeout(900)
    await p.fill('#ps-negocio', 'La Casona')
    await p.locator(`[data-nicho="${giro}"]`).click()
    await p.locator('[data-empezar]').click()
    await p.waitForTimeout(2800)
    for (let i = 0; i < E.flechas; i++) {
      await p.keyboard.press('ArrowRight')
      await p.waitForTimeout(i < 2 ? 2400 : 1500)
    }
    if (E.antes) await E.antes(p)
    await p.waitForTimeout(1600)
    return p
  }

  const [ancho, alto] = medida.split('x').map(Number)
  const p = await llega({ width: ancho, height: alto })
  const api = {
    vivo: (fn, ...args) => p.evaluate(([s, f, a]) => document.querySelector(s)._vivo[f](...a), [E.vivoEn || E.sel + ' svg', fn, args]),
    fija: (s) => p.evaluate((x) => window.Trazo.fija(x), s),
  }
  const celdas = []
  for (const [rotulo, prepara] of E.cuadros(api)) {
    await prepara()
    await p.waitForTimeout(60)
    const f = `${dir}/_${celdas.length}.png`
    if (E.derecha) await p.screenshot({ path: f, clip: ancho > alto ? { x: ancho - alto, y: 0, width: alto, height: alto } : { x: 0, y: 0, width: ancho, height: Math.round(alto * 0.5) } })
    else if (E.todo) await p.screenshot({ path: f })
    else await p.locator(E.sel).screenshot({ path: f })
    celdas.push('<div style="position:relative"><img src="file://' + f + '" style="width:100%;display:block"><b style="position:absolute;left:4px;top:3px;background:#fff;color:#000;padding:0 4px">' + rotulo + '</b></div>')
  }
  fs.writeFileSync(dir + '/_h.html', '<body style="margin:0;background:#888;font:12px sans-serif"><div style="display:grid;grid-template-columns:repeat(' + (E.todo ? 4 : 6) + ',1fr);gap:4px;padding:4px">' + celdas.join('') + '</div></body>')
  const h = await b.newPage({ viewport: { width: 1500, height: 600 } })
  await h.goto('file://' + dir + '/_h.html')
  await h.waitForTimeout(300)
  await h.screenshot({ path: dir + '/tira.png', fullPage: true })
  await p.close()

  // la escena completa, andando, en laptop y en celular (con `estado`, eso lo hace mejor ojo.cjs)
  if (!E.estado) for (const [nombre, vp] of [['laptop', { width: 1440, height: 810 }], ['movil', { width: 390, height: 800 }]]) {
    const q = await llega(vp)
    if (E.antesDeFoto) await E.antesDeFoto(q)
    await q.waitForTimeout(2600)
    await q.screenshot({ path: `${dir}/${nombre}.png` })
    await q.close()
  }
  console.log('errores:', errores.length ? [...new Set(errores)].join(' | ') : 0)
  await b.close()
})()
