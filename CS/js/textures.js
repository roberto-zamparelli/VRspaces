// Canvas-painted textures, so the page needs no image files.
import * as THREE from 'three';
import { tex, rnd } from './core.js';

const jitter = (hex, a) => {
  const c = new THREE.Color(hex), d = (rnd() - 0.5) * a;
  return '#' + c.offsetHSL(0, 0, d).getHexString();
};

// Square terracotta tiles (kitchen, bedroom).
export const cotto = tex(256, 256, (g, w) => {
  g.fillStyle = '#7d4a33'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = jitter('#b66a45', 0.12); g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(i * 64 + 6, j * 64 + 6, 30, 20);
  }
});

// Large pale limestone slabs (gallery, living room, bathroom).
export const limestone = tex(256, 256, (g, w) => {
  g.fillStyle = '#b9ab92'; g.fillRect(0, 0, w, w);
  const rows = [[0, 128, [0, 160]], [128, 128, [0, 96, 200]]];
  for (const [y, h, xs] of rows) xs.forEach((x, i) => {
    const x2 = xs[i + 1] ?? w;
    g.fillStyle = jitter('#e3d9c4', 0.06); g.fillRect(x + 2, y + 2, x2 - x - 4, h - 4);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(150,130,100,${rnd() * 0.12})`; g.fillRect(x + rnd() * (x2 - x), y + rnd() * h, 2 + rnd() * 6, 2 + rnd() * 3); }
  });
});

// Irregular flagstones (patio).
export const flagstone = tex(512, 512, (g, w) => {
  g.fillStyle = '#7b6b55'; g.fillRect(0, 0, w, w);
  const pal = ['#cdb48f', '#d9c29c', '#bfa47e', '#c9b190', '#d6bf9a'];
  for (let y = 0; y < w; y += 64) for (let x = -64; x < w + 64; x += 80) {
    const ox = x + (y / 64 % 2) * 40, sx = 70 + rnd() * 20, sy = 56 + rnd() * 8;
    g.fillStyle = pal[Math.floor(rnd() * pal.length)];
    g.beginPath();
    g.moveTo(ox + 3 + rnd() * 6, y + 3 + rnd() * 5); g.lineTo(ox + sx - rnd() * 6, y + 3 + rnd() * 5);
    g.lineTo(ox + sx - rnd() * 5, y + sy - rnd() * 5); g.lineTo(ox + 3 + rnd() * 5, y + sy - rnd() * 5);
    g.fill();
  }
});

// Blue and white azulejo tiles (kitchen splashback).
export const azulejo = tex(256, 256, (g, w) => {
  g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const cx = i * 64 + 32, cy = j * 64 + 32;
    g.strokeStyle = '#c9c3b5'; g.lineWidth = 2; g.strokeRect(i * 64, j * 64, 64, 64);
    g.fillStyle = '#2a4f97';
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, 11, 5, a, 0, 7); g.fill();
      g.beginPath(); g.arc(i * 64 + (k % 2) * 64, j * 64 + (k > 1 ? 64 : 0), 10, 0, 7); g.fill();
    }
    g.fillStyle = '#e2a32b'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
  }
}, 3, 1);

// Persian rugs: medallion field with borders. k chooses the palette.
export const rug = k => tex(256, 384, (g, w, h) => {
  const p = [['#7b2420', '#1f3557', '#e8d6b0', '#c58a3a'], ['#8c3b2a', '#2d4a3e', '#efe0c2', '#b5462f'], ['#5c2a2a', '#284766', '#ead9b8', '#c7923e']][k];
  g.fillStyle = p[0]; g.fillRect(0, 0, w, h);
  g.strokeStyle = p[2]; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  g.strokeStyle = p[1]; g.lineWidth = 14; g.strokeRect(24, 24, w - 48, h - 48);
  g.fillStyle = p[3];
  for (let y = 24; y < h - 24; y += 16) { g.fillRect(19, y, 10, 6); g.fillRect(w - 29, y, 10, 6); }
  for (let y = 60; y < h - 50; y += 36) for (let x = 50; x < w - 40; x += 36) {
    g.fillStyle = (x + y) % 72 ? p[1] : p[3];
    g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 10, y); g.lineTo(x, y + 10); g.lineTo(x - 10, y); g.fill();
  }
  g.fillStyle = p[2]; g.beginPath(); g.ellipse(w / 2, h / 2, 54, 80, 0, 0, 7); g.fill();
  g.fillStyle = p[1]; g.beginPath(); g.ellipse(w / 2, h / 2, 40, 64, 0, 0, 7); g.fill();
  g.fillStyle = p[3]; g.beginPath(); g.ellipse(w / 2, h / 2, 16, 26, 0, 0, 7); g.fill();
});

// Long hall runner.
export const runner = tex(128, 512, (g, w, h) => {
  g.fillStyle = '#c89f86'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#6b2f2a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
  for (let y = 30; y < h - 20; y += 40) {
    g.fillStyle = '#3d4c5e'; g.beginPath(); g.moveTo(w / 2, y - 16); g.lineTo(w / 2 + 22, y); g.lineTo(w / 2, y + 16); g.lineTo(w / 2 - 22, y); g.fill();
    g.fillStyle = '#7d3a2e'; g.beginPath(); g.arc(w / 2, y, 6, 0, 7); g.fill();
    g.fillStyle = '#6b2f2a'; g.fillRect(18, y + 14, 8, 8); g.fillRect(w - 26, y + 14, 8, 8);
  }
});

// Bathroom floor: limestone with a blue mosaic border.
export const bathRug = tex(256, 384, (g, w, h) => {
  g.fillStyle = '#e4d8c0'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b9a988'; g.lineWidth = 2;
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) g.strokeRect(x, y, 64, 64);
  g.fillStyle = '#8f8467'; g.fillRect(8, 8, w - 16, 14); g.fillRect(8, h - 22, w - 16, 14); g.fillRect(8, 8, 14, h - 16); g.fillRect(w - 22, 8, 14, h - 16);
  g.fillStyle = '#3c5f8a';
  for (let x = 20; x < w - 10; x += 22) { g.beginPath(); g.arc(x, 15, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 15, 4, 0, 7); g.fill(); }
  for (let y = 20; y < h - 10; y += 22) { g.beginPath(); g.arc(15, y, 4, 0, 7); g.fill(); g.beginPath(); g.arc(w - 15, y, 4, 0, 7); g.fill(); }
});

// Turquoise pool mosaic.
export const mosaic = tex(256, 256, (g, w) => {
  for (let y = 0; y < w; y += 8) for (let x = 0; x < w; x += 8) {
    g.fillStyle = jitter('#4fb3b0', 0.14); g.fillRect(x + 0.5, y + 0.5, 7, 7);
  }
}, 4, 4);

// Green louvred shutters.
export const shutter = tex(64, 256, (g, w, h) => {
  g.fillStyle = '#3f6a4c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2c4f37'; for (let y = 0; y < h; y += 10) g.fillRect(0, y, w, 3);
  g.fillStyle = '#4f7d5c'; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
});

// Paintings: 0 cliffs over the sea, 1 harbour with boats, 2 still life, 3 pines.
export const painting = k => tex(256, 192, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  if (k === 2) {
    g.fillStyle = '#2a2018'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a3a1e'; g.fillRect(0, 130, w, 62);
    [['#c9842e', 70, 110, 26], ['#9c3b22', 125, 118, 22], ['#e3c04a', 170, 120, 18], ['#7a8a4a', 205, 116, 16]].forEach(([c, x, y, r]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#d8cbb0'; g.fillRect(36, 50, 30, 70);
    return;
  }
  sky.addColorStop(0, '#8fb6d6'); sky.addColorStop(0.6, '#f1dcb4'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2f6d96'; g.fillRect(0, 110, w, 82);
  g.fillStyle = '#4c87ad'; for (let i = 0; i < 6; i++) g.fillRect(0, 118 + i * 12, w, 3);
  if (k === 0) {
    g.fillStyle = '#5b4a3a'; g.beginPath(); g.moveTo(0, 192); g.lineTo(0, 40); g.lineTo(60, 30); g.lineTo(120, 70); g.lineTo(150, 120); g.lineTo(170, 192); g.fill();
    g.fillStyle = '#3d5a33'; g.beginPath(); g.moveTo(0, 60); g.lineTo(60, 30); g.lineTo(110, 62); g.lineTo(40, 80); g.fill();
    g.fillStyle = '#f2f0e8'; g.fillRect(150, 140, 30, 4);
  } else if (k === 1) {
    g.fillStyle = '#d9c7a2'; g.fillRect(0, 150, w, 42);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#f5f1e6'; g.beginPath(); g.moveTo(40 + i * 70, 140); g.lineTo(60 + i * 70, 80); g.lineTo(78 + i * 70, 140); g.fill(); g.fillStyle = '#8b3a26'; g.fillRect(36 + i * 70, 140, 48, 8); }
  } else {
    g.fillStyle = '#6e5a43'; g.fillRect(118, 60, 8, 80);
    g.fillStyle = '#2f4a2a'; g.beginPath(); g.ellipse(122, 56, 70, 22, 0, 0, 7); g.fill();
    g.fillStyle = '#596c3c'; g.beginPath(); g.moveTo(140, 192); g.lineTo(256, 90); g.lineTo(256, 192); g.fill();
  }
});

// Blue-and-white ceramic plates.
export const plate = k => tex(128, 128, g => {
  const pal = [['#1f4fa0', '#7da0d8'], ['#2a4f97', '#e2a32b'], ['#24508a', '#3f8a4f']][k];
  g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill();
  g.lineWidth = 7; g.strokeStyle = pal[0]; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();
  g.lineWidth = 2; g.strokeStyle = pal[1]; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke();
  g.fillStyle = pal[0];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.ellipse(64 + Math.cos(a) * 24, 64 + Math.sin(a) * 24, 12, 5, a, 0, 7); g.fill(); }
  g.fillStyle = pal[1]; g.beginPath(); g.arc(64, 64, 8, 0, 7); g.fill();
});

// Patterned cushion fabric. k: 0 floral red, 1 navy paisley, 2 ochre stripes.
export const fabric = k => tex(64, 64, (g, w) => {
  const p = [['#e9dcc4', '#9b3b2e', '#4b6a3a'], ['#283a5a', '#d6b58a', '#a8452f'], ['#d9a43c', '#f3e7cc', '#a8452f']][k];
  g.fillStyle = p[0]; g.fillRect(0, 0, w, w);
  if (k === 2) { g.fillStyle = p[1]; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 6, w); return; }
  for (let i = 0; i < 6; i++) { g.fillStyle = p[1 + (i % 2)]; g.beginPath(); g.arc(rnd() * w, rnd() * w, 5 + rnd() * 6, 0, 7); g.fill(); }
});

// Golden Mallorcan stone (exterior walls, plinth, parapets). UVs are in metres: 1 texture = 2 m.
export const stoneWall = tex(512, 512, (g, w) => {
  g.fillStyle = '#8f7a5e'; g.fillRect(0, 0, w, w);
  let y = 0;
  while (y < w) {
    const h = 34 + rnd() * 30; let x = -rnd() * 40;
    while (x < w) {
      const bw = 50 + rnd() * 70;
      g.fillStyle = jitter(['#cdb38a', '#d8c098', '#c2a67c', '#d2b991'][Math.floor(rnd() * 4)], 0.08);
      g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, h - 6, 8); g.fill();
      x += bw;
    }
    y += h;
  }
}, 0.5, 0.5);

// Barrel roof tiles.
export const roofTiles = tex(256, 256, (g, w) => {
  g.fillStyle = '#7e3f24'; g.fillRect(0, 0, w, w);
  for (let y = 0; y < w; y += 32) for (let x = 0; x < w; x += 32) {
    const gr = g.createLinearGradient(x, 0, x + 32, 0);
    const c = jitter('#b5603a', 0.1);
    gr.addColorStop(0, '#6f3520'); gr.addColorStop(0.5, c); gr.addColorStop(1, '#6f3520');
    g.fillStyle = gr; g.fillRect(x + 1, y, 30, 30);
  }
}, 0.4, 0.4);

// Dark wooden ceiling boards.
export const boards = tex(256, 256, (g, w) => {
  for (let x = 0; x < w; x += 32) { g.fillStyle = jitter('#5a3c26', 0.08); g.fillRect(x, 0, 31, w); g.fillStyle = '#2e1e13'; g.fillRect(x + 31, 0, 1, w); }
}, 0.6, 0.6);
