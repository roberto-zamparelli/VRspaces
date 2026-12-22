// Kitchen (third photo): azulejo splashback, plaster hood, black range, copper, plate dresser, rustic table.
import * as THREE from 'three';
import { M, G } from '../core.js';
import * as T from '../textures.js';
import { mat, jar, bowl, lemons, pottedPlant, painting, lantern, rugAt, chair, table, plateAt, books } from './kit.js';
import { CEIL, ROOMS } from './shell.js';

// Plaster hood: a bell that flares out over the range.
const hoodGeo = new THREE.LatheGeometry([[1.0, 0], [0.98, 0.06], [0.86, 0.22], [0.68, 0.45], [0.55, 0.72], [0.5, 1.0]].map(([r, h]) => new THREE.Vector2(r, h - 0.5)), 32);
const rush = M(0xc9ae6a), black = M(0x1c1c1e), azMat = M(0xffffff, { map: T.azulejo });

// A run of base cabinets, in a frame where the wall is at z=0 and the room is +z.
function counter(b, x0, x1, depth = 0.62) {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  b.box(w, 0.84, depth - 0.04, mat.wood, cx, 0.42, depth / 2 - 0.02);
  for (let x = x0 + 0.05; x < x1 - 0.1; x += 0.5) {
    const dw = Math.min(0.46, x1 - 0.05 - x);
    b.box(dw, 0.6, 0.02, mat.wood2, x + dw / 2, 0.38, depth - 0.03);
    b.box(dw * 0.9, 0.15, 0.02, mat.wood2, x + dw / 2, 0.76, depth - 0.03);
    b.box(0.08, 0.02, 0.02, mat.brass, x + dw / 2, 0.7, depth - 0.01);
  }
  b.rbox(w + 0.04, 0.05, depth + 0.02, 0.015, mat.marble, cx, 0.865, depth / 2 - 0.01);
}

