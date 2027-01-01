"""Revela al gato de cerquita con el mismo acabado de la tienda. gato2d.py <base> <ancho> <salida>"""
import os
AQUI_R = os.path.dirname(os.path.abspath(__file__)) + os.sep
import sys

sys.path.insert(0, AQUI_R)
import revelado as R

if __name__ == '__main__':
    R.guarda(R.revela(R.crece(R.lee(sys.argv[1] + '.exr'), int(sys.argv[2])), 0, foco=None, vin=0.6), sys.argv[3])
