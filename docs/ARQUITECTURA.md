# Soma Studio — arquitectura y contratos

Una sola aplicación web (Vite, JavaScript sin framework, GSAP, un solo `index.html` al compilar) con cuatro caras:

| Cara | Ruta | Para quién |
|---|---|---|
| CRM | `#/crm/…`, `#/demos` | El equipo. Qué toca hoy, prospectos, agenda, cobranza, sistemas, números y las demos de cada negocio. |
| Visitas | `#/presala`, `#/visita/:id`, `#/visita/:id/cierre`, `#/visita2/:id` | El equipo, antes, durante y al salir de una visita. |
| Presentación general | `#/general` | Cualquiera. Las diez escenas originales. |
| Demo suelta | `#/demo/:modulo/:vista?n=<nicho>&b=<negocio>` | El cliente, en su propio teléfono. |

Y tres páginas aparte, ligeras, que el cliente abre con un enlace: `para/` (su página), `propuesta/` y `recibo/`. Ver «Lo que abre el cliente con su enlace».

Los datos viven primero en el dispositivo y se sincronizan con Supabase (proyecto **SOMA CRM**) cuando hay sesión y conexión.

## Mapa del código

```
src/
  main.js               arranque y rutas públicas
  config.js             URL y llave publicable de Supabase
  app/                  router, sesión, capas (diálogos, avisos), utilidades, galerías, instalarla en el teléfono
  data/                 esquema, almacén local con sincronización, archivos (audio, comprobantes, fotos)
  core/                 motor de la presentación: deck (iris), punto, HUD, boil, fx
  deck/                 montar una presentación con cualquier lista de escenas
  scenes/               las diez escenas de la presentación general
  content/              textos: es.js (general), base.js (áreas, familias, vocabulario),
                        soluciones.js (catálogo), nichos/<id>.js (un archivo por giro),
                        adivina.js (propone el giro por el nombre del negocio)
  icons/                icons.js (áreas, botón de anillo), proceso.js, nichos/*.js, render.js
  demos/                host.js (dispositivo), kit.js, muestra.js, mod/<modulo>.js
  interno/              entrar, «Nueva visita» (presala.js), «¿Cómo te fue?» (cierre.js),
                        la fachada que comparten y lo que conviene saber antes de entrar (antes.js)
  visita1/, visita2/    escenas de la primera y la segunda visita
  operacion/            la operación de un negocio: plantilla, reglas de piso, mapa y cómo se le dice
                        a cada cosa según el giro (palabras.js)
  crm/                  el CRM (ver «El CRM por dentro»)
  para/                 la página del dueño y la hoja que comparten las páginas con enlace
  propuesta/, recibo/   las otras dos páginas que abre el cliente
  styles/               main.css + scenes.css (presentación), app.css (interno y CRM),
                        demo.css (demos), interno.css, visita.css
supabase/               migraciones SQL y funciones edge (copia de lo desplegado)
scripts/                las herramientas (skill soma-coding) y las comprobaciones
public/soma-connect.js  el fragmento que enlaza un sistema entregado con el CRM
public/sw.js, app/      lo que hace que se instale y abra sin señal
```

## Voz

La voz es la de la skill `soma-copywriting`: un narrador de videojuego localizado, o la interfaz de Claude. Dice las cosas como son, observa tu situación y sugiere lo que te conviene, sin hacer show.

