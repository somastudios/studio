# el costado de la lata: su cenefa de galletas
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import math
import numpy as np
from PIL import Image
from dibujo import *
W,H=4000,500
L=Lienzo(W,H,VIN,4,0.12)
for y,g,c in ((40,26,MOS),(70,9,CRE),(H-40,26,MOS),(H-70,9,CRE)): L.X[y-g//2:y+g//2]=c
n=20
for k in range(n):
    x=(k+.5)*W/n; y=H/2; L.ovalo(x,y,84,84,NEG,2)
    if k%4==0:  # redonda con azúcar
        L.ovalo(x,y,75,75,(236,176,96),3); L.ovalo(x,y,26,26,BER,2)
        for a in range(10): L.ovalo(x+54*math.cos(a*.628),y+54*math.sin(a*.628),7,7,CRE,1.5)
    elif k%4==1:  # la de flor
        for a in range(8): L.ovalo(x+42*math.cos(a*.785),y+42*math.sin(a*.785),31,31,(244,196,120),2)
        L.ovalo(x,y,24,24,(206,134,60),2)
    elif k%4==2:  # el rollito
        L.ovalo(x,y,75,75,(226,156,80),3); t=np.linspace(0,4*math.pi,40); L.raya(list(np.c_[x+(8+t*4.2)*np.cos(t),y+(8+t*4.2)*np.sin(t)][::3]),13,CAFE)
    else:  # la cuadrada con hoyitos
        L.mancha([(x-58,y-52),(x+58,y-52),(x+58,y+52),(x-58,y+52)],(240,188,112),3,curva=False)
        for i in (-30,0,30):
            for j in (-26,0,26): L.ovalo(x+i,y+j,6,6,CAFE,1)
Image.fromarray(L.X.clip(0,255).astype(np.uint8)).save((AQUI_R + '3d/deco/lado.png')); print('lado listo')
