import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { ir, rutaActual } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { confirmar } from '../app/capas.js'
import { esc, fecha, mayus, relativo } from '../app/util.js'
import { marco } from './marco.js'
import { vineta } from './vinetas.js'
import { cab, negocio, vacio } from './vistas.js'
import { estadoMembresia } from './cobranza.js'
import { dlgConectar, dlgCredenciales, editarSistema } from './dialogos.js'
import { ico } from './iconos.js'
import { botonMas, menu } from './menu.js'

// Sistemas: lo que ya se entregó. Cada uno avisa solo que sigue funcionando; el que se calla, se nota.

export const senal = (s) => {
  if (!s.ultima_senal) return { t: 'Todavía no se conecta', c: 'tinta' }
  const min = (Date.now() - new Date(s.ultima_senal)) / 60000
  if (min < 60) return { t: 'Funcionando, avisó hace un momento', c: 'verde' }
  if (min < 60 * 26) return { t: `Funcionando, avisó a las ${fecha(s.ultima_senal, 'hora')}`, c: 'verde' }
  return { t: `No da señal desde ${relativo(s.ultima_senal)}`, c: min > 60 * 24 * 7 ? 'rojo' : 'amarillo' }
}

const FASE = { demo: 'Es una demo', prueba: 'En prueba', suspendido: 'Suspendido, no abre', baja: 'Dado de baja' }

export const filaSistema = (s, suyo = false) => {
  const mem = store.lista('membresias', (x) => x.sistema_id === s.id && x.estado !== 'cancelada')[0]
  const e = mem && estadoMembresia(mem)
  const sn = senal(s)
  const malo = s.estado === 'suspendido' || s.estado === 'baja'
  return `<li class="pend sistema" data-sistema="${s.id}">
    <span class="pend-ico pend-ico--${malo ? 'rojo' : sn.c}">${ico('sistema')}</span>
    <div class="pend-tx"><b>${esc(s.nombre)}</b><span class="${malo || sn.c === 'rojo' ? 'es-tarde' : ''}">${esc(FASE[s.estado] ? `${FASE[s.estado]}${malo ? '' : `. ${sn.t}`}` : sn.t)}</span><span>${esc(mayus([suyo ? '' : s.prospecto_id ? negocio(s.prospecto_id) : 'sin cliente', suyo ? '' : e ? e.texto.toLowerCase() : 'sin membresía', s.version && `versión ${s.version}`].filter(Boolean).join(', ')))}</span></div>
    <div class="pend-acc">${s.estado === 'suspendido' ? '<button type="button" class="a-btn a-btn--pri" data-suspender>Reactivar</button>' : !s.ultima_senal ? '<button type="button" class="a-btn" data-conectar>Conectarlo</button>' : s.url ? `<a class="a-btn" target="_blank" rel="noopener" href="${esc(s.url)}">Abrirlo</a>` : ''}<button type="button" class="a-btn a-btn--fantasma" data-accesos>Accesos</button></div>
    ${botonMas(s.nombre)}
  </li>`
}

export function accionesSistema(main) {
  const de = (b) => store.uno('sistemas', b.closest('[data-sistema]').dataset.sistema)
  const suspende = async (s) => {
    const va = s.estado !== 'suspendido'
    if (va && !(await confirmar({ titulo: `¿Suspender «${s.nombre}»?`, texto: 'El sistema se pausará la próxima vez que alguien lo abra, podrás reactivarlo aquí.', si: 'Suspender', peligro: true }))) return
    store.guardar('sistemas', { id: s.id, estado: va ? 'suspendido' : 'activo' })
    store.anotar(s.prospecto_id, 'sistema', va ? `Se suspendió «${s.nombre}».` : `Se reactivó «${s.nombre}».`, null, sesion.nombre)
  }
  return [
    alTocar(main, '[data-conectar]', (b) => dlgConectar(de(b))),
    alTocar(main, '[data-accesos]', (b) => dlgCredenciales(de(b))),
    alTocar(main, '[data-suspender]', (b) => suspende(de(b))),
    alTocar(main, '[data-sistema] [data-mas-op]', (b) => {
      const s = de(b)
      menu(s.nombre, [
        { t: 'Editar sus datos', ico: 'lapiz', hace: () => editarSistema(s) },
        { t: 'Cómo conectarlo', ico: 'sistema', hace: () => dlgConectar(s) },
        s.prospecto_id && !rutaActual().startsWith('/crm/prospecto/') && { t: 'Abrir su expediente', ico: 'local', hace: () => ir(`/crm/prospecto/${s.prospecto_id}`) },
        s.estado !== 'suspendido' && { t: 'Suspenderlo', ico: 'cerrar', peligro: true, hace: () => suspende(s) },
      ])
    }),
  ]
}

const PESO = { rojo: 0, amarillo: 1, tinta: 2, verde: 3 }
export function vistaSistemas() {
  const m = marco('sistemas', (main) => {
    const L = store.lista('sistemas').sort((a, b) => (a.estado === 'suspendido' ? -1 : 0) - (b.estado === 'suspendido' ? -1 : 0) || PESO[senal(a).c] - PESO[senal(b).c] || (a.nombre || '').localeCompare(b.nombre || '', 'es'))
    main.innerHTML = `
      ${cab({ k: L.length ? `${L.length} ${L.length === 1 ? 'entregado' : 'entregados'}` : '', t: 'Sistemas', emblema: vineta('sistemas'), extra: '<p class="hoy-lectura">Cada sistema que entregas avisa aquí que sigue funcionando, si uno se calla saldrá primero.</p>', acc: `<button type="button" class="a-btn a-btn--pri a-btn--g" data-nuevo-sistema>${ico('mas')}Agregar un sistema</button>` })}
      ${L.length ? `<ol class="pends">${L.map((s) => filaSistema(s)).join('')}</ol>` : vacio('Todavía no has entregado sistemas', 'Deberías registrar aquí cada sistema que entregues, así podrás cuidarlo a distancia.')}`
  })
  const q = [...accionesSistema(m.main), alTocar(m.main, '[data-nuevo-sistema]', () => editarSistema())]
  return () => {
    q.forEach((f) => f())
    m.cerrar()
  }
}
