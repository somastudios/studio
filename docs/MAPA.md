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
| `/crm/cobranza` | `vistaCobranza` | src/crm/rutas.js |
| `/crm/sistemas` | `vistaSistemas` | src/crm/rutas.js |
| `/crm/ajustes` | `vistaAjustes` | src/crm/rutas.js |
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

### src/app · 7 archivos, 802 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `capas.js` | 137 | Capas que se abren encima de todo: diálogos, avisos breves y la capa de las demos | capas, abrirCapa, dialogo, confirmar, aviso, leerCampos |
| `galerias.js` | 150 | Galerías internas: todas las demos y todos los iconos en un solo lugar | vistaDemos, vistaDemoSuelta, vistaCreditos, vistaIconos |
| `router.js` | 73 | Enrutador por hash | ruta, conGuardia, ir, rutaActual, consulta, iniciarRutas, recargar |
| `sesion.js` | 219 | Quién está usando el sistema | sb, sesion, iniciarSesion, entrar, crearCuenta, salir, usarSinCuenta, funcion |
| `transicion.js` | 46 | El iris de Soma, el mismo de la presentación: un círculo que crece desde el punto, con un anillo de contraste en el borde (la pro… | DURACION, BANDA, COLOR, reducido, lejos, irisA |
| `util.js` | 153 | Utilidades compartidas por la presala, las visitas y el CRM | uid, esc, ahora, dia, deDia, sumaDias, sumaMeses, diasPara, fecha, relativo, dinero, telLimpio, … (23) |
| `vista.js` | 24 | Utilidades para las vistas internas (las que no son presentación) | abrirApp, alTocar |

### src · 2 archivos, 69 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `config.js` | 28 | Conexión con el proyecto de Supabase "SOMA CRM", en la organización SOMA | SUPABASE_URL, SUPABASE_KEY, FUNCIONES, PUBLICO, MONEDA, REGION, ESPACIOS_EN_OBRA, MINUTOS_VISITA |
| `main.js` | 41 | Arranque |  |

### src/content · 6 archivos, 999 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `base.js` | 53 | Piezas comunes del contenido: áreas, familias de nichos y vocabulario | AREAS, AREA, FAMILIAS, VOCAB, vocab, txt |
| `es.js` | 202 | Todo el texto de la presentación vive aquí | CONTACT, C |
| `para.js` | 46 | Los textos de la página del dueño (para/index.html): la que se manda por WhatsApp después de la primera visita | PARA |
| `soluciones.js` | 379 | Catálogo de soluciones | EJES, SOLUCIONES, SOL, MODULOS |
| `sonidos.js` | 12 | Cómo suena Soma | ELECCION |
| `visita.js` | 307 | Textos de la primera y la segunda visita | V1, V2, ESPACIOS |

### src/content/nichos · 23 archivos, 6120 líneas

`abarrotes.js` · `bar.js` · `barberia.js` · `cafeteria.js` · `carniceria.js` · `consultorio.js` · `dentista.js` · `escuela.js` · `eventos.js` · `farmacia.js` · `ferreteria.js` · `general.js` · `gimnasio.js` · `hotel.js` · `index.js` · `optica.js` · `papeleria.js` · `restaurante.js` · `ropa.js` · `salon.js` · `spa.js` · `taqueria.js` · `veterinaria.js`

### src/core · 11 archivos, 2083 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `boil.js` | 147 | Boil: el trazo "a mano" que hierve | semilla, P, guide, boilD, boil |
| `deck.js` | 190 | En desarrollo, el reloj de las animaciones queda a la mano para revisarlas a cámara lenta (scripts/portada.cjs) | createDeck |
| `dot.js` | 94 | El punto: un solo elemento que nunca desaparece | createDot |
| `flujo.js` | 37 | El dibujo de una solución: tres momentos unidos por un trazo que hierve | flujo, animaFlujo |
| `fx.js` | 70 |  | $, $$, pad, words, wordsDot, rise, fade, pop, draw, swap, put |
| `hud.js` | 209 | HUD e índice | createHud |
| `sonido-archivos.js` | 134 | Archivos de audio y de música hechos a mano, sin librerías: WAV de 24 bits, MIDI con una pista por voz, y un ZIP sin comprimir pa… | wav, midi, pistas, zip |
| `sonido-recetas.js` | 412 | Los sonidos de Soma, hechos con cuentas: aquí no hay ni un archivo de audio | JUEGOS, hz, MELODIAS, SONIDOS, fuerza, hace |
| `sonido.js` | 122 | El sonido de la presentación | sonido |
| `trazo-vivo.js` | 31 | El trazo vivo dentro de la app |  |
| `trazo.js` | 637 | Trazo vivo · el motor |  |

### src/crm · 20 archivos, 5909 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `ajustes.js` | 206 | Ajustes: lo que cambia cómo se presenta Soma y cómo se cobra | vistaAjustes |
| `cobranza.js` | 202 | Las reglas de membresías y cobros, en un solo lugar | nombreModalidad, estadoMembresia, requiereAtencion, siguienteVencimiento, precioPlazo, montoModalidad, registrarPago, confirmarPago, activarMembresia… |
| `dialogos.js` | 469 | Los diálogos del CRM | qrSvg, editarProspecto, TIPOS_CITA, editarCita, avisar, dlgHacerloSuyo, dlgPago, editarMembresia, editarPropuesta, nuevaLlave, editarSistema, dlgCone… |
| `emblemas.js` | 191 | Emblemas: el dibujo que encabeza cada sección del CRM | emblemaFecha, emblemaOrbita, emblemaHoja, emblemaDona, emblemaPulso, emblemaEngranes, emblemaGiro, chispa, animaEmblema, ponHora |
| `escenas.js` | 25 | Las películas de «Hoy» | escena |
| `expediente.js` | 319 | El expediente de un prospecto: lo que dijo, lo que se le propuso, lo que tiene y lo que debe | vistaExpediente |
| `firma.js` | 352 | La escena al pie de Ajustes: suena el teléfono, Claude contesta (llama Soma), camina a la computadora, escribe el programa, lo co… | firma, montarFirma |
| `marco.js` | 413 | El marco del CRM: la navegación, que no se vuelve a dibujar al cambiar de sección, y el contenido, que entra con su propia coreog… | marco, enRuta |
| `operacion.js` | 540 | #/crm/prospecto/:id/operacion — la operación de un negocio: sus mesas en el mapa, su equipo, su carta y sus reglas | vistaOperacion |
| `pagina.js` | 70 | «Su página»: la que se le manda al dueño después de la primera visita (para/index.html) | enlacePagina, mandada, mandarPagina |
| `peli-clientes.js` | 272 | «Los agentes»: la película de la ficha de Clientes | peliClientes |
| `peli-cobrado.js` | 224 | «Cayó el pago»: la película de la ficha de Cobrado | peliCobrado |
| `peli-cobro.js` | 242 | «Se acerca el día»: la película de la ficha de Por cobrar | peliCobro |
| `peli-puertas.js` | 372 | «De puerta en puerta»: la película de la ficha de Prospectos | peliPuertas |
| `pixel.js` | 273 | Pixel art animado, sin imágenes | PALETA, lienzo, punto, pon, raya, caja, linea, elipse, sombra, tramos, tinte, calca, … (25) |
| `prompt.js` | 124 | El prompt para construir el sistema de un cliente | decisorDe, promptDe |
| `reparto.js` | 668 | El reparto y la utilería que comparten las películas de «Hoy» | W, H, FPS, PASOS, DALI, ALEX, DON, DO, AGENTE, AGENTE_2, busto, nuca, … (27) |
| `rutas.js` | 17 |  | registrarCrm |
| `vinetas.js` | 516 | Viñetas: la animación que encabeza cada sección del CRM | vineta, animaVinetas |
| `vistas.js` | 414 | Las pantallas del CRM, menos el expediente y los ajustes (que tienen su propio archivo) | cab, vistaHoy, vistaProspectos, vistaAgenda, vistaCobranza, senal, filaSistema, accionesSistema, vistaSistemas |

### src/data · 3 archivos, 473 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `archivos.js` | 112 | Archivos (grabaciones y comprobantes) | archivos |
| `esquema.js` | 109 | El mapa de datos | ESQUEMA, TABLAS, ETAPAS, MODALIDADES, METODOS, AJUSTES_BASE |
| `store.js` | 252 | Almacén local primero | store |

### src/deck · 2 archivos, 216 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `general.js` | 23 | La presentación general: las diez escenas originales, para cuando no hubo tiempo de preparar una visita o se quiere contar qué es… | vistaGeneral |
| `montar.js` | 193 | Monta una presentación con la lista de escenas que se le pase y devuelve cómo desmontarla | montarDeck |

### src/demos · 7 archivos, 1018 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `fotos.js` | 148 | Fotos de muestra para las demos que ve el cliente del negocio (menú, tienda, catálogo, pedido desde la mesa, página y ficha de Go… | clavesDe, fotoDe, fotosPara, fotoLugar, img, CREDITOS, hayFotos |
| `host.js` | 215 | Anfitrión de demos: dibuja el dispositivo (teléfono, tableta o escritorio), escala la pantalla para que quepa y monta el módulo | DISPOSITIVOS, medidaDe, montarDemo, tituloDemo, llevaFotos, abrirDemo |
| `index.js` | 12 | Registro de módulos de demo | MODS, hayDemo |
| `kit.js` | 121 | Herramientas compartidas por todas las demos | esc, dinero, toca, toast, hoja, iniciales, hora, haceMin, enMin, relojes, cuenta, tono, … (13) |
| `muestra.js` | 56 | Datos de muestra para las demos | muestra |
| `piso-vistas.js` | 345 | Cuatro pantallas de piso que viven dentro de otros módulos (comandero, caja y tareas) | cuenta, propinas, cierre, reconocimientos |
| `piso.js` | 121 | Datos de muestra para las demos de piso (cocina, salón, cuentas, propinas, cierre) | mesaDe, meseros, deEstacion, ordenesDeMuestra, insumosDe, salonDeMuestra, cuentasDeMuestra |

### src/demos/mod · 21 archivos, 7570 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `agenda.js` | 915 | Agenda |  |
| `caja.js` | 397 | Caja y cobro |  |
| `catalogo.js` | 784 | Catálogo y venta en línea |  |
| `cocina.js` | 394 | Preparación |  |
| `comandero.js` | 686 | Demo: comandero |  |
| `costos.js` | 73 | Costo real y margen |  |
| `cotizador.js` | 73 | Cotizador |  |
| `entregas.js` | 132 | Entregas |  |
| `expediente.js` | 114 | Expedientes |  |
| `fila.js` | 101 | Filas y turnos |  |
| `inventario.js` | 946 | Demo de inventario |  |
| `lealtad.js` | 145 | Un código QR de verdad, para que la tarjeta se vea como se verá |  |
| `mensualidades.js` | 130 | Mensualidades |  |
| `ordenes.js` | 69 | Órdenes de servicio |  |
| `pedidos.js` | 238 | Demo ejemplar: pedidos |  |
| `presencia.js` | 150 | Presencia |  |
| `salon.js` | 330 | El salón |  |
| `seguimiento.js` | 105 | Clientes y seguimiento |  |
| `tablero.js` | 728 | Demo: tablero |  |
| `tareas.js` | 228 | Organización del equipo |  |
| `whatsapp.js` | 832 | Demo: mensajería |  |

### src/icons · 3 archivos, 498 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `icons.js` | 85 | Iconografía propia | icon, scopeGlyph, ringBtn |
| `proceso.js` | 373 | Iconos de proceso | PROCESO |
| `render.js` | 40 | Dos familias de iconos, las dos con el mismo trazo que hierve: · Proceso — retícula de 24 | NICHO_ICO, icoProceso, icoNicho, hayIconoNicho, hayIconoProceso |

### src/icons/nichos · 8 archivos, 750 líneas

`_crm.js` · `_ejemplo.js` · `comida.js` · `cuidado.js` · `estancia.js` · `salud.js` · `servicios.js` · `tiendas.js`

### src/interno · 4 archivos, 386 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `cierre.js` | 99 | Al salir del negocio: un minuto para anotar cómo fue, mientras está fresco | ANIMOS, RESULTADOS, vistaCierre |
| `entrar.js` | 83 | Acceso del equipo | vistaEntrar |
| `presala.js` | 184 | Presala: lo que se prepara antes de entrar al negocio | vistaPresala |
| `rutas.js` | 20 | Rutas internas: lo que usa el equipo | registrarInterno |

### src/operacion · 3 archivos, 704 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `logica.js` | 315 | Las reglas de la operación, sin pantalla, para poder probarlas (scripts/operacion.mjs) | estadoCarta, afectados, trabajo, cola, turno, diceFalta, diceTurno, grupoDe, nombreGrupo, juntar, separar, duenoDe, … (18) |
| `mapa.js` | 155 | El mapa de mesas | colorDe, mapa |
| `plantilla.js` | 234 | La plantilla de operación de un negocio: sus mesas, su equipo, su carta y sus reglas | ROLES, FORMAS, norm, estacionDe, minutosDe, llenarMesas, leerCarta, plantilla, operacionDe, paraGuardar, conRol, muestraDe |

### src/para · 4 archivos, 719 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `enlace.js` | 105 | El enlace de la página del dueño (para/index.html) | escribe, lee, clave, arma, desarma |
| `escenario.js` | 306 | El escenario de la página del dueño: lo que pasa arriba (o a un lado) mientras el texto avanza | montaEscenario |
| `locales.js` | 32 | El local de cada giro, cargado solo cuando su dueño abre la página | CARGA |
| `main.js` | 276 | La página del dueño: la que se le manda por WhatsApp después de la visita |  |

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

### src/visita1 · 44 archivos, 16128 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `apertura.js` | 206 | Las tres primeras escenas de la visita: la portada con el nombre del negocio, el acuerdo (por qué no hay que ponerse en guardia)… | acuerdo, suele |
| `azotea.js` | 731 | «La azotea»: el dibujo de «El siguiente paso» | POSTE, SOGA, pinza, techoDe, montaAzotea |
| `base.js` | 73 | Base de las escenas dinámicas | escena, titular, tx, linea |
| `calle-gente.js` | 45 | La gente de la calle: los de Soma con su ropa de siempre y cómo se les mueven los brazos | losDeSoma, deSoma, brazosDe, brazoA, suelto, habla, mirada, taza, humea |
| `calle.js` | 266 | La calle de su negocio: la fachada con su rótulo, los vecinos, el cerro, el cielo y la cámara | VANO, MURO, TECHO, quienAyuda, deMandil, capa, recorte, porLaPuerta, cieloDe, nubeDe, capas, creaCalle |
| `cierre.js` | 338 | La segunda mitad de la visita: lo que no se dijo, hasta dónde quiere llegar, el expediente a la vista y la despedida | ronda, alcance, expediente, quienesVan, despedida |
| `cita.js` | 286 | «El siguiente paso»: apartar la demostración, una pregunta a la vez | citaDe, agenda |
| `cortina.js` | 475 | «La cortina»: la despedida | DURA, aLas, letreroDe, montaCortina |
| `cortos-giro.js` | 326 | Los cortos del aro de la portada: uno por familia de giro | cocinero, tendera, barbero, doctora, recepcionista, dueno, FAMILIAS_CON_CORTO, hayCorto, cortoGiro |
| `diagnostico.js` | 477 | El diagnóstico, una cosa a la vez | diagnostico |
| `espacios.js` | 54 | Espacios: escenas que ya tienen su lugar en la presentación pero todavía no su contenido | conEspacios |
| `estado.js` | 160 | El estado de una visita en curso | crearEstado |
| `expres.js` | 327 | La visita corta | juntos, trato, cartas |
| `grabadora.js` | 112 | Graba el audio de la visita | grabadora, rescatarGrabacion |
| `hilo.js` | 169 | El hilo que viaja con la visita | montarHilo |
| `index.js` | 102 | La primera visita, de principio a fin, en diez minutos | vistaVisita1 |
| `intro.js` | 774 | La intro de Soma: «Cuesta arriba» | SUENA, DURA, montaIntro |
| `llegada.js` | 308 | «La llegada»: el dibujo de «Hoy no vendemos nada» | DURA, montaLlegada |
| `local-bar-resuelto.js` | 445 | Las escenas del bar, ya resueltas | RESUELTAS |
| `local-bar.js` | 839 | El bar por dentro | botella, ponBotella, coctelera, tapon, sombrillita, copon, disco, bandeja, gorrito, globo, espanta, sopla, … (23) |
| `local-cafeteria-resuelto.js` | 357 | La cafetería, ya resuelta | RESUELTAS |
| `local-cafeteria.js` | 770 | La cafetería por dentro | taza, paraLlevar, copo, carton, ponCarton, pato, estrella, maceta, CUARTOS, jarra, TAZAS, PIVOTE, … (25) |
| `local-comida.js` | 758 | El restaurante por dentro: cuatro cuartos en corte, como una casa de muñecas, y siete escenas, una por cada problema frecuente de… | CUARTOS, ESCENAS, DIA, CABEZAS, DOBLE, fachada |
| `local-comunes.js` | 287 | Las escenas que le pasan igual a varios giros: la fila que no avanza y la caja que no cuadra | FORMADOS, ATIENDE, haceFila, sinFila, noCuadra, cuadra |
| `local-gente.js` | 125 | La gente de los locales que no es del restaurante (esa está en local-piezas.js) | lentes, mandil, dali, alex, cantinero, chinos, galan, jefa, barista, coletas, godin, audifonos, … (15) |
| `local-giros.js` | 49 | Los locales de «Por dentro», uno por giro |  |
| `local-negocio-cosas.js` | 312 | Lo que hace distinto a cada giro que comparte escenas (local-negocio.js): quién atiende, qué vende, en qué se sienta su cliente,… | en, cosa, SILLA, ASIENTO, ponReloj, ponLuna, ponAnaquel, ANAQUEL, cuartos, fachadaDe |
| `local-negocio-gente.js` | 131 | Quién atiende en cada uno de los 18 giros que comparten escenas | huella, cruz, QUIEN |
| `local-negocio-giros.js` | 98 | Los 18 giros que comparten escenas | arma |
| `local-negocio-utiles.js` | 151 | Las piezas chicas que usan las escenas de `local-negocio.js`, y cómo se viste cada giro: quién atiende, quién se sienta y quién l… | viste, arco, si, globo, letra, hoja, arana, ponArana, telarana, mosca, ponMosca, rodadora, … (24) |
| `local-negocio.js` | 1170 | Lo que le pasa a un negocio, sea del giro que sea: no contesta a tiempo, el que cotizó no vuelve, el de la cita no llega, se acab… | mensajes, novuelven, planton, fiado, seacabo, vacio, aviso, papeles, todoyo, doble |
| `local-piezas.js` | 420 | Las piezas con las que se arma un local por dentro (local.js): la gente, de pie o sentada, sus brazos y sus manos, y las cosas qu… | sala, CALMA, SORPRESA, recuerdaPoses, act, lim, pelo, fino, BIGOTE, clienta, calvo, joven, … (78) |
| `local-registro.js` | 4 | Aquí quedan apuntados los locales de «Por dentro», uno por giro | LOCALES |
| `local-resuelto.js` | 339 | Las mismas escenas de `local-comida.js`, ya resueltas | RESUELTAS |
| `local-taqueria-resuelto.js` | 408 | La taquería, ya resuelta | RESUELTAS |
| `local-taqueria.js` | 940 | La taquería por dentro | olor, ponOlor, VEN, silueta, TROMPO, rebanada, pina, cuchillo, espatula, telefono, captura, platito, … (34) |
| `local.js` | 666 | «Por dentro»: el negocio de quien nos recibe, en corte, como una casa de muñecas | anchoRotulo, letrero, montaLocal |
| `portada.js` | 526 | La portada de una visita | portada |
| `pueblo.js` | 107 | El pueblo de noche: donde empieza la presentación (intro.js) y donde termina (cortina.js) | dado, P_CALLE, P_CERRO, P_PIEDRA, P_FRENTE, cuadra, picado, cerro, empedrado, maguey |
| `reparto-trazo.js` | 149 | El reparto de trazo vivo: la persona de medio cuerpo que sale en los cortos y la función que la pone a actuar | CODO, muneca, CUERPO, bocaPts, persona, actua, gente, mezclaPose |
| `repaso.js` | 97 | El repaso: de un lado lo que contó, un renglón por cosa, y del otro su local completo, vivo | montaRepaso |
| `sugerencias.js` | 76 | Qué preguntar en «Antes de cerrar» | MIN_APRENDER, MIN_CIFRA, historial, ordenar, sugerir, ordenCartas |
| `trazos-escenas.js` | 1184 | Los dibujos de trazo vivo de las demás escenas de la visita | sueleVivo, premisaVivo, metodoVivo, alcanceVivo, rondaVivo, urgeVivo |
| `trazos.js` | 491 | El dibujo grande de «Antes de empezar» | parpadea, DUENO, acuerdoVivo |

### src/visita2 · 5 archivos, 2150 líneas

| Archivo | Líneas | Qué es | Exporta |
|---|---|---|---|
| `decision.js` | 449 | «Su decisión»: de noche, afuera de su negocio | ENTRA, montaDecision |
| `index.js` | 372 | La segunda visita: recordar lo que dijo, dejarle probar su sistema y, ahora sí, hablar de precio | vistaVisita2 |
| `pago.js` | 414 | «Formas de pago»: el dueño y los de Soma en una mesa, afuera de su negocio | ENTRA, montaPago |
| `precio.js` | 515 | «Cómo se paga»: de día, en la azotea de su negocio | ENTRA, montaPrecio |
| `sistema.js` | 400 | «Su sistema»: una pieza a la vez, en su propio local y de noche | sistema |

## Estilos (`src/styles/`)

Los prefijos dicen en qué hoja vive una clase: `.s0-…` es la portada, `.vk-…` las cartas, etcétera.

| Hoja | Líneas | Qué es | Prefijos de clase más usados |
|---|---|---|---|
| `app.css` | 1054 | La parte interna: presala, CRM, galerías | `a-` `an-` `demo-` `dlg-` `ico-` `gal-` |
| `crm-volumen.css` | 545 | El resto del CRM, con el mismo lenguaje que «Hoy»: las cosas se levantan del papel | `vn-` `a-` `crm-` |
| `crm.css` | 1337 | El CRM | `crm-` `a-` `emb-` `es-` |
| `demo-piso.css` | 176 | Las demos de piso (cocina, salón, cuentas, propinas, cierre) | `pi-` `dk-` |
| `demo-soma.css` | 799 | UI Soma en las demos · una sola hoja para las 52 pantallas | `dk-` |
| `demo.css` | 1032 | Demos: el dispositivo y el kit de interfaz | `dk-` `dv-` `cd-` `es-` |
| `hoy.css` | 639 | «Hoy»: la pantalla que se ve primero | `hoy-` `ficha-` `sd-` `rj-` `crm-` `a-` `emb-` |
| `interno.css` | 258 | Acceso, presala y cierre de visita | `ps-` `en-` |
| `main.css` | 701 |  | `hud-` `menu-` `rbtn-` `is-` `t-` |
| `operacion.css` | 458 | La operación de un negocio: el mapa de mesas (src/operacion/mapa.js) y el configurador del | `op-` `mp-` `es-` `a-` |
| `scenes.css` | 2293 | Composición de cada escena | `s0-` `s4-` `s5-` `s3-` `s2-` `s8-` `s9-` `s6-` `s7-` `s0i-` `s1-` `t-` `is-` `s0p-` |
| `visita.css` | 4274 | Escenas de las visitas | `vd-` `ve-` `vk-` `wg-` `vl-` `vs-` `s0-` `ws-` `cl-` `va-` `hud-` `vg-` `lo-` `v-` |

## Guiones (`scripts/`)

| Guion | Qué hace | |
|---|---|---|
| `acuerdo.cjs` | Fotografía «Antes de empezar»: la escena completa en cada compromiso y el dibujo grande en varios instantes, incluidas las transf… | suelto |
| `ancho.cjs` | node scripts/ancho.cjs <puerto> [anchos separados por coma] Busca desplazamiento lateral en el CRM de la manera que lo sufre un t… | suelto |
| `cambio.cjs` | Cambio: qué pantallas se ven distinto ahora que en el último commit | de planta |
| `conector.mjs` | Prueba el conector «Soma CRM» con una base simulada: protocolo, llave, no duplicar y validaciones | suelto |
| `configurador.cjs` | Prueba el configurador de operación del CRM de punta a punta, en un navegador: llena mesas, arrastra una, la renombra, agrega equ… | de planta |
| `cortina.cjs` | node scripts/cortina.cjs <puerto> <carpeta> [ancho] [alto] Fotos de la cortina entre secciones: de Hoy a Prospectos, cada 70 ms | suelto |
| `cortos.cjs` | Fotografía los cortos de portada de todas las familias en varios instantes | suelto |
| `crm.cjs` | Llena el CRM con datos de ejemplo (solo en el navegador de prueba) y captura cada pantalla | suelto |
| `demos.cjs` | Fotografía todas las demos en varios giros y arma una hoja por giro, para revisar de un vistazo si cada pantalla habla el idioma… | suelto |
| `desborde.cjs` | Revisa que nada se desborde a lo ancho en celular y captura cada pantalla interna | suelto |
| `entrega.mjs` | La entrega en un solo comando: revisa, compila, guarda y sube | de planta |
| `escena.cjs` | Fotografía el dibujo de trazo vivo de una escena de la primera visita, en varios instantes | suelto |
| `escenas.cjs` | Las escenas de «Por dentro», en tiras: un renglón por escena, de izquierda a derecha en el tiempo | suelto |
| `foto.cjs` | Toma una captura de una ruta de la app y reporta errores de consola | suelto |
| `fotos.mjs` | Prueba a qué producto le toca qué foto (src/demos/fotos.js), sin abrir el navegador | de planta |
| `fps.cjs` | FPS: qué tan fluida corre una pantalla con el procesador frenado, como si fuera una tableta modesta | suelto |
| `hoja.cjs` | La hoja general: recorre una visita lámina por lámina y paso por paso en varios tamaños de pantalla, mide si algo se sale y arma… | de planta |
| `hoy.cjs` | node scripts/hoy.cjs <puerto> <carpeta> [ancho] [alto] [hora 0-23] Fotos de «Hoy» para revisar el sello del día y las fichas: la… | suelto |
| `humo.cjs` | Prueba de humo: abre todas las demos y arranca una visita en cada giro, buscando errores | de planta |
| `importa.mjs` | Deja al día los `import` de las escenas: agrega lo que se usa y falta, quita lo que ya no y avisa de los nombres que nadie declara | de planta |
| `intro.cjs` | La intro de la portada («Cuesta arriba»), cuadro por cuadro | de planta |
| `lib/grupos.cjs` | Qué toca revisar según qué archivos cambiaron | biblioteca |
| `lib/mezcla.mjs` | De la bitácora de la app (qué sonido tocó y en qué segundo) a una pista de audio | biblioteca |
| `lib/png.cjs` | Leer una foto PNG y comparar dos, sin librerías | biblioteca |
| `lib/soma.cjs` | Lo que comparten los guiones de navegador de Soma: una página lista para probar, un reloj que se adelanta a mano, estados sembrad… | biblioteca |
| `listo.mjs` | ¿Está listo para subirse? Corre las comprobaciones que tocan, varias a la vez, y dice en una pantalla qué pasó y cuánto tardó cad… | de planta |
| `local.cjs` | «Por dentro» (src/visita1/local.js) cuadro por cuadro: una tira por escena, y la entrada | de planta |
| `locales.cjs` | Los locales de «Por dentro», todos de corrido y sin tomar fotos: monta cada giro, pasa por cada escena (con el problema y ya resu… | de planta |
| `mapa.mjs` | El mapa del código: un solo archivo que dice qué hay y dónde, para no andar buscando | de planta |
| `ojo.cjs` | El ojo: ver cualquier pantalla de Soma en segundos, en varios tamaños, sin recorrer la app | de planta |
| `operacion.mjs` | Prueba las reglas de la operación (src/operacion/): la plantilla por giro, los agotados en cascada, el turno en la cola, juntar m… | de planta |
| `para-tarjeta.cjs` | La imagen que arma WhatsApp al pegar el enlace de la página del dueño: public/para/tarjeta.png | suelto |
| `para.cjs` | La página del dueño, de punta a punta: la abre como la abriría él y la recorre con su botón | de planta |
| `parpadeo.cjs` | node scripts/parpadeo.cjs <puerto> [ancho] [alto] [ruta] [segundos] Mide posibles parpadeos en el CRM: cuadros en que un trazo bo… | suelto |
| `parpadeo2.cjs` | node scripts/parpadeo2.cjs <puerto> [ancho] [alto] [minutos que se adelanta el reloj] Simula una cuenta con sesión iniciada (la n… | suelto |
| `perfil.cjs` | PERFIL: a dónde se va el tiempo de una pantalla | suelto |
| `portada.cjs` | La portada de una visita, cuadro por cuadro | suelto |
| `recorrido.cjs` | Recorre una primera visita completa (presala → cierre) y guarda una captura de cada paso | de planta |
| `sin-almacen.cjs` | Abre la versión compilada dentro de un marco aislado (sin almacenamiento del navegador), como la muestran algunas vistas previas,… | suelto |
| `sistema.cjs` | «Su sistema» (segunda visita), paso por paso y ya asentada: una foto de cada pieza y qué se sale | de planta |
| `sonidos.mjs` | Mide y exporta los sonidos de Soma (src/core/sonido-recetas.js) | de planta |
| `validar.mjs` | Revisa que el contenido esté completo y bien formado: nichos, problemas, rutas, soluciones, iconos y demos | de planta |
| `video.cjs` | Graba en video un pedazo de la presentación, cuadro por cuadro: sale parejo aunque la máquina vaya lenta, porque el reloj de la p… | suelto |
| `vinetas.cjs` | node scripts/vinetas.cjs <puerto> <carpeta> Fotos de las viñetas de cada sección: doce momentos repartidos a lo largo de la anima… | suelto |
| `visita2.cjs` | Recorre la segunda visita con datos de ejemplo y captura cada escena | de planta |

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
