// Un PDF de puro texto en hoja carta, sin librerías: lo justo para un acuerdo de una página. Usa la
// Helvetica que ya trae cualquier lector, así que pesa unos 4 KB y se manda por WhatsApp como archivo.

const ANCHO = 612
const ALTO = 792
const LADO = 58
const UTIL = ANCHO - LADO * 2

/** Lo que mide cada letra en Helvetica (r) y Helvetica negrita (b), del carácter 32 al 255. */
const LETRAS = {
  r: (
    '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 ' +
    '667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 ' +
    '222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 ' +
    '350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 ' +
    '333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 ' +
    '722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 ' +
    '556 500'
  ).split(' '),
  b: (
    '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 ' +
    '667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 ' +
    '278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 ' +
    '350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 ' +
    '333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 ' +
    '722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 ' +
    '611 556'
  ).split(' '),
}

/** Los signos que no están donde en Unicode: el PDF los guarda con el código de Windows. */
const RAROS = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 }
const codigo = (c) => RAROS[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63)
const mide = (s, f, t) => ([...s].reduce((n, c) => n + Number(LETRAS[f][codigo(c) - 32] ?? 556), 0) * t) / 1000
const escrito = (s) => [...s].map((c) => String.fromCharCode(codigo(c))).join('').replace(/[\\()]/g, '\\$&')

/** Un párrafo partido en renglones que caben en `ancho`. Los espacios duros no se parten. */
export function renglones(texto, f, t, ancho) {
  const van = []
  let r = ''
  for (const p of String(texto).split(' ')) {
    const con = r ? `${r} ${p}` : p
    if (r && mide(con, f, t) > ancho) {
      van.push(r)
      r = p
    } else r = con
  }
  return r ? [...van, r] : van
}

/** La marca de Soma: el aro con su punto. */
function marca(x, y, r) {
  const k = 0.5523 * r
  const aro = (cx, cy, a, b) => `${cx + a} ${cy} m ${cx + a} ${cy + b} ${cx + b} ${cy + a} ${cx} ${cy + a} c ${cx - b} ${cy + a} ${cx - a} ${cy + b} ${cx - a} ${cy} c ${cx - a} ${cy - b} ${cx - b} ${cy - a} ${cx} ${cy - a} c ${cx + b} ${cy - a} ${cx + a} ${cy - b} ${cx + a} ${cy} c`
  return `0.07 0.07 0.08 RG 2.4 w ${aro(x, y, r, k)} S 0.13 0.435 1 rg ${aro(x, y, r * 0.36, k * 0.36)} f`
}

/** Acomoda los bloques con la letra a `t` puntos. Regresa las hojas, cada una con sus renglones. */
function acomoda(bloques, t) {
  const hojas = [[]]
  let y = ALTO - 58
  const alto = t * 1.38
  const cabe = (n) => {
    if (y - n >= 52) return
    hojas.push([])
    y = ALTO - 58
  }
  const pon = (s, x, f, tam, gris = 0.1) => hojas.at(-1).push(`BT /${f === 'b' ? 'F2' : 'F1'} ${tam.toFixed(2)} Tf ${gris} ${gris} ${gris} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${escrito(s)}) Tj ET`)
  for (const b of bloques) {
    if (b.titulo) {
      hojas.at(-1).push(marca(LADO + 10, y + 2, 10))
      y -= 34
      pon(b.titulo, LADO, 'b', 21, 0.07)
      y -= 8
    } else if (b.sub) {
      for (const r of renglones(b.sub, 'r', t + 0.6, UTIL)) (y -= alto), pon(r, LADO, 'r', t + 0.6, 0.35)
      y -= 6
    } else if (b.h) {
      cabe(alto * 3)
      y -= alto + t * 0.72
      pon(b.h, LADO, 'b', t + 0.7, 0.07)
      y -= 1.5
    } else if (b.p) {
      for (const r of renglones(b.p, 'r', t, UTIL)) cabe(alto), (y -= alto), pon(r, LADO, 'r', t, 0.18)
    } else if (b.li) {
      for (const x of b.li) renglones(x, 'r', t, UTIL - 14).forEach((r, i) => (cabe(alto), (y -= alto), i || pon('•', LADO + 2, 'r', t, 0.35), pon(r, LADO + 14, 'r', t, 0.18)))
    } else if (b.firmas) {
      const w = (UTIL - 36) / b.firmas.length
      cabe(92)
      y -= 62
      b.firmas.forEach((_, i) => hojas.at(-1).push(`0.45 0.45 0.45 RG 0.7 w ${LADO + i * (w + 36)} ${y.toFixed(2)} m ${LADO + i * (w + 36) + w} ${y.toFixed(2)} l S`))
      for (const k of [0, 1]) (y -= alto), b.firmas.forEach((x, i) => x[k] && pon(x[k], LADO + i * (w + 36), k ? 'r' : 'b', t, k ? 0.35 : 0.1))
    }
  }
  return hojas
}

/** Arma el archivo. Prueba letras cada vez más chicas para que quepa en una hoja; si no, usa dos. */
export function pdf(bloques, { nombre = 'Documento' } = {}) {
  let hojas = null
  for (let t = 10.6; t >= 8.8 && hojas?.length !== 1; t -= 0.2) hojas = acomoda(bloques, t)
  if (hojas.length > 1) hojas = acomoda(bloques, 10.4)
  const n = hojas.length
  const obj = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (es-MX) >>',
    `<< /Type /Pages /Count ${n} /Kids [${hojas.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title (${escrito(nombre)}) /Author (Soma) >>`,
    ...hojas.flatMap((h, i) => {
      const s = h.join('\n')
      return [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`]
    }),
  ]
  let s = '%PDF-1.4\n'
  const donde = obj.map((o, i) => {
    const d = s.length
    s += `${i + 1} 0 obj\n${o}\nendobj\n`
    return d
  })
  const x = s.length
  s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${donde.map((d) => `${String(d).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF`
  return new Blob([Uint8Array.from(s, (c) => c.charCodeAt(0))], { type: 'application/pdf' })
}
