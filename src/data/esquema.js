// El mapa de datos. Cada tabla existe igual en este dispositivo y en Supabase.
// `cols` son las columnas que viajan; `servidor` son las que solo escribe el servidor
// (una función edge o un webhook) y que el navegador nunca debe pisar.

const C = ['id', 'creado', 'actualizado', 'eliminado', 'creado_por']

export const ESQUEMA = {
  prospectos: {
    cols: [...C, 'negocio', 'nicho', 'nicho_otro', 'contacto', 'puesto', 'telefono', 'correo', 'direccion', 'etapa', 'alcance', 'presupuesto', 'modalidad_interes', 'notas', 'proxima_accion', 'proxima_fecha', 'operacion', 'origen', 'recomendado_por', 'responsable', 'redes', 'mejor_hora', 'motivo', 'ubicacion', 'datos'],
  },
  visitas: {
    cols: [...C, 'prospecto_id', 'tipo', 'inicio', 'fin', 'presentadores', 'graba', 'audio_ruta', 'audio_seg', 'estado', 'animo', 'resultado', 'notas', 'datos'],
  },
  hallazgos: {
    cols: [...C, 'prospecto_id', 'visita_id', 'area', 'problema_id', 'titulo', 'matices', 'etiquetas', 'rutas', 'elegida', 'nota', 'a_medida', 'estado', 'orden'],
  },
  citas: {
    cols: [...C, 'prospecto_id', 'tipo', 'inicio', 'minutos', 'lugar', 'estado', 'por_mensaje', 'notas', 'quien'],
  },
  propuestas: {
    cols: [...C, 'prospecto_id', 'titulo', 'resumen', 'demo_url', 'modulos', 'incluye', 'precio_contado', 'precio_mensual', 'desc_6', 'desc_12', 'prueba_dias', 'mantenimiento', 'vigencia', 'estado', 'modalidad', 'notas', 'enviada', 'respondida', 'datos'],
  },
  sistemas: {
    cols: [...C, 'prospecto_id', 'nombre', 'url', 'repo', 'estado', 'llave', 'modo_vencido', 'mensaje', 'config', 'notas', 'ultima_senal', 'version', 'ultima_url'],
    servidor: ['ultima_senal', 'version', 'ultima_url'],
  },
  credenciales: {
    // La contraseña no vive en esta tabla ni en este dispositivo: está cifrada en la bóveda
    // de Supabase y solo se lee, con sesión iniciada, por medio de una función.
    cols: [...C, 'prospecto_id', 'sistema_id', 'etiqueta', 'usuario', 'url', 'notas', 'secreto_id'],
    servidor: ['secreto_id'],
  },
  membresias: {
    cols: [...C, 'prospecto_id', 'sistema_id', 'propuesta_id', 'modalidad', 'monto', 'moneda', 'inicio', 'vence', 'estado', 'auto', 'notas', 'stripe_cliente', 'stripe_suscripcion'],
  },
  pagos: {
    cols: [...C, 'prospecto_id', 'membresia_id', 'concepto', 'monto', 'moneda', 'metodo', 'estado', 'fecha', 'referencia', 'comprobante_ruta', 'enlace', 'cubre_hasta', 'registrado_por', 'notas', 'stripe_id', 'recibo_enviado', 'datos'],
  },
  avisos: {
    cols: [...C, 'prospecto_id', 'membresia_id', 'tipo', 'canal', 'mensaje', 'enviado', 'quien'],
  },
  bitacora: {
    cols: [...C, 'prospecto_id', 'tipo', 'texto', 'datos', 'quien'],
  },
  // Lo que alguien tiene que hacer. `tipo` es 'manual' (la anotó alguien) o 'entrega' (salió de la
  // lista de entrega al vender un sistema).
  tareas: {
    cols: [...C, 'prospecto_id', 'sistema_id', 'texto', 'tipo', 'quien', 'para', 'hecha', 'hecha_por', 'orden', 'nota', 'datos'],
  },
  // La ficha de cada foto; el archivo vive en el almacén «fotos» (src/data/archivos.js).
  fotos: {
    cols: [...C, 'prospecto_id', 'visita_id', 'tipo', 'ruta', 'nota', 'ancho', 'alto'],
  },
  // Lo que Soma paga para que los sistemas sigan abiertos (src/crm/servicios.js).
  servicios: {
    cols: [...C, 'prospecto_id', 'tipo', 'nombre', 'proveedor', 'costo', 'moneda', 'cada', 'vence', 'auto', 'estado', 'notas', 'datos'],
  },
  // Lo que llega por la página pública (src/web/). Lo que escribió quien vino solo lo cambia el servidor;
  // el equipo pone en qué va, qué se le dice, su demo y su nota.
  web_expedientes: {
    cols: [...C, 'negocio', 'giro', 'giro_otro', 'contacto', 'telefono', 'completo', 'avance', 'datos', 'va', 'mensaje', 'demo', 'nota', 'prospecto_id'],
    servidor: ['negocio', 'giro', 'giro_otro', 'contacto', 'telefono', 'completo', 'avance', 'datos'],
  },
  ajustes: {
    cols: ['id', 'creado', 'actualizado', 'eliminado', 'valor'],
  },
}

