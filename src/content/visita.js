// Textos de la primera y la segunda visita. {negocio}, {plural}, {contacto}, {fecha} y {hora}
// se sustituyen al presentar.
//
// La voz es la de la skill soma-copywriting: un narrador que dice las cosas como son. Frases
// declarativas en una sola respiración, futuro simple («prepararemos», «recibirá») y
// sugerencias con «debería» o «podría». Sin metáforas, sin remates y sin preguntas de adorno.
// Al cliente, de usted.

export const V1 = {
  // `toca` es el aviso de la intro: la portada espera a que alguien toque la pantalla.
  portada: { kicker: 'Para {negocio}', lema: 'We solve what holds you back.', sub: 'Resolvemos lo que detiene a su negocio.', cta: 'Empezar', para: 'Esta visita es para', toca: 'Toque la pantalla' },
  // La visita corta: cuánto dura y qué no va a pasar, en una sola lámina.
  trato: {
    nav: 'Antes de empezar',
    ceja: 'Antes de empezar',
    titulo: ['Hoy no', 'vendemos', 'nada'],
    puntos: ['Venimos a entender cómo trabaja {negocio}.', 'Si tiene que atender algo, lo esperamos.', 'Si algo no le sirve, nos lo dice.'],
    somos: 'Somos {quienes}, de Soma.',
    soy: 'Soy {quienes}, de Soma.',
    // lo que dice el letrero de su puerta, antes y después de que lleguemos (llegada.js)
    abierto: 'Abierto',
    letrero: ['Regreso en', '{minutos} minutos'],
    dura: 'La visita dura {minutos} minutos.',
    // cuando se cumple el tiempo prometido, solo lo ve quien presenta
    cumplido: 'Ya son los {minutos} minutos',
  },
  // Lo que suele pasar, una cosa a la vez: el cliente no explica, reconoce.
  cartas: {
    nav: 'Lo que le pasa',
    ceja: '¿Le pasa?',
    si: 'Sí, me pasa',
    aveces: 'A veces',
    no: 'No',
    basta: 'Con estas basta',
    otraK: 'Para terminar',
    otraT: '¿Le pasa algo más?',
    otraD: 'Si no, con esto seguimos.',
    nadaT: 'Ninguna de estas le pasa',
    nadaD: 'Entonces cuéntenos qué es lo que más tiempo le quita.',
    otraPh: 'Escriba aquí lo que le pasa',
    agregar: 'Agregar',
    esTodo: 'Es todo',
    dichoUsted: 'Lo dijo usted',
    pesaK: 'De lo que nos contó',
    pesaT: '¿Cuál le pesa más?',
    pesaD: 'Por esa empezamos, las demás quedan anotadas.',
    frecK: 'Para medirlo',
    frecT: '¿Cada cuánto le pasa?',
    frecs: [
      { id: 'diario', t: 'Todos los días', e: 'Le pasa todos los días' },
      { id: 'semanal', t: 'Cada semana', e: 'Le pasa cada semana' },
      { id: 'aveces', t: 'De vez en cuando', e: 'Le pasa de vez en cuando' },
    ],
  },
  acuerdo: {
    nav: 'Antes de empezar',
    titulo: ['Antes de', 'empezar'],
    somos: 'Somos Soma, escuchamos cómo trabaja un negocio y construimos lo que le hace falta.',
    puntos: [
      { t: 'Hoy no vendemos nada', d: 'Hoy no traemos precios, solo venimos a entender {negocio}.' },
      { t: 'Usted marca el ritmo', d: 'Si tiene que atender algo, la presentación lo esperará.' },
      { t: 'Puede decir que no', d: 'Si algo no aplica en su negocio, debería decírnoslo.' },
    ],
    // Los planos del dibujo, como se nombran en su pista: uno por compromiso.
    planos: ['El precio se parte', 'El reloj espera', 'El no se vale'],
  },
  suele: {
    nav: 'Lo que suele pasar',
    titulo: ['Lo que suele', 'pasar'],
    intro: 'Esto es lo que más pasa en {plural}, marque todo lo que le suene.',
    sinCosto: 'Contarlo no lo compromete, después usted decide por dónde empezamos.',
    mas: 'Ver más',
    menos: 'Ver menos',
    otraPh: 'Escriba aquí si le pasa otra cosa',
    agregar: 'Agregar',
    cuenta: ['Toque las que le pasan a usted', '1 marcada', '{n} marcadas'],
  },
  diag: {
    nav: 'Diagnóstico',
    preguntaK: 'Para entenderlo',
    saltar: 'Pasar a la propuesta',
    registrado: 'Anotado',
    propuestaK: 'Esto haríamos',
    opcion: 'opción {k} de {n}',
    demo: 'Pruébelo usted',
    interesa: 'Así me sirve',
    no: 'Ver otra opción',
    urgeK: 'Lo que más le pesa',
    otro: 'Ver otro de los que marcó',
    otroCorto: 'Ver otro problema',
    // La misma pieza que ya eligió para otro problema: no se le vuelve a ofrecer.
    yaK: 'Ya lo tiene',
    ya: 'Es la misma pieza que eligió para «{problema}», también resuelve esto.',
    yaSi: 'De acuerdo',
    anotado: 'Anotado',
    cambiar: 'Cambiar',
    siguiente: 'Siguiente problema',
    continuar: 'Continuar',
    reabrir: 'Volver a ver las opciones',
    notaPh: 'Anote aquí lo que dijo',
    medidaT: 'A la medida',
    medidaD: 'Ninguna opción encaja del todo, diseñaremos una para {negocio}.',
    propioD: 'Este problema es de {negocio}, diseñaremos su solución desde cero.',
    vacioT: 'Todavía no hay nada marcado',
    vacioD: 'Puede regresar un paso y contarnos qué le pasa.',
    ejes: { cliente: 'Su cliente lo hace solo', equipo: 'Su equipo, con mejor herramienta', automatico: 'Pasa solo, por detrás', ligera: 'El paso más corto' },
  },
  ronda: {
    nav: 'Antes de cerrar',
    titulo: ['Antes de', 'cerrar'],
    intro: 'Estas tres también pasan seguido en {plural}.',
    si: 'También me pasa',
    no: 'No',
    // Solo sale cuando ya hay suficientes visitas de ese giro para decirlo con datos propios.
    cifra: 'Le pasa a {n} de cada 10 {plural} que hemos visitado',
    con: 'Anotado, lo resolvería {solucion}',
    conYa: 'Anotado, lo resuelve la misma pieza: {solucion}',
    vacio: 'Ya revisamos lo importante.',
  },
  alcance: {
    nav: 'Alcance',
    titulo: ['¿Por dónde', 'empezamos?'],
    intro: 'Usted decide cuánto resolvemos primero, la calidad es la misma.',
    // Una pregunta a la vez. La primera solo sale si marcó más de un problema.
    pasos: { urge: '¿Cuál le urge más?', donde: '¿Cuánto resolvemos de entrada?', como: '¿Cómo le acomoda tenerlo?' },
    urgeNota: 'Por ese empezará su demostración, los demás quedan anotados.',
    // El id es el nivel con el que se cotiza por dentro; el cliente solo lee `t` y `d`.
    // La sugerencia es siempre empezar por uno, marque los que marque: contar no cuesta.
    niveles: [
      { id: 'Essential', t: 'Solo ese', d: 'El que más le urge, resuelto.', dUrge: '«{problema}», resuelto.', pie: 'Empezamos por uno' },
      { id: 'Advanced', t: 'Lo que marcó hoy', d: 'Todo lo que nos contó, conectado entre sí.', pie: 'Empezamos por lo que marcó hoy' },
      { id: 'Enterprise', t: 'Toda la operación', d: 'Su negocio completo en un solo sistema, a la medida.' },
    ],
    sugerido: 'Sugerido',
    dondeNota: 'Puede empezar por uno, lo demás se resolverá cuando usted quiera.',
    prueba: 'Antes de pagar puede probarlo unos días sin costo.',
    formas: [
      { id: 'mensual', t: 'Membresía Soma', d: 'Lo usa por una mensualidad, con soporte y mejoras incluidos.' },
      { id: 'contado', t: 'Comprarlo', d: 'Un solo pago y el sistema es suyo.' },
      { id: 'nose', t: 'Todavía no lo sé', d: 'Lo veremos con la propuesta.' },
    ],
    suyo: 'Con la membresía puede hacerlo suyo cuando quiera, parte de lo que lleve pagado se toma a cuenta.',
    nota: 'Los precios se verán en la próxima visita, con su sistema enfrente.',
  },
  expediente: {
    nav: 'Lo que entendimos',
    titulo: ['Esto', 'entendimos'],
    sello: 'Expediente abierto',
    tambien: 'También nos contó',
    urge: 'Empezamos por aquí',
    medida: 'Ruta a la medida',
    sinRuta: 'Se definirá en la demostración',
    falta: 'Si algo no es así, corríjanos.',
    faltaPh: 'Escriba aquí lo que falte',
    vacio: 'Todavía no hay nada anotado, puede volver al diagnóstico.',
  },
  agenda: {
    nav: 'Siguiente paso',
    titulo: ['El siguiente', 'paso'],
    intro: 'Con esto le armamos su demostración. La próxima vez la prueba usted, con lo suyo.',
    // lo que sigue, en tres pasos: reemplaza a la lámina «Cómo trabajamos»
    sigue: ['Hoy entendemos', 'Le armamos el suyo', 'Usted decide'],
    dia: '¿Qué día le queda bien?',
    hora: '¿A qué hora?',
    mensaje: 'Acordarlo por mensaje',
    quien: '¿Con quién quedamos?',
    decide: '¿Quién decide en {negocio}?',
    decideSi: 'Yo decido',
    decideNo: 'Alguien más',
    decisorPh: 'Nombre de quien decide',
    decisorNota: 'La próxima visita debería ser con esa persona, así usted no tendrá que explicarle todo.',
    diaDecisor: '¿Qué día estará {quien}?',
    nombre: 'Nombre',
    puesto: 'Puesto',
    tel: 'WhatsApp',
    agendar: 'Apartar fecha',
    seguir: 'Seguir',
    cambiar: 'Cambiar la fecha',
    guardar: 'Guardar contacto',
    listo: 'Quedamos el {fecha} a las {hora}.',
    listoCon: 'Quedamos el {fecha} a las {hora}, con {quien}.',
    listoMsg: 'Le escribiremos para acordar el día.',
    falta: 'Falta elegir el día y la hora.',
  },
  cierre: {
    nav: 'Gracias',
    gracias: 'Gracias',
    cita: 'Nos veremos el {fecha} a las {hora}.',
    mensaje: 'Le escribiremos pronto para acordar el día.',
    // el letrero que queda colgado en la cortina: «Volvemos / el jueves 24 / a las 10 am»
    letrero: { vuelve: 'Volvemos', hasta: 'Hasta', pronto: 'pronto' },
    cuerpo: 'Lo que nos contó se queda con nosotros, con eso armaremos su demostración.',
    // quién lo atendió, para que sepa a quién buscar
    atendio: 'Lo atendió',
    atendieron: 'Lo atendieron',
    lema: 'We solve what holds you back.',
    terminar: 'Terminar',
  },
}

