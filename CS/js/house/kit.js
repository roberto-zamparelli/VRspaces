// Building blocks for the house: materials, walls with openings, furniture pieces.
import * as THREE from 'three';
import { M, G, rnd, v2, U } from '../core.js';
import * as T from '../textures.js';

T.stoneWall.repeat.set(0.5, 0.5);
T.cotto.repeat.setScalar(1 / 1.4);
T.limestone.repeat.setScalar(1 / 1.6);
T.flagstone.repeat.setScalar(1 / 3);
T.boards.repeat.setScalar(1 / 1.2);
T.roofTiles.repeat.set(1 / 1.2, 1 / 1.2);

export const mat = {
  plaster: M(0xf1eadb, { flatShading: false }),
  stone: M(0xffffff, { map: T.stoneWall, flatShading: false }),
  cotto: M(0xffffff, { map: T.cotto }),
  lime: M(0xffffff, { map: T.limestone }),
  flag: M(0xffffff, { map: T.flagstone }),
  boards: M(0xffffff, { map: T.boards }),
  roof: M(0xffffff, { map: T.roofTiles }),
  beam: M(0x3e2a1a),
  wood: M(0x5a3d26),
  wood2: M(0x7a5236),
  oak: M(0xa77a4f),
  paleWood: M(0xd8cbb0),
  iron: M(0x262626),
  brass: M(0xb58a3c),
  copper: M(0xb8643a),
  terra: M(0xb8653d),
  ceramic: M(0xe9e2d2),
  marble: M(0xece6dc),
  linen: M(0xe7ddc8),
  white: M(0xfbf8f1),
  leaf: M(0x4f7f3a),
  leaf2: M(0x3d6a35),
  olive: M(0x8a9a5b),
  lemon: M(0xf2d43a),
  glow: M(0xfff1cf, { emissive: 0xffd9a0 }),
  glass: new THREE.MeshLambertMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
  shutter: M(0xffffff, { map: T.shutter }),
};