export const TABLAS = Object.keys(ESQUEMA)

/** Las columnas que en el servidor son fecha, número, sí o no, o el id de otra fila. Ahí un campo vacío
 *  se guarda como nada: un texto vacío lo rechazaría. (scripts/sincroniza.mjs revisa que estén todas.) */
export const SIN_TEXTO = new Set(
  `creado actualizado eliminado creado_por proxima_fecha prospecto_id visita_id sistema_id propuesta_id membresia_id secreto_id
   inicio fin fecha vence vigencia cubre_hasta para enviada enviado respondida recibo_enviado ultima_senal hecha
   graba a_medida por_mensaje auto audio_seg orden minutos ancho alto prueba_dias
   precio_contado precio_mensual desc_6 desc_12 monto costo cada completo avance`.split(/\s+/),
)

/** Etapas del prospecto, en el orden en que avanza. */
export const ETAPAS = [
  { id: 'nuevo', nombre: 'Por visitar' },
  { id: 'visitado', nombre: 'Visitado' },
  { id: 'demo', nombre: 'Demo en proceso' },
  { id: 'propuesta', nombre: 'Propuesta presentada' },
  { id: 'cliente', nombre: 'Cliente' },
  { id: 'pausa', nombre: 'En pausa' },
  { id: 'perdido', nombre: 'No avanzó' },
]

/** Las etapas en las que hay algo que mover: ni cliente, ni en pausa, ni perdido. */
export const EN_PROCESO = ['nuevo', 'visitado', 'demo', 'propuesta']

/** De dónde salió cada negocio. Los mismos ids que usa el conector de Claude. */
export const ORIGENES = [
  { id: 'caminando', nombre: 'Pasamos por ahí' },
  { id: 'recomendado', nombre: 'Nos recomendaron' },
  { id: 'web', nombre: 'Por nuestra página' },
  { id: 'redes', nombre: 'Redes o internet' },
  { id: 'conocido', nombre: 'Conocido' },
  { id: 'claude', nombre: 'Lo buscó Claude' },
  { id: 'otro', nombre: 'Otro' },
]

/** Por qué no avanzó, o por qué quedó en pausa. */
export const MOTIVOS = [
  { id: 'precio', nombre: 'Se le hizo caro' },
  { id: 'ya_tiene', nombre: 'Ya tiene un sistema' },
  { id: 'no_momento', nombre: 'No es buen momento' },
  { id: 'no_decide', nombre: 'No pudimos hablar con quien decide' },
  { id: 'no_contesta', nombre: 'Dejó de contestar' },
  { id: 'no_necesita', nombre: 'No lo necesita' },
  { id: 'otro', nombre: 'Otra razón' },
]

