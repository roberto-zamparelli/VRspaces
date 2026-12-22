// Evening lights: lanterns on the façade, patio and lower terrace, and the point lights that
// light the rooms after sunset. house-local coordinates (see shell.js).
import * as THREE from 'three';
import { U, updaters } from '../core.js';
import { mat, floorLantern, wallLantern, stringLights } from './kit.js';
import { XE, ZF } from './shell.js';
import { PX0, PX1, PZ1, LZ1, LOW } from './patio.js';

// Pergola geometry (must match patio.js).
const GX0 = -20, GX1 = PX1, TOP = 2.85;

// [x, y, z, intensity (cd), range (m)] — warm 2700 K light, no shadows.
const LIGHTS = [
  [-6, 2.3, -7.45, 5, 7], [2, 2.3, -7.45, 5, 7], [10, 2.3, -7.45, 5, 7],   // gallery lanterns
  [-8.6, 2.0, -3.0, 6, 7],                                               // kitchen table lantern
  [-1.0, 2.15, -3.0, 6.5, 7.5],                                          // living room lantern
  [3.75, 1.15, -3.0, 2.2, 4.5],                                          // bedside lamps
  [12.8, 1.9, -5.35, 4.5, 5.5],                                          // bathroom sconces
  [-0.55, 2.3, 0.55, 3.5, 7], [7.3, 2.3, 0.55, 3.5, 7],                  // façade lanterns over the terrace
  [-11.55, 2.3, -5.1, 3, 6.5],                                           // patio wall lantern
  [-15.8, 2.0, -4.0, 4.5, 7.5],                                          // pergola: lantern and string lights
  [-18.7, LOW + 0.8, 8.3, 2.2, 5.5],                                     // lower terrace, lantern on the low table
];

export function buildLamps(b) {
  // façade: lanterns beside the doors, facing the terrace (+z)
  for (const x of [-7.4, -0.55, 2.15, 7.3]) wallLantern(b, x, 2.45, ZF + 0.2, 0);
  // patio side of the house
  wallLantern(b, XE - 0.2, 2.45, -5.1, -Math.PI / 2);
  // festoons under the pergola beams
  for (const z of [-8.6, -4.2, 0.2]) stringLights(b, GX0, GX1, TOP - 0.01, z, 2.2, 0.3);
  // candle lanterns on the parapets and steps
  for (const x of [-22.5, -18.5]) floorLantern(b, x, 0.66, PZ1 - 0.175);
  floorLantern(b, -12.25, 0.66, PZ1 - 0.175);
  for (const x of [-14.85, -12.35]) floorLantern(b, x, 0, PZ1 - 0.55, 0.9);
  floorLantern(b, PX0 + 0.175, LOW + 0.66, 6.0);
  for (const x of [-21.2, -16.2, -13.4]) floorLantern(b, x, LOW + 0.66, LZ1 - 0.175);
  floorLantern(b, -18.65, LOW + 0.42, 8.55, 0.75);
  floorLantern(b, -15.2, 0.76, -3.95, 0.55);                          // on the dining table
}

// Point lights in the house group; their brightness follows U.night (0 day .. 1 night).
export function addHouseLights(group) {
  const lights = LIGHTS.map(([x, y, z, I, R]) => {
    const l = new THREE.PointLight(0xffc27a, 0, R, 1.6);
    l.position.set(x, y, z); l.userData.I = I;
    group.add(l);
    return l;
  });
  updaters.push(t => {
    const k = U.night.value;
    lights.forEach((l, i) => { l.intensity = l.userData.I * k * (1 + 0.04 * Math.sin(t * 7.3 + i * 1.7) * Math.sin(t * 3.1 + i)); });
    mat.glow.emissiveIntensity = 0.35 + 1.6 * k;
  });
  return lights;
}
