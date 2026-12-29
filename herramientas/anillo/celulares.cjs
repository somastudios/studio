// Las pantallas de los celulares del anillo, cada una con la forma del modelo que la trae: con su hora, su
// señal y su batería. Usa los mismos dibujos que `pantallas.cjs`.
//   node herramientas/anillo/celulares.cjs <carpeta de salida>
//   python herramientas/anillo/atlas_celulares.py <esa carpeta> public/web
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const { P, CSS, COLOR, RAIZ } = require('./pantallas.cjs')
const SALE = process.argv[2]
fs.mkdirSync(SALE, { recursive: true })

// ruta en Studio · modelo · marco · espalda · hora · señas
const L = [
  ['comandero/mesas', 'galaxia', '#9db8cf', '#bcd6ea', '2:41'],
  ['pedidos/mostrador', 'base16', '#4a5fd0', '#6f84ee', '1:15'],
  ['catalogo/menu', 'pixel', '#d8cbb8', '#ece3d4', '1:58'],
  ['fila/turno', 'viejo', '#1a1b1e', '#26272b', '11:20'],
  ['pedidos/cliente', 'ultra', '#8d8a85', '#a9a59e', '8:52'],
  ['presencia/resenas', 'once', '#bfe3cf', '#cfeedd', '6:07'],
  ['caja/propinas', 'redmi', '#15161a', '#1b1d24', '11:46'],
  ['salon/mapa', 'base15', '#e7b9bf', '#f2c9ce', '9:30'],
  ['whatsapp/auto', 'pro17', '#d8622a', '#e26a2e', '11:48'],
  ['agenda/anticipo', 'moto', '#3b5d4a', '#2f6a4f', '4:05'],
  ['whatsapp/recordatorio', 'galaxia', '#2a2c33', '#30333c', '7:00', { roto: 1 }],
  ['entregas/rastreo', 'base13', '#ff7fb0', '#ff8fbb', '12:22', { funda: 2.4 }],
  ['agenda/reservar', 'pixel', '#2b2d31', '#34363b', '10:03'],
  ['caja/link', 'ocho', '#d9bfa0', '#ead9c4', '5:31'],
  ['fila/pantalla', 'pro17', '#2b3a63', '#32446f', '12:10'],
  ['lealtad/tarjeta', 'redmi', '#8fc7a6', '#9fd7b6', '3:18'],
  ['comandero/cuenta', 'ultra', '#2e2c3a', '#3a3650', '10:40'],
  ['agenda/espera', 'once', '#cdbfe8', '#d9cdf2', '4:12'],
  ['catalogo/tienda', 'base16', '#f0a7c4', '#f7b8d1', '9:09'],
  ['comandero/solicitudes', 'moto', '#c8562f', '#d2603a', '3:44'],
  ['agenda/calendario', 'base15', '#a9c2d8', '#c3d8ea', '9:02'],
  ['caja/corte', 'pixel', '#b9d8c2', '#cbe6d3', '11:55'],
  ['inventario/existencias', 'galaxia', '#101115', '#181a20', '7:35'],
  ['whatsapp/reporte', 'base13', '#b3121d', '#c11522', '10:30'],
]
const barra = (hora, viejo) => `<div class="bar${viejo ? ' vi' : ''}"><b>${hora}</b><span><svg viewBox="0 0 78 26"><path d="M1 18h5v7H1zM9 13h5v12H9zM17 8h5v17h-5zM25 2h5v23h-5z"/><rect x="39" y="4" width="33" height="19" rx="6" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="42.6" y="7.6" width="${18 + (hora.length * 7) % 9}" height="11.8" rx="3"/><path d="M74 10v7c2.4-.6 2.4-6.4 0-7z"/></svg></span></div>`
const MAS = `body{position:relative}.v .p{padding:86px 34px 54px}.v .p.vi{padding-top:62px}.bar{position:absolute;inset:0 0 auto;height:56px;padding:0 26px 0 32px;display:flex;align-items:center;justify-content:space-between;font-size:25px;z-index:3;letter-spacing:0}.bar b{font-weight:400}.bar svg{width:64px;display:block;fill:currentColor}.bar.vi{height:36px;font-size:20px;padding:0 14px}.bar.vi svg{width:50px}.ind{position:absolute;left:50%;bottom:13px;width:132px;height:7px;margin-left:-66px;border-radius:9px;background:currentColor;opacity:.85;z-index:3}.v .li{font-size:46px}.v .p>h1{font-size:46px}`

;(async () => {
  const { forma } = await import('../../src/web/motor/formas.js')
  const nombres = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(RAIZ, 'public/web/pantallas.json'), 'utf8')).map((s) => [s.ruta, s.t]))
  const f = fs.readFileSync(path.join(RAIZ, 'src/web/letra/soma-orbita.woff2')).toString('base64')
  const b = await chromium.launch(), cola = [...L]
  await Promise.all([0, 1, 2].map(async () => {
    const p = await b.newPage({ deviceScaleFactor: 1.2 })
    await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${f})}${CSS}${MAS}</style><body><div id="bar"></div><div id="z"></div><i class="ind"></i>`)
    while (cola.length) {
      const [ruta, m, , , hora] = cola.shift(), [, , color, letrero, acostada, parada] = P.find((x) => x[0] === ruta)
      const w = 400, h = Math.round(w * forma(m)), viejo = m === 'ocho' || m === 'viejo'
      await p.setViewportSize({ width: w, height: h })
      await p.evaluate(async ([w, h, c, letrero, html, bar, viejo]) => {
        const s = document.body.style
        s.setProperty('--w', w + 'px'), s.setProperty('--h', h + 'px'), s.setProperty('--b', c[0]), s.setProperty('--f', c[1])
        document.body.className = 'v'
        document.getElementById('bar').innerHTML = bar
        document.querySelector('.ind').style.display = viejo ? 'none' : ''
        document.getElementById('z').outerHTML = `<div id="z" class="p${viejo ? ' vi' : ''}">${letrero ? `<h1>${letrero}</h1>` : ''}<div style="${letrero ? '' : 'flex:1'}">${html}</div></div>`
        await document.fonts.ready
      }, [w, h, COLOR[color], letrero, parada || acostada, barra(hora, viejo), viejo])
      await p.screenshot({ path: path.join(SALE, ruta.replace('/', '-') + '.png') })
    }
  }))
  await b.close()
  fs.writeFileSync(path.join(SALE, 'lista.json'), JSON.stringify(L.map(([ruta, m, marco, espalda, , mas]) => ({ ruta, t: nombres[ruta], m, marco, espalda, ...mas, color: COLOR[P.find((x) => x[0] === ruta)[2]][0] }))))
  console.log(L.length, 'pantallas')
})()
