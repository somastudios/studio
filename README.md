# studio

La presentación general con la cuál vamos a todos los negocios. Att. Alex

Ahora es también la herramienta completa de visita y el CRM de Soma: se prepara la visita, se presenta, se diagnostica junto con el cliente y todo queda en su expediente.

## Qué hay

| Parte | Dónde | Para qué |
|---|---|---|
| CRM | `#/crm` | Lo de todos los días. «Para hoy» dice qué toca y con quién, y cada cosa se resuelve desde ahí. También prospectos, agenda, cobranza (Membresía Soma), sistemas entregados, números y ajustes. |
| Nueva visita | `#/presala` | En la banqueta, antes de tocar la puerta: qué negocio es, de qué giro y quién va. Su fachada se pinta con lo que se escribe y abajo sale cómo abrir la plática. |
| Primera visita | `#/visita/:id` | Diez minutos, sin precios: el trato, lo que le pasa (una carta a la vez), cómo se resuelve lo que más le pesa con el sistema en su mano, lo que entendimos, la fecha y las gracias. |
| ¿Cómo te fue? | `#/visita/:id/cierre` | Al salir: cómo lo viste, en qué quedó y notas. De ahí sale lo que toca después. |
| Segunda visita | `#/visita2/:id` | Recapitulación, su sistema, precios y decisión. |
| Demos de un negocio | `#/demos?p=<id>` | Todas las demostraciones con su nombre y su giro. Cada una se abre en grande o se le manda por WhatsApp para que la pruebe en su teléfono. |
| Presentación general | `#/general` | Las diez escenas originales. No pide cuenta. |

La página pública de Soma vive aparte, en `web/`: es la que se comparte. De ahí llegan los WhatsApp y los diagnósticos, y todo cae en «Web», dentro del CRM, donde también se le cambian los textos y los trabajos.

Y lo que abre el cliente con un enlace, en su teléfono y sin cuenta:

| Página | Dónde | Cuándo se manda |
|---|---|---|
| Su página | `para/#…` | Después de la primera visita: su local, lo que más le pesa, cómo se resuelve y la fecha. Todo va dentro del enlace. |
| Su propuesta | `propuesta/#<id>` | Cuando ya hay precios: qué incluye, cómo puede pagarlo y su respuesta por WhatsApp. Necesita cuenta de equipo, porque se lee del servidor. |
| Su recibo | `recibo/#<id>` | Cada vez que paga. También es a donde regresa al pagar con tarjeta. |

## Para correrlo

```
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/: la app en un solo index.html, las tres páginas del cliente (para/, propuesta/, recibo/),
                   # app/ y sw.js para instalarla, y soma-connect.js
```

Funciona sin cuenta («Usar solo en este dispositivo») y sin internet: todo se guarda primero en el navegador. Con cuenta, se sincroniza con Supabase y lo ven todos los dispositivos del equipo. Suben solo las columnas que cambiaron: si uno mueve la etapa y otro las notas del mismo negocio, se quedan las dos cosas, aunque uno haya estado sin señal; si los dos cambian lo mismo, queda la edición más nueva. Un dato que el servidor no acepte no detiene a los demás. Las reglas están en `src/data/store.js` y `scripts/sincroniza.mjs` las prueba con las migraciones del repo corriendo en la máquina (PGlite), sin tocar la base real.

Desde el sitio publicado se instala en el teléfono como app (Ajustes → «Instalarlo en el teléfono») y abre aunque no haya señal.

## Primeros pasos

«Antes de salir a vender», arriba en «Hoy», va pidiendo esto mismo un paso a la vez y desaparece cuando ya está.

1. **Crear las cuentas.** En `#/entrar`, «Crear cuenta», con el código de equipo. La primera cuenta queda como administradora y puede cambiar el código en Ajustes → «Cuenta del equipo». Sin cuenta todo funciona menos lo que vive en el servidor: mandar propuestas y recibos por enlace, cobrar con tarjeta y compartir los datos entre los dos.
2. **Llenar lo que sale en rojo en Ajustes.** El WhatsApp de Soma (a donde contestan los dueños) y la cuenta para depositar.
3. **Instalarlo en cada teléfono**, desde el sitio publicado.
4. **Conectar Stripe (opcional).** En **Ajustes → Pagos con tarjeta** se pega la llave secreta de Stripe y se toca «Conectar Stripe». Ahí mismo está el tutorial paso a paso. La llave se comprueba contra Stripe en ese momento, se guarda cifrada en el servidor y los avisos de pago (webhook) se activan solos. Sin Stripe, el CRM sigue registrando pagos por transferencia y en efectivo.
5. **Publicarlo en otra dirección (opcional).** GitHub Pages lo publica solo con cada cambio en `main`. Si se sube `dist/` a otro hosting, esa dirección se pone en Ajustes → «Dirección pública»: con ella se arman los enlaces.

## Cómo se organiza

Todo está explicado en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): la voz de los textos y los contratos para agregar un giro, una demo o un icono. Para ubicar un archivo, una ruta o una clase está [`docs/MAPA.md`](docs/MAPA.md), que se escribe solo.

- Los textos viven en `src/content/`. Un giro es un archivo en `src/content/nichos/`.
- Una demo es un archivo en `src/demos/mod/`.
- La operación de cada negocio (sus mesas en el mapa, su equipo, su carta con minutos y sus reglas) es una sola forma de datos: `src/operacion/plantilla.js`. Se configura en el CRM (pestaña «Operación» del expediente, `src/crm/operacion.js`), se guarda en `prospectos.operacion` y la leen las demos (`ctx.op`). Las reglas de piso, sin pantalla, están en `src/operacion/logica.js`.
- La base de datos y las funciones del servidor están copiadas en `supabase/`.

