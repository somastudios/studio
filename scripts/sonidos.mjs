// Mide y exporta los sonidos de Soma (src/core/sonido-recetas.js).
//
//   node scripts/sonidos.mjs                 los mide todos y dice cuál está mal
//   node scripts/sonidos.mjs --a <carpeta>   además deja los WAV, los MIDI y la hoja de tiempos
//
// Quien programa no los oye, así que se mide lo que sí se puede: que no truene al empezar ni al
// terminar, que no sature, que los tres juegos queden igual de fuertes, que afine en su nota y que
// no se pierda en la bocina de una tableta (que casi no toca nada debajo de 400 Hz).
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { SONIDOS, JUEGOS, MELODIAS, hace, fuerza, hz } from '../src/core/sonido-recetas.js'
import { wav, midi, pistas } from '../src/core/sonido-archivos.js'

const i = process.argv.indexOf('--a')
const carpeta = i > 0 ? process.argv[i + 1] : null
const guarda = (ruta, b) => {
  const r = join(carpeta, ruta)
  mkdirSync(dirname(r), { recursive: true })
  writeFileSync(r, b)
}

/** Cuánta energía hay justo en esa frecuencia (Goertzel) contra las de junto. */
function afina(x, f, sr, desde, hasta) {
  const p = (g) => {
    const c = 2 * Math.cos((2 * Math.PI * g) / sr)
    let [a, b] = [0, 0]
    for (let k = desde; k < hasta && k < x.length; k++) [a, b] = [x[k] + c * a - b, a]
    return a * a + b * b - c * a * b
  }
  let mejor = 0
  let en = 0
  for (let c = -60; c <= 60; c += 4) {
    const e = p(f * 2 ** (c / 1200))
    if (e > mejor) [mejor, en] = [e, c]
  }
  return en
}

const mal = []
const t0 = performance.now()
console.log('sonido    juego     dura   fuerza  pico   tableta  afina')
for (const id of Object.keys(SONIDOS)) {
  for (const juego of JUEGOS) {
    const s = hace(id, juego)
    const pico = 20 * Math.log10(s.izq.reduce((m, v) => Math.max(m, Math.abs(v)), 0))
    const db = fuerza(s.izq, s.der, s.sr)
    const tableta = fuerza(s.izq, s.der, s.sr, 400) - db
    // la última nota larga de la partitura, ya asentada
    const nota = SONIDOS[id].partitura.filter(([v, , , , x]) => v === 'nota' && x.t60 >= 0.5).sort((a, b) => b[3] - a[3])[0]
    const des = nota ? afina(s.izq, hz(nota[1]), s.sr, Math.round((nota[2] + 0.09) * s.sr), Math.round((nota[2] + 0.35) * s.sr)) : null
    const q = `${id}/${juego}`
    if (Math.abs(s.izq[0]) > 0.02) mal.push(`${q}: truena al empezar (${s.izq[0].toFixed(3)})`)
    if (Math.abs(s.izq.at(-1)) > 0.001) mal.push(`${q}: truena al terminar`)
    if (pico > -0.5) mal.push(`${q}: satura (pico ${pico.toFixed(1)} dB)`)
    if (Math.abs(db - SONIDOS[id].nivel) > 1.5) mal.push(`${q}: quedó en ${db.toFixed(1)} dB y va en ${SONIDOS[id].nivel}`)
    if (tableta < -6) mal.push(`${q}: en una tableta pierde ${(-tableta).toFixed(1)} dB`)
    if (des !== null && Math.abs(des) > 12) mal.push(`${q}: desafinado ${des} centésimas`)
    if ([...s.izq, ...s.der].some((v) => !Number.isFinite(v))) mal.push(`${q}: números rotos`)
    console.log(`${id.padEnd(9)} ${juego.padEnd(9)} ${(s.izq.length / s.sr).toFixed(2)} s ${db.toFixed(1).padStart(6)} ${pico.toFixed(1).padStart(6)} ${tableta.toFixed(1).padStart(7)} ${des === null ? '' : String(des).padStart(7)}`)
    if (carpeta) guarda(`wav/${juego}/${id}.wav`, wav(s.izq, s.der, s.sr))
  }
  if (carpeta) guarda(`midi/${id}.mid`, midi(pistas(SONIDOS[id].partitura)))
}
if (carpeta) for (const [k, p] of Object.entries(MELODIAS)) guarda(`midi/logo-${k}.mid`, midi(pistas(p)))
console.log(`\n${Object.keys(SONIDOS).length} sonidos × ${JUEGOS.length} juegos en ${Math.round(performance.now() - t0)} ms`)
console.log(mal.length ? 'MAL\n' + mal.join('\n') : 'Todo bien')
process.exit(mal.length ? 1 : 0)