- Frases declarativas en una sola respiración, unidas con coma: «Todavía no tienes prospectos, deberías preparar tu primera visita.»
- Futuro simple de narrador («aparecerá», «se pausará», «recibirá») y sugerencias con «deberías» o «podrías».
- El sistema no habla en primera persona («te aviso», «no encuentro»): describe lo que pasa («El audio no está aquí»).
- Nada de metáforas, juegos de palabras, tríadas, rayas, ni dos frases con remate. Tampoco preguntas de adorno; las preguntas son solo para pedir un dato («¿Qué día le queda bien?»).
- Cada texto contesta qué pasa, qué hago o qué sigue. Si no contesta ninguna, sobra.
- Personalidad según el momento: nada en errores, pagos y borrados; una sugerencia en ayudas; una observación con gracia en saludos y pantallas vacías.
- Botones: verbo y objeto, tres palabras o menos. Títulos: seis palabras o menos. Avisos y ayudas: una sola frase de veinte palabras o menos.
- Solo se afirma lo que es cierto: la línea bajo el saludo de «Hoy» tiene una variante por estado.
- En el CRM y la presala se habla de **tú**. En la presentación, al cliente, de **usted**, con las mismas reglas.
- Español de México, natural: «celular», «cobrar», «apartar». El cliente del negocio no es «usuario»: es «comensal», «paciente», «alumno», lo que corresponda al giro.

## Contrato de un nicho

Un archivo por giro en `src/content/nichos/<id>.js`, sin imports, con `export default { … }`.
El ejemplo completo es `restaurante.js`. `node scripts/validar.mjs <id>` revisa todo lo de abajo.

```js
export default {
  id: 'barberia',            // igual que el nombre del archivo; minúsculas y guiones
  familia: 'cuidado',        // comida | tiendas | cuidado | salud | servicios | estancia | otro
  nombre: 'Barbería',        // singular, como rótulo
  plural: 'barberías',       // minúsculas; se usa en "En barberías como La Navaja…"
  icono: 'barberia',         // clave del icono de nicho (normalmente igual al id)
  acento: '#1f3a5f',         // color de marca ficticio para vestir las demos; sobrio, legible con texto blanco
  orden: 10,                 // opcional: posición dentro de su familia
  vocab: { cliente: 'el cliente', clientes: 'los clientes', personal: 'el barbero', empleado: 'el barbero',
           producto: 'servicio', productos: 'servicios', pedido: 'pedido', pedidos: 'pedidos',
           cita: 'cita', citas: 'citas', lugar: 'local' },   // solo las que cambian; con artículo donde aplica
  apertura: '…',             // una pregunta para romper el hielo, específica del giro. Sale en «Nueva visita» y en el expediente.
  observa: ['…', '…', '…'],  // tres cosas en las que fijarse al entrar; salen en los mismos dos lugares
  muestra: {                 // datos ilustrativos para las demos, creíbles para el giro y para México
    productos: [{ nombre, precio, categoria }],   // 10 a 14, en 3 o 4 categorías; precios en pesos
    servicios: [{ nombre, precio, minutos }],     // 4 a 6: lo que se agenda o reserva en este giro
    personal:  ['…', '…', '…', '…'],              // exactamente 4 nombres de pila
    clientes:  ['…' ×6],                          // exactamente 6
    insumos:   [{ nombre, unidad, hay, minimo }], // 6 a 8: lo que se inventaría; un par por debajo del mínimo
  },
  problemas: [ /* 12 a 14 */ ],
}
```

### Un problema

```js
{
  id: 'servicio-lento',        // único dentro del nicho
  area: 'atencion',            // clientes | atencion | organizacion | inventarios | administracion | logistica | comunicacion | rentabilidad
  titulo: 'El servicio en mesa es lento',   // como lo diría el dueño. Máx. 58 caracteres, sin punto final.
  senal: 'En horas pico los meseros no se dan abasto y las mesas esperan.',  // lo que se ve. Máx. 130.
  frecuente: true,             // entre 5 y 7 por nicho: los que salen en "lo que suele pasar"
  matices: [                   // 1 o 2 preguntas de sí o no que cambian la recomendación
    { id: 'solo', pregunta: '¿Sus comensales pedirían por su cuenta?', si: 'Autoservicio bienvenido', no: 'Prefieren que los atiendan' },
  ],                           // `si` y `no` son etiquetas de 36 caracteres o menos: lo que queda registrado
  rutas: [                     // exactamente 4, cada una con una solución distinta del catálogo
    { sol: 'pedidos-qr', para: 'La mesa ordena en cuanto se sienta…', pide: { solo: true } },
    { sol: 'comandero',  para: '…' },
    …
  ],
}
```

