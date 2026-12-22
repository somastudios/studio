import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { ahora, dia, dinero, enlaceWhatsApp, esc, fecha, relativo, sinAcentos, telBonito } from '../app/util.js'
import { acuerdo, privacidad } from '../content/acuerdo.js'
import { mensaje, montoModalidad, reglasCompra } from './cobranza.js'
import { propuestaDe } from './propuesta.js'
import { campo, GUARDAR } from './dialogos.js'
import { ico } from './iconos.js'

// Los dos papeles de Soma: el acuerdo de una página que acepta cada cliente, armado con su propuesta,
// y el aviso de privacidad. Salen en PDF para mandarlos por WhatsApp o imprimirlos.

const BASE = { domicilio: '', ciudad: '', dias: 15, gracia: 7, horario: 'de lunes a sábado, de 9 a 7' }
export const reglasAcuerdo = () => ({ ...BASE, ...(store.ajuste('acuerdo') || {}) })

/** En qué va el acuerdo de un negocio: { mandado, aceptado }. Vive en `prospectos.datos.acuerdo`. */
export const acuerdoDe = (p) => p?.datos?.acuerdo || {}
const anota = (p, cambio) => {
  const f = store.uno('prospectos', p.id)
  return store.guardar('prospectos', { id: p.id, datos: { ...f.datos, acuerdo: { ...acuerdoDe(f), ...cambio } } })
}

export function estadoAcuerdo(p) {
  const a = acuerdoDe(p)
  if (a.aceptado) return `Lo aceptó el ${fecha(a.aceptado, 'larga')}`
  if (a.mandado) return `Se lo mandaste ${relativo(a.mandado)}, falta que acepte`
  return 'Una página con lo que quedaron, sale de su propuesta'
}

function bloquesDe(p, q) {
  const r = reglasAcuerdo()
  const c = reglasCompra()
  const modalidad = q?.modalidad && q.modalidad !== 'pensar' ? q.modalidad : ''
  return acuerdo({
    ...r,
    negocio: p.negocio,
    contacto: p.contacto || '',
    quien: sesion.nombre || '',
    modalidad,
    monto: modalidad && modalidad !== 'prueba' ? dinero(montoModalidad(q, modalidad)) : '',
    prueba: q?.prueba_dias || 15,
    meses: c.meses,
    renovacion: c.renovacion ? dinero(c.renovacion) : '',
    incluye: (q?.incluye || []).filter(Boolean),
    fecha: fecha(dia(), 'completa'),
  })
}

