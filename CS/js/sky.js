// Sky, sun, moon, stars, clouds, rain and fog for the real time and weather at Formentor.
// Everything is driven by update(): the clock (real or a chosen hour) and the current weather.
import * as THREE from 'three';
import { scene, U, ENV, rnd, smooth, clamp } from './core.js';
import { sunPosition, moonPosition, moonIllumination, dirFromAzAlt, sunCrossings } from './astro.js';
import { SITE, isFog, isStorm, isSnow } from './weather.js';
import { STARS } from './stars.js';

const C = h => new THREE.Color(h);
// Sky colours by sun altitude (degrees): zenith, horizon away from the sun, horizon towards the sun.
const KEYS = [
  [-90, C(0x01030a), C(0x03070f), C(0x03070f)],
  [-18, C(0x02050d), C(0x050b18), C(0x060c1a)],
  [-12, C(0x040b1c), C(0x0d172d), C(0x161d36)],
  [-6, C(0x0f2142), C(0x2d3859), C(0x704c5c)],
  [-2, C(0x23426f), C(0x6d6f8b), C(0xdc7a48)],
  [2, C(0x3a6aa6), C(0xbab0b0), C(0xffa25e)],
  [8, C(0x4a86c2), C(0xd8d6cf), C(0xffd5a3)],
  [20, C(0x4f93cd), C(0xdfe3e3), C(0xeef0ea)],
  [90, C(0x3f85c9), C(0xdfe3e3), C(0xe9eeee)],
];
function skyAt(a, out) {
  let i = 0; while (i < KEYS.length - 2 && a > KEYS[i + 1][0]) i++;
  const [a0, z0, h0, s0] = KEYS[i], [a1, z1, h1, s1] = KEYS[i + 1], f = clamp((a - a0) / (a1 - a0), 0, 1);
  out.zen.copy(z0).lerp(z1, f); out.hor.copy(h0).lerp(h1, f); out.sun.copy(s0).lerp(s1, f);
  return out;
}
const greyOf = (c, k) => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; return c.lerp(new THREE.Color(l * 0.95, l, l * 1.04), k); };

