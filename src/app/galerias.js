import { abrirApp } from './vista.js'
import { esc } from './util.js'
import { ir } from './router.js'
import { sesion } from './sesion.js'
import { store } from '../data/store.js'
import { MODS } from '../demos/index.js'
import { CREDITOS } from '../demos/fotos.js'
import { aparatoDe, llevaFotos, montarDemo } from '../demos/host.js'
import { NICHOS, nicho as nichoPorId } from '../content/nichos/index.js'
import { SOLUCIONES } from '../content/soluciones.js'
import { PROCESO } from '../icons/proceso.js'
import { icoNicho, icoProceso, hayIconoNicho, hayIconoProceso } from '../icons/render.js'
import { icon } from '../icons/icons.js'
import { AREAS } from '../content/base.js'

// Una demo suelta (la que el cliente abre en su teléfono), los créditos de sus fotos y la galería
// de iconos. El catálogo de demos vive en el CRM: src/crm/demos.js.

/** ¿Lo ve el equipo? A un cliente (en su link, o con la demo metida en otra página) no se le ofrece el catálogo. */
const loVeElEquipo = () => sesion.dentro && window.self === window.top

/** #/demo/:modulo/:vista?n=…&b=… — una demo sola. En un teléfono real ocupa toda la pantalla. */
export function vistaDemoSuelta({ modulo, vista, consulta }) {
  const app = abrirApp({ tema: 'ink', titulo: 'Demostración · Soma' })
  // ?p=<id del prospecto>: la demo se viste con la operación guardada de ese negocio.
  const pros = consulta.p ? store.uno('prospectos', consulta.p) : null
  const n = pros ? nichoPorId(pros.nicho) : nichoPorId(consulta.n)
  const meta = MODS[modulo]?.vistas?.[vista]
  // ?dentro=1: directo a la pantalla, sin pasar por su escena
  const dentro = !!consulta.dentro
  const enEscena = !dentro && aparatoDe(modulo, vista, n) === 'escena'
  const esTelefono = matchMedia('(max-width: 560px)').matches && (enEscena || (meta?.dispositivo || 'telefono') === 'telefono')
  // las de tableta, en un teléfono parado, también llenan la pantalla (host.js, `parado`): sin letrero ni orillas
  const llena = esTelefono || (matchMedia('(max-width: 560px) and (orientation: portrait)').matches && meta?.parado !== false)
  const conFotos = !enEscena && llevaFotos(modulo, vista, n, pros?.operacion)
  // En el teléfono la demo llena la pantalla y la cabecera no sale: el crédito de las fotos,
  // que es obligación de su licencia, baja a una franja delgada al pie.
  app.innerHTML = `
    <div class="demo-suelta ${llena ? 'demo-suelta--plena' : ''}">
      <div class="demo-suelta-cab"><span class="demo-suelta-k">Demostración con datos de ejemplo${conFotos ? ', <a href="#/creditos" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;text-underline-offset:3px">créditos de las fotos</a>' : ''}</span>${loVeElEquipo() ? '<a class="cd-b cd-cierra" href="#/demos">Todas las demos</a>' : ''}</div>
      <div class="demo-suelta-zona"></div>
      ${llena && conFotos ? '<a class="demo-suelta-cred" href="#/creditos" target="_blank" rel="noopener">Fotos de muestra, ver créditos</a>' : ''}
    </div>`
  const d = montarDemo(app.querySelector('.demo-suelta-zona'), { modulo, vista, negocio: consulta.b || pros?.negocio || 'Su negocio', nicho: n, plena: esTelefono, operacion: pros?.operacion, dentro })
  return () => d.destruir()
}

