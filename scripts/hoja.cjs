// La hoja general: recorre una visita lámina por lámina y paso por paso en varios tamaños de
// pantalla, mide si algo se sale y arma una hoja con todas las miniaturas.
//   node scripts/hoja.cjs <puerto> <carpeta> [visita: 1|2] [tamaños separados por coma]
// Tamaños: 1920, 1440, 1280, tab-h, tab-v, cel, cel-chico (todos si no se dice).
// Deja <carpeta>/v<visita>/<tamaño>/NN.png, <carpeta>/hoja-v<visita>.html (para abrir),
// <carpeta>/hoja-v<visita>-<tamaño>.png (para ver de un vistazo) y
// <carpeta>/hoja-v<visita>-completa.html, un solo archivo con las miniaturas adentro, para mandar.
// La hoja junta todos los tamaños que ya se hayan corrido en esa carpeta. Lo que falla sale en rojo.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const TAM = {
  1920: [1920, 1080],
  1440: [1440, 810],
  1280: [1280, 720],
  'tab-h': [1024, 768],
  'tab-v': [820, 1180],
  cel: [390, 844],
  'cel-chico': [360, 740],
}
const [, , puerto, salida, visita = '1', lista = Object.keys(TAM).join(',')] = process.argv

/** Corre dentro de la página: qué se sale de la lámina que está a la vista. */
function medir() {
  const lam = document.querySelector('.is-on .scene-inner') || document.querySelector('.is-on')
  if (!lam) return { titulo: '', num: '', fallas: ['no hay lámina a la vista'] }
  const caja = lam.getBoundingClientRect()
  const vw = document.documentElement.clientWidth
  // los límites de verdad: debajo de la barra de arriba y encima del pie (número y flechas)
  const techo = document.querySelector('.hud-top')?.getBoundingClientRect().bottom ?? caja.top
  const piso = document.querySelector('.hud-bottom')?.getBoundingClientRect().top ?? caja.bottom
  const fallas = []
  const nombre = (e) => (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName.toLowerCase())
  // un ancestro que recorta o desplaza se hace cargo de lo que no cabe adentro
  const recortado = (e) => {
    for (let a = e.parentElement; a && a !== lam.parentElement; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (s.overflowY !== 'visible' || s.overflowX !== 'visible') {
        const r = a.getBoundingClientRect()
        if (r.bottom <= piso + 3 && r.right <= vw + 1 && r.left >= -1) return true
      }
    }
    return false
  }
  for (const e of lam.querySelectorAll('*')) {
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue
    if (e.matches('.w, .wi, .ln, .period, [data-dot]') || e.closest('.w')) continue // las máscaras de los titulares
    const s = getComputedStyle(e)
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) continue
    const r = e.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) continue
    if (recortado(e)) continue
    const propio = getComputedStyle(lam)
    const desplaza = propio.overflowY !== 'visible'
    if (r.right > vw + 2 || r.left < -2) fallas.push(`${nombre(e)} se sale a lo ancho`)
    else if (!desplaza && r.bottom > piso + 2 && r.top < window.innerHeight) fallas.push(`${nombre(e)} tapa el pie`)
    else if (r.top < techo - 2 && r.bottom > 0 && !desplaza) fallas.push(`${nombre(e)} tapa la barra de arriba`)
  }
  if (document.documentElement.scrollWidth > vw + 1) fallas.push('la página se desplaza a lo ancho')
  return {
    num: document.querySelector('.hud-num')?.textContent || '',
    titulo: document.querySelector('.hud-title')?.textContent || '',
    fallas: [...new Set(fallas)].slice(0, 6),
  }
}

