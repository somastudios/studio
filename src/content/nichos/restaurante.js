// Nicho ejemplar. Los demás siguen esta misma forma (ver docs/ARQUITECTURA.md, "Contrato de un nicho").
//
// Los problemas salieron de platicar con quien ha trabajado el piso (mesero, ayudante, cocina
// y barra): casi todos son de organización, de comunicación entre cocina, barra y meseros, y
// de no saber qué hay. Cada texto dice quién hace qué y qué cambia en el salón. Las preguntas
// se contestan con sí o no, sin pensarlo.

export default {
  id: 'restaurante',
  familia: 'comida',
  nombre: 'Restaurante',
  plural: 'restaurantes',
  icono: 'restaurante',
  acento: '#b4472b',
  vocab: {
    cliente: 'el comensal',
    clientes: 'los comensales',
    personal: 'el mesero',
    empleado: 'el mesero',
    producto: 'platillo',
    productos: 'platillos',
    pedido: 'pedido',
    pedidos: 'pedidos',
    cita: 'reservación',
    citas: 'reservaciones',
    lugar: 'salón',
  },

  // Para quien presenta, antes de entrar.
  apertura: 'Vimos que a esta hora tienen buen movimiento. ¿Cómo les va cuando se llena?',
  observa: [
    'Si un mesero regresa a una mesa a decir que algo ya no hay.',
    'Cuánto tarda en llegar la cuenta desde que la piden.',
    'Si las comandas van en papel o a gritos hacia la cocina.',
  ],

  // Datos de muestra para vestir las demos. Son ilustrativos.
  // lleva: sin ese ingrediente no se puede preparar. adorno: puede faltar, pero hay que avisar.
  muestra: {
    productos: [
      { nombre: 'Guacamole con totopos', precio: 95, categoria: 'Entradas', lleva: ['Aguacate'] },
      { nombre: 'Queso fundido con chorizo', precio: 110, categoria: 'Entradas', lleva: ['Queso Oaxaca'] },
      { nombre: 'Sopa de tortilla', precio: 85, categoria: 'Entradas', lleva: ['Tortilla'], adorno: ['Crema'] },
      { nombre: 'Enchiladas suizas', precio: 165, categoria: 'Fuertes', lleva: ['Tortilla', 'Pechuga de pollo'], adorno: ['Crema'] },
      { nombre: 'Arrachera a la parrilla', precio: 289, categoria: 'Fuertes', lleva: ['Arrachera'] },
      { nombre: 'Pechuga rellena', precio: 198, categoria: 'Fuertes', lleva: ['Pechuga de pollo', 'Queso Oaxaca'] },
      { nombre: 'Filete de pescado al mojo', precio: 215, categoria: 'Fuertes' },
      { nombre: 'Chiles en nogada', precio: 245, categoria: 'Fuertes' },
      { nombre: 'Flan napolitano', precio: 75, categoria: 'Postres' },
      { nombre: 'Pastel de chocolate', precio: 80, categoria: 'Postres' },
      { nombre: 'Agua de jamaica', precio: 38, categoria: 'Bebidas' },
      { nombre: 'Limonada mineral', precio: 45, categoria: 'Bebidas', adorno: ['Hierbabuena'] },
      { nombre: 'Cerveza artesanal', precio: 85, categoria: 'Bebidas', lleva: ['Cerveza artesanal'] },
      { nombre: 'Café de olla', precio: 40, categoria: 'Bebidas' },
    ],
    servicios: [
      { nombre: 'Mesa para dos', precio: 0, minutos: 90 },
      { nombre: 'Mesa para cuatro', precio: 0, minutos: 105 },
      { nombre: 'Mesa para grupo (6 a 10)', precio: 0, minutos: 120 },
      { nombre: 'Terraza', precio: 0, minutos: 105 },
    ],
    personal: ['Lupita', 'Chuy', 'Mariana', 'Toño'],
    clientes: ['Familia Ochoa', 'Sra. Elizondo', 'Ing. Barragán', 'Paola Méndez', 'Don Rafael', 'Lic. Sandoval'],
    insumos: [
      { nombre: 'Arrachera', unidad: 'kg', hay: 6, minimo: 8 },
      { nombre: 'Aguacate', unidad: 'kg', hay: 14, minimo: 10 },
      { nombre: 'Queso Oaxaca', unidad: 'kg', hay: 3, minimo: 5 },
      { nombre: 'Tortilla', unidad: 'kg', hay: 22, minimo: 12 },
      { nombre: 'Crema', unidad: 'L', hay: 9, minimo: 6 },
      { nombre: 'Cerveza artesanal', unidad: 'pzas', hay: 48, minimo: 36 },
      { nombre: 'Jitomate', unidad: 'kg', hay: 18, minimo: 10 },
      { nombre: 'Pechuga de pollo', unidad: 'kg', hay: 7, minimo: 8 },
    ],
  },

  problemas: [
    // ── Atención ──
    {
      id: 'servicio-lento',
      area: 'atencion',
      titulo: 'En horas pico las mesas esperan de más',
      senal: 'Se llena el salón, los meseros no se dan abasto y hay mesas que nadie ha volteado a ver.',
      frecuente: true,
      matices: [
        { id: 'solo', pregunta: '¿Sus comensales pedirían desde su propio teléfono?', si: 'Pedirían desde su teléfono', no: 'Prefieren que los atiendan' },
        { id: 'ayuda', pregunta: '¿Otro mesero le ayuda al que está saturado?', si: 'Entre ellos se ayudan', no: 'Cada quien ve por sus mesas' },
      ],
      rutas: [
        { sol: 'comandero', para: 'El mesero manda la orden desde la mesa y no camina a cocina. Ese tiempo lo usa en atender otra mesa.' },
        { sol: 'boton-apoyo', para: 'El que está saturado pide apoyo con un toque. Quien lo ayuda queda anotado, y eso cuenta a fin de mes.', pide: { ayuda: false } },
        { sol: 'mesas-con-dueno', para: 'En el mapa se ve qué mesa lleva diez minutos sola. Le avisa a su mesero antes de que el comensal se moleste.' },
        { sol: 'pedidos-qr', para: 'La mesa ordena sola en cuanto se sienta. El mesero deja de tomar órdenes y se dedica a atender.', pide: { solo: true } },
      ],
    },
    {
      id: 'cuenta-tarda',
      area: 'atencion',
      titulo: 'La cuenta tarda en llegar',
      senal: 'El comensal ya quiere irse y el mesero anda buscando a quien trae la terminal.',
      frecuente: true,
      matices: [{ id: 'terminal', pregunta: '¿La terminal la trae una sola persona?', si: 'Una persona trae la terminal', no: 'Cada mesero tiene terminal' }],
      rutas: [
        { sol: 'cuenta-con-terminal', para: 'La mesa pide la cuenta y el aviso le llega a quien trae la terminal, con la mesa y el total. El mesero no busca a nadie.', pide: { terminal: true } },
        { sol: 'comandero', para: 'El mesero cierra la cuenta desde su celular, en la mesa. No va a la caja y regresa.' },
        { sol: 'punto-de-venta', para: 'La cuenta se arma sola con cada orden. Cerrarla o dividirla toma segundos.' },
        { sol: 'llamado-mesa', para: 'Lo mínimo: un botón en la mesa para pedir la cuenta. El mesero llega ya con ella.' },
      ],
    },
    {
      id: 'mesas-sin-dueno',
      area: 'atencion',
      titulo: 'Los meseros se pelean las mesas, o nadie las atiende',
      senal: 'La mesa que pide mucho tiene tres meseros encima. La que pide poco se queda sola.',
      frecuente: true,
      matices: [{ id: 'fijas', pregunta: '¿Cada mesero tiene sus mesas fijas?', si: 'Tienen mesas fijas', no: 'Se reparten sobre la marcha' }],
      rutas: [
        { sol: 'mesas-con-dueno', para: 'Cada mesa con el nombre de quien la atiende, a la vista de todos. Al juntar mesas para un grupo conservan su nombre.' },
        { sol: 'boton-apoyo', para: 'Ayudar en una mesa ajena deja de ser un favor: queda anotado a nombre de quien ayudó.' },
        { sol: 'reconocimientos', para: 'A fin de mes se ve quién apoyó más a sus compañeros, y usted lo premia. Ayudar empieza a convenir.' },
        { sol: 'roles-horarios', para: 'Antes de abrir queda publicado qué mesas le tocan a cada quien. Nadie las reparte a gritos con el salón lleno.', pide: { fijas: false } },
      ],
    },
    {
      id: 'reservas-plantones',
      area: 'atencion',
      titulo: 'Reservan y no llegan',
      senal: 'Mesas apartadas que se quedan vacías en el mejor horario.',
      matices: [{ id: 'anticipo', pregunta: '¿Cobraría un anticipo para apartar mesa en fechas fuertes?', si: 'Cobraría anticipo', no: 'Sin anticipo' }],
      rutas: [
        { sol: 'anticipo-reserva', para: 'En fechas fuertes, apartar cuesta un anticipo que se descuenta de la cuenta. Quien aparta, llega.', pide: { anticipo: true } },
        { sol: 'recordatorios', para: 'Un mensaje un día antes para confirmar. Si cancelan, usted se entera con tiempo.' },
        { sol: 'lista-espera', para: 'Cuando alguien cancela, la mesa se le ofrece sola a quien estaba en lista.' },
        { sol: 'agenda-interna', para: 'Lo mínimo: todas las reservaciones en una vista, con la hora y cuántos son.' },
      ],
    },

    // ── Organización ──
    {
      id: 'comandas-perdidas',
      area: 'organizacion',
      titulo: 'Las comandas se pierden o llegan a otra mesa',
      senal: 'Un platillo que nunca salió, o que salió a la mesa equivocada. Hay que repetirlo y disculparse.',
      frecuente: true,
      matices: [{ id: 'papel', pregunta: '¿Hoy anotan las comandas en papel?', si: 'Comandas en papel', no: 'Ya usan algún sistema' }],
      rutas: [
        { sol: 'comandero', para: 'La orden se captura una vez, en la mesa, y llega legible. Si la mesa no es suya, el celular se lo pregunta antes de enviar.' },
        { sol: 'pantalla-cocina', para: 'Cocina y barra ven cada orden en pantalla, cada una con lo suyo y en el orden en que entró. No hay papel que se pierda.' },
        { sol: 'repetir-sin-cobrar', para: 'Cuando algo sale mal se repite con un toque y queda anotado por qué. Al cierre se sabe cuántas veces pasó.' },
        { sol: 'proceso-claro', para: 'Antes de cambiar herramientas, acordamos cómo viaja una orden de la mesa al plato. A veces con eso basta.', pide: { papel: true } },
      ],
    },
    {
      id: 'reclaman-pedido',
      area: 'organizacion',
      titulo: 'Los meseros reclaman su pedido a cocina y a barra',
      senal: 'Preguntan cada dos minutos por su orden, cuando hay cuatro mesas antes. Cocina se desordena y hay roces.',
      matices: [{ id: 'tiempos', pregunta: '¿Sus meseros saben cuánto tarda cada platillo?', si: 'Conocen los tiempos', no: 'No saben cuánto tarda cada cosa' }],
      rutas: [
        { sol: 'turno-en-cola', para: 'Al enviar la orden, el mesero ve «van 4 antes, unos 15 minutos». Se lo dice a la mesa y no va a preguntar.' },
        { sol: 'pantalla-cocina', para: 'Cada orden en su turno, con los minutos que debe tardar. La que ya se pasó se pone en rojo sola.' },
        { sol: 'aviso-listo', para: 'Cuando algo está listo, a su mesero le llega al celular. Nadie se asoma a la barra a ver si ya.' },
        { sol: 'proceso-claro', para: 'Lo primero: acordar cuánto tarda cada cosa. Una hamburguesa no sale en lo que un coctel, y todos deben saberlo.', pide: { tiempos: false } },
      ],
    },
    {
      id: 'cierre-eterno',
      area: 'organizacion',
      titulo: 'El cierre se alarga y todos salen tarde',
      senal: 'Ya cansados, se discute a quién le toca qué y se cuenta la caja a mano hasta que cuadre.',
      frecuente: true,
      matices: [{ id: 'reparto', pregunta: '¿Cada quien sabe qué le toca limpiar al cerrar?', si: 'Cada quien sabe lo suyo', no: 'Se reparte en el momento' }],
      rutas: [
        { sol: 'cierre-repartido', para: 'Las tareas de cierre ya traen nombre y rotan cada día. Cada quien palomea lo suyo y se va.', pide: { reparto: false } },
        { sol: 'corte-de-caja', para: 'El sistema dice cuánto debe haber en caja. Se cuenta una vez, y si falta algo ya se sabe por dónde empezar.' },
        { sol: 'checklist-turnos', para: 'Una lista fija para cerrar, la misma todos los días. Se ve quién hizo cada cosa y a qué hora.' },
        { sol: 'bitacora-turno', para: 'Lo que quedó pendiente se deja escrito para la mañana. Nadie se queda a explicarlo.' },
      ],
    },

    // ── Comunicación entre cocina, barra y meseros ──
    {
      id: 'ofrecen-agotado',
      area: 'comunicacion',
      titulo: 'Se ofrece algo que ya se acabó',
      senal: 'El mesero toma la orden, llega a cocina y ahí se entera de que ya no hay. Regresa a disculparse.',
      frecuente: true,
      matices: [
        { id: 'avisan', pregunta: '¿Los meseros se enteran al momento cuando algo se acaba?', si: 'Se enteran al momento', no: 'Se enteran al llegar a cocina' },
        { id: 'barra', pregunta: '¿Tienen barra con cocteles?', si: 'Hay barra con cocteles', no: 'Sin barra' },
      ],
      rutas: [
        { sol: 'agotados-en-vivo', para: 'Cocina toca «se acabó» y el platillo sale tachado en el celular de todos los meseros. Nadie lo ofrece.' },
        { sol: 'comandero', para: 'Si se acaba un destilado, se tachan solos los cocteles que lo llevan. Si cambia un adorno, el mesero recibe el aviso para decirlo.', pide: { barra: true } },
        { sol: 'menu-digital', para: 'El comensal tampoco lo ve: lo agotado se quita solo del menú que abre con el código.' },
        { sol: 'bitacora-turno', para: 'Lo mínimo: lo que se acabó queda escrito para el siguiente turno. No se descubre con la mesa enfrente.', pide: { avisan: false } },
      ],
    },

    // ── Inventarios ──
    {
      id: 'se-acaba-insumo',
      area: 'inventarios',
      titulo: 'Se acaban ingredientes sin que nadie lo vea venir',
      senal: 'A media tarde ya no hay arrachera. Nadie avisó que quedaba poca y hay que salir a comprar.',
      matices: [{ id: 'registro', pregunta: '¿Alguien anota hoy lo que hay en el almacén?', si: 'Alguien lo anota', no: 'Se compra a ojo' }],
      rutas: [
        { sol: 'inventario-alertas', para: 'Cada ingrediente tiene su mínimo. Cuando la arrachera baja de ocho kilos, a usted le llega el aviso antes del fin de semana.' },
        { sol: 'compras-sugeridas', para: 'La lista de compra se arma sola con lo que se vendió. Se pide lo justo y no se olvida nada.' },
        { sol: 'inventario-escaner', para: 'Lo que llega del proveedor y lo que sale a cocina se registra con el celular, en el momento.', pide: { registro: true } },
        { sol: 'agotados-en-vivo', para: 'Mientras llega el pedido, lo que ya no hay sale tachado para los meseros y nadie lo ofrece.' },
      ],
    },
    {
      id: 'merma-cocina',
      area: 'inventarios',
      titulo: 'Se tira producto y nadie sabe cuánto',
      senal: 'Una bebida que se cayó, un platillo que devolvieron, lo que caducó. Al final falta producto y no se sabe por qué.',
      matices: [{ id: 'perecederos', pregunta: '¿Lo que más se tira es producto fresco?', si: 'Se tira producto fresco', no: 'Se pierde al preparar' }],
      rutas: [
        { sol: 'repetir-sin-cobrar', para: 'Se cayó una bebida: un toque, el motivo, y se vuelve a preparar. Queda como merma, no como un faltante sin explicación.' },
        { sol: 'merma', para: 'Cada pérdida se anota con su motivo. A fin de mes la merma deja de ser sospecha y se vuelve un número.' },
        { sol: 'caducidades', para: 'Lo fresco entra con su fecha. Lo que está por vencer aparece primero, para usarlo antes.', pide: { perecederos: true } },
        { sol: 'costeo', para: 'Cada platillo con su receta y su porción. Si se sirve de más, se nota en lo que deja.' },
      ],
    },

    // ── Administración ──
    {
      id: 'caja-no-cuadra',
      area: 'administracion',
      titulo: 'La caja no cuadra al cerrar',
      senal: 'Falta o sobra dinero, y casi siempre es porque salió algo que nadie apuntó.',
      frecuente: true,
      matices: [{ id: 'varios', pregunta: '¿Varias personas cobran en el mismo turno?', si: 'Varias personas cobran', no: 'Una sola persona cobra' }],
      rutas: [
        { sol: 'corte-de-caja', para: 'El corte compara lo vendido con lo contado y ya trae anotada la merma del turno. El faltante no se busca a ciegas.' },
        { sol: 'comandero', para: 'Nada sale de cocina ni de barra si no está en una orden. Lo que se sirve, se cobra.' },
        { sol: 'punto-de-venta', para: 'Cada cuenta guarda quién la cerró y a qué hora. Si falta algo, se sabe por dónde empezar.', pide: { varios: true } },
        { sol: 'checklist-turnos', para: 'Lo mínimo: cerrar con pasos fijos. Contar, anotar y firmar, todos los días igual.' },
      ],
    },
    {
      id: 'propinas-a-mano',
      area: 'administracion',
      titulo: 'Las propinas se arreglan a mano cada noche',
      senal: 'Al mesero se le cobra su parte aunque la mesa no haya dejado nada, y tiene que ir a explicarlo.',
      matices: [{ id: 'fondo', pregunta: '¿Los meseros aportan parte de su propina a un fondo?', si: 'Aportan a un fondo', no: 'Cada quien se queda la suya' }],
      rutas: [
        { sol: 'propinas-al-corte', para: 'Al cobrar se anota la propina, o por qué no hubo. Esa mesa ya no se le cobra al mesero y el reparto sale solo.', pide: { fondo: true } },
        { sol: 'cuenta-con-terminal', para: 'Quien cobra con la terminal anota la propina ahí mismo. No se reconstruye de memoria en la madrugada.' },
        { sol: 'reconocimientos', para: 'Además de la propina, a fin de mes se reconoce a quien llegó puntual, ayudó más y vendió más.' },
        { sol: 'corte-de-caja', para: 'Las propinas con tarjeta se separan solas de la venta. No se mezclan con el dinero de la caja.' },
      ],
    },
    {
      id: 'no-se-cuanto-vendi',
      area: 'administracion',
      titulo: 'No sé con certeza cuánto se vendió hoy',
      senal: 'El número del día llega tarde, o hay que estar ahí para saberlo.',
      matices: [{ id: 'presente', pregunta: '¿Usted está en el restaurante todos los días?', si: 'El dueño está presente', no: 'El dueño no siempre está' }],
      rutas: [
        { sol: 'tablero-ventas', para: 'La venta del día en su teléfono, en vivo: cuánto va, a qué hora se llenó y qué se pidió más.', pide: { presente: false } },
        { sol: 'corte-de-caja', para: 'Al cerrar, el sistema dice cuánto debe haber en caja. Se cuenta y la diferencia queda a la vista.' },
        { sol: 'punto-de-venta', para: 'Cada cuenta se registra al cobrarse. El número del día ya no depende de sumar notas.' },
        { sol: 'reporte-diario', para: 'Lo mínimo: cada noche, un mensaje con la venta y lo que necesita su atención.' },
      ],
    },

    // ── Clientes ──
    {
      id: 'entre-semana-vacio',
      area: 'clientes',
      titulo: 'Entre semana se queda vacío',
      senal: 'Fines de semana llenos y de lunes a jueves las mesas solas.',
      matices: [{ id: 'contacto', pregunta: '¿Guarda el teléfono de quienes ya han venido?', si: 'Tiene sus teléfonos', no: 'No guarda contactos' }],
      rutas: [
        { sol: 'promos-segmentadas', para: 'Una invitación de martes a quienes vinieron en fin de semana. Le llega a quien ya conoce el lugar.', pide: { contacto: true } },
        { sol: 'tarjeta-lealtad', para: 'Sellos que valen doble entre semana. El comensal elige venir el día que a usted le conviene.' },
        { sol: 'reactivacion', para: 'El sistema detecta a quién hace dos meses no viene y deja lista la invitación.' },
        { sol: 'perfil-google', para: 'Lo mínimo: que quien busca dónde comer un miércoles lo encuentre con horario, fotos y menú.' },
      ],
    },

    // ── Logística ──
    {
      id: 'para-llevar-caos',
      area: 'logistica',
      titulo: 'Los pedidos para llevar se enredan',
      senal: 'Llegan por teléfono, por mensaje y por plataforma al mismo tiempo. Algunos salen tarde o incompletos.',
      matices: [{ id: 'reparto', pregunta: '¿Tienen repartidor propio?', si: 'Reparto propio', no: 'Solo para recoger o plataformas' }],
      rutas: [
        { sol: 'pedidos-mostrador', para: 'El pedido se hace en línea y llega ya ordenado, con su hora de entrega. Solo pasan a recoger.' },
        { sol: 'seguimiento-pedidos', para: 'Todos los pedidos en un tablero, vengan de donde vengan, con su etapa a la vista.' },
        { sol: 'rastreo-cliente', para: 'Quien pidió ve en qué va su pedido. Dejan de llamar a preguntar.', pide: { reparto: true } },
        { sol: 'whatsapp-pedidos', para: 'El pedido por WhatsApp sigue una guía. Llega completo desde el primer mensaje.' },
      ],
    },

    // ── Rentabilidad ──
    {
      id: 'vendo-mucho-queda-poco',
      area: 'rentabilidad',
      titulo: 'Se vende mucho y queda poco',
      senal: 'El salón se llena, pero al final del mes el dinero no se ve.',
      matices: [{ id: 'recetas', pregunta: '¿Sabe cuánto le cuesta hacer cada platillo?', si: 'Conoce sus costos', no: 'Los precios se pusieron a ojo' }],
      rutas: [
        { sol: 'costeo', para: 'El costo real de cada platillo, ingrediente por ingrediente. Se ve cuál deja y cuál solo ocupa la mesa.', pide: { recetas: false } },
        { sol: 'tablero-ventas', para: 'Qué se vende más y qué deja más, lado a lado. No siempre es lo mismo.' },
        { sol: 'merma', para: 'Parte de lo que no queda, se tira. Medirlo es el primer paso para recuperarlo.' },
        { sol: 'menu-digital', para: 'Con un menú que se cambia en un minuto, ajustar un precio deja de costar una imprenta.' },
      ],
    },
  ],
}