export const V2 = {
  // cortoDesde: el corto del aro empieza en su último plano, «En orden»
  portada: { kicker: 'De vuelta en {negocio}', lema: 'Esto es lo que construimos.', sub: 'Hoy lo probará usted.', cta: 'Empezar', para: 'Lo construimos para', cortoDesde: 7 },
  recap: {
    nav: 'Lo que nos contó',
    titulo: ['Lo que', 'nos contó'],
    intro: 'Esto nos contó el {fecha}, si algo cambió lo ajustaremos.',
    sinFecha: 'Esto fue lo que nos contó, si algo cambió lo ajustaremos.',
    resuelve: 'Lo resuelve',
    medida: 'Solución a la medida',
    vacio: 'No hay hallazgos anotados de la primera visita.',
  },
  demo: {
    nav: 'Su sistema',
    titulo: ['Su', 'sistema'],
    intro: 'Este es el sistema de {negocio}, debería tocarlo y tratar de romperlo.',
    abrir: 'Verlo en grande',
    pestana: 'Abrir en otra pestaña',
    sinUrl: 'Estas piezas resuelven lo que nos contó, puede probar la que quiera.',
    probar: 'Probar',
  },
  precio: {
    nav: 'Cómo se paga',
    titulo: ['Cómo', 'se paga'],
    intro: 'Hay dos maneras de tenerlo, el sistema es el mismo en las dos.',
    contadoT: 'Comprarlo',
    contadoD: 'Un solo pago y el sistema queda a su nombre, con {meses} meses de hospedaje y soporte incluidos.',
    membT: 'Membresía Soma',
    membD: 'Se paga mes a mes e incluye soporte y mejoras.',
    suyo: 'Puede hacerlo suyo cuando quiera. Al año, por ejemplo, le quedaría en {monto}.',
    plazos: [
      { id: 'mensual', t: 'Mes a mes', meses: 1 },
      { id: 'semestral', t: '6 meses', meses: 6 },
      { id: 'anual', t: '12 meses', meses: 12 },
    ],
    alMes: 'al mes',
    total: 'Total',
    ahorra: 'Ahorra {monto}',
    incluye: 'Incluye',
    prueba: 'Puede probarlo {dias} días sin costo antes de decidir.',
    sinPrecio: 'Todavía no hay precios en esta propuesta.',
    mantenimiento: 'Soporte y mantenimiento',
  },
  pago: {
    nav: 'Formas de pago',
    titulo: ['Formas', 'de pago'],
    intro: 'Cualquiera queda registrada y recibirá su comprobante.',
    tarjeta: { t: 'Tarjeta', d: 'Recibirá un enlace seguro para pagar desde su teléfono.' },
    transferencia: { t: 'Transferencia', d: 'Se paga a esta cuenta y nos comparte el comprobante.' },
    efectivo: { t: 'Efectivo', d: 'Se paga en persona y recibirá su recibo.' },
    sinBanco: 'Los datos de la cuenta le llegarán por mensaje.',
  },
  decision: {
    nav: 'Su decisión',
    titulo: ['Su', 'decisión'],
    intro: 'Puede decidir hoy o tomarse unos días.',
    opciones: [
      { id: 'contado', t: 'Lo quiero, en un solo pago' },
      { id: 'mensual', t: 'Lo quiero, con Membresía Soma' },
      { id: 'prueba', t: 'Quiero probarlo primero' },
      { id: 'pensar', t: 'Lo voy a pensar' },
    ],
    listo: { contado: 'Prepararemos la entrega y le diremos cómo pagar.', mensual: 'Activaremos su membresía y le diremos cómo pagar.', prueba: 'Le daremos acceso y lo acompañaremos esos días.', pensar: 'Le escribiremos en unos días.' },
  },
  cierre: { nav: 'Gracias', gracias: 'Gracias', letrero: { hasta: 'Hasta', pronto: 'pronto' }, cuerpo: 'Seguiremos en contacto, puede escribirnos cuando quiera.', atendio: 'Lo atendió', atendieron: 'Lo atendieron', lema: 'We solve what holds you back.', terminar: 'Terminar' },
}

