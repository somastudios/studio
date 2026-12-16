---
name: soma-coding
description: Cómo programar rápido y sin fallas en el repo de Soma (studio). Úsala al empezar cualquier cambio de código aquí, al verificar antes de subir, o cuando el trabajo se sienta lento. Trae el verificador único (scripts/listo.mjs), qué revisar según lo que se tocó, y las reglas para no perder tiempo.
---

# Soma Coding

Rápido, preciso y con gusto. Lo que sigue salió de medir una sesión lenta (16 dic), no de teoría.

## 1. Dónde se va el tiempo (medido)

| Cosa | Tarda |
|---|---|
| Compilar (`npx vite build`) | 1.3 s |
| Contenido, reglas de piso y fotos | 0.1 s cada una |
| Las comprobaciones con navegador, una tras otra | unos 12 min |
| Las mismas, en paralelo con `listo.mjs` | 3 min 15 s |

Compilar nunca fue el problema. El tiempo se iba en tres cosas: comprobaciones con navegador corridas una por una, arreglar una cosa por vuelta (cada vuelta repite la espera) y pensar de más en decisiones que se pueden deshacer.

## 2. Un solo comando para saber si está listo

```
node scripts/listo.mjs            # lo que toca según los archivos cambiados
node scripts/listo.mjs rapido     # sin navegador: segundos
node scripts/listo.mjs visita     # un grupo: datos, visita, visita2, intro, demos, crm
node scripts/listo.mjs todo       # todo, antes de una entrega grande
```

- Levanta su propio servidor en un puerto libre y lo apaga. No depende del de desarrollo, así que se puede seguir editando mientras corre.
- Reparte el trabajo en los núcleos de la máquina. Al final imprime una tabla con ✓ o ✗ y el tiempo de cada cosa, y solo el detalle de lo que falló.
- Si falla, se arregla y se corre solo ese grupo. `todo` va una vez, al final.

## 3. Las reglas

1. **Primero el grupo, luego todo.** Mientras se trabaja se corre el grupo que se tocó. `todo` solo antes de subir.
2. **Juntar arreglos.** Se mira una tanda de capturas, se anota todo lo que está mal y se arregla en una sola pasada. Una vuelta por arreglo es lo que más tiempo cuesta.
3. **Mirar poco y bien.** Una hoja de contacto con muchos cuadros chicos primero; a tamaño real solo los dos o tres que deciden.
4. **Lo que se deshace, se decide rápido.** Un color, un texto o un tiempo de animación no se piensan diez minutos: se prueban. Se piensa despacio lo que no tiene regreso (datos, base, lo que ve un cliente).
5. **Entregar por partes.** Cada pieza terminada se sube y se avisa. Nadie espera una hora para ver algo.
6. **Lo lento corre de fondo.** Mientras corre una comprobación larga se escribe documentación, textos o lo que no dependa de ella.
7. **Sin esperas fijas nuevas.** En un guion de navegador se espera a que aparezca lo que se necesita (`waitForSelector`, `waitForFunction`), no un número de milisegundos. Las que ya hay se cambian cuando se toque ese guion.
8. **Avisar seguido.** Una línea cada tantos pasos diciendo qué se está haciendo.

## 4. Precisión

- Lo que se afirma, se corrió. Si no se corrió, se dice.
- Antes de editar un archivo que cambió, se vuelve a leer el pedazo.
- Los reemplazos llevan `assert` de que el texto estaba una sola vez: si el archivo no es el esperado, truena en vez de romper algo en silencio.
- Animaciones: se revisan en cuadros detenidos (`scripts/intro.cjs` es el modelo), no «a ojo» en tiempo real.

## 5. Gusto

El estilo lo decide `ui-soma`, el movimiento de interfaz `animate`, lo dibujado `soma-animation` y los textos `soma-copywriting`. Los veredictos de Alex están en esas skills: se leen antes de proponer.

## 6. Lo que falta medir

- Cambiar las esperas fijas de `hoja.cjs`, `humo.cjs` y `recorrido.cjs` por esperas a condición. Estimado, sin medir: bajar de 3 min a cerca de 1.5.
- Una máquina con más núcleos reparte más: hoy son 4.
