// Un .zip sin librerías. Los archivos van tal cual, sin comprimir: las fotos ya vienen comprimidas.

const TABLA = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (b) => {
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** zip([{ nombre: 'fotos/logo.png', datos: Uint8Array o texto }]) → Blob */
export function zip(partes, cuando = new Date()) {
  const e = new TextEncoder()
  const hora = (cuando.getHours() << 11) | (cuando.getMinutes() << 5) | (cuando.getSeconds() >> 1)
  const fecha = ((cuando.getFullYear() - 1980) << 9) | ((cuando.getMonth() + 1) << 5) | cuando.getDate()
  const cuerpo = []
  const indice = []
  let pos = 0
  for (const p of partes) {
    const nombre = e.encode(p.nombre)
    const datos = typeof p.datos === 'string' ? e.encode(p.datos) : p.datos
    // lo que llevan igual la ficha del archivo y la del índice; 0x0800: el nombre va en UTF-8
    const comun = new DataView(new ArrayBuffer(26))
    comun.setUint16(0, 20, true)
    comun.setUint16(2, 0x0800, true)
    comun.setUint16(6, hora, true)
    comun.setUint16(8, fecha, true)
    comun.setUint32(10, crc32(datos), true)
    comun.setUint32(14, datos.length, true)
    comun.setUint32(18, datos.length, true)
    comun.setUint16(22, nombre.length, true)
    cuerpo.push(new Uint8Array([0x50, 0x4b, 3, 4]), comun.buffer, nombre, datos)
    const cola = new DataView(new ArrayBuffer(14))
    cola.setUint32(10, pos, true)
    indice.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), comun.buffer, cola.buffer, nombre)
    pos += 30 + nombre.length + datos.length
  }
  const largo = indice.reduce((s, x) => s + x.byteLength, 0)
  const fin = new DataView(new ArrayBuffer(22))
  fin.setUint32(0, 0x06054b50, true)
  fin.setUint16(8, partes.length, true)
  fin.setUint16(10, partes.length, true)
  fin.setUint32(12, largo, true)
  fin.setUint32(16, pos, true)
  return new Blob([...cuerpo, ...indice, fin.buffer], { type: 'application/zip' })
}
