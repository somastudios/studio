// Escribe los MIDI del logo sonoro de Soma: tres notas, tres propuestas.
//   node sonido/midi.mjs
import { writeFileSync } from 'node:fs'
const PPQ = 480
const vlq = (n) => {
  const b = [n & 0x7f]
  while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80)
  return b
}
/** notas: [nota MIDI, inicio en pulsos, duración en pulsos, fuerza] */
function midi(nombre, bpm, notas) {
  const ev = []
  for (const [n, t, d, v] of notas) ev.push([t, 0x90, n, v], [t + d, 0x80, n, 0])
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const us = Math.round(6e7 / bpm)
  const pista = [0, 0xff, 0x51, 3, us >> 16, (us >> 8) & 255, us & 255]
  let antes = 0
  for (const [t, st, n, v] of ev) {
    pista.push(...vlq(t - antes), st, n, v)
    antes = t
  }
  pista.push(0, 0xff, 0x2f, 0)
  const u32 = (n) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]
  const bytes = [0x4d, 0x54, 0x68, 0x64, ...u32(6), 0, 0, 0, 1, PPQ >> 8, PPQ & 255, 0x4d, 0x54, 0x72, 0x6b, ...u32(pista.length), ...pista]
  writeFileSync(new URL(`./${nombre}.mid`, import.meta.url), Uint8Array.from(bytes))
  console.log(nombre + '.mid')
}
const S = PPQ / 4 // semicorchea
// Re mayor. Re5 = 74, Fa#5 = 78, La5 = 81, Re6 = 86.
// 1 · «Se suelta»: dos notas juntas que toman vuelo y una que abre hacia arriba. Es el nudo que se abre.
midi('soma-1-se-suelta', 132, [[74, 0, S, 96], [76, S, S, 104], [86, 2 * S, 6 * S, 118]])
// 2 · «El punto»: la misma nota dos veces (el punto que cae y rebota) y la quinta, que se queda.
midi('soma-2-el-punto', 126, [[81, 0, S, 112], [81, 1.5 * S, S * 0.75, 84], [86, 3 * S, 6 * S, 116]])
// 3 · «En orden»: baja y descansa en la tónica. Tranquila, para el cartel y para «Gracias».
midi('soma-3-en-orden', 108, [[81, 0, 2 * S, 100], [78, 2 * S, 2 * S, 96], [74, 4 * S, 8 * S, 108]])
