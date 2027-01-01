# hoja.py salida alto columnas archivos…   una hoja con varios cuadros y su número
import sys, os
from PIL import Image, ImageDraw
sal, h, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = [f for f in sys.argv[4:] if os.path.exists(f)]
a = [Image.open(f).convert('RGB') for f in fs]; a = [i.resize((round(i.width * h / i.height), h)) for i in a]; w = a[0].width
o = Image.new('RGB', (n * (w + 6), -(-len(a) // n) * (h + 6)), (80, 80, 80)); d = ImageDraw.Draw(o)
for i, x in enumerate(a):
    o.paste(x, (i % n * (w + 6), i // n * (h + 6))); d.text((i % n * (w + 6) + 4, i // n * (h + 6) + 2), os.path.basename(fs[i])[:-4], fill=(255, 255, 0))
o.save(sal); print(len(a), o.size)
