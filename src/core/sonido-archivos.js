// Archivos de audio y de música hechos a mano, sin librerías: WAV de 24 bits, MIDI con una pista
// por voz, y un ZIP sin comprimir para bajarlo todo junto. Sirve en Node y en el navegador.

const letras = (s) => [...s].map((c) => c.charCodeAt(0))

/** Dos Float32Array → WAV estéreo de 24 bits. */
export function wav(izq, der, sr = 44100) {
  const n = izq.length
  const b = new Uint8Array(44 + n * 6)
  const v = new DataView(b.buffer)
  b.set(letras('RIFF'), 0)
  v.setUint32(4, 36 + n * 6, true)
  b.set(letras('WAVEfmt '), 8)
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 2, true)
  v.setUint32(24, sr, true)
  v.setUint32(28, sr * 6, true)
  v.setUint16(32, 6, true)
  v.setUint16(34, 24, true)
  b.set(letras('data'), 36)
  v.setUint32(40, n * 6, true)
  for (let i = 0, p = 44; i < n; i++)
    for (const c of [izq, der]) {
      const x = Math.round(Math.max(-1, Math.min(1, c[i])) * 8388607)
      b[p++] = x & 255
      b[p++] = (x >> 8) & 255
      b[p++] = (x >> 16) & 255
    }
  return b
}

const PPQ = 480
const vlq = (n) => {
  const b = [n & 0x7f]
  while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80)
  return b
}
const u32 = (n) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]
/** Pistas [{ nombre, notas: [[nota, segundo, dura, fuerza 0–1]] }] → archivo MIDI. */
export function midi(pistas, bpm = 120) {
  const tic = (s) => Math.round((s * bpm * PPQ) / 60)
  const us = Math.round(6e7 / bpm)
  const trozo = (bytes) => [...letras('MTrk'), ...u32(bytes.length + 4), ...bytes, 0, 0xff, 0x2f, 0]
  const todo = [trozo([0, 0xff, 0x51, 3, us >> 16, (us >> 8) & 255, us & 255])]
  pistas.forEach(({ nombre, notas }, canal) => {
    const ev = []
    for (const [n, en, dura, f] of notas) {
      ev.push([tic(en), 1, 0x90 | canal, n, Math.max(1, Math.min(127, Math.round(f * 120)))])
      ev.push([Math.max(tic(en) + 1, tic(en + dura)), 0, 0x80 | canal, n, 0])
    }
    ev.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const t = letras(nombre)
    const b = [0, 0xff, 0x03, t.length, ...t]
    let antes = 0
    for (const [en, , ...x] of ev) {
      b.push(...vlq(en - antes), ...x)
      antes = en
    }
    todo.push(trozo(b))
  })
  return Uint8Array.from([...letras('MThd'), ...u32(6), 0, 1, 0, todo.length, PPQ >> 8, PPQ & 255, ...todo.flat()])
}

/** Lo que dura cada nota escrita: lo suyo si lo dice, si no un golpe corto. */
const DURA = { golpe: 0.06, puerta: 0.12 }
/** Una partitura de sonido-recetas.js → pistas, una por voz. */
export function pistas(partitura) {
  const voces = new Map()
  for (const [voz, n, en, f, x = {}] of partitura) {
    if (!voces.has(voz)) voces.set(voz, [])
    voces.get(voz).push([n, en, x.seg || x.t60 || DURA[voz] || 0.2, f])
  }
  return [...voces].map(([nombre, notas]) => ({ nombre, notas }))
}

let tabla = null
function crc(b) {
  tabla ||= Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = tabla[(c ^ b[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
/** [[ruta, Uint8Array | texto]] → ZIP sin comprimir. */
export function zip(archivos) {
  const enc = new TextEncoder()
  const partes = []
  const indice = []
  let pos = 0
  for (const [ruta, dato] of archivos) {
    const d = typeof dato === 'string' ? enc.encode(dato) : dato
    const r = enc.encode(ruta)
    // versión 2.0, nombres en UTF-8, sin comprimir, 1 de enero de 2026
    const comun = [20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0x5c]
    const cab = new Uint8Array(30 + r.length)
    const v = new DataView(cab.buffer)
    v.setUint32(0, 0x04034b50, true)
    cab.set(comun, 4)
    v.setUint32(14, crc(d), true)
    v.setUint32(18, d.length, true)
    v.setUint32(22, d.length, true)
    v.setUint16(26, r.length, true)
    cab.set(r, 30)
    const ind = new Uint8Array(46 + r.length)
    const w = new DataView(ind.buffer)
    w.setUint32(0, 0x02014b50, true)
    w.setUint16(4, 20, true)
    ind.set(cab.subarray(4, 30), 6)
    w.setUint32(42, pos, true)
    ind.set(r, 46)
    partes.push(cab, d)
    indice.push(ind)
    pos += cab.length + d.length
  }
  const tam = indice.reduce((a, x) => a + x.length, 0)
  const fin = new Uint8Array(22)
  const f = new DataView(fin.buffer)
  f.setUint32(0, 0x06054b50, true)
  f.setUint16(8, archivos.length, true)
  f.setUint16(10, archivos.length, true)
  f.setUint32(12, tam, true)
  f.setUint32(16, pos, true)
  const o = new Uint8Array(pos + tam + 22)
  let p = 0
  for (const x of [...partes, ...indice, fin]) {
    o.set(x, p)
    p += x.length
  }
  return o
}
