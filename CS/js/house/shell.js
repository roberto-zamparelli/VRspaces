// Structure of the house: plan, walls, floors, ceilings, roof, plinth and the front terrace.
// House-local axes: +z = towards the view (front), y = 0 = floor. +x points to the north-west end.
import * as THREE from 'three';
import { G } from '../core.js';
import { mat, slab, wall, leaves, shutters } from './kit.js';

export const WALL_H = 3.6, CEIL = 3.45, T_EXT = 0.4, T_INT = 0.22;
export const XW = 14, XE = -11, ZF = 0, ZM = -6, ZB = -9.2, ZT = 2.8;   // walls and terrace edge
export const POOL = { x0: -4.75, x1: -2.5, z0: -4.3, z1: -0.9, depth: 1.45 };
export const ROOMS = {
  bathroom: { x0: 9, x1: XW, z0: ZM, z1: ZF },
  bedroom: { x0: 3, x1: 9, z0: ZM, z1: ZF },
  living: { x0: -5, x1: 3, z0: ZM, z1: ZF },
  kitchen: { x0: XE, x1: -5, z0: ZM, z1: ZF },
  gallery: { x0: XE, x1: XW, z0: ZB, z1: ZM },
};

// Openings: 'at' is measured from the wall's start point.
export const OPEN = {
  front: [ // wall from x=XE-0.2 to XW+0.2 at z=0; at = x + 11.2
    { id: 'bathWin', at: 11.5 + 11.2, w: 1.3, h: 2.8, sill: 0.85, arch: true },
    { id: 'bedDoor', at: 6 + 11.2, w: 1.5, h: 2.6 },
    { id: 'livDoor', at: 0.8 + 11.2, w: 1.6, h: 3.0, arch: true },
    { id: 'livWin', at: -2.6 + 11.2, w: 1.5, h: 2.5, sill: 0.7 },
    { id: 'kitWin', at: -6.4 + 11.2, w: 0.9, h: 2.4, sill: 1.15 },
    { id: 'kitDoor', at: -8.6 + 11.2, w: 1.4, h: 2.8, arch: true },
  ],
  mid: [ // z=-6 from x=XE to XW; at = x + 11
    { id: 'bathDoor', at: 11.3 + 11, w: 0.9, h: 2.2 },
    { id: 'bedDoorIn', at: 5 + 11, w: 1.0, h: 2.3 },
    { id: 'livArch', at: -1 + 11, w: 2.4, h: 3.0, arch: true },
    { id: 'kitArch', at: -8 + 11, w: 1.3, h: 2.6, arch: true },
  ],
  west: [ // x=XW from z=0.2 to ZB-0.2 (so the stone skin faces outwards); at = 0.2 - z
    { id: 'galWin', at: 0.2 + 7.6, w: 1.3, h: 2.9, sill: 0.3, arch: true },
    { id: 'bathSmall', at: 0.2 + 3, w: 0.7, h: 2.3, sill: 1.4, arch: true },
  ],
  east: [ // x=XE from z=ZB-0.2 to 0.2; at = z + 9.4
    { id: 'galDoor', at: -7.6 + 9.4, w: 1.3, h: 2.7, arch: true },
    { id: 'kitSide', at: -2.6 + 9.4, w: 1.5, h: 2.8, arch: true },
  ],
  bathBed: [{ id: 'ensuite', at: -4.6 + 6, w: 0.85, h: 2.2 }],     // x=9 from z=-6 to 0; at = z + 6
  livKit: [{ id: 'livKitArch', at: -5.15 + 6, w: 1.2, h: 2.6, arch: true }], // x=-5
};

