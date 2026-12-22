// Living room (fifth photo): sunken pool with a spout, green velvet sofa, desk, bookshelves, window seat.
import * as THREE from 'three';
import { M, G, U, rnd, updaters } from '../core.js';
import * as T from '../textures.js';
import { mat, slab, books, flatBook, leg, jar, bowl, pottedPlant, pottedTree, painting, lantern, rugAt, chair, table, curtain } from './kit.js';
import { CEIL, ROOMS, POOL } from './shell.js';

const velvet = M(0x1f5a46), velvet2 = M(0x2a6b55), darkWood = M(0x4a3626);
T.mosaic.repeat.setScalar(1);
const WL = -0.12;                                    // water level, just below the floor

// Pool tiles seen through water: mosaic, moving caustics, and colour absorbed along the view ray.
const poolU = { uLdir: { value: new THREE.Vector3(0, 0.6, 1) }, uLamp: { value: new THREE.Vector3() }, uSpout: { value: new THREE.Vector2() } };
const basinMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: T.mosaic }, uTime: U.time, uAmb: U.amb, uNight: U.night, uWL: { value: WL } },
  vertexShader: `varying vec3 vW; varying vec2 vUv; varying vec3 vN;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vUv = uv; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform sampler2D map; uniform float uTime, uWL, uNight; uniform vec3 uAmb;
    varying vec3 vW; varying vec2 vUv; varying vec3 vN;
    float caust(vec2 p){
      float c = 0.0;
      for (int i = 0; i < 3; i++) { float k = float(i);
        vec2 q = p*(3.1 + k*1.7) + vec2(uTime*(0.35+0.1*k), -uTime*(0.28+0.07*k));
        c += pow(abs(sin(q.x + sin(q.y*1.3 + uTime*0.6)) * sin(q.y*1.1 - sin(q.x*0.9 - uTime*0.5))), 5.0); }
      return c;
    }
    void main(){
      vec3 base = texture2D(map, vUv).rgb;
      float depth = max(uWL - vW.y, 0.0);
      vec3 col = base * uAmb * (0.62 + 0.38*max(vN.y, 0.0));
      float under = step(0.001, depth);
      col += base * caust(vW.xz) * 0.5 * (1.0 - uNight) * exp(-depth*0.8) * under * (0.4 + 0.6*max(vN.y,0.0)) * uAmb;
      // light absorbed along the part of the view ray that runs under water (red first, then green)
      float L = length(cameraPosition - vW) * depth / max(cameraPosition.y - vW.y, 0.05);
      vec3 glow = vec3(0.18, 0.75, 0.85) * uNight;                        // underwater lamp at night
      vec3 water = vec3(0.02, 0.24, 0.32) * (uAmb + glow * 1.6);
      col = mix(water, col + glow * 0.35 * under, exp(-L * vec3(2.0, 0.75, 0.55)));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});

// Water surface: ripples (and rings where the spout falls), fresnel reflection of the warm room, highlights.
function poolWater(parent, P) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: U.time, uAmb: U.amb, uNight: U.night, ...poolU },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime, uNight; uniform vec3 uAmb, uLdir, uLamp; uniform vec2 uSpout; varying vec3 vW;
      vec2 wv(vec2 p, vec2 d, float k, float a, float s){ return d*(a*k*cos(dot(p,d)*k + uTime*s)); }
      void main(){
        vec2 p = vW.xz;
        vec2 g = wv(p, vec2(0.8,0.6), 9.0, 0.004, 2.1) + wv(p, vec2(-0.5,0.85), 13.0, 0.003, 2.7) + wv(p, vec2(0.95,-0.3), 21.0, 0.0015, 3.6);
        vec2 dv = p - uSpout; float d = length(dv) + 1e-4;
        g += dv/d * 0.012 * 28.0 * sin(d*28.0 - uTime*7.0) * exp(-d*2.2);
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.02 + 0.98*pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 R = reflect(-V, n);
        vec3 room = mix(vec3(0.42,0.34,0.26), vec3(0.93,0.9,0.84), smoothstep(-0.1, 0.6, R.y)) * uAmb;
        float spec = pow(max(dot(R, normalize(uLdir)), 0.0), 90.0) * (1.0 - uNight) * 1.4
                   + pow(max(dot(R, normalize(uLamp - vW)), 0.0), 140.0) * uNight * 2.0;
        vec3 col = room + vec3(1.0, 0.94, 0.82) * spec;
        gl_FragColor = vec4(col, clamp(0.12 + 0.8*fres + spec*0.6, 0.0, 0.95));
        #include <colorspace_fragment>
      }`,
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0).rotateX(-Math.PI / 2), m);
  w.position.set((P.x0 + P.x1) / 2, WL, (P.z0 + P.z1) / 2);
  parent.add(w);
  // falling water from the spout
  const sm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: U.time, uAmb: U.amb },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.x += (1.0 - uv.y) * (1.0 - uv.y) * 0.05; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: `uniform float uTime; uniform vec3 uAmb; varying vec2 vUv;
      void main(){ float s = 0.5 + 0.5*sin(vUv.y*40.0 + uTime*14.0 + sin(vUv.x*12.0)*2.0);
        float edge = smoothstep(0.0,0.3,vUv.x)*smoothstep(1.0,0.7,vUv.x);
        gl_FragColor = vec4(vec3(0.82,0.95,0.97)*(0.6 + 0.4*uAmb), (0.4 + s*0.4)*edge);
        #include <colorspace_fragment>
      }`,
  });
  const top = 0.5, len = top - WL;
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.11, len, 1, 8), sm);
  fall.position.set(P.x0 + 0.3, WL + len / 2, -2.6); fall.rotation.y = Math.PI / 2;
  parent.add(fall);
  // foam where it lands
  const foam = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xeaf7f7, transparent: true, opacity: 0.45, depthWrite: false }));
  foam.position.set(P.x0 + 0.33, WL + 0.004, -2.6); parent.add(foam);
  const tmp = new THREE.Vector3();
  updaters.push(t => {
    parent.updateMatrixWorld();
    poolU.uLdir.value.set(0, 0.55, 1).transformDirection(parent.matrixWorld);
    poolU.uLamp.value.set(-1.0, 2.2, -3.0).applyMatrix4(parent.matrixWorld);
    tmp.set(P.x0 + 0.33, 0, -2.6).applyMatrix4(parent.matrixWorld); poolU.uSpout.value.set(tmp.x, tmp.z);
    foam.scale.setScalar(1 + 0.12 * Math.sin(t * 9));
  });
}

