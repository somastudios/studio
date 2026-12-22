# El 3D por cuadros

Un escenario es una foto renderizada en Blender y, encima, los pedazos que cambian, cuadro por cuadro.
No hay modelo 3D en el navegador: pesa poco, abre rápido y se ve como un render, porque lo es.

Hechos: `cocina` (la comanda y la campana), `pizarron` (los frascos), `salon` (la maqueta con lámparas)
y `monedas` (siete pilas). Se tocan en `#/demo/comandero/mesas`, `#/demo/cocina/agotados`,
`#/demo/salon/mapa` y `#/demo/tablero/hoy`.

## Preparar la máquina

```
python3 -m venv ~/blender && ~/blender/bin/pip install bpy pillow numpy     # un solo Python, sin abrir Blender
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
- Una escena enseña una idea y se acaba en menos de medio minuto. Tres toques, una frase a la vez.
