// Todo lo que dice la web de Soma. Desde el panel de Studio se puede cambiar cualquiera de estos textos:
// lo que se guarde ahí manda sobre lo de aquí.
//
// Cómo habla: ni de tú ni de usted. Las quejas van en boca del dueño, tal cual están en el banco de
// preguntas de Studio, y lo demás dice lo que hace la cosa. Sin precios, sin plazos y sin promesas.

export const CONTACTO = { whatsapp: '523411786711', instagram: 'somascale', sitio: 'https://somastudios.github.io/studio/' }

export const T = {
  'carga': 'No hay sistema.',
  'nav.sistemas': 'Sistemas',
  'nav.trabajos': 'Trabajos',
  'nav.diagnostico': 'Diagnóstico',
  'nav.whatsapp': 'WhatsApp',
  'diagnostico.sigue': 'Seguir diagnóstico',
  'diagnostico.sigue.largo': 'Seguir el diagnóstico',
  'diagnostico.ya': 'Mi expediente',
  'diagnostico.ya.largo': 'Ver mi expediente',

  // la última palabra va impresa y lo de antes, con plumón encima
  'portada.t': 'ya hay sistema.',
  // un renglón por línea; lo que va entre asteriscos se escribe a mano
  'portada.d': 'Páginas y sistemas\npara negocios que todavía\nse llevan *de memoria.*',
  'portada.si': 'Mandar WhatsApp',
  'portada.no': 'Verlo con mi negocio',
  'portada.baja': 'bajar para entrar al anillo',

  // van escritas a mano, cada una en su renglón
  'que.1': 'los mensajes sin contestar\nlas citas que nadie apuntó\nlo que se acabó y nadie avisó',
  'que.2': 'Todo eso da vueltas en la cabeza de alguien.',
  'que.3': 'Soma lo saca de ahí y lo pone en un sistema.',
  // lo que da vueltas, uno por renglón
  'que.vueltas': 'el mensaje de anoche\nla cita de las 5\nsi queda leche\nquién abre mañana\nlo que debe Beto\nel pedido de la mesa 4\ncambio para la caja\nel recibo de la luz\nel que no ha pagado\nlo del proveedor\nla fila del sábado\nquién falta hoy',

  'sistemas.probar': 'Probarlo',
  'sistemas.todos': 'Ver los {n} sistemas',

  'trabajos.abrir': 'Abrir la página',

  'giros.pie': 'y el que falta',

  'falta.t': 'Falta uno.',
  'falta.d': 'Con el nombre del negocio basta para verlo en su propia pantalla.',
  'falta.ph': '¿Cómo se llama el negocio?',
  'falta.si': 'Ponerlo en órbita',
  'falta.ya': 'Ya está girando con los demás.',
  'falta.abrir': 'Abrir su sistema',
  'falta.otro': 'Poner otro nombre',

  'luego.t': '¿Y después?',
  'luego.3': 'Se platica. Por WhatsApp, por llamada o en persona, como se acomode mejor.',
  'luego.2': 'Se arma una demo con lo que salió de esa plática. Hasta que se ve funcionando se habla de dinero.',
  'luego.1': 'Se instala y se enseña a usar. A la semana se regresa a ver qué hace falta.',
  'luego.pago.t': 'Cómo se paga',
  'luego.pago.mes.t': 'Por mes',
  'luego.pago.mes.d': 'Se usa el sistema completo, con soporte y mejoras incluidos.',
  'luego.pago.todo.t': 'De una sola vez',
  'luego.pago.todo.d': 'Un solo pago y el sistema queda a nombre del negocio.',
  'luego.pago.nota': 'Quien empieza por mes y luego lo quiere suyo no pierde lo que lleva pagado, una parte se toma a cuenta.',

  'fin.t': 'Soma, tenemos un problema.',
  'fin.d': 'Ese mensaje ya va escrito, solo falta decir cuál.',
  'fin.si': 'Mandar WhatsApp',
  'fin.no': 'Hacer el diagnóstico',
  'fin.no.d': 'Toma menos de diez minutos y llega con todo anotado.',
  'fin.idea': '¿Es una idea y no un problema? También se vale.',
  'pie.privacidad': 'Aviso de privacidad',
}

/** Lo que ya va escrito al abrir WhatsApp. */
export const MENSAJE = {
  problema: 'Soma, tenemos un problema: ',
  idea: 'Soma, tengo una idea: ',
  sistema: 'Soma, quiero algo como «{sistema}» para mi negocio.',
  negocio: 'Soma, quiero ver funcionando el sistema de {negocio}.',
}

