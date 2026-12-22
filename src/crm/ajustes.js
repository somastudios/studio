import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { consulta, ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { aviso, dialogo, leerCampos } from '../app/capas.js'
import { dinero, esc, plural, relativo, telBonito, telLimpio } from '../app/util.js'
import { AJUSTES_BASE } from '../data/esquema.js'
import { marco } from './marco.js'
import { cab } from './vistas.js'
import { vineta } from './vinetas.js'
import { firma, montarFirma } from './firma.js'
import { reglasCompra } from './cobranza.js'
import { papeles } from './acuerdo.js'
import { cuestaMantener } from './servicios.js'
import { MENSAJES, dlgMensajes } from './mensajes.js'
import { dlgClaude, dlgCodigo, dlgTarjeta } from './conexiones.js'
import { dlgRespaldo, ultimoRespaldo } from './respaldo.js'
import { instalada, instalar } from './alistar.js'
import { ico } from './iconos.js'
import { campo, cerrarSesion, GUARDAR, lista } from './dialogos.js'
import { yo } from './pendientes.js'

// Ajustes: una lista corta donde cada renglón dice cómo está esa parte de Soma. Al tocarlo se
// abre solo eso; lo que falta por llenar se nota sin tener que buscarlo.

/** Un formulario en su diálogo. `lee(campos)` guarda, o devuelve el texto de lo que falta. */
const formulario = (titulo, ayuda, campos, lee, ancho = 520) =>
  dialogo({
    titulo,
    ancho,
    html: `${ayuda ? `<p class="dlg-texto">${ayuda}</p>` : ''}<div class="a-campos ${ancho > 480 ? 'a-campos--2' : ''}" style="margin-top:16px">${campos}</div>`,
    acciones: GUARDAR,
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const falta = lee(leerCampos(dlg))
      if (typeof falta === 'string') return aviso(falta), false
      aviso('Guardado.', { tipo: 'ok' })
      return 'ok'
    },
  })

const num = (v, base) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : base)

