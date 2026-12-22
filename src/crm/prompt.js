import { SOL, EJES } from '../content/soluciones.js'
import { AREA, vocab, txt } from '../content/base.js'
import { nicho as nichoPorId } from '../content/nichos/index.js'
import { V1 } from '../content/visita.js'
import { operacionDe } from '../operacion/plantilla.js'
import { dinero, sinAcentos } from '../app/util.js'

// El encargo para Claude: se arma solo con lo que hay en el expediente y se pega tal cual. Hay dos:
//
//   demo      lo que se enseña en la segunda visita, ya con su logotipo, su carta y su gente
//   sistema   lo que se entrega cuando dijo que sí: varios teléfonos a la vez, cuentas y su dominio
//
// Es una función pura: `promptDe(datos)` devuelve { texto, faltan }. `faltan` son las decisiones que
// conviene tomar antes; el material (logotipo, fotos, carta) lo lleva src/crm/material.js.

export const ENCARGOS = [
  { id: 'demo', t: 'Su demo', d: 'Lo que le enseñas en la segunda visita, ya con sus datos.' },
  { id: 'sistema', t: 'Su sistema', d: 'Lo que le entregas cuando dijo que sí, para usarlo todos los días.' },
]

const linea = (k, v) => (v ? `- ${k}: ${v}` : '')
const junta = (...ls) => ls.flat().filter(Boolean).join('\n')
const limpio = (s) => String(s || '').replace(/\s+/g, ' ').trim()

/** Quién decide, según lo que se anotó al apartar la segunda visita. */
export function decisorDe(p, visitas) {
  const d = visitas.map((v) => v.datos?.decisor).find(Boolean)
  if (!d) return null
  if (d.decide === 'si') return { decide: true, nombre: p.contacto || '' }
  return { decide: false, nombre: d.nombre || '' }
}

// Lo que en teoría suena bien y a media noche truena. Sale de cómo se trabaja de verdad en un piso.
const PRACTICA_COMIDA = [
  'Quien atiende trae una charola en la otra mano: todo se hace con el pulgar y de pie.',
  'Nadie va a escribir en plena hora pico. Se elige de lo que ya está, y lo más pedido sale primero.',
  'La cocina lee a dos metros y con las manos sucias: letra grande y un solo toque.',
  'Lo agotado se tacha en todos los teléfonos en cuanto alguien lo marca, junto con los platillos que lo llevan.',
  'Cada mesa tiene dueño a la vista. Cambiarla de manos cuesta un toque y queda anotado.',
  'Al mandar una comanda se dice cuántas van antes y en cuánto sale, para que nadie vaya a preguntar.',
]
const PRACTICA_TODOS = [
  'Si se va el internet, se sigue trabajando y lo pendiente sube solo al volver. Tocar dos veces no duplica nada.',
  'Todo se puede deshacer, y queda quién lo hizo y a qué hora.',
  'Alguien que entra a trabajar hoy lo entiende en cinco minutos, sin que nadie le explique.',
  'El dueño puede cambiar precios, gente y reglas sin llamarle a Soma.',
]

/** La operación del negocio, compacta para que quepa completa: carta, gente, mesas y reglas. */
function laOperacion(p, n) {
  const op = operacionDe(p, n)
  const comida = n.familia === 'comida'
  const propia = (k) => !!p.operacion?.[k]?.length
  const carta = op.carta.map((c) => [`${c.nombre} | ${dinero(c.precio || 0)}`, c.categoria, comida && c.estacion, comida && c.minutos && `${c.minutos} min`, c.lleva?.length && `lleva ${c.lleva.join(', ')}`].filter(Boolean).join(' | '))
  const gente = op.equipo.map((e) => `${e.nombre} (${e.rol})`).join(', ')
  const r = op.reglas || {}
  const nota = (k) => (propia(k) ? '' : ' Es de ejemplo: todavía no nos dan lo suyo, úsalo para que se vea vivo y márcalo como ejemplo.')
  return junta(
    '## Cómo trabaja',
    '',
    `### ${comida ? 'Carta' : 'Lo que ofrece'}`,
    `Nombre | precio | categoría${comida ? ' | dónde se prepara | cuánto tarda | qué lleva' : ''}.${nota('carta')}`,
    ...carta.map((x) => `- ${x}`),
    '',
    '### Su gente',
    `${gente || 'Sin registrar'}.${nota('equipo')}`,
    comida && op.mesas.length ? ['', '### Sus mesas', `${op.mesas.map((m) => `${m.nombre}${m.sillas ? ` (${m.sillas} sillas${m.zona && op.zonas.length > 1 ? `, ${m.zona}` : ''}${m.mesero ? `, ${m.mesero}` : ''})` : ''}`).join(', ')}.${nota('mesas')}`] : '',
    comida ? ['', '### Sus reglas', linea('Una mesa sola se avisa a los', r.alertaMesa ? `${r.alertaMesa} minutos` : ''), linea('Propina sugerida', r.propina?.sugerida ? `${r.propina.sugerida}%` : ''), linea('Motivos para no dejar propina', r.propina?.motivos?.join(', ')), linea('Al cerrar', r.cierre?.map((x) => x.tarea).join(', '))] : '',
  )
}

