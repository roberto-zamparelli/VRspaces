// Patio (third photo): flagstones, pergola with reed slats, iron dining set, bougainvillea,
// steps down to a lower terrace with lounge chairs facing the view, an Aleppo pine.
import * as THREE from 'three';
import { M, G, rnd } from '../core.js';
import * as T from '../textures.js';
import { mat, slab, jar, bowl, lemons, pot, pottedPlant, pottedTree, lantern, ironChair, table } from './kit.js';
import { XE, ZB, ZT } from './shell.js';

export const PX0 = -24, PX1 = XE - 0.2, PZ0 = ZB - 0.4, PZ1 = 3.6, LZ1 = 11, LOW = -1.05;
const STAIR = { x0: -14.6, x1: -12.6, n: 6, rise: 0.175, run: 0.35 };
const greenCushion = M(0x5f7d62), straw = M(0xc9b27a), cream = M(0xeee4cf), orange = M(0xd07a3c);

function parapet(b, x0, z0, x1, z1, base, h = 0.6) { slab(b, mat.stone, x0, base - 0.3, z0, x1, base + h, z1); slab(b, mat.flag, x0 - 0.03, base + h, z0 - 0.03, x1 + 0.03, base + h + 0.06, z1 + 0.03); }

export function buildPatio(b, parent) {
  const block = [], walk = [];
  // ---- platforms ----
  slab(b, mat.stone, PX0, -8, PZ0, PX1 + 0.02, -0.06, PZ1);
  slab(b, mat.flag, PX0, -0.06, PZ0, PX1, 0, PZ1);
  slab(b, mat.stone, PX0, -9, PZ1, PX1 + 0.02, LOW - 0.06, LZ1);
  slab(b, mat.flag, PX0, LOW - 0.06, PZ1, PX1, LOW, LZ1);
  // steps down to the lower terrace
  for (let k = 0; k < STAIR.n - 1; k++) slab(b, mat.flag, STAIR.x0, LOW - 0.05, PZ1 + k * STAIR.run, STAIR.x1, -(k + 1) * STAIR.rise, PZ1 + (k + 1) * STAIR.run);
  // ---- parapets ----
  const T2 = 0.35;
  parapet(b, PX0, PZ0, PX0 + T2, PZ1, 0);                         // far end, upper
  slab(b, mat.stone, PX0, 0, PZ0, PX1, 1.0, PZ0 + T2);             // retaining wall at the back (uphill)
  parapet(b, PX0, PZ1 - T2, STAIR.x0, PZ1, 0);
  parapet(b, STAIR.x1, PZ1 - T2, PX1, PZ1, 0);
  parapet(b, PX1 - T2, ZT, PX1, PZ1, 0);
  parapet(b, PX0, PZ1, PX0 + T2, LZ1, LOW);
  parapet(b, PX0, LZ1 - T2, PX1, LZ1, LOW);
  parapet(b, PX1 - T2, PZ1, PX1, LZ1, LOW);
  // planter on the retaining wall
  for (let x = PX0 + 1; x < PX1 - 0.5; x += 1.3) pottedPlant(b, x, PZ0 + 0.2, 0.9, Math.floor(rnd() * 3), 1.0);

  // ---- pergola: posts, beams, rafters, reed slats ----
  const gx0 = -20, gx1 = PX1, gz0 = -8.6, gz1 = 0.2, top = 2.85;
  for (const [x, z] of [[gx0, gz0], [gx0, -4.2], [gx0, gz1], [-15.6, gz0], [-15.6, gz1]]) b.box(0.18, top, 0.18, mat.wood, x, top / 2, z);
  for (const z of [gz0, -4.2, gz1]) b.box(gx1 - gx0 + 0.4, 0.22, 0.14, mat.wood, (gx0 + gx1) / 2, top + 0.11, z);
  b.box(0.14, 0.22, gz1 - gz0 + 0.3, mat.wood, gx0, top + 0.11, (gz0 + gz1) / 2);
  for (let x = gx0 + 0.3; x < gx1; x += 0.65) b.box(0.08, 0.12, gz1 - gz0 + 0.6, mat.wood2, x, top + 0.28, (gz0 + gz1) / 2);
  for (let z = gz0 - 0.2; z < gz1 + 0.25; z += 0.1) b.box(gx1 - gx0 + 0.3, 0.025, 0.055, straw, (gx0 + gx1) / 2, top + 0.355, z);

  // ---- dining table with iron chairs ----
  const tx = -15.8, tz = -4.0;
  table(b, tx, tz, 2.4, 1.0, 0.76, mat.wood2);
  for (const dx of [-0.8, 0, 0.8]) { ironChair(b, tx + dx, tz - 0.85, 0, greenCushion); ironChair(b, tx + dx, tz + 0.85, Math.PI, greenCushion); }
  bowl(b, tx + 0.3, 0.76, tz, 1.4, mat.ceramic); lemons(b, tx + 0.3, 0.76, tz, 8);
  jar(b, tx - 0.3, 0.76, tz + 0.1, 0.4, M(0xd8e8ec, { transparent: true, opacity: 0.55 }));
  pottedPlant(b, tx - 0.8, tz - 0.1, 0.5, 0, 0.76);
  b.box(0.12, 0.2, 0.12, mat.iron, tx + 0.9, 0.86, tz + 0.1); b.box(0.08, 0.14, 0.08, mat.glow, tx + 0.9, 0.86, tz + 0.1);
  lantern(b, tx, tz, top, 0.7);
  block.push({ x0: tx - 1.35, x1: tx + 1.35, z0: tz - 1.2, z1: tz + 1.2 });

  // ---- lounge on the lower terrace, facing the view ----
  for (const [x, ry] of [[-20.2, 0.25], [-17.6, -0.25]]) {
    b.push(x, LOW, 7.4, ry);
    b.rbox(0.85, 0.1, 0.85, 0.03, mat.oak, 0, 0.2, 0);
    for (const s of [-1, 1]) {
      b.rbox(0.07, 0.09, 0.9, 0.03, mat.oak, s * 0.42, 0.6, 0.02);                       // armrest
      for (const c of [-0.36, 0.38]) b.geo(G.leg(1), mat.oak, s * 0.42, 0, c, { sx: 0.03, sy: 0.6, sz: 0.03 });
    }
    b.rbox(0.75, 0.15, 0.76, 0.06, cream, 0, 0.33, 0.02);
    b.geo(G.bent(0.75, 0.6, 0.15, -0.05), cream, 0, 0.64, -0.36, { rx: -0.18 });
    b.geo(G.rbox(0.4, 0.32, 0.12, 0.055), orange, 0.1, 0.57, -0.22, { rx: -0.3, rz: 0.2 });
    b.pop();
  }
  b.push(0, LOW, 0); table(b, -18.9, 8.5, 0.95, 0.62, 0.42, mat.oak, 0, { oval: true }); b.pop();   // low table
  bowl(b, -19.1, LOW + 0.42, 8.45, 1.0, mat.terra);
  block.push({ x0: -21, x1: -16.8, z0: 6.8, z1: 9 });

  // ---- pots, olive and lemon trees ----
  for (const [x, z, s, k] of [[-23.3, -8.6, 1.3, 0], [-23.3, -6, 1.1, 1], [-23.3, 2.8, 1.2, 2], [-21, 2.9, 1.0, 1], [-12.2, 2.9, 1.0, 0], [-11.9, -8.6, 1.2, 1]]) pottedPlant(b, x, z, s, k);
  pottedTree(b, -23.1, -2.5, 1.1, true);
  pottedTree(b, -12.1, -1.0, 1.0, false);
  pot(b, -23.2, 4.3, 1.3, mat.terra, LOW); pottedPlant(b, -23.2, 10.2, 1.2, 2, LOW); pottedPlant(b, -12.1, 10.2, 1.1, 1, LOW);
  for (const x of [-22, -16, -14]) jar(b, x, LOW, 10.4, 0.9, mat.terra);

  // ---- Aleppo pine on the lower terrace ----
  const trunk = M(0x6b4a33), needles = M(0x3f5a2c), needles2 = M(0x4c6a33);
  b.push(-22.6, LOW, 9.6, 0.6);
  b.geo(G.cyl(0.18, 0.32, 7.5, 7), trunk, 0.6, 3.6, 0, { rz: -0.18 });
  b.geo(G.cyl(0.1, 0.16, 3.2, 6), trunk, 1.7, 6.6, 0.2, { rz: -0.8 });
  for (const [x, y, z, sx, sz] of [[1.4, 7.9, 0, 3.2, 2.6], [2.9, 7.6, 0.6, 2.2, 1.8], [0.2, 7.0, -0.8, 1.8, 1.6], [2.0, 8.5, -0.6, 2.0, 1.8]])
    b.geo(G.ico(1, 1), rnd() < 0.5 ? needles : needles2, x, y, z, { sx, sy: 0.55, sz });
  b.pop();

  // ---- bougainvillea over the kitchen door, the pergola corner and the parapet ----
  const fl = [], lv = [];
  const cloud = (cx, cy, cz, rx, ry, rz, n) => { for (let i = 0; i < n; i++) (rnd() < 0.6 ? fl : lv).push([cx + (rnd() - 0.5) * rx, cy + (rnd() - 0.5) * ry, cz + (rnd() - 0.5) * rz]); };
  cloud(PX1 - 0.25, 3.2, -2.6, 0.35, 0.9, 3.0, 120);        // over the kitchen door
  cloud(PX1 - 0.25, 2.0, -0.6, 0.3, 2.8, 0.5, 50);
  cloud(gx0, 2.9, gz1, 1.2, 0.8, 1.4, 110);                // pergola corner
  cloud(gx0 + 0.1, 1.5, gz1, 0.4, 2.6, 0.4, 50);
  cloud(-17, 3.15, -8.3, 3.5, 0.5, 1.0, 120);              // along the back beam
  cloud(-22.5, 0.9, PZ1 - 0.2, 2.0, 0.6, 0.5, 60);         // spilling over the parapet
  const d = new THREE.Object3D();
  for (const [list, col, sz] of [[fl, 0xc52a85, 0.1], [lv, 0x3f7a3a, 0.12]]) {
    const im = new THREE.InstancedMesh(G.ico(sz, 0), M(col), list.length);
    list.forEach((p, i) => { d.position.set(...p); d.rotation.set(rnd() * 3, rnd() * 3, 0); d.scale.setScalar(0.7 + rnd() * 0.8); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.castShadow = true; im.receiveShadow = true;
    parent.add(im);
  }

  // ---- walkable areas ----
  walk.push({ name: 'patio', x0: PX0 + 0.5, x1: PX1 + 0.4, z0: PZ0 + 0.6, z1: PZ1 - 0.5, y: 0 });
  walk.push({ x0: STAIR.x0 + 0.15, x1: STAIR.x1 - 0.15, z0: PZ1 - 0.6, z1: PZ1 + STAIR.n * STAIR.run + 0.2, ramp: [PZ1, 0, PZ1 + (STAIR.n - 1) * STAIR.run, LOW] });
  walk.push({ name: 'terrazza bassa', x0: PX0 + 0.5, x1: PX1 - 0.5, z0: PZ1 + 0.4, z1: LZ1 - 0.5, y: LOW });
  return { block, walk };
}
