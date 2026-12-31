# El 3D por cuadros

Un escenario es una foto renderizada en Blender y, encima, los pedazos que cambian, cuadro por cuadro.
No hay modelo 3D en el navegador: pesa poco, abre rápido y se ve como un render, porque lo es.

Hechos: `cocina` (la comanda y la campana), `pizarron` (los frascos), `salon` (la maqueta con lámparas)
y `monedas` (siete pilas). Se tocan en `#/demo/comandero/mesas`, `#/demo/cocina/agotados`,
`#/demo/salon/mapa` y `#/demo/tablero/hoy`.

## Preparar la máquina

```
python3 -m venv ~/blender && ~/blender/bin/pip install bpy pillow numpy scipy shapely fonttools brotli   # un solo Python, sin abrir Blender
export BLENDER=~/blender/bin/python SOMA_3D=/tmp/soma-3d                    # ahí quedan los cuadros
```

## Hacer uno nuevo

1. **Elige un objeto que ya tenga ese trabajo.** La comanda sale de una impresora, lo agotado se tacha
   en el pizarrón, la mesa se prende. Si el objeto no hace nada, es adorno y sobra.
2. **Escribe el set** (`barberia.py`), con `cocina.py` o `monedas.py` de modelo. 1 unidad son 10 cm.
   `S.foto()` guarda la foto y `S.pieza(nombre, n, mueve, region)` los cuadros de lo que cambia.
   `S.plano(nombre, esquinas)` apunta una superficie donde después se escribe en vivo.
3. **Acomoda en borrador** hasta que la foto sola se vea bien: `$BLENDER barberia.py --borrador --foto`
   tarda medio minuto. La luz se decide aquí, no después.
4. **Haz la buena:** `./haz.sh barberia`. Entre 5 y 25 minutos; deja `public/3d/barberia/` y sus
   medidas en `src/demos/escenas/sets.json`.
5. **Cuenta la historia** en `src/demos/escenas/barberia.js` y regístrala en `index.js`: qué pantalla
   abre con ella.
6. **Recórrela:** `node scripts/tresd.cjs 5180 --solo barberia --hoja /tmp/x.png`.

## Los cortos de la página pública

`lugares.py` (taquería, barbería, abarrotes, caja y buró) y `libreta.py` (la libreta y el mostrador del final) hacen su
foto y además un corto: lo que pasa ahí, a doce cuadros por segundo, sin manos y sin audio. Cada uno en dos formas,
acostada para compu y parada para teléfono. `fonttools` y `brotli` son para leer la letra de Soma, que viene en woff2;
sin ellos los números, los letreros y las pantallas no salen.

```
$BLENDER lugares.py taqueria --alto --corto --escala=0.34 --hoja=0,8,16,24,32,40   # la hoja de cuadros chicos: aquí se decide
$BLENDER lugares.py taqueria --alto                      # la foto buena, y otra vez con --profundidad
$BLENDER lugares.py taqueria --alto --corto --escala=0.6 --sigue                   # el corto; si se corta, sigue donde iba
node ../anillo/cortos_pantallas.cjs <puerto> <carpeta>   # lo que se ve en el celular mientras tanto
$BLENDER lugares_hojas.py  $SOMA_3D ../../public/web ../../src/web/lugares.json
$BLENDER cortos_hojas.py   $SOMA_3D <carpeta> ../../public/web ../../src/web/cortos.json [cual…]
$BLENDER libreta_hojas.py  $SOMA_3D <carpeta> ../../public/web ../../src/web/libreta.json
$BLENDER minis.py ../../public/web ../../src/web/minis.json                        # las miniaturas, siempre al final
```

- Se renderiza un cuadro por **estado**, no por cuadro de video, y de cada uno nada más el pedazo que cambió. Un corto
  de cinco segundos son entre 20 y 55 renders chicos: de 5 a 10 minutos en cuatro núcleos. En los lugares cada pedazo
  se pega sobre la foto; en la libreta, sobre el estado de antes (`sobre`, en su `corto.json`), porque ahí todo se queda
  como lo dejó el anterior.
- El último cuadro del corto tiene que ser la foto. Si se cambia el set, van los dos otra vez.
- La foto y su corto se suben juntos: la composición es la misma o se ve el brinco.

## Lo que ya aprendimos

- La cámara no se mueve al renderizar. El movimiento sale de la profundidad (`--profundidad`), así que
  nada importante debe tocar la orilla de la foto.
- El tercio izquierdo va despejado: en laptop ahí va el teléfono. Abajo también, ahí va la frase.
- En un teléfono parado se ve casi cuadrado. Todo lo que se toca tiene que caber en ese recorte.
- Lo que cambia de a poco (un nivel que baja) se mezcla entre cuadros con `suave: true`. Lo que se
  recorre, no: se ve doble.
- Una lámpara se renderiza sola en lo oscuro (así lo hace `salon.py`, y se declara en `luces`) y en el
  navegador se suma del color que toque. Con eso, una sola pasada da todos los colores.
- Un cable o una pata muy delgada se rompe al mover la cámara; `empaca.py` lo manda al fondo.
- Antes de gastar el corto, la foto buena se ve a tamaño completo y por pedazos. En chico no se nota que una hoja
  atraviesa una moneda o que a un letrero se le asoma el cartón de atrás.
- Lo que crece sobre una cuadrícula (el café) enseña los cuadritos. Se calcula qué tan adentro está cada punto, con
  fracciones, y de ahí salen la altura y la orilla (`pon_charco`, en `libreta.py`).
- Una escena enseña una idea y se acaba en menos de medio minuto. Tres toques, una frase a la vez.
