// Living room (fifth photo): sunken pool with a spout, green velvet sofa, desk, bookshelves, window seat.
import * as THREE from 'three';
import { M, G, U, rnd } from '../core.js';
import * as T from '../textures.js';
import { mat, slab, books, jar, bowl, pottedPlant, pottedTree, painting, lantern, rugAt, chair, table, curtain } from './kit.js';
import { CEIL, ROOMS, POOL } from './shell.js';

const velvet = M(0x1f5a46), velvet2 = M(0x2a6b55);
T.mosaic.repeat.setScalar(1.25);
const mosaicMat = M(0xffffff, { map: T.mosaic });

function poolWater(parent, P) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: U.time },
    vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime; varying vec2 vP;
      void main(){
        vec2 p = vP*6.0;
        float c = sin(p.x + uTime*1.3 + sin(p.y*1.3 + uTime)) * sin(p.y*1.1 - uTime*0.9 + sin(p.x*0.7));
        float caust = pow(abs(c), 6.0);
        vec3 col = mix(vec3(0.24,0.66,0.66), vec3(0.85,1.0,0.97), caust*0.7);
        gl_FragColor = vec4(col, 0.62 + caust*0.25);
        #include <colorspace_fragment>
      }`,
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0).rotateX(-Math.PI / 2), m);
  w.position.set((P.x0 + P.x1) / 2, -0.14, (P.z0 + P.z1) / 2);
  parent.add(w);
  // falling water from the spout
  const sm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: U.time },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main(){ float s = 0.5 + 0.5*sin(vUv.y*40.0 + uTime*14.0 + sin(vUv.x*12.0)*2.0);
        float edge = smoothstep(0.0,0.25,vUv.x)*smoothstep(1.0,0.75,vUv.x);
        gl_FragColor = vec4(vec3(0.8,0.95,0.97), (0.35 + s*0.35)*edge);
        #include <colorspace_fragment>
      }`,
  });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.62), sm);
  fall.position.set(P.x0 + 0.27, 0.17, -2.6); fall.rotation.y = Math.PI / 2;
  parent.add(fall);
}

