// Las imágenes que arma WhatsApp al pegar un enlace de Soma: public/<página>/tarjeta.png.
// Son las mismas para todos los negocios. Se corre a mano, solo si cambia lo que enseñan.
//   node scripts/tarjetas.cjs [para|propuesta|recibo|todas] [puerto]
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const [cual = 'todas', puerto = 5180] = process.argv.slice(2)
const ID = '4b1e2c3d-5a6f-4b7c-8d9e-0f1a2b3c4d5e'
const SIN_TEXTO = '.pa-texto, .pa-marca, .pa-sigue, .pr-previa, .cl-velo { display: none !important }'

const HACE = {
  // su cortina cerrada, con el letrero para él
  async para(p) {
    await p.goto(`http://localhost:${puerto}/para/`)
    await p.waitForSelector('.pa.ya')
    await p.addStyleTag({ content: SIN_TEXTO })
    await p.waitForTimeout(1100)
  },
  // ya abierta: el dueño enseña su sistema y el rótulo dice de qué se trata
  async propuesta(p) {
    await p.route('**/rest/v1/rpc/propuesta_ver', (r) => r.fulfill({ json: { id: ID, estado: 'presentada', negocio: 'Su propuesta', nicho: 'restaurante', incluye: ['Uno'], precio_mensual: 1, soma: null } }))
    await p.goto(`http://localhost:${puerto}/propuesta/#${ID}`)
    await p.waitForSelector('.pa.ya')
    for (let i = 0; i < 2; i++) (await p.click('.pa-sigue'), await p.waitForTimeout(1400))
    await p.addStyleTag({ content: SIN_TEXTO + ' #dot { display: none !important }' })
    await p.waitForTimeout(700)
  },
  // el papel, sin monto: el de cada quien está adentro
  async recibo(p) {
    await p.goto(`http://localhost:${puerto}/recibo/#cancelado`)
    await p.waitForLoadState('load')
    await p.evaluate(async () => {
      const { lienzo, sello } = await import('/src/recibo/papel.js')
      const { c: papel, m } = await lienzo({ texto: 'Gracias', concepto: 'Su pago está registrado', pagado: false }, 1640, { conSello: false })
      const x = papel.getContext('2d')
      x.globalCompositeOperation = 'multiply'
      const s = document.createElement('canvas')
      s.width = s.height = 104 * (1640 / 360) * 1.35
      const k = s.width / 104
      s.getContext('2d').scale(k, k)
      sello(s.getContext('2d'), 52, 52, { cuando: '' })
      x.drawImage(s, 288 - 60, m.yLinea - 62, 120, 120)
      const c = document.createElement('canvas')
      ;[c.width, c.height] = [4800, 1260]
      const y = c.getContext('2d')
      y.fillStyle = '#0b0b0f'
      y.fillRect(0, 0, 4800, 1260)
      y.translate(2376 + 1200, 760)
      y.rotate(-0.055)
      y.shadowColor = 'rgb(0 0 0 / 0.6)'
      y.shadowBlur = 60
      y.shadowOffsetY = 24
      y.drawImage(papel, -papel.width / 2, -560)
      const foto = new Image()
      foto.src = c.toDataURL()
      await foto.decode()
      foto.style.cssText = 'position:fixed;left:0;top:0;width:2400px;height:630px;max-width:none'
      document.body.replaceChildren(foto)
      document.body.style.opacity = 1
    })
    await p.waitForTimeout(200)
  },
}

;(async () => {
  const b = await chromium.launch()
  for (const n of cual === 'todas' ? Object.keys(HACE) : [cual]) {
    const salida = path.join(__dirname, `../public/${n}/tarjeta.png`)
    fs.mkdirSync(path.dirname(salida), { recursive: true })
    // el doble de ancho: la fachada va a tres cuartos de la pantalla y así queda al centro del recorte
    const p = await b.newPage({ viewport: { width: 2400, height: 630 }, deviceScaleFactor: 2 })
    p.on('pageerror', (e) => console.log(n, e.message))
    await HACE[n](p)
    await p.screenshot({ path: salida, clip: { x: 1188, y: 0, width: 1200, height: 630 } })
    await p.close()
    // a la mitad, para que las líneas queden limpias y pese poco
    execFileSync('python3', ['-c', `from PIL import Image; i=Image.open(${JSON.stringify(salida)}).convert('RGB').resize((1200,630),Image.LANCZOS); i.quantize(128,dither=0).save(${JSON.stringify(salida)},optimize=True)`])
    console.log(salida, Math.round(fs.statSync(salida).size / 1024) + ' KB')
  }
  await b.close()
})()
