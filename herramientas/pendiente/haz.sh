#!/bin/bash
# De cero a los tres pósters. bash haz.sh [escala] [muestras]   (0.35 y 12 para un boceto; 1 y 40 para el bueno)
# BLENDER: el python que trae bpy. Las letras son libres (OFL) y se bajan solas la primera vez.
set -e
cd "$(dirname "$0")"; E=${1:-0.35}; M=${2:-12}; B=${BLENDER:-python3}; export PYTHONDONTWRITEBYTECODE=1
mkdir -p letras sale
[ -d letras/node_modules ] || npm i --silent --no-audit --no-fund --prefix letras @fontsource/{anton,abril-fatface,alfa-slab-one,playfair-display,old-standard-tt,league-gothic,bowlby-one,ultra,unifrakturcook,pt-serif,homemade-apple,shrikhand}
python3 fotos.py                                                 # las fotos en puntos
node hojas.cjs & node recortes.cjs & wait                        # las hojas y las letras cortadas
python3 fotos.py tinta
node foto.cjs letrero.html sale/letrero.png 1260 860 1
node foto.cjs pantalla.html sale/pantalla-caja.png 390 844 2
$B monedas.py 0.9 40 && python3 recorta.py sale/monedas.png sale/rec-monedas 16 22
for p in 1 2 3; do $B poster$p.py $E $M poster$p; done
node carteles.cjs 3 1:poster1 2:poster2 3:poster3                # con su cabecera y su texto
