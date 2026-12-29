// Las medidas de los celulares del anillo, en milímetros.

/** Cuánto mide un milímetro en el mundo del anillo. */
export const MM = 0.0039

// muesca: 0 nada, 1 isla, 2 ceja, 3 hoyito, 4 gota, 5 botón de inicio (y bocina)
// cámaras: 1 tres en cuadro, 2 dos en diagonal, 3 barra, 4 sueltas en fila, 5 cuadro de cuatro, 6 meseta a todo lo ancho, 7 cápsula, 8 una sola
export const M = {
  pro17: { w: 71.9, h: 150, g: 8.8, esq: 13.6, bis: 3.1, aro: 1.1, bisel: [1.3, 1.3, 1.3], rp: 10.6, muesca: 1, cam: 6, rug: 0.32, rugA: 0.42 },
  base16: { w: 71.6, h: 147.6, g: 7.8, esq: 13, bis: 0.9, aro: 0.9, bisel: [1.9, 1.9, 1.9], rp: 10, muesca: 1, cam: 7, rug: 0.3, rugA: 0.3 },
  base15: { w: 71.6, h: 147.6, g: 7.8, esq: 12.6, bis: 1.7, aro: 0.9, bisel: [2, 2, 2], rp: 9.8, muesca: 1, cam: 2, rug: 0.28, rugA: 0.38 },
  base13: { w: 71.5, h: 146.7, g: 7.7, esq: 11.6, bis: 0.7, aro: 0.8, bisel: [2.6, 2.6, 2.6], rp: 8.4, muesca: 2, cam: 2, rug: 0.26, rugA: 0.12 },
  once: { w: 75.7, h: 150.9, g: 8.3, esq: 12.8, bis: 4, aro: 0.7, bisel: [4.3, 4.3, 4.3], rp: 8, muesca: 2, cam: 7, rug: 0.24, rugA: 0.12 },
  ocho: { w: 67.3, h: 138.4, g: 7.3, esq: 10.4, bis: 3.5, aro: 0.6, bisel: [3.6, 16.4, 16.4], rp: 0.4, muesca: 5, cam: 8, rug: 0.24, rugA: 0.14 },
  ultra: { w: 77.6, h: 162.8, g: 8.2, esq: 5.2, bis: 0.9, aro: 0.9, bisel: [1.2, 1.4, 1.5], rp: 3.9, muesca: 3, cam: 4, rug: 0.36, rugA: 0.4 },
  galaxia: { w: 77.4, h: 161, g: 8.2, esq: 10.6, bis: 1.5, aro: 0.9, bisel: [2.4, 2.8, 4.2], rp: 7.4, muesca: 4, cam: 4, rug: 0.2, rugA: 0.16 },
  pixel: { w: 72, h: 152.8, g: 8.6, esq: 13.4, bis: 1, aro: 0.9, bisel: [1.7, 1.7, 1.7], rp: 10.8, muesca: 3, cam: 3, rug: 0.1, rugA: 0.36 },
  moto: { w: 73, h: 161.1, g: 8, esq: 8, bis: 3.7, aro: 0.3, bisel: [0.8, 1.8, 2.2], rp: 7, muesca: 3, cam: 5, rug: 0.24, rugA: 0.86 },
  redmi: { w: 75.7, h: 162.4, g: 8, esq: 8.8, bis: 0.9, aro: 0.8, bisel: [1.7, 1.9, 3], rp: 7, muesca: 3, cam: 5, rug: 0.22, rugA: 0.14 },
  viejo: { w: 72.3, h: 144, g: 8.5, esq: 9.4, bis: 3.2, aro: 1, bisel: [3.6, 14.5, 15], rp: 0.3, muesca: 6, cam: 8, rug: 0.5, rugA: 0.6 },
}
/** Lo que mide la pantalla de un modelo, para dibujarla con su forma: alto entre ancho. */
export const forma = (m) => (M[m].h - 2 * M[m].aro - M[m].bisel[1] - M[m].bisel[2]) / (M[m].w - 2 * M[m].aro - 2 * M[m].bisel[0])
