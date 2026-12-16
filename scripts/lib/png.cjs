// Leer una foto PNG y comparar dos, sin librerías. Sirve a `cambio.cjs` para decir qué pantallas
// cambiaron. Solo entiende lo que produce el navegador: 8 bits por canal, RGB o RGBA, sin entrelazar.
const zlib = require('zlib')
const fs = require('fs')

/** Devuelve { w, h, bpp, px } con los pixeles ya sin filtros. */
function leePng(archivo) {
  const buf = Buffer.isBuffer(archivo) ? archivo : fs.readFileSync(archivo)
  let p = 8
  let w = 0
  let h = 0
  let tipo = 0
  const idat = []
  while (p < buf.length) {
    const len = buf.readUInt32BE(p)
    const t = buf.toString('latin1', p + 4, p + 8)
    const d = buf.subarray(p + 8, p + 8 + len)
    if (t === 'IHDR') {
      w = d.readUInt32BE(0)
      h = d.readUInt32BE(4)
      tipo = d[9]
      if (d[8] !== 8 || d[12] !== 0 || (tipo !== 2 && tipo !== 6)) throw new Error('PNG que no sé leer (se esperaba RGB o RGBA de 8 bits, sin entrelazar)')
    } else if (t === 'IDAT') idat.push(d)
    else if (t === 'IEND') break
    p += 12 + len
  }
  const bpp = tipo === 6 ? 4 : 3
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const linea = w * bpp
  const px = Buffer.alloc(h * linea)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (linea + 1)]
    const src = y * (linea + 1) + 1
    const dst = y * linea
    for (let x = 0; x < linea; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0
      const b = y ? px[dst - linea + x] : 0
      let v = raw[src + x]
      if (f === 1) v += a
      else if (f === 2) v += b
      else if (f === 3) v += (a + b) >> 1
      else if (f === 4) {
        const c = x >= bpp && y ? px[dst - linea + x - bpp] : 0
        const pa = Math.abs(b - c)
        const pb = Math.abs(a - c)
        const pc = Math.abs(a + b - 2 * c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      px[dst + x] = v
    }
  }
  return { w, h, bpp, px }
}

/**
 * Compara dos fotos. Devuelve null si son iguales, o { pixeles, pct, caja: [x, y, ancho, alto] }
 * con cuántos pixeles cambian (más de `umbral` en algún canal) y el rectángulo que los encierra.
 */
function compara(fa, fb, { umbral = 12 } = {}) {
  const A = fs.readFileSync(fa)
  const B = fs.readFileSync(fb)
  if (A.equals(B)) return null
  const a = leePng(A)
  const b = leePng(B)
  if (a.w !== b.w || a.h !== b.h) return { pixeles: a.w * a.h, pct: 100, caja: [0, 0, b.w, b.h], tam: `${a.w}×${a.h} → ${b.w}×${b.h}` }
  let n = 0
  let x0 = a.w
  let y0 = a.h
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < a.h; y++) {
    for (let x = 0; x < a.w; x++) {
      const i = (y * a.w + x) * a.bpp
      const j = (y * b.w + x) * b.bpp
      if (Math.abs(a.px[i] - b.px[j]) > umbral || Math.abs(a.px[i + 1] - b.px[j + 1]) > umbral || Math.abs(a.px[i + 2] - b.px[j + 2]) > umbral) {
        n++
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (!n) return null
  return { pixeles: n, pct: +((100 * n) / (a.w * a.h)).toFixed(3), caja: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] }
}

module.exports = { leePng, compara }
