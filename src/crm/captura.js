import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { esc } from '../app/util.js'
import { ORIGENES } from '../data/esquema.js'
import { NICHO, NICHOS } from '../content/nichos/index.js'
import { icoNicho } from '../icons/render.js'
import { dondeEstoy, PORQUE, yaDioPermiso } from '../app/mapa.js'
import { achica, guardaFoto, pideFotos } from './fotos.js'
import { yo } from './pendientes.js'
import { ico } from './iconos.js'
import { adivinaGiro } from '../content/adivina.js'

// Anotar un negocio en la banqueta, en diez segundos y con una mano: su nombre, su giro y, si se
// puede, una foto y dónde está. Lo demás se completa en la visita. Funciona sin señal.

const DE_CAJON = ['restaurante', 'taqueria', 'cafeteria', 'bar', 'barberia', 'salon', 'abarrotes', 'ropa']

/** Los giros que más se anotan, primero. */
export function girosFrecuentes(n = 8) {
  const van = {}
  store.lista('prospectos').forEach((p) => p.nicho && (van[p.nicho] = (van[p.nicho] || 0) + 1))
  const usados = Object.keys(van).sort((a, b) => van[b] - van[a])
  return [...new Set([...usados, ...DE_CAJON])].filter((g) => NICHO[g]).slice(0, n)
}

const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
/** ¿Ya está anotado? Compara sin acentos y sin importar si le falta o le sobra una palabra. */
export function parecido(nombre) {
  const n = plano(nombre)
  if (n.length < 4) return null
  return store.lista('prospectos').find((p) => {
    const m = plano(p.negocio)
    return m === n || (Math.min(m.length, n.length) >= 5 && (m.includes(n) || n.includes(m)))
  }) || null
}

const GIRO = (g, si) => `<button type="button" class="cap-giro" data-giro="${g}" aria-pressed="${si}"><span class="cap-giro-ico">${icoNicho(NICHO[g].icono)}</span><span>${esc(NICHO[g].nombre.split(/ o |, /)[0])}</span></button>`

