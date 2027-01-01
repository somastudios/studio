---
name: soma-animation
description: Hace animaciones SVG con el «trazo vivo» de Soma, líneas que tiemblan como dibujadas a mano (boil) y se calculan en cada cuadro a 60 fps, sin librerías. Úsala cuando pidan una animación dibujada a mano, un estado animado (cargando, vacío, éxito, sin resultados), un corto con escenas o planos, un morph entre formas, un personaje o una mano animados, iconos que hierven, «trazo vivo», «soma animation», «boil a 60 fps» o «como las animaciones de Claude». Trae el motor (trazo.js), sus estilos (trazo.css), un ejemplo mínimo, una galería con tres cortos completos y un script para revisar cuadro por cuadro. Para películas de pixel art o las viñetas del CRM de Soma, eso es la skill animacion-soma.
---

# Soma animation · trazo vivo

Animaciones de línea, hechas con código, que se ven dibujadas a mano. La línea tiembla todo el tiempo (el hervor), hay un bloque gris fuera de registro detrás de cada pieza y un punto azul que hace de personaje. Corren a 60 cuadros por segundo y no usan ninguna librería.

Lo que las hace buenas no es el temblor: es que **le pasa algo a alguien y que las cosas tienen peso**. La sección 5 es la importante, y empieza por lo que ya se probó con Alex: qué gustó, qué no y por qué.

## 1. Archivos

| Archivo | Para qué |
|---|---|
| `trazo.js` | El motor. Se carga con un `<script>` y deja todo en `window.Trazo`. |
| `trazo.css` | Los estilos del dibujo y sus seis colores, en claro y en oscuro. |
| `ejemplo.html` | Lo mínimo que funciona: un bucle y un corto de dos planos. Empieza copiándolo. |
| `galeria.html` | La referencia completa, en un solo archivo: tres cortos de tres planos (una persona que piensa, una puerta que se vuelve expediente, un cobro que se vuelve recibo), cuatro bucles, una libreta que responde a un formulario e iconos. Lee el corto que más se parezca a lo que vas a hacer antes de escribir. |
| `reparto.js` | Las personas: `persona` (Alex), `gente` (cualquier otra), `actua` para ponerlas en una pose y `mezclaPose` para pasar de una pose a otra. Se carga después de `trazo.js` y deja todo en `window.Reparto`. |
| `scripts/tira.cjs` | Detiene la animación en varios instantes y junta las fotos en una hoja. Es la única manera de revisarla. |

## 2. Empezar

```html
<link rel="stylesheet" href="trazo.css">
<div class="lamina"><svg id="lienzo" viewBox="0 0 160 120"></svg></div>
<script src="trazo.js"></script>
<script>
  const { P, T, G, monta, tramo, suave, rebota, pon, traza, punto } = Trazo
  monta(document.querySelector('#lienzo'), {
    dur: 4,            // segundos que dura el bucle
    cartel: 2.4,       // el instante que se muestra si la persona pidió menos movimiento
    svg: () =>         // el dibujo, una sola vez
      T(P.rect(49, 31, 72, 70, 8), { cls: 'blq' }) +        // el bloque gris, corrido 5
      T(P.rect(44, 26, 72, 70, 8), { cls: 'ln tapa' }) +    // la pieza
      T(P.linea(56, 58, 104, 58), { cls: 'ln fino tz', n: 'renglon' }) +
      punto(4.6),
    paso(q, t) {       // lo que cambia con el tiempo t, en cada cuadro
      traza(q('renglon'), suave(tramo(t, 0.4, 1.2)))
      pon(q('pt'), { x: 104, y: 84, sx: rebota(tramo(t, 1.3, 1.6)) })
    },
  })
</script>
```

Tres ideas sostienen todo:

1. **Una forma es una lista de puntos**, no un `d` fijo. `T(forma)` la vuelve un trazo vivo y el motor la redibuja en cada cuadro.
2. **Una escena es una función del tiempo.** `paso(q, t)` recibe los segundos y coloca todo. No hay estados guardados ni líneas de tiempo: por eso se puede detener en cualquier instante con `Trazo.fija(2.5)`.
3. **`q('nombre')`** devuelve el elemento que se creó con `n: 'nombre'` (o con `G('nombre', …)`). Los nombres son únicos dentro de cada `<svg>`.

## 3. El dibujo

| Lienzo | `viewBox` | Línea | Para qué |
|---|---|---|---|
| Bucle | `0 0 160 120` | 2.3 y 1.8 (`fino`) | Un estado en un lugar chico |
| Cine | `0 0 320 200`, con `class="cine"` | 3.1 y 2.2 | Un corto con planos |

| Clase | Qué hace |
|---|---|
| `ln` | La línea de tinta. `fino` la adelgaza, `tenue` la baja al 42 % |
| `tapa` | Rellena del color de la lámina: la pieza tapa lo que tiene detrás |
| `blq` | El bloque gris, sin contorno. También la ropa |
| `azul`, `ln-azul` | El acento. `lleno` es relleno de tinta, `luz` del color de la lámina |
| `tz` | Un trazo que se dibuja con `traza(el, p)`. **Nace oculto** |

Las formas (`P.…`): `linea`, `rect` (esquinas redondas), `circ`, `elipse`, `arco`, `curva`, `suave(puntos, cerrada)` (pasa por los puntos redondeando) y `poli(puntos, cerrada)` (esquinas vivas).

Reglas del dibujo:

- **Cada pieza importante lleva su bloque**: la misma forma con `blq`, corrida 5 unidades (6 en cine) abajo a la derecha, dibujada antes.
- **El orden es quién tapa a quién.** Lo de atrás se escribe primero. Una pieza `ln tapa` esconde lo que queda detrás; así una hoja tapa su bloque y una cabeza tapa el cuello.
- **Un solo acento.** El azul es el punto y lo que el punto toca. Nada más lleva color.
- **`amp`** es cuánto tiembla: 0.9 por omisión, 0.3 a 0.5 en detalles chicos, 0.15 a 0.25 en lo diminuto (ojos, dedos, iconos).
- **Pocas cosas.** Si un detalle no ayuda a entender qué es, sobra.
- Se revisa en claro y en oscuro: los colores son variables y en oscuro la tinta es clara.

## 4. El tiempo y el movimiento

Todo se arma con `tramo(t, a, b)`, que va de 0 a 1 entre el segundo `a` y el `b`, pasado por una curva.

| Curva | Cómo se mueve | Para qué |
|---|---|---|
| `suave(p)` | Arranca y frena despacio | Lo que se desliza, la cámara |
| `frena(p)` | Llega frenando | Lo que entra |
| `acelera(p)` | Sale lento y termina rápido | Lo que cae, lo que se va |
| `rebota(p)` | Llega y se pasa un poco | Casi todo lo que aparece o llega |
| `elastico(p)` | Se pasa y vibra hasta asentarse | Un morph, algo que se suelta |
| `salto(p)` | 0 → 1 → 0 | Un brinco, tomar vuelo, un pulso |
| `golpe(t, c, largo)` | 1 justo en `c` y baja a 0 | El impacto y lo que deja |
| `campana(t, c, w)` | Sube y baja alrededor de `c` | Un parpadeo |
| `brinco(p, alto)` | Devuelve `{ dy, sx, sy }` | Un brinco con cuerpo: se aplasta, se estira, se aplasta |
| `sacude(t, c, fuerza)` | Vibración que se apaga | La cámara después de un golpe |