// ---- Mallorca local time ----
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function madridParts(date) { const p = {}; for (const { type, value } of fmt.formatToParts(date)) p[type] = +value; return p; }
function madridOffset(date) { const p = madridParts(date); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(date.valueOf() / 1000) * 1000; }
export function madridMidnight(date = new Date()) { const p = madridParts(date); const guess = Date.UTC(p.year, p.month - 1, p.day); return new Date(guess - madridOffset(new Date(guess))); }
export const madridHHMM = date => { const p = madridParts(date); return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`; };

// ---- pieces ----
function skyDome() {
  const u = { zen: { value: C(0) }, hor: { value: C(0) }, horSun: { value: C(0) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, glowCol: { value: C(0xffe0b0) }, glowK: { value: 1 }, flash: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 zen, hor, horSun, sunDir, glowCol; uniform float glowK, flash; varying vec3 vP;
      void main(){
        vec3 d = normalize(vP); float h = max(d.y, 0.0);
        float toward = dot(normalize(d.xz + 1e-5), normalize(sunDir.xz + 1e-5)) * 0.5 + 0.5;
        vec3 horizon = mix(hor, horSun, pow(toward, 3.0) * (1.0 - smoothstep(0.0, 0.5, h)));
        vec3 c = mix(horizon, zen, pow(smoothstep(0.0, 0.5, h), 0.55));
        float s = max(dot(d, sunDir), 0.0);
        c += glowCol * (pow(s, 6.0) * 0.3 + pow(s, 64.0) * 0.6) * glowK;
        gl_FragColor = vec4(c + flash, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = -3; m.frustumCulled = false; scene.add(m);
  return u;
}
function moonMesh() {
  const u = { sunDir: { value: new THREE.Vector3() }, k: { value: 1 }, night: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vN; varying vec3 vL; void main(){ vL = position; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 sunDir; uniform float k, night; varying vec3 vN; varying vec3 vL;
      float blob(vec3 p, vec3 c, float r){ return smoothstep(r, r*0.55, distance(p, normalize(c))); }
      void main(){
        float lit = smoothstep(-0.02, 0.06, dot(normalize(vN), sunDir));
        vec3 p = normalize(vL);
        // the maria seen from Earth (local +z faces us)
        float mar = blob(p, vec3(-0.25, 0.35, 0.9), 0.32) + blob(p, vec3(0.2, 0.45, 0.88), 0.22) + blob(p, vec3(0.35, 0.05, 0.93), 0.2)
                  + blob(p, vec3(-0.45, -0.05, 0.89), 0.28) + blob(p, vec3(0.05, -0.2, 0.98), 0.15) + blob(p, vec3(-0.6, 0.3, 0.75), 0.18);
        vec3 col = vec3(0.96, 0.95, 0.9) * (1.0 - 0.32 * clamp(mar, 0.0, 1.0));
        float a = k * (lit + (1.0 - lit) * 0.92 * night);
        gl_FragColor = vec4(col * lit + vec3(0.025, 0.03, 0.045) * (1.0 - lit), a);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = -2; m.frustumCulled = false; scene.add(m);
  return { m, u };
}
// Real bright stars (stars.js) plus faint random ones; positions follow the sidereal time.
function starField() {
  const faint = [];
  for (let i = 0; i < 1500; i++) faint.push([rnd() * 24, Math.asin(rnd() * 2 - 1) * 180 / Math.PI, 3.5 + rnd() * 2.5]);
  const make = (list, size) => {
    const pos = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3);
    list.forEach(([, , mag], i) => { const b = clamp(1.25 - mag * 0.2, 0.18, 1); col.set([b, b, b * 1.05], i * 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false }));
    p.frustumCulled = false; p.renderOrder = -2; scene.add(p);
    return { p, list };
  };
  const sets = [make(STARS, 3.2), make(faint, 1.7)];
  const rad = Math.PI / 180, phi = SITE.lat * rad, v = new THREE.Vector3();
  return {
    sets,
    place(date) {
      const d = date.valueOf() / 864e5 - 0.5 + 2440588 - 2451545, lst = rad * (280.16 + 360.9856235 * d) + SITE.lng * rad;
      for (const { p, list } of sets) {
        const a = p.geometry.attributes.position;
        list.forEach(([ra, dec], i) => {
          const H = lst - ra * 15 * rad, de = dec * rad;
          const alt = Math.asin(Math.sin(phi) * Math.sin(de) + Math.cos(phi) * Math.cos(de) * Math.cos(H));
          const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(de) * Math.cos(phi)) + Math.PI;
          dirFromAzAlt(az, alt, v).multiplyScalar(27000); a.setXYZ(i, v.x, v.y, v.z);
        });
        a.needsUpdate = true;
      }
    },
  };
}
// Cumulus made of soft puffs, all in one instanced mesh; they light up warm at sunset and grey under heavy cover.
// Puffs are stored cloud by cloud in order of rank, so showing the clouds whose rank is below the cover is just a count.
function cloudLayer() {
  const mat = noPointLights(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x888888 }));
  const puffs = [], clouds = [];
  for (let i = 0; i < 64; i++) {
    // a flat-bottomed heap of puffs spread over an ellipse
    const n = 9 + Math.floor(rnd() * 8), RX = 450 + rnd() * 450, RZ = 250 + rnd() * 250, rot = rnd() * Math.PI, ca = Math.cos(rot), sa = Math.sin(rot);
    const a = rnd() * Math.PI * 2, d = 6000 + rnd() * 13000;
    const c = { x: Math.cos(a) * d, y: 1200 + rnd() * 1100, z: Math.sin(a) * d, first: puffs.length, n };
    for (let k = 0; k < n; k++) {
      const pa = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()), lx = Math.cos(pa) * rr * RX, lz = Math.sin(pa) * rr * RZ;
      const r = (110 + rnd() * 150) * (1.15 - 0.5 * rr);
      puffs.push({ c, ox: lx * ca - lz * sa, oy: (1 - rr * rr) * 110 + r * 0.25, oz: lx * sa + lz * ca, sx: r * (1 + rnd() * 0.5), sy: r * (0.55 + rnd() * 0.25), sz: r * (1 + rnd() * 0.4) });
    }
    clouds.push(c);
  }
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), mat, puffs.length);
  im.frustumCulled = false; scene.add(im);
  const o = new THREE.Object3D();
  function place(cover, sink) {
    let count = 0;
    clouds.forEach((c, i) => { if ((i + 0.5) / 64 < cover) count = c.first + c.n; });
    for (let i = 0; i < count; i++) {
      const p = puffs[i];
      o.position.set(p.c.x + p.ox, p.c.y * sink + p.oy, p.c.z + p.oz); o.scale.set(p.sx, p.sy, p.sz); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.count = count; im.instanceMatrix.needsUpdate = true;
  }
  return { mat, clouds, place };
}

// A high cloud deck that closes in as the cover grows (overcast, rain), drifting with the wind.
function cloudDeck() {
  const u = { uTime: U.time, uCover: { value: 0 }, uLit: { value: C(0xffffff) }, uShade: { value: C(0x888888) }, uDrift: { value: new THREE.Vector2() } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90000, 90000).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, u]),
    vertexShader: `#include <common>
#include <fog_pars_vertex>
      varying vec2 vXZ; varying float vD;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vXZ = w.xz; vD = length(w.xz - cameraPosition.xz);
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
#include <fog_pars_fragment>
      uniform float uCover; uniform vec3 uLit, uShade; uniform vec2 uDrift; varying vec2 vXZ; varying float vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
      void main(){
        vec2 p = (vXZ + uDrift) / 2600.0;
        float c = fbm(p), th = 1.0 - uCover;
        float a = smoothstep(th - 0.05, th + 0.22, c + uCover * 0.25) * smoothstep(0.25, 0.5, uCover);
        vec3 col = mix(uLit, uShade, smoothstep(0.35, 0.95, c));
        gl_FragColor = vec4(col, a * 0.97);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
  m.position.y = 2300; m.renderOrder = -1; m.frustumCulled = false; scene.add(m);
  return { m, u: m.material.uniforms };
}
function rainField() {
  const N = 5000, seed = new Float32Array(N * 2 * 3), end = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const s = [rnd(), rnd(), rnd()]; seed.set(s, i * 6); seed.set(s, i * 6 + 3); end[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 3)); g.setAttribute('endF', new THREE.BufferAttribute(end, 1));
  const u = { uTime: U.time, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -9, 0) }, uLen: { value: 0.5 }, uOp: { value: 0 },
    uCol: { value: C(0xc9d3dc) }, uInv: { value: new THREE.Matrix4() }, uRoof: { value: new THREE.Vector4() } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `uniform float uTime, uLen; uniform vec3 uCam, uVel; uniform mat4 uInv; uniform vec4 uRoof;
      attribute vec3 seed; attribute float endF; varying float vA;
      void main(){
        vec3 box = vec3(36.0, 22.0, 36.0);
        float y = mod(seed.y * box.y + uTime * uVel.y, box.y);
        vec3 p = vec3(seed.x * box.x, y, seed.z * box.z);
        p.xz += uVel.xz / -uVel.y * (box.y - y);                          // slanted by the wind
        p.xz = mod(p.xz - uCam.xz, box.xz) - box.xz * 0.5 + uCam.xz;
        p.y += uCam.y - 9.0;
        p -= normalize(uVel) * uLen * endF;
        vec3 h = (uInv * vec4(p, 1.0)).xyz;                               // no rain under the roof
        vA = (h.x > uRoof.x && h.x < uRoof.y && h.z > uRoof.z && h.z < uRoof.w && h.y < 4.6) ? 0.0 : (1.0 - endF * 0.7);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'uniform vec3 uCol; uniform float uOp; varying float vA; void main(){ gl_FragColor = vec4(uCol, vA * uOp); }',
  }));
  m.frustumCulled = false; m.visible = false; scene.add(m);
  return { m, u };
}

// Removes point lights from a Lambert material (terrain, trees, clouds): they only matter in and near the house.
// three.js substitutes the light count into the shader text, so the two light chunks are inlined with a count of 0.
const noPointChunk = name => THREE.ShaderChunk[name].replace(/NUM_POINT_LIGHTS/g, '0');
export function noPointLights(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_pars_begin>', noPointChunk('lights_pars_begin')).replace('#include <lights_fragment_begin>', noPointChunk('lights_fragment_begin'));
  };
  const key = 'noPoint:' + (prev ? prev.toString() : '');
  mat.customProgramCacheKey = () => key;
  return mat;
}

// center: world point the shadows are centred on. sea: the sea material. house: the house group (rain stays outside its roof).
export function createSky({ center, sea, house, roof, camera }) {
  const hemi = new THREE.HemisphereLight(0xdcecff, 0xb89a74, 1.35), amb = new THREE.AmbientLight(0xfff1dd, 0.35);
  const dir = new THREE.DirectionalLight(0xffe2b8, 2.7);
  dir.target.position.copy(center); dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  Object.assign(dir.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 130 });
  dir.shadow.bias = -0.0004; dir.shadow.normalBias = 0.04;
  scene.add(hemi, amb, dir, dir.target);

  const skyU = skyDome();
  const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(260, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff3cf, fog: false, transparent: true, depthWrite: false }));
  sunDisk.renderOrder = -2; scene.add(sunDisk);
  const moon = moonMesh(), stars = starField(), cl = cloudLayer(), deck = cloudDeck(), rain = rainField();

  // state: weather targets and smoothed values
  const W = { cover: 0.3, rain: 0, wind: 10, windDir: 0, fog: 0, storm: 0, snow: 0 }, cur = { ...W };
  let override = null;               // minutes after Mallorca midnight, or null for the real time
  let lastStars = -1e9, nextFlash = 5, flashT = -10;
  const sunV = new THREE.Vector3(), moonV = new THREE.Vector3(), tmp = new THREE.Vector3(), camW = new THREE.Vector3();
  const S = { zen: C(0), hor: C(0), sun: C(0) }, col = C(0), sunCol = C(0);
  const deepBase = C(0x0d4f78), shallowBase = C(0x2fb3b4), stormSea = C(0x3e535d);
  const info = { date: new Date(), sunAlt: 0, moonAlt: 0, moonFrac: 0, moonPhase: 0 };

  const now = () => override === null ? new Date() : new Date(madridMidnight().valueOf() + override * 60000);

  let first = true;
  function setWeather(w) {
    Object.assign(W, { cover: w.cover, rain: w.rain, wind: w.wind, windDir: w.windDir, fog: isFog(w.code) ? 1 : 0, storm: isStorm(w.code) ? 1 : 0, snow: isSnow(w.code) ? 1 : 0 });
    if (first) { Object.assign(cur, W); first = false; }
  }

  function update(t, dt) {
    const date = now(); info.date = date;
    const k = 1 - Math.exp(-dt * 0.6);                       // weather changes blend in over a few seconds
    for (const key of Object.keys(W)) cur[key] += (W[key] - cur[key]) * k;
    const cover = cur.cover, wet = clamp(cur.rain / 4, 0, 1);

    // ---- sun and moon ----
    const sp = sunPosition(date, SITE.lat, SITE.lng), mp = moonPosition(date, SITE.lat, SITE.lng), mi = moonIllumination(date);
    dirFromAzAlt(sp.az, sp.alt, sunV); dirFromAzAlt(mp.az, mp.alt, moonV);
    const a = sp.alt * 180 / Math.PI, ma = mp.alt * 180 / Math.PI;
    Object.assign(info, { sunAlt: a, moonAlt: ma, moonFrac: mi.fraction, moonPhase: mi.phase });

    // ---- sky colours ----
    skyAt(a, S);
    const grey = clamp(Math.pow(cover, 1.6) * 0.85 + wet * 0.2 + cur.fog * 0.7, 0, 1), dark = 1 - 0.4 * Math.pow(cover, 2) * (0.5 + wet) ;
    greyOf(S.zen, grey).multiplyScalar(dark); greyOf(S.hor, grey * 0.9).multiplyScalar(dark); greyOf(S.sun, grey).multiplyScalar(dark);
    if (cur.fog > 0.01) { S.hor.lerp(S.zen.clone().lerp(C(0xcfd3d4), 0.6).multiplyScalar(clamp(0.15 + a / 25, 0.03, 1)), cur.fog * 0.6); }
    const flash = cur.storm > 0.5 ? Math.max(0, Math.exp(-(t - flashT) * 10) * (0.7 + 0.3 * Math.sin((t - flashT) * 60))) : 0;
    if (cur.storm > 0.5 && t > nextFlash) { flashT = t; nextFlash = t + 4 + rnd() * 14; }
    skyU.zen.value.copy(S.zen); skyU.hor.value.copy(S.hor); skyU.horSun.value.copy(S.sun); skyU.sunDir.value.copy(sunV);
    skyU.glowK.value = smooth(-8, 2, a) * (1 - grey); skyU.glowCol.value.set(a < 10 ? 0xffb070 : 0xfff0d0); skyU.flash.value = flash * 0.5;
    col.copy(S.hor).lerp(S.sun, 0.15);
    scene.background.copy(col); scene.fog.color.copy(col);
    scene.fog.density = 0.000085 * (1 + 1.2 * cover) + cur.fog * 0.0011 + wet * 0.00025 + cur.snow * 0.0003;

    // ---- discs, stars, clouds ----
    sunDisk.position.copy(sunV).multiplyScalar(28000);
    sunDisk.material.opacity = smooth(-1.5, 0.5, a) * (1 - smooth(0.55, 0.95, cover)) * (1 - cur.fog);
    sunDisk.material.color.set(0xfff3cf).lerp(C(0xff8a40), smooth(10, 0, a));
    moon.m.position.copy(moonV).multiplyScalar(26000); moon.m.scale.setScalar(300); moon.m.lookAt(0, 0, 0);
    moon.u.sunDir.value.copy(sunV); moon.u.night.value = smooth(0, -10, a);
    moon.u.k.value = smooth(-1, 2, ma) * (1 - smooth(0.6, 0.97, cover)) * (1 - cur.fog) * (0.55 + 0.45 * smooth(2, -6, a));
    if (date.valueOf() - lastStars > 20000 || Math.abs(date.valueOf() - lastStars) > 600000) { stars.place(date); lastStars = date.valueOf(); }
    const starK = smooth(-3, -13, a) * Math.pow(1 - cover, 1.5) * (1 - cur.fog);
    stars.sets[0].p.material.opacity = starK; stars.sets[1].p.material.opacity = starK * (1 - 0.6 * mi.fraction * smooth(0, 10, ma));
    stars.sets.forEach(s => (s.p.visible = starK > 0.01));

    // ---- lights ----
    const dayK = smooth(-8, 14, a) * (1 - 0.45 * cover);
    const moonK = smooth(-2, 10, ma) * mi.fraction * (1 - 0.85 * cover) * smooth(-2, -8, a);
    const sunI = 2.8 * smooth(-1, 6, a) * (1 - 0.82 * Math.pow(cover, 1.5)) * (1 - 0.6 * wet) * (1 - 0.8 * cur.fog);
    sunCol.set(0xfff0dc).lerp(C(0xffc890), smooth(30, 8, a)).lerp(C(0xff7a30), smooth(8, 0, a));
    if (sunI >= moonK * 0.4) { dir.position.copy(sunV); dir.color.copy(sunCol); dir.intensity = sunI; }
    else { dir.position.copy(moonV); dir.color.set(0x9fb4dc); dir.intensity = 0.4 * moonK; }
    dir.position.multiplyScalar(60).add(center);
    const night = 0.05 + 0.1 * moonK;
    hemi.intensity = 1.35 * dayK + night + flash * 2; hemi.color.copy(S.zen).lerp(C(0xdcecff), 0.6 * smooth(-4, 10, a));
    hemi.groundColor.set(0xb89a74).multiplyScalar(0.3 + 0.7 * smooth(-6, 10, a));
    amb.intensity = 0.35 * dayK + 0.03;
    // house lamps come on at dusk, or by day under a dark stormy sky
    const lamps = Math.max(smooth(4, -5, a), smooth(0.75, 1, cover) * wet * 0.55 + cur.fog * 0.3 * smooth(0.2, 1, cover));
    U.night.value += (lamps - U.night.value) * (1 - Math.exp(-dt * 0.8));
    U.amb.value.setRGB(1, 0.97, 0.92).multiplyScalar(clamp(dayK * 1.05 + night + 0.35 * U.night.value, 0, 1.1));
    U.wind.value = clamp(0.35 + cur.wind / 22, 0.3, 2.2);
    Object.assign(ENV, { rain: cur.rain, cover, night: U.night.value, dark: 1 - smooth(-6, 6, a) });

    cl.mat.color.set(0xffffff).lerp(C(0x8d9399), clamp(cover * cover * 0.7 + wet * 0.3, 0, 1));
    cl.mat.emissive.copy(S.hor).lerp(S.zen, 0.4).multiplyScalar(0.42 + flash);
    const wd = cur.windDir * Math.PI / 180, ws = (2 + cur.wind * 0.6) * dt, wx = -Math.sin(wd) * ws, wz = Math.cos(wd) * ws;
    deck.u.uCover.value = cover; deck.u.uDrift.value.x -= wx * 3; deck.u.uDrift.value.y -= wz * 3;
    deck.u.uLit.value.copy(cl.mat.color).multiply(sunCol).multiplyScalar(0.35 * sunI / 2.8).add(cl.mat.emissive.clone().multiplyScalar(1.3));
    deck.u.uShade.value.copy(deck.u.uLit.value).multiplyScalar(0.62);
    deck.m.visible = cover > 0.25;
    for (const c of cl.clouds) {
      c.x += wx; c.z += wz;
      if (c.x * c.x + c.z * c.z > 19000 * 19000) { c.x *= -0.95; c.z *= -0.95; }
    }
    cl.place(cover, cover > 0.8 ? 1 - 0.35 * (cover - 0.8) / 0.2 : 1);

    // ---- rain ----
    const rainK = clamp(cur.rain / 6, 0, 1);
    rain.m.visible = rainK > 0.02;
    if (rain.m.visible) {
      camera.getWorldPosition(camW); rain.u.uCam.value.copy(camW);
      const fall = cur.snow > 0.5 ? 1.3 : 9.5;
      rain.u.uVel.value.set(-Math.sin(wd) * cur.wind / 8, -fall, Math.cos(wd) * cur.wind / 8);
      rain.u.uLen.value = cur.snow > 0.5 ? 0.04 : 0.45; rain.u.uOp.value = (cur.snow > 0.5 ? 0.9 : 0.25 + 0.4 * rainK) * (0.35 + 0.65 * smooth(-8, 8, a) + 0.4 * U.night.value);
      rain.u.uCol.value.set(cur.snow > 0.5 ? 0xffffff : 0xc9d3dc);
      rain.u.uInv.value.copy(house.matrixWorld).invert(); rain.u.uRoof.value.set(roof.x0, roof.x1, roof.z0, roof.z1);
      rain.m.geometry.setDrawRange(0, Math.floor(10000 * (0.25 + 0.75 * rainK)));
    }

    // ---- sea ----
    const L = 0.05 + 0.95 * smooth(-8, 12, a);
    const su = sea.uniforms;
    su.deep.value.copy(deepBase).lerp(stormSea, grey * 0.8).multiplyScalar(L * (1 - 0.3 * cover));
    su.shallow.value.copy(shallowBase).lerp(stormSea, grey * 0.6).multiplyScalar(L * (1 - 0.35 * cover));
    su.skyc.value.copy(S.hor).lerp(S.zen, 0.3);
    if (sunI >= moonK * 0.4) { su.uSun.value.copy(sunV); su.uGlint.value.copy(sunCol).multiplyScalar(sunI / 2.8 * (1 - 0.9 * cover)); }
    else { su.uSun.value.copy(moonV); su.uGlint.value.set(0xc8d6f0).multiplyScalar(0.7 * moonK); }
    su.uWave.value = 0.55 + cur.wind / 25;
    su.uFoam.value.setRGB(0.93, 0.97, 0.96).multiplyScalar(0.08 + 0.92 * smooth(-8, 10, a));
  }

  // Quick picks for the HUD: today's sunrise, sunset and so on, as minutes after Mallorca midnight.
  function todayMarks() {
    const mid = madridMidnight(), c = sunCrossings(mid, SITE.lat, SITE.lng), mins = d => (d.valueOf() - mid.valueOf()) / 60000;
    const rise = c.rise ? mins(c.rise) : 420, set = c.set ? mins(c.set) : 1110;
    return { alba: rise - 10, mattina: rise + 120, mezzogiorno: (rise + set) / 2, tramonto: set - 15, sera: set + 30, notte: Math.min(set + 240, 1439) };
  }
  return { update, setWeather, setOverride: m => { override = m; lastStars = -1e9; }, get override() { return override; }, info, todayMarks, now };
}
