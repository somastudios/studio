// Lo que se ve en los celulares mientras en cada corto se cuenta cómo es hoy: la pantalla bloqueada con los mensajes que
// nadie ha contestado. Van pegadas en el video porque ahí el celular se mueve (herramientas/3d/cortos_hojas.py).
//   node herramientas/anillo/cortos_pantallas.cjs <carpeta de salida>
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const RAIZ = path.join(__dirname, '..', '..'), sale = process.argv[2]
const letra = fs.readFileSync(path.join(RAIZ, 'src/web/letra/soma-orbita.woff2')).toString('base64')
const formas = fs.readFileSync(path.join(RAIZ, 'src/web/motor/formas.js'), 'utf8').replace(/^export /gm, '')

;(async () => {
  fs.mkdirSync(sale, { recursive: true })
  const b = await chromium.launch(), p = await b.newPage()
  await p.setContent(`<style>@font-face{font-family:'Soma Orbita';src:url(data:font/woff2;base64,${letra})}</style><p style="font-family:'Soma Orbita'">hola</p>`)
  await p.evaluate(() => document.fonts.load('80px "Soma Orbita"'))
  const l = await p.evaluate((formas) => {
    const { M: MODELOS, forma } = new Function(`${formas};return { M, forma }`)()
    const W = 640, M = 52, fuera = {}
    const haz = (nombre, modelo, dibuja) => {
      const c = document.createElement('canvas'), H = Math.round(W * forma(modelo)), x = c.getContext('2d'), q = MODELOS[modelo], mm = W / (q.w - 2 * q.aro - 2 * q.bisel[0])
      c.width = W
      c.height = H
      const caja = (a, b, w, h, r, color) => ((x.fillStyle = color), x.beginPath(), x.roundRect(a, b, w, h, r), x.fill())
      const T = {
        H,
        caja,
        letra(t, a, b, s, color, { al = 'left', max = 0, aire = -0.02 } = {}) {
          x.font = `${s}px "Soma Orbita"`
          x.letterSpacing = `${aire * s}px`
          if (max && x.measureText(t).width > max) x.font = `${(s *= max / x.measureText(t).width)}px "Soma Orbita"`
          x.fillStyle = color
          x.textAlign = al
          x.fillText(t, a, b)
        },
        parte(t, s, w) {
          x.font = `${s}px "Soma Orbita"`
          x.letterSpacing = `${-0.02 * s}px`
          const r = ['']
          for (const p of t.split(' ')) {
            const q = r[r.length - 1] ? `${r[r.length - 1]} ${p}` : p
            if (x.measureText(q).width > w) r.push(p)
            else r[r.length - 1] = q
          }
          return r
        },
      }
      dibuja(T)
      caja(W / 2 - 105, H - 24, 210, 10, 5, '#ffffffcc')
      // la muesca de cada modelo
      x.fillStyle = '#000'
      x.beginPath()
      if (q.muesca === 1) x.roundRect(W / 2 - 9.6 * mm, (5.9 - 2.75) * mm, 19.2 * mm, 5.5 * mm, 2.75 * mm)
      else if (q.muesca === 2) x.roundRect(W / 2 - 15.6 * mm, -9, 31.2 * mm, 6 * mm + 9, 3 * mm)
      else if (q.muesca === 3) x.arc(W / 2, 4.6 * mm, 1.75 * mm, 0, 7)
      x.fill()
      // las esquinas redondas
      x.globalCompositeOperation = 'destination-in'
      x.beginPath()
      x.roundRect(0, 0, W, H, q.rp * mm)
      x.fill()
      fuera[nombre] = c.toDataURL('image/png')
    }
    /** La pantalla bloqueada: la hora en grande y, abajo, lo que ha ido llegando. */
    const bloqueada = (hora, avisos, fondo = '#101218') => (T) => {
      T.caja(-2, -2, W + 4, T.H + 4, 0, fondo)
      T.letra(hora, W / 2, 330, 208, '#fff', { al: 'center', max: W - 110, aire: -0.045 })
      let y = T.H - 92
      for (const { t, c = '#f3f0e8', n = '#101218' } of [...avisos].reverse()) {
        const r = T.parte(t, 56, W - 2 * M - 26), h = r.length * 62 + 58
        y -= h
        T.caja(M - 20, y, W - 2 * M + 40, h, 42, c)
        r.forEach((s, i) => T.letra(s, M + 12, y + 74 + i * 62, 56, n))
        y -= 18
      }
    }
    const m = ['¿Siguen abiertos?', '¿Hola?', '¿Hay de pastor?', 'Ya pedí en otro lado'].map((t) => ({ t }))
    m[3].c = '#e3241d'
    m[3].n = '#fff'
    for (let i = 1; i <= 4; i++) haz(`taqueria-m${i}`, 'pro17', bloqueada('11:48', m.slice(0, i)))
    for (const [i, h] of ['10:00', '10:10', '10:20', '10:30'].entries()) haz(`barberia-b${i}`, 'base15', bloqueada(h, [{ t: '10:00 Luis', c: '#7ccaff', n: '#04203a' }, ...(i === 3 ? [{ t: 'No llegó', c: '#e3241d', n: '#fff' }] : [])]))
    for (const [i, t] of ['¿Dónde quedó la llave?', 'No prende la plancha', '¿A qué hora abrimos?'].entries()) haz(`buro-n${i + 1}`, 'base13', bloqueada('10:30', [{ t }]))
    // el mostrador, después: las tres cosas de la libreta, ya en su renglón
    const lista = (pago) => (T) => {
      T.caja(-2, -2, W + 4, T.H + 4, 0, '#0a4bff')
      T.letra('Hoy', M, 214, 118, '#fff', { aire: -0.035 })
      ;[['lo que debe Beto', pago ? 'pagado' : '$180', pago], ['la cita de las 5', 'confirmada', 1], ['si queda leche', 'quedan 6', 1]].forEach(([a, s, si], i) => {
        const y = 288 + i * 262
        T.caja(M - 20, y, W - 2 * M + 40, 238, 44, si ? '#ffffff' : '#ffc629')
        T.letra(a, M + 14, y + 92, 55, '#0a1230', { max: W - 2 * M - 26 })
        T.letra(s, M + 14, y + 184, 80, '#0a4bff', { max: W - 2 * M - 26, aire: -0.03 })
      })
      if (pago) {
        T.caja(M - 28, T.H - 250, W - 2 * M + 56, 168, 46, '#101218')
        T.letra('Beto ya pagó', M + 14, T.H - 146, 66, '#fff', { max: W - 2 * M - 20 })
      }
    }
    haz('cel-0', 'pro17', lista(0))
    haz('cel-1', 'pro17', lista(1))
    return fuera
  }, formas)
  for (const [n, d] of Object.entries(l)) fs.writeFileSync(path.join(sale, `${n}.png`), Buffer.from(d.split(',')[1], 'base64'))
  await b.close()
  console.log(Object.keys(l).length, 'pantallas en', sale)
})()
