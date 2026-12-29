// Los textos de la página del dueño (para/index.html): la que se manda por WhatsApp después de la
// primera visita. La lee quien nos recibió y muchas veces alguien que no estuvo, así que cada paso
// se entiende solo. De usted, sin precios. Lo de {llaves} se llena con lo que trae el enlace.
export const PARA = {
  // el letrero azul de la entrada: «Para / ROSA»
  para: 'Para',
  hola: {
    t: 'Hola, {nombre}',
    sinNombre: 'Hola',
    varios: 'Somos {quienes}, de Soma. Estuvimos en {negocio}, aquí está lo que nos contaron y cómo se resuelve.',
    uno: 'Soy {quienes}, de Soma. Estuve en {negocio}, aquí está lo que me contaron y cómo se resuelve.',
    // quien hizo el diagnóstico en la página: nadie lo ha visitado
    web: 'Somos Soma. Esto es lo que nos contó de {negocio} en la página, y cómo se resuelve.',
  },
  // el botón de abajo, siempre en el mismo lugar: dice qué sigue desde cada paso
  sigue: { hola: 'Empezar', pesa: 'Ver cómo se resuelve', resuelto: 'Siguiente', todo: 'Siguiente' },
  pesa: {
    k: 'Lo que más le pesa',
    solo: 'Lo que nos contaron',
  },
  resuelto: {
    k: 'Así se resuelve',
    prueba: 'Probarlo',
    nota: 'Es una muestra, los datos son de ejemplo.',
    medida: 'A la medida',
    medidaD: 'Este problema es de {negocio}, diseñaremos su solución desde cero.',
    volver: 'Volver',
    abriendo: 'Abriendo la muestra, esto tardará unos segundos.',
  },
  todo: {
    t: 'También nos contaron',
    d: 'Se resuelven después, en el orden que usted diga.',
  },
  cita: {
    fecha: 'Llevaremos su demostración para que la pruebe. Si cambió algo, contéstenos en el mismo chat.',
    mensajeT: 'Le escribiremos pronto',
    mensaje: 'Acordaremos el día por el mismo chat, llevaremos su demostración para que la pruebe.',
    nadaT: '¿Qué día le queda bien?',
    nada: 'Contéstenos en el mismo chat, llevaremos su demostración para que la pruebe.',
    calendario: 'Guardar la fecha',
    evento: 'Visita de Soma',
    detalle: 'Llevaremos la demostración de {negocio}.',
    compartir: 'Mandárselo a alguien más',
    copiado: 'Enlace copiado',
  },
  roto: { t: 'Este enlace llegó incompleto', d: 'Pídanos otro por el mismo chat.' },
}

// La propuesta por enlace (propuesta/index.html): la misma página, con lo que incluye y cómo se
// paga. La lee con calma quien decide, muchas veces con alguien más a un lado.
export const PROPUESTA = {
  para: 'Para',
  hola: {
    t: '{nombre}, esta es su propuesta',
    sinNombre: 'Esta es su propuesta',
    d: 'Es lo que platicamos para {negocio}, por escrito. Puede leerla con calma y compartirla.',
  },
  // el botón de abajo: qué sigue desde cada paso
  sigue: { hola: 'Empezar', sigue: 'Siguiente' },
  que: 'Su sistema',
  incluye: { t: 'Esto incluye', mas: 'También incluye' },
  prueba: {
    t: 'Puede probarlo aquí mismo',
    una: 'Es una muestra con el nombre de su negocio, los datos son de ejemplo.',
    varias: 'Son muestras con el nombre de su negocio, los datos son de ejemplo.',
    suyo: 'Su sistema ya se puede probar',
    suyoD: 'Puede tocar lo que quiera, se abre en otra pestaña.',
    abrir: 'Abrirlo',
  },
  pago: {
    t: 'Cómo se paga',
    prueba: 'Puede probarlo {dias} sin costo.',
    mensual: { t: 'Mes a mes', n: '{monto} al mes', d: 'Incluye soporte y mejoras.' },
    semestral: { t: '6 meses', n: '{monto}', d: 'Un solo pago por los 6 meses, ahorra {ahorro}.', solo: 'Un solo pago por los 6 meses.' },
    anual: { t: '12 meses', n: '{monto}', d: 'Un solo pago por los 12 meses, ahorra {ahorro}.', solo: 'Un solo pago por los 12 meses.' },
    contado: { t: 'Comprarlo', n: '{monto}', d: 'Un solo pago y queda a su nombre.' },
    elija: 'Toque la que le acomode, no lo compromete a nada.',
    sinPrecio: 'El precio se lo daremos en persona, según lo que decida incluir.',
  },
  cita: {
    t: 'Cuando usted diga, empezamos',
    d: 'Contéstenos con un toque y prepararemos su entrega.',
    chat: 'Contéstenos en el mismo chat y prepararemos su entrega.',
    si: 'Quiero empezar',
    duda: 'Tengo una duda',
    compartir: 'Mandársela a alguien más',
    vigente: 'Estos precios se respetan hasta el {fecha}.',
    vencio: 'Estos precios se respetaron hasta el {fecha}, escríbanos y los actualizamos.',
    aceptadaT: 'Ya está en marcha',
    aceptada: 'Estamos preparando su entrega, le avisaremos en cuanto esté lista.',
    msjSi: 'Hola, quiero empezar con el sistema de {negocio}{forma}.',
    msjDuda: 'Hola, tengo una duda con la propuesta de {negocio}.',
    formas: { mensual: ', mes a mes', semestral: ', con 6 meses', anual: ', con 12 meses', contado: ', en un solo pago' },
  },
  abriendo: { t: 'Abriendo su propuesta', d: 'Tardará unos segundos.' },
  no: { t: 'No encontramos esta propuesta', d: 'El enlace pudo llegar incompleto, pídanos otro por el mismo chat.' },
  falla: { t: 'No pudimos abrir su propuesta', d: 'Revise su conexión e inténtelo de nuevo, seguirá en este mismo enlace.' },
  otra: 'Intentar de nuevo',
  // solo la ve el equipo, en el dispositivo donde se preparó
  previa: 'Vista previa, todavía no se la mandas',
}