async function abre(p) {
  await p.addInitScript(() => {
    try {
      localStorage.setItem('soma.local', '1')
      localStorage.setItem('soma.nombre', 'Dalí')
    } catch {}
  })
  if (visita === '2') {
    await p.goto(`http://localhost:${puerto}/#/crm`)
    await p.waitForTimeout(700)
    const id = await p.evaluate(async () => {
      const { store } = await import('/src/data/store.js')
      const a = store.guardar('prospectos', { negocio: 'La Casona', nicho: 'restaurante', etapa: 'demo', contacto: 'Rosa Elizondo', telefono: '523411234567' })
      const v = store.guardar('visitas', { prospecto_id: a.id, tipo: 1, inicio: new Date(Date.now() - 7 * 864e5).toISOString(), presentadores: ['dali'], estado: 'terminada' })
      store.guardar('hallazgos', { prospecto_id: a.id, visita_id: v.id, area: 'atencion', problema_id: 'servicio-lento', titulo: 'El servicio en mesa es lento', estado: 'visto', elegida: null })
      store.guardar('hallazgos', { prospecto_id: a.id, visita_id: v.id, area: 'inventarios', problema_id: 'se-acaba-insumo', titulo: 'Se acaban ingredientes sin aviso', estado: 'visto', elegida: null })
      store.guardar('propuestas', { prospecto_id: a.id, titulo: 'Sistema para La Casona', incluye: ['Comandas en el celular', 'Inventario con alertas'], precio_contado: 18000, precio_mensual: 1800, desc_6: 10, desc_12: 20, prueba_dias: 7, estado: 'lista' })
      store.ponAjuste('banco', { titular: 'Soma Studio', banco: 'BBVA', clabe: '012 345 6789 0123 4567', cuenta: '' })
      return a.id
    })
    await p.goto('about:blank')
    await p.goto(`http://localhost:${puerto}/#/visita2/${id}`)
  } else {
    await p.goto(`http://localhost:${puerto}/#/presala`)
    await p.waitForTimeout(900)
    await p.fill('#ps-negocio', 'La Casona')
    await p.locator('[data-nicho="restaurante"]').click()
    await p.locator('[data-empezar]').click()
  }
  await p.waitForTimeout(3000)
}