export const TIPOS_FOTO = [
  { id: 'fachada', nombre: 'Fachada' },
  { id: 'menu', nombre: 'Menú o precios' },
  { id: 'logotipo', nombre: 'Logotipo' },
  { id: 'local', nombre: 'Por dentro' },
  { id: 'otra', nombre: 'Otra' },
]

export const MODALIDADES = [
  { id: 'contado', nombre: 'Pago único', meses: 0 },
  { id: 'mensual', nombre: 'Membresía mensual', meses: 1 },
  { id: 'semestral', nombre: 'Membresía a 6 meses', meses: 6 },
  { id: 'anual', nombre: 'Membresía a 12 meses', meses: 12 },
  { id: 'prueba', nombre: 'Prueba', meses: 0 },
]

export const METODOS = [
  { id: 'stripe', nombre: 'Tarjeta (Stripe)' },
  { id: 'transferencia', nombre: 'Transferencia' },
  { id: 'efectivo', nombre: 'Efectivo' },
]

/** Valores de fábrica de los ajustes. Todo se puede cambiar en el CRM. */
export const AJUSTES_BASE = {
  contacto: { whatsapp: '', correo: '', web: '', instagram: '' },
  presentadores: [
    { id: 'dali', nombre: 'Dalí', linea: 'Escucha cómo opera su negocio y arma el plan.' },
    { id: 'alex', nombre: 'Alex', linea: 'Diseña y construye el sistema.' },
  ],
  // Rangos que se le ofrecen al cliente para ubicar su presupuesto. Son los de él, no nuestros precios.
  presupuestos: ['Menos de $10 mil', 'De $10 a $25 mil', 'De $25 a $60 mil', 'Más de $60 mil', 'Prefiero una mensualidad'],
  banco: { titular: '', banco: '', clabe: '', cuenta: '' },
  url_publica: '',
  // Estado de la conexión con Stripe. Lo escribe el servidor al conectar; aquí nunca vive la llave.
  stripe: { conectado: false },
  dias_aviso: 7,
  // «Hacerlo suyo»: quien paga membresía puede comprar el sistema cuando quiera. Se le toma a
  // cuenta `abono`% de lo que lleve pagado, sin pasar de `tope`% del precio de contado. La compra
  // incluye `meses` de dominio, hospedaje y soporte; después, cada año cuesta `renovacion`.
  compra: { abono: 50, tope: 40, meses: 12, renovacion: 0 },
  // Lo que cuesta el dólar, para sumar en pesos lo que se paga en dólares.
  gastos: { dolar: 20 },
  // Lo que se quiere lograr: visitas por semana, clientes nuevos y dinero cobrado por mes. En 0, no se muestra.
  metas: { visitas: 5, segundas: 2, clientes: 1, cobrado: 0, web: 20 },
  // Lo que se cambia de la página pública: textos, teléfono y trabajos (src/crm/web.js).
  web: { textos: {}, contacto: {}, trabajos: null },
  // La lista de entrega: al vender un sistema, cada línea se vuelve un pendiente. El número entre
  // paréntesis son los días que hay para hacerla.
  entrega: [
    'Cargar sus productos, precios y fotos (2)',
    'Crear las cuentas de su equipo (2)',
    'Probar un día completo con datos de ejemplo (3)',
    'Enseñarle a su equipo a usarlo (4)',
    'Dejar el acceso en sus teléfonos (4)',
    'Preguntarle cómo le fue el primer día (5)',
    'Visitarlo a la semana (11)',
    'Pedirle que nos recomiende con alguien (21)',
  ],
  plantillas: {
    primer_mensaje: 'Hola, {contacto}. Soy {quien}, de Soma. Hacemos sistemas para negocios como {negocio} y me gustaría mostrarle uno en 10 minutos. ¿Qué día lo encuentro?',
    por_vencer:
      'Hola, {contacto}. Le escribe {quien} de Soma. La membresía de {negocio} vence el {vence}, son {monto}. ¿Cómo prefiere pagarla? Si es por transferencia le mando los datos.',
    vencida:
      'Hola, {contacto}. Le escribe {quien} de Soma. La membresía de {negocio} venció el {vence}, son {monto}. ¿La ponemos al corriente hoy? Si es por transferencia le mando los datos.',
    prueba:
      'Hola, {contacto}. Le escribe {quien} de Soma. ¿Cómo le ha ido con la prueba en {negocio}? Si quiere quedarse con el sistema le ayudo a activarlo, y si algo no le convenció dígame y lo ajustamos.',
    cobro: 'Hola, {contacto}. Le escribe {quien} de Soma. El pago del sistema de {negocio} es de {monto}. ¿Cómo prefiere hacerlo? Si es por transferencia le mando los datos.',
    renovacion:
      'Hola, {contacto}. Le escribe {quien} de Soma. El {vence} termina el año de dominio, hospedaje y soporte del sistema de {negocio}. Otro año son {monto}. ¿Cómo prefiere pagarlo? Si es por transferencia le mando los datos.',
    transferencia: 'Estos son los datos para su transferencia:\n\n{cuenta}\n\nSon {monto}. Cuando la haga mándeme el comprobante por aquí y le envío su recibo.',
    pago_recibido: 'Hola, {contacto}. Recibimos su pago de {monto}, gracias. {cobertura}Aquí está su recibo:\n\n{enlace}',
    cita: 'Hola, {contacto}. Le escribe {quien} de Soma. Le confirmo nuestra visita a {negocio} el {fecha} a las {hora}. Llevamos la demostración que preparamos para usted.',
    compra:
      'Hola, {contacto}. Le escribe {quien} de Soma. Si quiere hacer suyo el sistema de {negocio}, hoy le quedaría en {monto}, porque tomamos a cuenta parte de lo que ya pagó en membresía. Incluye {meses} meses de dominio, hospedaje y soporte. ¿Cómo prefiere pagarlo?',
    pagina:
      'Hola, {contacto}. Le escribe {quien} de Soma. Preparamos esta página con lo que vimos en {negocio} y cómo se resuelve, puede compartirla con quien guste.\n\n{enlace}',
    demo: 'Hola, {contacto}. Le escribe {quien} de Soma. Así se vería «{demo}» en {negocio}. Es de prueba, puede tocar todo desde su teléfono:\n\n{enlace}',
    acuerdo: 'Hola, {contacto}. Le escribe {quien} de Soma. Le mando el acuerdo de {negocio}, es una página con lo que quedamos. Si está bien, conteste «acepto» a este mensaje y empezamos.',
    material: 'Hola, {contacto}. Le escribe {quien} de Soma. Para armar lo de {negocio} me hacen falta estas cosas:\n\n{faltan}\n\nMándemelas por aquí como las tenga, yo las acomodo.',
    seguimiento: 'Hola, {contacto}. Le escribe {quien} de Soma. Seguimos trabajando en lo que platicamos para {negocio}. ¿Qué día le queda bien para mostrarle el avance?',
    propuesta: 'Hola, {contacto}. Le escribe {quien} de Soma. Aquí está la propuesta de {negocio}, con lo que incluye y cómo se paga:\n\n{enlace}',
    sin_respuesta: 'Hola, {contacto}. Le escribe {quien} de Soma. ¿Pudo ver la propuesta de {negocio}? Si algo no le convence, la ajustamos.',
    recomendar: 'Hola, {contacto}. Le escribe {quien} de Soma. ¿Conoce a alguien con un negocio como el suyo al que le sirva un sistema así? Con que me pase su número yo le escribo.',
  },
}