// UVs of a box scaled to metres, so tiled textures keep their size on any slab.
const slabCache = new Map();
export function slabGeo(w, h, d) {
  const key = `${w},${h},${d}`;
  if (slabCache.has(key)) return slabCache.get(key);
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  slabCache.set(key, g);
  return g;
}
// Slab given by its min/max corners.
export function slab(b, m, x0, y0, z0, x1, y1, z1) {
  b.geo(slabGeo(+(x1 - x0).toFixed(3), +(y1 - y0).toFixed(3), +(z1 - z0).toFixed(3)), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

// A wall from a=[x,z] to b=[x,z] with openings {at, w, h, sill, arch}.
// 'at' is the distance of the opening centre from a. With outMat the wall gets an outer stone skin
// on side +1 (the side to the right of the direction a->b when looking down... i.e. local +z).
export function wall(b, { a, b: e, h, t, m = mat.plaster, outMat = null, openings = [] }) {
  const dx = e[0] - a[0], dz = e[1] - a[1], L = Math.hypot(dx, dz), th = Math.atan2(-dz, dx);
  const s = new THREE.Shape(), ops = [...openings].sort((p, q) => p.at - q.at);
  s.moveTo(0, 0);
  for (const o of ops.filter(o => !o.sill)) {
    const l = o.at - o.w / 2, r = o.at + o.w / 2;
    s.lineTo(l, 0);
    if (o.arch) { s.lineTo(l, o.h - o.w / 2); s.absarc(o.at, o.h - o.w / 2, o.w / 2, Math.PI, 0, true); }
    else { s.lineTo(l, o.h); s.lineTo(r, o.h); }
    s.lineTo(r, 0);
  }
  s.lineTo(L, 0); s.lineTo(L, h); s.lineTo(0, h); s.lineTo(0, 0);
  for (const o of ops.filter(o => o.sill)) {
    const l = o.at - o.w / 2, r = o.at + o.w / 2, p = new THREE.Path();
    p.moveTo(l, o.sill); p.lineTo(r, o.sill);
    if (o.arch) { p.lineTo(r, o.h - o.w / 2); p.absarc(o.at, o.h - o.w / 2, o.w / 2, 0, Math.PI, false); }
    else { p.lineTo(r, o.h); p.lineTo(l, o.h); }
    p.lineTo(l, o.sill);
    s.holes.push(p);
  }
  const layers = outMat ? [[m, -t / 2, t / 2], [outMat, 0, t / 2]] : [[m, -t / 2, t]];
  for (const [mm, z0, depth] of layers) {
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, z0);
    b.geo(g, mm, a[0], 0, a[1], { ry: th });
    g.dispose();
  }
  // Frame of an opening: origin at its centre on the wall axis, x along the wall, +z = outer side.
  return { th, L, frame: o => ({ x: a[0] + Math.cos(th) * o.at, z: a[1] - Math.sin(th) * o.at, ry: th }) };
}

// ---------- furniture and props ----------
export function pot(b, x, z, s = 1, m = mat.terra, y = 0) {
  b.lathe([[0, 0], [0.16, 0], [0.22, 0.38], [0.26, 0.4], [0.26, 0.46], [0.23, 0.46]], m, x, y, z, s);
}
export function jar(b, x, y, z, s = 1, m = mat.terra) {
  b.lathe([[0, 0], [0.07, 0], [0.11, 0.08], [0.15, 0.25], [0.12, 0.42], [0.05, 0.5], [0.045, 0.58], [0.07, 0.62]], m, x, y, z, s);
}
export function bowl(b, x, y, z, s = 1, m = mat.ceramic) {
  b.lathe([[0, 0], [0.06, 0], [0.13, 0.05], [0.16, 0.09]], m, x, y, z, s, { seg: 16 });
}
export function lemons(b, x, y, z, n = 6) {
  for (let i = 0; i < n; i++) { const a = i * 6.28 / n; b.geo(G.ico(0.045, 1), mat.lemon, x + Math.cos(a) * 0.07, y + 0.05 + (i % 2) * 0.03, z + Math.sin(a) * 0.07, { sx: 1, sy: 0.85, sz: 1.25, ry: a }); }
}
// Leafy plant: a stem and a cloud of leaf blobs.
export function plant(b, x, y, z, s = 1, kind = 0) {
  const lm = [mat.leaf, mat.leaf2, mat.olive][kind % 3];
  b.cyl(0.02 * s, 0.03 * s, 0.6 * s, 5, mat.wood2, x, y + 0.3 * s, z);
  for (let i = 0; i < 7; i++) b.geo(G.ico(0.16, 0), lm, x + (rnd() - 0.5) * 0.45 * s, y + (0.45 + rnd() * 0.5) * s, z + (rnd() - 0.5) * 0.45 * s, { s: s * (0.6 + rnd() * 0.6), rx: rnd() * 3, ry: rnd() * 3 });
}
export function pottedPlant(b, x, z, s = 1, kind = 0, y = 0) { pot(b, x, z, s, mat.terra, y); plant(b, x, y + 0.4 * s, z, s * 1.2, kind); }
// Small potted tree (olive, lemon or ficus).
export function pottedTree(b, x, z, s = 1, fruit = false) {
  pot(b, x, z, 1.15 * s);
  b.cyl(0.035 * s, 0.05 * s, 1.1 * s, 5, mat.wood2, x, 0.95 * s, z);
  for (let i = 0; i < 10; i++) b.geo(G.ico(0.25, 0), fruit ? mat.leaf : mat.olive, x + (rnd() - 0.5) * 0.7 * s, (1.45 + rnd() * 0.55) * s, z + (rnd() - 0.5) * 0.6 * s, { s: s * (0.7 + rnd() * 0.6) });
  if (fruit) for (let i = 0; i < 9; i++) b.geo(G.ico(0.055, 0), mat.lemon, x + (rnd() - 0.5) * 0.8 * s, (1.4 + rnd() * 0.5) * s, z + (rnd() - 0.5) * 0.7 * s);
}

export function chair(b, x, z, ry, m = mat.wood2, seat = null) {
  b.push(x, 0, z, ry);
  b.box(0.44, 0.05, 0.44, seat || m, 0, 0.46, 0);
  for (const [a, c] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) b.box(0.04, 0.46, 0.04, m, a, 0.23, c);
  b.box(0.04, 0.55, 0.04, m, -0.19, 0.74, -0.19); b.box(0.04, 0.55, 0.04, m, 0.19, 0.74, -0.19);
  for (const y of [0.68, 0.84, 0.98]) b.box(0.38, 0.05, 0.025, m, 0, y, -0.19);
  b.pop();
}
// Wrought-iron chair with a cushion.
export function ironChair(b, x, z, ry, cushion) {
  b.push(x, 0, z, ry);
  b.box(0.46, 0.05, 0.46, cushion, 0, 0.47, 0);
  for (const [a, c] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) b.box(0.025, 0.45, 0.025, mat.iron, a, 0.225, c);
  for (let i = 0; i < 5; i++) b.box(0.02, 0.5, 0.02, mat.iron, -0.2 + i * 0.1, 0.72, -0.22);
  b.box(0.46, 0.025, 0.025, mat.iron, 0, 0.97, -0.22); b.box(0.46, 0.025, 0.025, mat.iron, 0, 0.47, -0.22);
  b.pop();
}
export function table(b, x, z, w, d, h, m = mat.oak, ry = 0) {
  b.push(x, 0, z, ry);
  b.box(w, 0.06, d, m, 0, h - 0.03, 0);
  for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.07, h - 0.06, 0.07, m, a * (w / 2 - 0.08), (h - 0.06) / 2, c * (d / 2 - 0.08));
  b.box(w - 0.2, 0.08, 0.03, m, 0, h - 0.1, d / 2 - 0.08); b.box(w - 0.2, 0.08, 0.03, m, 0, h - 0.1, -d / 2 + 0.08);
  b.pop();
}
export function rugAt(b, texture, x, z, w, d, ry = 0, y = 0.012) {
  b.geo(G.box(w, 0.012, d), M(0xffffff, { map: texture }), x, y, z, { ry });
}
// Framed painting hanging on a wall: (x,y,z) is the canvas centre, ry faces the room.
export function painting(b, texture, x, y, z, ry, w, h) {
  b.push(x, y, z, ry);
  b.box(w + 0.12, h + 0.12, 0.04, M(0x8a6a2e), 0, 0, 0);
  b.geo(G.plane(w, h), M(0xffffff, { map: texture }), 0, 0, 0.022);
  b.pop();
}
// Ceramic plate on a wall or rack.
const plateMats = [0, 1, 2].map(k => M(0xffffff, { map: T.plate(k) }));
export function plateAt(b, x, y, z, ry, r = 0.18, k = 0) {
  b.geo(new THREE.CircleGeometry(r, 20), plateMats[k % 3], x, y, z, { ry });
}
// Wall sconce with a glowing shade.
export function sconce(b, x, y, z, ry) {
  b.push(x, y, z, ry);
  b.box(0.08, 0.14, 0.02, mat.brass, 0, 0, 0.01);
  b.box(0.02, 0.02, 0.18, mat.brass, 0, 0, 0.1);
  b.lathe([[0.1, 0], [0.06, 0.16]], mat.glow, 0, 0.02, 0.2, 1, { seg: 12 });
  b.pop();
}
// Hanging iron lantern; (x,z) on the ceiling at height top.
export function lantern(b, x, z, top, drop = 1.0) {
  b.cyl(0.008, 0.008, drop, 4, mat.iron, x, top - drop / 2, z);
  const y = top - drop - 0.25;
  b.box(0.28, 0.02, 0.28, mat.iron, x, y + 0.2, z); b.box(0.22, 0.02, 0.22, mat.iron, x, y - 0.2, z);
  for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.015, 0.42, 0.015, mat.iron, x + a * 0.12, y, z + c * 0.12);
  b.geo(new THREE.ConeGeometry(0.2, 0.14, 4), mat.iron, x, y + 0.28, z, { ry: Math.PI / 4 });
  b.cyl(0.05, 0.05, 0.18, 8, mat.glow, x, y - 0.05, z);
}
// Books on a shelf from x0 to x1 (along local x) at height y, spines facing +z.
const bookMats = [0x2c4a6e, 0x7b2c24, 0x2f5a3c, 0x6b4a33, 0xcbb994, 0x1f2f45, 0x8c6a2f, 0xe8e0cc].map(c => M(c));
export function books(b, x0, x1, y, z, depth = 0.22) {
  let x = x0;
  while (x < x1 - 0.04) {
    if (rnd() < 0.08) { x += 0.12; continue; }
    const w = 0.025 + rnd() * 0.035, h = 0.2 + rnd() * 0.12;
    if (x + w > x1) break;
    b.box(w, h, depth * (0.8 + rnd() * 0.2), bookMats[Math.floor(rnd() * bookMats.length)], x + w / 2, y + h / 2, z);
    x += w + 0.003;
  }
}