| Mover | Qué hace |
|---|---|
| `pon(el, { x, y, r, sx, sy, ox, oy, o })` | Lugar, giro, escala alrededor de `(ox, oy)` y opacidad |
| `traza(el, p)` | Dibuja un trazo `tz` de 0 a 1. De 1 a 0 lo borra |
| `ve(el, o)` | Opacidad |
| `forma(el, puntos)` | Cambia los puntos del trazo. Así algo se mueve por dentro, se deforma o **se vuelve otra cosa** |
| `agita(el, f)` | Qué tan fuerte hierve ese trazo. 1 es lo normal |
| `camara(el, x, y, z)` | Pone `(x, y)` al centro de un cuadro de cine, con acercamiento `z` |
| `ojo(el, x, y, rx, ry)` | Coloca una `<ellipse>`: un ojo que mira, se abre o parpadea |

Piezas hechas: `punto(r, n)`, `rayos(n, líneas)`, `corona(n, cuántos, r0, r1)`, `manoSvg(k)` con `indice(e)`, `manoLapiz(k)` con `lapiz(q, k, x, y, opciones)`, `madeja(cx, cy, R, e, fase)` (un enredo que con `e = 0` es un círculo) y `nube(cx, cy, r)`.

Modos: `Trazo.modo('suave' | 'treses' | 'quieto')`. «Treses» es el hervor clásico de 8 dibujos por segundo.

## 5. El oficio

### Lo que ya se probó

Esto no es teoría, es lo que Alex dijo al ver cada animación. Antes de planear una nueva, léelo. Cuando Alex dé un veredicto nuevo, se agrega un renglón aquí.

| Animación | Qué dijo | Por qué |
|---|---|---|
| Alex pensando (la persona duda, se le ocurre algo, levanta el dedo) | Gustó | Hay alguien con cara y se le ve lo que siente |
| El cocinero al que se le juntan las comandas, llega el punto y quedan en orden | «Me encantaron» | Es el problema del dueño que la está viendo, y se ve cómo queda resuelto |
| Una sola toma donde todo se transformaba en otra cosa, sin cortes | «Quedó peor» | Era ingeniosa y no le pasaba nada a nadie. El morph era la historia |
| Dibujitos chicos en una esquina de la lámina | No | No se veían. Una animación que acompaña a un texto ocupa su mitad de la pantalla |
| Un objeto solo que se mueve (una etiqueta, un reloj, un globo) | «Hay que pulirlas» | Se lee como icono. Se arregló poniendo al lado a la persona que reacciona al objeto |
| Las dos visitas completas, hechas en una tarde (28 nov): un dibujo por lámina, casi todos de un solo encuadre | «La idea ya la tienes», pero «hay partes donde nomás se ve el gerente y no te demuestra nada» | Un busto que parpadea no cuenta nada. Pidió objetos, morphing y escenas distintas, y que se construyera como su galería |
| La libreta de «Antes de cerrar»: una mano con lápiz anota cada respuesta del formulario | «Me encantó el concepto», «está muy bueno» | El dibujo cambia cada vez que él contesta: lo que hace tiene consecuencia a la vista. Lo único raro era la mano (un puño de frente pegado a un lápiz); se rehízo como `manoLapiz` |
| El resto de la segunda vuelta (28 nov): la madeja, «Primero el problema» en tres planos, el local que se construye | «Les hace falta una pasada grave», pero le gustaron los zooms de «Primero el problema», que el punto se asuste y el «?» de la madeja, y el reposo de la mano | Lo que gustó tiene en común que algo reacciona. Lo que no, era genérico (un local cualquiera) o chico |
| Tercera vuelta (28 y 29 nov): etiqueta que se parte de verdad, Alex en «Usted marca el ritmo» y «Puede decir que no», el local del giro con monedas, el hilo que viaja por el pie, los cinco pasos con historia, la cita que se llena | Sin veredicto todavía | Se hizo con lo que pidió lámina por lámina. Cuando lo vea, su opinión va aquí y lo aprobado entra a la galería |
| Cinco animaciones de la presentación de venta (29 nov): piezas que se acumulan en el pie, hilos que se tensan al elegir, lazos que amarran renglones, la cita que regresa sellada, aro de entrada en las demos | Sin veredicto todavía | Todas cuentan lo mismo que el texto de al lado: una pieza resuelve varios problemas, y lo que se elige se queda |
| La pista bajo «Antes de empezar»: un riel por plano que se llena (6 dic) | «No me gustan los timelines» | Enseña cómo está hecha la animación, y eso al cliente no le dice nada. Frente al cliente no va ninguna pista |
| Los tres compromisos de «Antes de empezar», cada uno con su dibujo (etiqueta, reloj, globo) | «Habría que pulirlas un montón porque no me gustan» (16 dic) | Tres toques y un minuto para decir algo que cabe en una frase. Se cambió por una sola lámina de letra grande con el aro de los 10 minutos |
| «Primero el problema» en la visita | «Que la animación no esté tan X» y letra más grande (16 dic) | La lámina repetía una idea sin que el cliente hiciera nada. Se quitó de la primera visita |
| La mano que escribe en la libreta y en «El siguiente paso» | «Me encanta la animación», pero «la mano está fea» (16 dic, dos veces) | El concepto sigue gustando: el dibujo cambia con lo que él contesta. La mano se quitó de la cita mientras se volvía a dibujar. **Rehecha el 21 dic** (y con ella todas): palma redonda, dedos gordos que salen sin raya, pulgar y puño de camisa |
| La madeja que cae sobre la ficha de «Lo que entendimos» | «La animación está fea, el motion design está horrible» (16 dic) | Se quitó: la ficha entra sola y los renglones suben uno tras otro. Menos texto y nada que estorbe |
| La intro de la portada, «Lo que lo detiene» (16 dic): un dueño atorado por hilos espera en bucle; el toque del cliente trae al punto, el nudo se abre en el aro del logo y el dueño se va libre | Sin veredicto todavía | Se hizo con las siete reglas y a pantalla completa: persona, su problema, el punto llega en el giro, un solo morph con sentido (el nudo es el aro), tres planos con corte y remate. Lo nuevo: no arranca sola, la dispara quien la mira |
| «El problema, ya resuelto» (21 dic): en la propuesta el punto suelta el hilo y la misma escena corre bien; alguien enseña su celular, la cámara se mete y es el sistema de verdad | Sin veredicto todavía | La misma gente y el mismo cuarto: lo único que cambia es el problema. La luz parpadea y a oscuras se cambia una escena por otra. Lo dibujado entrega el lugar exacto a lo real: el sistema nace encima del celular dibujado y crece con la cámara. Una escena en bucle se puede interrumpir en cualquier segundo: la que sigue arranca siempre del mismo instante, o alguien se queda invisible |
| «Por dentro» (21 dic): el negocio en corte, como casa de muñecas. El punto toca la puerta, la fachada se abre y cada pregunta es la cámara entrando a un cuarto donde a alguien le está pasando ese problema; al contestar «sí», un hilo rojo lo amarra | «WOOOOEEEEWWW, estoy sorprendido», «vas tremendo», y que arregle las manos (21 dic) | **Es la vara nueva.** Sale de lo que ya gustó: el problema de quien la mira, los zooms, algo que reacciona a lo que él contesta. Lo nuevo: un solo lugar con cámara en vez de un dibujo por lámina, y el nombre de su negocio en el letrero |
| «Sueño» para la web nueva (31 dic), en cinco intentos: lata de borregos, almohadas con gato, caja de luz, globos y **cobija de tigre** | Los borregos, «muy raros, muy saturado de cosas». Las tres de en medio, «genéricas». La cobija, «me encanta el puto tigre», y cuando la palabra la escribió la cola en vez de una fuente: «ya ves que cuando quieres sí puedes tener buen gusto» | Lo que pega es lo que solo conoce quien creció aquí, con una sola idea y con chiste. Lo bonito que le queda a cualquier marca no le interesa. Y el contorno de papel le gusta en todo |

De ahí salen siete reglas. Van en orden de importancia:

