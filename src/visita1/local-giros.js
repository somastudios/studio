import * as comida from './local-comida.js'
import { RESUELTAS } from './local-resuelto.js'
import * as bar from './local-bar.js'
import * as cafeteria from './local-cafeteria.js'
import * as taqueria from './local-taqueria.js'
import { arma } from './local-negocio-giros.js'
import { LOCALES } from './local-registro.js'

// Los locales de «Por dentro», uno por giro. El motor (local.js) es el mismo para todos: mueve la
// cámara, prende las luces, amarra los hilos y abre la fachada. Los cuatro de comida tienen sus
// propias escenas; los demás visten las de `local-negocio.js`. Cada giro pone lo suyo:
//
//   CUARTOS    los cuatro cuartos: { caja: [x, y, ancho, alto], fondo(), frente(), paso?(q, t) }
//   ESCENAS    un problema, una escena (las llaves son los ids de `content/nichos/<giro>.js`)
//   RESUELTAS  la misma escena sin el problema: acaba con alguien enseñando el celular
//   DIA        qué se ve en cada cuarto mientras no se marca nada
//   CABEZAS    encima de quién sale el «!» cuando se abre la fachada
//   fachada    media fachada (−1 la izquierda, 1 la derecha)
//   DOBLE      opcional: la escena que pasa en dos cuartos, { id, tapa: [cuartos sin muebles] }
//   CORTINA    opcional: la fachada no se abre en dos hojas, sube como cortina de negocio
//
// Medidas de todos: el edificio va de (0, 0) a (600, 380); arriba el piso está en y = 186 y abajo
// en y = 380; los muros se cruzan en (323, 190).
Object.assign(LOCALES, {
  restaurante: { ...comida, RESUELTAS },
  bar,
  cafeteria,
  taqueria,
  abarrotes: arma('abarrotes'),
  barberia: arma('barberia'),
  carniceria: arma('carniceria'),
  consultorio: arma('consultorio'),
  dentista: arma('dentista'),
  escuela: arma('escuela'),
  eventos: arma('eventos'),
  farmacia: arma('farmacia'),
  ferreteria: arma('ferreteria'),
  general: arma('general'),
  gimnasio: arma('gimnasio'),
  hotel: arma('hotel'),
  optica: arma('optica'),
  papeleria: arma('papeleria'),
  ropa: arma('ropa'),
  salon: arma('salon'),
  spa: arma('spa'),
  veterinaria: arma('veterinaria'),
})
export { LOCALES }
