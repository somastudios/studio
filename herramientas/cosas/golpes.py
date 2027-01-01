"""Los golpes de «El ratero» para ponerle sonido: un MIDI con marcadores, a 120, con cada golpe en su segundo exacto. golpes.py <sale.mid>"""
import struct
import sys

I = dict(A=0, B=76, C=144, D=216)
G = [('A', 16, 36, 'paso'), ('A', 27, 36, 'paso'), ('A', 37, 36, 'paso, se frena'), ('A', 31, 60, 'abre el ojo'), ('A', 48, 40, 'toma vuelo'), ('A', 54, 38, 'manotazo'), ('A', 58, 62, 'entran dos billetes'), ('A', 64, 64, 'se resbala el tercero'), ('A', 70, 41, 'zarpazo al aire'),
     ('B', 2, 65, 'aletea'), ('B', 13, 67, 'da la vuelta'), ('B', 21, 48, 'le tapa la cara'), ('B', 33, 69, 'se despega'), ('B', 44, 39, 'aplauso, lo cacha'), ('B', 48, 60, 'parpadea'), ('B', 58, 70, 'lo sube'),
     ('C', 11, 72, 'se prende la luz'), ('C', 46, 84, 'guiña'), ('C', 64, 53, 'lo baja de golpe'),
     ('D', 27, 43, 'palmadita'), ('D', 35, 43, 'palmadita'), ('D', 41, 62, 'la cola asoma'), ('D', 46, 43, 'palmadita, y la cola engancha'), ('D', 52, 65, 'se lo quita'), ('D', 57, 67, 'se lo pasea por los lentes'), ('D', 63, 74, 'jalón para arriba'), ('D', 67, 76, 'se lo traga la panza'), ('D', 71, 60, 'parpadea'), ('D', 76, 60, 'parpadea'), ('D', 88, 64, 'se sale uno'), ('D', 94, 65, 'se sale otro'), ('D', 101, 67, 'y el tercero')]


def vlq(n):
    b = [n & 127]
    while n > 127:
        n >>= 7
        b.append(n & 127 | 128)
    return bytes(b[::-1])


ev = [(0, b'\xff\x51\x03' + (500000).to_bytes(3, 'big'))]
for t, f, n, x in G:
    k = round((I[t] + f) / 24 * 960)
    q = x.encode()
    ev += [(k, b'\xff\x06' + vlq(len(q)) + q), (k, bytes((0x90, n, 104))), (k + 90, bytes((0x80, n, 0)))]
ev.sort(key=lambda e: e[0])
d, a = b'', 0
for k, e in ev:
    d += vlq(k - a) + e
    a = k
d += vlq(round(324 / 24 * 960) - a) + b'\xff\x2f\x00'
open(sys.argv[1], 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(d)) + d)
for t, f, n, x in sorted(G, key=lambda g: I[g[0]] + g[1]):
    print(f'{(I[t] + f) / 24:5.2f} s  {x}')