1. **A alguien le pasa algo.** Una persona que se agobia, desconfía, descansa o presume jala más que cualquier forma bonita. Pero ojo: una cara no basta. Un busto que solo parpadea y asiente no demuestra nada, y Alex lo rechazó. La persona va solo donde su reacción es el tema, y actúa con objetos; en lo demás, el que actúa es el objeto, o una mano que entra, hace algo y se va.
2. **Es el problema de quien la mira.** El dueño de un restaurante ve a un cocinero con comandas encima y se reconoce. Primero se ve el problema, después cómo queda. Un símbolo que se mueve no es un problema.
3. **El punto llega en el giro.** El punto es Soma: no carga con toda la historia, entra cuando las cosas cambian y las acomoda. La persona siente y el punto resuelve. Solo en un bucle sin persona el punto es el personaje.
4. **Sube y remata.** Lo que se repite va cada vez más rápido o más grande (cada comanda llega antes que la anterior) hasta que algo se rompe, y al final hay un gesto chico que hace sonreír: el cocinero presume su tableta.
5. **El morph es sazón.** Uno por corto, a lo mucho dos, y que diga algo (las comandas sueltas se vuelven una pantalla). Si quitas los morphs y ya no queda historia, no había historia.
6. **Planos con cortes.** Tres planos que empatan se entienden mejor que una toma larga donde todo fluye. El corte le da aire al ojo.
7. **Cierra donde empezó.** La última pose es la primera, para que el bucle no brinque.

Antes de dibujar, contesta en una línea cada una: ¿quién es?, ¿qué le pasa?, ¿qué siente?, ¿en qué momento llega el punto?, ¿cuál es el remate? Si no hay respuesta para alguna, todavía no está lista.

### La galería contra un borrador

`galeria.html` es la vara. Alex la señaló como la calidad que quiere, y al comparar su código con un primer intento flojo la diferencia no estaba en el motor sino en cómo se construye:

| En la galería | En el borrador flojo |
|---|---|
| Tres planos: general, detalle, general. Cada uno con su cámara | Un solo encuadre fijo |
| El objeto actúa: el frasco abre la boca antes de cada moneda, traga y brinca de gusto | El objeto aparece y se queda |
| 8 a 12 gestos encimados por plano, cada uno con vuelo, acción y rebote | 2 o 3 gestos |
| Cada golpe se siente en tres lugares: quien pega se aplasta, salen rayos, la cámara se sacude | Casi ningún golpe |
| El morph arrastra a los demás: el frasco se vuelve recibo y las monedas, sus renglones | El morph va solo |
| Una mano entra, hace algo y se va. Hay gente sin un busto de frente | Busto de frente |
| El dibujo llena su cuadro; el detalle recorta sin miedo | Figura chica con aire alrededor |
| Se entra a la escena siguiente por una forma (el globo crece hasta llenar el cuadro) | Fundido |

Antes de escribir un plano, cuenta: ¿cuántos gestos tiene?, ¿qué objeto actúa?, ¿dónde está el golpe y cuáles son sus tres ecos?, ¿qué hace la cámara?, ¿el dibujo llena el cuadro? Si alguna respuesta es «nada», todavía es borrador.

### Entrar a un detalle sin que engorde la línea

Para ver «lo que ve la lupa» el mundo se agranda con la cámara (3.2 veces) y la línea se adelgaza lo mismo. `trazo.css` ya trae la regla: basta con poner `--z` en el grupo que se agranda.

```js
const z = mezcla(1, 3.2, entra)
camara(q('mundo'), cx, cy, z)
q('mundo').style.setProperty('--z', z)            // la línea mide 3.1 / z
```

- El mismo dibujo sirve para el plano general y para el detalle: es una función (`local(k)`) que se llama en cada plano con otro prefijo.
- Lo de afuera de la lente se tapa con `<circle class="mascara">`, un aro gordo del color del papel.
- El `<svg>` de un plano así lleva `overflow: hidden`. Si no, el mundo agrandado y la máscara se salen del cuadro y tapan el texto de la página.
- La lente crece hasta llenar el cuadro al final del plano general, y el detalle empieza con ese mismo aro: el corte no se nota.

### Una mano en lugar de un busto

Cuando hace falta alguien pero no su cara: una mano con su herramienta. El origen del grupo es la punta de la herramienta (la punta del lápiz, la base del sello), así se mueve diciendo dónde toca.

Para escribir ya está hecha: `manoLapiz(k)` dibuja una mano con lápiz y `lapiz(q, k, x, y, { r, sube, aprieta })` la pone con la punta en `(x, y)`.

```js
manoLapiz('m')                                              // en el svg del plano
lapiz(q, 'm', punta[0], punta[1], { sube, aprieta, r: mece })
```

- `sube` (0 a 1) levanta la punta sin mover la mano: los dedos hacen de bisagra. Sirve para golpetear en reposo y para despegar antes de cambiar de renglón.
- `aprieta` (0 a 1) cierra la pinza mientras escribe.
- `r` mece la muñeca: `-3 + 2.6 * Math.sin(k * 23)` mientras escribe.

**Las poses.** `manoSvg(k)` dibuja una mano de frente con la muñeca en `(0, 0)` y `dedos(q, k, { i, m, a, g, va, abre })` la pone: índice, medio y anular de 0 (doblado) a 1 (estirado), `g` saca el pulgar, `va` lo levanta y `abre` separa los dedos. Puño: nada. Señalar: `{ i: 1 }`. Llamar o cachar: todo en 1 con `abre: 0.7`. Buscar con la mano de visera: los tres dedos en 1 sin abrir. En un personaje de `gente` se pide con `actua(…, { dedo, palma, va })`. Un dedo es una U abierta por la base (`dedo(eje, anchos)`): si se cierra, sale una raya en medio de la palma y parece guante.

**No pegues un puño a una herramienta.** `manoSvg` es un puño visto de frente: sirve para señalar con el índice o para empuñar algo vertical (el sello). Girado junto a un lápiz se ve raro, y Alex lo notó a la primera. Una mano que agarra algo se dibuja agarrándolo: el índice baja sobre el lápiz, el pulgar cierra la pinza, los otros tres dedos van doblados sobre el papel.

El brazo sale del cuadro, así que ese `<svg>` lleva `overflow: hidden`.

### Que el dibujo caiga sobre la interfaz de verdad

Si la animación termina en algo que existe en la página (las filas de una ficha), no dibujes una copia: mide la pieza real y pon el dibujo encima con sus mismas medidas.

```js
const r = ficha.getBoundingClientRect()
const k = 320 / r.width                              // el dibujo siempre mide 320 de ancho
svg.setAttribute('viewBox', `0 0 320 ${r.height * k}`)
const filas = items.map((it) => { const b = it.getBoundingClientRect(); return [(b.left - r.left) * k, (b.top + 15 - r.top) * k, …] })
```

- Se mide cuando la lámina entra, no al montarla: antes puede estar oculta y medir cero.
- Lo que se mide no puede traer un `transform` de entrada (un `x: 18` de GSAP corre la medida). Esas piezas entran solo con opacidad.
- Cada fila real aparece cuando su hilo termina, y el hilo se desvanece: si se queda encima parece tachado.
- Si no hay filas, la animación no corre.

### Tres tamaños, y no todas llevan gente

Alex lo dijo así: «no es necesario que en todas salgan monos, pero que tengan mucha personalidad». En una presentación de varias láminas se reparte así:

| Tamaño | Cuándo | Ejemplo |
|---|---|---|
| **Con persona** | La lámina habla de cómo se siente quien la mira | El dueño y su maraña, Alex anotando |
| **Objeto con carácter** | La lámina explica algo | El «?» que se vuelve lupa, el local que crece, el calendario |
| **Respuesta al toque** | El cliente está eligiendo o leyendo; un dibujo grande distrae | La palomita en la ruta que interesó |

