// Entry point: loads the Formentor terrain, builds the house and the landscape, runs the loop.
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { renderer, scene, camera, U, updaters, smooth } from './core.js';
import { loadTerrain, buildLandscape } from './landscape.js';
import { buildHouse, FOOTPRINT } from './house/index.js';
import { XE, XW, ZB, ZF } from './house/shell.js';
import { createSky, madridHHMM } from './sky.js';
import { createWeather, describe, PRESETS } from './weather.js';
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

const { sea } = buildLandscape(T, pad, house.group, {
  origin: house.group.localToWorld(new THREE.Vector3(-5, 0, 0)),
  dir: new THREE.Vector3(0, 0, 1).transformDirection(house.group.matrixWorld),
});

// ---- sky: real time and weather at Formentor (or a chosen hour / preset) ----
const sky = createSky({
  center: house.group.localToWorld(new THREE.Vector3(-5, 0, 1)), sea, house: house.group, camera,
  roof: { x0: XE - 0.8, x1: XW + 0.8, z0: ZB - 0.8, z1: ZF + 0.75 },
});
const meteoEl = document.getElementById('meteo'), oraEl = document.getElementById('ora'), oraVal = document.getElementById('oraVal');
const meteoSel = document.getElementById('meteoSel');
const WINDS = ['tramuntana', 'gregal', 'llevant', 'xaloc', 'migjorn', 'garbí', 'ponent', 'mestral'], DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const moonName = p => p < 0.03 || p > 0.97 ? 'luna nuova' : p < 0.22 ? 'luna crescente' : p < 0.28 ? 'primo quarto' : p < 0.47 ? 'gibbosa crescente' : p < 0.53 ? 'luna piena' : p < 0.72 ? 'gibbosa calante' : p < 0.78 ? 'ultimo quarto' : 'luna calante';
function showInfo() {
  const w = weather.get(), i = sky.info, d = Math.round(((w.windDir % 360) + 360) % 360 / 45) % 8;
  const parts = [`Formentor, ore ${madridHHMM(i.date)}${sky.override === null ? '' : ' (scelta)'}`];
  if (w.temp != null && !w.preset) parts.push(`${Math.round(w.temp)} °C`);
  parts.push(w.preset ? `${weather.state.preset} (scelto)` : describe(w.code) + (w.fallback ? ' (meteo non disponibile)' : ''));
  parts.push(`vento ${Math.round(w.wind)} km/h da ${DIRS[d]} (${WINDS[d]})`);
  if (i.moonAlt > 0) parts.push(`${moonName(i.moonPhase)} (${Math.round(i.moonFrac * 100)}%)`);
  meteoEl.textContent = parts.join(' · ');
  if (sky.override === null) { const mid = Math.round((i.date - madridMidnightOf(i.date)) / 60000); oraEl.value = mid; }
  oraVal.textContent = madridHHMM(i.date);
}
const madridMidnightOf = d => { const [h, m] = madridHHMM(d).split(':').map(Number); return d.valueOf() - (h * 60 + m) * 60000 - d.getSeconds() * 1000 - d.getMilliseconds(); };
const weather = createWeather(w => { sky.setWeather(w); showInfo(); });
for (const name of Object.keys(PRESETS)) { const o = document.createElement('option'); o.value = name; o.textContent = name; meteoSel.appendChild(o); }
meteoSel.addEventListener('change', () => weather.setPreset(meteoSel.value || null));
oraEl.addEventListener('input', () => { sky.setOverride(+oraEl.value); showInfo(); });
document.getElementById('oraReal').addEventListener('click', () => { sky.setOverride(null); showInfo(); });
const marks = sky.todayMarks();
document.querySelectorAll('#oraPick button').forEach(btn => btn.addEventListener('click', () => { sky.setOverride(Math.round(marks[btn.dataset.k])); showInfo(); }));
// link parameters: ?ora=21:30&meteo=pioggia&stanza=3
const params = new URLSearchParams(location.search);
if (/^\d{1,2}:\d{2}$/.test(params.get('ora') || '')) { const [h, m] = params.get('ora').split(':').map(Number); sky.setOverride(h * 60 + m); }
else if (marks[params.get('ora')] != null) sky.setOverride(Math.round(marks[params.get('ora')]));
if (PRESETS[params.get('meteo')]) { meteoSel.value = params.get('meteo'); weather.setPreset(params.get('meteo')); }
setInterval(showInfo, 1000);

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
nav.goTo(Math.min(Math.max(parseInt(params.get('stanza') || '0', 10) || 0, 0), house.spawns.length - 1));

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
  sky.update(t, dt);
  for (const f of updaters) f(t, dt * (reduce ? 0.3 : 1));
  nav.update(dt);
  updateSound();
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
msg.textContent = 'Pronta. Davanti alla terrazza c\'è la penisola di Formentor; il cielo segue l\'ora e il meteo reali.';
showInfo();
