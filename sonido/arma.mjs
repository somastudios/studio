// Arma la página para elegir los sonidos: mete el motor de la app en pagina.html y le junta los
// clips con su hoja de tiempos.
//
//   node sonido/arma.mjs <carpeta> [--solo-pagina]
//
// La carpeta debe traer clips/<id>.mp4 y clips/<id>.json, que salen de:
//   node scripts/video.cjs <estado> <carpeta>/clips/<id>.mp4 --dur 7 --pasos "…" --sonido madera
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) throw new Error('Falta la carpeta')
const CLIPS = [
  ['intro', 'La intro'],
  ['nombre', 'Su nombre'],
  ['puerta', 'La puerta'],
  ['respuestas', 'Sí, a veces, no'],
  ['resuelto', 'Ya resuelto'],
  ['cita', 'La cita'],
  ['gracias', 'Gracias'],
]
const aqui = (f) => new URL(f, import.meta.url)
const modulo = (f) => readFileSync(aqui(f), 'utf8').replace(/^export (const|function)/gm, '$1').replace(/^import .*\n/gm, '')
mkdirSync(join(dir, 'pagina/clips'), { recursive: true })
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a])
const clips = CLIPS.map(([id, nombre]) => {
  const de = join(dir, 'clips', id)
  const a = join(dir, 'pagina/clips', id)
  if (!process.argv.includes('--solo-pagina')) ff('-i', `${de}.mp4`, '-an', '-vf', 'scale=1024:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${a}.mp4`)
  const seg = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${a}.mp4`])
  return { id, nombre, seg, src: `clips/${id}.mp4`, suena: JSON.parse(readFileSync(`${de}.json`, 'utf8')) }
})
const html = readFileSync(aqui('pagina.html'), 'utf8')
  .replace('/*RECETAS*/', () => modulo('../src/core/sonido-recetas.js'))
  .replace('/*ARCHIVOS*/', () => modulo('../src/core/sonido-archivos.js'))
  .replace('/*CLIPS*/[]', () => JSON.stringify(clips))
writeFileSync(join(dir, 'pagina/sonidos-de-soma.html'), html)
console.log(`${(html.length / 1024).toFixed(0)} KB · ${clips.map((c) => `${c.id} ${c.suena.length}`).join(' · ')}`)