Un objeto tiene carácter cuando **el punto vive en él**: es el punto del «?», la pupila de la lupa, la luz del local, la moneda del billete. Y cuando reacciona: se sacude al encontrar algo, da un saltito al quedar apartada la fecha.

### Un hilo que une las láminas

Diez dibujos sueltos se sienten como diez dibujos. Para que sea una sola historia, **algo regresa**:

- Un personaje: el dueño aparece en cuatro láminas y siempre es el mismo.
- Un objeto que cambia de sentido: la maraña crece con cada problema y más tarde el punto la desenreda en renglones. La etiqueta que se tachó el primer día vuelve el segundo, y ahora el punto sí escribe en ella.
- Una promesa que se cumple: «usted marca el ritmo» fue un reloj en pausa; cuando el cliente dice «lo voy a pensar», aparece ese mismo reloj.

Se planea antes de dibujar: una tabla con todas las láminas, su tamaño y qué regresa en cada una. Con Alex funcionó aprobar ese guion una sola vez y luego hacerlas de corrido, entregando cada tanda.

### Que el dibujo responda a lo que pasa en la lámina

En una interfaz la animación no corre sola: le avisan. Cada función devuelve con qué se le habla, y el estado cambia con una mezcla de medio segundo, nunca de golpe.

```js
const vivo = sueleVivo(svg, marcados.length)   // { pon(n) }
boton.addEventListener('click', () => vivo.pon(marcados.length))
// adentro: de cuántos «se veían» a cuántos son, en 0.55 s, más un susto al subir
const nv = mezcla(desde, n, suave(tramo(t - tk, 0, 0.55)))
```

- Lo que el estado controla es **cuánto**: cuánta maraña está trazada, qué tan apurado está (`s = nv / 4`), si la mano ya subió.
- Cada cambio lleva su golpe: un susto al marcar, un suspiro al desmarcar.
- Para revisar, las funciones aceptan el segundo del reloj (`vivo.pon(3, 100)`) y se detienen con `Trazo.fija(100.4)`. Con `Trazo.fija(100, true)` los cortos se ponen en su segundo 100 sin contar desde cuándo arrancaron: así dos fotos de la misma pantalla salen idénticas (lo usa `scripts/cambio.cjs`).
- Si el dibujo va **antes** del contenido (la maraña que se vuelve la ficha), dura menos de tres segundos y se quita solo.

### Un dibujo que lleva la cuenta

Es lo que más le ha gustado a Alex de las láminas con formulario: una libreta donde una mano anota cada respuesta. Funciona porque cada toque del usuario deja una marca que se queda. La receta sirve para cualquier lista de respuestas (encuestas, pendientes, pasos):

```js
const est = filas.map(() => ({ v: null, t: -9 }))          // qué se contestó y cuándo
// cada renglón se pinta con su propio reloj
est.forEach((e, i) => {
  const k = t - e.t
  traza(q('re' + i), e.v !== null ? suave(tramo(k, 0.3, 0.82)) : 0)   // se escribe
  traza(q('ok' + i), e.v === true ? suave(tramo(k, 0.97, 1.22)) : 0)  // palomita
  traza(q('ta' + i), e.v === false ? suave(tramo(k, 0.97, 1.2)) : 0)  // tache
})
// la mano va al último renglón que cambió y regresa a su reposo
return { pon(i, v, t) { est[i] = { v, t }; ultima = i } }
```

- **Un estado por renglón**, no un estado global: así dos respuestas seguidas no se pisan y cada marca queda donde se hizo.
- **La mano tiene un reposo** con vida propia (el lápiz golpetea) y un viaje de ida y vuelta de 1.6 s: llega, escribe, marca y se va.
- **Lo que se queda es la marca**, no la animación. Si alguien contesta rápido, las marcas igual terminan todas.
- **Cambiar de respuesta** vuelve a escribir el renglón: es otro `pon` con otro valor.
- Con movimiento reducido la marca aparece ya hecha: se manda `t = -9`.
- Está completa en `galeria.html`, sección «Responden».

Cuando el formulario no es una lista sino **datos distintos** (día, hora, nombre, teléfono), cada dato tiene su propia pieza y todas viven en el mismo cuadro. Así está hecha «la cita» (`citaViva` en el repositorio de Soma):

| Dato | Pieza | Qué se queda |
|---|---|---|
| Día | Un calendario de taco: el punto le pega a la esquina de la hoja, la hoja cuelga y cae girando | El número, escrito a mano |
| Hora | Un reloj con el punto de eje: las manecillas giran hasta la hora y se pasan tantito | La hora, y un sol o una luna |
| Nombre | La mano con lápiz lo escribe en una tarjeta | Un renglón tan largo como el nombre |
| Teléfono | Diez puntos que se llenan uno por uno; al completarse el teléfono vibra | Los diez puntos llenos |
| Sí o no | Una silla: se palomea, o cae una segunda al lado | Una o dos sillas |
| Listo | Sello, rayos y tres saltos en eco | El punto de broche |

Lo que hay que cuidar cuando son varias piezas:

- **La cámara va a la pieza que cambia y regresa.** Cuatro piezas en un cuadro se ven chicas; con el acercamiento (1.4) cada dato llena la pantalla mientras ocurre. La cámara se calcula, no se acumula: guarda desde dónde venía y hacia dónde va, con su hora, para que dos datos seguidos no la hagan brincar.
- **Todo lo que viaja guarda de dónde salió.** La mano, la cámara y las manecillas tienen cada una su `{ de, a, t }`. Al llegar un dato se pregunta primero dónde están en ese instante (con la misma función que las pinta) y de ahí salen. Así nada se teletransporta aunque se teclee rápido.
- **Lo que crece con el tecleo es una fracción**, no una animación por letra: `traza(renglon, letras / 14)` y la punta del lápiz va en `sobre(puntos, fraccion)`. Borrar la encoge sola.
- **El punto cambia de oficio según el estado**: brinca en la hoja mientras no hay día, es el eje del reloj cuando lo hay, es el tercer puntito de «escribiendo…» si se acuerda por mensaje, y queda de broche al final. Un solo `modo()` decide dónde vive; al cambiar de modo viaja con un arco.
- **Los números se escriben**: cada cifra es una línea de puntos en una caja de 10 × 16 y entra con `traza`. Un punto repetido es una esquina.
- **Un estado alterno es un morph de la pieza**, no otra pieza: el calendario se vuelve globo de chat con `mezclaPts` (las dos formas remuestreadas al mismo número de puntos).

### Que algo se rompa de verdad

Una raya encima de un dibujo no lo rompe. Para que se parta:

- **Dos copias del mismo dibujo, cada una con su recorte** (`<clipPath>`): una enseña lo de arriba del corte y la otra lo de abajo. Mientras están juntas se ven como una sola. El corte es un zigzag, no una recta.
- **Un instante congelado** al pegar (0.1 s en que nada se mueve) y después cada mitad hace lo suyo: la de abajo resbala por el corte y cae girando, la de arriba se columpia por el golpe.
- Pedacitos que vuelan, la cámara se sacude, y **lo que queda cuenta algo** (la mitad que cuelga se voltea: en blanco).
- Las sombras también se parten: una sombra entera antes del corte y una por mitad después, o se ve el truco.

### El dibujo del cliente, no uno genérico

«Un local» no le dice nada a nadie. El mismo corto cambia de fachada según el giro de quien lo mira (fonda, tienda, barbería, consultorio, hotel): una tabla de piezas por familia y una función que arma el local con ellas. Lo que se fuga es **dinero** (monedas que ruedan a la coladera), no gotas: se entiende sin leer.

### Un acompañante que viaja entre láminas

