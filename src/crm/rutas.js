import { ruta } from '../app/router.js'
import { vistaAgenda } from './agenda.js'
import { vistaCobranza } from './cuentas.js'
import { vistaSistemas } from './sistemas.js'
import { vistaProspectos } from './prospectos.js'
import { vistaHoy } from './hoy.js'
import { vistaExpediente } from './expediente.js'
import { vistaAjustes } from './ajustes.js'
import { vistaOperacion } from './operacion.js'
import { vistaNumeros } from './numeros.js'
import { vistaGastos } from './gastos.js'
import { vistaExpedienteWeb, vistaWeb } from './web.js'

export function registrarCrm() {
  ruta('/crm', vistaHoy)
  ruta('/crm/prospectos', vistaProspectos)
  ruta('/crm/prospecto/:id/operacion', vistaOperacion)
  ruta('/crm/prospecto/:id', vistaExpediente)
  ruta('/crm/agenda', vistaAgenda)
  ruta('/crm/web', vistaWeb)
  ruta('/crm/web/:id', vistaExpedienteWeb)
  ruta('/crm/cobranza', vistaCobranza)
  ruta('/crm/gastos', vistaGastos)
  ruta('/crm/sistemas', vistaSistemas)
  ruta('/crm/ajustes', vistaAjustes)
  ruta('/crm/numeros', vistaNumeros)
}
