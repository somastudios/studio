// Los iconos con los que Soma se instala en el teléfono: node scripts/iconos-app.cjs
// El «lleno» llega hasta la orilla con el aro más chico, porque Android lo recorta a su forma.
const { navegador } = require('./lib/soma.cjs')
const LISTA = [
  ['icono-192.png', 192, 0.22, 1],
  ['icono-512.png', 512, 0.22, 1],
  ['icono-lleno-512.png', 512, 0, 0.8],
  ['icono-180.png', 180, 0, 0.94],
]
;(async () => {
  const b = await navegador()
  const p = await b.newPage()
  for (const [nombre, t, radio, k] of LISTA) {
    await p.setViewportSize({ width: t, height: t })
    await p.setContent(`<style>*{margin:0}svg{display:block}</style><svg width="${t}" height="${t}" viewBox="0 0 64 64"><rect width="64" height="64" rx="${64 * radio}" fill="#050506"/><g transform="translate(32 32) scale(${k})"><circle r="20.5" fill="none" stroke="#fff" stroke-width="5.4"/><circle r="8.4" fill="#216fff"/></g></svg>`)
    await p.screenshot({ path: `public/app/${nombre}`, omitBackground: true })
  }
  await b.close()
  console.log(LISTA.length, 'iconos en public/app')
})()
