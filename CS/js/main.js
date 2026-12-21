// Entry point: loads the Formentor terrain, builds the house and the landscape, runs the loop.
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { renderer, scene, camera, U, updaters, smooth } from './core.js';
import { loadTerrain, buildLandscape, addLights } from './landscape.js';
import { buildHouse, FOOTPRINT } from './house/index.js';
import { createNav } from './nav.js';
import { toggleSound, setOutdoor, updateSound } from './audio.js';

const msg = document.getElementById('msg'), where = document.getElementById('where');
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

let T;
try {
  T = await loadTerrain('assets/');
} catch (e) {
  msg.textContent = 'Non riesco a caricare il terreno (assets/). Apri la pagina da un server web, non come file locale.';
  throw e;
}

// ---- house, oriented to look along the Formentor peninsula ----
const house = buildHouse();
house.group.rotation.y = Math.PI - THREE.MathUtils.degToRad(T.meta.facingDeg);
scene.add(house.group);
house.group.updateMatrixWorld(true);
const inv = house.group.matrixWorld.clone().invert(), tmp = new THREE.Vector3();

// 0 on the levelled platform under the house, 1 in untouched terrain.
const F = FOOTPRINT;
function pad(x, z) {
  tmp.set(x, 0, z).applyMatrix4(inv);
  const dx = Math.max(F.x0 - tmp.x, 0, tmp.x - F.x1), dz = Math.max(F.z0 - tmp.z, 0, tmp.z - F.z1);
  return smooth(0.5, 9, Math.hypot(dx, dz));
}

addLights(house.group.localToWorld(new THREE.Vector3(-5, 0, 1)));
buildLandscape(T, pad, house.group, {
  origin: house.group.localToWorld(new THREE.Vector3(-5, 0, 0)),
  dir: new THREE.Vector3(0, 0, 1).transformDirection(house.group.matrixWorld),
});

// ---- navigation and HUD ----
const OUTDOOR = ['terrazza', 'patio', 'terrazza bassa'];
const nav = createNav(house, area => {
  where.textContent = area ? 'Sei in: ' + area : '';
  setOutdoor(OUTDOOR.includes(area));
});
const roomsEl = document.getElementById('rooms');
house.spawns.forEach((s, i) => {
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'alt'; btn.textContent = s.name;
  btn.addEventListener('click', () => nav.goTo(i));
  roomsEl.appendChild(btn);
});
nav.goTo(0);

const sndBtn = document.getElementById('snd');
sndBtn.addEventListener('click', async () => {
  try { sndBtn.textContent = 'Suono del mare: ' + await toggleSound(); }
  catch (e) { sndBtn.textContent = 'Audio non disponibile'; }
});
const hud = document.getElementById('hud'), hideBtn = document.getElementById('hide');
hideBtn.addEventListener('click', () => { hud.classList.toggle('min'); hideBtn.textContent = hud.classList.contains('min') ? 'Istruzioni' : 'Riduci'; });

// ---- loop ----
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  t += dt * (reduce ? 0.3 : 1); U.time.value = t;
  for (const f of updaters) f(t, dt * (reduce ? 0.3 : 1));
  nav.update(dt);
  updateSound();
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
msg.textContent = 'Pronta. Sei sulla terrazza: davanti a te la penisola di Formentor.';
window.__scene = { scene, camera, nav, house, renderer };