// Espacios: escenas que ya tienen su lugar en la presentación pero todavía no su contenido.
// Cada una dice qué va ahí, para llenarla después con fotos, video, datos o una animación.
// Se apagan todas juntas con ESPACIOS_EN_OBRA en src/config.js.
export const ESPACIOS = {
  obra: 'Espacio en construcción',
  trabajo: {
    nav: 'Trabajo real',
    titulo: ['Trabajo', 'real'],
    intro: 'Aquí irán fotos y video de sistemas que ya entregamos.',
    huecos: [
      { t: 'Foto del sistema en uso', d: 'Una pantalla del sistema funcionando en un negocio.' },
      { t: 'Video corto', d: 'El dueño usándolo en un día normal.' },
      { t: 'Antes y después', d: 'Cómo se hacía y cómo se hace ahora.' },
    ],
  },
  casos: {
    nav: 'Quien ya lo usa',
    titulo: ['Quien ya', 'lo usa'],
    intro: 'Aquí irá lo que dicen los negocios que ya trabajan con Soma.',
    huecos: [
      { t: 'Negocio y giro', d: 'El nombre del negocio y a qué se dedica.' },
      { t: 'Lo que resolvimos', d: 'El problema que tenía y qué cambió.' },
      { t: 'En sus palabras', d: 'Una frase del dueño, con su permiso.' },
    ],
  },
  entrega: {
    nav: 'Después del sí',
    titulo: ['Después', 'del sí'],
    intro: 'Aquí irá el calendario de entrega, etapa por etapa.',
    huecos: [
      { t: 'Qué recibe', d: 'Lo que se entrega en cada etapa.' },
      { t: 'Qué necesitamos', d: 'Los datos y accesos que le pediremos.' },
      { t: 'Cuándo arranca', d: 'La fecha en que su personal empieza a usarlo.' },
    ],
  },
}
