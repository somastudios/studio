// El local de cada giro, cargado solo cuando su dueño abre la página. La app los trae todos de una
// vez en `visita1/local-giros.js`: al agregar un local allá, se agrega aquí (lo revisa validar.mjs).
const comparte = (giro) => () => import('../visita1/local-negocio-giros.js').then((m) => m.arma(giro))

export const CARGA = {
  restaurante: async () => {
    const [comida, { RESUELTAS }] = await Promise.all([import('../visita1/local-comida.js'), import('../visita1/local-resuelto.js')])
    return { ...comida, RESUELTAS }
  },
  bar: () => import('../visita1/local-bar.js'),
  cafeteria: () => import('../visita1/local-cafeteria.js'),
  taqueria: () => import('../visita1/local-taqueria.js'),
  abarrotes: comparte('abarrotes'),
  barberia: comparte('barberia'),
  carniceria: comparte('carniceria'),
  consultorio: comparte('consultorio'),
  dentista: comparte('dentista'),
  escuela: comparte('escuela'),
  eventos: comparte('eventos'),
  farmacia: comparte('farmacia'),
  ferreteria: comparte('ferreteria'),
  general: comparte('general'),
  gimnasio: comparte('gimnasio'),
  hotel: comparte('hotel'),
  optica: comparte('optica'),
  papeleria: comparte('papeleria'),
  ropa: comparte('ropa'),
  salon: comparte('salon'),
  spa: comparte('spa'),
  veterinaria: comparte('veterinaria'),
}
