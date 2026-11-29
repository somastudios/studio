// Conector «Soma CRM»: un servidor MCP para que Claude trabaje en el CRM.
//
// Se da de alta en Claude como conector propio, con esta dirección:
//   https://<proyecto>.supabase.co/functions/v1/mcp/<llave>
// La llave se genera en Ajustes («Conectar con Claude») y se puede anular ahí mismo. Esta
// función se despliega sin verificación de JWT: lo que la protege es la llave.
//
// Solo ofrece acciones seguras: buscar, agregar y actualizar prospectos, agendar, anotar y
// consultar. No borra nada.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, mcp-session-id, mcp-protocol-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

const ETAPAS: Record<string, string> = { nuevo: 'Por visitar', visitado: 'Visitado', demo: 'Demo en proceso', propuesta: 'Propuesta presentada', cliente: 'Cliente', pausa: 'En pausa', perdido: 'No avanzó' }
const GIROS: Record<string, string> = {
  restaurante: 'Restaurante', taqueria: 'Taquería o fonda', cafeteria: 'Cafetería', bar: 'Bar o antro',
  abarrotes: 'Abarrotes o minisúper', carniceria: 'Carnicería', farmacia: 'Farmacia', ferreteria: 'Ferretería', papeleria: 'Papelería o regalos', ropa: 'Tienda de ropa o boutique',
  barberia: 'Barbería', salon: 'Salón de belleza', spa: 'Spa o centro de bienestar', gimnasio: 'Gimnasio o estudio',
  consultorio: 'Consultorio médico', dentista: 'Consultorio dental', optica: 'Óptica', veterinaria: 'Veterinaria',
  hotel: 'Hotel o hospedaje', eventos: 'Salón de eventos o banquetes', escuela: 'Escuela o academia', general: 'Otro giro',
}
const TIPOS_CITA = ['visita1', 'visita2', 'seguimiento', 'llamada', 'cobro', 'otro']

const s = (tipo: string, descripcion: string, extra: Record<string, unknown> = {}) => ({ type: tipo, description: descripcion, ...extra })
const PROSPECTO = {
  negocio: s('string', 'Nombre del negocio.'),
  giro: s('string', `Giro. Uno de: ${Object.keys(GIROS).join(', ')}. Si no encaja en ninguno, usa "general" y describe el giro en giro_otro.`),
  giro_otro: s('string', 'Solo con giro "general": a qué se dedica, en pocas palabras.'),
  contacto: s('string', 'Nombre de la persona con quien tratar, si se conoce.'),
  puesto: s('string', 'Puesto de esa persona.'),
  telefono: s('string', 'Teléfono o WhatsApp, solo dígitos.'),
  correo: s('string', 'Correo.'),
  direccion: s('string', 'Dirección o referencia de dónde está.'),
  notas: s('string', 'Lo que conviene saber antes de visitarlo: de dónde salió el dato, horario, qué se observó.'),
  proxima_accion: s('string', 'Qué sigue con este prospecto, por ejemplo "Visitar".'),
  proxima_fecha: s('string', 'Fecha de esa acción, AAAA-MM-DD.'),
}