Lo que une varias láminas puede quedarse a la vista: la madeja de problemas se encoge y vive en el pie de la presentación mientras dura el diagnóstico. Se monta una sola vez, fuera de las láminas, y se le avisa de lo que pasa (`jalon()`, `latigazo()`, `actualiza()`).

- Vive donde no estorba y **cuenta algo que cambia**: cuántos problemas van y cuántos ya tienen solución.
- Si el contenedor se pinta por diferencia con el fondo (`mix-blend-mode: difference`), los colores salen invertidos: la línea va en blanco y el color de acento se elige por tema para que al mezclarse dé el que quieres.
- Se esconde en las láminas donde la pieza grande vuelve a ser protagonista.

### Un lugar con cámara, en vez de un dibujo por pregunta

Cuando una lámina hace varias preguntas sobre lo mismo (siete problemas de un restaurante), no se hacen siete dibujos: se hace **un lugar** con sus cuartos y la cámara viaja. Está en `src/visita1/local.js` (cámara, luces, hilos, fachada) y `src/visita1/local-comida.js` (los cuartos y las escenas).

- **Una escena es una función del tiempo** con su encuadre: `{ cuartos, foco: [x, y, ancho], dur, nudo, svg(k), paso(q, t, k) }`. Se revisa congelándola en cada segundo, sin correrla (`node scripts/local.cjs 5180 <carpeta> <escena>`).
- **El chiste va al final y cuenta cuánto lleva pasando**: la telaraña en el dedo de quien levantó la mano, la vela que se acaba esperando la cuenta, el sol que sale antes de terminar de barrer.
- **Un giro, un local.** Cada giro trae sus cuartos, su fachada, su gente y su remate (`local-bar.js`, `local-cafeteria.js`, `local-taqueria.js`), y se registra en `local-giros.js`. El chiste sale de exagerar una sola cosa hasta que se cae: la torre de espuma, el cartón que acaba de acordeón, el olor de la carne que jala de la gorra al que ya se iba.
- **La resuelta usa a la misma gente en el mismo lugar**, dura tres segundos, quita el objeto del problema y mete el que lo resuelve (la receta a la vista, el contador de litros, el sobre con el nombre). Al final alguien enseña el celular.
- **Lo invisible también actúa.** Un olor, un precio que sube o un mensaje que distrae se dibujan como algo que agarra: el olor es una mano al final de una estela (`ponOlor`), el costo son globos que levantan al taquero. Así el problema le hace algo a alguien.
- **Lo chiquito lleva línea delgada.** Un taco de 16 px con la línea normal es una mancha: `ln fino` y sin detalles adentro.
- **Un brazo en reposo mide lo que tiene que medir** (`mano(…, JUSTO)`): si el largo es fijo y la mano está cerca del hombro, el codo cuelga y parece manguera.
- **La cámara** mezcla el acercamiento en razón (`z0 * (z1 / z0) ** u`), se echa tantito atrás a medio viaje y, ya parada, empuja despacio. El cuarto de donde sale se queda prendido hasta la mitad del camino: si se apaga antes, hay un instante negro.
- **La luz es información**: prendido donde pasa algo, apagado donde contestó que no.
- **Lo que es papel va claro** (comandas, la carta, la tira de la sumadora). En un dibujo de línea sobre negro, es lo que se sigue con la vista.
- **Abrir algo de verdad**: la fachada son dos `<div>` con `perspective` y `rotateY`, cada uno con su dibujo adentro. El motor dibuja y CSS da la tercera dimensión, sin librerías.
- **De lejos no se ven los ojos.** Si todos voltean y el plano es abierto, la reacción necesita algo más grande: un «!» sobre cada cabeza y un brinquito.
- **Un brazo es un tubo con codo**, no dos cápsulas con una bolita (parecen de robot): `tubo(puntos, ancho)` y el puño de `manoSvg` girado hacia donde apunta el antebrazo. Y quien está de pie necesita talle: el torso de `gente` es un busto, ancho de abajo.

**Para que corra fluido** con 700 trazos: `Trazo.duerme(grupo, true)` esconde un grupo y deja de calcularlo; `lienzo.cada = 3` reparte el hervor en tres cuadros (lo que se mueve se dibuja siempre); `pon`, `ve`, `traza` y `forma` ya no tocan el DOM si el valor no cambió. Se mide con `node scripts/local.cjs 5180 <carpeta> fps`. Lo que está en opacidad 0 tampoco se calcula, y `Trazo.lento(svg, 4)` hace que un fondo (muros, muebles, el pizarrón) hierva cuatro veces más despacio que la gente: no se nota y ahorra la mitad del trabajo.

### Un escenario que llena la lámina

Veredicto de Alex (22 dic): «eso de que se esté moviendo siempre algo al fondo me encanta porque antes pues era un fondo negro». Una lámina de la visita ya no lleva un dibujo a un lado: lleva **un lugar completo detrás del texto**, y ese lugar cuenta lo mismo que el texto.

| Lámina | Archivo | Qué pasa |
|---|---|---|
| Portada | `intro.js` | «Cuesta arriba»: el dueño sube jalando su maraña y el punto la vuelve la rueda de un carrito |
| Hoy no vendemos nada | `llegada.js` | De día: llegan, se dan la mano y el letrero voltea a «Regreso en 10 minutos» |
| Los problemas | `local.js` y un `local-<giro>.js` | Su negocio por dentro; la cámara va al cuarto de cada problema |
| Esto entendimos | `repaso.js` | Su local vivo: cada renglón prende su cuarto y el punto suelta un hilo |
| El siguiente paso | `azotea.js` | De noche en la azotea: cada respuesta deja algo |
| Gracias | `cortina.js` | Baja la cortina y queda el letrero de cuándo volvemos |
| 2.ª visita · Lo que nos contó | `repaso.js` | El mismo local, con lo que marcó aquel día |
| 2.ª visita · Su sistema | `visita2/sistema.js` | Cada cuarto ya resuelto: alguien enseña el aparato y el de verdad sale de su mano, listo para tocarse |
| 2.ª visita · Cómo se paga | `visita2/precio.js` | La azotea, de día: cada mes es una hoja en el tendedero |
| 2.ª visita · Formas de pago | `visita2/pago.js` | Una mesa en la banqueta, afuera de su negocio |
| 2.ª visita · Su decisión | `visita2/decision.js` | El rótulo de su local se prende con lo que eligió |

- **Cada respuesta deja algo a la vista.** Quien decide se sienta en la silla, vuela una hoja por cada día que falta, el sol se pone a la hora que eligió, su nombre queda en la lona. Al final la cámara se abre y ahí está todo junto.
- **Lo que se queda esperando también actúa**: el gato ocupa la silla mientras nadie decide y se quita cuando alguien llega.
- **El mismo pueblo une todo.** `pueblo.js` (el cerro y las casas), `calle.js` (la calle del negocio, de día y de noche según el tema) y el gato de `local-piezas.js` se reusan. Un lugar nuevo empieza de ahí.

Cómo se arma, para que no pese:

1. **Una capa por cada cosa quieta.** `capa(nombre, dibujo)` es un `<svg>` que se dibuja una vez y solo se desliza con `transform` de CSS. Se dibuja al acercamiento más grande que vaya a tener: si se agranda después, sale borrosa. Lleva `duerme` y `nunca` para que no tiemble ni se calcule.
2. **Un solo `<svg>` para lo vivo**, a todo lo ancho, con un grupo `mundo` que lleva la cámara. Unidades del mundo, con el piso en y = 0.
3. **La cámara sale del hueco libre, no de un número fijo.** En laptop es la mitad derecha; en celular, lo que hay entre el encabezado y donde empieza el texto. Cada encuadre se pide como «que quepan 124 de ancho y 112 de alto» y de ahí sale el acercamiento. Si el texto crece (aparece un campo), se vuelve a pedir.
4. **Profundidad**: cada capa se acerca `z1 * (z / z1) ** hondo`. El cerro lleva 0.3, las casas 0.5 y lo de enfrente 1.
5. **El velo** (`.cl-velo`) oscurece detrás del texto; el dibujo nunca pelea con las letras.
6. **Lo que late en grande, late por escalones.** Cambiar la opacidad de las estrellas en cada cuadro repintaba el cielo entero: con cuatro escalones pasó de 43 a 58 cuadros por segundo.

