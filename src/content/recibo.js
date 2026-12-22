// Los textos del recibo y de la página donde el cliente lo abre (recibo/index.html). De usted.
export const RECIBO = {
  // lo que va escrito en el papel
  papel: {
    titulo: 'Recibo de pago',
    pago: 'Pago',
    pagado: 'Pagado',
    negocio: 'Negocio',
    fecha: 'Fecha',
    metodo: 'Cómo pagó',
    cubre: 'Cubre hasta',
    recibio: 'Recibió',
    folio: 'Folio',
    nota: 'Comprueba su pago a Soma, no es una factura.',
    archivo: 'Recibo',
  },
  listo: {
    t: 'Gracias, {nombre}',
    sinNombre: 'Gracias',
    cubre: 'Recibimos su pago, queda cubierto hasta el {fecha}.',
    solo: 'Recibimos su pago, este es su recibo.',
  },
  confirmando: { t: 'Confirmando su pago', d: 'Tardará unos segundos, su recibo saldrá aquí solo.' },
  // pasaron varios minutos: lo que más importa es que no pague dos veces
  tarda: { t: 'Está tardando más de lo normal', d: 'Si ya pagó, no vuelva a hacerlo. En cuanto se confirme le mandaremos su recibo por mensaje.' },
  buscando: { t: 'Buscando su recibo', d: 'Tardará unos segundos.' },
  no: { t: 'No encontramos este recibo', d: 'El enlace pudo llegar incompleto, pídanos otro por el mismo chat.' },
  falla: { t: 'No pudimos abrir su recibo', d: 'Inténtelo en unos minutos, seguirá en este mismo enlace.' },
  red: { t: 'No hay conexión', d: 'Revise su señal, su recibo saldrá en cuanto vuelva.' },
  gracias: { t: 'Gracias por su pago', d: 'En cuanto se confirme le mandaremos su recibo por mensaje.' },
  cancelado: { t: 'No se hizo ningún cobro', d: 'Puede abrir otra vez el enlace de pago cuando quiera.' },
  guardar: 'Guardar imagen',
  compartir: 'Compartir',
  copiado: 'Enlace copiado',
  otra: 'Buscar otra vez',
  duda: '¿Algo no coincide? Escríbanos',
  dudaMsj: 'Hola, tengo una duda con mi recibo {folio}.',
}