const enHtml = (b) =>
  b.titulo
    ? `<h3>${esc(b.titulo)}</h3>`
    : b.sub
      ? `<p class="es-sub">${esc(b.sub)}</p>`
      : b.h
        ? `<h4>${esc(b.h)}</h4>`
        : b.p
          ? `<p>${esc(b.p)}</p>`
          : b.li
            ? `<ul>${b.li.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
            : `<div class="es-firmas">${b.firmas.map(([t, n]) => `<p><b>${esc(t)}</b>${esc(n)}</p>`).join('')}</div>`

/** Un papel en su diálogo: se lee completo antes de mandarlo. `alMandar`: ya salió por algún lado. */
async function papel({ titulo, bloques, archivo, dice, texto = '', tel = '', extra = '', alMandar, alTocar }) {
  const tactil = matchMedia('(pointer: coarse)').matches
  const { pdf } = await import('../app/pdf.js')
  const f = new File([pdf(bloques, { nombre: titulo })], `${sinAcentos(archivo).replace(/[^a-z0-9]+/g, '-')}.pdf`, { type: 'application/pdf' })
  const comparte = tactil && navigator.canShare?.({ files: [f] })
  const url = URL.createObjectURL(f)
  return dialogo({
    titulo,
    ancho: 760,
    html: `
      <div class="crm-hoja">
        <article class="crm-hoja-papel">${bloques.map(enHtml).join('')}</article>
        <div class="a-pila">
          <p class="dlg-texto">${dice}</p>
          ${
            comparte
              ? '<button type="button" class="a-btn a-btn--azul a-btn--g" data-por="comparte">Mandar el PDF</button>'
              : `<a class="a-btn a-btn--azul a-btn--g" href="${url}" download="${esc(f.name)}" data-por="descarga">Descargar el PDF</a>${tel ? `<a class="a-btn" target="_blank" rel="noopener" href="${esc(enlaceWhatsApp(tel, texto))}" data-por="whatsapp">Abrir su WhatsApp</a>` : ''}`
          }
          <a class="a-btn a-btn--fantasma" target="_blank" rel="noopener" href="${url}">Abrir para imprimirlo</a>
          ${extra}
        </div>
      </div>`,
    alAbrir(dlg, cerrar) {
      dlg.addEventListener('click', async (e) => {
        const por = e.target.closest('[data-por]')?.dataset.por
        if (por === 'comparte') {
          // si cancela el menú, no se mandó nada
          if (await navigator.share({ files: [f], text: texto }).then(() => true, () => false)) alMandar?.('comparte'), cerrar('mandado')
        } else if (por) alMandar?.(por)
        else alTocar?.(e, cerrar)
      })
    },
  }).finally(() => setTimeout(() => URL.revokeObjectURL(url), 60000))
}

/** El acuerdo de un negocio, para leerlo, mandárselo y anotar cuando lo acepta. */
export function dlgAcuerdo(prospecto, propuesta = propuestaDe(prospecto.id)) {
  const p = store.uno('prospectos', prospecto.id)
  const a = acuerdoDe(p)
  const quien = esc((p.contacto || p.negocio).split(' ')[0])
  return papel({
    titulo: 'Su acuerdo',
    bloques: bloquesDe(p, propuesta),
    archivo: `acuerdo ${p.negocio}`,
    dice: a.aceptado
      ? `${quien} lo aceptó el ${esc(fecha(a.aceptado, 'larga'))}.`
      : a.mandado
        ? `Se lo mandaste ${esc(relativo(a.mandado))}. Cuando te conteste «acepto», anótalo aquí.`
        : 'Salió de su propuesta, deberías leerlo antes de mandárselo.',
    texto: mensaje('acuerdo', { prospecto: p }),
    tel: p.telefono,
    extra: a.aceptado ? '' : `<button type="button" class="a-btn ${a.mandado ? 'a-btn--pri' : ''}" data-acepto>${ico('listo')}Ya lo aceptó</button>`,
    alMandar(por) {
      if (por === 'descarga') return
      anota(p, { mandado: ahora() })
      store.anotar(p.id, 'aviso', 'Se le mandó su acuerdo.', null, sesion.nombre)
    },
    alTocar(e, cerrar) {
      if (!e.target.closest('[data-acepto]')) return
      anota(p, { mandado: a.mandado || ahora(), aceptado: ahora() })
      store.anotar(p.id, 'propuesta', 'Aceptó el acuerdo.', null, sesion.nombre)
      aviso('Quedó anotado, ya aceptó el acuerdo.', { tipo: 'ok' })
      cerrar('aceptado')
    },
  })
}

const faltaAviso = (r, c) => (!r.domicilio ? 'Falta el domicilio de Soma.' : !c.correo && !c.whatsapp ? 'Falta el correo o el WhatsApp de Soma.' : '')

/** El aviso de privacidad de Soma. */
export function dlgAviso() {
  const r = reglasAcuerdo()
  const c = store.ajuste('contacto') || {}
  return papel({
    titulo: 'Aviso de privacidad',
    bloques: privacidad({ ...r, correo: c.correo, whatsapp: c.whatsapp ? telBonito(c.whatsapp) : '', fecha: fecha(dia(), 'completa') }),
    archivo: 'aviso de privacidad de soma',
    dice: 'Dáselo a cada negocio antes de guardar sus datos, puedes mandarlo o llevarlo impreso.',
  })
}

/** Ajustes: lo que cambia en los dos papeles. */
export const papeles = {
  ico: 'recibo',
  t: 'Acuerdo y privacidad',
  esta() {
    const falta = faltaAviso(reglasAcuerdo(), store.ajuste('contacto') || {})
    return falta ? { falta: `${falta.replace(/\.$/, '')}, va en el aviso de privacidad` } : `La primera versión se promete en ${reglasAcuerdo().dias} días hábiles`
  },
  abre() {
    const r = reglasAcuerdo()
    return dialogo({
      titulo: 'Acuerdo y privacidad',
      ancho: 560,
      html: `<p class="dlg-texto">Con esto se arman el acuerdo de cada cliente y tu aviso de privacidad. Son una base, un abogado debería revisarlos antes de que los uses.</p>
        <div class="a-campos a-campos--2" style="margin-top:16px">
          <div class="a-ancho">${campo('Domicilio de Soma', 'domicilio', r.domicilio, 'autocomplete="street-address" placeholder="Calle, número, colonia, ciudad y estado"')}<small class="a-ayuda">Solo sale en el aviso de privacidad, la ley lo pide.</small></div>
          ${campo('Días hábiles para la primera versión', 'dias', r.dias, 'type="number" min="1" max="90"')}
          ${campo('Días de atraso antes de pausar', 'gracia', r.gracia, 'type="number" min="0" max="60"')}
          ${campo('Cuándo contestan', 'horario', r.horario)}
          ${campo('Ciudad de los tribunales', 'ciudad', r.ciudad, 'placeholder="Ciudad y estado"')}
        </div>`,
      acciones: [{ id: 'aviso', texto: 'Guardar y ver el aviso' }, ...GUARDAR],
      antesDeCerrar(id, dlg) {
        if (id !== 'ok' && id !== 'aviso') return
        const f = leerCampos(dlg)
        store.ponAjuste('acuerdo', { ...f, dias: Number(f.dias) || BASE.dias, gracia: Number(f.gracia) >= 0 && f.gracia !== '' ? Number(f.gracia) : BASE.gracia, horario: f.horario || BASE.horario })
        const falta = id === 'aviso' && faltaAviso(reglasAcuerdo(), store.ajuste('contacto') || {})
        if (falta) return aviso(falta), false
        aviso('Guardado.', { tipo: 'ok' })
        if (id === 'aviso') setTimeout(dlgAviso, 260)
        return 'ok'
      },
    })
  },
}
