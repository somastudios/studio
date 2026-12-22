// Lo que dicen el acuerdo que firma el cliente y el aviso de privacidad de Soma. Son una base para
// que la revise un abogado: se cambian aquí, y lo que depende de cada quien (el domicilio, los días,
// el horario) se llena en Ajustes.

const CADA = { mensual: 'cada mes', semestral: 'cada 6 meses', anual: 'cada año' }

/** El acuerdo en bloques. `a`: lo del negocio, ya con sus números escritos. */
export function acuerdo(a) {
  const suya = !!CADA[a.modalidad]
  const costo = suya
    ? `Son ${a.monto} ${CADA[a.modalidad]}, por adelantado. Ahí van incluidos su dominio, su hospedaje, los cambios chicos y la ayuda. Si un pago se atrasa más de ${a.gracia} días, el sistema se pausa hasta ponerse al corriente, y su información no se borra.`
    : a.modalidad === 'contado'
      ? `Son ${a.monto} en un solo pago, que incluye ${a.meses} meses de dominio, hospedaje y ayuda. ${a.renovacion ? `Después, tener todo eso cuesta ${a.renovacion} al año.` : `Después, su dominio y su hospedaje los paga ${a.negocio}, y Soma le avisa cuánto y cuándo.`}`
      : a.modalidad === 'prueba'
        ? `Son ${a.prueba} días de prueba sin costo. Al terminar, ${a.negocio} decide si se queda y cómo quiere pagarlo. Si no se queda, no debe nada.`
        : 'El precio y la forma de pago son los de la propuesta que se le entregó.'
  return [
    { titulo: 'Acuerdo de servicio' },
    { sub: `Entre Soma y ${a.negocio}, ${a.fecha}.` },
    { h: 'Qué hace Soma' },
    { p: `Soma hace, instala y cuida el sistema de ${a.negocio}. ${a.incluye.length ? 'Incluye:' : 'Incluye lo que dice la propuesta que se le entregó.'}` },
    ...(a.incluye.length ? [{ li: a.incluye }] : []),
    { h: 'Cuánto cuesta' },
    { p: costo },
    { h: 'Cuándo queda listo' },
    {
      p: `La primera versión queda en ${a.dias} días hábiles, contados desde que Soma recibe ${a.modalidad === 'prueba' ? '' : 'el primer pago y '}lo que le pidió: su logotipo, sus fotos y su lista con precios. Si algo de eso llega después, la entrega se recorre los mismos días.`,
    },
    { h: 'De quién es cada cosa' },
    {
      p: `La información de ${a.negocio} es de ${a.negocio}: sus clientes, sus ventas, sus fotos y su logotipo. Puede pedir una copia cuando quiera. Su dominio también es suyo, aunque Soma lo administre. El programa lo hizo Soma, y ${a.negocio} lo puede usar ${a.modalidad === 'contado' ? 'en su negocio sin límite de tiempo, sin revenderlo' : 'mientras esté al corriente'}.`,
    },
    { h: 'Ayuda y cambios' },
    {
      p: `Soma contesta por WhatsApp ${a.horario}. Si el sistema deja de funcionar, se atiende antes que lo demás. Cambiar precios, textos o fotos va incluido. Algo nuevo se cotiza aparte, y no se hace hasta que ${a.negocio} lo apruebe.`,
    },
    { h: 'Si ya no lo quiere' },
    {
      p: suya
        ? `${a.negocio} puede cancelar cuando quiera, avisando antes de su siguiente pago. No hay multa, y lo ya pagado no se devuelve. En los 10 días siguientes Soma le entrega su información en un archivo y le pasa su dominio. Si quien termina es Soma, avisa 30 días antes y devuelve lo pagado que no se usó.`
        : `${a.negocio} puede dejarlo cuando quiera. En los 10 días siguientes Soma le entrega su información en un archivo y le pasa su dominio.`,
    },
    { h: 'Los datos de sus clientes' },
    {
      p: `${a.negocio} decide qué guarda de sus clientes y les da su aviso de privacidad. Soma solo usa esos datos para que el sistema funcione, no los vende ni los comparte, y los borra 30 días después de terminar.`,
    },
    { h: 'Si no se ponen de acuerdo' },
    { p: `Se aplican las leyes de México${a.ciudad ? `, ante los tribunales de ${a.ciudad}` : ''}. Este acuerdo empieza cuando los dos lo firman, o cuando ${a.negocio} contesta «acepto» al mensaje donde lo recibió.` },
    { firmas: [[`Por ${a.negocio}`, a.contacto], ['Por Soma', a.quien]] },
  ]
}

/** El aviso de privacidad de Soma, con los seis puntos que pide la ley (artículo 15, LFPDPPP). */
export function privacidad(a) {
  const donde = [a.correo, a.whatsapp && `el WhatsApp ${a.whatsapp}`].filter(Boolean).join(' o ')
  return [
    { titulo: 'Aviso de privacidad' },
    { sub: `De Soma, para los negocios que atiende. Última versión: ${a.fecha}.` },
    { h: 'Quién guarda sus datos' },
    { p: `Soma, con domicilio en ${a.domicilio}. Para cualquier cosa de este aviso, escriba a ${donde}.` },
    { h: 'Qué datos guardamos' },
    {
      p: 'Su nombre, su teléfono o su correo, el nombre y la dirección de su negocio, lo que nos contó de cómo trabaja, las fotos del lugar y, solo si usted lo permitió, el audio de la plática. No pedimos datos sensibles, como los de salud o religión.',
    },
    { h: 'Para qué los usamos' },
    {
      p: 'Para preparar su propuesta, hacer y cuidar su sistema, cobrarle y contestarle. Sin eso no podríamos atenderlo. Si además quisiéramos enseñar su caso a otros negocios, primero le pediremos permiso, y puede decir que no sin que cambie nada.',
    },
    { h: 'Quién más los ve' },
    { p: 'Nadie que los use por su cuenta. Se guardan con las empresas que nos dan la base de datos, los cobros con tarjeta y el correo, y ellas solo pueden usarlos para eso.' },
    { h: 'Si ya no quiere que le escribamos' },
    { p: `Conteste «ya no me escriban» a cualquier mensaje, o avise a ${donde}. Dejamos de escribirle ese mismo día.` },
    { h: 'Sus derechos' },
    {
      p: `Puede pedir ver sus datos, corregirlos, borrarlos u oponerse a que los usemos, y también quitar un permiso que nos haya dado. Mande un mensaje a ${donde} con su nombre y lo que necesita. Le contestamos en 20 días a más tardar, y si procede queda hecho en los 15 siguientes. Si no queda conforme, puede acudir a la Secretaría Anticorrupción y Buen Gobierno.`,
    },
    { h: 'Si este aviso cambia' },
    { p: 'Le mandamos la versión nueva por el mismo medio por el que platicamos con usted.' },
  ]
}
