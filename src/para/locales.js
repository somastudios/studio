// El local de cada giro, cargado solo cuando su dueño abre la página. La app los trae todos de una
// vez en `visita1/local-giros.js`: al agregar un local allá, se agrega aquí (lo revisa validar.mjs).
export const CARGA = {
  restaurante: async () => {
    const [comida, { RESUELTAS }] = await Promise.all([import('../visita1/local-comida.js'), import('../visita1/local-resuelto.js')])
    return { ...comida, RESUELTAS }
  },
  bar: () => import('../visita1/local-bar.js'),
  cafeteria: () => import('../visita1/local-cafeteria.js'),
  taqueria: () => import('../visita1/local-taqueria.js'),
}