const TOOLS = [
  {
    name: 'resumen',
    description: 'Cómo va el CRM de Soma hoy: cuántos prospectos hay en cada etapa, las citas de los próximos siete días y las membresías que vencen pronto o ya vencieron. Úsala primero para ubicarte.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'buscar_prospectos',
    description: 'Busca prospectos por texto (nombre, contacto, dirección o notas), por etapa o por giro. Devuelve su id, que hace falta para las demás acciones.',
    inputSchema: {
      type: 'object',
      properties: {
        texto: s('string', 'Texto a buscar. Vacío para no filtrar por texto.'),
        etapa: s('string', `Una de: ${Object.keys(ETAPAS).join(', ')}.`),
        giro: s('string', 'Un giro de la lista de agregar_prospectos.'),
        limite: s('integer', 'Cuántos devolver, 25 si no se dice. Máximo 100.'),
      },
    },
  },
  {
    name: 'agregar_prospectos',
    description: 'Agrega uno o varios prospectos al CRM, en la etapa «Por visitar» si no se dice otra. No duplica: si ya existe un negocio con el mismo nombre o el mismo teléfono, lo salta y lo dice. Solo datos reales y verificables; lo que no se sepa se deja vacío.',
    inputSchema: {
      type: 'object',
      required: ['prospectos'],
      properties: {
        prospectos: { type: 'array', minItems: 1, maxItems: 50, items: { type: 'object', required: ['negocio'], properties: PROSPECTO } },
        etapa: s('string', `Etapa en la que entran. Una de: ${Object.keys(ETAPAS).join(', ')}. Por defecto "nuevo" (Por visitar).`),
      },
    },
  },
  {
    name: 'actualizar_prospecto',
    description: 'Cambia datos de un prospecto: su etapa, su contacto, sus notas o su próxima acción. Solo se cambia lo que se manda.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: s('string', 'Id del prospecto.'), etapa: s('string', `Una de: ${Object.keys(ETAPAS).join(', ')}.`), ...PROSPECTO },
    },
  },
  {
    name: 'anotar',
    description: 'Deja una nota en la bitácora de un prospecto: una llamada, algo que dijo, un pendiente.',
    inputSchema: { type: 'object', required: ['prospecto_id', 'texto'], properties: { prospecto_id: s('string', 'Id del prospecto.'), texto: s('string', 'La nota.') } },
  },
  {
    name: 'agendar_cita',
    description: 'Agenda una cita con un prospecto. Antes revisa ver_agenda para no encimarla con otra.',
    inputSchema: {
      type: 'object',
      required: ['prospecto_id', 'inicio'],
      properties: {
        prospecto_id: s('string', 'Id del prospecto.'),
        inicio: s('string', 'Fecha y hora de inicio en ISO 8601 con zona, por ejemplo 2026-12-02T17:00:00-06:00.'),
        tipo: s('string', `Una de: ${TIPOS_CITA.join(', ')}. Por defecto "visita1".`),
        minutos: s('integer', 'Duración. 45 si no se dice.'),
        lugar: s('string', 'Dónde. Por defecto, el negocio.'),
        notas: s('string', 'Notas de la cita.'),
      },
    },
  },
  {
    name: 'mover_cita',
    description: 'Cambia la fecha, el estado o las notas de una cita que ya existe. Para cancelarla, estado "cancelada".',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: s('string', 'Id de la cita.'), inicio: s('string', 'Nueva fecha y hora, ISO 8601 con zona.'), estado: s('string', 'Una de: pendiente, confirmada, hecha, cancelada.'), notas: s('string', 'Notas.') },
    },
  },
  {
    name: 'ver_agenda',
    description: 'Las citas entre dos fechas, con el negocio de cada una. Sin fechas, los próximos siete días.',
    inputSchema: { type: 'object', properties: { desde: s('string', 'AAAA-MM-DD.'), hasta: s('string', 'AAAA-MM-DD.') } },
  },
  {
    name: 'ver_cobranza',
    description: 'Las membresías con su negocio, su monto y su vencimiento, y cuáles vencen en los próximos días o ya vencieron. Solo consulta: los pagos se registran en el CRM.',
    inputSchema: { type: 'object', properties: { dias: s('integer', 'Cuántos días hacia adelante cuenta como «por vencer». 7 si no se dice.') } },
  },
]

type Args = Record<string, unknown>
const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const llana = (v: unknown) => String(v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '')
const digitos = (v: unknown) => String(v || '').replace(/\D/g, '').slice(-10)
const dia = (d: Date) => d.toISOString().slice(0, 10)
const QUIEN = 'Claude'

function camposProspecto(a: Args) {
  const o: Args = {}
  if ('negocio' in a && txt(a.negocio)) o.negocio = txt(a.negocio)
  if ('giro' in a && a.giro) {
    const g = String(a.giro).toLowerCase()
    o.nicho = g in GIROS ? g : 'general'
    if (!(g in GIROS)) o.nicho_otro = txt(a.giro_otro) || String(a.giro)
  }
  if ('giro_otro' in a && txt(a.giro_otro)) o.nicho_otro = txt(a.giro_otro)
  for (const k of ['contacto', 'puesto', 'correo', 'direccion', 'notas', 'proxima_accion']) if (k in a) o[k] = txt(a[k])
  if ('telefono' in a) o.telefono = digitos(a.telefono) || null
  if ('proxima_fecha' in a) o.proxima_fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(a.proxima_fecha || '')) ? a.proxima_fecha : null
  if ('etapa' in a && a.etapa) {
    if (!(String(a.etapa) in ETAPAS)) throw new Error(`Esa etapa no existe. Las etapas son: ${Object.keys(ETAPAS).join(', ')}.`)
    o.etapa = a.etapa
  }
  return o
}

