// pesa-mensajes.cjs [carpeta] [segundo]   cuánto cuesta cada cosa que se pinta: se apaga de a una y se ve cuánto baja
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, process.argv[2] || '../../docs/web/rediseno/mensajes'), SEG = +(process.argv[3] || 13.6), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' }
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.3 })
  if (process.env.SUAVE === '0') await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return g.call(this, t, t === 'webgl2' ? { ...o, antialias: false } : o) } })
  await p.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype, src = new WeakMap(), pr = new WeakMap(), ss = P.shaderSource, at = P.attachShader, up = P.useProgram, da = P.drawArrays
    P.shaderSource = function (o, t) { src.set(o, t); return ss.call(this, o, t) }
    P.attachShader = function (q, o) { const t = src.get(o) || '', n = /uniform sampler2DArray tA/.test(t) ? 'foto' : /uniform vec4 uL; out vec4 o; void main\(\) \{ float r/.test(t) ? 'luz' : /uniform float uA; out/.test(t) ? 'sombra' : /uniform vec3 uC, uCs/.test(t) ? 'caja' : /tT, tL/.test(t) ? 'tabla' : null; if (n) pr.set(q, n); return at.call(this, q, o) }
    window.__sin = ''; window.__n = {}; window.__gl = null
    P.useProgram = function (q) { window.__gl = this; this.__p = pr.get(q) || 'otro'; return up.call(this, q) }
    P.drawArrays = function (...a) { const k = this.__p; window.__n[k] = (window.__n[k] || 0) + 1; if (k === window.__sin) return; return da.apply(this, a) }
  })
  await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 60000 })
  const r = await p.evaluate(async (SEG) => {
    PICOS.paso(SEG, 30); const g = window.__gl, u = new Uint8Array(4), una = (n) => { const a = performance.now(); for (let i = 0; i < n; i++) { PICOS.pinta(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, u) } return (performance.now() - a) / n }
    una(6); window.__n = {}; una(1); const veces = { ...window.__n }, mitad = (n) => { const L = []; for (let i = 0; i < n; i++) L.push(una(1)); return L.sort((a, b) => a - b)[n >> 1] }, todo = mitad(25), o = [['todo', todo]]
    for (const k of Object.keys(veces)) { window.__sin = k; una(2); o.push([k, todo - mitad(15)]) } window.__sin = ''
    const j = performance.now(); g.__q = 1; return { o, veces, lienzo: [g.canvas.width, g.canvas.height] }
  }, SEG)
  console.log(r.lienzo.join('×'), r.o.map(([k, v]) => `${k} ${v.toFixed(1)} ms${r.veces[k] ? ` (${r.veces[k]})` : ''}`).join(' · ')); await b.close(); s.close()
})
