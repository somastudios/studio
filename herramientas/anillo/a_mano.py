"""La letra a mano de la portada (Homemade Apple, Apache 2.0), en dos archivos: el de las letras que dice hoy la página
(4 KB en vez de 47) y el de todas las demás, que el navegador nada más baja si desde el panel se cambia el texto.
    python a_mano.py <homemade-apple.woff2> <src/web/letra> ["lo que dice hoy"]"""
import os
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

DE, A = sys.argv[1:3]
HOY = set(sys.argv[3] if len(sys.argv) > 3 else 'ya hay de memoria.')
TODAS = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZáéíóúüñÁÉÍÓÚÜÑ0123456789 .,;:¡!¿?'\"-…$%&()")


def corta(letras, nombre):
    f = TTFont(DE)
    o = subset.Options()
    o.flavor, o.hinting = 'woff2', False
    s = subset.Subsetter(o)
    s.populate(text=''.join(sorted(letras)))
    s.subset(f)
    p = os.path.join(A, nombre + '.woff2')
    subset.save_font(f, p, o)
    print(nombre, round(os.path.getsize(p) / 1000, 1), 'KB ·', ', '.join('U+%X' % ord(c) for c in sorted(letras)))


corta(HOY, 'a-mano')
corta(TODAS - HOY, 'a-mano-mas')
