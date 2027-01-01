#!/bin/bash
# «Cada cosa, su arte»: la cobija de tigre y el celular del señor. bash haz.sh tigre|celular [escala] [muestras]
# (0.3 y 6 para un boceto; 1 y 32 para la buena). BLENDER: el python que trae bpy. Las letras son libres (OFL).
set -e
cd "$(dirname "$0")"; QUE=${1:-tigre}; E=${2:-0.3}; M=${3:-6}; B=${BLENDER:-python3}; export PYTHONDONTWRITEBYTECODE=1
mkdir -p 3d/deco 3d/tela 3d/sale letras
[ -d letras/node_modules ] || npm i --silent --no-audit --no-fund --prefix letras @fontsource/{anton,abril-fatface,alfa-slab-one,old-standard-tt,bowlby-one,homemade-apple,shrikhand,rubik-dirt}
if [ ! -f hoja-c2.png ]; then  # el periódico sale del otro juego de guiones
  (cd ../pendiente && mkdir -p letras sale && { [ -d letras/node_modules ] || cp -r ../cosas/letras/node_modules letras/; } && { [ -d letras/node_modules/@fontsource/ultra ] || npm i --silent --no-audit --no-fund --prefix letras @fontsource/{playfair-display,league-gothic,ultra,unifrakturcook,pt-serif}; } && python3 fotos.py && node hojas.cjs)
  cp ../pendiente/sale/hoja-*.png .
fi
[ -f 3d/deco/pij-S.png ] || { python3 decorado.py; python3 decorado3.py; }
if [ "$QUE" = tigre ]; then
  [ -f 3d/deco/cobija-0.png ] || python3 tigre.py        # el dibujo: dormido y con un ojo abierto
  [ -f 3d/tela/cobija.npz ] || $B 3d/cobija_sim.py 60    # la cobija cae sobre él
  PELOS=${PELOS:-60000} $B 3d/cobija3d.py capas "$E" "$M" tigre "${4:-0}"
  python3 recorta.py 3d/sale/tigre-000 1080 sueno.png 1.0 naranja
else
  $B 3d/celular3d.py cuerpo "$E" "$M" "${4:-0,8}"        # 0-5 esperando, 6-11 sonando
  $B 3d/celular3d.py fondo "$E" "$M"
fi
