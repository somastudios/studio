---
name: soma-coding
description: Cómo programar rápido y sin fallas en el repo de Soma (studio). Úsala al empezar cualquier cambio de código aquí, al verificar antes de subir, o cuando el trabajo se sienta lento. Trae las herramientas (ver una pantalla en 2 s, saber qué cambió contra el último commit, el verificador único, la entrega de un comando y el mapa del código) y las reglas para no perder tiempo.
---

# Soma Coding

Rápido, preciso y con gusto. Todo lo de aquí salió de medir sesiones lentas (16 dic), no de teoría.

## 1. Dónde se iba el tiempo

Compilar tarda 1.3 s: nunca fue el problema. El tiempo se iba en esperar resultados:

| Qué | Antes | Ahora | Cómo |
|---|---|---|---|
| Ver una pantalla en laptop y teléfono | 1 a 3 min recorriendo la app | 2 s | `ojo.cjs` siembra el estado y toma la foto |
| Saber qué más cambió con un arreglo | mirar todas las capturas | 15 s la visita, 40 s las 107 pantallas | `cambio.cjs` compara contra el último commit y enseña solo lo distinto |
| Todas las comprobaciones | 12 min, una tras otra | 55 s | en paralelo y con el reloj adelantado |
| Repetirlas sin haber tocado código | otra vez completo | 2 s | `listo.mjs` recuerda qué pasó con ese mismo código |
| Subir una entrega | 6 a 8 pasos a mano | 1 comando | `entrega.mjs` |
| Ubicar dónde vive algo | buscar y leer archivos | 1 lectura | `docs/MAPA.md` |

La pieza que más ahorra es el **reloj adelantado**. Los guiones ya no esperan de verdad a que acabe cada animación: `avanza(p, 1500)` adelanta el reloj de la página 1.5 s en unas décimas y la página llega al mismo lugar.

## 2. Las herramientas

Todas viven en `scripts/` y levantan solas el servidor de desarrollo si hace falta.

### El ojo: ver cualquier pantalla ya

```
node scripts/ojo.cjs v1:trato                       laptop y teléfono, una hoja
node scripts/ojo.cjs v1:cartas v1:pesa crm          varias pantallas, un renglón cada una
node scripts/ojo.cjs v1:diagnostico --tam lap,tab,cel --giro bar
node scripts/ojo.cjs v1:espera --tecla ArrowRight --t 0.1,0.4,0.8,1.2,1.7   cuadros de una animación
node scripts/ojo.cjs /crm/agenda --clic "[data-nueva]"                       una ruta y una acción
node scripts/ojo.cjs demo:comandero/mesas
node scripts/ojo.cjs v1:problema=cuenta-tarda --tecla ArrowRight --t 0.8,2.4,3.9,5.6   el diagnóstico con ese solo problema
node scripts/escenas.cjs 5180 <carpeta> --giro cafeteria        las escenas de un local en una hoja (4 s); con `ya`, las resueltas; varias se separan con espacio o coma
node scripts/escenas.cjs 5180 <carpeta> --giro bar botella:ya --t 0.3,1.1,2.4 --ancho 440    una, grande, en esos segundos
node scripts/escena.cjs 5180 <carpeta> agenda cafeteria 390x844  «El siguiente paso» respuesta por respuesta, 50 cuadros en 14 s
node scripts/locales.cjs 5180                                    los 22 giros por dentro, cada problema y su solución (1 min)
node scripts/sistema.cjs 5180 --giro bar --tam cel --salida x.png   «Su sistema» pieza por pieza; sin `--giro` revisa los 22 en 45 s
node scripts/ojo.cjs v2:sistema --propuesta '{"demo_url":"…"}'   la segunda visita con otra propuesta (incluye, precio, prueba…)
node scripts/ojo.cjs mes mes:agenda mes:expediente --largo 1300  el CRM con un mes de trabajo inventado; `--largo` es el alto de la pantalla
node scripts/ojo.cjs presala:nombre --hora 21                    a esa hora: de 7 a 6 las fachadas salen de noche
node scripts/ojo.cjs para:problema=vacunas-se-pasan --giro veterinaria --t 0.5,2.5   la página del dueño con ese problema
node scripts/manos.cjs 5180 <salida.png> [giro…]                 de cerca, la mano que voltea el celular y lo enseña al final
node scripts/celulares.cjs 5180 <salida.png> [giro…]             de cerca, toda mano con celular en las escenas (los 22 giros en 25 s)
node scripts/importa.mjs                                         arregla los import de todo `src`; Vite no avisa si falta uno
```

