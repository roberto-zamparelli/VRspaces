// Bedroom (fourth photo): carved bed with lace coverlet, nightstands, chest, desk, armchair, French door.
import * as THREE from 'three';
import { M, G } from '../core.js';
import * as T from '../textures.js';
import { mat, jar, pottedPlant, pottedTree, painting, sconce, rugAt, chair, table, curtain, books, flatBook, leg } from './kit.js';
import { ROOMS } from './shell.js';

const walnut = M(0x4a2f1d), floral = M(0xffffff, { map: T.fabric(0) });
// Headboard and footboard: panels with a carved arch on top, extruded with soft edges.
function archedPanel(w, h0, h1, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h0);
  s.quadraticCurveTo(w * 0.32, h0, w * 0.22, h0 + (h1 - h0) * 0.55); s.quadraticCurveTo(0, h1 + (h1 - h0) * 0.25, -w * 0.22, h0 + (h1 - h0) * 0.55);
  s.quadraticCurveTo(-w * 0.32, h0, -w / 2, h0); s.lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 18 });
}
const headGeo = archedPanel(1.74, 1.15, 1.62, 0.05), footGeo = archedPanel(1.74, 0.62, 0.8, 0.04);
const post = new THREE.LatheGeometry([[0.05, 0], [0.06, 0.05], [0.04, 0.12], [0.045, 0.5], [0.06, 0.56], [0.04, 0.62], [0.035, 0.9], [0.05, 0.95], [0.04, 1.0], [0, 1.0]].map(([r, h]) => new THREE.Vector2(r, h)), 16);
const ring = new THREE.TorusGeometry(0.022, 0.005, 6, 16);

function lamp(b, x, y, z) {
  b.lathe([[0, 0], [0.08, 0], [0.09, 0.05], [0.05, 0.12], [0.07, 0.25], [0.03, 0.34], [0.015, 0.42]], mat.brass, x, y, z);
  b.lathe([[0.17, 0], [0.1, 0.2]], mat.glow, x, y + 0.36, z, 1, { seg: 14 });
}