### Un local para cada giro sin dibujar cien escenas

Los 22 giros tienen su negocio por dentro. Los cuatro de comida (restaurante, bar, cafetería, taquería) traen escenas propias; los otros 18 comparten doce, diez en `local-negocio.js` y dos en `local-comunes.js` (la fila y las cuentas), que se visten con su gente, su mueble y su producto (`local-negocio-cosas.js`, `local-negocio-giros.js`). Lo que hace que no parezcan la misma:

- Dos problemas de un giro pueden usar la misma escena, pero **no en dos cartas seguidas**.
- El remate cambia con el producto: lo que cae, lo que se pierde y lo que trae el que se cuela son cosas de ese negocio.
- En el problema no hay nada azul. El azul entra con la versión resuelta.

### Dos colores, cada uno con un solo sentido

Azul es Soma: el punto y lo que resuelve. Rojo es el problema: la grieta, el hilo que se examina, el «!». Nunca al revés y nunca de adorno. Un tinte suave (`.tinte`) da color a toldos y ventanas sin competir con ninguno de los dos.

### La hoja general

Antes de entregar varias láminas se corre una hoja que las recorre todas, paso por paso, en siete tamaños de pantalla, y mide si algo se sale de la lámina, si tapa el pie o si hay desplazamiento lateral. Lo que falla sale en rojo. En el repositorio de Soma es `node scripts/hoja.cjs <puerto> <carpeta> [1|2] [tamaños]`. Un dibujo más grande casi siempre empuja algo: se corre después de cada cambio de tamaño.

### Un estado es una lista de medidas

Cuando una cosa puede estar de tres maneras (un hilo colgando, tenso o enrollado), no se
dibujan tres cosas: se escribe qué mide cada estado y se mezcla entre el anterior y el nuevo.

```js
// [largo, cuánto ondea, cuánto se enrolla]
const estado = (i, elegido) => (elegido < 0 ? [100, 1, 0] : elegido === i ? [150, 0, 0] : [30, 0.4, 1])
const A = estado(i, antes), B = estado(i, ahora)
const largo = mezcla(A[0], B[0], p)   // y así con cada medida
```

- Cada punto de la línea se calcula dos veces (como colgaría y como iría en la espiral) y se
  mezcla con la tercera medida. Así el hilo se enrolla sin saltos.
- El que se elige también cambia de grosor y recibe el punto: que se note cuál es.
- Los que no se eligen **se guardan, no desaparecen**: el dibujo dice «quedan para después».

### Lo que se acumula, se ve acumulado

Para decir «una pieza resuelve varios problemas» no hace falta texto: cada pieza es un aro y
debajo cuelga un renglón por cada problema. Al llegar uno nuevo se pregunta primero si la
pieza ya existía. Si no, nace un aro; si sí, el renglón nuevo cuelga del aro que ya estaba y
ese aro late. El hilo que sale de la madeja va a donde le toca en los dos casos.

### Un trazo que amarra lo que está en la interfaz

Para unir dos renglones de una lista real, se miden (como en «Que el dibujo caiga sobre la
interfaz de verdad») y el trazo va en una capa propia **que no se desvanece** con el resto de
la animación. El nudo va en cada renglón amarrado, nunca a media altura: ahí puede haber otro
renglón que no tiene nada que ver.

### Entrar por una forma

Una capa nueva (una demo, un diálogo grande) puede entrar con un aro: el punto lo dibuja en
medio segundo, el aro crece hasta salirse del cuadro y por ahí aparece el contenido, que
venía un poco más chico. Dura menos de un segundo y se salta con movimiento reducido.

### Una figura por paso

Para una lámina de pasos (método, niveles, compromisos): una sola figura cerrada que cambia de forma, con los detalles de cada paso dibujándose encima. Todas las formas llevan el mismo número de puntos, **empiezan arriba al centro y giran hacia la derecha**. En el repo es `figuraViva(svg, PASOS)` y cada paso es `{ dur, forma, giro(L), svg(), detalle(q, L), punto(L) }`.

### Una plantilla, varias pieles

Cuando hacen falta varios cortos que cuentan lo mismo (uno por giro), el corto se escribe una vez como función de **quién actúa** y **qué se le junta**: `corto(persona, cosa)`. La persona sale de `gente(k, { pelo, pecho, ropa })` y la cosa es un dibujo que cabe en una caja de `w × h`. Seis familias salieron de un solo corto en media hora. Lo que no debe compartirse es el remate: cada piel merece el suyo.

### Un objeto solo es un icono: ponle a alguien al lado

Cuando el texto habla de una idea (un precio, el tiempo, decir que no), el dibujo del objeto no alcanza. Se pone a la persona a la que le habla el texto y el objeto pasa a ser lo que ella mira.

- La persona va grande y abajo, el objeto más chico y arriba, del lado hacia donde ella mira.
- **La persona causa lo que le pasa al objeto.** Levanta el dedo y por eso el reloj se detiene; niega con la cabeza mientras se escribe el NO. Su gesto empieza 0.1 a 0.2 s antes que el efecto.
- Cada idea lleva un arco de tres tiempos: cómo llega (desconfía), el giro (se sorprende cuando tachan el precio) y cómo queda (suspira y sonríe).
- Mira al objeto casi siempre (`mira: [3, -1.7]`) y voltea a otro lado solo cuando la historia lo pide.

```js
const { gente, actua, mezclaPose } = Reparto
// en el svg: la persona en su lugar y el objeto reducido en su propio grupo
'<g transform="translate(-58 46)">' + gente('u', { pelo, pecho }) + '</g>' +
'<g class="chico" transform="translate(124 3.6) scale(0.62)">' + objeto + '</g>'

// en paso: la pose de este momento, entrando desde la pose en que estaba
const nueva = PASOS[a].pose(L)                    // { gira, mira, abre, cejas, boca, mano, … }
pose = u < 0.6 ? mezclaPose(poseSale, nueva, suave(tramo(u, 0, 0.6))) : nueva
actua(q, 'u', pose)
// la mano solo existe cuando actúa: en reposo se desvanece
for (const n of ['um', 'uante', 'umanga']) ve(q(n), levantada)   // 0 en reposo, 1 con la mano arriba
```

Dos cuidados: un grupo reducido adelgaza la línea, así que se le sube el grosor en proporción (`.chico .ln { stroke-width: 5 }` para una escala de 0.62); y una mano en reposo que se asoma bajo el busto parece muñón, por eso se oculta.

### Primero la historia

Antes de dibujar, escribe el guion como comentario: qué pasa, en una frase por plano. Si no se puede contar en tres frases, no está listo.

- **Bucle** (3 a 6 s): una sola idea que se repite. *El punto recorre los días y aparta uno.*
- **Corto** (10 a 16 s, tres planos): algo cambia. *Toca la puerta. Le abren. La puerta se vuelve su expediente.*
- El final dice lo mismo que el texto que acompaña a la animación. Si el texto es «su expediente aparecerá aquí», la animación termina en un expediente.
- **En un bucle sin persona, el punto es el personaje.** Quiere algo, lo intenta y lo consigue. No tiene cara: su carácter está en cómo se mueve. En un corto con persona, el punto llega en el giro (regla 3).

Un corto se monta con planos; el motor muestra uno a la vez y `t` vuelve a 0 en cada plano:

