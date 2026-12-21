// De la bitácora de la app (qué sonido tocó y en qué segundo) a una pista de audio.
import { hace, SONIDOS, MELODIAS } from '../../src/core/sonido-recetas.js'
import { ELECCION } from '../../src/content/sonidos.js'
import { wav } from '../../src/core/sonido-archivos.js'

/** eventos: [{ id, t, vol, tono }] en segundos → un WAV estéreo de `seg` segundos. */
export function mezcla(eventos, seg, { juego = ELECCION.juego, aparte = ELECCION.aparte, melodia = ELECCION.melodia } = {}) {
  const sr = 44100
  const n = Math.round(seg * sr)
  const [L, R] = [new Float32Array(n), new Float32Array(n)]
  const hechos = {}
  for (const { id, t, vol = 1, tono = 0 } of eventos) {
    const s = (hechos[id] ||= hace(id, aparte[id] || juego, { partitura: id === 'logo' ? MELODIAS[melodia] : SONIDOS[id].partitura }))
    const v = 2 ** (tono / 12)
    const d = Math.round(t * sr)
    const m = Math.floor((s.izq.length - 1) / v)
    for (let i = Math.max(0, -d); i < m && i + d < n; i++) {
      const p = i * v
      const e = Math.floor(p)
      L[i + d] += vol * (s.izq[e] + (s.izq[e + 1] - s.izq[e]) * (p - e))
      R[i + d] += vol * (s.der[e] + (s.der[e + 1] - s.der[e]) * (p - e))
    }
  }
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i])
    R[i] = Math.tanh(R[i])
  }
  return wav(L, R, sr)
}