export function buildBedroom(b, parent) {
  const r = ROOMS.bedroom, block = [];
  const wx = r.x0 + 0.11;
  // ---- bed, headboard against the living-room wall ----
  b.push(wx, 0, -3.0, Math.PI / 2);                         // local +z = into the room, local +x = world -z
  b.geo(headGeo, walnut, 0, 0.25, 0.02);
  b.geo(footGeo, walnut, 0, 0.12, 2.12);
  for (const s of [-1, 1]) {
    b.geo(post, walnut, s * 0.92, 0, 0.06, { sy: 1.55 }); b.geo(G.sphere(0.065, 14, 10), walnut, s * 0.92, 1.6, 0.06);
    b.geo(post, walnut, s * 0.92, 0, 2.15, { sy: 1.05 }); b.geo(G.sphere(0.06, 14, 10), walnut, s * 0.92, 1.1, 2.15);
    b.rbox(0.05, 0.22, 2.1, 0.02, walnut, s * 0.9, 0.35, 1.1);
  }
  b.rbox(1.72, 0.26, 2.05, 0.09, mat.white, 0, 0.57, 1.1);                            // mattress
  b.rbox(1.86, 0.05, 1.62, 0.025, M(0xf6efe0), 0, 0.71, 1.33);                         // coverlet
  for (const s of [-1, 1]) b.rbox(0.02, 0.36, 1.6, 0.01, M(0xefe6d2), s * 0.94, 0.55, 1.33); // lace drop
  b.rbox(1.84, 0.3, 0.02, 0.01, M(0xefe6d2), 0, 0.58, 2.14);
  for (const s of [-1, 1]) b.geo(G.rbox(0.72, 0.18, 0.44, 0.08), mat.white, s * 0.42, 0.8, 0.32, { rx: -0.3 });
  for (const [x, k] of [[-0.42, 0], [0.42, 0]]) b.geo(G.rbox(0.55, 0.4, 0.14, 0.065), M(0xffffff, { map: T.fabric(k) }), x, 0.9, 0.55, { rx: -0.35 });
  b.geo(G.rbox(0.42, 0.28, 0.13, 0.06), M(0x7b2c34), 0.05, 0.86, 0.72, { rx: -0.4, rz: 0.15 });
  // nightstands with lamps
  for (const s of [-1, 1]) {
    b.rbox(0.5, 0.42, 0.45, 0.03, walnut, s * 1.27, 0.38, 0.25);
    b.rbox(0.54, 0.035, 0.49, 0.015, walnut, s * 1.27, 0.6, 0.25);
    for (const [a, c] of [[-0.2, 0.05], [0.2, 0.05], [-0.2, 0.45], [0.2, 0.45]]) leg(b, walnut, s * 1.27 + a, 0, c, 0.18, 0.025, 1);
    b.geo(G.sphere(0.018, 10, 8), mat.brass, s * 1.27, 0.42, 0.48);
  }
  lamp(b, -1.32, 0.62, 0.15); lamp(b, 1.27, 0.62, 0.16);
  books(b, 1.1, 1.3, 0.62, 0.35, 0.2);
  flatBook(b, 'Nuvole Contro', -1.22, 0.618, 0.36, 0.3, 0.13, 0.19, 0.022);
  b.pop();
  painting(b, T.painting(0), wx + 0.03, 2.25, -3.0, Math.PI / 2, 1.3, 0.85);
  painting(b, T.painting(3), 7.6, 1.95, r.z0 + 0.14, 0, 0.45, 0.35);
  rugAt(b, T.rug(2), 5.3, -3.0, 3.2, 3.8);
  block.push({ x0: wx, x1: wx + 2.3, z0: -4.6, z1: -1.4 });

  // ---- chest of drawers on the gallery wall ----
  b.push(7.5, 0, r.z0 + 0.11, 0);
  b.rbox(1.15, 0.8, 0.5, 0.03, walnut, 0, 0.48, 0.25);
  b.rbox(1.22, 0.04, 0.55, 0.018, walnut, 0, 0.9, 0.26);
  for (const x of [-0.5, 0.5]) for (const z of [0.06, 0.44]) b.geo(G.sphere(0.06, 14, 10), walnut, x, 0.06, z, { sy: 0.9 });
  for (const y of [0.25, 0.5, 0.75]) { b.rbox(1.05, 0.21, 0.025, 0.01, mat.wood2, 0, y, 0.51); for (const x of [-0.3, 0.3]) b.geo(ring, mat.brass, x, y - 0.02, 0.53); }
  b.pop();
  pottedPlant(b, 7.2, r.z0 + 0.35, 0.75, 1, 0.92);
  jar(b, 7.85, 0.92, r.z0 + 0.35, 0.35, mat.brass);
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
  for (const [a, c] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) leg(b, walnut, a, 0, c, 0.12, 0.03, 1);
  b.rbox(0.82, 0.3, 0.8, 0.07, floral, 0, 0.27, 0);
  b.rbox(0.6, 0.12, 0.62, 0.055, floral, 0, 0.46, 0.06);
  b.geo(G.bent(0.8, 0.7, 0.18, -0.08), floral, 0, 0.78, -0.33, { rx: -0.12 });
  for (const s of [-1, 1]) { b.rbox(0.16, 0.42, 0.78, 0.06, floral, s * 0.38, 0.4, 0.01); b.cyl(0.1, 0.1, 0.78, 20, floral, s * 0.4, 0.62, 0.01, { rx: Math.PI / 2 }); }
  b.geo(G.rbox(0.6, 0.08, 0.5, 0.035), M(0x7b2c34), 0.05, 0.52, 0.05, { rz: 0.3, ry: 0.4 });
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
