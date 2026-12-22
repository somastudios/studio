import { abrirApp, alTocar } from '../app/vista.js'
import { ir } from '../app/router.js'
import { reducido } from '../app/transicion.js'
import { entrar, crearCuenta, usarSinCuenta, sesion } from '../app/sesion.js'
import { leerCampos } from '../app/capas.js'
import { esc, sinAcentos } from '../app/util.js'
import { store } from '../data/store.js'
import { ico } from '../crm/iconos.js'
import { cajaFachada, montaFachada } from './fachada.js'

// Acceso del equipo. Tres caminos: entrar, crear cuenta con el código de equipo, o trabajar solo en
// este dispositivo sin cuenta. Lo escrito no se pierde: ni por un error, ni al cambiar de pestaña.
// Con ?codigo=<código> (la invitación que se manda desde Ajustes) ya viene puesto el código.

const MODOS = {
  entrar: { t: 'Entrar', h: 'Entra a Soma', d: 'Este es el CRM de Soma, entra para seguir donde te quedaste.', ok: 'Entrar', clave: 'current-password' },
  crear: { t: 'Crear cuenta', h: 'Crea tu cuenta', d: 'Con tu cuenta verás lo mismo en tu teléfono y en tu computadora.', ok: 'Crear cuenta y entrar', clave: 'new-password' },
}
const FALTA = { nombre: 'Falta tu nombre.', correo: 'Falta tu correo.', clave: 'Falta tu contraseña.', codigo: 'Falta el código de equipo.' }