```js
monta(svg, {
  cartel: 9.6, abre: [160, -6], cierra: [186, 134],   // el telón: de dónde sale y dónde termina el punto
  planos: [
    { nombre: 'Caen',    dur: 3.9, svg: () => G('c0', …), paso(q, t) { … } },
    { nombre: 'Sellado', dur: 4.6, svg: () => G('c2', …), paso(q, t) { … } },
  ],
}, { alAvanzar: (i, avance, planos) => { /* pinta tu pista de tiempo */ } })
```

Dos planos seguidos no llevan el mismo encuadre: general, detalle, general. Entre planos, lo que queda en pantalla al cortar debe coincidir con lo que abre el siguiente.

### Las seis cosas que le dan peso

1. **Toma vuelo.** Antes de moverse, va tantito al revés: se encoge antes de brincar, se echa atrás antes de lanzarse, la perilla gira al revés antes de girar. Dura 0.2 a 0.35 s.
   ```js
   const vuelo = salto(tramo(t, a, a + 0.16))        // se echa atrás…
   const p = tramo(t, a + 0.13, a + 0.47)            // …y se lanza
   x += -5 * vuelo + 15 * salto(p)
   ```
2. **Llega y se pasa.** Nada frena en seco: `rebota` para lo que llega, `elastico` para lo que se suelta.
3. **Se aplasta y se estira**, sin cambiar de tamaño: `sx = 1 / sy`. Aplastado al tocar el piso, estirado en el aire. `brinco(p, alto)` ya lo trae; si se aplasta, bájalo para que no flote: `y + radio * (1 - sy)`.
4. **Lo que cuelga llega tarde.** El pelo, las cejas, los lentes y el badajo hacen lo mismo que la cabeza, 0.04 a 0.1 s después, y se pasan más.
   ```js
   cejas: -5.5 * rebota(tramo(t, 1.70, 2.14)),       // la cabeza salió en 1.62
   pelo: -10 * salto(tramo(t, 1.62, 1.92)) + 6 * salto(tramo(t, 1.92, 2.3)),
   ```
5. **Un golpe se siente en tres lugares**: quien pega se aplasta (`golpe`, 0.2 s), salen rayos (`corona`) y la cámara se sacude (`sacude`). Y quien lo recibe reacciona: salta, se mece, se queda temblando.
6. **Actúa por partes.** Una persona no cambia de cara de un jalón: primero los ojos, luego la cabeza, luego el cuerpo. Parpadea antes de mirar a otro lado. Una ceja más arriba que la otra dice más que las dos iguales.

### Que una forma se vuelva otra

```js
const PUERTA = remuestra([[180, 56], [240, 56], [240, 168], [180, 168]], 96)
const CARPETA = remuestra([[112, 72], [142, 72], [150, 81], [208, 81], [208, 140], [112, 140]], 96)
T(D(PUERTA), { cls: 'ln tapa', n: 'hoja' })
forma(q('hoja'), mezclaPts(PUERTA, CARPETA, elastico(tramo(t, 2.3, 3.4))))
```

- Las dos formas llevan **el mismo número de puntos**, empiezan en la misma esquina y giran para el mismo lado. `remuestra(vértices, 96)` reparte los puntos; `rectPts`, `circulo`, `elipsePts` y `capsula` dan otras.
- Antes de cambiar toma vuelo, y el cambio va con `elastico`: dura alrededor de un segundo.
- Los detalles de la primera forma se desvanecen **antes** de que empiece; los de la segunda se dibujan **después** de que termine. Lo que rodeaba a la primera (el piso, el marco) se borra con `traza` hacia 0.
- Las mejores transformaciones dicen algo: la puerta donde tocaste termina siendo el expediente de ese cliente.

### La cámara

- Un acercamiento lento de 5 a 7 % durante el plano le da vida a un plano quieto.
- **No acerques más de 1.3**: la línea engorda. Para «entrar» a algo, hazlo crecer con `forma` (el globo de pensamiento crece hasta llenar el cuadro) y deja la cámara quieta.
- Corte a detalle para el momento que importa: la perilla, la mano en el canto de la puerta.

### El hervor también cuenta

`agita(el, 2.4)` hace que una línea hierva fuerte y `0.45` casi la deja quieta. Lo confuso tiembla, lo resuelto se calma. Un tirón, un susto o un golpe la sacuden un instante.

### Manos y personas

- **Una mano nunca es un círculo.** `manoSvg(k)` dibuja un puño de frente: la palma, las tres rayas entre los dedos, la línea donde se doblan, el pulgar cruzado y un índice que se estira con `forma(q(k + 'i'), indice(e))`. Se coloca con `pon(q(k), { x, y, r })` en la muñeca. Unos dedos sueltos (agarrando un canto) son cápsulas: `capsula(a, b, ancho)`.
- **Una mano que escribe** es `manoLapiz(k)`: el origen es la punta del lápiz y se mueve con `lapiz(…)`. Las manos se revisan en un acercamiento a escala 3, que es donde se ve si parecen garra.
- **Una persona** sale de `reparto.js`: `persona(k)` dibuja a Alex, `gente(k, { pelo, pecho, ropa })` a cualquier otra (tú le das el pelo o el gorro y lo que lleva en el pecho) y `actua(q, k, { gira, mira, abre, cejas, boca, brazo, dedo, mano, pelo, lentes, … })` la pone en una pose. `mezclaPose(A, B, p)` pasa de una pose a otra sin brinco. Un oficio se dice con una prenda: gorro de cocinero, cuello de camisa, mandil.
- Para que se parezca a alguien bastan **tres rasgos**: la silueta del pelo, lo que lleva en la cara (lentes, barba) y la ropa. El resto queda igual de simple.
- **El codo va hacia afuera.** Con la mano abajo, el codo apunta al lado contrario que con la mano arriba del hombro. Si los antebrazos se cruzan en X, el signo está al revés: se ve de inmediato en la foto y nunca en el código.
- **De espaldas también se actúa**: brazos arriba, manos en la nuca, la cabeza que sigue lo que pasa. Se reconoce por el pelo peinado desde el remolino y la nuca recortada.
- Los ojos son elipses (`ojo`), las cejas una raya cada una, la boca un trazo cerrado que se abre. Con eso alcanza para dudar, suspirar, sorprenderse, sonreír y guiñar.

### Tiempos de referencia

| Qué | Cuánto |
|---|---|
| Parpadeo | 0.16 s (`campana(t, c, 0.08)`) |
| Tomar vuelo | 0.2 a 0.35 s |
| Un brinco | 0.35 a 0.5 s |
| Lo que deja un golpe | 0.2 s aplastado, 0.3 a 0.5 s de rayos |
| Llegar con rebote | 0.4 a 0.5 s |
| Un morph | 1 a 1.1 s |
| Una pausa para que se lea | 0.4 a 1 s |
| El telón | 0.5 s (lo hace el motor) |

## 6. Texto e interfaz

- El texto junto a la animación se escribe con la skill `soma-copywriting`. Carga: quién, qué hace y cuánto tardará. Vacío: qué falta y qué aparecerá ahí.
- La tarjeta, el botón y la lámina donde vive el dibujo siguen la skill `ui-soma`. Los colores de `trazo.css` se cambian por los del proyecto: son seis variables.

## 7. Cómo se revisa

No puedes ver el movimiento, así que se revisa en fotos. Hazlo siempre, por cada plano:

```bash
# doce cuadros repartidos entre el segundo 0.3 y el 5.1 del lienzo #corto
node scripts/tira.cjs pagina.html '#corto' 0.3 5.1 12 4 light 1 tira.png
# instantes sueltos y más grandes, para ver una mano o una cara
node scripts/tira.cjs pagina.html '#corto' 0.72,2.6,4.2 - 0 3 dark 1.4 cerca.png
```