Imprime una línea con los errores de la página, lo que se sale de la lámina en cada tamaño y dónde quedó la hoja. Sin argumentos lista los estados con nombre. Un estado nuevo se agrega en `ESTADOS` de `scripts/lib/soma.cjs`. Tres o cuatro `ojo.cjs` a la vez caben bien en la misma llamada.

### Cambio: qué pantallas cambiaron

```
node scripts/cambio.cjs                   las que tocan según los archivos cambiados, contra el último commit
node scripts/cambio.cjs visita crm        grupos: visita, crm, demos, todo
node scripts/cambio.cjs v1:trato          o pantallas sueltas
node scripts/cambio.cjs todo --contra main
node scripts/cambio.cjs --prueba          fotografía lo de ahora dos veces: dice qué pantallas no se repiten
```

Devuelve cuántas quedaron iguales y una hoja de antes y después solo con las que cambiaron, con el cambio en un recuadro rojo. Sirve para dos cosas: confirmar que el cambio que se quería sí se ve, y cazar lo que se movió sin querer. La primera vez contra un commit tarda el doble, porque fotografía también lo de antes; esas fotos se guardan.

Para que dos fotos de la misma pantalla salgan idénticas (medido: 107 de 107, varias vueltas seguidas), la página corre con el reloj detenido en una fecha fija, las animaciones de CSS pasan en el acto, el trazo vivo queda fijo en un segundo y el guion espera a que la red se calme antes de mover el reloj. Si `--prueba` marca una pantalla, algo ahí se mueve con su propio reloj: se arregla en `pagina`, `asentada` o `fotoFija` (`scripts/lib/soma.cjs`), no se ignora.

### Listo: ¿se puede subir?

```
node scripts/listo.mjs            lo que toca según los archivos cambiados
node scripts/listo.mjs rapido     sin navegador: 2 s
node scripts/listo.mjs visita     un grupo: datos, visita, visita2, intro, para, demos, crm
node scripts/listo.mjs crm --aparte   revisa una foto del código desde otra carpeta: aquí se sigue editando
node scripts/listo.mjs todo       todo: 55 s
node scripts/listo.mjs todo --otra-vez   aunque ya haya pasado con este código
```

Usa su propio servidor en un puerto libre, reparte el trabajo en los núcleos de la máquina y al final imprime una tabla con ✓ o ✗ y solo el detalle de lo que falló. Lo que ya pasó con el mismo código sale como «ya pasó» y no se repite: la huella sale del contenido de `src` y `scripts`, así que lo que se revisó con `--aparte` también cuenta. Sin `--aparte` no se edita `src` mientras corre, porque el resultado mezcla dos versiones.

### A clics: que lo que se guarda, se guarde

```
node scripts/crm-flujo.cjs 5180 [carpeta/] [caso…] [--tam cel|lap]   el CRM usado como en un día de trabajo: 33 casos en teléfono y laptop
node scripts/recibo.cjs 5180        el recibo que abre el cliente, con un servidor de mentira
node scripts/propuesta.cjs 5180     la propuesta por enlace, igual
npx vite build && node scripts/sin-senal.cjs   abre sin señal y avisa de versión nueva
node scripts/sincroniza.mjs         dos dispositivos con cuenta contra un Postgres de verdad (17 s)
node scripts/funciones.mjs          las seis funciones del servidor en Deno, con esa base y un Stripe de mentira (8 s)
node scripts/ancho.cjs 5180         desplazamiento de lado en el CRM, en seis anchos
```

Toda función de `supabase/functions` que se toque se prueba con `funciones.mjs` antes de instalarla: así salió que el pago confirmado por Stripe se ignoraba si el teléfono que lo anotó traía el reloj adelantado.

