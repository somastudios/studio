import { store } from '../data/store.js'
import { sesion } from '../app/sesion.js'
import { dia, diasPara, dinero, fecha, mayus, relativo, sumaDias } from '../app/util.js'
import { comoLlegar, distancia, metros } from '../app/mapa.js'
import { EN_PROCESO } from '../data/esquema.js'
import { TIPOS_CITA } from './dialogos.js'
import { DE_COBRO, debePagar, estadoMembresia, nombreModalidad, requiereAtencion } from './cobranza.js'
import { faltaRecibo } from './recibo.js'
import { enlacePagina, mandada } from './pagina.js'
import { faltaEnPropuesta, propuestaDe } from './propuesta.js'
import { nombreDe, porHacer } from './tareas.js'
import { porRenovar, proxima, yaNoPaga } from './servicios.js'

// Qué toca hoy. Nadie lo apunta: sale de lo que ya está en el CRM (citas, membresías, propuestas,
// visitas, pagos, sistemas y tareas), siempre con lo que hay que hacer a un toque.
//
//   { id, que, nivel, hora, p, t, d, acc, otra, de }
//
//   que     de qué se trata; decide su icono y su color
//   nivel   0 se atrasó · 1 es para hoy · 2 puede esperar
//   acc     la acción: { t, hace } la resuelve hoy.js, { t, ir } lleva a una pantalla, { t, url } sale
//   de      de quién es: ids de los presentadores; vacío, de los dos

const PESO = { visita: 0, cobro: 1, prueba: 1.5, propuesta: 2, recibo: 3, confirmar: 4, pagina: 5, renovar: 5.5, sistema: 6, tarea: 7, sigue: 8, ruta: 9 }
const SI = ['mensual', 'semestral', 'anual', 'contado', 'prueba']
const hace = (iso) => (iso ? (Date.now() - new Date(iso)) / 864e5 : Infinity) // en días, con decimales
const minuscula = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : '')
const tipoDe = (c) => TIPOS_CITA.find(([k]) => k === c.tipo)?.[1] || 'Cita'

/** Lo que alguien dejó para después, en este dispositivo: { id: 'AAAA-MM-DD' en que vuelve }. */
const LUEGO = 'soma.luego'
const luegos = () => {
  try {
    return JSON.parse(localStorage.getItem(LUEGO)) || {}
  } catch {
    return {}
  }
}
/** Lo quita de la lista hasta mañana. Una tarea se mueve de fecha para todos; lo demás, solo aquí. */
export function dejaParaManana(x) {
  const manana = dia(sumaDias(dia(), 1))
  if (x.tarea) return void store.guardar('tareas', { id: x.tarea.id, para: manana })
  const l = Object.fromEntries(Object.entries(luegos()).filter(([, d]) => d > dia()))
  try {
    localStorage.setItem(LUEGO, JSON.stringify({ ...l, [x.id]: manana }))
  } catch {}
}

