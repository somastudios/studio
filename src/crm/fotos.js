import { store } from '../data/store.js'
import { archivos } from '../data/archivos.js'
import { sesion } from '../app/sesion.js'
import { aviso, confirmar, dialogo } from '../app/capas.js'
import { esc, relativo, uid } from '../app/util.js'
import { TIPOS_FOTO } from '../data/esquema.js'
import { ico } from './iconos.js'

// Las fotos de cada negocio: su fachada, su menú, su logotipo. Se achican aquí antes de guardarse
// (una foto de teléfono pesa 4 MB; así queda en unos 300 KB) y suben solas cuando hay señal.

const LADO = 1600

/** Achica una foto y la deja derecha. Devuelve { blob, ancho, alto }. */
export async function achica(archivo, lado = LADO) {
  const img = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
  const k = Math.min(1, lado / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  img.close()
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82))
  return { blob, ancho: c.width, alto: c.height }
}

/** Abre la cámara (o la galería) y devuelve los archivos elegidos. */
export const pideFotos = ({ camara = false, varias = false } = {}) =>
  new Promise((ok) => {
    const i = document.createElement('input')
    i.type = 'file'
    i.accept = 'image/*'
    if (camara) i.capture = 'environment'
    i.multiple = varias
    i.addEventListener('change', () => ok([...i.files]))
    i.addEventListener('cancel', () => ok([]))
    i.click()
  })

export async function guardaFoto(prospecto_id, archivo, { tipo = 'fachada', visita_id = null, nota = null } = {}) {
  const f = archivo.blob ? archivo : await achica(archivo)
  const ruta = `${prospecto_id}/${uid()}.${f.ext || 'jpg'}`
  await archivos.guardar('fotos', ruta, f.blob)
  return store.guardar('fotos', { prospecto_id, visita_id, tipo, ruta, nota, ancho: f.ancho, alto: f.alto })
}

const TIPO = Object.fromEntries(TIPOS_FOTO.map((t) => [t.id, t.nombre]))
export const fotosDe = (prospecto_id) => store.lista('fotos', { prospecto_id }).sort((a, b) => TIPOS_FOTO.findIndex((t) => t.id === a.tipo) - TIPOS_FOTO.findIndex((t) => t.id === b.tipo) || (a.creado || '').localeCompare(b.creado || ''))

// Cada foto se pide una vez por sesión: al repintar la pantalla ya sale puesta, sin parpadear.
const urls = new Map()
export const urlFoto = (f) => {
  if (!urls.has(f.ruta)) urls.set(f.ruta, archivos.url('fotos', f.ruta).then((u) => (u || urls.delete(f.ruta), u)))
  return urls.get(f.ruta)
}
const puestas = new Map()

/** La tarjeta del expediente: sus fotos y el botón para tomar otra. */
export const tarjetaFotos = (prospecto_id) => {
  const l = fotosDe(prospecto_id)
  return `<div class="a-tarjeta crm-fotos"><div class="a-entre"><p class="a-k">Fotos</p>${l.length ? `<span class="a-item-s">${l.length}</span>` : ''}</div>
    <div class="fotos">${l.map((f) => `<button type="button" class="foto" data-foto="${f.id}" aria-label="${esc(TIPO[f.tipo] || 'Foto')}"><img alt="" data-ruta="${esc(f.ruta)}" ${puestas.has(f.ruta) ? `src="${puestas.get(f.ruta)}"` : ''} /></button>`).join('')}
      <button type="button" class="foto foto--mas" data-tomar aria-label="Agregar una foto">${ico('camara')}<span>${l.length ? 'Otra' : 'Tomar foto'}</span></button></div>
    ${l.length ? '' : '<p class="a-ayuda">Su fachada, su menú y su logotipo sirven para armar la demo.</p>'}</div>`
}

/** Pone las imágenes en su lugar después de pintar. */
export function ponFotos(main) {
  main.querySelectorAll('img[data-ruta]:not([src])').forEach(async (img) => {
    const u = await urlFoto({ ruta: img.dataset.ruta })
    if (u) puestas.set(img.dataset.ruta, (img.src = u))
    else img.closest('.foto')?.classList.add('foto--falta')
  })
}

export async function tomarFoto(prospecto_id) {
  const elegidas = await pideFotos({ varias: true })
  if (!elegidas.length) return
  let n = 0
  for (const a of elegidas) {
    try {
      // la primera es la fachada; las demás se clasifican al tocarlas
      await guardaFoto(prospecto_id, a, { tipo: fotosDe(prospecto_id).some((f) => f.tipo === 'fachada') ? 'otra' : 'fachada' })
      n++
    } catch {
      aviso('No se pudo leer una de las fotos.', { tipo: 'mal' })
    }
  }
  if (n) {
    store.anotar(prospecto_id, 'foto', n === 1 ? 'Se agregó una foto.' : `Se agregaron ${n} fotos.`, null, sesion.nombre)
    aviso(n === 1 ? 'Foto guardada.' : `${n} fotos guardadas.`, { tipo: 'ok' })
  }
}

/** Una foto en grande: qué es, una nota, y borrarla. */
export async function verFoto(f) {
  const url = await urlFoto(f)
  await dialogo({
    titulo: TIPO[f.tipo] || 'Foto',
    ancho: 720,
    html: `
      ${url ? `<img class="foto-grande" src="${url}" alt="" style="aspect-ratio:${f.ancho || 4}/${f.alto || 3}" />` : '<p class="dlg-texto">Esta foto se tomó en otro teléfono y todavía no termina de subir.</p>'}
      <div class="foto-tipos" role="group" aria-label="Qué es">${TIPOS_FOTO.map((t) => `<button type="button" class="a-btn a-btn--ch ${t.id === f.tipo ? 'a-btn--pri' : ''}" data-tipo="${t.id}">${t.nombre}</button>`).join('')}</div>
      <label class="a-campo" style="margin-top:14px"><span>Nota</span><input class="a-in" name="nota" value="${esc(f.nota || '')}" autocomplete="off" /></label>
      <p class="a-ayuda" style="margin-top:10px">Se tomó ${esc(relativo(f.creado))}.</p>`,
    acciones: [
      { id: 'borrar', texto: 'Borrar', peligro: true },
      { id: 'ok', texto: 'Listo', pri: true },
    ],
    alAbrir(dlg) {
      dlg.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tipo]')
        if (!b) return
        store.guardar('fotos', { id: f.id, tipo: b.dataset.tipo })
        dlg.querySelectorAll('[data-tipo]').forEach((x) => x.classList.toggle('a-btn--pri', x === b))
        dlg.querySelector('.dlg-titulo').textContent = TIPO[b.dataset.tipo]
      })
    },
    async antesDeCerrar(id, dlg) {
      if (id === 'borrar') {
        if (!(await confirmar({ titulo: '¿Borrar esta foto?', texto: 'Se quitará del expediente para todo el equipo.', si: 'Borrar', peligro: true }))) return false
        store.borrar('fotos', f.id)
        return 'borrada'
      }
      const nota = dlg.querySelector('[name="nota"]').value.trim()
      if (nota !== (f.nota || '')) store.guardar('fotos', { id: f.id, nota: nota || null })
    },
  })
}