/** #/creditos — de quién es cada foto de las demos y con qué licencia se usa. */
export function vistaCreditos() {
  const app = abrirApp({ tema: 'paper', titulo: 'Créditos de las fotos · Soma' })
  app.innerHTML = `
    <div class="a-pagina piel">
      <header class="a-cab">
        <div><h1 class="a-h1">Créditos de las fotos</h1>
          <p class="a-p" style="margin-top:10px;max-width:60ch">Las fotos de las demostraciones son de Wikimedia Commons y se usan con la licencia libre que les dio su autor. Aquí van recortadas y reducidas; cada una conserva su licencia.</p></div>
        ${loVeElEquipo() ? '<div class="a-cab-acc"><a class="a-btn" href="#/demos">Ver las demos</a></div>' : ''}
      </header>
      ${
        CREDITOS.length
          ? `<div class="a-lista">${CREDITOS.map(
              (c) => `<div class="a-item" style="--cols:1fr auto;cursor:default">
                <span><span class="a-item-t">${esc(c.titulo)}</span><br><span class="a-item-s">${esc(c.autor || 'Autor no indicado')}</span></span>
                <span style="text-align:right"><a class="a-enlace" href="${esc(c.licencia_url || c.pagina)}" target="_blank" rel="noopener">${esc(c.licencia)}</a><br><a class="a-enlace a-mudo" href="${esc(c.pagina)}" target="_blank" rel="noopener">Ver el original</a></span>
              </div>`,
            ).join('')}</div>`
          : '<p class="a-p">Todavía no hay fotos en las demostraciones.</p>'
      }
    </div>`
  return () => {}
}

/** #/iconos — todos los iconos, con los que faltan marcados. */
export function vistaIconos() {
  const app = abrirApp({ tema: 'ink', titulo: 'Iconos · Soma' })
  const usados = [...new Set(SOLUCIONES.flatMap((s) => s.pasos.map((p) => p.ico)))].sort()
  const extra = Object.keys(PROCESO).filter((k) => !usados.includes(k)).sort()
  app.innerHTML = `
    <div class="a-pagina">
      <header class="a-cab"><div><h1 class="a-h1">Iconos</h1><p class="a-p" style="margin-top:10px">Pasa el cursor sobre un giro para verlo vivo.</p></div><div class="a-cab-acc"><a class="a-btn" href="#/">Volver</a></div></header>
      <section class="a-seccion"><div class="a-seccion-cab"><h2 class="a-h2">Giros</h2><span class="a-k">${NICHOS.length}</span></div>
        <div class="gal-rejilla" style="margin-top:14px">${NICHOS.map((x) => `<div class="gal-celda ${hayIconoNicho(x.icono) ? '' : 'gal-falta'}" data-vivo>${icoNicho(x.icono)}<span class="a-k">${esc(x.nombre)}</span></div>`).join('')}</div>
      </section>
      <section class="a-seccion"><div class="a-seccion-cab"><h2 class="a-h2">Proceso</h2><span class="a-k">${usados.length + extra.length}</span></div>
        <div class="gal-rejilla" style="margin-top:14px">${[...usados, ...extra].map((k) => `<div class="gal-celda ${hayIconoProceso(k) ? '' : 'gal-falta'}">${icoProceso(k)}<span class="a-k">${esc(k)}</span></div>`).join('')}</div>
      </section>
      <section class="a-seccion"><div class="a-seccion-cab"><h2 class="a-h2">Áreas</h2><span class="a-k">${AREAS.length}</span></div>
        <div class="gal-rejilla" style="margin-top:14px">${AREAS.map((a) => `<div class="gal-celda"><span style="width:40px;height:40px;display:block">${icon(a.id)}</span><span class="a-k">${esc(a.nombre)}</span></div>`).join('')}</div>
      </section>
    </div>`
  const entra = (e) => e.target.closest?.('[data-vivo]')?.classList.add('vivo')
  const sale = (e) => e.target.closest?.('[data-vivo]')?.classList.remove('vivo')
  app.addEventListener('pointerover', entra)
  app.addEventListener('pointerout', sale)
  return () => {
    app.removeEventListener('pointerover', entra)
    app.removeEventListener('pointerout', sale)
  }
}

export { ir }
