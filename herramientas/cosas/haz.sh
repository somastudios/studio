#!/bin/bash
# «Cada cosa, su arte». bash haz.sh tigre|paciencia|tiempo|domingos|celular|tienda|gato|corto [escala] [muestras]
# (0.3 y 6 para un boceto; 1 y 32 para la buena). BLENDER: el python que trae bpy, numpy, pillow y scipy. Las letras son libres (OFL).
set -e
cd "$(dirname "$0")"; QUE=${1:-tigre}; E=${2:-0.3}; M=${3:-6}; B=${BLENDER:-python3}; export PYTHONDONTWRITEBYTECODE=1
mkdir -p 3d/deco 3d/tela 3d/sale letras
[ -d letras/node_modules ] || npm i --silent --no-audit --no-fund --prefix letras @fontsource/{anton,abril-fatface,alfa-slab-one,old-standard-tt,bowlby-one,homemade-apple,shrikhand,rubik-dirt}
if [ ! -f hoja-c2.png ]; then  # el periódico sale del otro juego de guiones
  (cd ../pendiente && mkdir -p letras sale && { [ -d letras/node_modules ] || cp -r ../cosas/letras/node_modules letras/; } && { [ -d letras/node_modules/@fontsource/ultra ] || npm i --silent --no-audit --no-fund --prefix letras @fontsource/{playfair-display,league-gothic,ultra,unifrakturcook,pt-serif}; } && python3 fotos.py && node hojas.cjs)
  cp ../pendiente/sale/hoja-*.png .
fi
[ -f 3d/deco/pij-S.png ] || { python3 decorado.py; python3 decorado3.py; }
foto(){ # guion salida efectos…
  $B 3d/$1.py capas "$E" "$M" "$2" 0; python3 recorta.py "3d/sale/$2-000" 1080 "$2.png" 1.0 "${@:3}"
}
[ -f 3d/deco/peltre.png ] || python3 -c "
import numpy as np
from PIL import Image, ImageDraw
q=np.random.default_rng(5); im=Image.new('RGB',(900,1800),(34,104,88)); d=ImageDraw.Draw(im)
for _ in range(5200):
    x,y,t=q.uniform(0,900),q.uniform(0,1800),q.choice([1,1.6,2.4,3.6,5.5],p=[.4,.28,.18,.1,.04]); d.ellipse((x-t,y-t*q.uniform(.7,1.3),x+t,y+t),fill=(250,242,222))
im.save('3d/deco/peltre.png')"
case "$QUE" in
  tigre)      # la cobija: el dibujo, la caída de la tela y la foto
    [ -f 3d/deco/cobija-0.png ] || python3 tigre.py
    [ -f 3d/tela/cobija.npz ] || $B 3d/cobija_sim.py 60
    PELOS=${PELOS:-60000} foto cobija3d sueno naranja ;;
  paciencia)  python3 paciencia.py; foto veladora3d paciencia flama vivo ;;
  tiempo)     python3 tiempo.py; foto tarjeta3d tiempo vivo ;;
  domingos)   python3 domingos.py; python3 lado.py; foto galletas3d domingos vivo ;;
  celular)    $B 3d/celular3d.py cuerpo "$E" "$M" "${4:-0,8}"; $B 3d/celular3d.py fondo "$E" "$M" ;;
  tienda|gato)  # todo junto, en el local del señor: la cobija cuelga de la barra. El 4.º dato son los cuadros (0 a 47: se va).
              # gato: de cerquita, «Ya, ya» (0 a 115)
    [ -f 3d/deco/cobija-0.png ] || python3 tigre.py
    python3 -c "
import glob,os
import numpy as np
from PIL import Image
if not os.path.exists('hoja-neg.png'): Image.fromarray(255-(np.asarray(Image.open('hoja-i2.png').convert('L'))*0.9).astype(np.uint8)).convert('RGB').save('hoja-neg.png')
for f in glob.glob('recortes/*.webp'):
    n=os.path.basename(f)[:-5]; Image.open(f).save(('3d/' if n.startswith('pantalla') else '3d/deco/')+n+'.png')"
    python3 billete.py; C="${4:-$([ "$QUE" = gato ] && echo 0 || echo 24)}"; X=$([ "$QUE" = gato ] && echo "gato gato2d.py 1080 2000" || echo "capas tienda2d.py 1170 90000"); read -r MODO REV ANCHO PEL <<< "$X"
    PELOS=${PELOS:-$PEL} $B 3d/gag5.py "$MODO" "$E" "$M" "$QUE" "$C"
    for f in ${C//,/ }; do python3 "$REV" "3d/sale/$QUE-$(printf %03d "$f")" "$ANCHO" "$QUE-$(printf %03d "$f").png"; done ;;
  corto)      # «Ya, ya» completo: la pared se saca una vez (base) y luego nomás lo que se mueve. En 4 núcleos, unos 10 minutos con 0.56 y 7
    bash haz.sh gato 0.1 1 0; C="${4:-$(seq -s, 0 115)}"; export SOMA_3D="$PWD/3d/gysale" SIGUE=1 PELOS=300; mkdir -p 3d/gysale
    PEDAZO=0 $B 3d/gag5.py gato "$E" "$M" base 0; PEDAZO=1 $B 3d/gag5.py gato "$E" "$M" gy "$C"; sleep 5
    python3 video_gato.py revela 0 1; [ -n "$4" ] || python3 video_gato.py arma ya-ya.mp4 ;;
  *) echo "no conozco «$QUE»"; exit 1 ;;
esac
