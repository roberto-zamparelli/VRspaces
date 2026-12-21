"""Builds assets/formentor-height.bin and assets/formentor.json from Mapzen/AWS terrain tiles.

Usage (needs numpy and Pillow):  python tools/make_heightmap.py assets
The house site and facing are chosen below; the page reads everything from the JSON.
"""
import json, math, os, sys, urllib.request
import numpy as np
from PIL import Image

Z = 13                                          # tile zoom (~15 m per pixel here)
LON0, LON1, LAT0, LAT1 = 3.00, 3.24, 39.84, 39.99
N = 1024                                        # output grid size
SITE = (790, 624)                               # house site, pixel in the zoom-13 mosaic (39.9287 N, 3.1239 E)
FLOOR_ABOVE_GROUND = 4.5                        # the house stands on a stone podium
FACING_DEG = 60                                 # looks ENE along the peninsula
LIGHTHOUSE = (3.2122, 39.9617)                  # Cap de Formentor

def tile_xy(lon, lat):
    r = math.radians(lat)
    return (lon + 180) / 360 * 2 ** Z, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** Z

def main(outdir):
    cache = os.path.join(outdir, '.tiles'); os.makedirs(cache, exist_ok=True)
    x0, y1 = (int(v) for v in tile_xy(LON0, LAT0)); x1, y0 = (int(v) for v in tile_xy(LON1, LAT1))
    W, H = (x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256
    m = np.zeros((H, W), np.float32)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            p = os.path.join(cache, f'{Z}_{x}_{y}.png')
            if not os.path.exists(p):
                urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png', p)
            a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
            m[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    s = N / W
    small = np.asarray(Image.fromarray(m, 'F').resize((N, N), Image.BOX))
    np.clip(np.round(small * 10), -32768, 32767).astype('<i2').tofile(os.path.join(outdir, 'formentor-height.bin'))
    mpp = 40075016.686 * math.cos(math.radians(39.92)) / 2 ** Z / 256
    bx, by = SITE
    lx, ly = tile_xy(*LIGHTHOUSE)
    n = math.pi - 2 * math.pi * (y0 + by / 256) / 2 ** Z
    meta = dict(size=N, metersPerPixel=mpp / s, unit=0.1,
                origin=[round((bx + 0.5) * s, 3), round((by + 0.5) * s, 3)],
                originLonLat=[round((x0 + bx / 256) / 2 ** Z * 360 - 180, 5), round(math.degrees(math.atan(math.sinh(n))), 5)],
                floor=round(float(m[by, bx]) + FLOOR_ABOVE_GROUND, 1), facingDeg=FACING_DEG,
                lighthouse=[round((lx - x0) * 256 * s, 2), round((ly - y0) * 256 * s, 2)],
                source='Terrain: Mapzen/AWS Terrain Tiles (terrarium, zoom 13)',
                note='Int16 little-endian, decimetres, row 0 = north, column 0 = west')
    json.dump(meta, open(os.path.join(outdir, 'formentor.json'), 'w'), indent=1)
    print(meta)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'assets')
