import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { aviso, dialogo } from '../app/capas.js'
import { dinero, esc, fecha, plantilla, sumaDias, sumaMeses } from '../app/util.js'
import { AJUSTES_BASE } from '../data/esquema.js'
import { cuentaParaDepositar } from './cobranza.js'
import { ico } from './iconos.js'

// Los mensajes que se le mandan al cliente, en el orden en que pasan con un negocio. Cada uno se
// edita viendo cómo le llega a alguien, con los datos puestos.

export const MENSAJES = [
  { id: 'primer_mensaje', t: 'El primer mensaje', d: 'Para presentarte con un negocio que no te conoce' },
  { id: 'pagina', t: 'Su página', d: 'Después de la primera visita', usa: ['enlace'] },
  { id: 'demo', t: 'Una demo', d: 'Para que la pruebe en su teléfono', usa: ['demo', 'enlace'] },
  { id: 'material', t: 'Pedirle su material', d: 'Su logotipo, sus fotos y su menú, para armar lo suyo', usa: ['faltan'] },
  { id: 'seguimiento', t: 'Seguimiento', d: 'Mientras preparas lo suyo' },
  { id: 'cita', t: 'Confirmar la cita', d: 'Un día antes de verlo', usa: ['fecha', 'hora'] },
  { id: 'propuesta', t: 'Su propuesta', d: 'Con el enlace para verla y contestar', usa: ['enlace'] },
  { id: 'acuerdo', t: 'Su acuerdo', d: 'Va con la página de lo que quedaron, para que la acepte' },
  { id: 'sin_respuesta', t: 'No ha contestado', d: 'Cuando ya tiene la propuesta y no dice nada' },
  { id: 'prueba', t: 'Se acaba su prueba', d: 'Para saber si se queda con el sistema' },
  { id: 'cobro', t: 'Cobrarle', d: 'Su primer pago o su pago único', usa: ['monto'] },
  { id: 'por_vencer', t: 'Está por vencer', d: 'Unos días antes de cobrar', usa: ['vence', 'monto'] },
  { id: 'vencida', t: 'Ya venció', d: 'Cuando se le pasó el pago', usa: ['vence', 'monto'] },
  { id: 'renovacion', t: 'Renovar su año', d: 'A quien ya compró su sistema, cada año', usa: ['vence', 'monto'] },
  { id: 'transferencia', t: 'Datos para transferir', d: 'La cuenta donde te deposita', usa: ['cuenta', 'monto'] },
  { id: 'pago_recibido', t: 'Pago recibido', d: 'Sale con su recibo', usa: ['monto', 'cobertura', 'enlace'] },
  { id: 'compra', t: 'Comprar su sistema', d: 'Para quien paga membresía y quiere quedárselo', usa: ['monto', 'meses'] },
  { id: 'recomendar', t: 'Pedir una recomendación', d: 'A un cliente contento' },
]
export const nombreMensaje = (id) => MENSAJES.find((m) => m.id === id)?.t || 'Mensaje'

const DATOS = {
  contacto: 'Su nombre',
  negocio: 'Su negocio',
  quien: 'Tu nombre',
  fecha: 'El día',
  hora: 'La hora',
  vence: 'Cuándo vence',
  monto: 'Cuánto es',
  cobertura: 'Hasta cuándo cubre',
  meses: 'Meses incluidos',
  cuenta: 'Tu cuenta',
  demo: 'Cuál demo',
  enlace: 'El enlace',
  faltan: 'Lo que falta',
}
const muestra = () => ({
  contacto: 'Rosa',
  negocio: 'La Casona',
  quien: sesion.nombre || 'Alex',
  fecha: fecha(sumaDias(new Date(), 1), 'larga'),
  hora: '5:00 pm',
  vence: fecha(sumaDias(new Date(), 4), 'larga'),
  monto: dinero(1500),
  cobertura: `Queda cubierto hasta el ${fecha(sumaMeses(new Date(), 1), 'completa')}. `,
  meses: store.ajuste('compra')?.meses ?? 12,
  demo: 'Comandas en el celular',
  cuenta: cuentaParaDepositar() || 'Tu banco\nA nombre de quien recibe\nCLABE de 18 números',
  enlace: 'somastudios.github.io/…',
  faltan: '1. Su logotipo, en el archivo que tenga\n2. Su menú con precios, aunque sea en fotos',
})

/** La lista de mensajes; al tocar uno se abre para cambiarlo y al terminar se regresa a la lista. */
export async function dlgMensajes() {
  for (;;) {
    const suyos = store.ajuste('plantillas') || {}
    const id = await dialogo({
      titulo: 'Tus mensajes',
      ancho: 520,
      html: `<div class="crm-opciones msj-lista">${MENSAJES.map((m) => `<button type="button" class="a-btn a-btn--g" data-m="${m.id}"><span class="msj-t"><b>${esc(m.t)}</b><span>${esc(m.d)}</span></span>${suyos[m.id] && suyos[m.id] !== AJUSTES_BASE.plantillas[m.id] ? '<span class="a-chip a-chip--azul">Tuyo</span>' : ''}${ico('ir')}</button>`).join('')}</div>`,
      alAbrir: (dlg, cerrar) => dlg.addEventListener('click', (e) => e.target.closest('[data-m]') && cerrar(e.target.closest('[data-m]').dataset.m)),
    })
    if (!id) return
    await editaMensaje(id)
  }
}

async function editaMensaje(id) {
  const m = MENSAJES.find((x) => x.id === id)
  const base = AJUSTES_BASE.plantillas[id]
  const llaves = ['contacto', 'negocio', 'quien', ...(m.usa || [])]
  const r = await dialogo({
    titulo: m.t,
    ancho: 560,
    html: `<label class="a-campo"><span>Lo que dice</span><textarea class="a-in" name="texto" rows="6">${esc(store.ajuste('plantillas')?.[id] || base)}</textarea></label>
      <div class="msj-datos" role="group" aria-label="Datos que se ponen solos">${llaves.map((k) => `<button type="button" class="a-chip" data-llave="${k}">${ico('mas')}${DATOS[k]}</button>`).join('')}</div>
      <p class="a-k" style="margin-top:18px">Así le llega</p>
      <div class="msj-globo" data-globo></div>
      <button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-fabrica style="margin-top:8px">Regresar al original</button>`,
    acciones: [{ id: 'no', texto: 'Cancelar' }, { id: 'ok', texto: 'Guardar', pri: true }],
    alAbrir(dlg) {
      const t = dlg.querySelector('[name="texto"]')
      const pinta = () => {
        dlg.querySelector('[data-globo]').textContent = plantilla(t.value, muestra())
        dlg.querySelector('[data-fabrica]').hidden = t.value.trim() === base.trim()
      }
      pinta()
      t.addEventListener('input', pinta)
      dlg.addEventListener('click', (e) => {
        const k = e.target.closest('[data-llave]')?.dataset.llave
        if (k) {
          t.setRangeText(`{${k}}`, t.selectionStart, t.selectionEnd, 'end')
          t.focus()
          pinta()
        } else if (e.target.closest('[data-fabrica]')) {
          t.value = base
          pinta()
        }
      })
    },
    antesDeCerrar: (que, dlg) => (que === 'ok' ? { texto: dlg.querySelector('[name="texto"]').value.trim() } : undefined),
  })
  if (r?.texto == null) return
  store.ponAjuste('plantillas', { ...store.ajuste('plantillas'), [id]: r.texto || base })
  aviso('Tu mensaje se guardó.', { tipo: 'ok' })
}