export function buildKitchen(b, parent) {
  const r = ROOMS.kitchen, block = [];
  const wallX = r.x1 - 0.11;                                   // living-room wall, inner face
  // ---- range wall (faces -x): counter, range, splashback, hood ----
  b.push(wallX, 0, -2.6, -Math.PI / 2);                        // local +x = world +z, local +z = into the room
  counter(b, -1.8, -0.55); counter(b, 0.55, 1.8);
  // range cooker
  b.box(1.1, 0.88, 0.64, black, 0, 0.44, 0.32);
  for (const s of [-1, 1]) { b.box(0.48, 0.42, 0.02, black, s * 0.26, 0.42, 0.65); b.box(0.36, 0.03, 0.03, mat.brass, s * 0.26, 0.6, 0.68); }
  b.box(1.1, 0.04, 0.04, mat.brass, 0, 0.8, 0.67);
  for (const [a, c] of [[-0.25, 0.18], [0.25, 0.18], [-0.25, 0.45], [0.25, 0.45]]) b.cyl(0.1, 0.1, 0.02, 12, mat.iron, a, 0.895, c);
  b.geo(G.plane(3.6, 0.85), azMat, 0, 1.33, 0.005);                                     // tiles
  // plaster hood with a wooden mantel beam
  b.geo(hoodGeo, mat.plaster, 0, 2.3, 0.3, { sx: 0.78, sz: 0.4 });
  b.box(0.75, CEIL - 2.8, 0.55, mat.plaster, 0, (CEIL + 2.8) / 2, 0.27);
  b.rbox(1.9, 0.18, 0.72, 0.04, mat.wood, 0, 1.82, 0.38);
  for (let k = 0; k < 6; k++) jar(b, -0.75 + k * 0.3, 1.91, 0.45, 0.32 + (k % 3) * 0.06, [mat.ceramic, mat.terra, M(0x2a4f97)][k % 3]);
  // copper pots on the stove and on a rail
  b.lathe([[0, 0], [0.13, 0], [0.14, 0.16], [0.15, 0.17]], mat.copper, 0.25, 0.9, 0.45, 1, { seg: 16 });
  b.lathe([[0, 0], [0.11, 0], [0.12, 0.08], [0.13, 0.09]], mat.copper, -0.25, 0.9, 0.18, 1, { seg: 16 });
  b.box(1.1, 0.02, 0.02, mat.brass, 1.25, 1.75, 0.08);
  for (let k = 0; k < 4; k++) b.cyl(0.1 + k * 0.02, 0.1 + k * 0.02, 0.025, 14, mat.copper, 0.85 + k * 0.27, 1.55 - k * 0.03, 0.1, { rx: Math.PI / 2 });
  // things on the worktops
  bowl(b, -1.4, 0.89, 0.32, 1.1, mat.ceramic); lemons(b, -1.4, 0.89, 0.32);
  pottedPlant(b, 1.45, 0.3, 0.6, 1, 0.89);
  b.box(0.35, 0.03, 0.25, mat.oak, -0.95, 0.905, 0.3);
  b.pop();
  block.push({ x0: wallX - 0.75, x1: wallX, z0: -4.5, z1: -0.7 });

  // ---- sink under the front window ----
  const front = r.z1 - 0.2;
  b.push(-6.4, 0, front, Math.PI);
  counter(b, -0.75, 0.75);
  b.box(0.7, 0.32, 0.5, mat.white, 0, 0.74, 0.3);
  b.box(0.6, 0.05, 0.4, M(0x9aa5a8), 0, 0.87, 0.3);
  b.cyl(0.015, 0.015, 0.3, 6, mat.brass, 0, 1.05, 0.08); b.box(0.02, 0.02, 0.18, mat.brass, 0, 1.2, 0.16);
  b.pop();
  block.push({ x0: -7.2, x1: -5.6, z0: front - 0.7, z1: front });

  // ---- plate dresser on the gallery wall ----
  const back = r.z0 + 0.11;
  b.push(-6.35, 0, back, 0);
  b.box(1.4, 0.85, 0.48, mat.wood, 0, 0.425, 0.24);
  b.box(1.44, 0.04, 0.52, mat.wood2, 0, 0.87, 0.26);
  b.box(1.3, 1.3, 0.03, mat.wood, 0, 1.55, 0.02);
  for (const x of [-0.66, 0.66]) b.box(0.05, 1.4, 0.28, mat.wood, x, 1.6, 0.14);
  b.box(1.4, 0.06, 0.3, mat.wood, 0, 2.3, 0.15);
  for (const [y, n] of [[1.25, 4], [1.72, 4]]) {
    b.box(1.3, 0.03, 0.24, mat.wood, 0, y - 0.18, 0.12);
    for (let i = 0; i < n; i++) plateAt(b, -0.45 + i * 0.3, y, 0.07, 0, 0.14, i);
  }
  for (let i = 0; i < 3; i++) jar(b, -0.45 + i * 0.45, 2.33, 0.15, 0.4, [mat.terra, mat.ceramic, mat.terra][i]);
  b.pop();
  block.push({ x0: -7.1, x1: -5.6, z0: back, z1: back + 0.55 });

  // ---- shelves with jugs on the patio wall, painting and plates ----
  const east = r.x0 + 0.2;
  b.push(east, 0, -4.6, Math.PI / 2);
  for (const y of [1.5, 1.95]) { b.box(1.4, 0.05, 0.28, mat.wood, 0, y, 0.14); for (let k = 0; k < 4; k++) jar(b, -0.5 + k * 0.33, y + 0.025, 0.14, 0.3 + (k % 2) * 0.1, [mat.terra, mat.ceramic, M(0x2a4f97), mat.terra][k]); }
  painting(b, T.painting(2), 0, 2.6, 0.03, 0, 0.6, 0.45);
  b.pop();
  plateAt(b, -9.6, 2.45, r.z0 + 0.12, 0, 0.2, 1);

  // ---- table with rush chairs under a lantern ----
  const tx = -8.6, tz = -3.0;
  rugAt(b, T.rug(1), tx, tz, 2.2, 2.9, Math.PI / 2);
  table(b, tx, tz, 1.7, 0.9, 0.78, mat.wood2);
  for (const [dx, dz, ry] of [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, Math.PI], [0.45, 0.75, Math.PI]]) chair(b, tx + dx, tz + dz, ry, mat.wood, rush);
  bowl(b, tx - 0.2, 0.78, tz, 1.3, mat.ceramic); lemons(b, tx - 0.2, 0.78, tz, 7);
  jar(b, tx + 0.35, 0.78, tz - 0.1, 0.45, M(0x8a9aa0));
  pottedPlant(b, tx + 0.35, tz + 0.15, 0.35, 0, 0.78);
  books(b, tx + 0.55, tx + 0.75, 0.78, tz + 0.25, 0.18);
  lantern(b, tx, tz, CEIL - 0.1, 1.0);
  block.push({ x0: tx - 1.0, x1: tx + 1.0, z0: tz - 1.05, z1: tz + 1.05 });
  return { block };
}
