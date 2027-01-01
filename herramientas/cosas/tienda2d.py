"""Revela la tienda con su acabado de papel. tienda2d.py <base del .exr> <ancho> <salida.png>"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import revelado as R

if __name__ == '__main__':
    R.guarda(R.revela(R.crece(R.lee(sys.argv[1] + '.exr'), int(sys.argv[2])), 0, vin=0.55), sys.argv[3])