export function pendientes() {
  const hoy = dia()
  const ya = Date.now()
  const salen = []
  const prospectos = store.lista('prospectos')
  const P = new Map(prospectos.map((p) => [p.id, p]))
  const citas = store.lista('citas', (c) => c.estado !== 'cancelada' && c.estado !== 'hecha')
  const avisos = store.lista('avisos')
  const membresias = store.lista('membresias')
  const ultimo = (pid, tipos, si) => avisos.filter((a) => a.prospecto_id === pid && tipos.includes(a.tipo) && (!si || si(a))).sort((a, b) => (b.enviado || '').localeCompare(a.enviado || ''))[0]
  const avisado = (pid, tipos, dias, si) => {
    const a = ultimo(pid, tipos, si)
    return a && hace(a.enviado) < dias ? a : null
  }
  const pon = (x) => salen.push({ otra: null, hora: '', t: x.p?.negocio || 'Sin prospecto', de: x.p?.responsable ? [x.p.responsable] : [], ...x })

  // «Venció hace 2 días» → «Su membresía venció hace 2 días»; lo que no encaja se dice tal cual
  const debe = (m) => {
    const e = estadoMembresia(m)
    const que = m.modalidad === 'contado' ? 'Pago único' : 'Su membresía'
    return /^(Venció|Vence)/.test(e.texto) ? `${que} ${minuscula(e.texto)}` : e.texto
  }
  const porCobrar = membresias.filter(requiereAtencion)
  const conCobro = new Set() // a quien ya se va a ver hoy para cobrarle no se le repite el aviso

  // ── Citas ──
  for (const c of citas) {
    const p = P.get(c.prospecto_id)
    const de = [].concat(c.quien || []).filter(Boolean)
    const base = { p, cita: c, ...(de.length ? { de } : {}) }
    if (!c.inicio) {
      if (p && hace(c.creado) > 1 && !avisado(p.id, ['cita', 'seguimiento'], 2)) pon({ ...base, id: `acordar:${c.id}`, que: 'confirmar', nivel: 1, d: `Falta acordar la fecha de su ${minuscula(tipoDe(c))}`, acc: { t: 'Escribirle', hace: 'escribir' }, otra: { t: 'Poner fecha', hace: 'cita' } })
      continue
    }
    const d = dia(c.inicio)
    const hora = fecha(c.inicio, 'hora')
    const falta = (new Date(c.inicio) - ya) / 36e5
    if (d < hoy) {
      if (hace(c.inicio) < 15) pon({ ...base, id: `sin-marcar:${c.id}`, que: 'visita', nivel: 0, d: `${tipoDe(c)} ${relativo(c.inicio)}, sigue sin marcar`, acc: { t: 'Ya se hizo', hace: 'cita-hecha' }, otra: { t: 'Mover', hace: 'cita' } })
    } else if (d === hoy) {
      const mapa = p && comoLlegar(p)
      const paso = falta < -((c.minutos || 45) / 60 + 0.75)
      const acc = paso
        ? { t: 'Ya se hizo', hace: 'cita-hecha' }
        : c.tipo === 'visita2' && p
          ? { t: 'Presentar', ir: `/visita2/${p.id}` }
          : c.tipo === 'visita1'
            ? { t: 'Presentar', ir: `/presala${p ? `?p=${p.id}` : ''}` }
            : c.tipo === 'cobro' && p
              ? { t: 'Cobrar', hace: 'pagar' }
              : c.tipo === 'llamada' && p?.telefono
                ? { t: 'Llamar', url: `tel:${p.telefono}` }
                : { t: 'Ya se hizo', hace: 'cita-hecha' }
      const suya = c.tipo === 'cobro' && porCobrar.find((m) => m.prospecto_id === c.prospecto_id)
      if (suya) conCobro.add(suya.id)
      pon({ ...base, id: `cita:${c.id}`, que: 'visita', nivel: paso ? 0 : 1, hora: c.inicio, membresia: suya || null, d: `${tipoDe(c)}${paso ? `, era a las ${hora}` : ` a las ${hora}`}${suya ? `. ${debe(suya)}${debePagar(suya) ? `, son ${dinero(debePagar(suya))}` : ''}` : ''}`, acc, otra: paso ? { t: 'Mover', hace: 'cita' } : mapa ? { t: 'Cómo llegar', url: mapa } : null })
    } else if (falta <= 36 && c.estado === 'pendiente' && p) {
      const a = avisado(p.id, ['cita'], 2)
      pon({ ...base, id: `confirmar:${c.id}`, que: 'confirmar', nivel: a ? 2 : 1, d: a ? `Le preguntaste ${relativo(a.enviado)}, falta que conteste` : `Su cita es ${relativo(c.inicio)} a las ${hora}, falta confirmarla`, acc: a ? { t: 'Ya confirmó', hace: 'cita-confirmada' } : { t: 'Confirmarle', hace: 'confirmar' }, otra: a ? null : { t: 'Ya confirmó', hace: 'cita-confirmada' } })
    }
  }

  // ── Lo que hay que cobrar ──
  for (const m of porCobrar) {
    const p = P.get(m.prospecto_id)
    if (!p || conCobro.has(m.id)) continue
    const e = estadoMembresia(m)
    const suyo = (x) => !x.membresia_id || x.membresia_id === m.id
    // a prueba no se le cobra: se le pregunta si se queda
    if (m.modalidad === 'prueba') {
      const a = avisado(p.id, ['prueba'], 3, suyo)
      const queda = { t: '¿Se queda?', hace: 'queda' }
      const pregunta = { t: 'Preguntarle', hace: 'avisar' }
      pon({ id: `prueba:${m.id}`, que: 'prueba', p, membresia: m, nivel: a ? 2 : e.dias < 0 ? 0 : 1, d: a ? `${e.texto}, le preguntaste ${relativo(a.enviado)}` : `${e.texto}, falta saber si se queda`, acc: a ? queda : pregunta, otra: a ? pregunta : queda })
      continue
    }
    const vencida = e.id === 'vencida' || (e.id === 'por_cobrar' && e.dias <= -3) || (e.id === 'por_renovar' && e.dias < 0)
    const son = debePagar(m)
    const a = avisado(p.id, DE_COBRO, 3, suyo)
    pon({
      id: `cobro:${m.id}`, que: 'cobro', p, membresia: m,
      nivel: a ? 2 : vencida ? 0 : 1,
      d: `${debe(m)}${a ? `, le avisaste ${relativo(a.enviado)}` : son ? `, son ${dinero(son)}` : ''}`,
      acc: a ? { t: 'Ya pagó', hace: 'pagar' } : { t: 'Avisarle', hace: 'avisar' },
      otra: a ? { t: 'Avisarle', hace: 'avisar' } : { t: 'Ya pagó', hace: 'pagar' },
    })
  }
  for (const g of store.lista('pagos', (g) => faltaRecibo(g) && hace(g.fecha || g.creado) < 31)) {
    const p = P.get(g.prospecto_id)
    if (p) pon({ id: `recibo:${g.id}`, que: 'recibo', nivel: 1, p, pago: g, d: `Pagó ${dinero(g.monto)}, falta mandarle su recibo`, acc: { t: 'Mandárselo', hace: 'recibo' } })
  }

  // ── Quien escribió en la página: entre más pronto se le conteste, mejor ──
  for (const x of store.lista('web_expedientes', (x) => (x.va || 'nuevo') === 'nuevo' && !x.prospecto_id))
    pon({ id: `web:${x.id}`, que: 'web', nivel: hace(x.creado) > 1 ? 0 : 1, p: null, t: x.negocio || 'Alguien', d: `${x.completo ? 'Hizo el diagnóstico en la página' : 'Dejó su WhatsApp en la página'} ${relativo(x.creado)}, nadie lo ha abierto`, acc: { t: 'Verlo', ir: `/crm/web/${x.id}` } })

  // ── Visitas y propuestas ──
  const visitas = store.lista('visitas')
  for (const v of visitas) {
    const p = P.get(v.prospecto_id)
    if (!p) continue
    const d = hace(v.inicio)
    if (v.estado === 'en_curso' && d > 1 / 12 && d < 15) pon({ id: `abierta:${v.id}`, que: 'visita', nivel: 0, p, d: `La visita de ${relativo(v.inicio)} quedó sin cerrar`, acc: { t: 'Cerrarla', ir: `/visita/${v.id}/cierre` } })
  }
  for (const p of prospectos.filter((x) => EN_PROCESO.includes(x.etapa || 'nuevo'))) {
    const suyas = visitas.filter((v) => v.prospecto_id === p.id && v.estado !== 'en_curso')
    if (suyas.some((v) => v.tipo !== 2 && hace(v.inicio) < 7) && !suyas.some((v) => v.tipo === 2) && !mandada(p) && enlacePagina(p)) pon({ id: `pagina:${p.id}`, que: 'pagina', nivel: 1, p, d: 'Falta mandarle su página con lo que platicaron', acc: { t: 'Mandársela', hace: 'pagina' } })
    const q = propuestaDe(p.id)
    const segunda = citas.filter((c) => c.prospecto_id === p.id && c.tipo === 'visita2' && c.inicio && dia(c.inicio) >= hoy).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
    const faltaAlgo = faltaEnPropuesta(q)
    if (segunda && diasPara(segunda.inicio) <= 4 && faltaAlgo) {
      const n = diasPara(segunda.inicio)
      pon({ id: `preparar:${p.id}`, que: 'propuesta', nivel: n <= 1 ? 1 : 2, p, propuesta: q, d: `Su segunda visita es ${relativo(segunda.inicio)}, ${minuscula(faltaAlgo).replace(/\.$/, '')}`, acc: { t: 'Prepararla', hace: 'preparar' } })
    }
    if (!q || q.estado === 'rechazada') continue
    if (SI.includes(q.modalidad) && !membresias.some((m) => m.prospecto_id === p.id && m.estado !== 'cancelada')) pon({ id: `activar:${q.id}`, que: 'propuesta', nivel: 1, p, propuesta: q, d: `Dijo que sí: ${minuscula(nombreModalidad(q.modalidad))}`, acc: { t: 'Activarlo', hace: 'activar' } })
    else if ((q.enviada || q.estado === 'presentada') && !q.respondida && hace(q.enviada || q.actualizado) >= 2) {
      const a = avisado(p.id, ['sin_respuesta', 'seguimiento'], 3)
      pon({ id: `respuesta:${q.id}`, que: 'propuesta', nivel: a ? 2 : 1, p, propuesta: q, d: a ? `Le preguntaste ${relativo(a.enviado)} por la propuesta` : `Tiene la propuesta desde ${relativo(q.enviada || q.actualizado)}`, acc: a ? { t: '¿Qué contestó?', hace: 'respuesta' } : { t: 'Preguntarle', hace: 'preguntar' }, otra: a ? null : { t: '¿Qué contestó?', hace: 'respuesta' } })
    }
  }

  // ── Dominios, hospedaje y lo demás que hay que renovar ──
  for (const { s, dias } of porRenovar()) {
    if (yaNoPaga(s)) continue
    const cuesta = s.moneda === 'USD' ? `US$${s.costo}` : dinero(s.costo || 0)
    const cuando = dias < 0 ? `venció ${relativo(s.vence)}` : dias === 0 ? 'vence hoy' : `vence en ${dias} ${dias === 1 ? 'día' : 'días'}`
    pon({
      id: `renovar:${s.id}:${proxima(s)}`, que: 'renovar', p: P.get(s.prospecto_id), servicio: s, t: s.nombre,
      nivel: s.auto ? 2 : dias < 0 ? 0 : dias <= 10 ? 1 : 2,
      d: s.auto ? `Se cobrará solo ${relativo(proxima(s))}, son ${cuesta}` : `Hay que renovarlo, ${cuando} y cuesta ${cuesta}`,
      acc: s.auto ? { t: 'Verlo', ir: '/crm/gastos' } : { t: 'Ya lo renové', hace: 'renovado' },
      otra: s.auto ? null : { t: 'Verlo', ir: '/crm/gastos' },
    })
  }

  // ── Sistemas entregados que se quedaron callados ──
  for (const s of store.lista('sistemas', (s) => s.estado === 'activo' && s.ultima_senal && hace(s.ultima_senal) > 3)) {
    const p = P.get(s.prospecto_id)
    pon({ id: `senal:${s.id}`, que: 'sistema', nivel: 1, p, t: p?.negocio || s.nombre, d: `Su sistema no da señal desde ${relativo(s.ultima_senal)}`, acc: { t: 'Revisarlo', ir: '/crm/sistemas' } })
  }

  // ── Tareas ──
  for (const t of store.lista('tareas', porHacer)) {
    const n = t.para ? diasPara(t.para) : 1
    if (n > 2) continue
    const p = P.get(t.prospecto_id)
    pon({ id: `tarea:${t.id}`, que: 'tarea', nivel: n < 0 ? 0 : n === 0 ? 1 : 2, p, tarea: t, t: t.texto, d: [p?.negocio, n < 0 ? `era para ${relativo(t.para)}` : n > 0 && t.para ? relativo(t.para) : '', t.quien ? nombreDe(t.quien) : ''].filter(Boolean).join(' · '), de: t.quien ? [t.quien] : p?.responsable ? [p.responsable] : [], acc: { t: 'Listo', hace: 'tarea' } })
  }

  // ── Seguimiento: uno por negocio, y solo si no salió ya por otra cosa ──
  const vistos = new Set(salen.filter((x) => x.que !== 'tarea').map((x) => x.p?.id))
  const conCita = new Set(citas.filter((c) => !c.inicio || dia(c.inicio) >= hoy).map((c) => c.prospecto_id))
  for (const p of prospectos) {
    if (vistos.has(p.id)) continue
    const en = p.etapa || 'nuevo'
    if (p.proxima_fecha && !['cliente', 'perdido'].includes(en) && diasPara(p.proxima_fecha) <= 0) {
      const n = diasPara(p.proxima_fecha)
      pon({ id: `sigue:${p.id}`, que: 'sigue', nivel: n < -1 ? 0 : 1, p, d: `${mayus(p.proxima_accion || 'Darle seguimiento')}${n < 0 ? `, era para ${relativo(p.proxima_fecha)}` : ''}`, acc: p.telefono ? { t: 'Escribirle', hace: 'escribir' } : { t: 'Abrirlo', ir: `/crm/prospecto/${p.id}` } })
    } else if (['visitado', 'demo', 'propuesta'].includes(en) && !p.proxima_fecha && !conCita.has(p.id) && diasPara(p.actualizado) <= -3)
      pon({ id: `frio:${p.id}`, que: 'sigue', nivel: diasPara(p.actualizado) <= -7 ? 1 : 2, p, d: `Nadie lo ha buscado desde ${relativo(p.actualizado)}`, acc: p.telefono ? { t: 'Escribirle', hace: 'escribir' } : { t: 'Abrirlo', ir: `/crm/prospecto/${p.id}` } })
  }

  // ── Salir a visitar ──
  const faltan = prospectos.filter((p) => (p.etapa || 'nuevo') === 'nuevo')
  if (faltan.length) {
    const cerca = lugar && Math.min(...faltan.map((p) => distancia(lugar, p.ubicacion?.lat ? p.ubicacion : null)))
    const n = faltan.length
    const esta = cerca && isFinite(cerca) ? metros(cerca) : ''
    if (n > 1) pon({ id: 'ruta', que: 'ruta', nivel: 1, p: null, t: 'Salir a visitar', de: [], d: `Hay ${n} negocios sin visitar${esta && `, el más cerca está ${esta}`}`, acc: { t: 'Ver la ruta', hace: 'ruta' } })
    else {
      const p = faltan[0]
      const mapa = comoLlegar(p)
      pon({ id: `falta:${p.id}`, que: 'ruta', nivel: 1, p, d: `Falta hacerle la primera visita${esta && `, está ${esta}`}`, acc: { t: 'Visitarlo', ir: `/presala?p=${p.id}` }, otra: mapa ? { t: 'Cómo llegar', url: mapa } : null })
    }
  }

  const luego = luegos()
  const orden = (a, b) => a.nivel - b.nivel || PESO[a.que] * (a.nivel === 1 && a.que === 'ruta' ? 1 : 0) - PESO[b.que] * (b.nivel === 1 && b.que === 'ruta' ? 1 : 0) || (a.hora || '9').localeCompare(b.hora || '9') || PESO[a.que] - PESO[b.que]
  const lista = salen.filter((x) => !(luego[x.id] > hoy)).sort(orden)
  // De un mismo negocio, dos cosas a la vez como mucho: lo demás puede esperar.
  const van = {}
  for (const x of lista) if (x.p && x.nivel === 1 && (van[x.p.id] = (van[x.p.id] || 0) + 1) > 2) x.nivel = 2
  return lista.sort(orden)
}

