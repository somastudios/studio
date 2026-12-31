// Todo lo que dice la web de Soma. Desde el panel de Studio se puede cambiar cualquiera de estos textos:
// lo que se guarde ahí manda sobre lo de aquí.
//
// Cómo habla: ni de tú ni de usted. Las quejas van en boca del dueño, tal cual están en el banco de
// preguntas de Studio, y lo demás dice lo que hace la cosa. Sin precios, sin plazos y sin promesas.

export const CONTACTO = { whatsapp: '523411786711', instagram: 'somascale', correo: '', domicilio: '' }

export const T = {
  'nav.sistemas': 'Sistemas',
  'nav.trabajos': 'Trabajos',
  'nav.diagnostico': 'Diagnóstico',
  'nav.whatsapp': 'WhatsApp',
  'diagnostico.sigue': 'Seguir diagnóstico',
  'diagnostico.sigue.largo': 'Seguir el diagnóstico',
  'diagnostico.ya': 'Mi diagnóstico',
  'diagnostico.ya.largo': 'Ver el diagnóstico',

  // la última palabra va impresa y lo de antes, con plumón encima
  'portada.t': 'ya hay sistema.',
  // un renglón por línea; lo que va entre asteriscos se escribe a mano
  // se lee de corrido con lo de arriba: ya hay sistema para negocios que todavía se llevan de memoria
  'portada.d': 'para negocios que todavía\nse llevan *de memoria.*',
  'portada.d2': 'Pedidos, citas, caja e inventario en el celular que ya traen.',
  'portada.si': 'Mandar WhatsApp',
  'portada.no': 'Hacer el diagnóstico',
  // la bola del final de «sistema.»
  'bola.apagar': 'Apagar',
  'bola.prender': 'Prender',

  // si el teléfono pide menos movimiento sale la página quieta, y arriba, cómo verla moverse
  'quieta.mueve': 'Ver con movimiento',

  'que.2': 'Todo esto da vueltas en la cabeza de alguien.',
  'que.3': 'Soma lo saca de ahí y lo pone en un sistema.',
  // lo que da vueltas, uno por renglón
  'que.vueltas': 'el mensaje de anoche\nla cita de las 5\nsi queda leche\nquién abre mañana\nlo que debe Beto\nel pedido de la mesa 4\ncambio para la caja\nel recibo de la luz\nel que no ha pagado\nlo del proveedor\nla fila del sábado\nquién falta hoy',
  // y lo mismo ya en el sistema: cada pregunta de arriba se voltea y trae su respuesta, en el mismo orden
  'que.orden': 'mensaje contestado\ncita confirmada\nquedan 6 leches\nmañana abre Lupe\nBeto debe $180\nmesa 4, servida\ncaja con cambio\nla luz vence el 12\nya se le recordó\nllega el jueves\nsábado, 14 citas\nhoy falta Memo',

  // en cada lugar se dice «Me pasa» y queda anotado en el ticket: eso ya es el diagnóstico
  'sistemas.mepasa': 'Me pasa',
  'sistemas.anotado': 'Anotado',
  'sistemas.probar': 'Probarlo',
  'sistemas.todos': 'Ver los {n} sistemas',

  // la vitrina: en la página, una sola pantalla. Quien quiera, entra a ver los trabajos
  'hechos.t': 'También páginas.',
  'hechos.si': 'Ver los trabajos',
  'trabajos.abrir': 'Abrir la página',
  'trabajos.regresar': 'Regresar',
  'trabajos.todos': 'Para verlos funcionando',

  // abajo a la derecha, por si alguien cree que ahí acaba la página
  'sigue': 'Sigue abajo',

  // el muro de giros se lee de corrido: ya hay para taquerías, bares, barberías… y el que sigue es quien está viendo la página
  'muro.t': 'ya hay para',
  'falta.sigue': 'el que sigue',
  'falta.t': 'Falta uno.',
  'falta.d': 'Con el nombre del negocio sale su ticket. Con unas preguntas, qué sistema le toca.',
  // si en los lugares dijo «Me pasa»
  'falta.va': 'Ya va una anotada. Falta el nombre del negocio.',
  'falta.van': 'Ya van {n} anotadas. Falta el nombre del negocio.',
  'falta.ph': '¿Cómo se llama el negocio?',
  'falta.si': 'Ponerlo en la lista',
  'falta.ya': 'Ya no falta ninguno.',
  'falta.ya.d': 'Con unas preguntas sale qué sistema le toca a {negocio}.',
  'falta.tel': 'El ticket ya trae lo que pasa. Con unas preguntas más sale con qué se quita.',
  // quien tenga prisa nada más deja su número
  'falta.deja': 'Dejar un WhatsApp',
  'falta.deja.t': '¿A qué WhatsApp?',
  'falta.deja.d': 'Ahí contesta el equipo, y nada más para esto.',
  'falta.tel.ph': 'WhatsApp',
  'falta.tel.si': 'Mandar',
  'falta.mal': 'Faltan números, son 10.',
  'falta.va.t': 'Mandando el ticket…',
  'falta.llego': 'El ticket ya llegó.',
  'falta.llego.d': 'Contesta el equipo por WhatsApp. Con unas preguntas más, la demo sale mejor.',
  'falta.listo.d': 'Contesta el equipo por WhatsApp, ya con el diagnóstico a la mano.',
  'falta.listo': 'El diagnóstico de {negocio} ya está.',
  'falta.luego': 'Quedó guardado.',
  'falta.luego.d': 'Ahorita no hay buena señal. Se manda solo en cuanto regrese, o al volver a abrir la página.',
  'falta.copia': 'Hasta aquí llega la copia.',
  'falta.copia.d': 'Esta es una vista previa y no manda nada. En la página de siempre, aquí llega el ticket.',
  'falta.preguntas': 'Hacer el diagnóstico',
  'falta.otro': 'Otro nombre',

  'pasos.t': 'Cómo se hace',
  'pasos.1.t': 'Se platica',
  'pasos.1.d': 'Lo que pasa en el negocio. Por WhatsApp, por llamada o en persona.',
  'pasos.2.t': 'Se ve funcionando',
  'pasos.2.d': 'Es una demo con sus datos. Ya que la vieron, se habla de dinero.',
  'pasos.3.t': 'Se queda instalado',
  'pasos.3.d': 'Se enseña a usar, y después se regresa a ver qué falta.',
  'luego.pago.t': 'Cómo se paga',
  'luego.pago.mes.t': 'Por mes',
  'luego.pago.mes.d': 'Se usa el sistema completo, con soporte y mejoras incluidos.',
  'luego.pago.todo.t': 'De una sola vez',
  'luego.pago.todo.d': 'Un solo pago y el sistema queda a nombre del negocio.',
  'luego.pago.nota': 'Quien empieza por mes y luego lo quiere suyo puede tomar a cuenta una parte de lo que ya pagó.',

  // el mismo mostrador del principio, ahora con el celular donde estaba la libreta
  'otra.t': 'Se sigue vendiendo igual, lo que cambia es la libreta.',

  'fin.t': 'Soma, tenemos un problema.',
  'fin.d': 'Ese mensaje ya va escrito, solo falta decir cuál. También se puede en audio.',
  'fin.si': 'Mandar WhatsApp',
  'fin.no': 'Hacer el diagnóstico',
  'fin.idea': '¿Es una idea y no un problema? También se vale.',
  'pie.privacidad': 'Aviso de privacidad',
}

