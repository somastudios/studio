# Mapa del código

Lo escribe `node scripts/mapa.mjs` a partir del repo. No se edita a mano: se vuelve a generar.

## Rutas

| Ruta | Vista | Dónde se registra |
|---|---|---|
| `/crm` | `vistaHoy` | src/crm/rutas.js |
| `/crm/prospectos` | `vistaProspectos` | src/crm/rutas.js |
| `/crm/prospecto/:id/operacion` | `vistaOperacion` | src/crm/rutas.js |
| `/crm/prospecto/:id` | `vistaExpediente` | src/crm/rutas.js |
| `/crm/agenda` | `vistaAgenda` | src/crm/rutas.js |
| `/crm/web` | `vistaWeb` | src/crm/rutas.js |
| `/crm/web/:id` | `vistaExpedienteWeb` | src/crm/rutas.js |
| `/crm/cobranza` | `vistaCobranza` | src/crm/rutas.js |
| `/crm/gastos` | `vistaGastos` | src/crm/rutas.js |
| `/crm/sistemas` | `vistaSistemas` | src/crm/rutas.js |
| `/crm/ajustes` | `vistaAjustes` | src/crm/rutas.js |
| `/crm/numeros` | `vistaNumeros` | src/crm/rutas.js |
| `/entrar` | `vistaEntrar` | src/interno/rutas.js |
| `/presala` | `vistaPresala` | src/interno/rutas.js |
| `/visita/:id/cierre` | `vistaCierre` | src/interno/rutas.js |
| `/visita/:id` | `vistaVisita1` | src/interno/rutas.js |
| `/visita2/:id` | `vistaVisita2` | src/interno/rutas.js |
| `/general` | `vistaGeneral` | src/main.js |
| `/demo/:modulo/:vista` | `vistaDemoSuelta` | src/main.js |
| `/demos` | `vistaDemos` | src/main.js |
| `/iconos` | `vistaIconos` | src/main.js |
| `/creditos` | `vistaCreditos` | src/main.js |

## Código (`src/`)

