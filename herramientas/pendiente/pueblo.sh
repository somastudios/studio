#!/bin/bash
# El pueblito de periódico, de cero a la película. bash pueblo.sh   (antes, una vez: bash haz.sh, que hace las hojas)
# BLENDER: el python que trae bpy. Cada cuadro que ya está hecho no se repite; para rehacer uno, se borra de sale/.
set -e
cd "$(dirname "$0")"; B=${BLENDER:-python3}; export PYTHONDONTWRITEBYTECODE=1
node chismes.cjs; node foto.cjs rotulo.html sale/rotulo.png 1500 340 1; node foto.cjs mensajes.html sale/pantalla-mensajes.png 390 844 2; node foto.cjs mensajes-ya.html sale/pantalla-mensajes-ya.png 390 844 2
$B tienda.py atorado 0.5 18 @k-no-todo,k-no-mensajes,k-no-caja,k-no-gente,k-no-hora; $B tienda.py fluye 0.5 18 @k-ya-todo,k-ya-mensajes,k-ya-caja,k-ya-gente,k-ya-hora
$B pueblo.py noche 0.62 20 k-lejos,k-frente; $B pueblo.py noche 0.62 20 capa; $B pueblo.py amanece 0.62 24 t-amanece
$B pueblo.py noche 0.42 12 baja,mete; $B tienda.py atorado 0.42 12 @abre; $B tienda.py fluye 0.42 12 @cierra; $B pueblo.py dia 0.42 12 saca,sube
node graba.cjs video sale/pelicula.mp4 24; node diagnostico.cjs