// Curtain that moves in the breeze (separate mesh, animated in the vertex shader).
// dir: the side the cloth billows towards (local z), -1 = into the room for a front opening.
export function curtain(parent, x, y, z, ry, w, h, ph, dir = -1) {
  const geo = new THREE.PlaneGeometry(w, h, 8, 16);
  const m = new THREE.MeshLambertMaterial({ color: 0xf6f1e6, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const uPh = { value: ph };
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.time; s.uniforms.uPh = uPh;
    s.vertexShader = 'uniform float uTime;uniform float uPh;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float f = (${(h / 2).toFixed(2)} - position.y) / ${h.toFixed(2)};
      float gust = 0.55 + 0.45 * sin(uTime * 0.6 + uPh);
      transformed.z += float(${dir}) * (gust * 0.35 * f * f + sin(position.y * 3.0 + uTime * 2.2 + uPh + position.x * 4.0) * 0.04 * f);
      transformed.z += sin(position.x * 24.0) * 0.03;`);
  };
  const c = new THREE.Mesh(geo, m);
  c.position.set(x, y, z); c.rotation.y = ry; parent.add(c);
  return c;
}

// Open casement leaves for an opening (in the opening's frame, see wall().frame).
// inward: leaves open into the room (-z side); arched openings get leaves up to the spring line.
export function leaves(b, o, t, { inward = true, color = mat.wood } = {}) {
  const top = o.arch ? o.h - o.w / 2 : o.h, sill = o.sill || 0, lh = top - sill, lw = o.w / 2, side = inward ? -1 : 1;
  for (const s of [-1, 1]) {
    b.push(s * o.w / 2, sill, side * t / 2, s * side * (Math.PI / 2 - 0.25));
    // the leaf extends from the hinge towards the opening centre (local -x for s=+1)
    const cx = -s * lw / 2;
    b.box(lw, 0.05, 0.04, color, cx, 0.025, 0); b.box(lw, 0.05, 0.04, color, cx, lh - 0.025, 0);
    b.box(0.05, lh, 0.04, color, cx - lw / 2 + 0.025, lh / 2, 0); b.box(0.05, lh, 0.04, color, cx + lw / 2 - 0.025, lh / 2, 0);
    for (let k = 1; k < 3; k++) b.box(lw, 0.025, 0.03, color, cx, lh * k / 3, 0);
    b.geo(G.plane(lw - 0.08, lh - 0.08), mat.glass, cx, lh / 2, 0);
    b.pop();
  }
  // arched fanlight frame
  if (o.arch) b.geo(new THREE.TorusGeometry(o.w / 2 - 0.03, 0.03, 4, 16, Math.PI), color, 0, top, side * t / 2 * 0.2);
}
// Louvred shutters folded flat against the outside face.
export function shutters(b, o, t, m = mat.shutter) {
  const top = o.arch ? o.h - o.w / 2 + o.w * 0.3 : o.h, sill = o.sill || 0, h = top - sill;
  for (const s of [-1, 1]) b.box(o.w / 2, h, 0.03, m, s * (o.w / 2 + o.w / 4 + 0.04), sill + h / 2, t / 2 + 0.03);
}