- `sol` es un id de `src/content/soluciones.js`. No se inventan soluciones: se elige la que mejor encaja.
- `para` explica qué cambia **en este negocio** con esa solución, en una o dos frases (máx. 170 caracteres).
  No repite el resumen del catálogo: lo aterriza al giro, con sus palabras y un detalle concreto.
- `pide` (opcional) dice con qué respuestas encaja la ruta. Si el cliente responde otra cosa, la ruta baja
  al final marcada como "no encaja". Al menos una ruta por problema usa `pide` y al menos una no.
- **Orden de las 4 rutas**: de la que más transforma a la más ligera. La cuarta es siempre el paso más
  corto y barato, lo que se puede hacer aunque el presupuesto sea mínimo.
- Procura variedad de ejes entre las cuatro (cliente lo hace solo, el equipo con mejor herramienta,
  automático, ligera). Que no sean cuatro versiones de lo mismo.
- Cubre al menos 5 áreas. Reparte: que ninguna área tenga más de 3 problemas.
- Los problemas son los del giro de verdad, dichos como los dice quien los vive. Una farmacia no
  "tiene fricción operativa": "se le vence el medicamento en el anaquel".
- Nada de promesas de resultados ("aumente 30 % sus ventas"). Describimos lo que pasa, no garantizamos cifras.

## Contrato de una demo

Un módulo por archivo en `src/demos/mod/<modulo>.js`. El ejemplo completo es `pedidos.js`.

```js
export default {
  id: 'agenda',
  nombre: 'Agenda',
  vistas: {
    reservar:   { titulo: 'Así aparta su cliente', dispositivo: 'telefono' },   // telefono | tableta | escritorio
    calendario: { titulo: 'La agenda del equipo',   dispositivo: 'tableta' },
  },
  montar(el, ctx) { … ; return { destruir() { … } } },
}
```

`ctx` trae: `vista`, `negocio` (nombre real del negocio), `nicho`, `v` (vocabulario resuelto: `v.cliente`, `v.personal`…),
`m` (datos de muestra resueltos: `m.productos`, `m.servicios`, `m.personal`, `m.clientes`, `m.insumos`),
`acento`, `reducido`, `avisar(texto)`.

- `el` es la pantalla del dispositivo (`.dk`), de tamaño lógico fijo: teléfono 360×740, tableta 1000×700,
  escritorio 1240×760. Se diseña en píxeles; el anfitrión escala.
- Se usa el kit: clases `dk-*` de `src/styles/demo.css` y las funciones de `src/demos/kit.js`
  (`toca`, `hoja`, `toast`, `relojes`, `cuenta`, `dinero`, `esc`, `hora`, `enMin`, `haceMin`, `tono`, `iniciales`, `porGrupo`).
  Si de verdad falta un estilo, va en un bloque `<style>` propio del módulo con clases con prefijo del módulo
  (`.ag-…`), nunca tocando `demo.css`.
- Tiene que **parecer un producto terminado y responder al tacto**: cada vista permite completar su recorrido
  (apartar la cita, cobrar la venta, marcar el pedido listo) y muestra el resultado. Nada de pantallas muertas.
- Usa el nombre del negocio y los datos del giro. Todo texto que venga de `ctx` pasa por `esc()`.
- Un poco de vida propia (un pedido que entra, un contador que avanza) con `relojes()`, y todo se limpia en `destruir()`.
- Sin red, sin imágenes externas, sin librerías nuevas. Sin emojis: los símbolos simples (✓ + − ×) están bien.
- Áreas con desplazamiento llevan el atributo `data-rueda` (así la rueda no cambia de escena en la presentación).
- Copia con la voz de arriba. La demo es del negocio, no de Soma: no menciona a Soma.

Para verla: `#/demo/<modulo>/<vista>?n=<nicho>&b=<negocio>`, y todas juntas en `#/demos`.

## Contrato de los iconos

