// Synthesised sea and gull sound. Louder outdoors, muffled indoors.
let ac = null, gain = null, lp = null, nextCry = 0, outdoor = true;

function cry() {
  const t0 = ac.currentTime, n = 2 + Math.floor(Math.random() * 3), pan = ac.createStereoPanner();
  pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(ac.destination);
  const vol = outdoor ? 0.05 : 0.015;
  for (let i = 0; i < n; i++) {
    const o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter(), t = t0 + i * 0.32;
    o.type = 'sawtooth'; bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 3;
    o.frequency.setValueAtTime(1500 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(950, t + 0.24);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(bp).connect(g).connect(pan); o.start(t); o.stop(t + 0.3);
  }
}

// Returns the new state as text ('on'/'off'); throws if audio is unavailable.
export async function toggleSound() {
  if (!ac) {
    ac = new AudioContext();
    const len = ac.sampleRate * 8, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0), fade = ac.sampleRate * 0.6;
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5 * Math.min(1, i / fade, (len - i) / fade); }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    gain = ac.createGain(); gain.gain.value = 0.09;
    // the sea is far below: a soft, low swell (the LFO swing stays smaller than the base level)
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.11; lg.gain.value = 0.03;
    lfo.connect(lg).connect(gain.gain); src.connect(lp).connect(gain).connect(ac.destination);
    src.start(); lfo.start(); nextCry = ac.currentTime + 3;
    setOutdoor(outdoor);
  } else if (ac.state === 'running') await ac.suspend(); else await ac.resume();
  return ac.state === 'running' ? 'on' : 'off';
}

export function setOutdoor(v) {
  outdoor = v;
  if (!ac) return;
  const t = ac.currentTime;
  lp.frequency.setTargetAtTime(v ? 420 : 240, t, 0.6);
  gain.gain.setTargetAtTime(v ? 0.09 : 0.04, t, 0.6);
}

export function updateSound() {
  if (ac && ac.state === 'running' && ac.currentTime > nextCry) { cry(); nextCry = ac.currentTime + 5 + Math.random() * 10; }
}
