// Real-terrain landscape of the Formentor peninsula (Mallorca) around the house.
// World axes: x = east, z = south, y = up; 1 unit = 1 m; y = 0 is the house floor.
import * as THREE from 'three';
import { scene, U, M, G, rnd, v2, clamp, smooth, updaters, HAZE, tex } from './core.js';

// ---------- noise ----------
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
const fbm = (x, z) => vnoise(x, z) * 0.5 + vnoise(x * 2.1 + 5, z * 2.1) * 0.3 + vnoise(x * 4.3, z * 4.3 + 9) * 0.2;

// ---------- data ----------
export async function loadTerrain(base) {
  const [meta, buf] = await Promise.all([
    fetch(base + 'formentor.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(base + 'formentor-height.bin').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }),
  ]);
  const H = new Int16Array(buf), N = meta.size, mpp = meta.metersPerPixel, [ou, ov] = meta.origin;
  const ext = { x0: -ou * mpp, x1: (N - ou) * mpp, z0: -ov * mpp, z1: (N - ov) * mpp };
  // Elevation above sea level (m) at world x, z. Outside the data the land slopes into the sea.
  function elev(x, z) {
    let u = x / mpp + ou - 0.5, v = z / mpp + ov - 0.5;
    const cu = clamp(u, 0, N - 1.001), cv = clamp(v, 0, N - 1.001);
    const out = Math.hypot(u - cu, v - cv) * mpp;
    const i = Math.floor(cu), j = Math.floor(cv), fu = cu - i, fv = cv - j, k = j * N + i;
    const e = ((H[k] * (1 - fu) + H[k + 1] * fu) * (1 - fv) + (H[k + N] * (1 - fu) + H[k + N + 1] * fu) * fv) * meta.unit;
    return out > 0 ? Math.min(e, 300) - out * 0.12 : e;
  }
  return { meta, elev, ext, floor: meta.floor };
}

// ---------- lights, sky, sea ----------
// Morning sun from the south-east, so it shines into the sea-facing rooms.
const SUN_AZ = 115, SUN_EL = 30;
export const SUN = new THREE.Vector3(
  Math.sin(THREE.MathUtils.degToRad(SUN_AZ)) * Math.cos(THREE.MathUtils.degToRad(SUN_EL)),
  Math.sin(THREE.MathUtils.degToRad(SUN_EL)),
  -Math.cos(THREE.MathUtils.degToRad(SUN_AZ)) * Math.cos(THREE.MathUtils.degToRad(SUN_EL))).normalize();

export function addLights(center) {
  scene.add(new THREE.HemisphereLight(0xdcecff, 0xb89a74, 1.35));
  scene.add(new THREE.AmbientLight(0xfff1dd, 0.35));
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.7);
  sun.target.position.copy(center);
  sun.position.copy(SUN).multiplyScalar(60).add(center);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 130 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  return sun;
}

function addSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x4f97d0) }, hor: { value: new THREE.Color(HAZE) } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,hor;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.45,h),.6));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'
  }));
  sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  const disk = new THREE.Mesh(new THREE.SphereGeometry(500, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff3cf, fog: false }));
  disk.position.copy(SUN).multiplyScalar(28000); scene.add(disk);
  return sky;
}

