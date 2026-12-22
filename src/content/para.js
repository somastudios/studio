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