## Skills

Viven en `.claude/skills/` y Claude Code las carga solas al abrir el proyecto.

Las de Soma: `ui-soma` (interfaz), `soma-animation` (trazo vivo en SVG) y `animacion-soma` (las películas y viñetas de este repo).

Las de fuera se copiaron sin cambios el 16 dic 2026, cada una con su `LICENSE`. Son solo texto: no traen scripts, hooks ni servidores.

| Skill | De dónde | Commit | Licencia | Cuándo se usa |
|---|---|---|---|---|
| `review-animations` | [emilkowalski/skills](https://github.com/emilkowalski/skills) | `8660ace` | MIT | Solo cuando se pide (`/review-animations`). Revisa el movimiento y devuelve antes, después y por qué. |
| `choreograph` | emilkowalski/skills | `8660ace` | MIT | Cuando varias piezas se mueven por el mismo toque. |
| `animation-performance` | emilkowalski/skills | `8660ace` | MIT | Cuando una animación se traba. |
| `gsap-core` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | `aed9cfd` | MIT | Al escribir GSAP. |
| `gsap-timeline` | greensock/gsap-skills | `aed9cfd` | MIT | Al secuenciar con líneas de tiempo. |
| `gsap-performance` | greensock/gsap-skills | `aed9cfd` | MIT | Al afinar GSAP. |
| `animate` | emilkowalski/skills | `8660ace` | MIT | Al construir movimiento de interfaz: si se anima, con qué curva, cuánto dura, cómo sale. |
| `improve-animations` | emilkowalski/skills | `8660ace` | MIT | Para auditar el movimiento de toda la app y dejar un plan. No toca código. |
| `emil-design-eng` | emilkowalski/skills | `8660ace` | MIT | La de gusto: los detalles de pulido de una pieza (presionar, hover, de dónde sale un menú). |
| `learn-taste` | emilkowalski/skills | `8660ace` | MIT | Solo cuando se pide (`/learn-taste`). Convierte las correcciones de una sesión en reglas escritas. |

- Para quitar una, se borra su carpeta. Para actualizarla, se vuelve a copiar la carpeta del repositorio de origen y se cambia el commit de esta tabla.
- Las cuatro últimas entraron el 16 dic. Para que `animate` no se cruce con `animacion-soma`, esta dice al principio quién manda: lo dibujado (películas, viñetas, trazo vivo) es de Soma; el movimiento de interfaz es de `animate`. En `ui-soma` §7 está el mismo orden.
- `taste-skill` (Leonxlnx, la skill de gusto más conocida) **no** se instaló: trae un hook que corre un script al final de cada turno y 40 MB de archivos, y está pensada para sitios de empresa, no para una app. Si se quiere para los sitios de clientes, se instala aparte y sabiendo que ejecuta código.
- Los veredictos de Alex se anotan en las skills de Soma: los de diseño en `ui-soma` §9 («Lo que no») y los de animación en `soma-animation` («Lo que ya se probó»).
- El porqué de cada una, la prueba y lo que no entró: [Skills de animación para Soma](https://claude.ai/artifact/1RsifGhbf4QhrDPTLx5eTQ).

## Comprobaciones

Cinco herramientas hacen el trabajo de todos los días. La forma de usarlas está en la skill `soma-coding`.

| Herramienta | Qué hace | Tarda |
|---|---|---|
| `node scripts/ojo.cjs v1:trato crm` | Enseña cualquier pantalla en laptop y teléfono, sin recorrer la app. Varias de un jalón, o una animación cuadro por cuadro con `--t` | 2 s por pantalla |
| `node scripts/cambio.cjs` | Dice qué pantallas se ven distinto que en el último commit y las enseña antes y después. `--prueba` revisa que las fotos se repitan | 15 s la visita, 40 s todo |
| `node scripts/listo.mjs` | Corre las comprobaciones que tocan, en paralelo: `rapido`, `todo` o un grupo (`visita`, `visita2`, `intro`, `para`, `demos`, `crm`). Lo que ya pasó con el mismo código no se repite | 55 s todo |
| `node scripts/entrega.mjs mensaje.txt` | Revisa, compila, hace el commit y sube la rama y `main`. Con `--ensayo` solo dice qué haría | 1 comando |
| `node scripts/mapa.mjs` | Escribe [`docs/MAPA.md`](docs/MAPA.md): rutas, archivos, estilos, guiones y skills | 0.1 s |

Los guiones de navegador comparten `scripts/lib/soma.cjs`. Ahí está el reloj que se adelanta a mano: en vez de esperar a que acabe cada animación, el guion adelanta el reloj de la página y llega al mismo lugar en décimas de segundo.

Cada guion también se puede correr suelto:

```
node scripts/validar.mjs               # contenido: giros, rutas, iconos y demos
node scripts/operacion.mjs             # las reglas de piso: agotados, turno, mesas, propinas, cierre
node scripts/humo.cjs <puerto>         # abre todas las demos y arranca una visita en cada giro
node scripts/configurador.cjs <puerto> <carpeta>  # el configurador de operación, de punta a punta en el navegador
node scripts/recorrido.cjs <puerto> <carpeta>   # recorre una primera visita completa con capturas
node scripts/visita2.cjs <puerto> <carpeta>     # recorre la segunda visita
node scripts/crm.cjs <puerto> <carpeta>         # captura cada pantalla del CRM con datos de ejemplo
node scripts/crm-flujo.cjs <puerto> [carpeta/] [caso…]   # usa el CRM a clics, como en un día de trabajo: 33 casos en teléfono y laptop
node scripts/ancho.cjs <puerto> [anchos]       # busca desplazamiento de lado en el CRM, en seis anchos
npx vite build && node scripts/sin-senal.cjs   # abre sin señal y avisa cuando hay versión nueva
node scripts/sincroniza.mjs                    # dos dispositivos con cuenta contra un Postgres de verdad: que a nadie se le pierda nada
node scripts/funciones.mjs                     # las funciones de Supabase tal como están en el repo: cuentas, conector de Claude, sistemas entregados y cobros con un Stripe de mentira
npx vite build && node scripts/sin-almacen.cjs # la app donde el navegador no deja guardar nada
node scripts/acuerdo.cjs <puerto> <carpeta>     # «Antes de empezar»: cada compromiso y el dibujo cuadro por cuadro
node scripts/intro.cjs <puerto> <carpeta> [ancho] [alto]  # la intro de la portada, cuadro por cuadro
node scripts/local.cjs <puerto> <carpeta> [qué] [--giro bar]   # «Por dentro» en la lámina, cuadro por cuadro; con `fps` mide la fluidez
node scripts/escenas.cjs <puerto> <carpeta> --giro bar [ya]   # todas las escenas de un local en una hoja, en unos 4 s; `ya` son las resueltas
node scripts/importa.mjs   # deja al día los `import` de las escenas y avisa de lo que nadie declara (Vite no lo dice)
node scripts/video.cjs <estado> <salida.mp4> --dur 12 --pasos "0.5:ArrowRight"   # graba un pedazo en video
node scripts/para.cjs <puerto> [carpeta]        # la página del dueño: 10 casos en 5 tamaños
node scripts/propuesta.cjs <puerto> [carpeta]   # la propuesta por enlace, con los casos raros: vencida, sin precios, sin señal
node scripts/recibo.cjs <puerto> [carpeta]      # el recibo, y el pago con tarjeta que se confirma mientras espera
node scripts/manos.cjs <puerto> <salida.png> [giro…]   # de cerca, el final: la mano que le da la vuelta al celular y lo enseña
node scripts/celulares.cjs <puerto> <salida.png> [giro…]   # de cerca, toda mano que trae un celular durante las escenas (los encuentra solo)
node scripts/iconos-app.cjs                     # vuelve a sacar los iconos con los que se instala en el teléfono
node scripts/tarjetas.cjs [cual] [puerto]  # vuelve a sacar las imágenes que arma WhatsApp con un enlace: para, propuesta y recibo (public/<cual>/tarjeta.png)
node scripts/portada.cjs <puerto> <carpeta> [negocio]   # la portada en sus dos tiempos y el cambio entre ellos
```

Las que llevan `<puerto>` necesitan el servidor de desarrollo corriendo ahí.

## Cómo probar todo

Sin cuenta se puede recorrer todo: en la pantalla de entrada, «Usar solo en este dispositivo» (o «Probar sin cuenta» si el navegador no deja guardar datos; en ese caso lo que registres se borra al cerrar).

1. **Anotar un negocio.** En «Hoy» o en Prospectos, «Anotar un negocio»: su nombre, una foto y dónde está. El giro lo propone solo por el nombre.
2. **Nueva visita.** El botón negro del menú. Elige el negocio y quién va: su fachada aparece pintada y abajo sale la frase para abrir y en qué fijarse. «Empezar».
3. **Primera visita.** Se avanza con las flechas ← →, con un toque o con el botón de la pantalla.
   - *Portada*: espera en bucle; un toque corre la intro y llega el cartel de Soma, y otro lo cambia por el nombre del negocio.
   - *El trato*: que hoy no se vende nada.
   - *Lo que le pasa*: se entra a su local y cada pregunta es una escena. «Sí», «A veces» o «No». Al final escoge lo que más le pesa y cada cuánto le pasa.
   - *Cómo se resuelve*: una pregunta de sí o no y la misma escena ya sin el problema, con el sistema de verdad en la mano de su gente, listo para tocarse.
   - *Lo que entendimos*, *El siguiente paso* (la fecha y quién decide) y *Gracias*, que lleva a «¿Cómo te fue?».
4. **Para hoy.** De vuelta en el CRM, «Hoy» ya sabe qué sigue: mandarle su página, preparar la propuesta o llevar la segunda visita. Cada renglón trae el botón que lo resuelve.
5. **Propuesta y segunda visita.** En el expediente, pestaña *Propuesta*: precios, qué incluye y la demo. Se presenta en persona o se manda por enlace. «¿Qué contestó?» anota la respuesta; si dijo que sí, se crean su membresía y su lista de entrega.
6. **Cobranza.** «Registrar un pago» o «Ya pagó». Al guardar ofrece mandar el recibo por WhatsApp.
7. **Sistemas.** «Agregar un sistema», luego «Conectar» (la línea para pegar) y «Accesos» (necesita sesión iniciada). El que deja de avisar sale en «Para hoy».
8. **Construir.** En el expediente está el prompt para Claude, armado con lo que dijo el cliente; arriba avisa qué falta antes de construir.

Durante una presentación: `M` abre el índice, `F` pantalla completa, `D` abre la demo de la ruta en la que estás, `Escape` dos veces sale.

## Pendientes

`node scripts/validar.mjs` lista el contenido que falta. Lo demás está aquí.

**Contenido**
- [ ] Giros que faltan: panadería, taller mecánico, lavandería, autolavado, despacho e inmobiliaria. No urgen: mientras tanto, «Otro giro» los cubre con problemas generales.
- [x] Demos: las 52 pantallas del catálogo existen (22 módulos en `src/demos/mod/`). Toda solución que se propone tiene «Ver cómo funciona». `node scripts/demos.cjs <puerto> <carpeta> [giros] [módulos]` las fotografía por giro, y `node scripts/humo.cjs <puerto>` abre todas en tres giros buscando errores. Ojo: `humo.cjs` y `configurador.cjs` necesitan el servidor de desarrollo recién levantado. Si Vite ya recargó en caliente `src/data/store.js`, la prueba carga un segundo almacén, las visitas salen vacías y tarda más de diez minutos en fallar.
- [x] Copywriting de las dos visitas (`src/content/visita.js`), el CRM, la presala y la entrada: ya están en la voz nueva (ver «Voz» en `docs/ARQUITECTURA.md`).
- [x] Copywriting del CRM, la presala, las dos visitas y la presentación general: revisado con la skill `soma-copywriting`.
- [ ] Copywriting que falta revisar con la skill: el catálogo de soluciones (`src/content/soluciones.js`), los 22 giros (`src/content/nichos/`) y los textos dentro de las demos. Ahí está el conocimiento de cada giro: se lee con calma antes de reescribir.
- [ ] Espacios en construcción de la presentación (`src/visita1/espacios.js`): «Trabajo real», «Quien ya lo usa» y «Después del sí». Están apagados (`ESPACIOS_EN_OBRA = false` en `src/config.js`) para que no salgan frente a un cliente. Cuando haya fotos, video y casos reales se llenan y se vuelven a prender.

**Pulido**
- [x] CRM, primera pasada: navegación con iconos boil vivos y el punto azul como cursor, emblemas con datos reales que se dibujan al entrar a cada sección, pestañas con subrayado que se desliza, cifras que cuentan y vista de celular con barra inferior.
- [x] CRM, animaciones: la cortina del punto entre secciones, una viñeta SVG de tres planos por sección y las cuatro películas de pixel art en «Hoy». El diseño de «Hoy» ya está en todo el CRM.
- [x] **El CRM, listo para salir a vender (22 dic).** «Para hoy» se arma solo con lo que ya está anotado (`src/crm/pendientes.js`) y cada cosa se resuelve de un toque (`hacer.js`), con deshacer. Anotar un negocio en diez segundos con foto y ubicación, y salir a visitar con la ruta del más cercano al más lejano. El expediente enseña en qué va, qué sigue, su página, sus fotos, lo que dijo y su lista de entrega. Prospectos, agenda, cobranza, sistemas y ajustes en renglones que se leen de una mirada. Buscador con Ctrl K, números que se leen en una frase, copia de todo para Excel y app instalable que abre sin señal. Se comprueba a clics con `node scripts/crm-flujo.cjs`.
- [x] **Recibos (22 dic).** Un solo dibujo (`src/recibo/papel.js`) para la página que abre el cliente, la vista previa y la imagen. El papel sale de la impresora y el punto deja el sello. Con tarjeta, la página espera a que Stripe confirme y se sella sola.
- [x] **La propuesta por enlace (22 dic).** `propuesta/`: su fachada, qué incluye, cómo puede pagarlo y su respuesta por WhatsApp, con lo que eligió ya escrito. Reglas en `src/crm/propuesta.js`.
- [x] **Demos de cada negocio (22 dic).** `src/crm/demos.js`: el catálogo con su nombre y su giro, lo que le sirve por lo que dijo primero, y se manda por WhatsApp.
- [x] **La operación fuera de la comida (22 dic).** En una barbería hay sillas y barberos, y en una ferretería mostrador y anaqueles: las palabras salen de `src/operacion/palabras.js` y las reglas que no aplican no se enseñan.
- [x] **La fachada en «Nueva visita», la entrada y «¿Cómo te fue?» (22 dic).** `src/interno/fachada.js` usa la calle de la presentación con el negocio de verdad; de noche sale de noche.
- [x] «Antes de empezar» en grande: se ve un compromiso a la vez, el texto entra por palabras y un dibujo de trazo vivo, de media pantalla, se transforma de uno a otro: etiqueta, reloj, globo (`src/visita1/trazos.js`). Es el modelo para las demás escenas.
- [x] Trazo vivo en las dos visitas (`src/visita1/trazos-escenas.js`), segunda vuelta: «Primero el problema» es un corto de tres planos (la lupa, lo que ve la lente, la grieta marcada); «Lo que suele pasar» es un carrete que se enreda en una madeja con cada problema; en «Lo que entendimos» y «Lo que nos contó» la madeja cae sobre la ficha real y cada hilo se vuelve una fila, con sello al final; «Antes de cerrar» es una libreta con mano y lápiz que anota cada respuesta; «Alcance» se construye pieza por pieza con cámara; «Cómo trabajamos» tiene una figura por paso. El dueño solo aparece en «Antes de empezar» y «Su decisión». Cada lámina se fotografía con `node scripts/escena.cjs <puerto> <carpeta> <escena>`.
- [x] Cortos de portada para las seis familias de giro (`src/visita1/cortos-giro.js`, `node scripts/cortos.cjs <puerto> <salida.png>`). El remate es el mismo en todas (toca la tableta y presume); falta darle uno propio a cada familia.
- [ ] Animaciones de las visitas: la tercera vuelta está hecha y falta el veredicto de Alex. Lo que apruebe entra a la galería (`docs/soma-animation.html`) y se anota en la skill `soma-animation`, sección «Lo que ya se probó». En celular, «El siguiente paso» se desplaza y el dibujo de la cita deja de verse mientras se teclea: falta decidir si se queda fijo arriba.
- [x] Piezas de las visitas con UI Soma: píldoras, días, formas de pago y opciones levantadas del papel (al final de `src/styles/visita.css`). Faltan las filas de problemas y los selectores sí/no.
- [x] Tercera vuelta de la primera visita (28 y 29 nov), lámina por lámina: la etiqueta de «Hoy no vendemos nada» se parte de verdad; Alex actúa «Usted marca el ritmo» y «Puede decir que no»; «Primero el problema» usa el local del giro del cliente y por la grieta se van monedas; la madeja de «Lo que suele pasar» tiene más niveles y viaja en el pie durante el diagnóstico (`src/visita1/hilo.js`), donde todo se contesta con teclado (`S`, `N`, `I`, `X`, `D`); «Cómo trabajamos» son cinco pasos con historia; «El siguiente paso» es una cita que se llena con cada dato (`citaViva`). Rojo es el problema y azul es Soma.
- [x] «¿Por dónde empezamos?»: la lámina de alcance pregunta por lo más urgente, lo que marcó hoy o toda la operación, y sugiere según cuántos problemas marcó. Por dentro se guarda el nivel (Essential, Advanced, Enterprise) para cotizar. La membresía va primero.
- [x] «Hacerlo suyo» (`src/crm/cobranza.js`, `dlgHacerloSuyo`): quien paga membresía puede comprar su sistema. Se le toma a cuenta 50% de lo pagado, sin pasar de 40% del precio de contado, y la compra incluye 12 meses de hospedaje y soporte. Los tres números se cambian en Ajustes, en «Cobro». El aviso de renovación lleva el enlace de pago con tarjeta cuando ya existe uno pendiente.
- [x] «Antes de cerrar» aprende (`src/visita1/sugerencias.js`): con cinco o más visitas guardadas de un giro sugiere lo que suele ir junto con lo que el cliente ya marcó; con menos, sigue la regla de antes. La cifra («le pasa a 8 de cada 10…») solo sale con diez visitas o más.
- [x] Diagnóstico, una cosa a la vez (`src/visita1/diagnostico.js`): una pregunta de sí o no, luego una sola propuesta, y al aceptarla se pasa al siguiente problema. Lo que el cliente ya eligió para otro problema no se le vuelve a ofrecer (`E.rutas` y `E.dichoEnOtros` en `src/visita1/estado.js`): sale como «Ya lo tiene, es la misma pieza», y el pie cuenta cuántas piezas resuelven cuántos problemas. Teclas: `S`/`N`, `I`, `O`, `D` y flechas.
- [x] Que contar no cueste: la lámina 3 dice que marcar no compromete; «¿Por dónde empezamos?» son tres preguntas (cuál le urge más, cuánto de entrada, cómo tenerlo), sugiere siempre empezar por uno y ya no pide presupuesto. El problema urgente se guarda en `visita.datos.urgente` y llega al prompt de construcción. La tarjeta solo se ofrece en la segunda visita si Stripe está conectado.
- [x] Demos con UI Soma, copiado de la skill: `src/styles/demo-soma.css` pone las piezas de `ui-soma/base.css` sobre el kit `dk-` y las 52 pantallas lo heredan. El acento es el color del giro. Reglas que cuida la hoja: un solo botón principal por pantalla (lo repetido en renglones y tableros va sin canto), radios 16, 22 y 26, y ningún fondo en blanco puro. Para revisarlas: `node scripts/demos.cjs <puerto> <carpeta>`.
- [x] Soma a la práctica (12 dic), con lo que contó quien ha trabajado de mesero, ayudante, cocina y barra. **La operación se configura por negocio** en el CRM y las demos la usan: mapa de mesas que se arma arrastrando, equipo con rol, carta pegada como texto (estación y minutos salen por categoría) y reglas. **Demos de piso** (59 en total): `cocina/agotados`, `salon/mapa`, `salon/apoyo`, `comandero/cuenta`, `caja/propinas`, `tareas/cierre`, `tareas/reconocimientos`, y mejoradas `comandero/mesas`, `cocina/cola`, `cocina/avisos` y `caja/corte`. **Textos**: restaurante y bar reescritos alrededor de organización, comunicación entre cocina, barra y meseros, y stock; nueve soluciones nuevas en el catálogo.
- [x] `supabase/migrations/004_operacion.sql` aplicada en «SOMA CRM» (12 dic). **Supabase duerme los proyectos que llevan días sin uso**: mientras duerme, el editor de SQL y el conector de Supabase contestan `password authentication failed for user "postgres"` (no es la contraseña), y la API contesta con un error 526 durante unos 40 segundos. Se despierta con cualquier petición a la API: abrir el CRM y entrar basta. La app ya lo aguanta sola (`src/app/sesion.js`, `despertar`): al entrar dice que el servidor está despertando y reintenta, y la sincronización reintenta cada 12 segundos hasta que contesta.
- [x] Fotos en las demos que ve el cliente del negocio (12 dic): menú, tienda, catálogo por WhatsApp, pedido desde la mesa, página y ficha de Google. Viven en `src/demos/fotos/*.webp` y se eligen por cómo empieza el nombre del producto (`src/demos/fotos.js`), así que también le tocan a la carta que se configura en el CRM. Un ingrediente no decide la foto: una «Hamburguesa con guacamole» no es guacamole, y un nombre que no se reconoce se queda con su dibujo en lugar de una foto parecida (`node scripts/fotos.mjs` lo prueba). Una pantalla usa fotos solo si a dos de cada tres productos les toca; si no, se queda con el dibujo. Son de Wikimedia Commons, con licencia libre: el autor y la licencia de cada una están en `src/demos/fotos/creditos.json` y se ven en `#/creditos`. En la página del negocio cada foto va en un recuadro de tres por dos, para que el platillo se reconozca. Hoy cubren restaurante (los 14 productos de muestra).
- [ ] Fotos para bar, cafetería y taquería. Las reglas ya están en `src/demos/fotos.js`: basta poner el `.webp` con el nombre de la regla (`margarita`, `latte`, `tacos-pastor`…) y su crédito en `creditos.json`. Wikimedia frena las descargas automáticas que no se identifican con un contacto («robot policy»): o se bajan con un contacto de Soma en el agente de usuario, o mejor, se usan fotos propias.
- [ ] Que el dueño suba sus propias fotos (del lugar y de cada platillo) en «Operación»: las de muestra son para la demo; las suyas son las que venden.
- [ ] Probar las demos de piso con un restaurante real configurado (su mapa, su carta) y anotar qué falta. Pendientes conocidos: el botón de apoyo no se ha probado con meseros de verdad; juntar mesas vive en el mapa del encargado, todavía no en el celular del mesero.
- [ ] Animaciones como la galería, lámina por lámina. Hecha la muestra en «Antes de empezar»: el dibujo vive en una `.lamina` hundida, los estilos son `src/core/trazo.css` (copia sin cambios de la skill, encerrada en `.lamina` desde `src/core/trazo-vivo.js`) y abajo va la pista con un riel por plano. Falta el veredicto de Alex para pasar las otras láminas y quitar la copia adaptada (`.tv .ln` y compañía) de `visita.css`.
- [x] Conector «Soma CRM» (`supabase/functions/mcp/`, `supabase/migrations/003_conector_claude.sql`, sección «Claude» en Ajustes): instalado en el proyecto «SOMA CRM» de la organización SOMA (6 dic) y probado contra el servidor real (rechaza llaves malas, lista sus acciones, agrega sin duplicar, da el resumen). Ninguna acción borra. Falta lo que solo puede hacer el equipo: iniciar sesión, generar la dirección en Ajustes → Claude → «Conectar con Claude» y agregarla como conector personalizado en claude.ai/customize/connectors. Las seis funciones (`unirse`, `cobro`, `connect`, `stripe-config`, `stripe-webhook`, `mcp`) se despliegan sin verificación de JWT porque cada una comprueba por dentro a quien la llama. Prueba local de las seis: `node scripts/funciones.mjs`.
- [x] Cinco animaciones más (29 nov), sin veredicto de Alex todavía: en el pie, cada solución aceptada es un aro y la misma pieza amarra varios renglones (`src/visita1/hilo.js`); en «¿Cuál le urge más?» los problemas cuelgan como hilos y el elegido se tensa (`urgeVivo`); en «Lo que entendimos» un lazo azul une los renglones que comparten pieza (`lazosVivos`); en la segunda visita regresa la cita ya sellada; y cada demo entra con un aro de trazo (`entrada` en `src/demos/host.js`).
- [x] Hoja general: `node scripts/hoja.cjs <puerto> <carpeta> [1|2] [tamaños]` recorre una visita en siete tamaños y marca lo que se sale.
- [x] **La visita corta (16 dic).** La primera visita pasó de once láminas a siete y está pensada para diez minutos, con lo que marcó Alex al revisarla. El porqué de cada decisión, qué decir en la puerta y las respuestas a las objeciones están en el [Plan de la visita](https://claude.ai/artifact/Qm71iGZChY8i8BWXpjPsYc). En el código: `src/visita1/expres.js` (el trato y las cartas), `diagnostico.js` (solo lo que más le pesa, con la pantalla real del sistema al lado: `montarDemo`), `cierre.js` (lo que entendimos, la fecha en una semana, las gracias con quién atendió) y `MINUTOS_VISITA` en `src/config.js` (el reloj de la esquina, que corre desde las cartas). Las cartas se ordenan solas con cinco visitas de un giro (`ordenCartas` en `sugerencias.js`). Cada cuánto le pasa se guarda en `visita.datos.frecuencia` y sale como etiqueta del hallazgo.
- [ ] De la visita vieja sigue en el repo, sin usarse: `acuerdo` y `suele` (`apertura.js`), `ronda` y `alcance` (`cierre.js`), `hilo.js`, y sus dibujos en `trazos.js` y `trazos-escenas.js`. Se borran cuando Alex dé por buena la visita corta; `scripts/acuerdo.cjs` y `scripts/escena.cjs` todavía apuntan a esas láminas.
- [ ] Sonido de Soma: en la página «Sonidos de Soma» (https://claude.ai/artifact/U7s1uvdC8fgfNKULzqL6mr) quedó marcado el juego cristal con la melodía suelta (21 dic) y así está puesto; falta que Alex confirme que es su elección y no solo el último que oyó, o que mande los suyos. Lo que elija se lee de su base (`eleccion/actual`) y se copia a `src/content/sonidos.js`. Ya está conectado y viene apagado: se prende con la bocina de la esquina o con la tecla V. Falta oírlo en la tableta.
  - `src/core/sonido-recetas.js` sintetiza los 18 sonidos en tres juegos (madera, burbuja, cristal); `src/core/sonido.js` los toca. En una línea de tiempo: `sonido.al(tl, segundo, 'fachada')`.
  - `node scripts/sonidos.mjs --a <carpeta>` los mide (chasquidos, volumen, afinación, cuánto pierden en la bocina de una tableta) y los exporta en WAV y MIDI.
  - `node scripts/video.cjs … --sonido madera` graba con audio (madera, burbuja o cristal) y deja junto la hoja de tiempos. `node sonido/arma.mjs <carpeta>` arma la página con esos clips.
- [x] **La intro: «Cuesta arriba» (22 dic).** Un solo plano, sin cortes: un dueño sube una calle empedrada jalando con cuatro hilos lo que trae cargando (caja, reloj, tickets, teléfono), resbala y vuelve a empezar, en bucle, con «Toque la pantalla» abajo. El toque trae al punto azul: suelta el nudo, el nudo se vuelve el aro de Soma, el pueblo se endereza y todo termina en el cartel. Va por capas (`src/visita1/intro.js`): lo quieto se dibuja una vez y solo se mueve con transform; por eso corre parejo en teléfono. El pueblo (cuadras, cerro, empedrado, papel picado) está en `pueblo.js` y también sale en la despedida. Con movimiento reducido sale el cartel directo. Se revisa con `node scripts/intro.cjs <puerto> <carpeta> [ancho] [alto]`. La versión del 16 dic («Lo que lo detiene») se retiró.
- [x] **La despedida: «La cortina» (22 dic).** En «Gracias» sale el negocio de quien los recibió, de noche. El dueño y su gente dicen adiós, el punto baja la cortina en tres tirones (el dueño se agacha y se acuesta con tal de seguir saludando), se clava al centro con su aro y de ahí cuelga un letrero azul: «Volvemos el jueves 24 a las 10 am». Si quedaron por mensaje dice «Volvemos pronto» y en la segunda visita «Hasta pronto» (los textos están en `letrero`, en `V1.cierre` y `V2.cierre`). Al final se prende la ventana de arriba y el dueño ya está en su casa con su café. Funciona con los 22 giros: cambian el toldo, lo pintado en la fachada, el rótulo y quién ayuda (`propio` y `AYUDA` en `src/visita1/cortina.js`). Con el procesador frenado 4 veces y sin tarjeta gráfica: entre 32 y 49 cuadros por segundo en laptop y entre 43 y 59 en celular. Se revisa con `node scripts/ojo.cjs v1:adios --tecla ArrowRight --t 1.4,2.2,3.1,4.5,6`, y ya terminada con `v1:gracias-cita` y `v1:gracias-mensaje`.
- [ ] De la intro falta: el veredicto de Alex, verla en la tableta que van a llevar, probarla con Toro y tres gerentes (que miren hasta el cartel, toquen cuando se les pide y comenten o sonrían) y montarla en la presentación general (`src/scenes/00-portada.js`). De la despedida falta lo mismo: su veredicto y verla en la tableta.
- [x] **«Por dentro» (21 dic).** Las cartas del restaurante (`src/visita1/local.js` y `local-comida.js`): la fachada con el nombre del negocio se abre, y las siete preguntas son siete escenas en cuatro cuartos. Fluidez medida con el procesador frenado 4 veces: 48 cuadros por segundo en una escena y 42 con todo el local a la vista (la intro da 61 en la misma prueba).
- [x] **El problema, ya resuelto (21 dic).** En el diagnóstico de los giros con local, la pregunta va con su escena amarrada a un lado. Al pasar a la propuesta el punto suelta el hilo, la luz parpadea y es la misma gente en el mismo cuarto, ya sin el problema; alguien enseña su celular (o su tableta, si la solución corre en una), la cámara se mete y ese aparato ya es el sistema de verdad, listo para tocarse. Dura 5 s y se salta con → o con un toque. Cada escena resuelta está en `src/visita1/local-resuelto.js`, la gente y las cosas que comparten en `local-piezas.js`, y la película en `estrena()` de `diagnostico.js`. Se revisa con `node scripts/ojo.cjs v1:problema=<id> --tecla ArrowRight --t 0.8,2.4,3.9,5.6`.
- [x] **Bar, cafetería y taquería por dentro (22 dic).** `local-bar.js`, `local-cafeteria.js` y `local-taqueria.js`, cada uno con sus cuartos, su fachada, su gente (`local-gente.js`), una escena por problema frecuente y su versión resuelta (`…-resuelto.js`). Se registran en `local-giros.js`. La taquería no abre en dos hojas: sube como cortina de negocio (`CORTINA`). Con el procesador frenado 4 veces: bar de 40 a 48 cuadros por segundo, cafetería de 36 a 47 y taquería de 31 a 42; con todo el local a la vista, 33, 35 y 38. Dos corridas de la misma escena varían unos 5 cuadros.
- [x] **Los otros 18 giros por dentro (22 dic).** Comparten doce escenas (diez en `local-negocio.js` y dos en `local-comunes.js`) vestidas con su gente, su mueble y su producto. Se revisan los 22 de una vez con `node scripts/locales.cjs 5180`.
- [x] **El link para el dueño (22 dic).** `para/` arma una página con su nombre, lo que contó y su local ya sin esos problemas. Todo viaja en la dirección, después del `#`: no pasa por ningún servidor.
- [x] **«Hoy no vendemos nada», «Esto entendimos» y «El siguiente paso» (22 dic).** La llegada de día (`llegada.js`), su local vivo con lo que contó (`repaso.js`) y la azotea de noche donde cada respuesta deja algo (`azotea.js`).
- [ ] De todo lo anterior falta: el veredicto de Alex y verlo en la tableta que van a llevar.
- [x] Las ocho escenas que se perdieron el 22 de diciembre al reemplazarse la máquina, dibujadas otra vez en `src/visita1/local-negocio-mas.js`: se acaba en la oficina, mercancía que nadie compra, entregas, falta dinero, cotizar tarda, busca una talla, se cuela y se lleva a los clientes. Cada una con su versión resuelta.
- [x] La mano que sostiene un celular (22 dic): el pulgar sale de lado y dobla sobre la orilla, y los dedos asoman por el otro lado. Es la misma pieza en todos los dibujos (`src/core/trazo.js`) y se revisa con `scripts/manos.cjs`.
- [x] Una sola mano por celular (22 dic): el aparato trae la suya (dorso, palma y manga) y el brazo llega sin puño hasta la muñeca (`traeCel` y `ensena`, en `src/visita1/local-piezas.js`). Antes se encimaban dos en 16 escenas y en «Formas de pago». Al voltearlo gira el aparato, la mano se queda entera.
- [x] El servidor real, al día con el repo (22 dic): `006_lo_del_servidor_cuenta.sql` aplicada (el pago que confirma Stripe y lo que mueve Claude cuentan aunque un teléfono traiga la hora adelantada) y `mcp` 1.2.0 desplegada (busca sin fijarse en acentos y pasa de mil negocios). Comprobado ahí mismo con una prueba que se deshace sola.
- [x] Demos (22 dic): el título va solo, sin la barrita de color; la etiqueta de alerta va sólida cuando su tarjeta es del mismo color («Cuenta», «Vencido», «Aquí se pierde»); y en la agenda la línea de «ahora» pasa por detrás de las citas.
- [x] **La segunda visita, con el mismo trato que la primera (22 dic).** Letra grande, una cosa a la vez y un lugar vivo detrás de cada lámina: «Lo que nos contó» y «Su sistema» en su propio local (el aparato de verdad sale de la mano de su gente y se toca ahí mismo), «Cómo se paga» en la azotea de día, «Formas de pago» en la banqueta y «Su decisión» con su rótulo que se prende. Si la tableta se recarga, abre en la misma lámina. Cada giro se revisa con `node scripts/sistema.cjs 5180`.
- [ ] Capturas de Intensity (el sistema de Soma que ya funciona) para prender la lámina «Quién ya lo usa». Sin fotos reales no se llena.
- [x] Investigación de skills de animación (16 dic): doce repositorios revisados (siete leídos completos), las tres mejores probadas sobre el comandero y seis instaladas (ver «Skills»). La de mejor criterio es la de Emil Kowalski.
- [x] Skill que construye animaciones de interfaz: `animate` + `improve-animations` de Emil, con la línea de orden en `animacion-soma` (16 dic). También la de gusto, `emil-design-eng`, y `learn-taste`.
- [x] Los nueve hallazgos de la revisión de movimiento en las demos y en `fx.js` (22 dic). Los dos últimos: la barra de avance se recorre en vez de cambiar de ancho, y lo que entra en fila ya no lleva el mismo hueco entre uno y otro.
- [x] Vista en celular y en vertical: la primera visita se revisa con `node scripts/recorrido.cjs <puerto> <carpeta> restaurante 390 800`. En vertical las láminas dejan libre el pie y lo que no cabe se desplaza. De la segunda visita solo se revisó «Cómo se paga».

**Por probar con cuenta real** (no se pudo desde el entorno donde se construyó)
- [ ] Crear cuenta con el código de equipo e iniciar sesión.
- [ ] Sincronización entre dos dispositivos.
- [ ] Mandar una propuesta y un recibo por enlace a un teléfono de verdad, y ver la imagen que arma WhatsApp.
- [ ] Guardar y ver una contraseña en «Accesos».
- [ ] Grabación de audio de una visita y su reproducción en el expediente.
- [ ] Enlace de pago con tarjeta (requiere conectar Stripe, ver «Primeros pasos»).
- [ ] Soma Connect en un sistema real: señal de vida, aviso de vencimiento y pausa.
- [ ] Instalar la app en un iPhone y en un Android, y abrirla sin señal.

**Antes de usarlo con clientes**
- [ ] Llenar Ajustes (WhatsApp de Soma y cuenta para depositar) y revisar los mensajes, las metas y los pasos de entrega: los que vienen puestos son una propuesta.
- [ ] Definir precios y política de la Membresía Soma.
- [ ] Un dominio propio, si se quiere que los enlaces no digan `github.io`.