;(async () => {
  const raiz = path.resolve(salida)
  const b = await chromium.launch()
  const errores = []
  const resumen = {}
  for (const t of lista.split(',')) {
    const [w, h] = TAM[t] || []
    if (!w) throw new Error('tamaño desconocido: ' + t)
    const dir = `${raiz}/v${visita}/${t}`
    fs.mkdirSync(dir, { recursive: true })
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 700 })
    p.on('pageerror', (e) => errores.push(`${t}: ${e.message}`))
    await abre(p)
    const fotos = []
    let previa = ''
    let iguales = 0
    for (let i = 0; i < 48 && iguales < 2; i++) {
      // de paso por «Lo que suele pasar»: se marcan dos, para que el resto de la visita tenga contenido
      if ((await p.locator('.is-on .vs-item').count()) && !(await p.locator('.is-on .vs-item[aria-pressed="true"]').count())) {
        for (const k of [0, 2]) await p.locator('.is-on .vs-item').nth(k).click().catch(() => {})
        await p.waitForTimeout(900)
      }
      const m = await p.evaluate(medir)
      const firma = m.num + m.titulo + (await p.evaluate(() => document.querySelector('.is-on')?.innerText.slice(0, 160) || ''))
      if (firma === previa) iguales++
      else {
        iguales = 0
        const f = `${dir}/${String(fotos.length).padStart(2, '0')}.png`
        await p.screenshot({ path: f })
        fotos.push({ f, ...m })
      }
      previa = firma
      await p.keyboard.press('ArrowRight')
      await p.waitForTimeout(1500)
    }
    resumen[t] = fotos
    fs.writeFileSync(`${dir}/datos.json`, JSON.stringify(fotos))
    await p.close()
  }
  // la hoja junta también los tamaños corridos antes
  const todos = {}
  for (const t of Object.keys(TAM)) {
    const d = `${raiz}/v${visita}/${t}/datos.json`
    if (fs.existsSync(d)) todos[t] = JSON.parse(fs.readFileSync(d, 'utf8'))
  }

  // la hoja para abrir
  const celda = (x) =>
    `<figure class="${x.fallas.length ? 'mal' : ''}"><img loading="lazy" src="${path.relative(raiz, x.f)}"><figcaption><b>${x.num}</b> ${x.titulo}${x.fallas.map((y) => `<i>${y}</i>`).join('')}</figcaption></figure>`
  const total = Object.values(todos).flat().filter((x) => x.fallas.length).length
  const html = `<!doctype html><meta charset="utf-8"><title>Hoja general · visita ${visita}</title>
<style>body{margin:0;padding:16px;background:#1b1b1f;color:#eee;font:13px/1.35 system-ui,sans-serif}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:22px 0 8px;color:#bbb}
.fila{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--a),1fr));gap:8px}figure{margin:0;border:2px solid transparent;border-radius:6px;overflow:hidden;background:#000}
figure.mal{border-color:#ff4d3d}img{display:block;width:100%}figcaption{padding:4px 6px;background:#26262b}figcaption i{display:block;color:#ff8d82;font-style:normal}p{margin:0;color:#aaa}</style>
<h1>Hoja general · visita ${visita}</h1><p>${total ? total + ' capturas con algo fuera de lugar, marcadas en rojo.' : 'Nada se sale en ningún tamaño.'}</p>
${Object.entries(todos).map(([t, fotos]) => `<h2>${t} · ${TAM[t].join(' × ')}</h2><div class="fila" style="--a:${TAM[t][0] > TAM[t][1] ? 230 : 130}px">${fotos.map(celda).join('')}</div>`).join('')}`
  fs.writeFileSync(`${raiz}/hoja-v${visita}.html`, html)

  // y una imagen por tamaño, para verla de un vistazo
  const h = await b.newPage({ viewport: { width: 1500, height: 800 } })
  for (const [t, fotos] of Object.entries(resumen)) {
    await h.goto('file://' + `${raiz}/hoja-v${visita}.html`)
    await h.evaluate((tt) => {
      const hs = [...document.querySelectorAll('h2')]
      hs.forEach((x) => {
        const mio = x.textContent.startsWith(tt + ' ·')
        x.style.display = mio ? '' : 'none'
        x.nextElementSibling.style.display = mio ? '' : 'none'
      })
    }, t)
    await h.waitForTimeout(500)
    await h.screenshot({ path: `${raiz}/hoja-v${visita}-${t}.png`, fullPage: true })
    const malas = fotos.filter((x) => x.fallas.length)
    console.log(`${t}: ${fotos.length} capturas, ${malas.length} con fallas${malas.length ? ' → ' + malas.map((x) => `${x.num} ${x.titulo}: ${x.fallas.join('; ')}`).join(' | ') : ''}`)
  }
  // un solo archivo, con las miniaturas adentro
  await h.goto('file://' + `${raiz}/hoja-v${visita}.html`)
  await h.evaluate(() => document.querySelectorAll('h2, .fila').forEach((x) => (x.style.display = '')))
  await h.waitForFunction(() => [...document.images].every((i) => i.complete))
  const completa = await h.evaluate(async () => {
    for (const img of document.images) {
      img.loading = 'eager'
      await img.decode().catch(() => {})
      const ancho = img.naturalWidth > img.naturalHeight ? 520 : 280
      const c = document.createElement('canvas')
      c.width = ancho
      c.height = Math.round((img.naturalHeight / img.naturalWidth) * ancho)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      img.src = c.toDataURL('image/jpeg', 0.72)
      img.removeAttribute('loading')
    }
    return '<!doctype html>' + document.documentElement.outerHTML
  })
  fs.writeFileSync(`${raiz}/hoja-v${visita}-completa.html`, completa)
  console.log('errores de consola:', errores.length ? [...new Set(errores)].join(' | ') : 0)
  await b.close()
})()