export function buildShell(b, parent) {
  const walls = {};
  // ---- plinth and floors ----
  // stone base under house + terrace, open above the sunken pool
  const Pb = -POOL.depth - 0.06, X0 = XE - 0.4, X1 = XW + 0.4, Z0 = ZB - 0.4;
  slab(b, mat.stone, X0, -7, Z0, X1, Pb, ZT);
  slab(b, mat.stone, X0, Pb, Z0, X1, -0.02, POOL.z0);
  slab(b, mat.stone, X0, Pb, POOL.z1, X1, -0.02, ZT);
  slab(b, mat.stone, X0, Pb, POOL.z0, POOL.x0, -0.02, POOL.z1);
  slab(b, mat.stone, POOL.x1, Pb, POOL.z0, X1, -0.02, POOL.z1);
  slab(b, mat.flag, XE - 0.2, -0.04, ZF + 0.2, XW + 0.2, 0.0, ZT);           // terrace paving
  for (const [k, m] of [['bathroom', mat.lime], ['bedroom', mat.cotto], ['kitchen', mat.cotto], ['gallery', mat.lime]]) {
    const r = ROOMS[k]; slab(b, m, r.x0, -0.04, r.z0, r.x1, 0.005, r.z1);
  }
  // living room floor around the sunken pool
  const L = ROOMS.living, P = POOL;
  slab(b, mat.lime, L.x0, -0.04, L.z0, L.x1, 0.005, P.z0);
  slab(b, mat.lime, L.x0, -0.04, P.z1, L.x1, 0.005, L.z1);
  slab(b, mat.lime, P.x1, -0.04, P.z0, L.x1, 0.005, P.z1);
  slab(b, mat.lime, L.x0, -0.04, P.z0, P.x0, 0.005, P.z1);

  // ---- walls ----
  walls.front = wall(b, { a: [XE - 0.2, ZF], b: [XW + 0.2, ZF], h: WALL_H, t: T_EXT, outMat: mat.stone, openings: OPEN.front });
  walls.back = wall(b, { a: [XW + 0.2, ZB], b: [XE - 0.2, ZB], h: WALL_H, t: T_EXT, outMat: mat.stone });
  walls.west = wall(b, { a: [XW, ZF + 0.2], b: [XW, ZB - 0.2], h: WALL_H, t: T_EXT, outMat: mat.stone, openings: OPEN.west });
  walls.east = wall(b, { a: [XE, ZB - 0.2], b: [XE, ZF + 0.2], h: WALL_H, t: T_EXT, outMat: mat.stone, openings: OPEN.east });
  walls.mid = wall(b, { a: [XE, ZM], b: [XW, ZM], h: CEIL, t: T_INT, openings: OPEN.mid });
  walls.bathBed = wall(b, { a: [9, ZM], b: [9, ZF], h: CEIL, t: T_INT, openings: OPEN.bathBed });
  walls.bedLiv = wall(b, { a: [3, ZM], b: [3, ZF], h: CEIL, t: T_INT });
  walls.livKit = wall(b, { a: [-5, ZM], b: [-5, ZF], h: CEIL, t: T_INT, openings: OPEN.livKit });

  // Window and door leaves, shutters on the façade, Juliet railing on the gallery window.
  const at = (w, list, id) => { const o = list.find(o => o.id === id); const f = walls[w].frame(o); b.push(f.x, 0, f.z, f.ry); return o; };
  for (const id of ['bathWin', 'bedDoor', 'livDoor', 'livWin', 'kitWin', 'kitDoor']) {
    const o = at('front', OPEN.front, id);
    leaves(b, o, T_EXT, { inward: true }); shutters(b, o, T_EXT);
    b.pop();
  }
  for (const id of ['galWin', 'bathSmall']) {
    const o = at('west', OPEN.west, id);
    leaves(b, o, T_EXT, { inward: true }); shutters(b, o, T_EXT);
    if (id === 'galWin') { for (let x = -0.6; x <= 0.61; x += 0.1) b.box(0.015, 0.95, 0.015, mat.iron, x, 0.78, 0.12); b.box(1.3, 0.03, 0.04, mat.iron, 0, 1.25, 0.12); }
    b.pop();
  }
  for (const id of ['galDoor', 'kitSide']) { const o = at('east', OPEN.east, id); leaves(b, o, T_EXT, { inward: true }); b.pop(); }

  // ---- ceilings with beams ----
  slab(b, mat.boards, XE, CEIL, ZB, XW, CEIL + 0.12, ZF);
  // gallery: dense beams across the corridor
  for (let x = XE + 0.3; x < XW; x += 0.62) b.box(0.14, 0.2, 3.2, mat.beam, x, CEIL - 0.1, (ZB + ZM) / 2);
  // rooms: beams across the depth
  for (const k of ['bathroom', 'bedroom', 'living', 'kitchen']) {
    const r = ROOMS[k];
    for (let x = r.x0 + 0.55; x < r.x1 - 0.3; x += 0.9) b.box(0.16, 0.22, 6, mat.beam, x, CEIL - 0.11, (r.z0 + r.z1) / 2);
  }

  // ---- roof: two tiled slopes with stone gables ----
  const ridgeZ = (ZB + ZF) / 2, eaveF = ZF + 0.7, eaveB = ZB - 0.7, rise = 1.7, top = WALL_H + 0.05;
  for (const [z0, sgn] of [[eaveF, 1], [eaveB, -1]]) {
    const run = Math.abs(z0 - ridgeZ), len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
    b.box(XW - XE + 1.4, 0.12, len, mat.roof, (XW + XE) / 2, top + rise / 2 - 0.1, (z0 + ridgeZ) / 2, { rx: sgn * ang });
    b.box(XW - XE + 1.4, 0.08, 0.5, mat.wood, (XW + XE) / 2, top - 0.2, z0 - sgn * 0.1);   // eaves board
  }
  b.cyl(0.13, 0.13, XW - XE + 1.4, 8, mat.roof, (XW + XE) / 2, top + rise, ridgeZ, { rz: Math.PI / 2 });
  const gable = new THREE.Shape([new THREE.Vector2(ZB - 0.2, 0), new THREE.Vector2(ZF + 0.2, 0), new THREE.Vector2(ridgeZ, rise)]);
  const gg = new THREE.ExtrudeGeometry(gable, { depth: T_EXT, bevelEnabled: false });
  for (const x of [XW, XE]) b.geo(gg, mat.stone, x + T_EXT / 2, top - 0.1, 0, { ry: -Math.PI / 2 });

  // ---- front terrace railing ----
  for (let x = XE + 0.1; x <= XW + 0.15; x += 0.13) b.box(0.016, 0.92, 0.016, mat.iron, x, 0.5, ZT - 0.08);
  for (let z = ZF + 0.3; z < ZT; z += 0.13) b.box(0.016, 0.92, 0.016, mat.iron, XW + 0.12, 0.5, z);
  for (const y of [0.06, 0.98]) { b.box(XW - XE + 0.2, 0.05, 0.06, mat.iron, (XW + XE) / 2, y, ZT - 0.08); b.box(0.06, 0.05, ZT, mat.iron, XW + 0.12, y, ZT / 2); }
  return walls;
}