/** Lo que ya va escrito al abrir WhatsApp. */
export const MENSAJE = {
  problema: 'Soma, tenemos un problema: ',
  idea: 'Soma, tengo una idea: ',
  sistema: 'Soma, quiero algo como «{sistema}» para mi negocio.',
  negocio: 'Soma, quiero ver funcionando el sistema de {negocio}.',
  quejas: 'Soma, tenemos un problema: {quejas}.',
  quejasDe: 'Soma, somos {negocio} y tenemos un problema: {quejas}.',
  diagnostico: 'Soma, hice el diagnóstico de {negocio}. Lo que más pesa: {queja}.{quiere}',
}

/** El ticket: para quién es. Cada renglón llena el ancho del papel. */
export const MURO = [
  [['taqueria', 'taquerías'], ['bar', 'bares']],
  [['barberia', 'barberías'], ['spa', 'spas']],
  [['ferreteria', 'ferreterías']],
  [['hotel', 'hoteles'], ['escuela', 'escuelas']],
  [['consultorio', 'consultorios']],
  [['papeleria', 'papelerías'], ['optica', 'ópticas']],
  [['restaurante', 'restaurantes']],
  [['gimnasio', 'gimnasios'], ['ropa', 'ropa']],
  [['veterinaria', 'veterinarias']],
  [['cafeteria', 'cafés'], ['farmacia', 'farmacias']],
  [['salon', 'estéticas'], ['dentista', 'dentistas']],
  [['carniceria', 'carnicerías']],
  [['eventos', 'eventos'], ['abarrotes', 'abarrotes']],
]

/** Cuántos sistemas hay en total: los que trae public/web/pantallas.json. */
export const CUANTOS = 59

