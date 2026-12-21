// Shared renderer, scene, camera rig and small helpers used by every module.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(1);

export const HAZE = 0xdfe3e3;
export const scene = new THREE.Scene();
scene.background = new THREE.Color(HAZE);
// Real-scale landscape: the far coast is 10-15 km away.
scene.fog = new THREE.FogExp2(HAZE, 0.000085);

export const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 40000);
camera.position.set(0, 1.6, 0);
export const rig = new THREE.Group();
rig.add(camera);
scene.add(rig);

// Shared uniform for every animated shader.
export const U = { time: { value: 0 } };

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const v2 = (x, y) => new THREE.Vector2(x, y);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Materials are cached by colour and options, so equal materials merge into one draw call.
const matCache = new Map();
export function M(color, o = {}) {
  const key = color + JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }));
  return matCache.get(key);
}

export function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}

// Collects static geometry per material and merges it on flush().
// Coordinates are local to a transform stack (push/pop), like a turtle.
const tmpO = new THREE.Object3D();
export class Builder {
  constructor(parent) {
    this.parent = parent;
    this.bins = new Map();
    this.stack = [new THREE.Matrix4()];
  }
  get top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    tmpO.position.set(x, y, z); tmpO.rotation.set(0, ry, 0); tmpO.scale.setScalar(s); tmpO.updateMatrix();
    this.stack.push(this.top.clone().multiply(tmpO.matrix));
    return this;
  }
  pop() { this.stack.pop(); return this; }
  // Adds a geometry with a local transform; o = {rx, ry, rz, sx, sy, sz}.
  geo(g, mat, x = 0, y = 0, z = 0, o = {}) {
    tmpO.position.set(x, y, z);
    tmpO.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
    tmpO.scale.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
    tmpO.updateMatrix();
    let gg = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k);
    if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2));
    if (!gg.attributes.normal) gg.computeVertexNormals();
    gg.applyMatrix4(this.top.clone().multiply(tmpO.matrix));
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push(gg);
    return this;
  }
  box(w, h, d, mat, x, y, z, o) { return this.geo(G.box(w, h, d), mat, x, y, z, o); }
  cyl(rt, rb, h, seg, mat, x, y, z, o) { return this.geo(G.cyl(rt, rb, h, seg), mat, x, y, z, o); }
  lathe(profile, mat, x, y, z, s = 1, o = {}) { return this.geo(G.lathe(profile, o.seg || 14), mat, x, y, z, { ...o, s }); }
  // Merges everything collected so far into one mesh per material.
  flush({ cast = true, receive = true } = {}) {
    const out = [];
    for (const [mat, list] of this.bins) {
      const m = new THREE.Mesh(mergeGeometries(list, false), mat);
      m.castShadow = cast && !mat.transparent; m.receiveShadow = receive;
      m.matrixAutoUpdate = false; m.updateMatrix();
      this.parent.add(m); out.push(m);
      list.forEach(g => g.dispose());
    }
    this.bins.clear();
    return out;
  }
}

// Cached primitive geometries (cloned on use by the builder).
const gCache = new Map();
const cached = (key, make) => { if (!gCache.has(key)) gCache.set(key, make()); return gCache.get(key); };
export const G = {
  box: (w, h, d) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  cyl: (rt, rb, h, seg) => cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)),
  lathe: (p, seg) => cached(`l${p.join(';')}${seg}`, () => new THREE.LatheGeometry(p.map(([r, h]) => v2(r, h)), seg)),
  sphere: (r, w = 10, h = 8) => cached(`s${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h)),
  ico: (r, d = 0) => cached(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  plane: (w, h) => cached(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
};

// Things that move every frame register here: fn(t, dt).
export const updaters = [];
