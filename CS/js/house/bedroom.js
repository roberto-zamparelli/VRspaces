// Bedroom (fourth photo): carved bed with lace coverlet, nightstands, chest, desk, armchair, French door.
import * as THREE from 'three';
import { M, G } from '../core.js';
import * as T from '../textures.js';
import { mat, jar, pottedPlant, pottedTree, painting, sconce, rugAt, chair, table, curtain, books } from './kit.js';
import { ROOMS } from './shell.js';

const walnut = M(0x4a2f1d), floral = M(0xffffff, { map: T.fabric(0) });

function lamp(b, x, y, z) {
  b.lathe([[0, 0], [0.08, 0], [0.09, 0.05], [0.05, 0.12], [0.07, 0.25], [0.03, 0.34], [0.015, 0.42]], mat.brass, x, y, z);
  b.lathe([[0.17, 0], [0.1, 0.2]], mat.glow, x, y + 0.36, z, 1, { seg: 14 });
}

export function buildBedroom(b, parent) {
  const r = ROOMS.bedroom, block = [];
  const wx = r.x0 + 0.11;
  // ---- bed, headboard against the living-room wall ----
  b.push(wx, 0, -3.0, Math.PI / 2);                         // local +z = into the room, local +x = world -z
  b.box(1.8, 1.2, 0.08, walnut, 0, 0.75, 0.05);
  b.box(1.3, 0.28, 0.08, walnut, 0, 1.45, 0.05);
  b.geo(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 20, 1, false, -Math.PI / 2, Math.PI), walnut, 0, 1.55, 0.05, { rx: -Math.PI / 2, sz: 0.35 });
  for (const s of [-1, 1]) {
    b.cyl(0.05, 0.05, 1.45, 8, walnut, s * 0.92, 0.72, 0.06); b.geo(G.sphere(0.07, 10, 8), walnut, s * 0.92, 1.5, 0.06);
    b.cyl(0.05, 0.05, 1.05, 8, walnut, s * 0.92, 0.52, 2.15); b.geo(G.sphere(0.07, 10, 8), walnut, s * 0.92, 1.1, 2.15);
    b.box(0.05, 0.22, 2.1, walnut, s * 0.9, 0.35, 1.1);
  }
  b.box(1.8, 0.45, 0.05, walnut, 0, 0.5, 2.15);
  b.box(1.72, 0.28, 2.05, mat.white, 0, 0.56, 1.1);
  b.box(1.84, 0.04, 1.6, M(0xf6efe0), 0, 0.72, 1.33);                              // coverlet
  for (const s of [-1, 1]) b.box(0.02, 0.36, 1.6, M(0xefe6d2), s * 0.93, 0.55, 1.33); // lace drop
  b.box(1.84, 0.3, 0.02, M(0xefe6d2), 0, 0.58, 2.14);
  for (const s of [-1, 1]) b.geo(G.box(0.72, 0.18, 0.42), mat.white, s * 0.42, 0.8, 0.32, { rx: -0.3 });
  for (const [x, k] of [[-0.42, 0], [0.42, 0]]) b.geo(G.box(0.55, 0.4, 0.13), M(0xffffff, { map: T.fabric(k) }), x, 0.9, 0.55, { rx: -0.35 });
  b.geo(G.box(0.4, 0.28, 0.12), M(0x7b2c34), 0.05, 0.86, 0.72, { rx: -0.4, rz: 0.15 });
  // nightstands with lamps
  for (const s of [-1, 1]) {
    b.box(0.5, 0.6, 0.45, walnut, s * 1.27, 0.3, 0.25);
    b.box(0.03, 0.03, 0.03, mat.brass, s * 1.27, 0.45, 0.49);
  }
  lamp(b, -1.27, 0.6, 0.25); lamp(b, 1.27, 0.6, 0.25);
  books(b, 1.1, 1.3, 0.6, 0.35, 0.2);
  b.pop();
  painting(b, T.painting(0), wx + 0.03, 2.25, -3.0, Math.PI / 2, 1.3, 0.85);
  painting(b, T.painting(3), 7.6, 1.95, r.z0 + 0.14, 0, 0.45, 0.35);
  rugAt(b, T.rug(2), 5.3, -3.0, 3.2, 3.8);
  block.push({ x0: wx, x1: wx + 2.3, z0: -4.6, z1: -1.4 });

  // ---- chest of drawers on the gallery wall ----
  b.push(7.5, 0, r.z0 + 0.11, 0);
  b.box(1.15, 0.9, 0.5, walnut, 0, 0.45, 0.25);
  for (const y of [0.2, 0.45, 0.7]) { b.box(1.05, 0.2, 0.02, mat.wood2, 0, y, 0.51); for (const x of [-0.3, 0.3]) b.box(0.05, 0.03, 0.03, mat.brass, x, y, 0.53); }
  b.pop();
  pottedPlant(b, 7.2, r.z0 + 0.35, 0.75, 1, 0.9);
  jar(b, 7.85, 0.9, r.z0 + 0.35, 0.35, mat.brass);
  block.push({ x0: 6.85, x1: 8.15, z0: r.z0, z1: r.z0 + 0.65 });

  // ---- writing desk on the bathroom wall ----
  b.push(r.x1 - 0.11, 0, -3.0, -Math.PI / 2);
  table(b, 0, 0.32, 1.2, 0.6, 0.76, walnut);
  chair(b, 0, 0.9, Math.PI, mat.wood2, floral);
  lamp(b, 0.4, 0.76, 0.22);
  b.box(0.5, 0.04, 0.35, M(0x6e4a2e), -0.15, 0.78, 0.3, { ry: 0.15 });
  books(b, -0.55, -0.3, 0.76, 0.18, 0.2);
  b.pop();
  block.push({ x0: r.x1 - 1.3, x1: r.x1, z0: -3.7, z1: -2.3 });

  // ---- floral armchair by the French door ----
  b.push(8.0, 0, -1.15, -Math.PI / 2 - 0.5);
  b.box(0.8, 0.42, 0.8, floral, 0, 0.21, 0);
  b.box(0.8, 0.65, 0.2, floral, 0, 0.72, -0.32, { rx: -0.12 });
  for (const s of [-1, 1]) b.box(0.18, 0.62, 0.8, floral, s * 0.4, 0.31, 0);
  b.geo(G.box(0.6, 0.08, 0.5), M(0x7b2c34), 0.05, 0.46, 0.05, { rz: 0.3, ry: 0.4 });
  b.pop();
  block.push({ x0: 7.4, x1: 8.89, z0: -1.8, z1: -0.4 });

  // ---- curtains, sconce, plants ----
  curtain(parent, 6 - 0.95, 1.55, r.z1 - 0.28, 0, 0.9, 2.9, 1.1);
  curtain(parent, 6 + 0.95, 1.55, r.z1 - 0.28, 0, 0.9, 2.9, 2.9);
  b.cyl(0.015, 0.015, 2.7, 6, mat.brass, 6, 3.02, r.z1 - 0.28, { rz: Math.PI / 2 });
  sconce(b, 4.3, 2.1, r.z1 - 0.2, Math.PI);
  pottedTree(b, 4.2, -0.75, 0.85);
  return { block };
}
