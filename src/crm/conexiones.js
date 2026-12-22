import { store } from '../data/store.js'
import { funcion, sb, sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { aviso, dialogo } from '../app/capas.js'
import { copiar, esc, fecha } from '../app/util.js'
import { leerCampos } from '../app/capas.js'
import { FUNCIONES } from '../config.js'
import { base } from './cobranza.js'

// Las dos conexiones del CRM: Stripe, para cobrar con tarjeta, y Claude, para que trabaje con los
// prospectos. Las llaves viven en el servidor: por eso las dos piden cuenta.

const PIDE_CUENTA = (para) => `<div class="cnx-cuenta"><p class="dlg-texto">${para}</p><button type="button" class="a-btn a-btn--pri" data-entrar>Iniciar sesión</button></div>`
const alEntrar = (dlg, cerrar) => dlg.addEventListener('click', (e) => e.target.closest('[data-entrar]') && (cerrar(), ir('/entrar')))

export async function dlgTarjeta() {
  const st = store.ajuste('stripe') || {}
  await dialogo({
    titulo: 'Pagos con tarjeta',
    ancho: 600,
    html: `
      ${st.conectado ? `<p class="dlg-texto">Conectado con la cuenta <b>${esc(st.cuenta || 'de Stripe')}</b>, ${st.modo === 'real' ? 'los cobros son reales' : 'está en modo de prueba y no se mueve dinero'}. ${st.webhook ? 'Los pagos se marcan solos.' : 'Los pagos con tarjeta habrá que marcarlos a mano.'}${st.quien ? ` Lo conectó ${esc(st.quien)}${st.fecha ? ` el ${esc(fecha(st.fecha, 'completa'))}` : ''}.` : ''}</p>` : '<p class="dlg-texto">Con Stripe conectado, «Registrar un pago» podrá crear un enlace para que el cliente pague desde su teléfono. Cuando pague, su membresía se extenderá sola.</p>'}
      ${
        sesion.usuario
          ? `<form class="a-campos" data-stripe style="margin-top:16px">
              <label class="a-campo"><span>${st.conectado ? 'Otra llave secreta de Stripe' : 'Llave secreta de Stripe'}</span><input class="a-in" name="llave" type="password" autocomplete="off" spellcheck="false" placeholder="sk_test_…  o  sk_live_…" /></label>
              <details class="crm-detalle"><summary>Uso una llave restringida</summary>
                <label class="a-campo" style="margin-top:10px"><span>Secreto de firma del webhook</span><input class="a-in" name="webhook" type="password" autocomplete="off" spellcheck="false" placeholder="whsec_…" /></label>
              </details>
              <div class="a-fila"><button class="a-btn a-btn--pri">${st.conectado ? 'Cambiar la llave' : 'Conectar Stripe'}</button>${st.conectado ? '<button type="button" class="a-btn" data-estado>Comprobar</button>' : ''}</div>
              <p class="a-ayuda" data-msj aria-live="polite"></p>
            </form>`
          : PIDE_CUENTA('Para conectarlo necesitas iniciar sesión, la llave se guarda en el servidor y no en este dispositivo.')
      }
      <details class="crm-detalle" style="margin-top:16px" ${st.conectado || !sesion.usuario ? '' : 'open'}><summary>Cómo conseguir la llave</summary>
        <ol class="crm-pasos">
          <li>Entra a <b>dashboard.stripe.com</b> con la cuenta de Soma.</li>
          <li>Arriba a la derecha, activa el <b>modo de prueba</b>, así nada de lo que hagas moverá dinero.</li>
          <li>Ve a <b>Developers → API keys</b> y en <b>Secret key</b> toca <b>Reveal</b>.</li>
          <li>Copia la llave completa, empieza con <code>sk_test_</code>, y pégala aquí.</li>
          <li>Pruébalo en <b>Cobranza → Registrar un pago → Tarjeta</b>, con la tarjeta <span class="a-num">4242 4242 4242 4242</span> y cualquier fecha futura.</li>
          <li>Para cobrar de verdad, repite lo mismo con la llave que empieza con <code>sk_live_</code>.</li>
        </ol>
        <p class="a-ayuda">La llave se guarda cifrada y nadie la puede volver a leer desde aquí. Si alguien más la vio, genera otra en Stripe.</p>
      </details>`,
    alAbrir(dlg, cerrar) {
      alEntrar(dlg, cerrar)
      const form = dlg.querySelector('[data-stripe]')
      if (!form) return
      const msj = dlg.querySelector('[data-msj]')
      const falla = (t) => (msj.innerHTML = `<span class="a-error">${esc(t)}</span>`)
      form.addEventListener('submit', async (e) => {
        e.preventDefault()
        const f = leerCampos(form)
        if (!f.llave) return falla('Falta la llave secreta.')
        const b = form.querySelector('.a-btn--pri')
        b.disabled = true
        msj.textContent = 'Comprobando con Stripe, esto tardará unos segundos.'
        const r = await funcion('stripe-config', { accion: 'guardar', llave: f.llave, webhook: f.webhook || '' })
        b.disabled = false
        if (r.error) return falla(r.error)
        const { nota, ...estado } = r
        store.ponAjuste('stripe', estado)
        aviso(nota || `Stripe conectado, ${estado.modo === 'real' ? 'los cobros son reales' : 'está en modo de prueba'}.`, { tipo: nota ? '' : 'ok', ms: nota ? 9000 : 4000 })
        cerrar('ok')
      })
      dlg.querySelector('[data-estado]')?.addEventListener('click', async (e) => {
        e.target.disabled = true
        msj.textContent = 'Preguntando a Stripe.'
        const r = await funcion('stripe-config', { accion: 'estado' })
        e.target.disabled = false
        if (r.error) return falla(r.error)
        msj.textContent = r.conectado ? `Todo en orden con ${r.cuenta}, ${r.modo === 'real' ? 'cobros reales' : 'modo de prueba'}${r.webhook ? ', los pagos se marcan solos' : ', los pagos se marcan a mano'}.` : 'No hay ninguna llave guardada.'
      })
    },
  })
}

/** El conector de Claude: la dirección lleva una llave que solo se enseña al crearla. */
export async function dlgClaude() {
  await dialogo({
    titulo: 'Claude',
    ancho: 560,
    html: `<p class="dlg-texto">Claude puede buscar prospectos, moverlos de etapa, agendar citas y revisar la cobranza. No puede borrar nada.</p>
      ${
        sesion.usuario
          ? `<div class="a-fila" style="margin-top:16px"><button type="button" class="a-btn a-btn--pri" data-crear>Crear una dirección</button><button type="button" class="a-btn" data-anular>Desconectar</button></div>
             <p class="a-ayuda" data-msj aria-live="polite" style="margin-top:10px">Si ya tenías una, la anterior dejará de servir.</p><div data-zona hidden></div>`
          : PIDE_CUENTA('Para conectarlo necesitas iniciar sesión.')
      }`,
    alAbrir(dlg, cerrar) {
      alEntrar(dlg, cerrar)
      const msj = dlg.querySelector('[data-msj]')
      const zona = dlg.querySelector('[data-zona]')
      const falla = (t) => (msj.innerHTML = `<span class="a-error">${esc(t)}</span>`)
      dlg.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-crear], [data-anular], [data-copia]')
        if (!b) return
        if (b.dataset.copia) return aviso((await copiar(b.dataset.copia)) ? 'Dirección copiada.' : 'No se pudo copiar, selecciónala a mano.')
        b.disabled = true
        if ('anular' in b.dataset) {
          const { error } = await sb.rpc('anular_llave_conector')
          b.disabled = false
          zona.hidden = true
          return error ? falla('No se pudo desconectar, revisa tu conexión.') : (msj.textContent = 'Claude quedó desconectado, la dirección anterior ya no sirve.')
        }
        const { data, error } = await sb.rpc('generar_llave_conector')
        b.disabled = false
        if (error || !data) return falla('No se pudo crear la dirección, revisa tu conexión.')
        const url = `${FUNCIONES}/mcp/${data}`
        msj.textContent = 'Esta dirección es la llave, no la compartas. Solo se muestra esta vez.'
        zona.hidden = false
        zona.innerHTML = `<label class="a-campo" style="margin-top:14px"><span>Dirección del conector</span><input class="a-in selectable" readonly value="${esc(url)}" /></label>
          <div class="a-fila" style="margin-top:10px"><button type="button" class="a-btn a-btn--pri" data-copia="${esc(url)}">Copiar dirección</button><a class="a-btn" href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">Abrir conectores</a></div>
          <ol class="crm-pasos" style="margin-top:16px"><li>En los conectores de Claude, agrega un conector personalizado.</li><li>Ponle de nombre «Soma CRM» y pega la dirección.</li><li>Abre una conversación nueva y pídele el resumen del CRM.</li></ol>`
      })
    },
  })
}