Mira la hoja y busca:

- ¿Se entiende la historia viendo solo las fotos, sin leer el código?
- Cosas que parecen otra cosa: una mano que parece garra, una boca que parece bigote.
- Piezas que deberían tapar y no tapan, o que flotan sin tocar el piso.
- Planos donde no pasa nada entre una foto y la siguiente.
- El corte entre planos: la última foto de uno y la primera del otro deben empatar.
- Lo mismo en oscuro.

Y que la revisión no se coma la entrega: una tira por plano, se corrige lo que se ve mal y se entrega. Si dos intentos de captura fallan, no pelees con la herramienta: toma fotos en tiempo real cada 0.4 s o entrega y di qué no pudiste ver. Alex prefiere algo que ya funciona hoy a algo perfecto en una hora.

El script también avisa de errores y de desplazamiento lateral. Al entregar di qué revisaste en fotos y que **el ritmo en vivo solo lo puede juzgar quien lo ve moverse**.

## 8. Errores que ya nos costaron

| Qué pasa | Por qué |
|---|---|
| Un trazo no aparece | Tiene `tz` y nadie lo `traza` en ese plano. Lo que es `tz` se traza en cada cuadro, aunque sea `traza(el, 1)` |
| Algo se ve desde el segundo 0 y debía aparecer después | No nace oculto: dale `ve(el, 0)` o escala 0 hasta su momento |
| La línea engorda | Se escaló un grupo o se acercó demasiado la cámara. Cambia la forma con `forma`, no la escala |
| Las esquinas salen redondas | Se usó `P.suave`; para esquinas vivas es `P.poli` |
| Un morph se tuerce como trapo | Las dos formas no empiezan en la misma esquina o giran al revés |
| Una sonrisa sale en V | Tres puntos no alcanzan para una curva: usa cinco o más |
| `q('x')` devuelve `null` | El nombre se repite en otro plano o está mal escrito. Ponles prefijo por plano |
| Un globo queda escondido detrás del pelo | El orden de las capas, o está encima de otra pieza: muévelo |
| Una mano se asoma debajo del busto, como muñón | Está en reposo y sigue dibujada. Ocúltala con `ve` mientras no actúa |
| La línea adelgaza en una pieza | Va dentro de un grupo reducido. Súbele el grosor en proporción a la escala |
| `rotate(NaN)` en la consola | Un reloj «todavía no» puesto en `Infinity`: `Math.sin(-Infinity)` es `NaN` y `0 * NaN` también. Usa un número grande (`1e9`) |
| El dibujo empuja el texto fuera de la lámina | Se agregó sin quitar nada. Si entra un dibujo, el título baja de tamaño o cambia de lugar: se revisa la lámina completa, en ancho y en vertical |
| Una lámina vecina se rompió | Compartía clases con la que se rehízo. Antes de borrar un estilo, busca quién más lo usa |
| El dibujo tapa el texto de la página | El `<svg>` tiene `overflow: visible` y algo se sale: un brazo, una máscara, el mundo agrandado. Ponle `overflow: hidden` |
| Las piezas de una tarjeta oscura salen con colores de papel | La tarjeta vive en una lámina clara y hereda sus variables. Dale las suyas a la tarjeta |
| En celular se encima con el pie de la lámina | La lámina tiene alto fijo y el contenido no cabe. En vertical se desplaza y cada mitad mide lo que su contenido |
| Se ve bien hecha y no dice nada | No hay nadie a quien le pase algo. Vuelve a «Lo que ya se probó» |
| Todo se ve gris en oscuro | Se escribió un color fijo en vez de una variable |
| Una pieza sale volando al girarla | `ox, oy` es el punto que se queda quieto, en las medidas de la pieza. Para poner su centro en X, Y va `x: X - ox, y: Y - oy` |
| En la versión resuelta falta algo | El problema lo escondió en su primer cuadro. `pon` sin `o` no lo regresa: en la resuelta siempre va `o: 1` |
| Una escena truena en un solo giro | Quita una pieza que ese giro no tiene. Los nombres de `quita` tienen que existir en su variante |
| Dos dibujos iguales se recortan mal | Comparten el `id` del recorte. Cada montaje lleva el suyo |
| Una nube se ve llena de rayas | Primero van todos los contornos y luego todos los rellenos |
| Algo escondido sigue costando | En opacidad 0 se sigue calculando. Va con `display: none` o dormido |
| El texto se encima en el dibujo del celular | Creció después de montar. Se vuelve a encuadrar y el punto se muda con él |
| «X is not defined» solo en una escena | Una variable se llama igual que una pieza importada y `importa.mjs` se la saltó |

Y cinco cosas del motor: si la máquina no alcanza, el hervor se espacia solo hasta que vuelve a alcanzar; `forma` no redibuja lo que se movió menos de 0.045; `forma` acepta cualquier número de puntos (vuelve a calcular los nudos), pero dos formas que se mezclan con `mezclaPts` necesitan el mismo número; el costo con todo en pantalla debe quedar bajo 4 ms por cuadro (lo que no está a la vista no se calcula); con `prefers-reduced-motion` se muestra el `cartel` y nada se mueve, así que elige un `cartel` donde la historia ya se entienda.

## 9. Antes de entregar

- [ ] Hay un objeto que actúa (o una persona que actúa con objetos). Ningún busto que solo parpadea.
- [ ] Cada plano tiene su cámara, un golpe con sus tres ecos y el cuadro lleno.
- [ ] Si son varias láminas, algo regresa de una a otra.
- [ ] La lámina completa se ve bien con el dibujo puesto, en laptop y en celular.
- [ ] Hay un remate, y a lo mucho dos morphs.
- [ ] El guion está escrito arriba del código y cada plano hace una sola cosa.
- [ ] El final coincide con el texto que acompaña.
- [ ] Todo lo que se mueve toma vuelo y se pasa al llegar; lo que brinca se aplasta y se estira.
- [ ] Si hay manos, tienen dedos. Si hay una persona, actúa por partes y parpadea.
- [ ] Azul solo para Soma y rojo solo para el problema.
- [ ] Si son varias láminas, la hoja general sale sin fallas.
- [ ] Lo vi en tiras de fotos, plano por plano, en claro y en oscuro, sin errores.
- [ ] Tiene `cartel`, y a 390 px de ancho no empuja la página hacia los lados.

## 10. En el repositorio de Soma (studio)

La galería vive también en `docs/soma-animation.html` (es la que está publicada) y hay que mantener las dos copias iguales. El motor está en `src/core/trazo.js` (copia exacta de `trazo.js`, se importa con `src/core/trazo-vivo.js`) y el reparto en `src/visita1/reparto-trazo.js` (de ahí sale `reparto.js`). Dentro de la app las clases del dibujo van bajo `svg.tv`. Las láminas de las dos visitas están en `src/visita1/trazos-escenas.js` (la madeja, «Primero el problema» en tres planos con el local del giro, la libreta, los cinco pasos, el local que se construye) y las que ya son un escenario completo, en su propio archivo (la tabla de «Un escenario que llena la lámina»), los tres compromisos en `src/visita1/trazos.js` y el acompañante del pie en `src/visita1/hilo.js` (se revisan con `node scripts/escena.cjs <puerto> <carpeta> <escena>`). Ya lo usan la portada de la visita (`src/visita1/cortos-giro.js`, la plantilla `corto(persona, cosa)` con seis familias; se revisan con `node scripts/cortos.cjs`) y «Antes de empezar» (`src/visita1/trazos.js`, el dueño que reacciona a cada compromiso; se revisa con `node scripts/acuerdo.cjs`). Las películas de pixel art, las viñetas de cada sección y el boil de tres dibujos del CRM son otra cosa: skill `animacion-soma`.