// Sea surface with animated ripples, sun glitter and turquoise shallows near the shore.
function addSea(T) {
  const { meta, elev } = T, SEA_Y = -T.floor;
  // Low-res "near land" mask: bright where land is within ~150 m.
  const R = 512, step = (meta.size * meta.metersPerPixel) / R, mask = new Uint8Array(R * R), land = new Float32Array(R * R);
  const x0 = T.ext.x0, z0 = T.ext.z0;
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) land[j * R + i] = elev(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step) > 0.5 ? 1 : 0;
  const blur = (src, r) => {
    const tmp = new Float32Array(R * R), dst = new Float32Array(R * R);
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { let s = 0; for (let k = -r; k <= r; k++) s += src[j * R + clamp(i + k, 0, R - 1)]; tmp[j * R + i] = s / (2 * r + 1); }
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { let s = 0; for (let k = -r; k <= r; k++) s += tmp[clamp(j + k, 0, R - 1) * R + i]; dst[j * R + i] = s / (2 * r + 1); }
    return dst;
  };
  const b = blur(blur(land, 2), 2);
  for (let i = 0; i < R * R; i++) mask[i] = Math.min(255, b[i] * 600);
  const maskTex = new THREE.DataTexture(mask, R, R, THREE.RedFormat, THREE.UnsignedByteType);
  maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;

  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: U.time, uSun: { value: SUN }, uMask: { value: maskTex },
      uMaskOrigin: { value: v2(x0, z0) }, uMaskSize: { value: R * step },
      deep: { value: new THREE.Color(0x0d4f78) }, shallow: { value: new THREE.Color(0x2fb3b4) }, skyc: { value: new THREE.Color(0xb7d3e6) },
    }]),
    vertexShader: `#include <common>
#include <fog_pars_vertex>
varying vec3 vW;
void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform float uTime; uniform vec3 uSun, deep, shallow, skyc; uniform sampler2D uMask; uniform vec2 uMaskOrigin; uniform float uMaskSize;
varying vec3 vW;
vec2 wv(vec2 p, vec2 d, float k, float a, float s){ float ph = dot(p,d)*k + uTime*s; return d*(a*k*cos(ph)); }
void main(){
  vec2 p = vW.xz; float dist = length(cameraPosition - vW);
  float fade = 1.0/(1.0 + dist*dist/2500.0);
  vec2 g = wv(p, vec2(0.8,0.6), 0.25, 0.30, 1.2) + wv(p, vec2(-0.3,0.95), 0.41, 0.18, 1.6)
         + wv(p, vec2(0.95,-0.3), 0.9, 0.06, 2.4) + wv(p, vec2(-0.7,-0.7), 1.7, 0.025, 3.1);
  vec2 G2 = g*fade + 0.015*vec2(sin(p.x*0.004+uTime*0.2), cos(p.y*0.005-uTime*0.15));
  vec3 n = normalize(vec3(-G2.x, 1.0, -G2.y));
  vec3 V = normalize(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 5.0);
  float m = texture2D(uMask, (p - uMaskOrigin)/uMaskSize).r;
  vec3 water = mix(deep, shallow, smoothstep(0.05, 0.6, m));
  vec3 col = mix(water, skyc, 0.08 + 0.7*fres);
  vec3 R = reflect(-V, n);
  col += vec3(1.0,0.92,0.75) * (pow(max(dot(R, uSun), 0.0), 220.0)*2.5 + pow(max(dot(R, uSun), 0.0), 18.0)*0.08);
  col = mix(col, vec3(0.93,0.97,0.96), smoothstep(0.8, 1.0, m) * (0.35 + 0.2*sin(uTime*1.3 + p.x*0.3 + p.y*0.2)));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80000, 80000, 1, 1).rotateX(-Math.PI / 2), mat);
  sea.position.y = SEA_Y; sea.renderOrder = -1;
  scene.add(sea);
  return sea;
}

// ---------- terrain mesh ----------
// pad(x, z) -> 0 inside the house platform, 1 in untouched nature. PAD_Y is the platform level:
// the natural ground, 4.5 m below the floor, so the house stands on a stone podium.
const PAD_Y = -4.5;
export function makeHeight(T, pad) {
  const fl = T.floor;
  return (x, z) => {
    const e = T.elev(x, z);
    let h = e - fl;
    if (e < 1) h -= 90 * smooth(1, -6, e);               // push the sea bed down, away from the water plane
    const r = Math.hypot(x, z);
    const p = pad(x, z);
    if (r < 600) h += (fbm(x / 7, z / 7) - 0.5) * 1.6 * p * smooth(600, 300, r);
    return PAD_Y + (h - PAD_Y) * p;
  };
}

function addTerrain(T, height, pad) {
  // A grid whose spacing grows with distance: ~3 m near the house, ~150 m at the edges.
  const n = 170, MARGIN = 3500;
  const axis = (L) => { const k = Math.min(1, 3 * n / L), a = []; for (let i = 0; i <= n; i++) { const u = i / n; a.push(L * (k * u + (1 - k) * u * u * u)); } return a; };
  const xs = [...axis(-T.ext.x0 + MARGIN).slice(1).reverse().map(v => -v), ...axis(T.ext.x1 + MARGIN)];
  const zs = [...axis(-T.ext.z0 + MARGIN).slice(1).reverse().map(v => -v), ...axis(T.ext.z1 + MARGIN)];
  const W = xs.length, D = zs.length;
  const pos = new Float32Array(W * D * 3), idx = [];
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 3; pos[k] = xs[i]; pos[k + 1] = height(xs[i], zs[j]); pos[k + 2] = zs[j];
  }
  for (let j = 0; j < D - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal, col = new Float32Array(W * D * 3), c = new THREE.Color();
  const pine = new THREE.Color(0x3d5530), pine2 = new THREE.Color(0x4f6438), garr = new THREE.Color(0x8b8857), rock = new THREE.Color(0xcdbd9c), rock2 = new THREE.Color(0x9c9180), soil = new THREE.Color(0x8c8659), shore = new THREE.Color(0xd8cdb4);
  for (let v = 0; v < W * D; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], e = y + T.floor;
    const steep = 1 - nrm.getY(v), nz = fbm(x / 60, z / 60), fine = vnoise(x / 9, z / 9);
    c.copy(pine).lerp(pine2, fine).lerp(garr, smooth(0.45, 0.75, nz) * 0.8 + smooth(250, 400, e) * 0.5);
    c.lerp(rock, smooth(0.22, 0.42, steep + (nz - 0.5) * 0.15));
    c.lerp(rock2, smooth(0.45, 0.7, steep) * 0.5 * fine);
    if (e < 4) c.lerp(shore, smooth(4, 0.5, e));
    const p = pad(x, z); if (p < 1) c.lerp(soil, (1 - p) * 0.85);
    col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // World-space UVs for a ground detail texture (dry soil, stones, grass tufts) that breaks up flat colour up close.
  const uv = new Float32Array(W * D * 2);
  for (let v = 0; v < W * D; v++) { uv[v * 2] = pos[v * 3] / 5; uv[v * 2 + 1] = pos[v * 3 + 2] / 5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const detail = tex(256, 256, (c, w) => {
    c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) { const v = 150 + Math.floor(rnd() * 105); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(rnd() * w, rnd() * w, 2 + rnd() * 5, 2 + rnd() * 5); }
    for (let i = 0; i < 500; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(90,120,60,0.55)' : 'rgba(255,250,235,0.5)'; c.beginPath(); c.arc(rnd() * w, rnd() * w, 1 + rnd() * 3, 0, 7); c.fill(); }
  });
  detail.colorSpace = THREE.NoColorSpace;
  const tm = new THREE.MeshLambertMaterial({ vertexColors: true, map: detail });
  // Nothing below the water line is drawn, so the sea never fights the sea bed for depth.
  tm.onBeforeCompile = sh => {
    sh.uniforms.uSea = { value: -T.floor - 0.3 };
    sh.vertexShader = 'varying float vWY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = 'uniform float uSea;\nvarying float vWY;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n if (vWY < uSea) discard;');
  };
  const mesh = new THREE.Mesh(g, tm);
  mesh.receiveShadow = true; mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}

// ---------- vegetation ----------
function treeGeometry() {
  const parts = [], paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  parts.push(paint(new THREE.CylinderGeometry(0.18, 0.3, 7, 5).translate(0, 3.5, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(0.12)), 0x6b4a33));
  parts.push(paint(new THREE.IcosahedronGeometry(2.6, 0).scale(1.5, 0.5, 1.4).translate(0.8, 7.2, 0), 0x45602f));
  parts.push(paint(new THREE.IcosahedronGeometry(2.0, 0).scale(1.1, 0.45, 1.1).translate(-1.2, 6.1, 0.6), 0x3d5a2a));
  const geo = new THREE.BufferGeometry(), all = (k) => { const n = parts.reduce((s, p) => s + p.attributes[k].array.length, 0), a = new Float32Array(n); let o = 0; for (const p of parts) { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } return a; };
  geo.setAttribute('position', new THREE.BufferAttribute(all('position'), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(all('color'), 3));
  geo.computeVertexNormals();
  return geo;
}
// view: {origin, dir} in world space; trees that would rise into the view from the house are skipped.
function addPines(height, pad, T, view) {
  const eyeY = 1.6, inView = (x, z, top) => { const px = x - view.origin.x, pz = z - view.origin.z, along = px * view.dir.x + pz * view.dir.z, lat = Math.abs(px * view.dir.z - pz * view.dir.x); return along > -8 && lat < along * 1.3 + 32 && top > eyeY - 4 - Math.max(along, 0) * 0.16; };
  const geo = treeGeometry(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const COUNT = 3200, im = new THREE.InstancedMesh(geo, mat, COUNT), d = new THREE.Object3D();
  let n = 0, tries = 0;
  while (n < COUNT && tries < 60000) {
    tries++;
    const r = 25 + Math.pow(rnd(), 1.7) * 1800, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (pad(x, z) < 0.95) continue;
    const e = T.elev(x, z); if (e < 6) continue;
    const y = height(x, z), sl = Math.abs(height(x + 4, z) - y) + Math.abs(height(x, z + 4) - y);
    if (sl > 4.5 || (r > 150 && fbm(x / 120, z / 120) < 0.42)) continue;
    const sc = 0.7 + rnd() * 0.6;
    if (inView(x, z, y + 8.5 * sc)) continue;
    d.position.set(x, y - 0.3, z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.setScalar(sc);
    d.updateMatrix(); im.setMatrixAt(n++, d.matrix);
  }
  im.count = n; im.frustumCulled = false;
  scene.add(im);
  // Low maquis shrubs and pale rocks close to the house.
  const shrubG = new THREE.IcosahedronGeometry(1, 0).scale(1, 0.6, 1), SH = 6000;
  const shrubs = new THREE.InstancedMesh(shrubG, new THREE.MeshLambertMaterial({ flatShading: true }), SH), c = new THREE.Color();
  n = 0; tries = 0;
  while (n < SH && tries < 40000) {
    tries++;
    const r = 6 + Math.pow(rnd(), 1.8) * 320, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (pad(x, z) < 0.3 || T.elev(x, z) < 3) continue;
    const rock = rnd() < 0.18, s = rock ? 0.3 + rnd() * 0.6 : 0.5 + rnd() * 1.3;
    d.position.set(x, height(x, z) + (rock ? 0 : s * 0.25), z); d.rotation.set(0, rnd() * 6.28, 0); d.scale.set(s * (0.8 + rnd() * 0.5), s, s * (0.8 + rnd() * 0.5));
    d.updateMatrix(); shrubs.setMatrixAt(n, d.matrix);
    shrubs.setColorAt(n++, rock ? c.setHex(0xcfc4ad) : c.setHex([0x55703f, 0x6f7a44, 0x4a6236, 0x8a8a52][Math.floor(rnd() * 4)]));
  }
  shrubs.count = n; shrubs.frustumCulled = false; shrubs.receiveShadow = true;
  scene.add(shrubs);
}

// ---------- animated extras ----------
function boat() {
  const b = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([v2(-3, 0.8), v2(3.4, 0.8), v2(2.4, 0), v2(-2.6, 0)]), { depth: 1.6, bevelEnabled: false }), M(0xf4f1ea));
  hull.position.z = -0.8; b.add(hull);
  const deck = new THREE.Mesh(G.box(6.3, 0.12, 1.62), M(0x1f5f8b)); deck.position.set(0.2, 0.72, 0); b.add(deck);
  const mast = new THREE.Mesh(G.cyl(0.06, 0.06, 7, 5), M(0x8a8a8a)); mast.position.set(0.3, 4.3, 0); b.add(mast);
  const sm = M(0xfffdf6, { side: THREE.DoubleSide });
  b.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([v2(0.45, 1.2), v2(0.45, 7.6), v2(3.6, 1.4)])), sm));
  b.add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([v2(0.15, 1.3), v2(0.15, 7.0), v2(-2.7, 1.2)])), sm));
  b.scale.setScalar(2); scene.add(b); return b;
}
function addBoats(T) {
  const SEA_Y = -T.floor, boats = [];
  let tries = 0;
  while (boats.length < 7 && tries++ < 4000) {
    const r = 500 + rnd() * 4500, a = THREE.MathUtils.degToRad(-20 + rnd() * 170) - Math.PI / 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = rnd() * Math.PI * 2, dx = Math.cos(h), dz = Math.sin(h), L = 500;
    let ok = true;
    for (let s = -1; s <= 1.001; s += 0.1) if (T.elev(x + dx * L * s, z + dz * L * s) > -1 || T.elev(x + dx * L * s + 60, z + dz * L * s + 60) > -1) { ok = false; break; }
    if (ok) boats.push({ b: boat(), x, z, dx, dz, L, s: rnd() * 2 - 1, sp: (2 + rnd() * 2) / L, dir: 1 });
  }
  updaters.push((t, dt) => {
    for (const o of boats) {
      o.s += o.sp * o.dir * dt; if (Math.abs(o.s) > 1) o.dir *= -1;
      o.b.position.set(o.x + o.dx * o.L * o.s, SEA_Y + 0.1 + Math.sin(t * 0.8 + o.x) * 0.15, o.z + o.dz * o.L * o.s);
      o.b.rotation.set(Math.sin(t * 0.7 + o.z) * 0.05, Math.atan2(-o.dz * o.dir, o.dx * o.dir), Math.sin(t * 0.9) * 0.04);
    }
  });
}
function addClouds() {
  const cm = M(0xffffff, { emissive: 0x8a8a8a }), cg = G.ico(1, 0), clouds = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(cg, cm); const r = 140 + rnd() * 220; p.scale.set(r, r * 0.45, r); p.position.set(k * 220 - 600 + rnd() * 100, rnd() * 80, rnd() * 200); g.add(p); }
    const a = rnd() * Math.PI * 2, d = 6000 + rnd() * 12000;
    g.position.set(Math.cos(a) * d, 1300 + rnd() * 900, Math.sin(a) * d);
    scene.add(g); clouds.push(g);
  }
  updaters.push((t, dt) => { for (const g of clouds) { g.position.x += 6 * dt; if (g.position.x > 20000) g.position.x = -20000; } });
}
function addLighthouse(T) {
  const { meta } = T, x = (meta.lighthouse[0] - meta.origin[0]) * meta.metersPerPixel, z = (meta.lighthouse[1] - meta.origin[1]) * meta.metersPerPixel;
  const lh = new THREE.Group(); lh.position.set(x, T.elev(x, z) - T.floor - 1, z);
  const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; lh.add(m); return m; };
  add(G.box(14, 7, 10), M(0xeee6d6), 3.5);
  add(G.cyl(2.2, 2.8, 20, 12), M(0xf4efe4), 10);
  add(G.cyl(2.6, 2.6, 0.5, 12), M(0x3a3a3a), 20.2);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
  add(G.cyl(1.6, 1.6, 2.6, 12), lamp, 21.8);
  add(new THREE.ConeGeometry(2.2, 2.2, 12), M(0x9b2d20), 24.2);
  lh.scale.setScalar(1.6); scene.add(lh);
  updaters.push(t => lamp.color.setScalar(0.75 + 0.25 * Math.sin(t * 3)));
}

// Gulls circling in front of the house; parent is the house group (house-local coordinates).
function addGulls(parent) {
  const white = M(0xf7f7f2), grey = M(0xbac2c9, { side: THREE.DoubleSide }), tipM = M(0x34373c, { side: THREE.DoubleSide }), beakM = M(0xf0b429);
  const bodyG = G.sphere(0.11, 8, 6), headG = G.sphere(0.075, 8, 6), beakG = new THREE.ConeGeometry(0.02, 0.09, 5).rotateX(Math.PI / 2);
  const wingG = new THREE.ShapeGeometry(new THREE.Shape([v2(0, -0.13), v2(0.55, -0.1), v2(0.8, 0.02), v2(0.55, 0.09), v2(0, 0.12)])).rotateX(-Math.PI / 2);
  const tipG = new THREE.ShapeGeometry(new THREE.Shape([v2(0.6, -0.09), v2(0.97, 0.04), v2(0.62, 0.08)])).rotateX(-Math.PI / 2).translate(0, 0.003, 0);
  const gulls = [], tmp = new THREE.Vector3();
  for (let i = 0; i < 10; i++) {
    const o = new THREE.Group();
    const b = new THREE.Mesh(bodyG, white); b.scale.set(1, 0.85, 2.4); o.add(b);
    const h = new THREE.Mesh(headG, white); h.position.set(0, 0.06, 0.32); o.add(h);
    const k = new THREE.Mesh(beakG, beakM); k.position.set(0, 0.05, 0.43); o.add(k);
    const wr = new THREE.Group(), wl = new THREE.Group(); wr.position.x = 0.08; wl.position.x = -0.08; wl.scale.x = -1;
    for (const w of [wr, wl]) { w.add(new THREE.Mesh(wingG, grey), new THREE.Mesh(tipG, tipM)); o.add(w); }
    o.scale.setScalar(1.6); parent.add(o);
    gulls.push({ o, wr, wl, cx: -20 + rnd() * 40, cy: -10 + rnd() * 25, cz: 25 + rnd() * 50, R: 8 + rnd() * 15, a: rnd() * 6.28, sp: (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 3), ph: rnd() * 6.28 });
  }
  updaters.push((t, dt) => {
    for (const g of gulls) {
      g.a += g.sp / g.R * dt;
      const P = a => tmp.set(g.cx + Math.cos(a) * g.R, g.cy + Math.sin(a * 2 + g.ph) * 1.5, g.cz + Math.sin(a) * g.R * 0.7);
      g.o.position.copy(P(g.a)); g.o.lookAt(parent.localToWorld(P(g.a + Math.sign(g.sp) * 0.05).clone()));
      g.o.rotateZ(-Math.sign(g.sp) * 0.35);
      const amp = 0.12 + 0.6 * Math.max(0, Math.sin(t * 0.55 + g.ph)), f = Math.sin(t * 9 + g.ph) * amp + 0.08;
      g.wr.rotation.z = f; g.wl.rotation.z = -f;
    }
  });
}

export function buildLandscape(T, pad, house, view) {
  const height = makeHeight(T, pad);
  addSky();
  addSea(T);
  addTerrain(T, height, pad);
  addPines(height, pad, T, view);
  addBoats(T);
  addClouds();
  addLighthouse(T);
  addGulls(house);
  return height;
}