Todos se construyen con las primitivas de `src/core/boil.js` (`P.circle`, `P.arc`, `P.line`, `P.curve`) y se
dibujan con el trazo que hierve. Una sola regla de estilo, la del logo: círculos, arcos, puntos y rectas;
un solo grosor; nada relleno.

- **Proceso** — `src/icons/proceso.js`, retícula de 24, margen de 3. `clave: [formas]`. Pequeños y sin movimiento.
- **Nicho** — `src/icons/nichos/<familia>.js`, retícula de 48, margen de 5. `export default { id: { partes: [...] } }`.
  Cada parte es `{ f: [formas], anim?, origen?: [x, y], retardo? }`. Las partes con `anim` se mueven cuando el
  icono está vivo (cursor encima o elegido): `flota`, `vapor`, `giro`, `vaiven`, `late`, `corta`, `parpadea`,
  `desliza`, `brinca`. Cada icono de nicho tiene al menos una parte con vida, y esa vida cuenta algo del giro
  (el vapor del café, la tijera que corta, la rueda que gira).

Se revisan en `#/iconos`.

## Datos

`src/data/store.js` — todo es síncrono y local; la nube va por detrás.

```js
store.lista('prospectos', { etapa: 'visitado' })   // o una función como filtro
store.uno('prospectos', id)
store.guardar('prospectos', { id?, …campos })       // crea o actualiza; devuelve la fila
store.borrar('prospectos', id)
store.alCambiar((tabla) => …)                        // devuelve la función para dejar de escuchar
store.ajuste('contacto') / store.ponAjuste('contacto', valor)
store.anotar(prospecto_id, tipo, texto, datos?, quien?)   // bitácora
store.sincronizar() / store.estado
```

Tablas y columnas: `src/data/esquema.js`. Fechas de día como `'AAAA-MM-DD'`; momentos como ISO.
Utilidades de fecha, dinero, teléfono y enlaces (WhatsApp, correo, calendario): `src/app/util.js`.
Diálogos, confirmaciones y avisos: `src/app/capas.js`.

## Lo que abre el cliente con su enlace

Tres páginas aparte, que se abren desde WhatsApp sin cargar la app. Las compila `vite.para.config.js`, que corre solo al final de `vite build`, y quedan en `dist/para/`, `dist/propuesta/` y `dist/recibo/` (no se suben al repo: las compila el flujo de GitHub Pages). Cada una tiene su `tarjeta.png`, la imagen que arma WhatsApp al pegar el enlace (`scripts/tarjetas.cjs`).

### Su página (`para/`)

- **Todo va en el enlace.** `para/#negocio/nombre/quienes/código`: lo que está después del `#` no se manda a ningún servidor. `src/para/enlace.js` lo escribe (`arma`) y lo lee (`desarma`); si llegó cortado, la página lo dice y pide otro. No lleva teléfonos, notas ni precios.
- **Los ids van en dos o tres letras** (`clave(id, n)`). Por eso cambiar el id de un giro, un problema o una solución rompe los enlaces que ya se mandaron, y dos ids no pueden dar las mismas letras. `scripts/validar.mjs` revisa lo segundo.
- **Quién decide qué se cuenta** es `src/crm/pagina.js`: el problema es el que marcó como más urgente; la solución, la que eligió o la que le interesó.
- **Un local nuevo se registra en dos listas:** `src/visita1/local-giros.js` (la app) y `src/para/locales.js` (la página, que baja solo el de su giro). `validar.mjs` avisa si no coinciden. Un giro sin local usa la fachada, y el hilo amarra a la persona en la puerta.
- **Los textos** están en `src/content/para.js`.

### Su propuesta y su recibo

Estas dos sí se leen del servidor, porque llevan precios y pagos. El enlace trae solo el id, que no se puede adivinar, y dos funciones públicas de la base (`propuesta_ver` y `recibo_ver`, en `005_ventas_y_recibos.sql`) devuelven nada más lo que esa hoja enseña. `src/para/servidor.js` hace las dos preguntas sin la librería de Supabase.

