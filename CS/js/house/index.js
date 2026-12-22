// Assembles the house: shell, rooms and patio, merged into few draw calls.
import * as THREE from 'three';
import { Builder } from '../core.js';
import { buildShell, WALK, BLOCK } from './shell.js';
import { buildGallery } from './gallery.js';
import { buildKitchen } from './kitchen.js';
import { buildLiving } from './living.js';
import { buildBedroom } from './bedroom.js';
import { buildBathroom } from './bathroom.js';
import { buildPatio } from './patio.js';
import { buildLamps, addHouseLights } from './lamps.js';

// Where each room button puts you: house-local x, z, y and heading (0 = facing the view, +z).
export const SPAWNS = [
  { name: 'Terrazza', x: 0.8, z: 1.7, y: 0, h: 0 },
  { name: 'Soggiorno', x: 0.4, z: -5.0, y: 0, h: -0.55 },
  { name: 'Cucina', x: -9.7, z: -0.9, y: 0, h: 2.36 },
  { name: 'Camera', x: 7.4, z: -4.7, y: 0, h: -1.0 },
  { name: 'Bagno', x: 10.0, z: -5.0, y: 0, h: 0.45 },
  { name: 'Galleria', x: -8.9, z: -7.4, y: 0, h: Math.PI / 2 },
  { name: 'Patio', x: -13.4, z: -6.6, y: 0, h: -0.35 },
  { name: 'Terrazza bassa', x: -15.6, z: 6.4, y: -1.05, h: 0 },
];

// Footprint of the house and terraces (house-local), used to level the terrain.
export const FOOTPRINT = { x0: -24.6, x1: 14.8, z0: -10.2, z1: 11.6 };

export function buildHouse() {
  const group = new THREE.Group();
  const b = new Builder(group);
  buildShell(b, group);
  const parts = [buildGallery(b, group), buildKitchen(b, group), buildLiving(b, group), buildBedroom(b, group), buildBathroom(b, group)];
  const patio = buildPatio(b, group);
  buildLamps(b);
  b.flush();
  addHouseLights(group);
  const block = [...BLOCK, ...parts.flatMap(p => p.block || []), ...patio.block];
  const walk = [...WALK, ...patio.walk];
  return { group, walk, block, spawns: SPAWNS };
}