export function vistaEntrar({ consulta = {} } = {}) {
  if (sesion.usuario) return void ir('/crm', { reemplazar: true })
  const app = abrirApp({ tema: 'paper', titulo: 'Entrar · Soma' })
  const $ = (s) => app.querySelector(s)
  const guarda = store.estado.persistente
  const equipo = store.ajuste('presentadores') || []
  let modo = consulta.codigo ? 'crear' : 'entrar'
  let ocupado = false
  // el código no se queda en la dirección ni en el historial
  if (consulta.codigo) history.replaceState(null, '', '#/entrar')

  app.innerHTML = `
    <div class="ps en piel">
      ${cajaFachada()}
      <div class="ps-hoja">
        <div class="a-seg en-modos" role="group" aria-label="Entrar o crear cuenta">${Object.entries(MODOS).map(([id, m]) => `<button type="button" data-modo="${id}">${m.t}</button>`).join('')}</div>
        <h1 class="a-h1 ps-h"></h1>
        <p class="ps-sub"></p>
        <form class="en-caja" novalidate>
          <div class="a-campo" data-solo="crear"><label for="en-nombre"><span>Tu nombre</span></label><input class="a-in" id="en-nombre" name="nombre" autocomplete="name" autocapitalize="words" value="${esc(sesion.nombre)}" />
            <div class="en-soy" role="group" aria-label="Quién eres">${equipo.map((p) => `<button type="button" class="ps-persona" data-soy="${esc(p.nombre)}"><i>${ico('listo')}</i>${esc(p.nombre)}</button>`).join('')}</div>
            <small class="a-ayuda">Por tu nombre el CRM sabrá qué te toca a ti.</small></div>
          <label class="a-campo"><span>Correo</span><input class="a-in" name="correo" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" /></label>
          <div class="a-campo"><label for="en-clave"><span>Contraseña</span></label><div class="en-clave"><input class="a-in" id="en-clave" name="clave" type="password" /><button type="button" class="en-ojo" data-ver aria-pressed="false" aria-label="Ver la contraseña">${ico('ojo')}</button></div><small class="a-ayuda" data-solo="crear">Mínimo 8 caracteres.</small></div>
          <label class="a-campo" data-solo="crear"><span>Código de equipo</span><input class="a-in" name="codigo" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(consulta.codigo || '')}" /><small class="a-ayuda">Sin él nadie de fuera puede crear una cuenta.</small></label>
          <p class="a-error" role="alert" hidden></p>
          <button type="submit" class="a-btn a-btn--pri a-btn--g en-ok"></button>
          <p class="a-ayuda en-espera" role="status" hidden></p>
        </form>
        <div class="en-local">
          <p>${guarda ? 'Puedes usar todo sin cuenta, lo que registres se subirá cuando inicies sesión.' : 'Puedes probar todo sin cuenta, pero este navegador no guardará nada al cerrar.'}</p>
          <div><button type="button" class="a-btn" data-local>${guarda ? 'Usar sin cuenta' : 'Probar sin cuenta'}</button><a class="a-btn a-btn--fantasma" href="#/general">Ver la presentación</a></div>
        </div>
      </div>
    </div>`

  const local = montaFachada($('.ps-vista .tv'), { gente: equipo, reducido })
  local.pon({ negocio: 'SOMA', giro: 'general', familia: 'otro', icono: 'general' })
  local.van(equipo.map((p) => p.id))

  // con un toque en vez de escribirlo; si alguien escribe otro nombre, ninguno queda puesto
  const quien = () => {
    const n = sinAcentos($('#en-nombre').value.trim())
    app.querySelectorAll('[data-soy]').forEach((b) => b.setAttribute('aria-pressed', String(!!n && n.split(' ')[0] === sinAcentos(b.dataset.soy).split(' ')[0])))
  }

  function error(texto = '') {
    const e = $('.a-error')
    e.textContent = texto
    e.hidden = !texto
  }
  function pinta() {
    const m = MODOS[modo]
    const suyo = modo === 'entrar' && sesion.nombre.trim().split(' ')[0]
    $('.ps-h').textContent = suyo ? `Hola, ${suyo}` : m.h
    $('.ps-sub').textContent = m.d
    $('.en-ok').textContent = m.ok
    $('#en-clave').autocomplete = m.clave
    app.querySelectorAll('[data-solo]').forEach((x) => (x.hidden = x.dataset.solo !== modo))
    app.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === modo)))
    error()
  }
  pinta()
  quien()

  const enviar = async (e) => {
    e.preventDefault()
    if (ocupado) return
    const c = leerCampos(app)
    const falta = (modo === 'crear' ? ['nombre', 'correo', 'clave', 'codigo'] : ['correo', 'clave']).find((k) => !String(c[k] || '').trim())
    if (falta) {
      error(FALTA[falta])
      return $(`[name="${falta}"]`).focus()
    }
    const b = $('.en-ok')
    const espera = $('.en-espera')
    error()
    ocupado = b.disabled = true
    b.textContent = 'Un momento…'
    // si el servidor estaba dormido, se dice y se espera: no es un error de quien entra
    const avisa = (t) => {
      b.textContent = 'Despertando el servidor…'
      espera.textContent = t
      espera.hidden = false
    }
    const r = modo === 'crear' ? await crearCuenta(c, { avisa }) : await entrar(c.correo, c.clave, { avisa })
    if (!r.error) return ir('/crm')
    ocupado = b.disabled = false
    b.textContent = MODOS[modo].ok
    espera.hidden = true
    error(r.error)
  }
  // los de la banqueta se voltean mientras se escribe la contraseña
  const mira = () => local.voltea(document.activeElement?.id === 'en-clave' && $('#en-clave').type === 'password')
  app.addEventListener('submit', enviar)
  app.addEventListener('input', quien)
  app.addEventListener('focusin', mira)
  app.addEventListener('focusout', mira)
  const q = [
    alTocar(app, '[data-soy]', (b) => {
      $('#en-nombre').value = b.dataset.soy
      quien()
      error()
    }),
    alTocar(app, '[data-modo]', (b) => {
      if (ocupado || modo === b.dataset.modo) return
      modo = b.dataset.modo
      pinta()
    }),
    alTocar(app, '[data-ver]', (b) => {
      const i = $('#en-clave')
      const ver = i.type === 'password'
      i.type = ver ? 'text' : 'password'
      b.setAttribute('aria-pressed', String(ver))
      b.setAttribute('aria-label', ver ? 'Ocultar la contraseña' : 'Ver la contraseña')
      i.focus()
      mira()
    }),
    alTocar(app, '[data-local]', () => {
      usarSinCuenta()
      ir('/crm')
    }),
  ]
  return () => {
    local.quita()
    q.forEach((f) => f())
    app.removeEventListener('submit', enviar)
    app.removeEventListener('input', quien)
    app.removeEventListener('focusin', mira)
    app.removeEventListener('focusout', mira)
  }
}