/** Lo que sigue con un negocio. Primero lo que ya toca; si no hay nada, lo que le falta según en qué va. */
export function siguientePaso(p, todos = pendientes()) {
  const suyos = todos.filter((x) => x.p?.id === p.id)
  const toca = suyos.filter((x) => x.que !== 'tarea' && x.que !== 'ruta')
  if (toca.length) return toca.slice(0, 3)
  const base = { id: `sigue:${p.id}`, nivel: 1, p, t: p.negocio, de: [], otra: null }
  const cita = store.lista('citas', (c) => c.prospecto_id === p.id && !['cancelada', 'hecha'].includes(c.estado) && (!c.inicio || dia(c.inicio) >= dia())).sort((a, b) => (a.inicio || '9').localeCompare(b.inicio || '9'))[0]
  if (cita) {
    const cuando = cita.inicio ? `${fecha(cita.inicio, 'larga')} a las ${fecha(cita.inicio, 'hora')}` : 'falta acordar la fecha'
    return [{ ...base, id: `cita:${cita.id}`, que: 'visita', cita, d: `${tipoDe(cita)}, ${cuando}`, s: cita.inicio ? `${mayus(relativo(cita.inicio))}${cita.lugar ? `, en ${cita.lugar}` : ''}${cita.estado === 'confirmada' ? ', ya confirmó' : ''}.` : '', acc: { t: cita.inicio ? 'Cambiarla' : 'Ponerle fecha', hace: 'cita' }, otra: cita.inicio && cita.estado !== 'confirmada' ? { t: 'Confirmarla', hace: 'confirmar' } : null }]
  }
  const en = p.etapa || 'nuevo'
  if (p.proxima_accion && !['cliente', 'perdido'].includes(en)) return [{ ...base, que: 'sigue', d: mayus(p.proxima_accion), s: p.proxima_fecha ? `Está puesto para el ${fecha(p.proxima_fecha, 'larga')}.` : 'No tiene fecha, por eso no sale en «Para hoy».', acc: p.telefono ? { t: 'Escribirle', hace: 'escribir' } : null, otra: { t: 'Agendar', hace: 'agendar' } }]
  if (en === 'nuevo') return [{ ...base, que: 'visita', d: 'Falta hacerle la primera visita', s: p.mejor_hora ? `La mejor hora para ir es ${minuscula(p.mejor_hora)}.` : '', acc: { t: 'Presentar', ir: `/presala?p=${p.id}` }, otra: { t: 'Agendar', hace: 'agendar' } }]
  const q = propuestaDe(p.id)
  if (en === 'visitado' || en === 'demo') {
    const falta = faltaEnPropuesta(q)
    return [falta ? { ...base, que: 'propuesta', propuesta: q, d: q ? falta.replace(/\.$/, '') : 'Falta preparar su propuesta', s: 'Con ella se arma sola la segunda visita.', acc: { t: q ? 'Completarla' : 'Prepararla', hace: 'preparar' }, otra: { t: 'Agendar', hace: 'agendar' } } : { ...base, que: 'visita', d: 'Su propuesta está lista, falta la segunda visita', acc: { t: 'Agendarla', hace: 'agendar' }, otra: { t: 'Presentar ahora', ir: `/visita2/${p.id}` } }]
  }
  if (en === 'propuesta' && q) return [{ ...base, que: 'propuesta', propuesta: q, d: q.modalidad === 'pensar' ? 'Está pensando la propuesta' : 'Tiene la propuesta, falta que conteste', acc: { t: '¿Qué contestó?', hace: 'respuesta' }, otra: p.telefono ? { t: 'Preguntarle', hace: 'preguntar' } : null }]
  if (en === 'cliente') return [{ ...base, que: 'bien', d: 'No hay nada pendiente con este cliente', acc: null, otra: { t: 'Agendar una cita', hace: 'agendar' } }]
  return [{ ...base, que: 'sigue', d: 'No tiene siguiente paso', acc: { t: 'Agendar', hace: 'agendar' } }]
}

// Desde dónde se mide lo que queda cerca. Lo pone la pantalla cuando ya hay permiso; no se guarda.
let lugar = null
export const estoyEn = (l) => (lugar = l?.lat ? l : null)
export const miLugar = () => lugar

/** Quién está usando el CRM: lo que se dijo en Ajustes o, si no, su nombre cuando coincide con alguien del equipo. */
export function yo() {
  if (sesion.soy === 'ambos') return null
  if (sesion.soy && (store.ajuste('presentadores') || []).some((x) => x.id === sesion.soy)) return sesion.soy
  const n = (sesion.nombre || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (!n) return null
  const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return (store.ajuste('presentadores') || []).find((x) => n.startsWith(plano(x.nombre).split(' ')[0]) || plano(x.nombre).startsWith(n.split(' ')[0]))?.id || null
}
export const esMio = (x, id) => !id || !x.de.length || x.de.includes(id)
