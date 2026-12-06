"""Print the top-level MP4 box order of every film; faststart means moov comes before mdat."""
import os, struct, sys
d = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'video')
bad = 0
for f in sorted(os.listdir(d)):
    if not f.endswith('.mp4'): continue
    order = []
    with open(os.path.join(d, f), 'rb') as h:
        while True:
            hd = h.read(8)
            if len(hd) < 8: break
            size, typ = struct.unpack('>I4s', hd); typ = typ.decode('latin1')
            if size == 1: size = struct.unpack('>Q', h.read(8))[0]; h.seek(size - 16, 1)
            else: h.seek(size - 8, 1)
            order.append(typ)
            if size == 0: break
    ok = order.index('moov') < order.index('mdat'); bad += not ok
    print(f'{f:22s} {"FASTSTART" if ok else "SLOW START"}  {" ".join(order)}')
sys.exit(1 if bad else 0)