export async function dlgCodigo() {
  let nuevo = ''
  await dialogo({
    titulo: 'Cambiar el código de equipo',
    ancho: 460,
    html: `<p class="dlg-texto">Con este código alguien puede crear su cuenta en el CRM. Deberías cambiarlo si se compartió de más, solo puede hacerlo quien creó la primera cuenta.</p>
      <label class="a-campo" style="margin-top:14px"><span>Código nuevo</span><input class="a-in" name="codigo" autocomplete="off" placeholder="Mínimo 10 caracteres" /></label>`,
    acciones: [{ id: 'no', texto: 'Cancelar' }, { id: 'ok', texto: 'Cambiar código', pri: true }],
    async antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const { codigo } = leerCampos(dlg)
      if ((codigo || '').length < 10) return aviso('El código necesita al menos 10 caracteres.'), false
      const { error } = await sb.rpc('cambiar_codigo_equipo', { p_nuevo: codigo })
      if (error) return aviso(/administrador/.test(error.message) ? 'Solo quien creó la primera cuenta puede cambiarlo.' : 'No se pudo cambiar, revisa tu conexión.', { tipo: 'mal' }), false
      nuevo = codigo
    },
  })
  if (!nuevo) return
  const r = await dialogo({
    titulo: 'El código cambió',
    ancho: 460,
    html: '<p class="dlg-texto">El anterior ya no sirve. Con la invitación se crea la cuenta sin escribir el código, deberías mandarla solo a quien trabaje con ustedes.</p>',
    acciones: [{ id: 'no', texto: 'Listo' }, { id: 'ok', texto: 'Copiar la invitación', pri: true }],
  })
  if (r === 'ok' && (await copiar(`${base()}#/entrar?codigo=${encodeURIComponent(nuevo)}`))) aviso('Invitación copiada.', { tipo: 'ok' })
}
