// Qué toca revisar según qué archivos cambiaron. Lo usan `listo.mjs` (qué comprobaciones correr)
// y `cambio.cjs` (qué pantallas fotografiar), para que los dos piensen igual.
const { execSync } = require('child_process')

const git = (cmd) => {
  try {
    return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    return ''
  }
}

/** Los archivos que cambiaron: lo que está sin subir y, si se pide, lo del último commit. */
const cambiados = ({ contra = '', conUltimo = false } = {}) =>
  git('git status --porcelain') + (contra ? git(`git diff --name-only ${contra}`) : '') + (conUltimo ? git('git diff --name-only HEAD~1') : '')

const COMPARTIDO = /src\/(core|icons)\/|src\/styles\/(main|app)\.css|src\/main\.js|(^|\s)index\.html|vite\.config|package(-lock)?\.json/m
const VISITA = /src\/(visita1|visita2|deck|scenes)\/|visita\.css|scenes\.css|content\/(visita|nichos)/
const PARA = /src\/(para|recibo|propuesta)\/|(^|\s)(para|recibo|propuesta)\/|content\/(para|recibo)|app\/precios|visita1\/(cortina|calle|local|pueblo)|demo-suelta/
const CRM = /src\/(crm|interno|data|app|operacion)\/|supabase\/|crm.*\.css|hoy\.css|interno\.css|operacion\.css/
const WEB = /src\/web\/|(^|\s)web\/|public\/web\/|vite\.web|crm\/(web|timbre)|content\/(nichos|soluciones|adivina)|supabase\//
const DEMOS = /src\/(demos|operacion)\/|demo.*\.css|content\/(nichos|soluciones)/

/** Grupos de comprobaciones (los de listo.mjs). */
function gruposDeComprobar(lista = cambiados({ conUltimo: true })) {
  const g = new Set(['datos'])
  const toca = (re) => re.test(lista)
  if (toca(COMPARTIDO)) ['visita', 'visita2', 'intro', 'para', 'demos', 'crm'].forEach((x) => g.add(x))
  if (toca(VISITA)) ['visita', 'visita2', 'intro', 'para'].forEach((x) => g.add(x))
  if (toca(PARA)) g.add('para')
  if (toca(DEMOS)) g.add('demos')
  if (toca(CRM)) ['crm', 'visita'].forEach((x) => g.add(x))
  if (toca(WEB)) g.add('web')
  return [...g]
}

/** Grupos de pantallas (los de cambio.cjs): visita, crm, demos. */
function gruposDePantallas(lista) {
  const g = new Set()
  const toca = (re) => re.test(lista)
  if (toca(COMPARTIDO)) ['visita', 'crm', 'demos'].forEach((x) => g.add(x))
  if (toca(VISITA)) g.add('visita')
  if (toca(CRM)) g.add('crm')
  if (toca(DEMOS)) g.add('demos')
  return [...g]
}

module.exports = { cambiados, gruposDeComprobar, gruposDePantallas, git }