/**
 * p, hallazgos, propuesta, visitas: el expediente.
 * tipo: 'demo' | 'sistema'. marca: { colores, horario, estilo }. fotos: [{ nombre, nota, url }].
 * dominio y correos: lo que ya se compró.
 */
export function promptDe({ p, hallazgos, propuesta, visitas, tipo = 'demo', marca = {}, fotos = [], dominio = '', correos = [] }) {
  const n = nichoPorId(p.nicho)
  const v = vocab(n)
  const comida = n.familia === 'comida'
  const giro = p.nicho_otro || n.nombre
  const esDemo = tipo === 'demo'
  const vistos = hallazgos.filter((h) => h.estado !== 'mencionado')
  const mencionados = hallazgos.filter((h) => h.estado === 'mencionado')
  const forma = V1.alcance.formas.find((f) => f.id === p.modalidad_interes)?.t
  const decisor = decisorDe(p, visitas)
  const correccion = visitas.map((x) => x.datos?.correccion).find(Boolean)
  // lo que el cliente dijo que le urge más: por ahí arranca la demostración
  const urgeId = visitas.map((x) => x.datos?.urgente).find(Boolean)
  const urge = hallazgos.find((h) => h.problema_id === urgeId)?.titulo || null
  const notas = [p.notas, ...visitas.map((x) => x.notas)].map(limpio).filter(Boolean)
  const repo = `soma-${sinAcentos(p.negocio).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

  const faltan = []
  if (!vistos.length) faltan.push('Todavía no hay diagnóstico, el encargo saldrá casi vacío.')
  const sinRuta = vistos.filter((h) => !SOL[h.elegida] && !h.a_medida).length
  if (sinRuta) faltan.push(sinRuta === 1 ? 'Un problema no tiene ruta elegida.' : `${sinRuta} problemas no tienen ruta elegida.`)
  if (!esDemo && !propuesta) faltan.push('Todavía no hay propuesta, faltan lo que incluye y el precio.')
  if (decisor && !decisor.decide) faltan.push(`Quien decide es ${decisor.nombre || 'otra persona'}, deberías confirmar el alcance con esa persona.`)

  const problema = (h, i) => {
    const s = SOL[h.elegida]
    const tambien = (h.rutas || []).filter((r) => r.reaccion === 'interesa' && r.sol !== h.elegida).map((r) => SOL[r.sol]?.nombre).filter(Boolean)
    const no = (h.rutas || []).filter((r) => r.reaccion === 'no').map((r) => SOL[r.sol]?.nombre).filter(Boolean)
    return junta(
      `### ${i + 1}. ${h.titulo}`,
      linea('Área', AREA[h.area]?.nombre),
      linea('Cómo trabaja hoy', h.etiquetas?.length ? h.etiquetas.join('; ') : ''),
      s ? `- Lo que eligió: ${s.nombre} (${EJES[s.eje]?.corto || s.eje}). ${txt(s.resumen, v)}` : h.a_medida ? '- Ninguna ruta del catálogo encajó, hay que diseñarla a la medida. Propón dos opciones antes de construir.' : '- Todavía no eligió ruta. Propón una y dime por qué.',
      s ? `- Cómo funciona, en tres momentos: ${s.pasos.map((x, k) => `${k + 1}) ${txt(x.t, v)}`).join(' ')}` : '',
      linea('También le interesó', tambien.join(', ')),
      linea('Descartó', no.join(', ')),
      h.nota ? `- En sus palabras: «${limpio(h.nota)}»` : '',
    )
  }

  const texto = [
    esDemo
      ? `Vas a construir la demo de ${p.negocio}, un negocio del giro «${giro}». Es para enseñársela a su dueño en la segunda visita: tiene que abrirla, reconocer su negocio, tocarla y que funcione de verdad con sus datos.`
      : `Vas a construir el sistema de ${p.negocio}, un negocio del giro «${giro}». Ya dijo que sí: su gente lo va a usar todos los días, en varios teléfonos a la vez.`,
    'Lo hace Soma, una agencia de dos personas que primero platica con el dueño y después construye lo que le hace falta. Todo lo de abajo salió de una visita en persona. Trátalo como la fuente de verdad: no agregues funciones que no resuelvan algo de esta lista.',

    junta(
      '## El negocio',
      linea('Nombre', p.negocio),
      linea('Giro', giro),
      linea('Con quién tratamos', [p.contacto, p.puesto].filter(Boolean).join(', ')),
      decisor ? linea('Quién decide', decisor.decide ? 'la misma persona' : `${decisor.nombre || 'otra persona'}, que no estuvo en la primera visita`) : '',
      linea('Dirección', p.direccion),
      linea('Horario', marca.horario),
      linea('Redes', p.redes),
      linea('Por dónde empezar', p.alcance ? `${V1.alcance.niveles.find((x) => x.id === p.alcance)?.t || p.alcance} (nivel ${p.alcance})` : null),
      linea('Lo que más le urge', urge),
      linea('Cómo le dice a las cosas', `a sus clientes «${v.clientes}», a su personal «${v.personal}», a lo que vende «${v.productos}»`),
    ),

    vistos.length ? `## Lo que le pasa\n\nVan en el orden en que los señaló.\n\n${vistos.map(problema).join('\n\n')}` : '## Lo que le pasa\n\nTodavía no hay diagnóstico registrado. Pregúntame antes de decidir qué construir.',

    mencionados.length ? `## También mencionó, sin entrar en detalle\n\n${mencionados.map((h) => `- ${h.titulo}`).join('\n')}\n\nNo lo construyas todavía, pero no diseñes nada que lo estorbe.` : '',

    correccion ? `## Lo que corrigió al ver el resumen\n\n«${limpio(correccion)}»` : '',

    laOperacion(p, n),

    junta(
      '## Su marca',
      '',
      marca.colores?.length ? `- Colores: ${marca.colores.join(', ')} (el principal, el que acompaña y el de los textos)` : '- Colores: sácalos de su logotipo y enséñamelos antes de seguir.',
      linea('Cómo es su lugar', limpio(marca.estilo)),
      fotos.length ? ['- Sus archivos, con enlaces que duran una semana. Bájalos con curl y míralos todos antes de diseñar; si la red no te deja, pídemelos y te los adjunto:', ...fotos.map((f) => `  - ${f.nombre}${f.nota ? ` (${limpio(f.nota)})` : ''}${f.url ? `: ${f.url}` : ', te lo adjunto'}`)] : '- Todavía no hay logotipo ni fotos. Pídemelos antes de diseñar, no los inventes.',
    ),

    propuesta
      ? junta(
          '## Lo que se le propuso',
          linea('Nombre', propuesta.titulo),
          propuesta.resumen || '',
          propuesta.incluye?.length ? `- Incluye:\n${propuesta.incluye.map((x) => `  - ${x}`).join('\n')}` : '',
          esDemo ? '' : linea('Pago único', propuesta.precio_contado ? dinero(propuesta.precio_contado) : ''),
          esDemo ? '' : linea('Membresía mensual', propuesta.precio_mensual ? dinero(propuesta.precio_mensual) : ''),
          esDemo ? '' : linea('Lo que eligió', propuesta.modalidad && propuesta.modalidad !== 'pensar' ? propuesta.modalidad : forma),
          linea('Soporte', propuesta.mantenimiento),
          'Lo que no esté en «Incluye» queda fuera del alcance.',
        )
      : '',

    notas.length ? `## Notas de las visitas\n\n${notas.map((x) => `- ${x}`).join('\n')}` : '',

    junta('## Tiene que servir en la vida real', '', ...(comida ? PRACTICA_COMIDA : []).map((x) => `- ${x}`), ...PRACTICA_TODOS.map((x) => `- ${x}`), `- Usa sus palabras: «${v.clientes}», «${v.pedidos}», «${v.personal}».`),

    junta(
      '## Cómo se debe ver',
      '',
      `- Invéntale un diseño propio, sacado de su lugar: sus materiales, su letrero, su luz. Que al abrirlo diga «esto es ${p.negocio}». No uses el estilo de Soma ni una plantilla.`,
      '- Con una escena en 3D que se toque y haga algo de verdad: un objeto de su negocio que reacciona cuando alguien trabaja (sale el ticket, se tacha lo agotado, se prende su mesa). Va por cuadros renderizados en Blender, no con un visor 3D.',
      '- Una cosa a la vez por pantalla, un solo botón principal, títulos grandes y poco texto.',
      '- Nada de etiquetas chiquitas en mayúsculas, barras de color junto a los títulos ni filas de tarjetas iguales: eso se ve hecho por una máquina.',
      '- Los textos como los diría una persona, de usted para sus clientes y de tú para su equipo.',
      '- Primero el teléfono. Abre en menos de dos segundos con datos móviles y no se traba en uno barato.',
    ),

    junta(
      '## De dónde partir',
      '',
      '- No empieces de cero: https://github.com/somastudios/studio es público y ya trae las piezas probadas. Clónalo aparte, solo para leer y copiar.',
      '  - `herramientas/3d/`: los escenarios en Blender y cómo se empacan. `src/demos/escenas/`: el reproductor y las escenas que el cliente ya vio.',
      '  - `src/operacion/`: mesas, carta, tiempos, turnos, propinas y cierre, ya calculados y con sus pruebas.',
      '  - `src/demos/mod/`: las pantallas «Por dentro» de cada demo.',
      esDemo ? '' : '  - `herramientas/sistema/`: el motor para varios teléfonos a la vez sobre Supabase, con sus reglas de acceso y sus pruebas.',
      '- Si tienes las skills de Soma, úsalas: `soma-code`, `soma-copywriting` para los textos y `soma-animation` para lo dibujado.',
      `- Trabaja en un repositorio nuevo y privado, «${repo}». Si no puedes crearlo, dímelo y lo creo yo.`,
    ),

    esDemo
      ? junta(
          '## Hasta dónde llega la demo',
          '',
          '- Funciona completa en un solo dispositivo y guarda ahí mismo. No lleva cuentas ni base de datos.',
          '- Trae un botón para empezar de nuevo y arranca con un día a medias, para que no se vea vacía.',
          '- Publícala donde abra en cualquier teléfono sin cuenta ni contraseña (GitHub Pages o el hospedaje de Soma en Hostinger), y que no salga en buscadores. Yo pego ese enlace en el CRM.',
        )
      : junta(
          '## Con qué se monta',
          '',
          dominio ? `- Dominio: ${dominio}, comprado en Hostinger.` : '- Dominio: todavía no se compra. Propón dos .com que estén libres y espera a que elija.',
          correos.length ? `- Correo: ${correos.join(', ')}.` : '',
          '- El sitio va en el hospedaje de Soma en Hostinger, uno solo para todos los clientes. Si tienes el conector de Hostinger, úsalo para revisar; antes de comprar, renovar o cambiar algo, pregúntame.',
          '- Los datos van en el proyecto de Supabase de los sistemas de clientes, que no es el del CRM. Cada tabla lleva de qué negocio es, y sus reglas (RLS) impiden que uno vea lo de otro. Si ese proyecto todavía no existe, dímelo antes de crearlo.',
          '- Cada quien entra con su nombre y un PIN de cuatro números, y solo ve lo que le toca. Los precios y los permisos se deciden en el servidor.',
          '- Un respaldo diario que se pueda regresar, probado al menos una vez.',
          '- Un lugar para la línea de Soma Connect, que da el CRM en Sistemas, Conectar. Con ella el sistema avisa que está vivo y cuándo vence.',
          '- Ninguna contraseña ni llave en el código.',
        ),

    junta(
      '## Cómo quiero que trabajes',
      '',
      '1. Mira las fotos y léelo todo. Luego dame un plan corto: las pantallas, quién usa cada una y qué queda fuera. Si falta un dato, pregúntalo, no lo inventes.',
      `2. Empieza por ${urge ? `«${urge}», que es lo que más le urge` : 'el primer problema'}, completo y usable, y enséñamelo. Después sigue con los demás en orden.`,
      `3. Antes de decir que está listo, pruébalo como lo usarían: ${
        esDemo
          ? `un ${comida ? 'servicio' : 'día'} completo de principio a fin, en un teléfono chico, en una tableta y sin señal.`
          : `tres dispositivos al mismo tiempo, uno sin señal a la mitad, ${comida ? 'cuarenta comandas en una hora' : 'un día lleno'} y tres cuentas sumadas a mano.`
      }`,
      `4. Al terminar dame el enlace${esDemo ? '' : ', cómo entra cada quien, una hoja por puesto para enseñarles'}, qué probaste y qué no pudiste probar.`,
    ),
  ]
    .filter(Boolean)
    .join('\n\n')

  return { texto, faltan }
}
