import { store } from '../data/store.js'
import { archivos } from '../data/archivos.js'
import { sesion } from '../app/sesion.js'
import { ir } from '../app/router.js'
import { alTocar } from '../app/vista.js'
import { aviso, confirmar, dialogo } from '../app/capas.js'
import { copiar, dia, dinero, duracion, esc, fecha, relativo, telBonito } from '../app/util.js'
import { ORIGENES } from '../data/esquema.js'
import { SOL } from '../content/soluciones.js'
import { AREA } from '../content/base.js'
import { V1 } from '../content/visita.js'
import { marco } from './marco.js'
import { NICHO } from '../content/nichos/index.js'
import { emblemaGiro } from './emblemas.js'
import { nombreModalidad, precioPlazo, requiereAtencion } from './cobranza.js'
import { avisar, dlgPago, editarCita, editarMembresia, editarProspecto, editarSistema } from './dialogos.js'
import { cab, giro, vacio } from './vistas.js'
import { ANIMOS, RESULTADOS } from '../interno/cierre.js'
import { ENCARGOS, promptDe, decisorDe } from './prompt.js'
import { acuerdoDe, dlgAcuerdo, estadoAcuerdo } from './acuerdo.js'
import { archivosDe, bajaMaterial, enlacesDe, HAZ as CONSIGUE, marcaDe, materialDe, pedirMaterial, tarjetaMaterial } from './material.js'
import { enlacePagina, mandada, mandarPagina } from './pagina.js'
import { activa, dlgRespuesta, editarPropuesta, enlacePropuesta, estadoPropuesta, faltaEnPropuesta, mandarPropuesta, propuestaDe } from './propuesta.js'
import { ponFotos, tarjetaFotos, tomarFoto, verFoto } from './fotos.js'
import { cambiaEtapa, camino, mueveCamino, retoma } from './camino.js'
import { siguientePaso } from './pendientes.js'
import { filaSigue } from './fila.js'
import { ico } from './iconos.js'
import { cambiaTarea, dlgTarea, filaTarea, nombreDe, tareasDe } from './tareas.js'
import { comoLlegar } from '../app/mapa.js'
import { haz } from './hacer.js'
import { accionesSistema, filaSistema } from './sistemas.js'
import { accionesCuenta, filaCuenta, filaPago } from './cuentas.js'
import { accionesServicio, agregaA, deja, filaServicio } from './gastos.js'
import { vigentes } from './servicios.js'
import { menu } from './menu.js'
import { antesDeEntrar } from '../interno/antes.js'

// El expediente de un prospecto: lo que dijo, lo que se le propuso, lo que tiene y lo que debe.

const PESTANAS = [
  ['resumen', 'Resumen'],
  ['visitas', 'Visitas'],
  ['propuesta', 'Propuesta'],
  ['cuenta', 'Sistema y cobro'],
  ['operacion', 'Operación'],
  ['construir', 'Construir'],
  ['bitacora', 'Bitácora'],
]

/** El encargo con lo que hay ahora mismo en el expediente. `fotos` trae los enlaces, si ya se pidieron. */
function encargoDe(p, tipo, fotos = archivosDe(p.id)) {
  const gastos = vigentes(p.id)
  return promptDe({
    p,
    tipo,
    fotos,
    hallazgos: store.lista('hallazgos', { prospecto_id: p.id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)),
    propuesta: propuestaDe(p.id),
    visitas: store.lista('visitas', { prospecto_id: p.id }).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || '')),
    marca: marcaDe(p),
    dominio: gastos.find((s) => s.tipo === 'dominio')?.nombre || '',
    correos: gastos.filter((s) => s.tipo === 'correo').map((s) => s.nombre),
  })
}