const verProspecto = (p: Args) => ({ id: p.id, negocio: p.negocio, giro: p.nicho === 'general' && p.nicho_otro ? p.nicho_otro : GIROS[String(p.nicho)] || p.nicho, etapa: ETAPAS[String(p.etapa)] || p.etapa, contacto: p.contacto, telefono: p.telefono, direccion: p.direccion, proxima_accion: p.proxima_accion, proxima_fecha: p.proxima_fecha, notas: p.notas })

// deno-lint-ignore no-explicit-any
async function llamar(sb: any, nombre: string, a: Args) {
  const anota = (prospecto_id: unknown, tipo: string, texto: string) => sb.from('bitacora').insert({ prospecto_id, tipo, texto, quien: QUIEN })
  const negocios = async (ids: unknown[]) => {
    const u = [...new Set(ids.filter(Boolean))]
    if (!u.length) return {} as Record<string, string>
    const { data } = await sb.from('prospectos').select('id, negocio').in('id', u)
    return Object.fromEntries((data || []).map((p: Args) => [p.id, p.negocio]))
  }

  if (nombre === 'buscar_prospectos') {
    let q = sb.from('prospectos').select('*').is('eliminado', null).order('actualizado', { ascending: false }).limit(Math.min(100, Number(a.limite) || 25))
    if (a.etapa) q = q.eq('etapa', a.etapa)
    if (a.giro) q = q.eq('nicho', String(a.giro).toLowerCase())
    const t = txt(a.texto)?.replace(/[%,()]/g, ' ')
    if (t) q = q.or(['negocio', 'contacto', 'direccion', 'notas', 'nicho_otro'].map((c) => `${c}.ilike.%${t}%`).join(','))
    const { data, error } = await q
    if (error) throw new Error(error.message)
    return { encontrados: data.length, prospectos: data.map(verProspecto) }
  }

  if (nombre === 'agregar_prospectos') {
    const lista = Array.isArray(a.prospectos) ? (a.prospectos as Args[]) : []
    if (!lista.length) throw new Error('Falta la lista de prospectos.')
    const etapa = a.etapa ? String(a.etapa) : 'nuevo'
    if (!(etapa in ETAPAS)) throw new Error(`Esa etapa no existe. Las etapas son: ${Object.keys(ETAPAS).join(', ')}.`)
    const { data: hay, error: e0 } = await sb.from('prospectos').select('id, negocio, telefono').is('eliminado', null)
    if (e0) throw new Error(e0.message)
    const nombres = new Map((hay || []).map((p: Args) => [llana(p.negocio), p.id]))
    const telefonos = new Map((hay || []).filter((p: Args) => digitos(p.telefono).length === 10).map((p: Args) => [digitos(p.telefono), p.id]))
    const agregados: Args[] = []
    const saltados: Args[] = []
    for (const x of lista) {
      const c = camposProspecto(x)
      if (!c.negocio) {
        saltados.push({ negocio: x.negocio ?? '', motivo: 'sin nombre' })
        continue
      }
      const repetido = nombres.get(llana(c.negocio)) || (c.telefono && telefonos.get(String(c.telefono)))
      if (repetido) {
        saltados.push({ negocio: c.negocio, motivo: 'ya estaba en el CRM', id: repetido })
        continue
      }
      const { data, error } = await sb.from('prospectos').insert({ nicho: 'general', ...c, etapa }).select('*').single()
      if (error) throw new Error(error.message)
      nombres.set(llana(c.negocio), data.id)
      if (c.telefono) telefonos.set(String(c.telefono), data.id)
      await anota(data.id, 'nota', `Prospecto agregado por ${QUIEN}.`)
      agregados.push(verProspecto(data))
    }
    return { agregados: agregados.length, saltados: saltados.length, etapa: ETAPAS[etapa], detalle: { agregados, saltados } }
  }

  if (nombre === 'actualizar_prospecto') {
    if (!a.id) throw new Error('Falta el id del prospecto.')
    const c = camposProspecto(a)
    if (!Object.keys(c).length) throw new Error('No se mandó ningún cambio.')
    const { data: antes } = await sb.from('prospectos').select('etapa').eq('id', a.id).is('eliminado', null).maybeSingle()
    if (!antes) throw new Error('No existe un prospecto con ese id.')
    const etapaAntes = antes.etapa
    const { data, error } = await sb.from('prospectos').update({ ...c, actualizado: new Date().toISOString() }).eq('id', a.id).select('*').single()
    if (error) throw new Error(error.message)
    if (c.etapa && c.etapa !== etapaAntes) await anota(a.id, 'etapa', `Pasó a «${ETAPAS[String(c.etapa)]}» (lo movió ${QUIEN}).`)
    return verProspecto(data)
  }

  if (nombre === 'anotar') {
    if (!a.prospecto_id || !txt(a.texto)) throw new Error('Faltan el prospecto y el texto de la nota.')
    const { data: p } = await sb.from('prospectos').select('negocio').eq('id', a.prospecto_id).is('eliminado', null).maybeSingle()
    if (!p) throw new Error('No existe un prospecto con ese id.')
    const { error } = await anota(a.prospecto_id, 'nota', String(txt(a.texto)))
    if (error) throw new Error(error.message)
    return { anotado: true, negocio: p.negocio }
  }

  if (nombre === 'agendar_cita') {
    const inicio = new Date(String(a.inicio || ''))
    if (!a.prospecto_id || isNaN(inicio.getTime())) throw new Error('Faltan el prospecto y una fecha de inicio válida.')
    const tipo = a.tipo ? String(a.tipo) : 'visita1'
    if (!TIPOS_CITA.includes(tipo)) throw new Error(`Ese tipo de cita no existe. Los tipos son: ${TIPOS_CITA.join(', ')}.`)
    const { data: p } = await sb.from('prospectos').select('negocio').eq('id', a.prospecto_id).is('eliminado', null).maybeSingle()
    if (!p) throw new Error('No existe un prospecto con ese id.')
    const { data, error } = await sb.from('citas').insert({ prospecto_id: a.prospecto_id, tipo, inicio: inicio.toISOString(), minutos: Number(a.minutos) || 45, lugar: txt(a.lugar) || p.negocio, estado: 'pendiente', por_mensaje: false, notas: txt(a.notas) }).select('*').single()
    if (error) throw new Error(error.message)
    await anota(a.prospecto_id, 'cita', `Cita agendada por ${QUIEN} para el ${inicio.toISOString()}.`)
    return { id: data.id, negocio: p.negocio, tipo, inicio: data.inicio, minutos: data.minutos, lugar: data.lugar }
  }

  if (nombre === 'mover_cita') {
    if (!a.id) throw new Error('Falta el id de la cita.')
    const c: Args = { actualizado: new Date().toISOString() }
    if (a.inicio) {
      const d = new Date(String(a.inicio))
      if (isNaN(d.getTime())) throw new Error('Esa fecha no es válida.')
      c.inicio = d.toISOString()
    }
    if (a.estado) {
      if (!['pendiente', 'confirmada', 'hecha', 'cancelada'].includes(String(a.estado))) throw new Error('Ese estado no existe.')
      c.estado = a.estado
    }
    if ('notas' in a) c.notas = txt(a.notas)
    const { data, error } = await sb.from('citas').update(c).eq('id', a.id).is('eliminado', null).select('*').maybeSingle()
    if (error) throw new Error(error.message)
    if (!data) throw new Error('No existe una cita con ese id.')
    return { id: data.id, inicio: data.inicio, estado: data.estado, notas: data.notas }
  }

  if (nombre === 'ver_agenda') {
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(String(a.desde || '')) ? String(a.desde) : dia(new Date())
    const hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(a.hasta || '')) ? String(a.hasta) : dia(new Date(Date.now() + 7 * 864e5))
    const { data, error } = await sb.from('citas').select('*').is('eliminado', null).gte('inicio', `${desde}T00:00:00Z`).lte('inicio', `${hasta}T23:59:59Z`).order('inicio')
    if (error) throw new Error(error.message)
    const n = await negocios(data.map((c: Args) => c.prospecto_id))
    return { desde, hasta, citas: data.map((c: Args) => ({ id: c.id, negocio: n[String(c.prospecto_id)] || '', prospecto_id: c.prospecto_id, tipo: c.tipo, inicio: c.inicio, minutos: c.minutos, lugar: c.lugar, estado: c.estado, notas: c.notas })) }
  }

  if (nombre === 'ver_cobranza') {
    const aviso = Math.max(1, Number(a.dias) || 7)
    const { data, error } = await sb.from('membresias').select('*').is('eliminado', null)
    if (error) throw new Error(error.message)
    const n = await negocios(data.map((m: Args) => m.prospecto_id))
    const hoy = dia(new Date())
    const limite = dia(new Date(Date.now() + aviso * 864e5))
    const ver = (m: Args) => ({ id: m.id, negocio: n[String(m.prospecto_id)] || '', prospecto_id: m.prospecto_id, modalidad: m.modalidad, monto: m.monto, vence: m.vence, estado: m.estado })
    const vivas = data.filter((m: Args) => !['cancelada', 'pausada', 'liquidada'].includes(String(m.estado)) && m.modalidad !== 'contado')
    return {
      vencidas: vivas.filter((m: Args) => m.vence && String(m.vence) < hoy).map(ver),
      por_vencer: vivas.filter((m: Args) => m.vence && String(m.vence) >= hoy && String(m.vence) <= limite).map(ver),
      pagos_unicos_pendientes: data.filter((m: Args) => m.modalidad === 'contado' && m.estado !== 'liquidada' && m.estado !== 'cancelada').map(ver),
      al_corriente: vivas.filter((m: Args) => m.vence && String(m.vence) > limite).length,
    }
  }

  if (nombre === 'resumen') {
    const { data: pr } = await sb.from('prospectos').select('etapa').is('eliminado', null)
    const etapas: Record<string, number> = {}
    for (const p of pr || []) etapas[ETAPAS[String(p.etapa)] || String(p.etapa)] = (etapas[ETAPAS[String(p.etapa)] || String(p.etapa)] || 0) + 1
    return { prospectos_por_etapa: etapas, agenda: await llamar(sb, 'ver_agenda', {}), cobranza: await llamar(sb, 'ver_cobranza', {}) }
  }

  throw new Error(`No existe la acción ${nombre}.`)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Este conector solo recibe POST.' }, 405)
  const llave = new URL(req.url).pathname.split('/').filter(Boolean).pop() || ''
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: ok } = llave.startsWith('soma_') ? await sb.rpc('llave_conector_valida', { p_llave: llave }) : { data: false }
  if (!ok) {
    await new Promise((r) => setTimeout(r, 900))
    return json({ error: 'Llave de conector inválida o anulada.' }, 401)
  }

  let m: { jsonrpc?: string; id?: unknown; method?: string; params?: Args }
  try {
    m = await req.json()
  } catch {
    return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'No se pudo leer el mensaje.' } }, 400)
  }
  const ok2 = (result: unknown) => json({ jsonrpc: '2.0', id: m.id ?? null, result })
  // las notificaciones no llevan id ni esperan respuesta
  if (m.id === undefined || m.id === null) return new Response(null, { status: 202, headers: cors })

  if (m.method === 'initialize')
    return ok2({
      protocolVersion: (m.params?.protocolVersion as string) || '2025-03-26',
      capabilities: { tools: {} },
      serverInfo: { name: 'soma-crm', version: '1.0.0' },
      instructions: 'CRM de Soma, agencia de soluciones digitales. Sirve para llevar prospectos, citas y cobranza. Empieza con `resumen`. Antes de agregar prospectos investigados, confirma que los datos sean reales; lo que no se sepa se deja vacío. Nada de aquí borra información.',
    })
  if (m.method === 'ping') return ok2({})
  if (m.method === 'tools/list') return ok2({ tools: TOOLS })
  if (m.method === 'tools/call') {
    try {
      const r = await llamar(sb, String(m.params?.name || ''), (m.params?.arguments as Args) || {})
      return ok2({ content: [{ type: 'text', text: JSON.stringify(r, null, 1) }] })
    } catch (e) {
      return ok2({ content: [{ type: 'text', text: e instanceof Error ? e.message : 'No se pudo completar.' }], isError: true })
    }
  }
  return json({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: `Método no soportado: ${m.method}` } })
})