export async function anotarNegocio(inicio = {}) {
  let giro = inicio.nicho || ''
  let lugar = null
  // la foto y la ubicación tardan en un teléfono lento: se guardan como promesas para que, si
  // alguien toca «Guardar» antes, lleguen solas al negocio ya anotado
  let foto = null
  let buscando = null
  let vista = null
  const enCelular = matchMedia('(pointer: coarse)').matches
  const giros = girosFrecuentes()

  const r = await dialogo({
    titulo: 'Anotar un negocio',
    ancho: 560,
    html: `<div class="cap">
      <label class="a-campo"><span>Cómo se llama</span><input class="a-in cap-nombre" name="negocio" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(inicio.negocio || '')}" autofocus /></label>
      <p class="cap-ya" data-ya hidden></p>
      <div class="cap-giros" role="group" aria-label="Giro">${giros.map((g) => GIRO(g, g === giro)).join('')}</div>
      <label class="a-campo cap-otro"><select class="a-in" data-otro aria-label="Otro giro"><option value="">Otro giro…</option>${NICHOS.filter((n) => !giros.includes(n.id)).map((n) => `<option value="${n.id}">${esc(n.nombre)}</option>`).join('')}</select></label>
      <div class="cap-dos">
        <button type="button" class="cap-boton" data-foto>${ico('camara')}<span data-foto-tx>Foto de la fachada</span></button>
        <button type="button" class="cap-boton" data-lugar aria-pressed="false">${ico('pin')}<span data-lugar-tx>Guardar la ubicación</span></button>
      </div>
      <details class="cap-mas"><summary>Agregar contacto y más datos</summary>
        <div class="a-campos a-campos--2">
          <label class="a-campo"><span>Contacto</span><input class="a-in" name="contacto" autocomplete="off" autocapitalize="words" /></label>
          <label class="a-campo"><span>WhatsApp</span><input class="a-in" name="telefono" inputmode="tel" autocomplete="off" /></label>
          <label class="a-campo"><span>Mejor hora para ir</span><input class="a-in" name="mejor_hora" autocomplete="off" placeholder="De 4 a 6 de la tarde" /></label>
          <label class="a-campo"><span>Cómo llegamos a él</span><select class="a-in" name="origen">${ORIGENES.map((o) => `<option value="${o.id}">${o.nombre}</option>`).join('')}</select></label>
          <label class="a-campo a-ancho" data-recomienda hidden><span>Quién nos recomendó</span><input class="a-in" name="recomendado_por" autocomplete="off" autocapitalize="words" /></label>
          <label class="a-campo a-ancho"><span>Dirección o seña</span><input class="a-in" name="direccion" autocomplete="off" placeholder="Frente al jardín, junto a la farmacia" /></label>
          <label class="a-campo a-ancho"><span>Nota</span><textarea class="a-in" name="notas" rows="2"></textarea></label>
        </div>
      </details>
    </div>`,
    acciones: [
      { id: 'otro', texto: 'Guardar y anotar otro' },
      { id: 'ok', texto: 'Guardar', pri: true },
    ],
    alAbrir(dlg) {
      const $ = (s) => dlg.querySelector(s)
      const marca = (g) => {
        giro = g
        dlg.querySelectorAll('[data-giro]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.giro === g)))
        $('[data-otro]').value = giros.includes(g) ? '' : g
      }
      // el nombre propone el giro («Barbería Don Beto»); en cuanto alguien lo elige, ya no se toca
      let aMano = !!giro
      const ponLugar = (l) => {
        lugar = l
        $('[data-lugar]').setAttribute('aria-pressed', String(!!l))
        $('[data-lugar-tx]').textContent = l ? (l.precision > 150 ? 'Ubicación aproximada' : 'Ubicación guardada') : 'Guardar la ubicación'
      }
      const ubica = () => {
        $('[data-lugar-tx]').textContent = 'Buscando dónde estás…'
        return (buscando = dondeEstoy().then((l) => (ponLugar(l.error ? null : l), l)))
      }
      // en el teléfono y con permiso, la ubicación se toma sola: quien anota está en la puerta
      if (enCelular) yaDioPermiso().then((si) => si && ubica())
      dlg.addEventListener('click', async (e) => {
        const g = e.target.closest('[data-giro]')
        if (g) {
          // tocar el que se propuso lo confirma; solo el que ya eligió alguien se quita al tocarlo otra vez
          const quita = aMano && giro === g.dataset.giro
          aMano = true
          return marca(quita ? '' : g.dataset.giro)
        }
        if (e.target.closest('[data-lugar]')) {
          if (lugar) return (buscando = null), ponLugar(null)
          const l = await ubica()
          if (l.error) aviso(PORQUE[l.error], { tipo: 'mal' })
          return
        }
        if (e.target.closest('[data-foto]')) {
          const [a] = await pideFotos({ camara: enCelular })
          if (!a) return
          const esta = (foto = achica(a).catch(() => null))
          $('[data-foto-tx]').textContent = 'Preparando la foto…'
          const f = await esta
          if (foto !== esta) return // mientras tanto eligió otra
          if (!f) {
            foto = null
            $('[data-foto-tx]').textContent = 'Foto de la fachada'
            return aviso('No se pudo leer esa foto.', { tipo: 'mal' })
          }
          if (!dlg.isConnected) return
          if (vista) URL.revokeObjectURL(vista)
          vista = URL.createObjectURL(f.blob)
          const b = $('[data-foto]')
          b.classList.add('con-foto')
          b.style.setProperty('--foto', `url("${vista}")`)
          $('[data-foto-tx]').textContent = 'Cambiar la foto'
        }
        const abre = e.target.closest('[data-abre]')
        if (abre) {
          dlg.querySelector('.dlg-x').click()
          ir(`/crm/prospecto/${abre.dataset.abre}`)
        }
      })
      $('[data-otro]').addEventListener('change', (e) => ((aMano = true), marca(e.target.value)))
      $('[name="origen"]').addEventListener('change', (e) => ($('[data-recomienda]').hidden = e.target.value !== 'recomendado'))
      $('[name="negocio"]').addEventListener('input', (e) => {
        if (!aMano) marca(adivinaGiro(e.target.value))
        const p = parecido(e.target.value)
        const z = $('[data-ya]')
        z.hidden = !p
        if (p) z.innerHTML = `Ya tienes «${esc(p.negocio)}»${p.nicho ? `, ${esc((NICHO[p.nicho]?.nombre || '').toLowerCase())}` : ''}. <button type="button" class="a-enlace" data-abre="${p.id}">Abrirlo</button>`
      })
    },
    antesDeCerrar(id, dlg) {
      if (id !== 'ok' && id !== 'otro') return
      const f = leerCampos(dlg)
      if (!f.negocio) {
        dlg.querySelector('[name="negocio"]').focus()
        return aviso('Falta el nombre del negocio.'), false
      }
      const p = store.guardar('prospectos', {
        negocio: f.negocio,
        nicho: giro || null,
        etapa: 'nuevo',
        contacto: f.contacto || null,
        telefono: (f.telefono || '').replace(/\D/g, '') || null,
        mejor_hora: f.mejor_hora || null,
        origen: f.origen || 'caminando',
        recomendado_por: f.origen === 'recomendado' ? f.recomendado_por || null : null,
        direccion: f.direccion || null,
        notas: f.notas || null,
        ubicacion: lugar ? { lat: lugar.lat, lng: lugar.lng } : null,
        responsable: yo(),
      })
      store.anotar(p.id, 'alta', 'Se anotó el negocio.', null, sesion.nombre)
      foto?.then((x) => x && guardaFoto(p.id, x, { tipo: 'fachada' }))
      if (!lugar) buscando?.then((l) => l.error || store.guardar('prospectos', { id: p.id, ubicacion: { lat: l.lat, lng: l.lng } }))
      return { p, otro: id === 'otro' }
    },
  })
  if (vista) URL.revokeObjectURL(vista)
  if (!r?.p) return null
  if (r.otro) {
    aviso(`${r.p.negocio} quedó anotado.`, { tipo: 'ok' })
    return anotarNegocio()
  }
  aviso(`${r.p.negocio} quedó anotado.`, { tipo: 'ok', boton: { texto: 'Visitar ahora', hace: () => ir(`/presala?p=${r.p.id}`) } })
  return r.p
}
