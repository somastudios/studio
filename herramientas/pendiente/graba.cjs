// graba.cjs hoja t1,t2,… sale.png [columnas]  ·  graba.cjs video sale.mp4 [fps]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process')
const [, , que, a, b, c] = process.argv
;(async () => {
  const br = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] })
  const abre = async () => { const p = await br.newPage({ viewport: { width: 540, height: 1170 } }); p.on('pageerror', (e) => console.log('error', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 160))); await p.goto('file://' + path.join(__dirname, 'pelicula.html')); return [p, await p.evaluate(() => lista())] }
  const D = path.join(__dirname, 'sale', que === 'hoja' ? 'hoja' : 'cuadros'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D)
  const uno = async (p, t, f) => { const d = await p.evaluate((t) => { dibuja(t); return cv.toDataURL('image/jpeg', 0.93) }, t); fs.writeFileSync(f, Buffer.from(d.slice(23), 'base64')) }
  if (que === 'hoja') {
    const [p, l] = await abre(); console.log(JSON.stringify(l.escenas), l.dura, 'faltan:', l.faltan)
    const ts = a.split(',').map(Number); for (const [i, t] of ts.entries()) await uno(p, t, path.join(D, String(i).padStart(3, '0') + '.jpg'))
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(D, '%03d.jpg'), '-vf', `scale=270:-1,tile=${c || 6}x${Math.ceil(ts.length / (c || 6))}:padding=8:color=0x555555`, '-frames:v', '1', b])
  } else {
    const fps = +(b || 24), N = 3, pg = await Promise.all(Array.from({ length: N }, abre)), n = Math.floor(pg[0][1].dura * fps)
    await Promise.all(pg.map(async ([p], k) => { for (let i = k; i < n; i += N) await uno(p, i / fps, path.join(D, String(i).padStart(5, '0') + '.jpg')) }))
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(D, '%05d.jpg'), '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', a]); console.log(n, 'cuadros')
  }
  await br.close()
})()