### src/app · 12 archivos, 1137 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `capas.js` | 154 | Capas que se abren encima de todo: diálogos, avisos breves y la capa de las demos | capas, abrirCapa, dialogo, confirmar, aviso, leerCampos |
| `galerias.js` | 101 | Una demo suelta (la que el cliente abre en su teléfono), los créditos de sus fotos y la galería de iconos | vistaDemoSuelta, vistaCreditos, vistaIconos |
| `instala.js` | 69 | Que Soma abra aunque no haya señal y se pueda instalar como app: los datos para el teléfono y la copia que se queda guardada (pub… | preparaInstalacion |
| `mapa.js` | 70 | Dónde está cada negocio y cómo llegar | distancia, metros, tieneLugar, comoLlegar, rutaPorVarios, enOrden, yaDioPermiso, dondeEstoy, PORQUE |
| `pdf.js` | 125 | Un PDF de puro texto en hoja carta, sin librerías: lo justo para un acuerdo de una página | renglones, pdf |
| `precios.js` | 12 | La cuenta de los plazos, sin nada más: la usan el CRM, la segunda visita y la página de la propuesta | MESES, precioPlazo |
| `router.js` | 73 | Enrutador por hash | ruta, conGuardia, ir, rutaActual, consulta, iniciarRutas, recargar |
| `sesion.js` | 238 | Quién está usando el sistema | sb, sesion, iniciarSesion, entrar, crearCuenta, salir, usarSinCuenta, funcion |
| `transicion.js` | 47 | El iris de Soma, el mismo de la presentación: un círculo que crece desde el punto, con un anillo de contraste en el borde (la pro… | DURACION, BANDA, COLOR, reducido, lejos, irisA |
| `util.js` | 174 | Utilidades compartidas por la presala, las visitas y el CRM | uid, esc, ahora, dia, deDia, sumaDias, sumaMeses, diasPara, fecha, relativo, dinero, telLimpio, … (26) |
| `vista.js` | 24 | Utilidades para las vistas internas (las que no son presentación) | abrirApp, alTocar |
| `zip.js` | 50 | Un .zip sin librerías | zip |

### src · 2 archivos, 74 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `config.js` | 28 | Conexión con el proyecto de Supabase "SOMA CRM", en la organización SOMA | SUPABASE_URL, SUPABASE_KEY, FUNCIONES, PUBLICO, MONEDA, REGION, ESPACIOS_EN_OBRA, MINUTOS_VISITA |
| `main.js` | 46 | Arranque |  |

### src/content · 9 archivos, 1219 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `acuerdo.js` | 81 | Lo que dicen el acuerdo que firma el cliente y el aviso de privacidad de Soma | acuerdo, privacidad |
| `adivina.js` | 44 | De qué es un negocio, por su nombre: «Barbería Don Beto» es una barbería y «Mariscos El Farito», un restaurante | adivinaGiro |
| `base.js` | 53 | Piezas comunes del contenido: áreas, familias de nichos y vocabulario | AREAS, AREA, FAMILIAS, VOCAB, vocab, txt |
| `es.js` | 202 | Todo el texto de la presentación vive aquí | CONTACT, C |
| `para.js` | 102 | Los textos de la página del dueño (para/index.html): la que se manda por WhatsApp después de la primera visita | PARA, PROPUESTA |
| `recibo.js` | 39 | Los textos del recibo y de la página donde el cliente lo abre (recibo/index.html) | RECIBO |
| `soluciones.js` | 379 | Catálogo de soluciones | EJES, SOLUCIONES, SOL, MODULOS |
| `sonidos.js` | 12 | Cómo suena Soma | ELECCION |
| `visita.js` | 307 | Textos de la primera y la segunda visita | V1, V2, ESPACIOS |

### src/content/nichos · 23 archivos, 6120 líneas

`abarrotes.js` · `bar.js` · `barberia.js` · `cafeteria.js` · `carniceria.js` · `consultorio.js` · `dentista.js` · `escuela.js` · `eventos.js` · `farmacia.js` · `ferreteria.js` · `general.js` · `gimnasio.js` · `hotel.js` · `index.js` · `optica.js` · `papeleria.js` · `restaurante.js` · `ropa.js` · `salon.js` · `spa.js` · `taqueria.js` · `veterinaria.js`

### src/core · 11 archivos, 2091 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `boil.js` | 147 | Boil: el trazo "a mano" que hierve | semilla, P, guide, boilD, boil |
| `deck.js` | 190 | En desarrollo, el reloj de las animaciones queda a la mano para revisarlas a cámara lenta (scripts/portada.cjs) | createDeck |
| `dot.js` | 94 | El punto: un solo elemento que nunca desaparece | createDot |
| `flujo.js` | 37 | El dibujo de una solución: tres momentos unidos por un trazo que hierve | flujo, animaFlujo |
| `fx.js` | 70 |  | $, $$, pad, words, wordsDot, rise, fade, pop, draw, swap, put |
| `hud.js` | 209 | HUD e índice | createHud |
| `sonido-archivos.js` | 134 | Archivos de audio y de música hechos a mano, sin librerías: WAV de 24 bits, MIDI con una pista por voz, y un ZIP sin comprimir pa… | wav, midi, pistas, zip |
| `sonido-recetas.js` | 420 | Los sonidos de Soma, hechos con cuentas: aquí no hay ni un archivo de audio | JUEGOS, hz, MELODIAS, SONIDOS, fuerza, hace |
| `sonido.js` | 122 | El sonido de la presentación | sonido |
| `trazo-vivo.js` | 31 | El trazo vivo dentro de la app |  |
| `trazo.js` | 637 | Trazo vivo · el motor |  |

### src/crm · 52 archivos, 10367 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `acuerdo.js` | 181 | Los dos papeles de Soma: el acuerdo de una página que acepta cada cliente, armado con su propuesta, y el aviso de privacidad | reglasAcuerdo, acuerdoDe, estadoAcuerdo, dlgAcuerdo, dlgAviso, papeles |
| `agenda.js` | 117 | Agenda: los siete días de un vistazo y, abajo, cada cita con lo que toca hacer con ella | filaAgenda, vistaAgenda |
| `ajustes.js` | 309 | Ajustes: una lista corta donde cada renglón dice cómo está esa parte de Soma | clabeBien, listaAjustes, abreAjuste, vistaAjustes |
| `alistar.js` | 85 | «Antes de salir a vender»: lo que hace falta dejar listo una sola vez | saltar, instalada, pasos, tarjetaAlistar, instalar |
| `busca.js` | 107 | Buscar: desde cualquier pantalla del CRM, un negocio, una cita, un sistema o algo que hacer | abreBusca |
| `camino.js` | 62 | En qué va un negocio: cinco pasos sobre una línea y el punto azul en el que está | CORTO, camino, mueveCamino, cambiaEtapa, retoma |
| `captura.js` | 186 | Anotar un negocio en la banqueta, en diez segundos y con una mano: su nombre, su giro y, si se puede, una foto y dónde está | girosFrecuentes, parecido, anotarNegocio |
| `cobranza.js` | 262 | Las reglas de membresías y cobros, en un solo lugar | nombreModalidad, yaEsSuyo, queVaAPagar, estadoMembresia, porDecidir, requiereAtencion, debePagar, siguienteVencimiento, montoModalidad, registrarPago… |
| `conexiones.js` | 147 | Las dos conexiones del CRM: Stripe, para cobrar con tarjeta, y Claude, para que trabaje con los prospectos | dlgTarjeta, dlgClaude, dlgCodigo |
| `cuentas.js` | 165 | Cobranza: arriba lo que hay que cobrar, con el botón para cobrarlo; después, quién va al corriente | filaCuenta, filaPago, vistaCobranza, accionesCuenta, registraPago |
| `demos.js` | 194 | «Demos»: todo lo que se le puede enseñar a un negocio, con su giro y su nombre puestos | enlaceDemo, vistaDemos |
| `dialogos.js` | 511 | Los diálogos del CRM | campo, area, lista, GUARDAR, qrSvg, cerrarSesion, editarProspecto, TIPOS_CITA, editarCita, avisar, dlgHacerloSuyo, dlgPago, … (17) |
| `emblemas.js` | 191 | Emblemas: el dibujo que encabeza cada sección del CRM | emblemaFecha, emblemaOrbita, emblemaHoja, emblemaDona, emblemaPulso, emblemaEngranes, emblemaGiro, chispa, animaEmblema, ponHora |
| `escenas.js` | 25 | Las películas de «Hoy» | escena |
| `expediente.js` | 495 | El expediente de un prospecto: lo que dijo, lo que se le propuso, lo que tiene y lo que debe | vistaExpediente |
| `fila.js` | 48 | Un pendiente en pantalla: su icono, qué pasa y el botón que lo resuelve | ASPECTO, filaPendiente, filaSigue |
| `firma.js` | 352 | La escena al pie de Ajustes: suena el teléfono, Claude contesta (llama Soma), camina a la computadora, escribe el programa, lo co… | firma, montarFirma |
| `fotos.js` | 130 | Las fotos de cada negocio: su fachada, su menú, su logotipo | achica, pideFotos, guardaFoto, fotosDe, urlFoto, tarjetaFotos, ponFotos, tomarFoto, verFoto |
| `gastos.js` | 244 | «Lo que pagamos»: los dominios, el hospedaje, la base de datos y los correos | PAGINA, filaServicio, renovado, dlgDominio, dlgServicio, agregaA, deja, vistaGastos, accionesServicio |
| `hacer.js` | 59 | Lo que pasa al tocar el botón de un pendiente | conVuelta, haz |
| `hoy.js` | 220 | «Hoy»: lo primero que se abre | semana, vistaHoy |
| `iconos.js` | 43 | Los iconos de línea del CRM: todos con el mismo grosor y las mismas formas redondas, para que puestos juntos se lean como un juego | ico |
| `marco.js` | 426 | El marco del CRM: la navegación, que no se vuelve a dibujar al cambiar de sección, y el contenido, que entra con su propia coreog… | marco, enRuta |
| `mas.js` | 29 | El «+» del teléfono: lo que se hace en la calle, a dos toques | abreMas |
| `material.js` | 259 | Lo que hace falta juntar de un negocio para construir lo suyo: su logotipo, sus colores, fotos, su carta, sus datos, su dominio y… | marcaDe, logoDe, materialDe, HAZ, pedirMaterial, coloresDe, archivosDe, enlacesDe, carpeta, bajaMaterial, tarjetaMaterial |
| `mensajes.js` | 119 | Los mensajes que se le mandan al cliente, en el orden en que pasan con un negocio | MENSAJES, nombreMensaje, dlgMensajes |
| `menu.js` | 28 | Una hoja con opciones de un toque: lo que no cabe, o no conviene, tener siempre a la vista | menu, botonMas |
| `motivo.js` | 42 | Cuando un negocio no avanza, saber por qué es lo que mejora la siguiente visita | pideMotivo |
| `numeros.js` | 189 | Números: cómo va Soma | metas, vistaNumeros |
| `operacion.js` | 618 | #/crm/prospecto/:id/operacion — la operación de un negocio: sus mesas en el mapa, su equipo, su carta y sus reglas | vistaOperacion |
| `pagina.js` | 68 | «Su página»: la que se le manda al dueño después de la primera visita (para/index.html) | enlacePagina, mandada, mandarPagina |
| `peli-clientes.js` | 272 | «Los agentes»: la película de la ficha de Clientes | peliClientes |
| `peli-cobrado.js` | 224 | «Cayó el pago»: la película de la ficha de Cobrado | peliCobrado |
| `peli-cobro.js` | 242 | «Se acerca el día»: la película de la ficha de Por cobrar | peliCobro |
| `peli-puertas.js` | 372 | «De puerta en puerta»: la película de la ficha de Prospectos | peliPuertas |
| `pendientes.js` | 274 | Qué toca hoy | dejaParaManana, pendientes, siguientePaso, estoyEn, miLugar, yo, esMio |
| `pixel.js` | 273 | Pixel art animado, sin imágenes | PALETA, lienzo, punto, pon, raya, caja, linea, elipse, sombra, tramos, tinte, calca, … (25) |
| `prompt.js` | 232 | El encargo para Claude: se arma solo con lo que hay en el expediente y se pega tal cual | ENCARGOS, decisorDe, promptDe |
| `propuesta.js` | 202 | La propuesta después de escribirla: mandarla por enlace (propuesta/index.html), anotar qué contestó y, si dijo que sí, dejar anda… | enlacePropuesta, propuestaDe, modulosDe, editarPropuesta, faltaEnPropuesta, mandarPropuesta, dlgRespuesta, activa, dlgQueda, estadoPropuesta |
| `prospectos.js` | 112 | Prospectos: todos los negocios, primero los que necesitan algo | vistaProspectos |
| `recibo.js` | 111 | El recibo de un pago | enlaceRecibo, datosRecibo, faltaRecibo, botonRecibo, dlgRecibo |
| `reparto.js` | 668 | El reparto y la utilería que comparten las películas de «Hoy» | W, H, FPS, PASOS, DALI, ALEX, DON, DO, AGENTE, AGENTE_2, busto, nuca, … (27) |
| `respaldo.js` | 94 | Una copia de todo, en un archivo que se queda en el dispositivo | ultimoRespaldo, hoja, hojas, copiaCompleta, dlgRespaldo |
| `ruta.js` | 72 | Salir a visitar: los negocios que faltan, del más cercano al más lejano, y la ruta completa en Google Maps | ubicame, dlgRuta |
| `rutas.js` | 28 |  | registrarCrm |
| `servicios.js` | 113 | Lo que Soma paga para que los sistemas de sus clientes sigan abiertos: dominios, hospedaje, base de datos y correos | TIPOS, tipoDe, CADA, cadaCuanto, DOMINIOS, CORREO, limpiaDominio, esDominio, precioDominio, sugiereDominio, dolar, enPesos, … (23) |
| `sistemas.js` | 78 | Sistemas: lo que ya se entregó | senal, filaSistema, accionesSistema, vistaSistemas |
| `tareas.js` | 74 | Lo que alguien tiene que hacer: los pendientes que se anotan a mano y la lista de entrega, que sale sola al vender un sistema (se… | lineaEntrega, creaEntrega, porHacer, tareasDe, cambiaTarea, nombreDe, filaTarea, dlgTarea |
| `timbre.js` | 46 | Que este teléfono suene cuando alguien escribe en la web, aunque el CRM esté cerrado | comoSuena, prendeTimbre, apagaTimbre |
| `vinetas.js` | 558 | Viñetas: la animación que encabeza cada sección del CRM | vineta, animaVinetas |
| `vistas.js` | 57 | Las pantallas del CRM, menos el expediente y los ajustes (que tienen su propio archivo) | cab |
| `web.js` | 354 | «Web»: lo que llega por la página pública (web/index.html) y lo que se ve en ella | VA, deLaWeb, sinAbrir, vistaWeb, pasaAProspectos, vistaExpedienteWeb |

### src/data · 3 archivos, 1003 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `archivos.js` | 151 | Archivos (grabaciones y comprobantes) | archivos |
| `esquema.js` | 201 | El mapa de datos | ESQUEMA, TABLAS, SIN_TEXTO, ETAPAS, EN_PROCESO, ORIGENES, MOTIVOS, TIPOS_FOTO, MODALIDADES, METODOS, AJUSTES_BASE |
| `store.js` | 651 | Almacén local primero | store |

### src/deck · 2 archivos, 216 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `general.js` | 23 | La presentación general: las diez escenas originales, para cuando no hubo tiempo de preparar una visita o se quiere contar qué es… | vistaGeneral |
| `montar.js` | 193 | Monta una presentación con la lista de escenas que se le pase y devuelve cómo desmontarla | montarDeck |

### src/demos · 8 archivos, 1123 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `arte.js` | 18 | La foto de un producto, o el dibujo que va en su lugar mientras no la hay | arte |
| `fotos.js` | 148 | Fotos de muestra para las demos que ve el cliente del negocio (menú, tienda, catálogo, pedido desde la mesa, página y ficha de Go… | clavesDe, fotoDe, fotosPara, fotoLugar, img, CREDITOS, hayFotos |
| `host.js` | 298 | Anfitrión de demos: dibuja el dispositivo (teléfono, tableta o escritorio), escala la pantalla para que quepa y monta el módulo | DISPOSITIVOS, medidaDe, aparatoDe, preparaDemo, montarDemo, tituloDemo, llevaFotos, abrirDemo |
| `index.js` | 12 | Registro de módulos de demo | MODS, hayDemo |
| `kit.js` | 121 | Herramientas compartidas por todas las demos | esc, dinero, toca, toast, hoja, iniciales, hora, haceMin, enMin, relojes, cuenta, tono, … (13) |
| `muestra.js` | 56 | Datos de muestra para las demos | muestra |
| `piso-vistas.js` | 349 | Cuatro pantallas de piso que viven dentro de otros módulos (comandero, caja y tareas) | cuenta, propinas, cierre, reconocimientos |
| `piso.js` | 121 | Datos de muestra para las demos de piso (cocina, salón, cuentas, propinas, cierre) | mesaDe, meseros, deEstacion, ordenesDeMuestra, insumosDe, salonDeMuestra, cuentasDeMuestra |

### src/demos/escenas · 7 archivos, 1961 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `cocina.js` | 190 | La cocina: se toma la orden en la mesa, sale impresa del otro lado y la campana avisa de regreso |  |
| `escena.js` | 81 | Lo que comparten todas las escenas: el set atrás, un aparato o un tablero adelante y una sola frase que dice qué tocar o qué acab… | quieto, tablado, telefono, vibra |
| `index.js` | 37 | Qué pantalla abre con una escena en 3D | escenaDe |
| `monedas.js` | 542 | El dinero, en pilas |  |
| `pizarron.js` | 142 | Lo que se acabó: el pizarrón con su carta y tres frascos con lo que se puede acabar |  |
| `salon.js` | 276 | El salón de noche, en maqueta |  |
| `set.js` | 693 | Un set en 3D: la foto que renderizó Blender, los pedazos que cambian (cuadro por cuadro) y lo que se escribe encima en vivo | haySet, preparaSet, todoLo3D, montarSet |

### src/demos/mod · 21 archivos, 7603 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `agenda.js` | 915 | Agenda |  |
| `caja.js` | 412 | Caja y cobro | SALIDA, CORTE |
| `catalogo.js` | 777 | Catálogo y venta en línea |  |
| `cocina.js` | 394 | Preparación |  |
| `comandero.js` | 686 | Demo: comandero |  |
| `costos.js` | 78 | Costo real y margen | costosDe |
| `cotizador.js` | 73 | Cotizador |  |
| `entregas.js` | 132 | Entregas |  |
| `expediente.js` | 114 | Expedientes |  |
| `fila.js` | 101 | Filas y turnos |  |
| `inventario.js` | 946 | Demo de inventario |  |
| `lealtad.js` | 145 | Un código QR de verdad, para que la tarjeta se vea como se verá |  |
| `mensualidades.js` | 130 | Mensualidades |  |
| `ordenes.js` | 69 | Órdenes de servicio |  |
| `pedidos.js` | 238 | Demo ejemplar: pedidos |  |
| `presencia.js` | 151 | Presencia |  |
| `salon.js` | 330 | El salón |  |
| `seguimiento.js` | 105 | Clientes y seguimiento |  |
| `tablero.js` | 747 | Demo: tablero | sieteDias |
| `tareas.js` | 228 | Organización del equipo |  |
| `whatsapp.js` | 832 | Demo: mensajería |  |

### src/icons · 3 archivos, 498 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `icons.js` | 85 | Iconografía propia | icon, scopeGlyph, ringBtn |
| `proceso.js` | 373 | Iconos de proceso | PROCESO |
| `render.js` | 40 | Dos familias de iconos, las dos con el mismo trazo que hierve: · Proceso — retícula de 24 | NICHO_ICO, icoProceso, icoNicho, hayIconoNicho, hayIconoProceso |

### src/icons/nichos · 8 archivos, 765 líneas

`_crm.js` · `_ejemplo.js` · `comida.js` · `cuidado.js` · `estancia.js` · `salud.js` · `servicios.js` · `tiendas.js`

### src/interno · 6 archivos, 798 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `antes.js` | 13 | Lo que conviene llevar en la cabeza al cruzar la puerta: cómo empezar la plática y en qué fijarse, según el giro | antesDeEntrar |
| `cierre.js` | 168 | Al salir del negocio: un minuto para anotar cómo fue, mientras está fresco | ANIMOS, RESULTADOS, vistaCierre |
| `entrar.js` | 153 | Acceso del equipo | vistaEntrar |
| `fachada.js` | 164 | La fachada del negocio al que van, antes de tocar la puerta: es la misma calle que verá el dueño en la presentación | deNoche, cajaFachada, montaFachada |
| `presala.js` | 280 | «Nueva visita»: lo que se prepara en la banqueta, antes de tocar la puerta | vistaPresala |
| `rutas.js` | 20 | Rutas internas: lo que usa el equipo | registrarInterno |

### src/operacion · 4 archivos, 800 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `logica.js` | 315 | Las reglas de la operación, sin pantalla, para poder probarlas (scripts/operacion.mjs) | estadoCarta, afectados, trabajo, cola, turno, diceFalta, diceTurno, grupoDe, nombreGrupo, juntar, separar, duenoDe, … (18) |
| `mapa.js` | 158 | El mapa de mesas | colorDe, mapa |
| `palabras.js` | 27 | Cómo se le dice a cada cosa según el giro: un restaurante tiene mesas, meseros y carta; una barbería, lugares, quien atiende y se… | palabras, puestos, conPropina |
| `plantilla.js` | 300 | La plantilla de operación de un negocio: sus mesas, su equipo, su carta y sus reglas | ROLES, FORMAS, norm, estacionDe, minutosDe, llenarMesas, leerCarta, delFondo, plantilla, operacionDe, paraGuardar, conRol, … (13) |

### src/para · 6 archivos, 817 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `enlace.js` | 105 | El enlace de la página del dueño (para/index.html) | escribe, lee, clave, arma, desarma |
| `escenario.js` | 335 | El escenario de la página del dueño: lo que pasa arriba (o a un lado) mientras el texto avanza | montaEscenario |
| `hoja.js` | 178 | La hoja: el motor de las páginas que el dueño abre con un enlace, la de después de la visita (src/para/main.js) y su propuesta (s… | raiz, dot, reduced, $, paso, titulo, parrafo, junto, pon, prueba, comparte |
| `locales.js` | 32 | El local de cada giro, cargado solo cuando su dueño abre la página | CARGA |
| `main.js` | 123 | La página del dueño: la que se le manda por WhatsApp después de la visita |  |
| `servidor.js` | 44 | Lo que el cliente abre con su enlace y sí vive en el servidor: su recibo y su propuesta | pide, esId, deAqui |

### src/propuesta · 1 archivos, 193 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `main.js` | 193 | La propuesta por enlace: propuesta/#<id> |  |

### src/recibo · 2 archivos, 482 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `main.js` | 210 | La página del recibo: el enlace que le llega al cliente cuando paga, y a donde regresa al pagar con tarjeta |  |
| `papel.js` | 272 | El recibo, dibujado | ANCHO, folio, renglones, mide, sitioSello, sello, lienzoSello, pinta, letrasListas, lienzo, imagen, nombreArchivo |

### src/scenes · 10 archivos, 942 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `00-portada.js` | 35 | El logo, vivo: el anillo se traza alrededor del punto |  |
| `01-premisa.js` | 51 | Solo el punto, sin anillo: primero el problema, la solución viene después | premisaDe |
| `02-donde.js` | 125 | Ocho áreas alrededor del anillo |  |
| `03-causa.js` | 142 | Un síntoma, cinco causas |  |
| `04-metodo.js` | 126 | Cinco estaciones sobre una línea |  |
| `05-rutas.js` | 141 | La misma lógica condicional del motor de soluciones, a la vista: la respuesta a cada pregunta habilita o descarta la siguiente, y… |  |
| `06-construimos.js` | 73 | Un menú: diez capacidades y el punto como cursor |  |
| `07-principios.js` | 87 | Un dial |  |
| `08-alcances.js` | 115 | El alcance es cuántos anillos se construyen alrededor del punto: uno, dos o tres |  |
| `09-siguiente.js` | 47 | Cierre: el punto vuelve a su anillo |  |

### src/visita1 · 45 archivos, 17483 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `apertura.js` | 204 | Las tres primeras escenas de la visita: la portada con el nombre del negocio, el acuerdo (por qué no hay que ponerse en guardia)… | acuerdo, suele |
| `azotea.js` | 731 | «La azotea»: el dibujo de «El siguiente paso» | POSTE, SOGA, pinza, techoDe, montaAzotea |
| `base.js` | 73 | Base de las escenas dinámicas | escena, titular, tx, linea |
| `calle-gente.js` | 45 | La gente de la calle: los de Soma con su ropa de siempre y cómo se les mueven los brazos | losDeSoma, deSoma, brazosDe, brazoA, suelto, habla, mirada, taza, humea |
| `calle.js` | 268 | La calle de su negocio: la fachada con su rótulo, los vecinos, el cerro, el cielo y la cámara | VANO, MURO, TECHO, quienAyuda, deMandil, capa, recorte, porLaPuerta, cieloDe, nubeDe, capas, creaCalle |
| `cierre.js` | 337 | La segunda mitad de la visita: lo que no se dijo, hasta dónde quiere llegar, el expediente a la vista y la despedida | ronda, alcance, expediente, quienesVan, despedida |
| `cita.js` | 286 | «El siguiente paso»: apartar la demostración, una pregunta a la vez | citaDe, agenda |
| `cortina.js` | 484 | «La cortina»: la despedida | DURA, aLas, letreroDe, montaCortina |
| `cortos-giro.js` | 326 | Los cortos del aro de la portada: uno por familia de giro | cocinero, tendera, barbero, doctora, recepcionista, dueno, FAMILIAS_CON_CORTO, hayCorto, cortoGiro |
| `diagnostico.js` | 480 | El diagnóstico, una cosa a la vez | diagnostico |
| `espacios.js` | 54 | Espacios: escenas que ya tienen su lugar en la presentación pero todavía no su contenido | conEspacios |
| `estado.js` | 160 | El estado de una visita en curso | crearEstado |
| `expres.js` | 327 | La visita corta | juntos, trato, cartas |
| `grabadora.js` | 112 | Graba el audio de la visita | grabadora, rescatarGrabacion |
| `hilo.js` | 169 | El hilo que viaja con la visita | montarHilo |
| `index.js` | 102 | La primera visita, de principio a fin, en diez minutos | vistaVisita1 |
| `intro.js` | 774 | La intro de Soma: «Cuesta arriba» | SUENA, DURA, montaIntro |
| `llegada.js` | 308 | «La llegada»: el dibujo de «Hoy no vendemos nada» | DURA, montaLlegada |
| `local-bar-resuelto.js` | 448 | Las escenas del bar, ya resueltas | RESUELTAS |
| `local-bar.js` | 839 | El bar por dentro | botella, ponBotella, coctelera, tapon, sombrillita, copon, disco, bandeja, gorrito, globo, espanta, sopla, … (23) |
| `local-cafeteria-resuelto.js` | 357 | La cafetería, ya resuelta | RESUELTAS |
| `local-cafeteria.js` | 770 | La cafetería por dentro | taza, paraLlevar, copo, carton, ponCarton, pato, estrella, maceta, CUARTOS, jarra, TAZAS, PIVOTE, … (25) |
| `local-comida.js` | 758 | El restaurante por dentro: cuatro cuartos en corte, como una casa de muñecas, y siete escenas, una por cada problema frecuente de… | CUARTOS, ESCENAS, DIA, CABEZAS, DOBLE, fachada |
| `local-comunes.js` | 287 | Las escenas que le pasan igual a varios giros: la fila que no avanza y la caja que no cuadra | FORMADOS, ATIENDE, haceFila, sinFila, noCuadra, cuadra |
| `local-gente.js` | 125 | La gente de los locales que no es del restaurante (esa está en local-piezas.js) | lentes, mandil, dali, alex, cantinero, chinos, galan, jefa, barista, coletas, godin, audifonos, … (15) |
| `local-giros.js` | 49 | Los locales de «Por dentro», uno por giro |  |
| `local-negocio-cosas.js` | 312 | Lo que hace distinto a cada giro que comparte escenas (local-negocio.js): quién atiende, qué vende, en qué se sienta su cliente,… | en, cosa, SILLA, ASIENTO, ponReloj, ponLuna, ponAnaquel, ANAQUEL, cuartos, fachadaDe |
| `local-negocio-gente.js` | 132 | Quién atiende en cada uno de los 18 giros que comparten escenas | huella, cruz, QUIEN |
| `local-negocio-giros.js` | 100 | Los 18 giros que comparten escenas | arma |
| `local-negocio-mas.js` | 1259 | Más de lo que le pasa a un negocio (la primera mitad está en `local-negocio.js`, con el mismo contrato): se cuela quien no pagó,… | cuela, entregas, quedapoco, sobra, falta, cotiza, busca, selleva |
| `local-negocio-utiles.js` | 151 | Las piezas chicas que usan las escenas de `local-negocio.js`, y cómo se viste cada giro: quién atiende, quién se sienta y quién l… | viste, arco, si, globo, letra, hoja, arana, ponArana, telarana, mosca, ponMosca, rodadora, … (24) |
| `local-negocio.js` | 1169 | Lo que le pasa a un negocio, sea del giro que sea: no contesta a tiempo, el que cotizó no vuelve, el de la cita no llega, se acab… | mensajes, novuelven, planton, fiado, seacabo, vacio, aviso, papeles, todoyo, doble |
| `local-piezas.js` | 498 | Las piezas con las que se arma un local por dentro (local.js): la gente, de pie o sentada, sus brazos y sus manos, y las cosas qu… | sala, CALMA, SORPRESA, recuerdaPoses, act, lim, pelo, fino, BIGOTE, clienta, calvo, joven, … (83) |
| `local-registro.js` | 4 | Aquí quedan apuntados los locales de «Por dentro», uno por giro | LOCALES |
| `local-resuelto.js` | 343 | Las mismas escenas de `local-comida.js`, ya resueltas | RESUELTAS |
| `local-taqueria-resuelto.js` | 408 | La taquería, ya resuelta | RESUELTAS |
| `local-taqueria.js` | 940 | La taquería por dentro | olor, ponOlor, VEN, silueta, TROMPO, rebanada, pina, cuchillo, espatula, telefono, captura, platito, … (34) |
| `local.js` | 666 | «Por dentro»: el negocio de quien nos recibe, en corte, como una casa de muñecas | anchoRotulo, letrero, montaLocal |
| `portada.js` | 526 | La portada de una visita | portada |
| `pueblo.js` | 107 | El pueblo de noche: donde empieza la presentación (intro.js) y donde termina (cortina.js) | dado, P_CALLE, P_CERRO, P_PIEDRA, P_FRENTE, cuadra, picado, cerro, empedrado, maguey |
| `reparto-trazo.js` | 149 | El reparto de trazo vivo: la persona de medio cuerpo que sale en los cortos y la función que la pone a actuar | CODO, muneca, CUERPO, bocaPts, persona, actua, gente, mezclaPose |
| `repaso.js` | 97 | El repaso: de un lado lo que contó, un renglón por cosa, y del otro su local completo, vivo | montaRepaso |
| `sugerencias.js` | 76 | Qué preguntar en «Antes de cerrar» | MIN_APRENDER, MIN_CIFRA, historial, ordenar, sugerir, ordenCartas |
| `trazos-escenas.js` | 1182 | Los dibujos de trazo vivo de las demás escenas de la visita | sueleVivo, premisaVivo, metodoVivo, alcanceVivo, rondaVivo, urgeVivo |
| `trazos.js` | 491 | El dibujo grande de «Antes de empezar» | parpadea, DUENO, acuerdoVivo |

### src/visita2 · 5 archivos, 2155 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `decision.js` | 449 | «Su decisión»: de noche, afuera de su negocio | ENTRA, montaDecision |
| `index.js` | 372 | La segunda visita: recordar lo que dijo, dejarle probar su sistema y, ahora sí, hablar de precio | vistaVisita2 |
| `pago.js` | 419 | «Formas de pago»: el dueño y los de Soma en una mesa, afuera de su negocio | ENTRA, montaPago |
| `precio.js` | 515 | «Cómo se paga»: de día, en la azotea de su negocio | ENTRA, montaPrecio |
| `sistema.js` | 400 | «Su sistema»: una pieza a la vez, en su propio local y de noche | sistema |

### src/web · 29 archivos, 5495 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `anota.js` | 60 | Al decir «Me pasa», esa queja se imprime: sale en papel amarillo encima de donde se lee, a jalones, se corta y cae hacia el ticke… | papelito, aJalones, imprime |
| `avance.js` | 49 | Cuánto falta del diagnóstico: el mismo cable del cerebro, que se va enrollando con cada respuesta hasta cerrar el aro de Soma | creaAvance |
| `boton.js` | 97 | Los botones: porcelana de Blender (herramientas/anillo/boton.py) con un riel donde rueda una canica de luz | viste |
| `cinetica.js` | 49 | Letras que se estiran: Archivo en seis versiones (angosta, normal y ancha, por delgada y gorda), con los mismos puntos en el mism… | AMARILLO, AIRE, mezclas, media, mide, traza, traeLetras |
| `cortos.js` | 115 | Lo que pasa en cada lugar, en video: primero cómo es hoy y luego cómo queda (herramientas/3d/lugares.py y libreta.py) | creaCorto |
| `diagnostico.js` | 453 | El diagnóstico desde la página, como en la visita en persona: se dice qué pasa, se escoge lo que pesa más, una o dos preguntas pa… | abreDiagnostico |
| `escena.js` | 420 | El cielo de la página: un solo lienzo de principio a fin, con el planeta, su anillo de pantallas y la cámara que va de una a otra | entre, mezcla, suave, frena, VUELTA, N, entrePosturas, LOGO, TIEMPOS, AZUL_LUZ, creaEscena |
| `escribe.js` | 94 | Lo escrito a mano | aMano |
| `expediente.js` | 88 | El expediente de quien visita | nuevo, anotadas, acomoda, anota, titulos, deOtro, seLlama, digitos, dejaWhatsApp |
| `fila.js` | 40 | Subir una foto a la tarjeta de video ocupa a la página unos milisegundos | turno, semueve, atiende, quePasen, archivo, abreFoto, adelanta |
| `foco.js` | 36 | Cómo prende y cómo se apaga una luz de verdad | foco, prende, titubea, amago, funde, brasa |
| `guion.js` | 263 | A dónde va la cámara conforme se baja | AZUL, AMARILLO, hex, creaGuion |
| `index.js` | 1643 | La web de Soma, de la pantalla que carga al WhatsApp |  |
| `logo.js` | 8 | Sale de herramientas/anillo/logo.py | CAJA, TRAZO, logo, MAPA |
| `minis.js` | 57 | La miniatura borrosa de cada foto (herramientas/3d/minis.py) | mini |
| `movimiento.js` | 32 | ¿La página se mueve o va quieta? Va quieta si el aparato pide menos movimiento (en muchos Android el ahorro de batería lo prende… | MUEVE, CALMA, QUIETA, echaAAndar, detente |
| `perspectiva.js` | 17 | Pone algo plano de la página (un texto, una hoja) en un plano que se ve en perspectiva | homografia, cae, enCss |
| `privacidad.js` | 20 | El aviso de privacidad de la web | aviso |
| `propuesta.js` | 58 | Lo que contesta el diagnóstico: con qué se quita cada cosa que le pasa | yaHay, propuesta, receta |
| `quieta.js` | 91 | Acomoda la página cuando no hay 3D: pone las fotos del planeta y de las pantallas donde irían vivas | quieta |
| `renglones.js` | 61 | Letras que llenan el papel: cada texto se parte en los renglones que lo hagan verse más grande, y cada letra toma el ancho que ha… | M, acomoda, pinta |
| `resultado.js` | 232 | El resultado del diagnóstico | REGRESA, dos, creaResultado |
| `rueda.js` | 125 | Cómo se mueve la página | resorte, creaRueda |
| `servidor.js` | 118 | Lo que la web le pregunta y le manda al servidor | FUERA, mio, guardaMio, manda, aparta, pendiente, ver, cuenta, panel, traePanel |
| `textos.js` | 167 | Todo lo que dice la web de Soma | CONTACTO, T, MENSAJE, MURO, CUANTOS, DE_CERCA, TRABAJOS, pon, wa |
| `ticket.js` | 534 | El ticket: empieza siendo un muro amarillo de letras que se estiran, la cámara se aleja y resulta que es papel saliendo de una im… | creaTicket |
| `tira.js` | 195 | La tira del diagnóstico: cada cosa que se contesta se imprime en el ticket, en letras que llenan el ancho del papel | creaTira |
| `ventana.js` | 73 | Lo que se abre encima de la página: un sistema funcionando, la pared con todos y el aviso de privacidad | demo, ventana, barra, seguro, abreSistema, abrePared, abrePrivacidad |
| `vivas.js` | 300 | Las pantallas que trabajan: conforme se baja, en cada una pasa lo que el sistema hace | creaViva, BARRA, pintaBarra, pintaSuya |

### src/web/letra · 1 archivos, 5 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `mano.js` | 5 | Sale de herramientas/anillo/mano.py: por dónde pasa la pluma en cada letra, en milésimas de em | GRUESO, LETRAS |

### src/web/motor · 14 archivos, 1793 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `cable.js` | 147 | El cable (herramientas/3d/cerebro.py): enredado es un cerebro; ordenado es el aro de Soma | creaCable |
| `camara.js` | 34 | La cámara, con las mismas cuentas que en Blender (herramientas/anillo/escena.py): el planeta está en el centro del mundo y mide 1… | resta, suma, punto, cruz, norma, camara, proyecta |
| `capa.js` | 101 | Lo caro del cielo es el planeta con su aire y su polvo, y casi no cambia de un cuadro a otro | aEscala, corrido, creaCapa |
| `celulares.js` | 333 | Los celulares del anillo: doce modelos de los que trae la gente, con sus medidas en milímetros | celular, creaCelulares |
| `formas.js` | 24 | Las medidas de los celulares del anillo, en milímetros | MM, M, forma |
| `foto.js` | 236 | Un lugar de Blender (herramientas/3d/lugares.py) visto por la cámara de la página: la foto, el sistema funcionando en la pantalla… | creaFoto, enfoca, cuantosPasos, inversa |
| `gl.js` | 70 | Lo mínimo para pintar con la tarjeta de video: programas, texturas y un cuadro que llena la pantalla | contexto, programa, textura, pide, abre, abreBlob, PANTALLA, llena |
| `letras.js` | 79 | La S, la M y la A del logo: metal de verdad, con su grueso y su bisel, flotando en el mismo plano que el anillo | escala, CENTRO, creaLetras |
| `metal.js` | 42 | La plata del logo, igual para las letras y para el aro: cepillada, con una luz que la recorre | METAL, luces |
| `placas.js` | 258 | Los bloques de acrílico con una pantalla adentro | TAM, ANILLO, deFrente, creaPlacas |
| `planeta.js` | 219 | El planeta y el polvo de su anillo | PISO, creaPlaneta |
| `revela.js` | 123 | El revelado: lo que se pinta va en luz de verdad (sin tope) y aquí se vuelve imagen, con el resplandor de un lente, la curva de u… | creaRevelado |
| `sombra.js` | 25 | La sombra suave que deja un celular en la pared cuando está en el estudio | creaSombra |
| `vitrina.js` | 102 | La vitrina de los trabajos (herramientas/3d/vitrina.py): una repisa con un hueco por trabajo | creaVitrina |

## Estilos (`src/styles/`)

Los prefijos dicen en qué hoja vive una clase: `.s0-…` es la portada, `.vk-…` las cartas, etcétera.

| Hoja | Líneas | Qué es | Prefijos de clase más usados |
|---|---|---|---|
| `app.css` | 1107 | La parte interna: presala, CRM, galerías | `a-` `demo-` `an-` `dlg-` `ico-` `gal-` `aviso-` |
| `crm-piezas.css` | 3017 | Las piezas del CRM para el trabajo de todos los días: la lista de «Para hoy», los pendientes, | `pend-` `crm-` `a-` `num-` `hoy-` `dem-` `exp-` `web-` `camino-` `es-` `msj-` `c-` `pros-` `con-` |
| `crm-volumen.css` | 620 | El resto del CRM, con el mismo lenguaje que «Hoy»: las cosas se levantan del papel | `vn-` `a-` `crm-` |
| `crm.css` | 1372 | El CRM | `crm-` `a-` `emb-` `es-` |
| `demo-escenas.css` | 1709 | Las escenas en 3D de las demos | `es-` `mo-` `ck-` `sl-` `pz-` `dv-` |
| `demo-piso.css` | 176 | Las demos de piso (cocina, salón, cuentas, propinas, cierre) | `pi-` `dk-` |
| `demo-soma.css` | 787 | UI Soma en las demos · una sola hoja para las 52 pantallas | `dk-` |
| `demo.css` | 1470 | Demos: el dispositivo y el kit de interfaz | `dk-` `dv-` `iv-` `cd-` `ct-` `es-` `capa-` |
| `hoy.css` | 639 | «Hoy»: la pantalla que se ve primero | `hoy-` `ficha-` `sd-` `rj-` `crm-` `a-` `emb-` |
| `interno.css` | 929 | Acceso, presala y cierre de visita | `ps-` `en-` `a-` `c-` |
| `main.css` | 703 |  | `hud-` `menu-` `rbtn-` `is-` `t-` |
| `operacion.css` | 877 | La operación de un negocio: el mapa de mesas (src/operacion/mapa.js) y el configurador del | `op-` `mp-` `a-` `es-` |
| `scenes.css` | 2293 | Composición de cada escena | `s0-` `s4-` `s5-` `s3-` `s2-` `s8-` `s9-` `s6-` `s7-` `s0i-` `s1-` `t-` `is-` `s0p-` |
| `visita.css` | 4276 | Escenas de las visitas | `vd-` `ve-` `vk-` `wg-` `vl-` `vs-` `s0-` `ws-` `cl-` `va-` `hud-` `vg-` `de-` `lo-` |

## Guiones (`scripts/`)

| Guion | Qué hace | |
|---|---|---|
| `acuerdo.cjs` | Fotografía «Antes de empezar»: la escena completa en cada compromiso y el dibujo grande en varios instantes, incluidas las transf… | suelto |
| `ancho.cjs` | node scripts/ancho.cjs <puerto> [anchos separados por coma] Busca desplazamiento lateral en el CRM de la manera que lo sufre un t… | suelto |
| `cajon.mjs` | De la página pública al CRM y de regreso, con un Postgres de verdad (scripts/lib/nube.mjs) | de planta |
| `cambio.cjs` | Cambio: qué pantallas se ven distinto ahora que en el último commit | de planta |
| `celulares.cjs` | De cerca, toda mano que sostiene un celular: en los problemas y en los resueltos de «Por dentro», en los 22 giros | suelto |
| `compilada.cjs` | ¿La página ya compilada se ve igual que la de desarrollo? Las demás pruebas abren la de desarrollo, y al compilar los estilos cam… | de planta |
| `configurador.cjs` | Prueba el configurador de operación del CRM de punta a punta, en un navegador: llena mesas, arrastra una, la renombra, agrega equ… | de planta |
| `cortina.cjs` | node scripts/cortina.cjs <puerto> <carpeta> [ancho] [alto] Fotos de la cortina entre secciones: de Hoy a Prospectos, cada 70 ms | suelto |
| `cortos.cjs` | Fotografía los cortos de portada de todas las familias en varios instantes | suelto |
| `crm-flujo.cjs` | Recorre el CRM a clics, como lo usarían Dalí y Alex, y revisa que cada cosa quede guardada | de planta |
| `crm.cjs` | Llena el CRM con datos de ejemplo (solo en el navegador de prueba) y captura cada pantalla | suelto |
| `demos.cjs` | Fotografía todas las demos en varios giros y arma una hoja por giro, para revisar de un vistazo si cada pantalla habla el idioma… | suelto |
| `desborde.cjs` | Revisa que nada se desborde a lo ancho en celular y captura cada pantalla interna | suelto |
| `entrega.mjs` | La entrega en un solo comando: revisa, compila, guarda y sube | de planta |
| `escena.cjs` | Fotografía el dibujo de trazo vivo de una escena de la primera visita, en varios instantes | suelto |
| `escenas.cjs` | Las escenas de «Por dentro», en tiras: un renglón por escena, de izquierda a derecha en el tiempo | suelto |
| `foto.cjs` | Toma una captura de una ruta de la app y reporta errores de consola | suelto |
| `fotos.mjs` | Prueba a qué producto le toca qué foto (src/demos/fotos.js), sin abrir el navegador | de planta |
| `fps.cjs` | FPS: qué tan fluida corre una pantalla con el procesador frenado, como si fuera una tableta modesta | suelto |
| `funciones.mjs` | Las siete funciones del servidor, las de verdad, contra un Postgres de verdad y un Stripe de mentira | de planta |
| `hoja.cjs` | La hoja general: recorre una visita lámina por lámina y paso por paso en varios tamaños de pantalla, mide si algo se sale y arma… | de planta |
| `hoy.cjs` | node scripts/hoy.cjs <puerto> <carpeta> [ancho] [alto] [hora 0-23] Fotos de «Hoy» para revisar el sello del día y las fichas: la… | suelto |
| `humo.cjs` | Prueba de humo: abre todas las demos y arranca una visita en cada giro, buscando errores | de planta |
| `iconos-app.cjs` | Los iconos con los que Soma se instala en el teléfono: node scripts/iconos-app.cjs El «lleno» llega hasta la orilla con el aro má… | suelto |
| `importa.mjs` | Deja al día los `import`: agrega lo que se usa y falta, quita lo que ya no se usa y avisa de los nombres que nadie declara | de planta |
| `intro.cjs` | La intro de la portada («Cuesta arriba»), cuadro por cuadro | de planta |
| `lib/grupos.cjs` | Qué toca revisar según qué archivos cambiaron | biblioteca |
| `lib/mezcla.mjs` | De la bitácora de la app (qué sonido tocó y en qué segundo) a una pista de audio | biblioteca |
| `lib/nube.mjs` | Una nube de mentira con un Postgres de verdad (PGlite, corre dentro de Node): las migraciones del repo, sus permisos y sus reglas | biblioteca |
| `lib/png.cjs` | Leer una foto PNG y comparar dos, sin librerías | biblioteca |
| `lib/soma.cjs` | Lo que comparten los guiones de navegador de Soma: una página lista para probar, un reloj que se adelanta a mano, estados sembrad… | biblioteca |
| `listo.mjs` | ¿Está listo para subirse? Corre las comprobaciones que tocan, varias a la vez, y dice en una pantalla qué pasó y cuánto tardó cad… | de planta |
| `local.cjs` | «Por dentro» (src/visita1/local.js) cuadro por cuadro: una tira por escena, y la entrada | de planta |
| `locales.cjs` | Los locales de «Por dentro», todos de corrido y sin tomar fotos: monta cada giro, pasa por cada escena (con el problema y ya resu… | de planta |
| `manos.cjs` | De cerca: el final de cada escena resuelta, recortado alrededor del aparato que enseñan | suelto |
| `mapa.mjs` | El mapa del código: un solo archivo que dice qué hay y dónde, para no andar buscando | de planta |
| `ojo.cjs` | El ojo: ver cualquier pantalla de Soma en segundos, en varios tamaños, sin recorrer la app | de planta |
| `operacion.mjs` | Prueba las reglas de la operación (src/operacion/): la plantilla por giro, los agotados en cascada, el turno en la cola, juntar m… | de planta |
| `pagina.cjs` | La página pública (web/index.html), como la usa la gente, en laptop y en teléfono: carga, entra, prueba un sistema del anillo, ap… | de planta |
| `para.cjs` | La página del dueño, de punta a punta: la abre como la abriría él y la recorre con su botón | de planta |
| `parpadeo.cjs` | node scripts/parpadeo.cjs <puerto> [ancho] [alto] [ruta] [segundos] Mide posibles parpadeos en el CRM: cuadros en que un trazo bo… | suelto |
| `parpadeo2.cjs` | node scripts/parpadeo2.cjs <puerto> [ancho] [alto] [minutos que se adelanta el reloj] Simula una cuenta con sesión iniciada (la n… | suelto |
| `perfil.cjs` | PERFIL: a dónde se va el tiempo de una pantalla | suelto |
| `portada.cjs` | La portada de una visita, cuadro por cuadro | suelto |
| `propuesta.cjs` | La propuesta que abre el cliente con su enlace, de punta a punta, con un servidor de mentira | de planta |
| `recibo.cjs` | El recibo que abre el cliente, de punta a punta, con un servidor de mentira | de planta |
| `recorrido.cjs` | Recorre una primera visita completa (presala → cierre) y guarda una captura de cada paso | de planta |
| `sin-almacen.cjs` | La app donde el navegador no deja guardar nada, como en algunas vistas previas: que se pueda entrar, anotar un negocio, encontrar… | de planta |
| `sin-senal.cjs` | Comprueba que Soma abra sin señal y que avise cuando hay versión nueva | de planta |
| `sincroniza.mjs` | Dos dispositivos con cuenta contra un Postgres de verdad: que a nadie se le pierda nada | de planta |
| `sistema.cjs` | «Su sistema» (segunda visita), paso por paso y ya asentada: una foto de cada pieza y qué se sale | de planta |
| `sonidos.mjs` | Mide y exporta los sonidos de Soma (src/core/sonido-recetas.js) | de planta |
| `tarjetas.cjs` | Las imágenes que arma WhatsApp al pegar un enlace de Soma: public/<página>/tarjeta.png | suelto |
| `tresd.cjs` | Recorre las escenas en 3D de las demos como lo haría un cliente: toca lo que la escena pide hasta llegar a «Otra vez», en laptop… | de planta |
| `validar.mjs` | Revisa que el contenido esté completo y bien formado: nichos, problemas, rutas, soluciones, iconos y demos | de planta |
| `video.cjs` | Graba en video un pedazo de la presentación, cuadro por cuadro: sale parejo aunque la máquina vaya lenta, porque el reloj de la p… | suelto |
| `vinetas.cjs` | node scripts/vinetas.cjs <puerto> <carpeta> Fotos de las viñetas de cada sección: doce momentos repartidos a lo largo de la anima… | suelto |
| `visita2.cjs` | Recorre la segunda visita con datos de ejemplo y captura cada escena | de planta |
| `web.mjs` | El buzón de la web, contra un Postgres de verdad (scripts/lib/nube.mjs) | de planta |

«De planta» son los que se usan todos los días o corre `listo.mjs`. Los «sueltos» sirvieron para una revisión puntual.

## Skills del repo (`.claude/skills/`)

| Skill | Para qué |
|---|---|
| `animacion-soma` | Hace animaciones con el estilo de Soma para este proyecto. Úsala cuando pidan una animación, una escena, una película en pixel art, cambios de cámara, personajes (Dalí,… |
| `animate` | Build an animation from scratch, making the decisions in the order that determines whether it feels right — should it animate at all, what purpose, which tool, which pro… |
| `animation-performance` | Keep web animations inside the frame budget — animate composite-only properties, keep motion off the main thread when the page is busy, and find the cause when an animat… |
| `choreograph` | Coordinate several elements that animate together — decide what moves, in what order, how much they overlap, and what stays still — so a group reads as one intentional m… |
| `emil-design-eng` | Emil Kowalski's design-engineering philosophy for UI polish, component design, animation decisions, and the invisible details that make software feel great. Use when bui… |
| `gsap-core` | Official GSAP skill for the core API — gsap.to(), from(), fromTo(), easing, duration, stagger, defaults, gsap.matchMedia() (responsive, prefers-reduced-motion). Use when… |
| `gsap-performance` | Official GSAP skill for performance — prefer transforms, avoid layout thrashing, will-change, batching. Use when optimizing GSAP animations, reducing jank, or when the u… |
| `gsap-timeline` | Official GSAP skill for timelines — gsap.timeline(), position parameter, nesting, playback. Use when sequencing animations, choreographing keyframes, or when the user as… |
| `improve-animations` | Survey a codebase's animation and motion code as a senior motion advisor, then produce a prioritized audit and self-contained implementation plans for other agents (or c… |
| `learn-taste` | Turn a session's design corrections into rules, with their why, in DESIGN.md, a project skill, or a lint check. |
| `review-animations` | Reviews animation and motion code against a high craft bar derived from Emil Kowalski's design engineering philosophy. Default to flagging; approval is earned. |
| `soma-animation` | Hace animaciones SVG con el «trazo vivo» de Soma, líneas que tiemblan como dibujadas a mano (boil) y se calculan en cada cuadro a 60 fps, sin librerías. Úsala cuando pid… |
| `soma-coding` | Cómo programar rápido y sin fallas en el repo de Soma (studio). Úsala al empezar cualquier cambio de código aquí, al verificar antes de subir, o cuando el trabajo se sie… |
| `ui-soma` | Diseña y construye interfaces con el estilo de Soma, piezas con volumen ligero que se levantan del papel, esquinas muy redondeadas y formas básicas combinadas (píldoras,… |
