#!/bin/bash
# «Cada cosa, su arte». bash haz.sh tigre|paciencia|tiempo|domingos|celular|tienda|gato|corto|billete|ratero|dedo|manana|manana-foto|manana-pagina|mensajes [escala] [muestras]
# (0.3 y 6 para un boceto; 1 y 32 para la buena). BLENDER: el python que trae bpy, numpy, pillow y scipy. Las letras son libres (OFL).
set -e
cd "$(dirname "$0")"; QUE=${1:-tigre}; E=${2:-0.3}; M=${3:-6}; B=${BLENDER:-python3}; export PYTHONDONTWRITEBYTECODE=1
mkdir -p 3d/deco 3d/tela 3d/sale letras
python3 -c 'import fontTools, brotli, cv2, OpenEXR, PIL, numpy' 2>/dev/null || python3 -m pip install -q fonttools brotli opencv-python-headless OpenEXR pillow numpy  # lo que usa el python de afuera de Blender
[ -d letras/node_modules/@fontsource/diplomata-sc ] || npm i --silent --no-audit --no-fund --prefix letras @fontsource/{anton,abril-fatface,alfa-slab-one,old-standard-tt,bowlby-one,homemade-apple,shrikhand,rubik-dirt,diplomata-sc,pinyon-script,archivo-black}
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
prepara(){ # lo que usa la tienda completa
    [ -f 3d/deco/cobija-0.png ] || python3 tigre.py
    python3 -c "
import glob,os
import numpy as np
from PIL import Image
if not os.path.exists('hoja-neg.png'): Image.fromarray(255-(np.asarray(Image.open('hoja-i2.png').convert('L'))*0.9).astype(np.uint8)).convert('RGB').save('hoja-neg.png')
for f in glob.glob('recortes/*.webp'):
    n=os.path.basename(f)[:-5]; Image.open(f).save(('3d/' if n.startswith('pantalla') else '3d/deco/')+n+'.png')"
    [ -f 3d/deco/manana.png ] || (mkdir -p entrega; cd manana && python3 capas.py 2 && python3 estampa.py 2 && python3 hoja3d.py)  # el cuadro de la repisa
    [ -f 3d/deco/billete.png ] || python3 -c "from PIL import Image; Image.new('RGBA',(560,1137),(246,196,172,255)).save('3d/deco/billete.png')"  # en lo que se imprime el bueno
}
junta(){ ffmpeg -v error -y -framerate 24 -i "$1" -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -movflags +faststart "$2"; }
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
    prepara; [ -f 3d/deco/bill/frente-1.png ] || bash haz.sh billete
    C="${4:-$([ "$QUE" = gato ] && echo 0 || echo 24)}"; X=$([ "$QUE" = gato ] && echo "gato gato2d.py 1080 2000" || echo "capas tienda2d.py 1170 90000"); read -r MODO REV ANCHO PEL <<< "$X"
    PELOS=${PELOS:-$PEL} $B 3d/gag5.py "$MODO" "$E" "$M" "$QUE" "$C"
    for f in ${C//,/ }; do python3 "$REV" "3d/sale/$QUE-$(printf %03d "$f")" "$ANCHO" "$QUE-$(printf %03d "$f").png"; done ;;
  corto)      # «Ya, ya» completo: la pared se saca una vez (base) y luego nomás lo que se mueve. En 4 núcleos, unos 10 minutos con 0.56 y 7
    bash haz.sh gato 0.1 1 0; C="${4:-$(seq -s, 0 115)}"; export SOMA_3D="$PWD/3d/gysale" SIGUE=1 PELOS=300; mkdir -p 3d/gysale
    PEDAZO=0 $B 3d/gag5.py gato "$E" "$M" base 0; PEDAZO=1 $B 3d/gag5.py gato "$E" "$M" gy "$C"; sleep 5
    python3 video_gato.py revela 0 1; [ -n "$4" ] || python3 video_gato.py arma ya-ya.mp4 ;;
  billete)    # el de cien: posan el señor y el gato, se graban a buril y se imprime por los dos lados. Unos 3 minutos
    prepara; mkdir -p 3d/grabado entrega; SOMA_3D="$PWD/3d/grabado" $B 3d/retrato3d.py 1.2 24; $B 3d/gatoretrato.py
    python3 grabados.py senor gato pillo; python3 billete.py; python3 billete-muestra.py ;;
  ratero)     # «El ratero» completo: 324 cuadros a 24 por segundo. Con 0.52 y 4, unos 20 minutos en 4 núcleos
              # OJO: las capas pesan 28 MB por cuadro, o sea 9 GB el corto. Borra las de la vuelta anterior antes de empezar otra
    prepara; [ -f 3d/deco/bill/luz-guino.png ] || bash haz.sh billete
    C="${4:-$(seq -s, 0 323)}"; mkdir -p rf; SIGUE=1 $B 3d/ratero3d.py "$E" "$M" rf "$C"; SIGUE=1 python3 ratero2d.py 3d/ratero/rf rf/rf 1080 "$C"
    [ -n "$4" ] || junta rf/rf-%03d.png el-ratero.mp4 ;;
  dedo)       # los cuadros de la página que contesta al dedo (docs/web/rediseno/ratero). Con 0.55 y 6
    prepara; [ -f 3d/deco/bill/luz-guino.png ] || bash haz.sh billete
    C="${4:-$(seq -s, 0 2 61),$(seq -s, 62 101),$(seq -s, 102 2 149)}"; mkdir -p dedo/g; ENTERO=1 $B 3d/dedo3d.py "$E" "$M" base 0; $B 3d/dedo3d.py "$E" "$M" d "$C"
    python3 dedo2d.py 780 -1; python3 dedo2d.py 780 "$C" ;;
  manana)     # el cuadro: se dibuja, se cortan las dos planchas y se imprime. Un minuto
    mkdir -p entrega 3d/deco; cd manana && python3 capas.py 2 && python3 estampa.py 2 && python3 hojas.py && python3 hoja3d.py ;;
  manana-foto) # enmarcado, en la repisa. Con 1.25 y 70
    prepara; [ -f 3d/deco/manana.png ] || bash haz.sh manana; $B 3d/manana_foto.py "$E" "$M" "$PWD/manana-en-su-marco.png" ;;
  manana-pagina) # las piezas de la página donde le jalas al hilo; quedan en manana/web
    prepara; [ -f 3d/deco/blanca.png ] || bash haz.sh manana; mkdir -p manana/web/i 3d/sale
    (cd manana; for p in tintas figuras datos; do python3 piezas.py $p; done)
    for m in alta ancha; do SOMA_3D="$PWD/3d/sale" DONDE=2.9,3 $B 3d/pared3d.py "$E" "$M" $m; done; python3 pared2d.py alta 1800; python3 pared2d.py ancha 3200 ;;
  mensajes)   # la tienda, el señor, el celular y el gato de «Pero te escribieron»; quedan en picos/web/g. Con 0.72 y 10, unos 8 minutos en 4 núcleos
    prepara; mkdir -p 3d/picos 3d/cara picos/web/g; $B 3d/cara3d.py 1.7 14  # el retrato del gato, el que cuenta
    export SOMA_3D="$PWD/3d/picos" ANCHO=1.36; $B 3d/picos3d.py "$E" "$M" base va0; $B 3d/picos3d.py "$E" "$M" noche noche
    P=va0,va1,va2,va3,a0,a1,a2,b0,b1,b2,c0,c1,c2,d0,d1,d2,e1,f0,f1,f2,f3; G=g1,g2,g3,g4,h1,h2,h3
    PEDAZO=s $B 3d/picos3d.py "$E" "$M" s $P; PEDAZO=t $B 3d/picos3d.py "$E" "$M" t t0,t1,t2; PEDAZO=g $B 3d/picos3d.py "$E" "$M" g $G
    for q in grano base noche s:$P t:t0,t1,t2 g:$G; do python3 picos2d.py $q; done; python3 vida2d.py; python3 cara2d.py 440 ojo,lado,abajo,medio,duerme,oreja ;;
  *) echo "no conozco «$QUE»"; exit 1 ;;
esac
