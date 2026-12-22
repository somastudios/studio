import { dialogo } from '../app/capas.js'
import { ir } from '../app/router.js'
import { editarCita } from './dialogos.js'
import { anotarNegocio } from './captura.js'
import { dlgTarea } from './tareas.js'
import { ico } from './iconos.js'

// El «+» del teléfono: lo que se hace en la calle, a dos toques.

const OPCIONES = [
  ['visita', 'agenda', 'azul', 'Nueva visita', 'Prepara la presentación y entra con el cliente'],
  ['negocio', 'local', 'amarillo', 'Anotar un negocio', 'Su nombre, una foto y dónde está'],
  ['cita', 'cita', 'verde', 'Nueva cita', 'Aparta el día y la hora'],
  ['tarea', 'tarea', 'tinta', 'Nuevo pendiente', 'Algo que uno de los dos tiene que hacer'],
]

export async function abreMas() {
  const que = await dialogo({
    titulo: 'Qué vas a hacer',
    ancho: 440,
    html: `<div class="mas">${OPCIONES.map(([id, i, c, t, d]) => `<button type="button" class="mas-op" data-op="${id}"><span class="pend-ico pend-ico--${c}">${ico(i)}</span><span><b>${t}</b><small>${d}</small></span>${ico('ir')}</button>`).join('')}</div>`,
    alAbrir: (dlg, cerrar) => dlg.addEventListener('click', (e) => e.target.closest('[data-op]') && cerrar(e.target.closest('[data-op]').dataset.op)),
  })
  if (que === 'visita') ir('/presala')
  else if (que === 'negocio') anotarNegocio()
  else if (que === 'cita') editarCita()
  else if (que === 'tarea') dlgTarea()
}