`sincroniza.mjs` corre las migraciones del repo en un Postgres dentro de Node (`scripts/lib/nube.mjs`) y le contesta a la app como Supabase. Todo cambio en `src/data/store.js`, en `esquema.js` o en una migración pasa por ahí: la primera vez que se corrió salieron seis formas de perder un cambio que nadie habría notado hasta que faltara algo. Una fila del almacén no se edita en su lugar: se manda el cambio con `store.guardar` (en desarrollo van congeladas y truena).

Una foto no dice si el botón hace algo. Cada diálogo o botón nuevo del CRM se agrega como caso en `crm-flujo.cjs`: así salieron el «Qué lleva» que abría otro menú y el giro que se quitaba al tocarlo. La carpeta se escribe con `/` al final; sin eso se lee como nombre de caso.

### Entrega: un comando

```
node scripts/entrega.mjs mensaje.txt --copia <ruta del html que se publica>
node scripts/entrega.mjs mensaje.txt --ensayo      revisa y dice qué subiría, sin subir
```

Con `--aparte` le toma una foto al código y hace todo desde otra carpeta: mientras se comprueba y se sube (uno o dos minutos), aquí se sigue editando la parte que sigue. Es la forma normal de entregar por partes; se corre de fondo.

```
node scripts/entrega.mjs mensaje.txt --aparte --grupos visita,visita2 --copia <ruta>
```

Escribe el mapa, corre `listo.mjs`, copia la app compilada, hace el commit con el mensaje del archivo y sube la rama y luego `main`. Se detiene en lo primero que falle y nunca fuerza una subida. Lo único que queda a mano es publicar el artefacto.

### Video: enseñar una animación por mensaje

```
node scripts/video.cjs v1:trato salida.mp4 --dur 12 --pasos "0.5:ArrowRight, 9:s"   con --sonido madera lleva audio
node scripts/sonidos.mjs                                   mide los 18 sonidos en 2 s
```

Graba cuadro por cuadro con el reloj detenido, así sale parejo aunque la máquina vaya lenta. Sirve para que Alex y Dalí la vean desde el teléfono y para reels. Tarda unas tres veces lo que dura el video.

### Fluidez: cuántos cuadros por segundo

```
node scripts/fps.cjs v1:cartas --giro hotel --tecla ArrowRight --tramos 0-2,2-5 --frena 4 --tam lap,cel
node scripts/perfil.cjs v1:cita --giro cafeteria --tam lap     qué se escribe en cada segundo y en qué se va el tiempo
```

Van siempre solos: con otra cosa corriendo, el número no vale. `perfil.cjs` dice qué atributo se escribe sin necesidad; así salió lo de las estrellas (una línea, 15 cuadros más por segundo).

Las escenas en 3D pintan de dos maneras: con la tarjeta de video (con profundidad) y con el pintor sencillo, que entra solo cuando no la hay o va a tirones. Para medir o mirar uno en particular, `localStorage 'soma.gl'` en `'1'` o `'0'`; en `tresd.cjs`, `--gl 0`.

### El mapa

`docs/MAPA.md` lista las rutas, cada archivo con lo que es y lo que exporta, en qué hoja de estilos vive cada prefijo de clase, los guiones y las skills. Se lee al empezar una sesión o al buscar dónde va algo. Lo regenera `node scripts/mapa.mjs` (y cada entrega).

### La biblioteca de los guiones

`scripts/lib/soma.cjs` trae lo que comparten: `pagina` (modo local, errores a la mano, reloj), `avanza`, `entra` (espera a que la ruta esté montada), `siembra` (un negocio con su visita en cualquier lámina), `ponEstado`, `fotoFija`, `medir` (qué se sale), las hojas de contacto y `servidor`. Un guion nuevo empieza de ahí, no de cero.

## 3. El ciclo de trabajo

1. **Ubicarse** con `docs/MAPA.md`. Leer solo el pedazo que se va a tocar.
2. **Cambiar** en tandas: se anota todo lo que hay que arreglar y se arregla en una pasada.
3. **Ver** con `ojo.cjs` las pantallas tocadas, varias en una sola llamada.
4. **Comparar** con `cambio.cjs`: lo que cambió es lo que se quería y nada más.
5. **Comprobar** con `listo.mjs` el grupo tocado. `todo` va una vez, al final.
6. **Entregar** con `entrega.mjs` y publicar.

Un arreglo chico (un texto, un color, un margen) hace 3 y 6: menos de un minuto de máquina.