- La propuesta usa la misma hoja que la página del dueño (`src/para/hoja.js`): su fachada arriba y un paso a la vez. No pide firma ni datos; contestar abre WhatsApp con el mensaje escrito y quien lo recibe lo anota en «¿Qué contestó?».
- El recibo se dibuja en un lienzo (`src/recibo/papel.js`) para que la página, la vista previa del CRM y la imagen sean la misma. Si el pago con tarjeta todavía no se confirma, la página pregunta cada pocos segundos y se sella sola.
- Si no existe, si venció o si no hay señal, lo dicen con sus palabras y ofrecen escribirle a Soma.

## La página pública (`web/`)

La que ve cualquiera, en `/web/`. Va aparte de la app, la compila `vite.web.config.js` al final de `vite build` y queda en `dist/web/` (no se sube al repo). La idea, las decisiones y las treinta razones de buen gusto están en `docs/web/NOTAS.md`.

- **Tres capas:** atrás la letra gigante y los colores planos (`.atras`), en medio los lienzos (`#cielo` con el planeta y los celulares, `#ticket` con el mostrador), y enfrente lo que se lee y se toca. Por eso el planeta le pasa por enfrente a las letras.
- **Quién hace qué** en `src/web/`: `escena.js` pinta un momento (el planeta, el anillo, la luz y la cámara), `guion.js` decide a dónde va la cámara según lo que se ha bajado, `index.js` junta todo y acomoda lo que se lee, `ticket.js` es la sección de los giros, `tira.js` el ticket del diagnóstico (`diagnostico.js`), y `motor/` son los shaders (`celulares.js` y sus medidas en `formas.js`; `foto.js` para las fotos de Blender con profundidad: los lugares de los sistemas y los números de focos; `vitrina.js` para la de los trabajos; `cortos.js` (en `src/web/`) para los videos de lo que pasa en cada lugar; `cable.js` para el cerebro, el aro y la planta del final, que se dibujan solos con un mapa; `capa.js` guarda el planeta ya pintado). No lleva librerías.
- **Siempre se detiene en algo completo:** `G.paradas()` dice dónde y `rueda.js` la lleva. Un solo resorte mueve la página con el dedo, la rueda o el teclado, y lo que mueve es su scroll de verdad: buscar un texto, los enlaces y los lectores de pantalla funcionan igual. Lo que entra y sale va por tiempo, no por scroll.
- **Que vaya fluida en cualquier aparato:** al cargar se mide la tarjeta de video (`E.mideFuerza`), de ahí sale a cuántos puntos se pinta (`densidad` en `index.js`), y si se tarda se ajusta sola. Las fotos se bajan todas desde el principio, pero se suben a la tarjeta de video de una en una y con la página quieta (`fila.js`); en el teléfono solo se tienen abiertas las de tres paradas a cada lado (`ordena`). Lo que se agregue y pese, que haga fila igual.
- **Un solo expediente** (`expediente.js`): lo que se marca con «Me pasa», el nombre y el WhatsApp del ticket, y lo que se contesta en el diagnóstico son lo mismo, guardado en el aparato. Se manda en cuanto hay WhatsApp. Las letras que llenan el papel salen de `renglones.js`, igual en la queja que se imprime (`anota.js`), en el ticket y en la tira.
- **El portafolio** (`#trabajos`) es otro modo de la misma página: la clase `en-obras` esconde lo demás y `G.modo` cambia el guion.
- **Los textos** están en `textos.js`. En el HTML llevan `data-t` para que el panel los pueda cambiar; lo que va entre `*asteriscos*` sale escrito a mano (`escribe.js`).
- **Sin 3D o con «reducir movimiento»** sale la misma página quieta (`quieta.js`).
- **Para revisarla cuadro por cuadro** en desarrollo: `/web/?cuadros` deja `window.pon(segundo, pixeles)`, siempre a todo detalle. Con `?cuadros&ligero` se pinta como en un teléfono, con menos puntos al moverse.
- **Lo que se hizo con Blender y Python** vive en `herramientas/anillo/`: el planeta, las pantallas de los celulares, las letras que se estiran, los botones, la letra Soma Orbita, el logo de metal, por dónde pasa la pluma en la letra a mano y las fases de la luna. En `herramientas/3d/`: el mostrador y la impresora (`mostrador.py`), los cinco lugares (`lugares.py`) y la libreta (`libreta.py`), cada uno con su foto y su corto, los tres pasos con sus números de focos (`pasos.py`), los recibos y la llave (`pago.py`), la vitrina de los trabajos (`vitrina.py`), el cerebro de cable (`cerebro.py`), la palma (`sabila.py`, que también trae una sábila que ya no se usa), el letrero del final (`final.py`) y la utilería que comparten (`cosas.py`, `plantas.py`). Cada uno tiene su `_hojas.py`, que deja las fotos listas para la página.

