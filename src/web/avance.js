// Cuánto falta del diagnóstico: el mismo cable del cerebro, que se va enrollando con cada respuesta hasta cerrar el aro
// de Soma. Usa la foto y el mapa que ya bajó la página (motor/cable.js), nada más que en chiquito.
const LADO = 132
let datos = null

/** La foto y en qué parte del cable cae cada punto. */
function trae(base) {
  return (datos ||= (async () => {
    const [foto, mapa] = await Promise.all(['aro', 'aro-d'].map(async (n) => createImageBitmap(await (await fetch(`${base}cerebro/${n}.webp`)).blob())))
    const lee = (im, suave) => {
      const c = Object.assign(document.createElement('canvas'), { width: LADO, height: LADO }), x = c.getContext('2d', { willReadFrequently: true })
      x.imageSmoothingEnabled = suave
      x.imageSmoothingQuality = 'high'
      // el aro ocupa el 88 % de su foto: se recorta el aire
      x.drawImage(im, im.width * 0.055, im.height * 0.055, im.width * 0.89, im.height * 0.89, 0, 0, LADO, LADO)
      im.close()
      return x.getImageData(0, 0, LADO, LADO)
    }
    return { foto: lee(foto, true), mapa: lee(mapa, false).data }
  })().catch(() => (datos = null)))
}

/** Un aro en `lienzo`: `pon(k)` lo lleva a `k` (de 0 a 1), enrollándose. */
export function creaAvance(lienzo, base) {
  lienzo.width = lienzo.height = LADO
  const x = lienzo.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  let va = 0, meta = 0, corre = 0
  const pinta = ({ foto, mapa }) => {
    const im = new ImageData(new Uint8ClampedArray(foto.data), LADO, LADO), q = im.data
    // lo que falta se ve apenas, como la marca que dejó el cable
    for (let i = 0; i < q.length; i += 4) if (mapa[i] / 255 > va) (q[i] = q[i + 1] = q[i + 2] = 255), (q[i + 3] = mapa[i + 1] ? 38 : 0)
    x.putImageData(im, 0, 0)
  }
  return async (k) => {
    meta = k
    const d = await trae(base)
    if (!d || corre) return
    const paso = () => {
      va = quieto || Math.abs(meta - va) < 0.004 ? meta : va + (meta - va) * 0.14
      pinta(d)
      corre = va === meta || !lienzo.isConnected ? 0 : requestAnimationFrame(paso)
    }
    paso()
  }
}
