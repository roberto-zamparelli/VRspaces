// Library gallery (first photo): arched bookcase niches, runner rug, lanterns, reading nook.
import { M } from '../core.js';
import * as T from '../textures.js';
import { mat, slab, wall, books, jar, bowl, pottedPlant, pottedTree, painting, sconce, lantern, rugAt, chair, table } from './kit.js';
import { CEIL, XW, XE, ZB, ZM } from './shell.js';

export function buildGallery(b) {
  const inBack = ZB + 0.2, inMid = ZM - 0.11, block = [];
  // Plaster front with arched niches; the bookcases sit inside, between it and the back wall.
  const niches = [];
  for (let x = -9.2; x <= 12; x += 1.75) niches.push(x);
  const FZ = inBack + 0.44;
  wall(b, { a: [XW - 0.2, FZ], b: [XE + 0.2, FZ], h: CEIL, t: 0.08, openings: niches.map(x => ({ at: XW - 0.2 - x, w: 1.4, h: 3.0, arch: true })) });
  for (const x of niches) {
    const x0 = x - 0.7, x1 = x + 0.7, zc = (inBack + FZ) / 2;
    slab(b, mat.wood, x0, 0, inBack, x1, 0.02, FZ);                       // plinth
    slab(b, mat.wood, x0, 0.02, inBack, x1, 0.85, FZ - 0.05);              // base cupboard
    for (const s of [-1, 1]) {                                            // cupboard doors and knobs
      b.box(0.62, 0.7, 0.03, mat.wood2, x + s * 0.34, 0.44, FZ - 0.04);
      b.box(0.03, 0.06, 0.03, mat.brass, x + s * 0.06, 0.48, FZ - 0.01);
    }
    b.box(1.42, 0.05, 0.48, mat.wood, x, 0.875, zc);                       // top of cupboard
    slab(b, mat.oak, x0, 0.9, inBack, x1, 3.0, inBack + 0.02);             // back panel
    for (const y of [1.3, 1.72, 2.14]) {
      b.box(1.38, 0.035, 0.38, mat.wood, x, y, zc);
      books(b, x0 + 0.05, x1 - 0.05, y + 0.02, zc - 0.02, 0.24, x === niches[1] && y === 1.72 ? ['Galena', 'Nuvole Contro'] : []);
    }
    books(b, x0 + 0.05, x1 - 0.4, 0.9, zc - 0.02, 0.24);
    jar(b, x1 - 0.2, 0.9, zc, 0.45, [mat.terra, mat.ceramic, M(0x3c5f8a)][Math.abs(Math.round(x)) % 3]);
  }
  // Library ladder on a brass rail.
  b.box(XW - XE - 2, 0.03, 0.03, mat.brass, (XW + XE) / 2, 2.75, FZ + 0.12);
  b.push(4.1, 0, FZ + 0.62, 0);
  for (const s of [-1, 1]) b.box(0.05, 2.9, 0.05, mat.wood2, s * 0.24, 1.43, 0, { rx: -0.2 });
  for (let k = 0; k < 9; k++) { const y = 0.25 + k * 0.3; b.box(0.48, 0.03, 0.05, mat.wood2, 0, y, -(y - 1.43) * Math.tan(0.2)); }
  b.pop();

  // Opposite wall: paintings with sconces, console tables with jars and books.
  const art = [[8.15, 0], [1.8, 1], [-4.5, 3]];
  for (const [x, k] of art) {
    painting(b, T.painting(k), x, 1.85, inMid - 0.03, Math.PI, 1.1, 0.8);
    sconce(b, x - 1.0, 2.0, inMid, Math.PI); sconce(b, x + 1.0, 2.0, inMid, Math.PI);
  }
  for (const x of [8.15, -4.5]) {
    table(b, x, inMid - 0.25, 1.6, 0.42, 0.82, mat.wood, 0);
    jar(b, x - 0.5, 0.82, inMid - 0.25, 0.55, mat.ceramic);
    bowl(b, x + 0.2, 0.82, inMid - 0.25, 0.8, mat.terra);
    books(b, x + 0.4, x + 0.7, 0.82, inMid - 0.25, 0.2);
    block.push({ x0: x - 0.85, x1: x + 0.85, z0: inMid - 0.5, z1: inMid });
  }
  pottedPlant(b, -6.4, inMid - 0.35, 1.1, 0); pottedPlant(b, 3.3, inMid - 0.35, 1.0, 1);
  pottedTree(b, 13.3, -6.5, 0.9);

  // Runner rug and hanging lanterns down the corridor.
  T.runner.repeat.set(1, 5);
  rugAt(b, T.runner, 1.5, (ZB + ZM) / 2 + 0.15, 1.05, 21, Math.PI / 2);
  for (const x of [-7, -1, 5, 11]) lantern(b, x, (ZB + ZM) / 2 + 0.15, CEIL - 0.2, 0.7);

  // Reading nook at the west window.
  rugAt(b, T.rug(1), 13.0, -7.6, 1.4, 1.6, 0);
  chair(b, 12.85, -8.25, Math.PI / 2 - 0.5, mat.oak, M(0xe9dcc4));
  table(b, 13.3, -6.9, 0.45, 0.45, 0.55, mat.wood2);
  bowl(b, 13.3, 0.55, -6.9, 0.6, M(0x2a4f97));
  block.push({ x0: 12.5, x1: 13.9, z0: -8.6, z1: -6.6 });
  return { block };
}