/** Los sistemas que se enseñan de cerca. La queja sale del banco de Studio: giro y problema (`de`), y cómo se llama esa
 *  misma queja en los demás giros (`igual`): con eso, un «Me pasa» cae en la pregunta que le toca. Cada uno pasa en su
 *  `lugar` (herramientas/3d/lugares.py); `tinta` y `acento` son del texto y `fondo`, el color de su pantalla. */
export const DE_CERCA = [
  { de: ['general', 'no-contesto-a-tiempo'], igual: { barberia: 'mensajes-sin-contestar', consultorio: 'telefono-no-para', farmacia: 'preguntan-si-hay', ferreteria: 'foto-de-la-pieza', hotel: 'mensajes-tarde', optica: 'cuanto-salen', papeleria: 'preguntan-si-tengo', ropa: 'mensajes-se-pasan', salon: 'cuanto-me-cobra', spa: 'nadie-contesta', taqueria: 'pedidos-por-mensaje' }, queja: 'No alcanzo a contestar', lugar: 'taqueria', tinta: '#ffffff', acento: '#ffc629', fondo: '#0b9b57', ruta: 'whatsapp/auto', giro: 'general', d: 'Horarios, precios y si hay lugar se contestan solos, hasta de madrugada.' },
  { de: ['barberia', 'plantones'], igual: { spa: 'plantones', restaurante: 'reservas-plantones', bar: 'apartan-y-no-llegan', cafeteria: 'talleres-apartan-y-no-llegan', consultorio: 'no-llegan', dentista: 'cancelan-mismo-dia', gimnasio: 'apartan-y-no-llegan', hotel: 'apartan-no-llegan', salon: 'cancelan-servicio-largo', escuela: 'cancelan-clase', eventos: 'visitas-salon' }, queja: 'Me apartan hora y no llegan', lugar: 'barberia', tinta: '#1d1203', acento: '#c2140c', fondo: '#7ccaff', ruta: 'agenda/calendario', giro: 'barberia', d: 'Un día antes les llega un mensaje. Si alguien cancela, ese lugar se vuelve a ofrecer solo.' },
  { de: ['general', 'se-acaba-sin-aviso'], igual: { abarrotes: 'se-acaba-lo-que-sale', restaurante: 'se-acaba-insumo', bar: 'hielo-y-cerveza-fria', barberia: 'se-acaba-material', cafeteria: 'se-acaba-la-leche', carniceria: 'se-acaba-el-sabado', consultorio: 'material-se-acaba', dentista: 'falta-material', farmacia: 'no-hay-y-se-van', ferreteria: 'falta-lo-que-sale', gimnasio: 'se-acaba-el-mostrador', papeleria: 'se-acaba-lo-basico', ropa: 'tallas-sobran-faltan', salon: 'tono-se-acaba', spa: 'sabanas-limpias', taqueria: 'carne-sobra-o-falta', veterinaria: 'no-hay-croquetas' }, queja: 'Se acaba lo que más se vende', lugar: 'abarrotes', tinta: '#2b0611', acento: '#d3121f', fondo: '#0c0d11', ruta: 'inventario/existencias', giro: 'abarrotes', d: 'Avisa antes de que se acabe y deja hecha la lista de lo que hay que pedir.' },
  { de: ['restaurante', 'caja-no-cuadra'], igual: { general: 'no-se-cuanto-gano', abarrotes: 'no-se-cuanto-vendi', bar: 'corte-de-madrugada', barberia: 'cuanto-entro', cafeteria: 'cierre-no-cuadra', consultorio: 'no-se-cuanto-entro', dentista: 'cuenta-de-memoria', farmacia: 'caja-entre-turnos', ferreteria: 'notas-a-mano', gimnasio: 'caja-entre-turnos', papeleria: 'caja-al-cerrar', taqueria: 'venta-y-gasto-revueltos', veterinaria: 'caja-revuelta' }, queja: 'La caja no cuadra al cerrar', lugar: 'caja', tinta: '#ffffff', acento: '#ffc629', fondo: '#f3f0e8', ruta: 'caja/corte', giro: 'restaurante', d: 'Cada venta y cada retiro quedan anotados, con hora y con nombre.' },
  { de: ['general', 'todo-en-mi-cabeza'], igual: { abarrotes: 'no-puedo-salir', eventos: 'depende-de-mi', ferreteria: 'solo-yo-se-donde', papeleria: 'solo-yo-precios', ropa: 'solo-yo-se', salon: 'si-no-estoy' }, queja: 'Todo depende de que yo esté aquí', lugar: 'buro', tinta: '#ffffff', acento: '#ff8a4a', fondo: '#0a4bff', ruta: 'whatsapp/reporte', giro: 'general', d: 'Al cerrar llega un mensaje con lo que se vendió y lo que falta. Se lee igual desde la playa.' },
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
