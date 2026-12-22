import './styles/main.css'
import './styles/scenes.css'
import './styles/app.css'
import './styles/demo.css'
import './styles/demo-soma.css'
import './styles/operacion.css'
import './styles/demo-piso.css'
import './styles/demo-escenas.css'
import './styles/interno.css'
import './styles/crm.css'
import './styles/hoy.css'
import './styles/crm-volumen.css'
import './styles/crm-piezas.css'
import './styles/visita.css'

import { ruta, iniciarRutas, conGuardia } from './app/router.js'
import { preparaInstalacion } from './app/instala.js'
import { iniciarSesion, sesion } from './app/sesion.js'
import { vistaGeneral } from './deck/general.js'
import { vistaDemoSuelta, vistaIconos, vistaCreditos } from './app/galerias.js'
import { vistaDemos } from './crm/demos.js'
import { registrarInterno } from './interno/rutas.js'

// Arranque. Una sola página con varias caras:
//   #/general            la presentación general de Soma
//   #/demo/…             una demo suelta (la que el cliente abre en su teléfono)
//   #/entrar             acceso del equipo
//   #/ …                 lo interno: inicio, presala, visitas y CRM (ver src/interno/rutas.js)

const PUBLICAS = [/^\/general$/, /^\/demo\//, /^\/entrar$/, /^\/creditos$/]

conGuardia((camino) => {
  if (PUBLICAS.some((re) => re.test(camino))) return null
  return sesion.dentro ? null : '/entrar'
})

ruta('/general', vistaGeneral)
ruta('/demo/:modulo/:vista', vistaDemoSuelta)
ruta('/demos', vistaDemos)
ruta('/iconos', vistaIconos)
ruta('/creditos', vistaCreditos)
registrarInterno()

iniciarSesion().finally(iniciarRutas)
preparaInstalacion()