### Lo que llega de ella

Los expedientes entran por un buzón que deja meter y no deja ver (`supabase/migrations/008_la_web.sql`). El navegador inventa el id; con él se escribe, se corrige y se ve ese expediente y ninguno más. Lo que escribe el equipo (`va`, `mensaje`, `demo`, `nota`) no lo toca quien lo mandó, y la nota nunca sale.

En el CRM están en «Web» (`src/crm/web.js`), aparte de los prospectos. «Pasar a prospectos» crea el negocio, la visita y los hallazgos con lo que contestó. Ahí mismo se cambian los textos y los trabajos (un solo ajuste, `web`), y un trabajo sin la palomita de que su dueño dijo que sí no sale.

El teléfono del equipo suena con `supabase/functions/aviso-web`: la base le avisa cuando entra un expediente y ella le manda el aviso cifrado a cada teléfono anotado (`src/crm/timbre.js`, `public/sw.js`).

## El CRM por dentro

- **«Para hoy» se calcula, no se captura.** `src/crm/pendientes.js` lee citas, membresías, propuestas, visitas, pagos, sistemas y tareas, y devuelve qué hay que hacer y con quién. `hacer.js` es lo que pasa al tocar su botón; `fila.js`, cómo se ve. El mismo pendiente sale en «Hoy», en Prospectos y en «Qué sigue» del expediente.
- **Guardar siempre es local y al instante.** Lo que se resuelve de un toque ofrece «Deshacer».
- **Un renglón, un botón.** Lo que no cabe va en el menú de tres puntos (`menu.js`), que en teléfono sube como hoja.
- **Nombres reservados.** `marco.js` escucha en todo el CRM `data-mas`, `data-buscar`, `data-sync` y `data-salir`: ningún otro botón puede usarlos.
- **Los diálogos viven fuera del CRM** (en `#capas`), así que sus estilos llevan `.dlg` además de `.crm`. Una página clara que está fuera del CRM y usa sus piezas lleva `.piel` («Nueva visita», la entrada, «¿Cómo te fue?» y `#/creditos`); en las negras no se usa.
- **La fachada** (`src/interno/fachada.js`) es la calle de la presentación con el negocio de verdad. De 7 de la noche a 6 de la mañana lleva la clase `de-noche`, y las reglas del papel no la tocan.
- **Sin señal.** `public/sw.js` guarda la app en el teléfono y baja la versión nueva por detrás; `src/app/instala.js` avisa cuando ya está. Las páginas del cliente no se guardan.
- **Ajustes que cambian el trabajo:** `metas`, `entrega` (los pasos que se crean al vender), `mensajes`, `dias_aviso`. Todos tienen un valor de fábrica.

## Trabajo en paralelo

- Cada quien toca solo los archivos que le tocan. Nadie edita `demo.css`, `app.css`, `soluciones.js`,
  `kit.js`, `host.js` ni archivos de otro frente.
- Nada de `git commit`, `git push` ni `npm install`.
- Servidor de desarrollo propio: `npx vite --port <puerto asignado> --strictPort`. Capturas con
  `node scripts/foto.cjs <puerto> '<ruta>' <salida.png> [ancho] [alto] [esperaMs] [clics]`.
