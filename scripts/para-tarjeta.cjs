// La imagen que arma WhatsApp al pegar el enlace de la página del dueño: public/para/tarjeta.png.
// Es la misma para todos los negocios. Se corre a mano, solo si cambia la fachada de la despedida.
//   node scripts/para-tarjeta.cjs [puerto]
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const path = require('path')
const salida = path.join(__dirname, '../public/para/tarjeta.png')

;(async () => {
  const b = await chromium.launch()
  // el doble de ancho: la fachada va a tres cuartos de la pantalla y así queda al centro del recorte
  const p = await b.newPage({ viewport: { width: 2400, height: 630 }, deviceScaleFactor: 2 })
  await p.goto(`http://localhost:${process.argv[2] || 5180}/para/`)
  await p.waitForSelector('.pa.ya')
  await p.addStyleTag({ content: '.pa-texto, .pa-marca, .pa-sigue, .cl-velo { display: none !important }' })
  await p.waitForTimeout(1100)
  await p.screenshot({ path: salida, clip: { x: 1188, y: 0, width: 1200, height: 630 } })
  await b.close()
  // a la mitad, para que las líneas queden limpias y pese poco
  execFileSync('python3', ['-c', `from PIL import Image; i=Image.open(${JSON.stringify(salida)}).convert('RGB').resize((1200,630),Image.LANCZOS); i.quantize(128,dither=0).save(${JSON.stringify(salida)},optimize=True)`])
  console.log(salida, Math.round(require('fs').statSync(salida).size / 1024) + ' KB')
})()