export function buildLiving(b, parent) {
  const r = ROOMS.living, P = POOL, block = [];
  // ---- pool basin, coping and spout ----
  slab(b, mosaicMat, P.x0, -P.depth - 0.05, P.z0, P.x1, -P.depth, P.z1);
  slab(b, mosaicMat, P.x0, -P.depth, P.z0, P.x1, 0, P.z0 + 0.04);
  slab(b, mosaicMat, P.x0, -P.depth, P.z1 - 0.04, P.x1, 0, P.z1);
  slab(b, mosaicMat, P.x0, -P.depth, P.z0, P.x0 + 0.04, 0, P.z1);
  slab(b, mosaicMat, P.x1 - 0.04, -P.depth, P.z0, P.x1, 0, P.z1);
  for (const [x0, z0, x1, z1] of [[P.x0 - 0.14, P.z0 - 0.14, P.x1 + 0.14, P.z0], [P.x0 - 0.14, P.z1, P.x1 + 0.14, P.z1 + 0.14], [P.x1, P.z0, P.x1 + 0.14, P.z1]])
    slab(b, mat.marble, x0, 0, z0, x1, 0.045, z1);
  // the spout: a carved stone ledge on the wall
  b.box(0.3, 0.14, 0.34, M(0xcbbd9f), P.x0 + 0.02, 0.55, -2.6);
  b.box(0.12, 0.05, 0.08, M(0xb9ab8c), P.x0 + 0.2, 0.5, -2.6);
  b.box(0.12, 0.9, 1.6, M(0xd8ccb0), r.x0 + 0.02, 0.45, -2.6);
  poolWater(parent, P);
  pottedPlant(b, P.x1 + 0.35, P.z0 - 0.3, 1.0, 1);
  pottedPlant(b, P.x0 + 0.25, P.z0 - 0.35, 0.8, 0);
  block.push({ x0: P.x0 - 0.2, x1: P.x1 + 0.2, z0: P.z0 - 0.15, z1: P.z1 + 0.15 });

  // ---- window seat with cushions ----
  slab(b, M(0xd8ccb0), -3.45, 0, -0.62, -1.75, 0.48, r.z1 - 0.2);
  b.box(1.6, 0.1, 0.4, M(0x6f8f86), -2.6, 0.53, -0.42);
  b.geo(G.box(0.42, 0.36, 0.12), M(0xffffff, { map: T.fabric(1) }), -3.05, 0.76, -0.3, { rx: -0.25 });
  b.geo(G.box(0.38, 0.32, 0.12), M(0xffffff, { map: T.fabric(0) }), -2.2, 0.74, -0.3, { rx: -0.25, ry: 0.2 });
  block.push({ x0: -3.5, x1: -1.7, z0: -0.7, z1: 0 });

  // ---- velvet sofa against the bedroom wall, facing the pool ----
  b.push(r.x1 - 0.11, 0, -3.2, -Math.PI / 2);
  b.box(2.4, 0.22, 0.92, M(0x4a3626), 0, 0.15, 0.48);
  b.box(2.2, 0.2, 0.8, velvet, 0, 0.36, 0.5);
  b.box(2.3, 0.62, 0.24, velvet, 0, 0.62, 0.14);
  for (const s of [-1, 1]) b.cyl(0.17, 0.17, 0.92, 12, velvet2, s * 1.13, 0.5, 0.48, { rx: Math.PI / 2 });
  for (const s of [-1, 1]) b.box(0.24, 0.3, 0.92, velvet, s * 1.13, 0.3, 0.48);
  for (const [x, k, a] of [[-0.75, 1, 0.1], [-0.25, 0, -0.1], [0.55, 1, 0.15], [0.9, 2, -0.2]]) b.geo(G.box(0.42, 0.4, 0.13), M(0xffffff, { map: T.fabric(k) }), x, 0.67, 0.33, { rx: -0.3, rz: a });
  // shelves above the sofa
  for (const y of [1.85, 2.35, 2.85]) { b.box(3.6, 0.04, 0.3, mat.wood, 0, y, 0.15); books(b, -1.75, 1.75, y + 0.02, 0.15, 0.24); }
  b.pop();
  block.push({ x0: r.x1 - 1.1, x1: r.x1, z0: -4.5, z1: -1.9 });

  // ---- coffee table on a Persian rug ----
  rugAt(b, T.rug(0), 0.9, -3.2, 2.6, 3.4);
  table(b, 1.15, -3.2, 0.7, 1.2, 0.45, mat.oak);
  books(b, 1.0, 1.3, 0.45, -3.5, 0.24);
  jar(b, 1.2, 0.45, -3.0, 0.4, M(0xd7e3e0, { transparent: true, opacity: 0.6 }));
  for (let i = 0; i < 9; i++) b.geo(G.ico(0.04, 0), mat.white, 1.2 + (rnd() - 0.5) * 0.2, 0.72 + rnd() * 0.12, -3.0 + (rnd() - 0.5) * 0.2);
  bowl(b, 1.2, 0.45, -2.75, 0.5, mat.ceramic);
  b.cyl(0.02, 0.025, 0.25, 8, mat.white, 0.95, 0.575, -2.8);
  block.push({ x0: 0.7, x1: 1.6, z0: -3.85, z1: -2.55 });

  // ---- desk with a green banker's lamp and a pinboard ----
  const back = r.z0 + 0.11;
  table(b, 1.75, back + 0.32, 1.3, 0.6, 0.76, mat.wood2);
  chair(b, 1.75, back + 0.95, Math.PI, mat.wood2, M(0x8f6e4a));
  b.cyl(0.07, 0.08, 0.02, 10, mat.brass, 2.2, 0.77, back + 0.25);
  b.cyl(0.012, 0.012, 0.3, 6, mat.brass, 2.2, 0.92, back + 0.25);
  b.geo(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12, 1, false, 0, Math.PI), M(0x1f6b3a, { emissive: 0x0d3a1c, side: THREE.DoubleSide }), 2.2, 1.08, back + 0.25, { rz: Math.PI / 2, ry: Math.PI / 2 });
  b.box(0.6, 0.03, 0.42, M(0xf1ead8), 1.55, 0.775, back + 0.35, { ry: 0.2 });
  b.box(1.2, 0.8, 0.03, M(0xa8865d), 1.75, 1.55, back + 0.02);
  for (let i = 0; i < 12; i++) b.box(0.12 + rnd() * 0.08, 0.1 + rnd() * 0.08, 0.01, [mat.white, M(0xe8d9b5), M(0x9bb7c9)][i % 3], 1.25 + rnd() * 1.0, 1.25 + rnd() * 0.6, back + 0.04, { rz: (rnd() - 0.5) * 0.3 });
  block.push({ x0: 1.0, x1: 2.5, z0: back, z1: back + 1.2 });

  // ---- tall bookcase on the gallery wall ----
  b.push(-3.45, 0, back, 0);
  for (const x of [-1.05, 1.05]) b.box(0.04, 3.0, 0.34, mat.wood, x, 1.5, 0.17);
  for (const y of [0.05, 0.55, 1.05, 1.55, 2.05, 2.55, 3.0]) b.box(2.1, 0.035, 0.34, mat.wood, 0, y, 0.17);
  for (const y of [0.07, 0.57, 1.07, 1.57, 2.07, 2.57]) books(b, -1.0, 1.0, y, 0.18, 0.26);
  b.pop();
  block.push({ x0: -4.6, x1: -2.3, z0: back, z1: back + 0.45 });

  // ---- paintings, plants, lantern, curtains at the arched door ----
  painting(b, T.painting(0), 2.3, 1.95, r.z1 - 0.23, Math.PI, 0.55, 0.42);
  painting(b, T.painting(1), 2.3, 1.3, r.z1 - 0.23, Math.PI, 0.55, 0.42);
  pottedTree(b, 2.45, -0.75, 0.9);
  pottedPlant(b, -1.35, -0.6, 1.1, 2);
  lantern(b, -1.0, -3.0, CEIL - 0.1, 0.9);
  curtain(parent, 0.8 - 0.95, 1.6, r.z1 - 0.28, 0, 0.9, 3.0, 0.4);
  curtain(parent, 0.8 + 0.95, 1.6, r.z1 - 0.28, 0, 0.9, 3.0, 2.2);
  b.cyl(0.015, 0.015, 2.6, 6, mat.iron, 0.8, 3.12, r.z1 - 0.28, { rz: Math.PI / 2 });
  return { block };
}