- Antes de entregar: `node scripts/validar.mjs` sin errores en lo propio y capturas revisadas a ojo.

## Pixel art (las películas de «Hoy»)

Las cuatro fichas de «Hoy» llevan una película de pixel art con cortes de cámara. No hay imágenes: todo se dibuja con código.

- `src/crm/pixel.js` es el motor. Un cuadro es una cuadrícula de letras; cada letra es un color (`PALETA`) y el punto es transparente. Trae lo necesario para dibujar (`pon`, `caja`, `linea`, `elipse`, `sombra`, `tramos`, `gira`) y las curvas de movimiento (`suave`, `frena`, `rebota`). `registra()` da de alta una película y `proyecta()` la echa a andar en todos los `<canvas data-px>` de la página. El reloj es global: si la vista se repinta, la película sigue donde iba.
- `src/crm/reparto.js` tiene a los personajes y la utilería. Los personajes se arman por piezas (`busto`, `nuca`, `mini`) y cada plano les dice hacia dónde miran, qué cara ponen y cómo se mueven. `DALI`, `ALEX` y `PEINADOS` están arriba del archivo: ahí se les cambia el pelo, la piel o la ropa, y cambia en todas las películas.
- Cada película es un archivo con sus planos: `peli-puertas.js` (Prospectos), `peli-clientes.js` (Clientes), `peli-cobrado.js` (Cobrado) y `peli-cobro.js` (Por cobrar). `escenas.js` las registra.
- Para revisar una película cuadro por cuadro: `node scripts/hoy.cjs <puerto> <carpeta> 390 844 22 0 9999` deja una hoja `cuadros-<película>.png`.
- La guía completa para hacer una nueva (y para los trazos SVG) está en `.claude/skills/animacion-soma/SKILL.md`.
- La guía del estilo de la interfaz (piezas con volumen, formas, fichas de color, en blanco y en negro) está en `.claude/skills/ui-soma/SKILL.md`, con su hoja base y una galería.
- Dentro de la app, el trazo vivo entra por `src/core/trazo-vivo.js` (el motor es `src/core/trazo.js`, copia exacta del de la skill). El dibujo grande de «Antes de empezar» vive en `src/visita1/trazos.js`: una sola figura que cambia de forma con cada compromiso (`acuerdoVivo(svg).ir(i)`), mientras el texto entra por palabras desde `src/visita1/apertura.js`. Un `<svg class="tv">` toma la tinta y el fondo de la escena donde esté. Se revisa con `node scripts/acuerdo.cjs`.
- El prompt para construir el sistema de un cliente sale de `src/crm/prompt.js` (`promptDe`), una función pura que lee el expediente. Quién decide se guarda en `visita.datos.decisor`.
- `docs/soma-animation.html` es un documento aparte, sin dependencias: el trazo que hierve a 60 cuadros por segundo (o en treses), tres cortos de varios planos (una persona pensando, la puerta que se vuelve expediente y el cobro que se vuelve recibo), cuatro bucles y un menú de iconos. No está conectado al CRM.
- La guía para hacer animaciones así (el motor suelto, sus estilos, un ejemplo mínimo, la galería y cómo revisarlas en tiras de fotos) está en `.claude/skills/soma-animation/SKILL.md`. Su `galeria.html` es copia de `docs/soma-animation.html`.

## El lenguaje visual del CRM

«Hoy» es el modelo y todo lo demás lo sigue:

- `src/styles/hoy.css`: el encabezado de todas las secciones (título ancho, sin adornos), el sello del día y las fichas.
- `src/styles/crm-volumen.css`: lo que se levanta del papel. Botones, tarjetas, campos, encabezados de sección y las viñetas.
- `src/crm/vinetas.js`: la ilustración animada que abre cada sección (tres planos, con iris entre ellos).
- `cortina()` en `src/crm/marco.js`: la transición entre secciones, con el punto.