## 4. Las reglas

1. **Una llamada, muchas respuestas.** Se piden varias pantallas, varios tamaños o varias búsquedas en la misma llamada. Cada ida y vuelta cuesta más que la máquina.
2. **Juntar arreglos.** Una vuelta por arreglo es lo que más tiempo cuesta.
3. **Mirar poco y bien.** Primero la hoja con muchas fotos chicas; a tamaño real (`--grande`) solo las dos o tres que deciden.
4. **Lo que se deshace, se decide rápido.** Un color, un texto o un tiempo de animación se prueban, no se piensan diez minutos. Se piensa despacio lo que no tiene regreso: datos, base, lo que ve un cliente.
5. **Entregar por partes.** Cada pieza terminada se sube y se avisa. Y después de cada tanda, un guardado a la rama aunque no esté lista: la máquina se puede reemplazar y lo que no se subió se pierde (el 22 de diciembre se perdieron ocho escenas así).
6. **Lo lento corre de fondo.** Mientras corre una comprobación larga se escribe lo que no dependa de ella.
7. **Nada de esperas fijas.** En un guion se usa `avanza` (reloj) o se espera a que aparezca lo que se necesita. `waitForTimeout` solo para medir tiempo de verdad (cuadros por segundo).
8. **Avisar seguido.** Una línea cada tantos pasos diciendo qué se está haciendo.
9. **Si algo se repite tres veces, se vuelve herramienta** y se anota aquí.

## 5. Precisión

- Lo que se afirma, se corrió. Si no se corrió, se dice.
- Antes de editar un archivo que cambió, se vuelve a leer el pedazo.
- `src/crm/marco.js` escucha en todo el CRM los botones con `data-mas`, `data-buscar`, `data-sync` y `data-salir`. Ningún otro botón usa esos nombres: abriría dos cosas a la vez.
- Una falla que solo sale en el servidor de desarrollo de siempre puede ser suya: después de muchas recargas en caliente quedan dos copias del almacén. Se repite en uno recién levantado antes de buscarla en el código. Una prueba que necesite el almacén importa la dirección que ya cargó la página (`performance.getEntriesByType('resource')`), no la de memoria.
- Lo que dice un texto se prueba en un giro que no sea comida (una ferretería, un salón): ahí salen los «mesero» y las «mesas» que no van.
- Los reemplazos por guion llevan `assert` de que el texto estaba una sola vez: si el archivo no es el esperado, truena en vez de romper algo en silencio.
- Animaciones: se revisan en cuadros detenidos (`ojo.cjs --t`, `scripts/intro.cjs` o `scripts/local.cjs`), no a ojo en tiempo real. Si la escena es una función del tiempo, se congela con `Trazo.fija(segundo)`: siete escenas salen en 17 s.
- Fluidez: se mide con el procesador frenado 4 veces y se compara contra la intro en la misma corrida (da 60). Un número solo no dice nada, porque la máquina de prueba cambia de un día a otro.
- Antes de optimizar, se saca el perfil. El 21 de diciembre el gasto no estaba en la animación nueva: el CRM seguía animándose escondido detrás de la presentación.
- Una pantalla que `cambio.cjs` marca y no se esperaba es un hallazgo: se mira antes de subir.

## 6. Gusto

El estilo lo decide `ui-soma`, el movimiento de interfaz `animate`, lo dibujado `soma-animation` y los textos `soma-copywriting`. Los veredictos de Alex están en esas skills: se leen antes de proponer.

## 7. Lo que falta

- `scripts/intro.cjs` sigue tardando 24 s (32 s cuando corre junto con lo demás): mide cuadros por segundo en tiempo de verdad y fotografía la película cuadro por cuadro. `scripts/configurador.cjs` (15 s) todavía espera en tiempo de verdad.
- Comparar contra un commit anterior a `e4d9ce7` (16 dic) da diferencias falsas en lo dibujado: esa versión de la app no trae los avisos para fotos repetibles.
- `cambio.cjs` no ve las animaciones: fotografía cada pantalla ya asentada. El movimiento se revisa con `ojo.cjs --t`.
- Hay guiones sueltos de revisiones viejas en `scripts/` (el mapa los marca): se pueden borrar cuando Alex lo apruebe.
