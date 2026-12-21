// Walking: mouse/keyboard on desktop, thumbsticks on Quest. Movement is limited to the walkable
// areas of the house (house-local rectangles, with ramps for steps), minus the furniture blocks.
import * as THREE from 'three';
import { renderer, camera, rig } from './core.js';

export function createNav({ group, walk, block, spawns }, onRoom) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const L = new THREE.Vector3(), head = new THREE.Vector3(), fwd = new THREE.Vector3();
  const blocked = (x, z) => block.some(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  const yOf = r => (r.ramp ? null : r.y);

  // Floor height at a world point, or null if it is not walkable. Prefers the level closest to curY.
  function floorAt(wx, wz, curY) {
    L.set(wx, 0, wz).applyMatrix4(inv);
    if (blocked(L.x, L.z)) return null;
    let best = null, area = null, onRamp = false;
    for (const r of walk) {
      if (L.x < r.x0 || L.x > r.x1 || L.z < r.z0 || L.z > r.z1) continue;
      let y = yOf(r);
      if (y === null) { const [z0, y0, z1, y1] = r.ramp, t = THREE.MathUtils.clamp((L.z - z0) / (z1 - z0), 0, 1); y = y0 + (y1 - y0) * t; }
      // Steps win over the flat areas they overlap; otherwise keep the level closest to the current one.
      if (r.ramp) { best = y; onRamp = true; }
      else if (!onRamp && (best === null || Math.abs(y - curY) < Math.abs(best - curY))) best = y;
      if (r.name) area = r.name;
    }
    if (best !== null && Math.abs(best - curY) > 0.45) return null;   // no jumping between levels
    if (best !== null && area) lastArea = area;
    return best;
  }
  let lastArea = '', shownArea = '';

  function move(f, s, dt, fast) {
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const k = (fast ? 3.2 : 1.6) * dt, rx = -fwd.z, rz = fwd.x;
    const dx = (fwd.x * f + rx * s) * k, dz = (fwd.z * f + rz * s) * k;
    camera.getWorldPosition(head);
    const y = rig.position.y;
    let h;
    if ((h = floorAt(head.x + dx, head.z + dz, y)) !== null) { rig.position.x += dx; rig.position.z += dz; }
    else if ((h = floorAt(head.x + dx, head.z, y)) !== null) rig.position.x += dx;
    else if ((h = floorAt(head.x, head.z + dz, y)) !== null) rig.position.z += dz;
    if (h !== null) rig.position.y = h;
    if (lastArea !== shownArea) { shownArea = lastArea; onRoom?.(lastArea); }
  }

  // Desktop look.
  let yaw = 0, pitch = 0, drag = null;
  const applyLook = () => camera.rotation.set(pitch, yaw, 0, 'YXZ');
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!drag || renderer.xr.isPresenting) return;
    yaw += (e.clientX - drag[0]) * 0.004; pitch += (e.clientY - drag[1]) * 0.004;
    pitch = Math.max(-1.3, Math.min(1.3, pitch)); drag = [e.clientX, e.clientY]; applyLook();
  });
  addEventListener('pointerup', () => drag = null);
  const keys = {};
  addEventListener('keydown', e => { keys[e.code] = true; });
  addEventListener('keyup', e => { keys[e.code] = false; });
  renderer.xr.addEventListener('sessionend', () => { camera.position.set(0, 1.6, 0); applyLook(); });

  // Teleport to a room: the head ends up on the spawn point, facing its heading.
  const grpYaw = new THREE.Euler().setFromRotationMatrix(group.matrixWorld, 'YXZ').y;
  function goTo(i) {
    const s = spawns[(i + spawns.length) % spawns.length];
    current = spawns.indexOf(s);
    rig.rotation.y = grpYaw + s.h + Math.PI;
    if (!renderer.xr.isPresenting) { yaw = 0; pitch = 0; applyLook(); }
    rig.updateMatrixWorld(true);
    const target = new THREE.Vector3(s.x, 0, s.z).applyMatrix4(group.matrixWorld);
    camera.getWorldPosition(head);
    rig.position.x += target.x - head.x; rig.position.z += target.z - head.z; rig.position.y = s.y;
    lastArea = s.name.toLowerCase(); shownArea = ''; move(0, 0, 0);
  }
  let current = 0;

  let turned = false, pressed = false;
  function vrInput(dt) {
    const s = renderer.xr.getSession(); if (!s) return;
    let anyButton = false;
    for (const src of s.inputSources) {
      const gp = src.gamepad; if (!gp || gp.axes.length < 4) continue;
      const x = gp.axes[2], y = gp.axes[3];
      if (src.handedness === 'left') { if (Math.hypot(x, y) > 0.15) move(-y, x, dt, gp.buttons[3]?.pressed); }
      else if (src.handedness === 'right') {
        if (Math.abs(x) > 0.7 && !turned) {
          turned = true;
          camera.getWorldPosition(head); const before = head.clone();
          rig.rotation.y -= Math.sign(x) * Math.PI / 6; rig.updateMatrixWorld(true);
          camera.getWorldPosition(head); rig.position.x += before.x - head.x; rig.position.z += before.z - head.z;
        } else if (Math.abs(x) < 0.3) turned = false;
      }
      // A / X: next room; B / Y: previous room.
      if (gp.buttons[4]?.pressed) { anyButton = true; if (!pressed) goTo(current + 1); }
      if (gp.buttons[5]?.pressed) { anyButton = true; if (!pressed) goTo(current - 1); }
    }
    pressed = anyButton;
  }

  function update(dt) {
    if (renderer.xr.isPresenting) { vrInput(dt); return; }
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (keys.ArrowLeft || keys.KeyQ) { yaw += dt * 1.6; applyLook(); }
    if (keys.ArrowRight || keys.KeyE) { yaw -= dt * 1.6; applyLook(); }
    if (f || s) move(f, s, dt, keys.ShiftLeft || keys.ShiftRight);
  }
  return { update, goTo, area: () => shownArea };
}