export function vistaExpediente({ id, consulta }) {
  let pestana = consulta.t || 'resumen'
  let encargo = null // demo o sistema; mientras nadie elija, lo decide en qué va
  let sigue = [] // lo que sigue con él, para saber qué hace cada botón
  let paso = null // en qué paso del camino estaba antes de repintar
  if (!store.uno('prospectos', id)) return void ir('/crm/prospectos')

  const m = marco('prospectos', pinta, {
    despues(main) {
      ponFotos(main)
      paso = mueveCamino(main, paso)
    },
  })

  function pinta(main) {
    const p = store.uno('prospectos', id)
    if (!p) return void ir('/crm/prospectos')
    const visitas = store.lista('visitas', { prospecto_id: id }).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''))
    const hallazgos = store.lista('hallazgos', { prospecto_id: id }).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
    const citas = store.lista('citas', (c) => c.prospecto_id === id && c.estado !== 'cancelada').sort((a, b) => (a.inicio || '9').localeCompare(b.inicio || '9'))
    const propuesta = store.lista('propuestas', { prospecto_id: id }).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0] || null
    const sistemas = store.lista('sistemas', { prospecto_id: id })
    const membresias = store.lista('membresias', { prospecto_id: id })
    const gastos = vigentes(id)
    const pagos = store.lista('pagos', { prospecto_id: id }).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))
    const bitacora = store.lista('bitacora', { prospecto_id: id }).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))
    const forma = V1.alcance.formas.find((f) => f.id === p.modalidad_interes)?.t
    const decisor = decisorDe(p, visitas)
    sigue = siguientePaso(p)

    // Antes de la primera visita, cómo empezarla; después, lo que contestó.
    const loQueDijo = () => {
      if (!visitas.length && p.nicho) return `<section class="ps-antes">${antesDeEntrar(p.nicho)}</section>`
      const vistos = hallazgos.filter((h) => h.estado !== 'mencionado')
      const mencionados = hallazgos.filter((h) => h.estado === 'mencionado')
      return `<section>
          <div class="hoy-lista-cab"><h2 class="a-h2">Lo que dijo</h2>${vistos.length ? `<span class="hoy-n a-num">${vistos.length}</span>` : ''}</div>
          ${
            vistos.length
              ? `<ol class="a-lista crm-hallazgos">${vistos
                  .map((h) => {
                    const s = SOL[h.elegida]
                    const interes = (h.rutas || []).filter((r) => r.reaccion === 'interesa' && r.sol !== h.elegida).map((r) => SOL[r.sol]?.nombre).filter(Boolean)
                    const no = (h.rutas || []).filter((r) => r.reaccion === 'no').map((r) => SOL[r.sol]?.nombre).filter(Boolean)
                    const gusto = s ? [s.nombre, ...interes] : interes
                    return `<li><p class="a-item-s">${esc(AREA[h.area]?.nombre || 'Lo dijo el cliente')}</p><p class="a-h3">${esc(h.titulo)}</p>
                      ${gusto.length ? `<p class="crm-gusto">${ico('listo')}<span>Le interesó: ${gusto.map(esc).join(', ')}</span></p>` : h.a_medida ? `<p class="crm-gusto">${ico('listo')}<span>Pide una solución a la medida</span></p>` : ''}
                      ${no.length ? `<p class="a-item-s">No le convenció: ${no.map(esc).join(', ')}</p>` : ''}
                      ${h.etiquetas?.length ? `<p class="a-item-s">${h.etiquetas.map(esc).join(' · ')}</p>` : ''}
                      ${h.nota ? `<p class="crm-cita-texto">«${esc(h.nota)}»</p>` : ''}</li>`
                  })
                  .join('')}</ol>`
              : `<p class="a-p">Todavía no hay diagnóstico, aparecerá aquí al terminar la primera visita con lo que respondió y lo que le interesó.</p>`
          }
          ${mencionados.length ? `<p class="a-k" style="margin-top:18px">También mencionó</p><p class="a-p">${mencionados.map((h) => esc(h.titulo)).join(' · ')}</p>` : ''}
        </section>`
    }

    const resumen = () => {
      return `
        <div class="crm-dos">
          <div class="exp-col">
            <section><div class="hoy-lista-cab"><h2 class="a-h2">Qué sigue</h2></div><ol class="pends" data-sigue>${sigue.map((x, i) => filaSigue(x, i === 0)).join('')}</ol></section>
            ${tarjetaTareas()}
            ${loQueDijo()}
          </div>
          <aside class="a-pila">
            ${tarjetaPagina()}
            ${tarjetaFotos(id)}
            <div class="a-tarjeta"><div class="a-entre"><p class="a-k">Contacto</p><button type="button" class="a-btn a-btn--ch a-btn--fantasma" data-editar>Editar</button></div>
              <dl class="a-datos" style="margin-top:8px">
                <dt>Persona</dt><dd>${esc(p.contacto || '—')}${p.puesto ? `, ${esc(p.puesto)}` : ''}</dd>
                ${decisor ? `<dt>Decide</dt><dd>${decisor.decide ? 'Esta persona' : `${esc(decisor.nombre || 'Otra persona')}, no estuvo en la primera visita`}</dd>` : ''}
                <dt>WhatsApp</dt><dd class="selectable">${p.telefono ? esc(telBonito(p.telefono)) : '—'}</dd>
                ${p.correo ? `<dt>Correo</dt><dd class="selectable">${esc(p.correo)}</dd>` : ''}
                ${p.direccion ? `<dt>Dirección</dt><dd class="selectable">${esc(p.direccion)}</dd>` : p.ubicacion?.lat ? '<dt>Dirección</dt><dd>Su ubicación quedó guardada</dd>' : ''}
                ${p.redes ? `<dt>Redes</dt><dd class="selectable">${esc(p.redes)}</dd>` : ''}
                ${p.mejor_hora ? `<dt>Mejor hora</dt><dd>${esc(p.mejor_hora)}</dd>` : ''}
                ${p.origen ? `<dt>Llegó por</dt><dd>${esc(ORIGENES.find((o) => o.id === p.origen)?.nombre || p.origen)}${p.recomendado_por ? `, ${esc(p.recomendado_por)}` : ''}</dd>` : ''}
                ${p.responsable ? `<dt>Lo atiende</dt><dd>${esc(nombreDe(p.responsable) || p.responsable)}</dd>` : ''}
              </dl>
            </div>
            ${
              p.alcance || p.presupuesto || forma
                ? `<div class="a-tarjeta"><p class="a-k">Hasta dónde quiere llegar</p>
              <dl class="a-datos" style="margin-top:8px">
                ${p.alcance ? `<dt>Alcance</dt><dd>${esc(V1.alcance.niveles.find((n) => n.id === p.alcance)?.t || p.alcance)}</dd>` : ''}
                ${p.presupuesto ? `<dt>Presupuesto</dt><dd>${esc(p.presupuesto)}</dd>` : ''}
                ${forma ? `<dt>Forma de pago</dt><dd>${esc(forma)}</dd>` : ''}
              </dl></div>`
                : ''
            }
            ${p.notas ? `<div class="a-tarjeta"><p class="a-k">Notas</p><p style="margin-top:6px;white-space:pre-wrap">${esc(p.notas)}</p></div>` : ''}
          </aside>
        </div>`
    }

    // Lo que hay que hacer por él: su entrega, que sale sola al venderle, y lo que se anota a mano.
    const tarjetaTareas = () => {
      const entrega = tareasDe(id, 'entrega')
      const sueltas = tareasDe(id, 'manual')
      const listas = entrega.filter((t) => t.hecha).length
      const faltan = sueltas.filter((t) => !t.hecha)
      return `
            ${
              entrega.length
                ? `<section><div class="hoy-lista-cab"><h2 class="a-h2">Su entrega</h2><span class="a-item-s hoy-quien">${listas === entrega.length ? 'Terminada' : `${listas} de ${entrega.length}`}</span></div>
              <div class="a-lista exp-tareas"><i class="exp-avance" style="--k:${listas / entrega.length}"><i></i></i>${entrega.map((t) => filaTarea(t)).join('')}</div></section>`
                : ''
            }
            <section><div class="hoy-lista-cab"><h2 class="a-h2">Pendientes</h2>${faltan.length ? `<span class="hoy-n a-num">${faltan.length}</span>` : ''}<button type="button" class="a-btn a-btn--ch hoy-quien" data-tarea-nueva>Agregar</button></div>
              ${sueltas.length ? `<div class="a-lista exp-tareas">${sueltas.map((t) => filaTarea(t)).join('')}</div>` : '<p class="a-p">Lo que alguno de los dos tenga que hacer por este negocio se anota aquí, y saldrá en «Para hoy» cuando toque.</p>'}</section>`
    }

    // la página que se le manda por WhatsApp: sale sola en cuanto hay un problema marcado
    const tarjetaPagina = () => {
      if (!visitas.length) return ''
      const enlace = enlacePagina(p)
      const cuando = mandada(p)
      return `<div class="a-tarjeta"><p class="a-k">Su página</p>
              <p class="a-item-s" style="margin-top:6px">${!enlace ? 'Marca un problema en la visita y aquí se armará su página.' : cuando ? `Se la mandaste ${esc(cuando)}.` : 'Su local, lo que más le pesa y cómo se resuelve, para que lo vea con calma.'}</p>
              ${enlace ? `<div class="a-fila" style="margin-top:12px"><button type="button" class="a-btn a-btn--ch" data-pagina>${cuando ? 'Mandar otra vez' : 'Mandársela'}</button><a class="a-btn a-btn--ch" target="_blank" rel="noopener" href="${esc(enlace)}">Verla</a><button type="button" class="a-btn a-btn--ch" data-pagina-copia="${esc(enlace)}">Copiar enlace</button></div>` : ''}
            </div>`
    }

    const lasVisitas = () =>
      visitas.length
        ? visitas
            .map((v) => {
              const quienes = (store.ajuste('presentadores') || []).filter((x) => (v.presentadores || []).includes(x.id)).map((x) => x.nombre)
              const min = v.inicio && v.fin ? Math.round((new Date(v.fin) - new Date(v.inicio)) / 60000) : null
              return `<div class="a-tarjeta crm-visita" data-visita="${v.id}">
                <div class="a-entre"><div><p class="a-k">${v.tipo === 2 ? 'Segunda visita' : 'Primera visita'}${quienes.length ? ` · ${quienes.map(esc).join(' y ')}` : ''}</p><p class="a-h3">${esc(fecha(v.inicio, 'larga'))}${v.inicio ? `, ${esc(fecha(v.inicio, 'hora'))}` : ''}</p></div>
                  <div class="a-fila">${min != null ? `<span class="a-chip a-chip--liso">${min} min</span>` : ''}<span class="a-chip a-chip--${v.estado === 'terminada' ? 'ok' : v.estado === 'en_curso' ? 'azul' : 'alerta'}">${{ terminada: 'Completa', en_curso: 'Sin terminar', salida_rapida: 'Terminó antes' }[v.estado] || 'Sin terminar'}</span></div></div>
                <dl class="a-datos" style="margin-top:12px">
                  <dt>Ánimo</dt><dd>${esc(ANIMOS.find((a) => a.id === v.animo)?.t || '—')}</dd>
                  <dt>En qué quedó</dt><dd>${esc(RESULTADOS.find((r) => r.id === v.resultado)?.t || '—')}</dd>
                  ${v.datos?.correccion ? `<dt>Corrigió</dt><dd>${esc(v.datos.correccion)}</dd>` : ''}
                  ${v.datos?.decision ? `<dt>Decidió</dt><dd>${esc(v.datos.decision)}</dd>` : ''}
                </dl>
                ${v.notas ? `<p style="margin-top:12px;white-space:pre-wrap">${esc(v.notas)}</p>` : ''}
                <div class="a-fila" style="margin-top:12px">
                  ${v.audio_ruta ? `<button type="button" class="a-btn a-btn--ch" data-audio="${esc(v.audio_ruta)}">Escuchar la grabación · ${duracion(v.audio_seg)}</button>` : v.graba ? '<span class="a-item-s">Se pidió grabar, pero el audio no está en este dispositivo ni en la nube.</span>' : ''}
                  ${v.estado === 'en_curso' && v.tipo !== 2 ? `<a class="a-btn a-btn--ch" href="#/visita/${v.id}">Retomar la presentación</a>` : ''}
                  <a class="a-btn a-btn--ch a-btn--fantasma" href="#/visita/${v.id}/cierre">Editar el cierre</a>
                </div>
                <div data-reproductor></div>
              </div>`
            })
            .join('')
        : vacio('Todavía no hay visitas', 'Cada visita quedará aquí con su fecha, quién fue y el audio si grabaste.', `<a class="a-btn a-btn--pri" href="#/presala?p=${id}">Preparar la visita</a>`)

    const laPropuesta = () => {
      if (!propuesta) return vacio('Todavía no hay propuesta', 'Aquí se arma la segunda visita, con la demo, lo que incluye y los precios.', '<button type="button" class="a-btn a-btn--pri" data-propuesta>Preparar la propuesta</button>')
      const e = estadoPropuesta(propuesta)
      const falta = faltaEnPropuesta(propuesta)
      const dijoSi = propuesta.modalidad && propuesta.modalidad !== 'pensar' && !membresias.some((x) => x.estado !== 'cancelada')
      const precios = [
        ['Pago único', Number(propuesta.precio_contado) || 0, 'contado'],
        ['Mes a mes', precioPlazo(propuesta, 1).total, 'mensual'],
        ['6 meses', precioPlazo(propuesta, 6).total, 'semestral'],
        ['12 meses', precioPlazo(propuesta, 12).total, 'anual'],
      ].filter(([, n]) => n > 0)
      return `
        <div class="crm-dos">
          <section class="exp-col">
            <div><div class="hoy-lista-cab"><h2 class="a-h2">${esc(propuesta.titulo || 'Propuesta')}</h2><span class="a-chip a-chip--${e.chip} hoy-quien">${esc(e.t)}</span></div>
            ${propuesta.resumen ? `<p class="exp-resumen">${esc(propuesta.resumen)}</p>` : ''}</div>
            ${precios.length ? `<div class="exp-precios">${precios.map(([t, n, k]) => `<div class="exp-precio ${propuesta.modalidad === k ? 'es-elegido' : ''}"><span>${t}</span><b class="a-num">${dinero(n)}</b>${propuesta.modalidad === k ? `<small>${ico('listo')}La eligió</small>` : ''}</div>`).join('')}</div>` : ''}
            ${propuesta.incluye?.length ? `<div><p class="a-k">Incluye</p><ul class="exp-incluye">${propuesta.incluye.map((x) => `<li>${ico('listo')}<span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}
            <dl class="a-datos">
              <dt>Demo</dt><dd>${propuesta.demo_url ? `<a class="a-enlace" target="_blank" rel="noopener" href="${esc(propuesta.demo_url)}">${esc(propuesta.demo_url.replace(/^https?:\/\//, ''))}</a>` : 'Se mostrarán las del catálogo que le interesaron'}</dd>
              <dt>Prueba</dt><dd>${propuesta.prueba_dias ? `${propuesta.prueba_dias} días` : 'No se ofrece'}</dd>
              ${propuesta.vigencia ? `<dt>Vigencia</dt><dd>El precio se respeta hasta el ${esc(fecha(propuesta.vigencia, 'completa'))}</dd>` : ''}
              ${propuesta.mantenimiento ? `<dt>Soporte</dt><dd>${esc(propuesta.mantenimiento)}</dd>` : ''}
              ${propuesta.modalidad === 'pensar' ? '<dt>Contestó</dt><dd class="a-fuerte">Lo va a pensar</dd>' : ''}
            </dl>
            ${propuesta.notas ? `<div><p class="a-k">Notas internas</p><p class="a-p" style="margin-top:4px">${esc(propuesta.notas)}</p></div>` : ''}
          </section>
          <aside class="a-pila">
            ${
              dijoSi
                ? `<div class="a-tarjeta"><p class="a-k">Dijo que sí</p><p class="a-p" style="margin-top:6px">Eligió ${esc(nombreModalidad(propuesta.modalidad).toLowerCase())}. Al activarlo empieza su cobro y sale su lista de entrega.</p><button type="button" class="a-btn a-btn--pri" style="margin-top:12px" data-activar>Activar</button></div>`
                : ''
            }
            ${!falta && (dijoSi || propuesta.estado === 'aceptada') ? `<div class="a-tarjeta"><p class="a-k">Su acuerdo</p><p class="a-p" style="margin-top:6px">${esc(estadoAcuerdo(p))}.</p><button type="button" class="a-btn" style="margin-top:12px" data-acuerdo>${acuerdoDe(p).mandado ? 'Verlo' : 'Mandárselo'}</button></div>` : ''}
            <div class="a-tarjeta"><p class="a-k">Mandársela por enlace</p>
              <p class="a-p" style="margin-top:6px">${falta ? `${esc(falta)} Complétala para poder mandarla.` : propuesta.enviada ? `Se la mandaste ${esc(relativo(propuesta.enviada))}, la abre en su teléfono sin instalar nada.` : 'La verá en su teléfono con sus precios, y podrá probar su sistema y enseñárselo a quien decide.'}</p>
              <div class="a-fila" style="margin-top:12px">${falta ? '<button type="button" class="a-btn" data-propuesta>Completarla</button>' : `<button type="button" class="a-btn ${dijoSi || propuesta.enviada ? '' : 'a-btn--pri'}" data-mandar>${propuesta.enviada ? 'Mandarla otra vez' : 'Mandársela'}</button>${propuesta.enviada ? `<a class="a-btn a-btn--ch" target="_blank" rel="noopener" href="${esc(enlacePropuesta(propuesta))}">Verla</a><button type="button" class="a-btn a-btn--ch" data-pagina-copia="${esc(enlacePropuesta(propuesta))}">Copiar enlace</button>` : ''}`}</div>
            </div>
            <div class="a-tarjeta"><p class="a-k">Segunda visita</p>
              <p class="a-p" style="margin-top:6px">${precios.length ? 'Le recuerda lo que dijo y lo deja probar su sistema.' : 'Faltan los precios, sin ellos la escena «Cómo se paga» saldrá vacía.'}</p>
              <div class="a-fila" style="margin-top:12px"><a class="a-btn" href="#/visita2/${id}">Presentar</a><button type="button" class="a-btn a-btn--fantasma" data-propuesta>Editar</button></div>
            </div>
            ${
              !dijoSi && propuesta.estado !== 'aceptada' && (propuesta.enviada || propuesta.estado === 'presentada')
                ? `<div class="a-tarjeta"><p class="a-k">Su respuesta</p><p class="a-p" style="margin-top:6px">${propuesta.estado === 'rechazada' ? 'Dijo que no, si cambia de opinión anótalo aquí.' : 'Cuando conteste, anótalo y se hará lo que sigue.'}</p><button type="button" class="a-btn" style="margin-top:12px" data-respuesta>¿Qué contestó?</button></div>`
                : ''
            }
          </aside>
        </div>`
    }

    const laCuenta = () => `
      <section><div class="hoy-lista-cab"><h2 class="a-h2">Su sistema</h2><button type="button" class="a-btn a-btn--ch hoy-quien" data-nuevo-sistema>Agregar</button></div>
        ${sistemas.length ? `<ol class="pends">${sistemas.map((x) => filaSistema(x, true)).join('')}</ol>` : '<p class="a-p">Deberías registrar aquí su sistema cuando lo entregues, así podrás cuidarlo a distancia.</p>'}
      </section>
      <section class="a-seccion"><div class="hoy-lista-cab"><h2 class="a-h2">Su membresía</h2>${membresias.length ? '' : '<button type="button" class="a-btn a-btn--ch hoy-quien" data-nueva-membresia>Agregar</button>'}</div>
        ${membresias.length ? `<ol class="pends">${membresias.map((x) => filaCuenta(x, true)).join('')}</ol>` : '<p class="a-p">Todavía no tiene membresía, aparecerá cuando acepte su propuesta.</p>'}
      </section>
      <section class="a-seccion"><div class="hoy-lista-cab"><h2 class="a-h2">Su dominio y su correo</h2><button type="button" class="a-btn a-btn--ch hoy-quien" data-agrega-gasto>Agregar</button></div>
        ${gastos.length ? `<ol class="pends">${gastos.map(filaServicio).join('')}</ol>` : '<p class="a-p">Anota su dominio en cuanto lo compres, te avisaré antes de que venza.</p>'}
        ${membresias.length ? `<p class="gas-deja">${esc(deja(id))}. <a class="a-enlace" href="#/crm/gastos">Ver lo que pagamos</a></p>` : ''}
      </section>
      <section class="a-seccion"><div class="hoy-lista-cab"><h2 class="a-h2">Sus pagos</h2><button type="button" class="a-btn a-btn--ch hoy-quien" data-pago-suelto>Registrar un pago</button></div>
        ${pagos.length ? `<ol class="pends">${pagos.map((x) => filaPago(x, true)).join('')}</ol>` : '<p class="a-p">Todavía no ha pagado nada, cada pago quedará aquí con su recibo.</p>'}
      </section>`

    // El encargo para Claude: qué falta conseguir, el texto ya armado y dónde queda lo que construya.
    const elPrompt = () => {
      const tipo = encargo || (p.etapa === 'cliente' || propuesta?.estado === 'aceptada' ? 'sistema' : 'demo')
      const { texto, faltan } = encargoDe(p, tipo)
      const L = materialDe(p, propuesta)
      const suyo = sistemas[0]
      return `
        <div class="crm-dos">
          <section class="con">
            <div class="con-tipos" role="group" aria-label="Qué se construye">${ENCARGOS.map((x) => `<button type="button" class="con-tipo" data-encargo="${x.id}" aria-pressed="${x.id === tipo}"><b>${x.t}</b><span>${x.d}</span></button>`).join('')}</div>
            <div class="a-tarjeta con-listo">
              <h2 class="a-h2">El encargo para Claude</h2>
              <p class="a-p">Se armó solo con lo que dijo, su operación y su marca. Ábrelo en Claude Code, pégalo y te contestará con un plan.</p>
              ${faltan.length ? `<ul class="crm-puntos con-ojo">${faltan.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
              <div class="a-fila"><button type="button" class="a-btn a-btn--pri a-btn--g" data-copiar-prompt>Copiar el encargo</button><a class="a-btn a-btn--g" target="_blank" rel="noopener" href="https://claude.ai/code">Abrir Claude Code</a></div>
              <details class="con-ver"><summary>Leerlo antes</summary>
                <textarea class="a-in crm-prompt selectable" data-prompt readonly spellcheck="false" aria-label="El encargo para Claude">${esc(texto)}</textarea>
                <button type="button" class="a-btn a-btn--ch" data-bajar-material>Descargarlo con sus fotos</button>
              </details>
            </div>
            <div class="a-tarjeta con-enlace">
              <h3 class="a-h3">${tipo === 'demo' ? 'Cuando esté su demo' : 'Cuando esté su sistema'}</h3>
              ${
                tipo === 'demo'
                  ? propuesta?.demo_url
                    ? `<p class="a-p">Es la que se abrirá en la segunda visita y en su propuesta: <a class="a-enlace" target="_blank" rel="noopener" href="${esc(propuesta.demo_url)}">${esc(propuesta.demo_url.replace(/^https?:\/\//, ''))}</a></p><button type="button" class="a-btn" data-pon-demo>Cambiar el enlace</button>`
                    : '<p class="a-p">Claude te dará un enlace. Con pegarlo aquí se abrirá en la segunda visita y en su propuesta.</p><button type="button" class="a-btn" data-pon-demo>Pegar el enlace</button>'
                  : suyo
                    ? `<p class="a-p">«${esc(suyo.nombre)}» ya está registrado, en Sistemas verás si se calla.</p><button type="button" class="a-btn" data-tab="cuenta">Ver su sistema</button>`
                    : '<p class="a-p">Regístralo con su dirección web, así sabrás si deja de funcionar y se le cobrará solo.</p><button type="button" class="a-btn" data-nuevo-sistema>Registrarlo</button>'
              }
            </div>
          </section>
          <aside class="a-pila">${tarjetaMaterial(L)}</aside>
        </div>`
    }

    const laBitacora = () => `
      <form class="crm-nota" data-nota><input class="a-in" name="nota" placeholder="Anotar algo en el expediente" autocomplete="off" /><button type="submit" class="a-btn a-btn--pri">Anotar</button></form>
      ${bitacora.length ? `<ol class="crm-bitacora">${bitacora.map((b) => `<li><span class="a-k">${esc(fecha(b.creado, 'corta'))} · ${esc(fecha(b.creado, 'hora'))}${b.quien ? ` · ${esc(b.quien)}` : ''}</span><p>${esc(b.texto)}</p></li>`).join('')}</ol>` : `<p class="a-p" style="margin-top:16px">Esta es su bitácora, aquí quedará cada visita, aviso y pago.</p>`}`

    const tel = String(p.telefono || '').replace(/\D/g, '')
    const mapa = comoLlegar(p)
    // Lo de todos los días, a un toque. Si falta el dato, el mismo botón lo pide.
    const rapidos = [
      tel ? `<a class="exp-b" href="tel:${esc(tel)}">${ico('telefono')}<span>Llamar</span></a>` : `<button type="button" class="exp-b es-falta" data-falta="telefono">${ico('telefono')}<span>Llamar</span></button>`,
      `<button type="button" class="exp-b ${tel ? '' : 'es-falta'}" ${tel ? 'data-seguimiento' : 'data-falta="telefono"'}>${ico('mensaje')}<span>WhatsApp</span></button>`,
      mapa ? `<a class="exp-b" target="_blank" rel="noopener" href="${esc(mapa)}">${ico('pin')}<span>Llegar</span></a>` : `<button type="button" class="exp-b es-falta" data-falta="direccion">${ico('pin')}<span>Llegar</span></button>`,
      `<a class="exp-b" href="#/presala?p=${id}">${ico('agenda')}<span>Visitar</span></a>`,
      `<button type="button" class="exp-b" data-mas-exp aria-haspopup="dialog">${ico('puntos')}<span>Más</span></button>`,
    ]
    const quien = [p.contacto && `${p.contacto}${p.puesto ? `, ${p.puesto.toLowerCase()}` : ''}`, p.direccion].filter(Boolean)
    main.innerHTML = `
      <p class="a-k crm-miga"><a class="a-enlace" href="#/crm/prospectos">Prospectos</a> / ${esc(giro(p))}</p>
      ${cab({
        t: esc(p.negocio),
        extra: quien.length ? `<p class="hoy-lectura exp-quien">${quien.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : '',
        emblema: emblemaGiro(NICHO[p.nicho]?.icono || 'general'),
        acc: `<div class="exp-bs">${rapidos.join('')}</div>`,
      })}
      ${camino(p)}
      <div class="a-tabs" role="tablist">${PESTANAS.map(([k, t]) => `<button type="button" class="a-tab" role="tab" data-tab="${k}" aria-selected="${pestana === k}">${t}</button>`).join('')}</div>
      <div class="crm-cuerpo" data-cuerpo>${pestana === 'visitas' ? lasVisitas() : pestana === 'propuesta' ? laPropuesta() : pestana === 'cuenta' ? laCuenta() : pestana === 'bitacora' ? laBitacora() : pestana === 'construir' ? elPrompt() : resumen()}</div>`
  }

  const P = () => store.uno('prospectos', id)
  const aPestana = (t) => {
    pestana = t
    history.replaceState(null, '', `#/crm/prospecto/${id}?t=${t}`)
    m.repinta({ tab: true })
  }
  /** Lo que se usa de vez en cuando: vive en «Más» para no estorbar. */
  function masOpciones() {
    const p = P()
    const fuera = p.etapa === 'pausa' || p.etapa === 'perdido'
    return menu(p.negocio, [
      { id: 'editar', t: 'Editar sus datos', ico: 'lapiz', hace: () => editarProspecto(p) },
      { id: 'cita', t: 'Agendar una cita', ico: 'cita', hace: () => editarCita(null, id) },
      { id: 'demos', t: 'Ver sus demos', ico: 'pagina', hace: () => ir(`/demos?p=${id}`) },
      { id: 'tarea', t: 'Anotar un pendiente', ico: 'tarea', hace: () => dlgTarea(null, id) },
      !fuera && { id: 'pausa', t: 'Ponerlo en pausa', ico: 'reloj', hace: () => cambiaEtapa(p, 'pausa') },
      !fuera && { id: 'perdido', t: 'No avanzó', ico: 'cerrar', hace: () => cambiaEtapa(p, 'perdido') },
      { id: 'borrar', t: 'Eliminar este negocio', ico: 'borrar', peligro: true, hace: () => elimina(p) },
    ])
  }
  async function elimina(p) {
    // el dinero que ya entró no se borra con el negocio
    if (store.lista('pagos', { prospecto_id: id }).length || store.lista('membresias', (x) => x.prospecto_id === id && x.estado !== 'cancelada').length)
      return void dialogo({ titulo: 'No se puede eliminar', html: '<p class="dlg-texto">Este negocio tiene pagos o una membresía, si se eliminara tus cuentas dejarían de cuadrar. Podrías ponerlo en pausa o marcar que no avanzó.</p>', acciones: [{ id: 'no', texto: 'Entendido', pri: true }] })
    if (!(await confirmar({ titulo: `¿Eliminar a ${p.negocio}?`, texto: 'Se borrarán sus visitas, su propuesta, sus fotos y sus pendientes para todo el equipo.', si: 'Eliminar', peligro: true }))) return
    for (const t of ['hallazgos', 'visitas', 'citas', 'propuestas', 'tareas', 'fotos']) store.lista(t, { prospecto_id: id }).forEach((x) => store.borrar(t, x.id))
    store.borrar('prospectos', id)
    ir('/crm/prospectos')
    aviso('Negocio eliminado.')
  }
  const propuestaActual = () => propuestaDe(id)
  const envio = (e) => {
    if (!e.target.matches('[data-nota]')) return
    e.preventDefault()
    const v = e.target.nota.value.trim()
    if (!v) return
    e.target.nota.value = ''
    e.target.nota.blur()
    store.anotar(id, 'nota', v, null, sesion.nombre)
  }
  m.main.addEventListener('submit', envio)
  const q = [
    alTocar(m.main, '[data-tab]', (b) => {
      // la operación (mesas, equipo, carta y reglas) tiene su propia pantalla
      if (b.dataset.tab === 'operacion') return void ir(`/crm/prospecto/${id}/operacion`)
      aPestana(b.dataset.tab)
    }),
    alTocar(m.main, '[data-encargo]', (b) => {
      encargo = b.dataset.encargo
      m.repinta({ tab: true })
    }),
    alTocar(m.main, '[data-copiar-prompt]', async (b) => {
      const tipo = m.main.querySelector('[data-encargo][aria-pressed="true"]').dataset.encargo
      b.disabled = true
      // con conexión, las fotos van con su enlace y Claude las baja solo
      const fotos = await enlacesDe(id).catch(() => [])
      b.disabled = false
      const todas = archivosDe(id).map((x) => fotos.find((y) => y.f.id === x.f.id) || x)
      const { texto } = encargoDe(P(), tipo, todas)
      const sin = todas.filter((x) => !x.url).length
      if (!(await copiar(texto))) {
        m.main.querySelector('.con-ver').open = true
        m.main.querySelector('[data-prompt]').select()
        return aviso('No se pudo copiar solo, el texto ya está seleccionado.')
      }
      aviso(sin ? `Encargo copiado, adjunta también ${sin === 1 ? 'su foto' : `sus ${sin} fotos`}.` : 'Encargo copiado, ya puedes pegarlo en Claude Code.', { tipo: 'ok' })
    }),
    alTocar(m.main, '[data-bajar-material]', () => bajaMaterial(P(), m.main.querySelector('[data-prompt]').value)),
    alTocar(m.main, '[data-consigue]', (b) => (b.dataset.consigue === 'propuesta' ? editarPropuesta(propuestaActual(), P()) : CONSIGUE[b.dataset.consigue](P()))),
    alTocar(m.main, '[data-pide-material]', () => pedirMaterial(P(), materialDe(P(), propuestaActual()).filter((x) => x.pide && !x.listo))),
    alTocar(m.main, '[data-pon-demo]', () => pegarDemo(P(), propuestaActual())),
    alTocar(m.main, '[data-editar]', () => editarProspecto(P())),
    alTocar(m.main, '[data-cita-nueva]', () => editarCita(null, id)),
    alTocar(m.main, '[data-cita]', (b) => editarCita(store.uno('citas', b.dataset.cita))),
    alTocar(m.main, '[data-seguimiento]', () => avisar({ prospecto: P(), tipo: 'seguimiento' })),
    alTocar(m.main, '[data-pagina]', () => mandarPagina(P())),
    alTocar(m.main, '[data-pagina-copia]', async (b) => aviso((await copiar(b.dataset.paginaCopia)) ? 'Enlace copiado.' : 'No se pudo copiar.')),
    alTocar(m.main, '[data-propuesta]', () => editarPropuesta(propuestaActual(), P())),
    alTocar(m.main, '[data-mandar]', () => mandarPropuesta(P(), propuestaActual())),
    alTocar(m.main, '[data-acuerdo]', () => dlgAcuerdo(P(), propuestaActual())),
    alTocar(m.main, '[data-respuesta]', () => dlgRespuesta(P(), propuestaActual())),
    alTocar(m.main, '[data-activar]', () => {
      activa(P(), propuestaActual())
      aPestana('resumen')
    }),
    alTocar(m.main, '[data-haz]', (b) => {
      const x = sigue.find((y) => y.id === b.closest('[data-pend]').dataset.pend)
      if (x) haz(x, x[b.dataset.haz])
    }),
    alTocar(m.main, '[data-etapa]', (b) => cambiaEtapa(P(), b.dataset.etapa)),
    alTocar(m.main, '[data-retomar]', () => retoma(P())),
    alTocar(m.main, '[data-falta]', (b) => editarProspecto(P(), b.dataset.falta)),
    alTocar(m.main, '[data-mas-exp]', masOpciones),
    alTocar(m.main, '[data-tomar]', () => tomarFoto(id)),
    alTocar(m.main, '[data-foto]', (b) => verFoto(store.uno('fotos', b.dataset.foto))),
    alTocar(m.main, '[data-tarea-nueva]', () => dlgTarea(null, id)),
    alTocar(m.main, '[data-hecha]', (b) => cambiaTarea(store.uno('tareas', b.closest('[data-tarea]').dataset.tarea))),
    alTocar(m.main, '[data-editar-tarea]', (b) => dlgTarea(store.uno('tareas', b.closest('[data-tarea]').dataset.tarea))),
    alTocar(m.main, '[data-nuevo-sistema]', () => editarSistema(null, id)),
    ...accionesSistema(m.main),
    alTocar(m.main, '[data-nueva-membresia]', () => editarMembresia(null, P())),
    ...accionesCuenta(m.main),
    ...accionesServicio(m.main),
    alTocar(m.main, '[data-agrega-gasto]', () => agregaA(store.uno('prospectos', id))),
    alTocar(m.main, '[data-pago-suelto]', () => {
      const suyas = store.lista('membresias', (x) => x.prospecto_id === id && x.estado !== 'cancelada')
      dlgPago({ prospecto: P(), membresia: suyas.find(requiereAtencion) || suyas[0] || null })
    }),
    alTocar(m.main, '[data-audio]', async (b) => {
      const z = b.closest('[data-visita]').querySelector('[data-reproductor]')
      b.disabled = true
      const url = await archivos.url('grabaciones', b.dataset.audio)
      z.innerHTML = url ? `<audio controls autoplay src="${esc(url)}" style="width:100%;margin-top:12px"></audio>` : `<p class="a-error" style="margin-top:10px">El audio no está aquí, si se grabó en otro dispositivo podría seguir subiendo.</p>`
    }),
  ]
  return () => {
    m.main.removeEventListener('submit', envio)
    q.forEach((f) => f())
    m.cerrar()
  }
}

export { dia }

/** El enlace de su demo: queda en la propuesta, que es de donde lo abren la segunda visita y su página. */
async function pegarDemo(p, q) {
  await dialogo({
    titulo: 'El enlace de su demo',
    ancho: 480,
    html: `<label class="a-campo"><span>Pégalo aquí</span><input class="a-in" name="url" type="url" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(q?.demo_url || '')}" autofocus /></label>`,
    acciones: [
      { id: 'no', texto: 'Cancelar' },
      { id: 'ok', texto: 'Guardar', pri: true },
    ],
    antesDeCerrar(id, dlg) {
      if (id !== 'ok') return
      const url = dlg.querySelector('[name="url"]').value.trim()
      if (url && !/^https:\/\/\S+\.\S+/.test(url)) return aviso('Ese enlace no está completo, debe empezar con https://'), false
      store.guardar('propuestas', { ...(q ? { id: q.id } : { prospecto_id: p.id, estado: 'borrador', titulo: `Sistema para ${p.negocio}` }), demo_url: url || null })
      if (url) store.anotar(p.id, 'propuesta', 'Ya está su demo.', null, sesion.nombre)
      aviso(url ? 'Guardado, se abrirá en la segunda visita.' : 'Se quitó el enlace.', { tipo: 'ok' })
      return 'ok'
    },
  })
}