// Camelback sofa outline, extruded with rounded edges.
function camelBack(w, h0, h1) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h0);
  s.bezierCurveTo(w / 4, h0, w / 5, h1, 0, h1); s.bezierCurveTo(-w / 5, h1, -w / 4, h0, -w / 2, h0); s.lineTo(-w / 2, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 16 });
}
const sofaBack = camelBack(2.2, 0.4, 0.62);
const bun = new THREE.LatheGeometry([[0, 0], [0.05, 0.005], [0.065, 0.04], [0.05, 0.08], [0.03, 0.09]].map(([r, h]) => new THREE.Vector2(r, h)), 16);

export function buildLiving(b, parent) {
  const r = ROOMS.living, P = POOL, block = [];
  // ---- pool basin, coping and spout ----
  slab(b, basinMat, P.x0, -P.depth - 0.05, P.z0, P.x1, -P.depth, P.z1);
  slab(b, basinMat, P.x0, -P.depth, P.z0, P.x1, 0, P.z0 + 0.04);
  slab(b, basinMat, P.x0, -P.depth, P.z1 - 0.04, P.x1, 0, P.z1);
  slab(b, basinMat, P.x0, -P.depth, P.z0, P.x0 + 0.04, 0, P.z1);
  slab(b, basinMat, P.x1 - 0.04, -P.depth, P.z0, P.x1, 0, P.z1);
  // a submerged step along the far side
  slab(b, basinMat, P.x1 - 0.45, -P.depth, P.z0 + 0.04, P.x1 - 0.04, -0.62, P.z1 - 0.04);
  for (const [x0, z0, x1, z1] of [[P.x0 - 0.14, P.z0 - 0.14, P.x1 + 0.14, P.z0], [P.x0 - 0.14, P.z1, P.x1 + 0.14, P.z1 + 0.14], [P.x1, P.z0, P.x1 + 0.14, P.z1]])
    b.rbox(x1 - x0, 0.05, z1 - z0, 0.02, mat.marble, (x0 + x1) / 2, 0.02, (z0 + z1) / 2);
  // the spout: a carved stone ledge on the wall
  b.rbox(0.3, 0.14, 0.34, 0.04, M(0xcbbd9f), P.x0 + 0.02, 0.58, -2.6);
  b.lathe([[0.035, 0], [0.04, 0.12], [0.05, 0.16]], M(0xb9ab8c), P.x0 + 0.17, 0.53, -2.6, 1, { rz: -Math.PI / 2, seg: 14 });
  b.geo(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 24, 1, false, 0, Math.PI), M(0xd8ccb0), r.x0 + 0.02, 0.45, -2.6, { rz: Math.PI / 2, sx: 0.6 });
  b.box(0.12, 0.45, 1.6, M(0xd8ccb0), r.x0 + 0.02, 0.225, -2.6);
  poolWater(parent, P);
  pottedPlant(b, P.x1 + 0.35, P.z0 - 0.3, 1.0, 1);
  pottedPlant(b, P.x0 + 0.25, P.z0 - 0.35, 0.8, 0);
  block.push({ x0: P.x0 - 0.2, x1: P.x1 + 0.2, z0: P.z0 - 0.15, z1: P.z1 + 0.15 });

  // ---- window seat with cushions ----
  slab(b, M(0xd8ccb0), -3.45, 0, -0.62, -1.75, 0.48, r.z1 - 0.2);
  b.rbox(1.6, 0.1, 0.4, 0.045, M(0x6f8f86), -2.6, 0.53, -0.42);
  b.geo(G.rbox(0.42, 0.36, 0.13, 0.06), M(0xffffff, { map: T.fabric(1) }), -3.05, 0.76, -0.3, { rx: -0.25 });
  b.geo(G.rbox(0.38, 0.32, 0.13, 0.06), M(0xffffff, { map: T.fabric(0) }), -2.2, 0.74, -0.3, { rx: -0.25, ry: 0.2 });
  block.push({ x0: -3.5, x1: -1.7, z0: -0.7, z1: 0 });

  // ---- velvet sofa against the bedroom wall, facing the pool ----
  b.push(r.x1 - 0.11, 0, -3.2, -Math.PI / 2);
  b.rbox(2.42, 0.2, 0.9, 0.05, darkWood, 0, 0.17, 0.48);
  for (const [a, c] of [[-1.1, 0.12], [1.1, 0.12], [-1.1, 0.86], [1.1, 0.86]]) b.geo(bun, darkWood, a, 0, c);
  for (const x of [-0.73, 0, 0.73]) b.rbox(0.72, 0.2, 0.74, 0.08, velvet, x, 0.37, 0.53);
  b.geo(sofaBack, velvet, 0, 0.26, 0.04);
  for (const x of [-0.72, 0, 0.72]) b.geo(G.rbox(0.68, 0.4, 0.17, 0.08), velvet2, x, 0.66, 0.3, { rx: -0.16 });
  for (const s of [-1, 1]) {
    b.cyl(0.17, 0.17, 0.92, 24, velvet2, s * 1.13, 0.52, 0.48, { rx: Math.PI / 2 });
    b.rbox(0.24, 0.36, 0.92, 0.06, velvet, s * 1.13, 0.36, 0.48);
    b.cyl(0.13, 0.13, 0.02, 24, M(0x173f33), s * 1.13, 0.52, 0.95, { rx: Math.PI / 2 });
  }
  for (const [x, k, a] of [[-0.75, 1, 0.1], [-0.25, 0, -0.1], [0.55, 1, 0.15], [0.9, 2, -0.2]]) b.geo(G.rbox(0.42, 0.4, 0.14, 0.065), M(0xffffff, { map: T.fabric(k) }), x, 0.7, 0.42, { rx: -0.3, rz: a });
  // shelves above the sofa
  for (const y of [1.85, 2.35, 2.85]) { b.box(3.6, 0.04, 0.3, mat.wood, 0, y, 0.15); books(b, -1.75, 1.75, y + 0.02, 0.15, 0.24); }
  b.pop();
  block.push({ x0: r.x1 - 1.1, x1: r.x1, z0: -4.5, z1: -1.9 });

  // ---- coffee table on a Persian rug ----
  rugAt(b, T.rug(0), 0.9, -3.2, 2.6, 3.4);
  table(b, 1.15, -3.2, 0.7, 1.2, 0.45, mat.oak, 0, { oval: true });
  flatBook(b, 'Galena', 1.03, 0.45, -3.45, 0.15);
  flatBook(b, 'Nuvole Contro', 1.29, 0.45, -3.43, -0.12);
  jar(b, 1.2, 0.45, -3.0, 0.4, M(0xd7e3e0, { transparent: true, opacity: 0.6 }));
  for (let i = 0; i < 9; i++) b.geo(G.ico(0.02, 1), mat.white, 1.2 + (rnd() - 0.5) * 0.16, 0.72 + rnd() * 0.1, -3.0 + (rnd() - 0.5) * 0.16);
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
  for (const y of [0.07, 0.57, 1.07, 1.57, 2.07, 2.57]) books(b, -1.0, 1.0, y, 0.18, 0.26, y === 1.57 ? ['Nuvole Contro', 'Galena'] : []);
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
