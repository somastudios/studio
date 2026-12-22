import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { dialogo } from '../app/capas.js'
import { esc } from '../app/util.js'
import { yo } from './pendientes.js'

// «Antes de salir a vender»: lo que hace falta dejar listo una sola vez. Sale un paso a la vez y
// desaparece solo cuando ya está todo. Lo que alguien se salta no vuelve a salir en su dispositivo.

const SALTADOS = 'soma.salta'
const saltados = () => {
  try {
    return JSON.parse(localStorage.getItem(SALTADOS)) || []
  } catch {
    return []
  }
}
export const saltar = (id) => {
  try {
    localStorage.setItem(SALTADOS, JSON.stringify([...new Set([...saltados(), id])]))
  } catch {}
}

// El navegador avisa que la app se puede instalar antes de que haya pantalla: se guarda.
let instalable = null
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    instalable = e
  })
  addEventListener('appinstalled', () => saltar('instalar'))
}
export const instalada = () => typeof matchMedia !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
const enCelular = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

export function pasos() {
  const c = store.ajuste('contacto') || {}
  const b = store.ajuste('banco') || {}
  const ya = saltados()
  return [
    { id: 'cuenta', ico: 'llave', t: 'Entra con la cuenta del equipo', d: 'Lo que anoten los dos aparecerá en los dos teléfonos, y podrán mandar propuestas y recibos.', b: 'Entrar', ir: '/entrar', listo: !!sesion.usuario },
    { id: 'soy', ico: 'persona', t: '¿De quién es este dispositivo?', d: 'Así «Para hoy» sabrá qué te toca, y lo que anotes quedará a tu nombre.', b: 'Elegir', ajuste: 'presentan', listo: !!yo() || !!sesion.soy },
    { id: 'whatsapp', ico: 'mensaje', t: 'Escribe el WhatsApp de Soma', d: 'Es el número al que les contestarán los dueños desde su página.', b: 'Escribirlo', ajuste: 'contacto', listo: !!c.whatsapp },
    { id: 'banco', ico: 'banco', t: 'Pon la cuenta para depositar', d: 'Sale en la segunda visita, cuando el cliente elige pagar por transferencia.', b: 'Ponerla', ajuste: 'banco', listo: !!(b.clabe || b.cuenta) },
    { id: 'negocio', ico: 'local', t: 'Anota tu primer negocio', d: 'Con el nombre basta, lo demás se completa en la visita.', b: 'Anotarlo', hace: 'anotar', listo: store.lista('prospectos').length > 0 },
    ...(enCelular() ? [{ id: 'instalar', ico: 'descarga', t: 'Instálalo en tu teléfono', d: 'Abrirá aunque no haya señal adentro del local.', b: 'Instalarlo', hace: 'instalar', listo: instalada() }] : []),
  ].map((p) => ({ ...p, listo: p.listo || ya.includes(p.id) }))
}

/** La tarjeta con el siguiente paso, o '' si ya no falta nada. */
export function tarjetaAlistar() {
  const l = pasos()
  const sigue = l.find((p) => !p.listo)
  if (!sigue) return ''
  const van = l.filter((p) => p.listo).length
  return `<section class="alista" data-alista="${sigue.id}">
    <div class="alista-cab"><h2 class="alista-t">Antes de salir a vender</h2><span class="alista-puntos" role="img" aria-label="${van} de ${l.length} pasos listos">${l.map((p) => `<i class="${p.listo ? 'es-listo' : p === sigue ? 'es-este' : ''}"></i>`).join('')}</span></div>
    <div class="alista-paso">
      <div class="alista-tx"><p class="alista-que">${esc(sigue.t)}</p><p class="alista-d">${esc(sigue.d)}</p></div>
      <div class="alista-acc"><button type="button" class="a-btn a-btn--pri a-btn--g" data-alistar>${esc(sigue.b)}</button><button type="button" class="a-btn a-btn--fantasma" data-saltar>Saltar</button></div>
    </div>
  </section>`
}

/** Instalar la app: con el botón del navegador si lo hay; si no, diciendo dónde está. */
export async function instalar() {
  if (instalable) {
    instalable.prompt()
    const { outcome } = await instalable.userChoice
    instalable = null
    if (outcome === 'accepted') saltar('instalar')
    return
  }
  // un iPad se presenta como Mac, pero una Mac no tiene pantalla táctil
  const apple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  // en iPhone la app instalada guarda lo suyo aparte de Safari: sin cuenta, lo ya anotado no pasa
  const sola = apple && !sesion.usuario && store.lista('prospectos').length > 0
  await dialogo({
    titulo: 'Instálalo en tu teléfono',
    ancho: 440,
    html: `<ol class="alista-como">${(apple ? ['Abre esta página en Safari.', 'Toca el botón de compartir, el cuadro con la flecha hacia arriba.', 'Elige «Agregar a inicio».', 'Ábrela desde su icono y entra con tu cuenta, ahí estará todo.'] : ['Abre el menú del navegador, los tres puntos de arriba.', 'Elige «Instalar app» o «Agregar a la pantalla principal».', 'Ábrelo desde su icono.']).map((x) => `<li>${x}</li>`).join('')}</ol>${sola ? '<p class="a-ayuda">La app instalada no ve lo que anotaste en Safari, deberías entrar primero con la cuenta del equipo.</p>' : ''}`,
    acciones: [{ id: 'ok', texto: 'Entendido', pri: true }],
  })
}
