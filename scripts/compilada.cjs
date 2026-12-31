// ¿La página ya compilada se ve igual que la de desarrollo? Las demás pruebas abren la de desarrollo, y al compilar los
// estilos cambian de archivo y de orden: así se publicó una vez el diagnóstico con los botones repetidos. Aquí se comparan
// los estilos ya calculados, elemento por elemento, en la página y en cada ventana.
//   node scripts/compilada.cjs <puerto de desarrollo> [carpeta dist]
const http = require('http')
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const [P = '5180', DIST = path.join(__dirname, '..', 'dist')] = process.argv.slice(2)
const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2', mp4: 'video/mp4', jpg: 'image/jpeg' }
const sirve = http.createServer((q, r) => {
  const f = path.join(DIST, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'))
  if (!f.startsWith(DIST) || !fs.existsSync(f)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TIPOS[f.split('.').pop()] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(r)
})
const PROPS = ['display', 'position', 'visibility', 'width', 'height', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'fontSize', 'fontFamily', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'backgroundColor', 'borderTopLeftRadius', 'gap', 'alignItems', 'justifyContent', 'textAlign', 'zIndex', 'top', 'left', 'maxWidth', 'maxHeight', 'minHeight', 'overflow', 'textDecorationLine', 'gridTemplateColumns', 'flexWrap', 'scale', 'rotate', 'boxShadow']
;(async () => {
  await new Promise((r) => sirve.listen(0, r))
  const Q = sirve.address().port, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const D = (mas = {}) => ({ id: 'aaaabbbb-0000-4000-8000-000000000001', fecha: 1798600000000, negocio: 'Tacos El Güero', giro: 'taqueria', respuestas: { 'fila-hora-fuerte': 'si', 'carne-calculo': 'si' }, propias: ['El refri no enfría'], pesa: 'fila-hora-fuerte', matices: {}, extras: {}, puestas: {}, pasa: [], vio: true, completo: true, frecuencia: '', tel: '', contacto: '', ...mas })
  const saca = async (U, w, h) => {
    const r = {}
    const una = async (nombre, d, pasos) => {
      const p = await (await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce' })).newPage()
      p.setDefaultTimeout(12000)
      await p.route('**/rest/v1/rpc/**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: /web_ver/.test(q.request().url()) ? JSON.stringify({ negocio: 'Tacos El Güero', va: 'demo', creado: '2026-12-31T00:00:00Z', marcados: ['Se me va la gente por la fila'], mensaje: 'Ya vimos lo de la fila.' }) : 'null' }))
      if (d) await p.addInitScript((d) => localStorage.setItem('soma-diagnostico', JSON.stringify(d)), d)
      await p.goto(U)
      await p.waitForSelector('.quieta .planeta')
      await p.waitForTimeout(400)
      for (const q of pasos) { if (typeof q === 'function') await q(p); else await p.evaluate((q) => document.querySelector(q).click(), q); await p.waitForTimeout(450) }
      r[nombre] = await p.evaluate(([PROPS, raiz]) => (document.getAnimations().forEach((q) => { try { q.finish() } catch {} }), [...document.querySelectorAll(raiz)]).flatMap((a) => [a, ...a.querySelectorAll('*')]).filter((e) => (!e.closest('svg') || e.matches('svg')) && !e.matches('iframe, script, .res-p > *')).map((e) => { const c = getComputedStyle(e); return [`${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, PROPS.map((k) => c[k])] }), [PROPS, nombre === 'página' ? 'body' : 'dialog'])
      await p.context().close()
    }
    await Promise.all([
      una('página', null, []),
      una('nombre', null, ['[data-diagnostico]']),
      una('qué pasa', D({ completo: false, vio: false }), ['[data-diagnostico]', '.ops--quejas .op', '[data-otra]']),
      una('respuesta', D(), ['[data-diagnostico]', async (p) => p.waitForSelector('.con-res .res-h')]),
      una('ya mandado', D({ tel: '3411234567', subido: 3, v: 3 }), ['[data-diagnostico]', async (p) => p.waitForSelector('.res-va fieldset')]),
    ])
    await Promise.all([
      una('aviso', D(), ['[data-diagnostico]', async (p) => p.waitForSelector('.con-res .res-h'), '.res-va [data-privacidad]', async (p) => p.waitForSelector('.res-aviso h3')]),
      una('cómo va', D({ tel: '3411234567', subido: 3, v: 3 }), ['[data-diagnostico]', async (p) => p.waitForSelector('[data-vercomo]'), '[data-vercomo]', async (p) => p.waitForSelector('.di--va')]),
      una('dentro', D(), ['[data-diagnostico]', async (p) => p.waitForSelector('.con-res .res-h'), '.res-abre']),
      una('un sistema', null, ['[data-probar]', async (p) => p.waitForSelector('dialog iframe')]),
      una('la pared', null, ['[data-pared]', async (p) => p.waitForSelector('.pared li')]),
      una('privacidad', null, ['[data-privacidad]', async (p) => p.waitForSelector('dialog .lee h3')]),
    ])
    return r
  }
  const fallas = []
  let bien = 0
  for (const [w, h] of [[390, 664], [1366, 650]]) {
    const [a, c] = await Promise.all([saca(`http://localhost:${P}/web/`, w, h), saca(`http://localhost:${Q}/web/`, w, h)])
    for (const n of Object.keys(a)) {
      const dif = new Set(), suyos = c[n].filter(([t]) => t !== 'vite-error-overlay.')
      a[n].forEach(([t, v], i) => {
        const o = suyos[i]
        if (!o || o[0] !== t) return
        v.forEach((x, k) => {
          const y = o[1][k]
          if (x === y || (/px$/.test(x) && Math.abs(parseFloat(x) - parseFloat(y)) < 1.5)) return
          dif.add(`${t} ${PROPS[k]}: ${x.slice(0, 44)} → ${y.slice(0, 44)}`)
        })
      })
      if (!dif.size) bien++
      else fallas.push(`${w}×${h}, ${n}:\n      ${[...dif].slice(0, 8).join('\n      ')}`)
      console.log(`  ${dif.size ? '✗' : '✓'} ${w}×${h}, ${n}: ${dif.size ? `${dif.size} estilos distintos al compilar` : 'igual ya compilada'}`)
    }
  }
  await b.close()
  sirve.close()
  console.log(`\n${bien} bien, ${fallas.length} con fallas${fallas.length ? `:\n  ✗ ${fallas.join('\n  ✗ ')}` : ''}`)
  process.exit(fallas.length ? 1 : 0)
})().catch((e) => (console.log('se detuvo:', e.message.slice(0, 400)), process.exit(1)))
