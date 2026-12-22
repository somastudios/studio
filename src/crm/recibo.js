import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { dialogo, aviso } from '../app/capas.js'
import { ahora, copiar, enlaceWhatsApp, esc, relativo } from '../app/util.js'
import { imagen, lienzo, nombreArchivo } from '../recibo/papel.js'
import { base, mensaje } from './cobranza.js'

// El recibo de un pago. Se ofrece en cuanto se registra y sale de un toque: por WhatsApp, con el
// enlace a su página (recibo/index.html), o como imagen. El dibujo es el mismo en los tres lados.

export const enlaceRecibo = (pago) => `${base()}recibo/#${pago.id}`

/** Los datos del papel, tal como los devuelve el servidor en `recibo_ver`. */
export function datosRecibo(pago) {
  const p = store.uno('prospectos', pago.prospecto_id)
  return {
    id: pago.id,
    pagado: pago.estado === 'confirmado',
    fecha: pago.fecha,
    monto: pago.monto,
    concepto: pago.concepto,
    metodo: pago.metodo,
    cubre_hasta: pago.cubre_hasta,
    recibio: pago.registrado_por,
    negocio: p?.negocio,
    contacto: p?.contacto,
  }
}

/** ¿Falta mandárselo? Quien pagó con tarjeta ya lo vio al terminar de pagar. */
export const faltaRecibo = (g) => g.estado === 'confirmado' && g.metodo !== 'stripe' && !g.recibo_enviado && Number(g.monto) > 0

/** «Recibo» en una lista de pagos, y si ya se mandó. */
export const botonRecibo = (g) =>
  g.estado === 'confirmado' && Number(g.monto) > 0
    ? `<button type="button" class="a-btn a-btn--ch ${faltaRecibo(g) ? '' : 'a-btn--fantasma'}" data-recibo="${g.id}" title="${g.recibo_enviado ? `Se lo mandaste ${esc(relativo(g.recibo_enviado))}` : 'Mandarle su recibo'}">Recibo</button>`
    : ''

export async function dlgRecibo(pago) {
  const p = store.uno('prospectos', pago.prospecto_id)
  if (!p) return
  const r = datosRecibo(pago)
  // sin cuenta el pago no sube, y un enlace que no abre es peor que no mandarlo: va la imagen
  const conEnlace = !!sesion.usuario
  const enlace = enlaceRecibo(pago)
  const texto = mensaje('pago_recibido', { prospecto: p, pago, enlace: conEnlace ? enlace : '' }).trim()
  const conTexto = !conEnlace || texto.includes(enlace) ? texto : `${texto}\n\n${enlace}`
  const tactil = matchMedia('(pointer: coarse)').matches
  await dialogo({
    titulo: 'Su recibo',
    ancho: 640,
    html: `
      <div class="crm-recibo">
        <div class="crm-recibo-papel" data-papel></div>
        <div class="a-pila">
          <p class="dlg-texto" data-dice>${pago.recibo_enviado ? `Ya se lo mandaste, ${esc(relativo(pago.recibo_enviado))}.` : `El pago quedó registrado, deberías mandarle su recibo a ${esc((p.contacto || p.negocio).split(' ')[0])}.`}</p>
          ${conEnlace && !p.telefono ? '<label class="a-campo"><span>Su WhatsApp</span><input class="a-in" name="telefono" inputmode="tel" placeholder="10 dígitos" /></label>' : ''}
          ${conEnlace ? '<button type="button" class="a-btn a-btn--azul a-btn--g" data-por="whatsapp">Mandar por WhatsApp</button>' : ''}
          <button type="button" class="a-btn ${conEnlace ? '' : 'a-btn--azul a-btn--g'}" data-por="imagen">${tactil ? 'Compartir la imagen' : 'Descargar la imagen'}</button>
          ${conEnlace ? `<div class="a-fila"><button type="button" class="a-btn a-btn--ch" data-por="copiado">Copiar enlace</button><a class="a-btn a-btn--ch" target="_blank" rel="noopener" href="${esc(enlace)}">Verlo como lo ve</a></div>` : '<p class="a-ayuda">Con una cuenta del equipo también se manda como enlace.</p>'}
          <p class="a-ayuda" data-nota></p>
        </div>
      </div>`,
    alAbrir(dlg, cerrar) {
      const dibujo = lienzo(r, 720).then(({ c }) => dlg.querySelector('[data-papel]').append(c))
      let archivo = null
      dibujo.then(() => imagen(r)).then((b) => b && (archivo = new File([b], nombreArchivo(r), { type: 'image/png' })))
      // el enlace abre cuando el pago ya está en el servidor: se sube ahora, sin esperar su turno
      if (conEnlace)
        store.sincronizar().then(() => {
          if (store.estado.pendientes || store.estado.error) dlg.querySelector('[data-nota]').textContent = 'Este pago todavía no sube, el enlace abrirá cuando vuelva la conexión.'
        })
      const listo = (canal) => {
        store.guardar('pagos', { id: pago.id, recibo_enviado: ahora() })
        store.guardar('avisos', { prospecto_id: p.id, membresia_id: pago.membresia_id || null, tipo: 'recibo', canal, mensaje: conTexto, enviado: ahora(), quien: sesion.nombre })
        store.anotar(p.id, 'aviso', `Se le mandó su recibo ${{ whatsapp: 'por WhatsApp', imagen: 'como imagen', copiado: 'con un enlace copiado' }[canal]}.`, { pago_id: pago.id }, sesion.nombre)
        cerrar('enviado')
      }
      dlg.addEventListener('click', async (e) => {
        const por = e.target.closest('[data-por]')?.dataset.por
        if (!por) return
        if (por === 'whatsapp') {
          const tel = p.telefono || (dlg.querySelector('[name="telefono"]')?.value || '').replace(/\D/g, '')
          if (tel.length < 10) return aviso('Falta su WhatsApp, son 10 dígitos.')
          if (!p.telefono) store.guardar('prospectos', { id: p.id, telefono: tel })
          window.open(enlaceWhatsApp(tel, conTexto), '_blank', 'noopener')
          listo('whatsapp')
        } else if (por === 'copiado') {
          if (!(await copiar(enlace))) return aviso('No se pudo copiar.')
          aviso('Enlace copiado.')
          listo('copiado')
        } else {
          if (!archivo) return aviso('La imagen todavía se está preparando.')
          if (tactil && navigator.canShare?.({ files: [archivo] })) {
            // si cancela el menú, no se mandó nada
            const ok = await navigator.share({ files: [archivo], text: mensaje('pago_recibido', { prospecto: p, pago, enlace: '' }).trim() }).then(() => true, () => false)
            return ok && listo('imagen')
          }
          const a = document.createElement('a')
          a.href = URL.createObjectURL(archivo)
          a.download = archivo.name
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 4000)
          aviso('Imagen descargada.')
          listo('imagen')
        }
      })
    },
  })
}