const AJUSTES = {
  contacto: {
    ico: 'telefono',
    t: 'Contacto de Soma',
    esta() {
      const k = store.ajuste('contacto') || {}
      return k.whatsapp ? [telBonito(k.whatsapp), k.correo, k.instagram].filter(Boolean).join(', ') : { falta: 'Falta tu WhatsApp, es a donde te contestarán los dueños' }
    },
    abre() {
      const k = store.ajuste('contacto') || {}
      return formulario(
        'Contacto de Soma',
        'Sale al final de cada visita y en la página del dueño, lo que dejes vacío no se mostrará.',
        `${campo('WhatsApp', 'whatsapp', telBonito(k.whatsapp || ''), 'inputmode="tel" autocomplete="tel" placeholder="341 123 4567"')}${campo('Correo', 'correo', k.correo, 'type="email" autocomplete="email"')}${campo('Instagram', 'instagram', k.instagram, 'placeholder="@somastudio"')}${campo('Sitio web', 'web', k.web)}`,
        (f) => {
          const tel = telLimpio(f.whatsapp || '')
          if (f.whatsapp && tel.length < 10) return 'A ese WhatsApp le faltan números, son 10.'
          store.ponAjuste('contacto', { ...f, whatsapp: tel })
        },
      )
    },
  },
  presentan: {
    ico: 'persona',
    t: 'Quién presenta',
    esta() {
      const L = store.ajuste('presentadores') || []
      const soy = L.find((p) => p.id === yo())
      return `${L.map((p) => p.nombre).join(' y ')}${soy ? `, este dispositivo es de ${soy.nombre}` : ''}`
    },
    abre() {
      const L = store.ajuste('presentadores') || []
      return formulario(
        'Quién presenta',
        'Con estos nombres se presentan en la visita y en la página del dueño.',
        `${L.map((p, i) => campo(`Nombre ${i + 1}`, `nombre_${i}`, p.nombre)).join('')}
         <div class="a-ancho">${lista('¿De quién es este dispositivo?', 'soy', [...L.map((p) => [p.id, p.nombre]), ['ambos', 'De los dos']], yo() || 'ambos')}<small class="a-ayuda">Así «Para hoy» sabrá qué te toca, y lo que anotes quedará a tu nombre.</small></div>`,
        (f) => {
          store.ponAjuste('presentadores', L.map((p, i) => ({ ...p, nombre: f[`nombre_${i}`] || p.nombre })))
          sesion.soy = f.soy
          sesion.nombre = (store.ajuste('presentadores') || []).find((p) => p.id === f.soy)?.nombre
        },
      )
    },
  },
  mensajes: {
    ico: 'mensaje',
    t: 'Tus mensajes',
    esta: () => `${plural(MENSAJES.length, 'mensaje listo', 'mensajes listos')} para mandar por WhatsApp`,
    abre: dlgMensajes,
  },
  banco: {
    ico: 'banco',
    color: 'verde',
    t: 'Cuenta para depositar',
    esta() {
      const b = store.ajuste('banco') || {}
      const n = String(b.clabe || b.cuenta || '').replace(/\D/g, '')
      return n ? (b.banco ? `${b.banco}, termina en ${n.slice(-4)}` : `Termina en ${n.slice(-4)}`) : { falta: 'Falta la cuenta, sale cuando el cliente elige transferencia' }
    },
    abre() {
      const b = store.ajuste('banco') || {}
      return formulario(
        'Cuenta para depositar',
        'Se la enseñas al cliente en «Formas de pago», y se la mandas por WhatsApp con «Datos para transferir».',
        `${campo('A nombre de', 'titular', b.titular, 'autocomplete="name"')}${campo('Banco', 'banco', b.banco)}${campo('CLABE', 'clabe', b.clabe, 'inputmode="numeric" placeholder="18 números"')}${campo('Cuenta o tarjeta', 'cuenta', b.cuenta, 'inputmode="numeric"')}`,
        (f) => {
          const clabe = (f.clabe || '').replace(/\D/g, '')
          if (clabe && !clabeBien(clabe)) return clabe.length === 18 ? 'Esa CLABE no es válida, revisa los números.' : `La CLABE lleva 18 números, esta tiene ${clabe.length}.`
          store.ponAjuste('banco', { ...f, clabe })
        },
      )
    },
  },
  tarjeta: {
    ico: 'dinero',
    color: 'verde',
    t: 'Pagos con tarjeta',
    esta() {
      const s = store.ajuste('stripe') || {}
      return s.conectado ? (s.modo === 'real' ? 'Conectado, los cobros son reales' : 'Conectado en modo de prueba') : 'Sin conectar, por ahora se cobra con transferencia o efectivo'
    },
    abre: dlgTarjeta,
  },
  reglas: {
    ico: 'reloj',
    color: 'verde',
    t: 'Reglas de cobro',
    esta() {
      const c = reglasCompra()
      return `Te avisa ${plural(store.ajuste('dias_aviso') || 7, 'día', 'días')} antes, y al comprar se toma a cuenta el ${c.abono}%`
    },
    abre() {
      const c = reglasCompra()
      return formulario(
        'Reglas de cobro',
        'Quien paga membresía puede comprar su sistema cuando quiera, aquí decides cuánto de lo pagado se le toma a cuenta.',
        `${campo('Avisarte cuántos días antes de que venza', 'dias_aviso', store.ajuste('dias_aviso'), 'type="number" min="1" max="30"')}
         ${campo('Lo pagado que se toma a cuenta (%)', 'abono', c.abono, 'type="number" min="0" max="100"')}
         ${campo('Sin pasar de este % del precio', 'tope', c.tope, 'type="number" min="0" max="100"')}
         ${campo('Meses de dominio, hospedaje y soporte al comprar', 'meses', c.meses, 'type="number" min="0" max="60"')}
         <div class="a-ancho">${campo('Cada año después, a quien ya lo compró', 'renovacion', c.renovacion || '', 'type="number" min="0" step="1" placeholder="0 = no se cobra"')}<small class="a-ayuda">Paga su dominio, su hospedaje y tu soporte. Mantener a un cliente les cuesta unos ${dinero(Math.round(cuestaMantener().total * 12))} al año.</small></div>`,
        (f) => {
          store.ponAjuste('dias_aviso', num(f.dias_aviso, 7) || 7)
          store.ponAjuste('compra', { abono: num(f.abono, 50), tope: num(f.tope, 40), meses: num(f.meses, 12), renovacion: num(f.renovacion, 0) })
        },
      )
    },
  },
  papeles,
  metas: {
    ico: 'numeros',
    color: 'amarillo',
    t: 'Metas',
    esta() {
      const m = store.ajuste('metas') || {}
      const L = [m.visitas && `${plural(m.visitas, 'visita', 'visitas')} por semana`, m.clientes && `${plural(m.clientes, 'cliente nuevo', 'clientes nuevos')} al mes`, m.cobrado && `${dinero(m.cobrado)} al mes`].filter(Boolean)
      return L.join(', ') || 'Sin metas'
    },
    abre() {
      const m = store.ajuste('metas') || {}
      return formulario(
        'Metas',
        'Lo que quieren lograr entre los dos, si dejas algo en cero no se mostrará.',
        `${campo('Primeras visitas por semana', 'visitas', m.visitas ?? 0, 'type="number" min="0"')}${campo('Segundas visitas por semana', 'segundas', m.segundas ?? 0, 'type="number" min="0"')}${campo('Clientes nuevos al mes', 'clientes', m.clientes ?? 0, 'type="number" min="0"')}${campo('Cobrado al mes ($)', 'cobrado', m.cobrado ?? 0, 'type="number" min="0" step="100"')}`,
        (f) => store.ponAjuste('metas', Object.fromEntries(['visitas', 'segundas', 'clientes', 'cobrado'].map((k) => [k, num(f[k], 0)]))),
      )
    },
  },
  entrega: {
    ico: 'tarea',
    color: 'amarillo',
    t: 'Pasos de entrega',
    esta: () => `${plural((store.ajuste('entrega') || []).length, 'paso', 'pasos')} cada vez que vendes un sistema`,
    abre() {
      return formulario(
        'Pasos de entrega',
        'Al vender un sistema, cada renglón se vuelve un pendiente. El número entre paréntesis son los días que tienes para hacerlo.',
        `<label class="a-campo a-ancho"><span>Uno por renglón</span><textarea class="a-in" name="entrega" rows="10">${esc((store.ajuste('entrega') || []).join('\n'))}</textarea></label>`,
        (f) => store.ponAjuste('entrega', renglones(f.entrega)),
      )
    },
  },
  equipo: {
    ico: 'llave',
    color: 'tinta',
    t: 'Cuenta del equipo',
    esta: () => (sesion.usuario ? `${sesion.nombre || 'Con sesión iniciada'}, lo que anotas lo ven los dos` : { falta: 'Sin cuenta, lo que anotes se queda solo en este dispositivo' }),
    async abre() {
      if (!sesion.usuario) return ir('/entrar')
      const id = await dialogo({
        titulo: 'Cuenta del equipo',
        ancho: 440,
        html: `<p class="dlg-texto">Entraste como ${esc(sesion.nombre || 'integrante')}, todo lo que anotes aparecerá también en el otro teléfono.</p>`,
        acciones: [{ id: 'salir', texto: 'Cerrar sesión' }, { id: 'codigo', texto: 'Cambiar el código', pri: true }],
      })
      if (id === 'codigo') return dlgCodigo()
      if (id === 'salir') cerrarSesion()
    },
  },
  claude: {
    ico: 'sistema',
    color: 'tinta',
    t: 'Claude',
    esta: () => 'Puede buscar prospectos y agendar por ti',
    abre: dlgClaude,
  },
  respaldo: {
    ico: 'descarga',
    color: 'tinta',
    t: 'Descargar una copia',
    esta() {
      const u = ultimoRespaldo()
      return u ? `La última fue ${relativo(u)}` : 'Todo en un archivo, o tus negocios y pagos para Excel'
    },
    abre: dlgRespaldo,
  },
  instalar: {
    ico: 'pagina',
    color: 'tinta',
    t: 'Instalarlo en el teléfono',
    esta: () => (instalada() ? 'Ya está instalado' : 'Se abrirá como app, aunque no haya señal'),
    abre: instalar,
  },
  publicacion: {
    ico: 'pagina',
    color: 'tinta',
    t: 'Dirección pública',
    esta: () => (store.ajuste('url_publica') || 'La de fábrica').replace(/^https?:\/\//, ''),
    abre: () =>
      formulario(
        'Dirección pública',
        'De ahí salen la página del dueño, los recibos y las propuestas. Déjala vacía para usar la de fábrica.',
        `<div class="a-ancho">${campo('Dirección', 'url_publica', store.ajuste('url_publica'), 'type="url" placeholder="https://…"')}</div>`,
        (f) => {
          if (f.url_publica && !/^https:\/\//.test(f.url_publica)) return 'La dirección debe empezar con https://'
          store.ponAjuste('url_publica', f.url_publica || AJUSTES_BASE.url_publica)
        },
      ),
  },
}

const GRUPOS = [
  ['Lo que ve el cliente', ['contacto', 'presentan', 'mensajes', 'papeles']],
  ['Cómo se cobra', ['banco', 'tarjeta', 'reglas']],
  ['Cómo trabajan', ['metas', 'entrega', 'equipo', 'claude']],
  ['Este CRM', ['respaldo', 'instalar', 'publicacion']],
]

const renglones = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean)

/** El último número de una CLABE se calcula con los otros 17: si no cuadra, algo se tecleó mal. */
export function clabeBien(c) {
  if (!/^\d{18}$/.test(c)) return false
  const suma = [...c.slice(0, 17)].reduce((s, x, i) => s + ((Number(x) * [3, 7, 1][i % 3]) % 10), 0)
  return (10 - (suma % 10)) % 10 === Number(c[17])
}

/** Para el buscador: todas las partes de los ajustes. */
export const listaAjustes = () => Object.entries(AJUSTES).map(([id, a]) => ({ id, t: a.t, ico: a.ico }))

/** Abre una parte de los ajustes desde donde sea. */
export const abreAjuste = (id) => AJUSTES[id]?.abre()

const fila = (id) => {
  const a = AJUSTES[id]
  const e = a.esta()
  const falta = e?.falta
  return `<li><button type="button" class="pend aju" data-ajuste="${id}">
    <span class="pend-ico pend-ico--${falta ? 'rojo' : a.color || 'azul'}">${ico(a.ico)}</span>
    <span class="pend-tx"><b>${esc(a.t)}</b><span class="${falta ? 'es-tarde' : ''}">${esc(falta || e)}</span></span>
    ${ico('ir', 'aju-ir')}
  </button></li>`
}

export function vistaAjustes() {
  const m = marco(
    'ajustes',
    (main) => {
      main.innerHTML = `
        ${cab({ t: 'Ajustes', emblema: vineta('ajustes') })}
        <div class="aju-rejilla">${GRUPOS.map(([t, ids]) => `<section><h2 class="a-h2 aju-t">${t}</h2><ul class="pends">${ids.map(fila).join('')}</ul></section>`).join('')}</div>
        <div class="a-fila aju-pie"><a class="a-btn a-btn--ch a-btn--fantasma" href="#/demos">Galería de demos</a><a class="a-btn a-btn--ch a-btn--fantasma" href="#/general">Presentación general</a><a class="a-btn a-btn--ch a-btn--fantasma" href="#/iconos">Iconos</a></div>
        ${firma()}`
    },
    { despues: montarFirma },
  )
  const q = [
    alTocar(m.main, '[data-ajuste]', async (b) => {
      await abreAjuste(b.dataset.ajuste)
      m.repinta()
    }),
  ]
  const abre = consulta().abre
  if (abre && AJUSTES[abre]) {
    // una sola vez: al volver atrás no debe abrirse de nuevo
    history.replaceState(null, '', '#/crm/ajustes')
    abreAjuste(abre)
  }
  return () => {
    q.forEach((f) => f())
    montarFirma(null)
    m.cerrar()
  }
}
