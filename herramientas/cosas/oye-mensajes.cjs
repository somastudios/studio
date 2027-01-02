// oye-mensajes.cjs <sale.wav>   recorre la escena, apunta cada golpe y graba el boceto de sonido completo. También deja golpes.json
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const D = path.resolve(__dirname, '../../docs/web/rediseno/mensajes'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json' }, TOCA = JSON.parse(process.argv[3] || '[[5.9, "hola"], [8.9, "info"], [20.0, "papel"], [21.0, "papel"], [23.8, "si"], [38.2, "gato"], [40.3, "gato"], [42.5, "gato"]]'), DUR = +(process.argv[4] || 45)
const s = http.createServer((q, r) => { const f = path.join(D, q.url.split(/[?#]/)[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(b) }) }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://localhost:${s.address().port}/#pasos`); await p.waitForFunction(() => window.PICOS, null, { timeout: 40000 })
  const r = await p.evaluate(async ([TOCA, DUR]) => {
    const G = []; addEventListener('picos', (e) => G.push({ t: PICOS.E.t, ...e.detail }))
    const toca = (id) => { const c = id === 'papel' ? PICOS.E.papel : id === 'gato' ? { b: [...document.querySelectorAll('#toca button')].find((b) => b.textContent === 'El gato') } : PICOS.cajas.find((c) => c.id === id && c.b); if (!c || !c.b) return G.push({ t: PICOS.E.t, que: 'FALTA', id }); if (id === 'si' || id === 'no') { c.b.dispatchEvent(new PointerEvent('pointerdown')); c.b.click() } else c.b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })) }
    const pinta = PICOS.pinta
    for (let n = 1; n <= DUR * 30; n++) { PICOS.paso(1 / 30, 60); for (const [t, id] of TOCA) if (Math.abs(n / 30 - t) < 1 / 60) toca(id) }
    const a = await Sonido.graba(G, DUR), L = a.getChannelData(0), R = a.getChannelData(1), o = new Int16Array(L.length * 2)
    for (let i = 0; i < L.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767 }
    let s = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768))
    return { G, sr: a.sampleRate, d: btoa(s) }
  }, [TOCA, DUR])
  const d = Buffer.from(r.d, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.sr, 24); h.writeUInt32LE(r.sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40)
  fs.writeFileSync(process.argv[2], Buffer.concat([h, d])); fs.writeFileSync(process.argv[2].replace('.wav', '.json'), JSON.stringify(r.G))
  const c = {}; for (const g of r.G) c[g.que] = (c[g.que] || 0) + 1; console.log(JSON.stringify(c)); console.log(r.G.filter((g) => ['silencio', 'posa', 'desdobla', 'si', 'azul', 'canica', 'guarda', 'apaga', 'FALTA'].includes(g.que)).map((g) => `${g.que} ${g.t.toFixed(2)}`).join(' · ')); await b.close(); s.close()
})