// Walkable areas (house-local): rectangles with a floor height (or a ramp from y0 at z0 to y1 at z1).
const IN = 0.33;
const room = (r, name) => ({ name, x0: r.x0 + IN, x1: r.x1 - IN, z0: r.z0 + IN, z1: r.z1 - IN, y: 0 });
const door = (x, z, w, alongX) => alongX
  ? { x0: x - w / 2 + 0.12, x1: x + w / 2 - 0.12, z0: z - 0.6, z1: z + 0.6, y: 0 }
  : { x0: x - 0.6, x1: x + 0.6, z0: z - w / 2 + 0.12, z1: z + w / 2 - 0.12, y: 0 };
export const WALK = [
  room(ROOMS.bathroom, 'bagno'), room(ROOMS.bedroom, 'camera'), room(ROOMS.living, 'soggiorno'),
  room(ROOMS.kitchen, 'cucina'), room(ROOMS.gallery, 'galleria'),
  { name: 'terrazza', x0: XE - 0.2, x1: XW - 0.1, z0: ZF + 0.33, z1: ZT - 0.3, y: 0 },
  door(6, 0, 1.5, true), door(0.8, 0, 1.6, true), door(-8.6, 0, 1.4, true),
  door(11.3, ZM, 0.9, true), door(5, ZM, 1.0, true), door(-1, ZM, 2.4, true), door(-8, ZM, 1.3, true),
  door(XE, -7.6, 1.3, false), door(XE, -2.6, 1.5, false), door(9, -4.6, 0.85, false), door(-5, -5.15, 1.2, false),
];
// Areas inside the walkable ones that are blocked (pool, bath, beds...). Filled in by the rooms.
export const BLOCK = [];
