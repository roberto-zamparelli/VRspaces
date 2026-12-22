// Bathroom (second photo): freestanding tub under the arched window, vanity, arched mirror, glass shower.
import * as THREE from 'three';
import { M, G, v2 } from '../core.js';
import * as T from '../textures.js';
import { mat, slab, jar, bowl, pottedPlant, pottedTree, painting, sconce, rugAt, table } from './kit.js';
import { ROOMS } from './shell.js';

const enamel = M(0xf7f5ef, { side: THREE.DoubleSide, flatShading: false }), pale = M(0xdcd2bd), mirror = M(0xb9c9cf, { emissive: 0x2c3438 });
const tubGeo = new THREE.LatheGeometry([[0, 0], [0.8, 0], [0.9, 0.08], [0.97, 0.4], [1.0, 0.62], [0.93, 0.62], [0.88, 0.35], [0.76, 0.12], [0, 0.12]].map(([r, h]) => v2(r, h)), 28);
const archShape = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };

export function buildBathroom(b) {
  const r = ROOMS.bathroom, block = [];
  rugAt(b, T.bathRug, 11.4, -3.1, 2.4, 3.2, 0, 0.007);

  // ---- tub with a brass standpipe filler ----
  b.box(1.5, 0.06, 0.6, pale, 11.5, 0.03, -1.0);
  b.geo(tubGeo, enamel, 11.5, 0.06, -1.0, { sx: 0.88, sz: 0.42 });
  b.geo(new THREE.CircleGeometry(1, 24), M(0xbfe3e3, { transparent: true, opacity: 0.8 }), 11.5, 0.5, -1.0, { rx: -Math.PI / 2, sx: 0.8, sy: 0.36 });
  b.cyl(0.018, 0.018, 0.95, 6, mat.brass, 11.42, 0.47, -0.52); b.cyl(0.018, 0.018, 0.95, 6, mat.brass, 11.58, 0.47, -0.52);
  b.box(0.24, 0.03, 0.03, mat.brass, 11.5, 0.86, -0.52);
  b.geo(new THREE.TorusGeometry(0.1, 0.014, 6, 12, Math.PI), mat.brass, 11.5, 0.96, -0.62, { ry: Math.PI / 2 });
  block.push({ x0: 10.6, x1: 12.4, z0: -1.55, z1: -0.2 });
  // stool with a candle and a folded towel
  table(b, 10.25, -1.35, 0.4, 0.4, 0.5, mat.wood2, 0, { oval: true });
  b.rbox(0.28, 0.05, 0.2, 0.02, mat.white, 10.22, 0.525, -1.38);
  b.cyl(0.035, 0.035, 0.08, 14, mat.candle, 10.35, 0.54, -1.22); b.geo(G.sphere(0.012, 8, 6), mat.glow, 10.35, 0.595, -1.22, { sy: 1.7 });
  block.push({ x0: 10.0, x1: 10.5, z0: -1.6, z1: -1.1 });

  // ---- vanity, basin, arched mirror, sconces (gallery wall) ----
  const back = r.z0 + 0.11;
  b.push(12.8, 0, back, 0);
  b.rbox(1.6, 0.8, 0.55, 0.03, pale, 0, 0.42, 0.28);
  for (const x of [-0.55, 0, 0.55]) for (const y of [0.25, 0.6]) { b.box(0.48, 0.28, 0.02, M(0xe6ddca), x, y, 0.56); b.geo(G.sphere(0.02, 6, 4), mat.brass, x, y, 0.58); }
  b.rbox(1.66, 0.05, 0.6, 0.02, mat.marble, 0, 0.845, 0.3);
  b.lathe([[0, 0], [0.12, 0.0], [0.2, 0.1], [0.22, 0.12]], enamel, 0, 0.75, 0.32, 1, { seg: 18 });
  b.cyl(0.014, 0.014, 0.25, 6, mat.brass, 0, 1.0, 0.1); b.box(0.02, 0.02, 0.14, mat.brass, 0, 1.12, 0.16);
  for (const s of [-1, 1]) b.cyl(0.02, 0.02, 0.06, 8, mat.brass, s * 0.09, 0.9, 0.1);
  b.geo(new THREE.ShapeGeometry(archShape(1.0, 1.2), 12), mat.wood2, 0, 1.15, 0.01);
  b.geo(new THREE.ShapeGeometry(archShape(0.88, 1.1), 12), mirror, 0, 1.2, 0.02);
  sconce(b, -0.75, 1.75, 0, 0); sconce(b, 0.75, 1.75, 0, 0);
  jar(b, -0.6, 0.87, 0.35, 0.25, mat.ceramic); bowl(b, 0.6, 0.87, 0.35, 0.5, mat.ceramic);
  pottedPlant(b, 0.45, 0.4, 0.45, 0, 0.87);
  b.pop();
  block.push({ x0: 11.95, x1: 13.7, z0: back, z1: back + 0.7 });

  // ---- shower in the corner: tiles, glass, rain head ----
  const sx0 = 12.55, sx1 = r.x1 - 0.2, sz0 = -1.55, sz1 = r.z1 - 0.2;
  slab(b, mat.lime, sx0, 0, sz0, sx1, 0.05, sz1);
  slab(b, mat.lime, sx1 - 0.03, 0, sz0, sx1, 2.4, sz1);
  slab(b, mat.lime, sx0, 0, sz1 - 0.03, sx1, 2.4, sz1);
  b.geo(G.plane(1.35, 2.1), mat.glass, sx0, 1.1, (sz0 + sz1) / 2, { ry: Math.PI / 2 });
  b.geo(G.plane(0.6, 2.1), mat.glass, sx0 + 0.3, 1.1, sz0);
  b.box(0.03, 2.1, 0.03, mat.brass, sx0, 1.1, sz0); b.box(0.03, 0.03, 1.35, mat.brass, sx0, 2.15, (sz0 + sz1) / 2);
  b.cyl(0.012, 0.012, 0.45, 6, mat.brass, sx1 - 0.25, 2.35, -0.85, { rz: Math.PI / 2 });
  b.cyl(0.13, 0.13, 0.03, 16, mat.brass, sx1 - 0.48, 2.3, -0.85);
  b.cyl(0.015, 0.015, 1.3, 6, mat.brass, sx1 - 0.05, 1.5, -0.85);
  for (let i = 0; i < 3; i++) b.cyl(0.03, 0.03, 0.2, 8, [M(0x3a2a1a), M(0x6b5a3a), M(0x2a2a2a)][i], sx1 - 0.08, 1.4, -1.25 + i * 0.09);
  block.push({ x0: sx0 - 0.05, x1: sx1, z0: sz0 - 0.05, z1: sz1 });

  // ---- towel rail, plants, painting ----
  const wx = r.x0 + 0.11;
  b.cyl(0.015, 0.015, 1.0, 6, mat.brass, wx + 0.08, 1.2, -2.6, { rx: Math.PI / 2 });
  for (const z of [-2.85, -2.4]) b.box(0.04, 0.7, 0.38, mat.white, wx + 0.1, 0.88, z);
  painting(b, T.painting(1), wx + 0.03, 1.85, -1.4, Math.PI / 2, 0.55, 0.42);
  pottedTree(b, 13.3, -2.4, 0.85);
  pottedPlant(b, 10.0, -0.55, 0.9, 1);
  pottedPlant(b, 9.55, -5.4, 0.8, 0);
  return { block };
}