/** El muro: para quién es. Cada renglón llena el ancho de la pantalla. */
export const MURO = [
  [['taqueria', 'taquerías'], ['barberia', 'barberías'], ['ferreteria', 'ferreterías']],
  [['consultorio', 'consultorios'], ['hotel', 'hoteles'], ['escuela', 'escuelas'], ['spa', 'spas']],
  [['papeleria', 'papelerías'], ['gimnasio', 'gimnasios'], ['bar', 'bares'], ['optica', 'ópticas']],
  [['restaurante', 'restaurantes'], ['veterinaria', 'veterinarias'], ['ropa', 'boutiques']],
  [['cafeteria', 'cafeterías'], ['farmacia', 'farmacias'], ['salon', 'estéticas'], ['dentista', 'dentistas']],
  [['abarrotes', 'abarrotes'], ['eventos', 'salones de fiestas'], ['carniceria', 'carnicerías']],
]
export const MURO_CEL = [
  [['taqueria', 'taquerías'], ['bar', 'bares']], [['barberia', 'barberías'], ['spa', 'spas']], [['ferreteria', 'ferreterías']], [['hotel', 'hoteles'], ['escuela', 'escuelas']], [['consultorio', 'consultorios']], [['papeleria', 'papelerías'], ['optica', 'ópticas']],
  [['restaurante', 'restaurantes']], [['gimnasio', 'gimnasios'], ['ropa', 'ropa']], [['veterinaria', 'veterinarias']], [['cafeteria', 'cafés'], ['farmacia', 'farmacias']], [['salon', 'estéticas'], ['dentista', 'dentistas']], [['carniceria', 'carnicerías']], [['eventos', 'eventos'], ['abarrotes', 'abarrotes']],
]

/** Los sistemas que se enseñan de cerca. La queja sale del banco de Studio: giro y problema. */
export const DE_CERCA = [
  { de: ['general', 'no-contesto-a-tiempo'], queja: 'No alcanzo a contestar todos los mensajes', ruta: 'whatsapp/auto', giro: 'general', d: 'Las preguntas de siempre se contestan solas, a cualquier hora. Lo que necesita a una persona le llega a una persona.' },
  { de: ['barberia', 'plantones'], queja: 'Me apartan hora y no llegan', ruta: 'agenda/calendario', giro: 'barberia', d: 'Un día antes les llega un mensaje para confirmar. Si alguien cancela, ese lugar se vuelve a ofrecer solo.' },
  { de: ['general', 'se-acaba-sin-aviso'], queja: 'Se acaba lo que más se vende', ruta: 'inventario/existencias', giro: 'abarrotes', d: 'Avisa antes de que se acabe y deja hecha la lista de lo que hay que pedir.' },
  { de: ['restaurante', 'caja-no-cuadra'], queja: 'La caja no cuadra al cerrar', ruta: 'caja/corte', giro: 'restaurante', d: 'Cada venta y cada retiro quedan anotados con hora y nombre. Al cerrar nada más se cuenta el cajón.' },
  { de: ['general', 'todo-en-mi-cabeza'], queja: 'Todo depende de que yo esté aquí', ruta: 'whatsapp/reporte', giro: 'general', d: 'Lo que se vendió, quién vino y qué falta llega al celular al terminar el día, esté donde esté el dueño.' },
]

/** Los trabajos. En el panel se agregan, se ordenan y se esconden. */
export const TRABAJOS = [
  { id: 'alvento', t: 'Alvento', q: 'Ropa', d: 'El hoodie se cose solo conforme se baja, pieza por pieza.', url: 'https://somastudios.github.io/alvento/', color: '#d9c8b0', tinta: '#0d1216' },
  { id: 'skullcat', t: 'Skullcat', q: 'Lámparas impresas en 3D', d: 'Se dibuja una lámpara con el dedo y ese dibujo se imprime.', url: 'https://somastudios.github.io/skullcat_studio/', color: '#ff7a1a', tinta: '#1c0a02' },
  { id: 'fragante', t: 'Fragante', q: 'Perfume por mililitro', d: 'Se entra al frasco, se sube por el tubo y se sale por el atomizador.', url: 'https://somastudios.github.io/fragante/', color: '#e2335c', tinta: '#fff4ea' },
  { id: 'intensity', t: 'Intensity', q: 'Ropa para entrenar', d: 'Trae un perchero para armar el conjunto y mandárselo a alguien.', url: 'https://intensitywear.store/', color: '#15161a', tinta: '#ffffff' },
]

/** Las secciones: `t` es la clave de su texto. */
export const pon = (s, d) => s.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '')
export const wa = (texto, numero = CONTACTO.whatsapp) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
